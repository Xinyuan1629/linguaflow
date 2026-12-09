import time
import webbrowser
from pathlib import Path
from threading import Thread

from launcher import URL, ready


def show_page():
    for _ in range(120):
        if ready():
            webbrowser.open(URL)
            return
        time.sleep(0.5)


if __name__ == "__main__":
    if ready():
        webbrowser.open(URL)
    else:
        logs = Path.home() / ".linguaflow"
        logs.mkdir(exist_ok=True)
        with (logs / "startup.log").open("a") as log:
            import sys
            sys.stdout = sys.stderr = log
            import uvicorn
            Thread(target=show_page, daemon=True).start()
            uvicorn.run("service:app", host="127.0.0.1", port=8765, access_log=False)
