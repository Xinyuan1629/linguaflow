"""Install missing dependencies in a per-user environment shared across upgrades."""
import os
import subprocess
import sys
from pathlib import Path

from launcher import ROOT, URL, port_busy, ready
import webbrowser

STATE = Path.home() / ".linguaflow"
RELATIVE_PYTHON = Path("Scripts/python.exe" if os.name == "nt" else "bin/python")
CHECK = """
import service, transcribe_file, yt_dlp, uvicorn, jwt, cryptography
from importlib.metadata import version
from packaging.requirements import Requirement
from pathlib import Path
for line in Path('requirements.txt').read_text().splitlines():
    if line.strip():
        req = Requirement(line)
        assert version(req.name) in req.specifier
"""


def compatible(python):
    return python.is_file() and subprocess.run(
        [python, "-c", CHECK], cwd=ROOT, stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL
    ).returncode == 0


def main():
    if ready():
        webbrowser.open(URL)
        return
    if port_busy():
        raise RuntimeError("请先关闭占用 8765 端口的程序，再重新启动。")
    shared = STATE / "env" / RELATIVE_PYTHON
    candidates = [shared, ROOT / ".venv" / RELATIVE_PYTHON,
                  ROOT / "runtime" / ("python.exe" if os.name == "nt" else "bin/python3"),
                  Path(sys.executable)]
    python = next((p for p in candidates if compatible(p)), None)
    if python is None:
        print("首次准备字幕识别环境，请保留此窗口…", flush=True)
        if not shared.is_file():
            subprocess.run([sys.executable, "-m", "venv", STATE / "env"], check=True)
        subprocess.run([shared, "-m", "pip", "install", "--no-cache-dir",
                        "-r", ROOT / "requirements.txt"], check=True)
        python = shared
    STATE.mkdir(exist_ok=True)
    with (STATE / "startup.log").open("a") as log:
        subprocess.Popen([python, ROOT / "start.py"], cwd=ROOT,
                         stdin=subprocess.DEVNULL, stdout=log, stderr=log,
                         start_new_session=os.name != "nt",
                         creationflags=subprocess.CREATE_NO_WINDOW if os.name == "nt" else 0)


if __name__ == "__main__":
    main()
