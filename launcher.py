"""Double-click launcher; uses only Python's standard library until setup finishes."""
import hashlib
import json
import os
from pathlib import Path
import socket
import subprocess
import sys
import time
from urllib.request import urlopen
import webbrowser

ROOT = Path(__file__).resolve().parent
URL = 'http://127.0.0.1:8765'


def ready():
    try:
        with urlopen(URL+'/health', timeout=1) as response:
            return json.load(response).get('service') == 'linguaflow'
    except Exception:
        return False


def port_busy():
    with socket.socket() as sock:
        return sock.connect_ex(('127.0.0.1',8765)) == 0


def prepare():
    env = ROOT/'.venv'
    python = env/('Scripts/python.exe' if os.name=='nt' else 'bin/python')
    if not python.exists():
        print('首次使用：正在创建本地环境…',flush=True)
        subprocess.run([sys.executable,'-m','venv',str(env)],check=True)
    requirements = ROOT/'requirements.txt'
    digest = hashlib.sha256(requirements.read_bytes()).hexdigest()
    stamp = env/'.linguaflow-requirements'
    if not stamp.exists() or stamp.read_text()!=digest:
        print('正在安装依赖，首次需要联网，可能等待几分钟…',flush=True)
        subprocess.run([str(python),'-m','pip','install','-r',str(requirements)],check=True)
        stamp.write_text(digest)
    return python


def main():
    if sys.version_info < (3,10):
        raise RuntimeError('请从 python.org 安装 Python 3.10 或更高版本，推荐 Python 3.12。')
    if ready():
        print('LinguaFlow 已在运行。');webbrowser.open(URL);return
    if port_busy():
        raise RuntimeError('8765 端口已被旧版服务或其他程序占用。请先关闭原来的服务窗口，再双击启动。')
    python = prepare()
    print('正在启动本机服务…',flush=True)
    process = subprocess.Popen([str(python),'-m','uvicorn','service:app','--app-dir',str(ROOT),
                                '--host','127.0.0.1','--port','8765','--no-access-log'],cwd=ROOT)
    try:
        for _ in range(120):
            if process.poll() is not None:
                raise RuntimeError('服务启动失败，请查看上方错误信息。')
            if ready():
                webbrowser.open(URL)
                print('服务已就绪，可以在 Chrome 使用 LinguaFlow。\n请保留此窗口；关闭窗口或按 Ctrl+C 会停止服务。',flush=True)
                process.wait();return
            time.sleep(.5)
        raise RuntimeError('服务启动超过一分钟，请检查上方日志后重试。')
    finally:
        if process.poll() is None:
            process.terminate()
            try:process.wait(timeout=10)
            except subprocess.TimeoutExpired:
                process.kill();process.wait()


if __name__=='__main__':
    try:main()
    except KeyboardInterrupt:print('\n服务已停止。')
    except Exception as exc:
        print('\n启动未完成：'+str(exc))
        input('按回车关闭，然后修复问题并重新双击启动。')
        sys.exit(1)
