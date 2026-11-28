import os
import sys
import time
import subprocess
import tempfile
from pathlib import Path
from threading import Lock, Thread, Event
from uuid import UUID
from typing import Literal

import numpy as np
from fastapi import FastAPI, HTTPException
from fastapi.responses import HTMLResponse
from pydantic import BaseModel, Field
from faster_whisper import WhisperModel
from starlette.middleware.trustedhost import TrustedHostMiddleware

app = FastAPI()
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["127.0.0.1", "localhost"])
model = None
lock = Lock()


def caption(words):
    return dict(start=words[0].start, end=words[-1].end,
                text="".join(w.word for w in words).strip())


def recognize(raw):
    samples = np.frombuffer(raw, dtype="<i2").astype(np.float32) / 32768
    return transcribe(samples)


def transcribe(source, progress=None, *, beam_size=3, language="it"):
    global model
    if progress:
        progress("等待本机识别引擎")
    with lock:
        if progress:
            progress("准备模型并检测语音")
        if model is None:
            model = WhisperModel(os.getenv("MODEL", "small"), device=os.getenv("DEVICE", "cpu"),
                                 compute_type=os.getenv("PRECISION", "int8"))
        started = time.monotonic()
        segments, info = model.transcribe(source, language=language, task="transcribe",
                                       vad_filter=True, beam_size=beam_size, word_timestamps=True)
        rows = []
        if progress:
            progress(f"正在转写，共 {len(source)/16000:.0f} 秒音频")
        for segment in segments:
            offset = len(rows)
            words = []
            for word in segment.words or []:
                words.append(word)
                if word.word.rstrip().endswith((".", "?", "!", ",", ";", ":", "。", "？", "！", "，", "；", "：")):
                    rows.append(caption(words))
                    words = []
            if words:
                rows.append(caption(words))
            elif not segment.words and segment.text.strip():
                rows.append(dict(start=segment.start, end=segment.end, text=segment.text.strip()))
            if progress:
                progress(f"已识别至 {segment.end:.0f} / {len(source)/16000:.0f} 秒", rows[offset:], info.language)
        return dict(segments=rows, language=info.language, inference_seconds=time.monotonic()-started)




bili_progress = {}


@app.get("/bili-progress/{request_id}")
def get_bili_progress(request_id: UUID, after: int = 0):
    state = bili_progress.get(request_id)
    if state is None:
        raise HTTPException(404, "任务不存在或服务已重启")
    return {"status": state.get("status"), "stage": state.get("stage"), "language": state.get("language"),
            "segments": state.get("segments", [])[max(0, after):]}


class BiliVideo(BaseModel):
    language: Literal["auto", "it", "en", "zh", "ja", "ko", "fr", "de", "es", "pt"] = "it"
    request_id: UUID | None = None
    bvid: str = Field(pattern=r"^BV[A-Za-z0-9]{10}$")
    part: int = Field(default=1, ge=1, le=10000)


class Cancelled(Exception):
    pass


def run_bili_job(video, state):
    def report(stage, new_rows=(), language=None):
        if state["cancel"].is_set():
            raise Cancelled()
        state["stage"] = stage
        if language:
            state["language"] = language
        state["segments"].extend(new_rows)
    try:
        report("正在获取独立音轨")
        result = process_bili_video(video, report)
        report("识别完成")
        state.update(status="completed", language=result["language"])
    except Cancelled:
        state.update(status="cancelled", stage="已取消转录")
    except Exception as exc:
        state.update(status="failed", stage=str(getattr(exc, "detail", exc)))
    finally:
        state["finished"] = time.monotonic()


@app.post("/bili-jobs")
def start_bili_job(video: BiliVideo):
    if video.request_id is None:
        raise HTTPException(422, "需要任务 ID")
    with jobs_lock:
        for key, value in list(bili_progress.items()):
            if value.get("finished", float("inf")) < time.monotonic() - 7*86400:
                del bili_progress[key]
        if video.request_id not in bili_progress:
            state = dict(segments=[], status="running", stage="等待开始", cancel=Event())
            bili_progress[video.request_id] = state
            Thread(target=run_bili_job, args=(video, state), daemon=True).start()
    return {"request_id": str(video.request_id)}


jobs_lock = Lock()


@app.post("/bili-jobs/{request_id}/cancel")
def cancel_bili_job(request_id: UUID):
    state = bili_progress.get(request_id)
    if state is None:
        raise HTTPException(404, "任务不存在")
    if state["status"] == "running":
        state["cancel"].set()
        state.update(status="cancelling", stage="正在取消，等待当前下载或识别步骤结束")
    return {"status": state["status"]}


@app.post("/bili-subtitles")
def bili_subtitles(video: BiliVideo):
    # Legacy synchronous clients remain supported.
    return process_bili_video(video, lambda *args: None)


def process_bili_video(video, report):
    from transcribe_file import read_audio

    url = f"https://www.bilibili.com/video/{video.bvid}/?p={video.part}"
    with tempfile.TemporaryDirectory(prefix="linguaflow-audio-") as directory:
        try:
            completed = subprocess.run([
                sys.executable, "-m", "yt_dlp", "--ignore-config", "--no-playlist", "--no-geo-bypass",
                "-f", "bestaudio[vcodec=none]", "-o", directory + "/audio.%(ext)s",
                "--print", "after_move:filepath", "--", url
            ], capture_output=True, text=True, timeout=600)
        except FileNotFoundError:
            raise HTTPException(503, "本机找不到 yt-dlp")
        except subprocess.TimeoutExpired:
            raise HTTPException(504, "获取音轨超时")
        if completed.returncode:
            raise HTTPException(422, "无法获取独立音轨：" + completed.stderr.strip().splitlines()[-1][:350]
                                if completed.stderr.strip() else "无法获取独立音轨")
        report("正在解码音轨")
        samples = read_audio(Path(completed.stdout.strip()))
    return transcribe(samples, report, beam_size=1, language=None if video.language == "auto" else video.language)

from ai_service import router as ai_router
app.include_router(ai_router)


@app.get('/health')
def health():
    return {"service": "linguaflow", "version": "0.1.0"}


@app.get('/', response_class=HTMLResponse)
def welcome():
    return """<!doctype html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>LinguaFlow 已就绪</title><style>body{font:16px/1.8 system-ui;max-width:640px;margin:10vh auto;padding:24px;color:#173447}h1{font-size:30px}code{background:#edf4f7;padding:4px 8px}</style>
<h1>LinguaFlow 已就绪</h1><p>本机服务正在运行。请保留启动窗口，然后回到 Chrome 使用插件。</p>
<ol><li>首次安装：打开 <code>chrome://extensions</code>，启用开发者模式。</li><li>选择「加载已解压的扩展程序」，选取本项目的 <code>extension</code> 文件夹。</li><li>打开获准获取音轨的 B 站视频，播放一下，再点击 LinguaFlow。</li></ol>
<p>首次识别需要下载模型，等待时间可能较长。关闭侧栏不影响转录；关闭本机服务窗口会停止所有任务。</p><p>下次使用只需双击 Start-LinguaFlow 启动文件，无需输入命令。</p></html>"""
