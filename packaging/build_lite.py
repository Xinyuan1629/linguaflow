from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]
output = root / "dist/LinguaFlow-Lite.zip"
output.parent.mkdir(exist_ok=True)
with ZipFile(output, "w", ZIP_DEFLATED) as archive:
    for name in ["ai_service.py", "service.py", "transcribe_file.py", "requirements.txt", "launcher.py"]:
        archive.write(root / name, "LinguaFlow/" + name)
    for path in [root / "packaging/start.py", *(root / "packaging/lite").iterdir()]:
        if path.is_file():
            archive.write(path, "LinguaFlow/" + path.name)
    for path in (root / "extension").rglob("*"):
        if path.is_file() and not path.name.startswith("."):
            archive.write(path, "LinguaFlow/" + str(path.relative_to(root)))
print(output, output.stat().st_size)
