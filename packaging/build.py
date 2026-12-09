"""Build a relocatable download on the target OS. Requires uv and Python 3.10+."""
import os
import platform
import shutil
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory() as tmp:
    stage = Path(tmp)
    app = stage / "LinguaFlow"
    app.mkdir()
    runtimes = stage / "runtimes"
    subprocess.run(["uv", "python", "install", "3.12", "--install-dir", runtimes, "--no-bin"], check=True)
    shutil.copytree(next(runtimes.glob("cpython-3.12.*")), app / "runtime", symlinks=False)
    windows = os.name == "nt"
    interpreter = app / "runtime" / ("python.exe" if windows else "bin/python3")
    subprocess.run(["uv", "pip", "install", "--python", interpreter, "--break-system-packages",
                    "-r", ROOT / "requirements.txt"], check=True)
    for name in ["service.py", "ai_service.py", "transcribe_file.py", "launcher.py"]:
        shutil.copy2(ROOT / name, app / name)
    shutil.copytree(ROOT / "extension", app / "extension")
    shutil.copy2(ROOT / "packaging" / "start.py", app / "start.py")
    if windows:
        (app / "LinguaFlow.vbs").write_text('Set shell = CreateObject("WScript.Shell")\n'
            'shell.CurrentDirectory = CreateObject("Scripting.FileSystemObject").GetParentFolderName(WScript.ScriptFullName)\n'
            'shell.Run """runtime\\pythonw.exe"" -E -s ""start.py""", 0, False\n')
    else:
        entry = app / "LinguaFlow.command"
        entry.write_text('#!/bin/sh\ncd "$(dirname "$0")" || exit 1\n'
                         'nohup ./runtime/bin/python3 -E -s start.py </dev/null >/dev/null 2>&1 &\n')
        entry.chmod(0o755)
    output = ROOT / "dist" / f"LinguaFlow-{platform.system()}-{platform.machine()}"
    output.parent.mkdir(exist_ok=True)
    print(shutil.make_archive(str(output), "zip", stage, "LinguaFlow"))
