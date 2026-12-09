# LinguaFlow · B 站原声字幕与复听

LinguaFlow 可以给 B 站视频生成原声字幕。想再听一遍某句话，点字幕旁的时间，视频就会跳回那一句。

## 第一次使用

准备一台装有 Chrome 的电脑（Chrome 116 或更新版本）。下面三种安装方式选一种即可。

### 轻量版（推荐）

1. [下载 LinguaFlow 轻量版（约 38 KB）](https://raw.githubusercontent.com/Xinyuan1629/linguaflow/main/dist/LinguaFlow-Lite.zip)。把压缩包完整解压到一个以后找得到的文件夹。
2. 打开解压后的文件夹。Mac 双击 **`LinguaFlow.command`**，Windows 双击 **`LinguaFlow.bat`**。
3. 第一次打开时请保持联网，等浏览器显示 **「LinguaFlow 已就绪」**，然后按下方「把 LinguaFlow 加到 Chrome」操作。弹出的窗口会显示进度，无需输入命令。

38 KB 是启动文件的下载大小。它会尽量使用电脑上已有的软件，缺少的部分会自动下载，占用额外空间。

### 完整版（从零配置环境）

选自己的电脑下载，完整解压后双击对应文件。

| 电脑 | 下载 | 解压后双击 |
|---|---|---|
| Mac（M 系列芯片） | [下载 Mac 完整版（约 105 MB）](https://github.com/Xinyuan1629/linguaflow/releases/download/v0.1.0-preview.1/LinguaFlow-Darwin-arm64.zip) | `LinguaFlow.command` |
| Windows（x64） | [下载 Windows 完整版（约 119 MB）](https://github.com/Xinyuan1629/linguaflow/releases/download/v0.1.0-preview.1/LinguaFlow-Windows-x64.zip) | `LinguaFlow.vbs` |

看到「LinguaFlow 已就绪」后，继续下面的「把 LinguaFlow 加到 Chrome」。当前提供预览版，Mac 版已测试启动和生成字幕，Windows 版尚待实机验证。

### 源码版（给开发者）

<details>
<summary>展开源码安装和启动命令</summary>

安装 Python 3.12，下载或克隆本仓库，在包含 `service.py` 的目录打开终端。

macOS / Linux

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m uvicorn service:app --host 127.0.0.1 --port 8765 --no-access-log
```

Windows PowerShell

```powershell
py -3 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn service:app --host 127.0.0.1 --port 8765 --no-access-log
```

首次执行以上三行。以后只需执行对应系统的最后一行，并保持终端打开。按 `Ctrl+C` 可停止服务。

也可以双击源码目录里的 `Start-LinguaFlow.command`（Mac）或 `Start-LinguaFlow.bat`（Windows），由脚本创建环境并启动服务。

</details>

## 把 LinguaFlow 加到 Chrome（只做一次）

1. 在 Chrome 地址栏输入 `chrome://extensions`，按回车。
2. 打开右上角的 **「开发者模式」**，点击 **「加载已解压的扩展程序」**。
3. 打开刚才解压的 LinguaFlow 文件夹，选中里面名叫 **`extension`** 的文件夹。点击 Chrome 工具栏的拼图图标，找到 LinguaFlow，点旁边的图钉即可固定。

## 生成第一段字幕

打开一个获准使用音轨的 B 站视频，播放一下。点 Chrome 工具栏的 LinguaFlow 图标，再点 **「为当前 B 站视频生成字幕」**。第一次使用还要联网下载语音模型，可能需要等一会儿。第一批字幕出现后，点时间就能复听，后面的字幕会继续显示。

下次重启电脑后，双击原来的启动文件即可。Chrome 会保留已经装好的扩展。遇到问题可查看[插件使用指南](插件使用指南.md)。

## 当前能做什么

| 功能 | 实际行为与边界 |
|---|---|
| 在 B 站生成字幕 | 支持普通 BV 视频页；需要可用且获准获取的独立音轨，不支持无独立音轨时回退下载视频 |
| 选择原声语言 | 默认自动识别，也可指定中文、英语、意大利语、日语、韩语、法语、德语、西班牙语或葡萄牙语；不是选择翻译目标语言 |
| 分批显示与复听 | 已识别的字幕显示到网页浮窗，点击秒数跳转；关闭侧栏后台继续，重新打开同一标签页和分集可恢复进度；仅点击取消才请求停止 |
| 按分集使用 | 分集来自页面 URL 的 `p` 参数；切集后重新点击生成 |
| 复用字幕 | Chrome 本地按 BV 号、分集、原声语言选项缓存成功生成的字幕 7 天；有效缓存命中时无需本地服务 |
| AI 优化与翻译 | 可选 ChatGPT 授权或 OpenAI API，结合标题、简介和字幕纠错；逐句译文共享原时间戳，支持预览和恢复原文 |
| 导出 | 浮窗导出已加载的 TXT / SRT；应用翻译后导出双语 |
| 本地识别 | 音频不上传到云端识别服务；获取音轨、首次下载模型权重仍需联网 |

网页浮窗会随页面刷新消失；再次点击生成可恢复有效缓存。缓存的是字幕，不是音频，重复打开不会延长有效期。直播、DRM、多播放器及 iframe 场景不在当前验证范围内。

## 技术路线与数据去向

```text
Chrome 侧栏：读取 BV 号、分集和语言，检查字幕缓存
  → 本机 FastAPI：调用 yt-dlp 获取独立音轨
  → PyAV：解码为 16 kHz 单声道样本，清除临时音轨文件
  → faster-whisper / CTranslate2：本机识别，生成词级时间戳
  → 服务按标点整理字幕，通过进度接口增量返回
  → 侧栏每秒轮询，将字幕注入网页浮窗
  → 点击时间戳设置 video.currentTime；完成后缓存字幕
```

这里使用的是独立音轨转写，不是捕获扬声器声音。报告中关于 `tabCapture`、AudioWorklet 的记录属于早期实验，不是当前扩展主流程。

B 站入口的临时音轨文件在解码后删除，解码样本在本机内存中用于识别；字幕写入 Chrome 本地存储。可选 AI 功能会把字幕、标题、简介和用户补充背景发送到 OpenAI，音频仍留在本机。

默认模型为 `small`，使用 CPU / int8；B 站入口采用 beam size 1。模型可以通过启动服务时的环境变量设置：

```sh
MODEL=medium .venv/bin/python -m uvicorn service:app --host 127.0.0.1 --port 8765 --no-access-log
```

`MODEL` 也可指定完整的本地 CTranslate2 模型目录。`DEVICE` 和 `PRECISION` 控制运行设备与精度；当前报告主要验证 CPU / int8，未验证本项目 GPU 部署。

## 精简公开版

本仓库包含完整主流程所需的 Chrome 扩展和本地服务。首次使用必须按上面的步骤启动服务；扩展不能独立完成音轨识别。

| 文件 | 用途 |
|---|---|
| `extension/` | 侧栏、缓存、字幕浮窗、复听、优化翻译交互和导出 |
| `service.py` | 音轨获取、本机识别、后台任务与取消 |
| `ai_service.py` | ChatGPT 授权、API 接入、字幕优化与翻译 |
| `transcribe_file.py` | 音频解码 |
| `requirements.txt` | 服务依赖 |

公开版不包含旧下载后本地播放方案、实验分段算法、测试媒体、基准数据、开发脚本或私有仓库历史。

## 状态与限制

实验性项目，尚未发布到 Chrome Web Store。识别和翻译可能有误，建议结合原声核对。取消在处理步骤边界生效，不能保证立即终止模型计算。AI 优化结果与译文目前仅用于侧栏会话，请及时导出。ChatGPT 授权的可用性取决于账户；也可使用 API。

从不同本地路径加载扩展可能生成不同扩展 ID，已有版本缓存不会自动迁移。仅处理自己拥有或获准获取的媒体。

允许个人学习、研究及非商业使用。
