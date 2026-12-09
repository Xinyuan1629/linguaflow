#!/bin/bash
set -eu
cd "$(dirname "$0")"
run() {
  local py
  for py in "$HOME/.linguaflow/env/bin/python" .venv/bin/python runtime/bin/python3 python3 /opt/homebrew/bin/python3 /usr/local/bin/python3 /Library/Frameworks/Python.framework/Versions/3.12/bin/python3; do
    if [[ "$(command -v "$py" || true)" == /usr/bin/python3 ]] && ! xcode-select -p >/dev/null 2>&1; then continue; fi
    if "$py" -c 'import sys, venv; assert (3,10) <= sys.version_info[:2] <= (3,13)' >/dev/null 2>&1; then
      "$py" lite.py
      return $?
    fi
  done
  local uv="$HOME/.linguaflow/tools/uv"
  if command -v uv >/dev/null; then uv=$(command -v uv); fi
  if [[ ! -x "$uv" ]]; then
    local installer
    installer=$(mktemp) || return 1
    curl -fLsS https://astral.sh/uv/0.11.28/install.sh -o "$installer" && UV_UNMANAGED_INSTALL="$HOME/.linguaflow/tools" sh "$installer" || return 1
    rm -f "$installer"
  fi
  "$uv" run --no-project --python 3.12 -- python lite.py
}
run || { echo '启动失败，请查看上面的错误并重新双击。'; read -r; exit 1; }
