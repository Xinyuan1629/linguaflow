#!/bin/bash
cd -- "$(dirname -- "$0")" || exit 1
for candidate in /Library/Frameworks/Python.framework/Versions/3.12/bin/python3 /opt/homebrew/bin/python3 python3; do
  if "$candidate" -c 'import sys; sys.exit(sys.version_info < (3,10))' 2>/dev/null; then
    exec "$candidate" launcher.py
  fi
done
printf '\n请先从 https://www.python.org/downloads/ 安装 Python 3.12，然后重新双击此文件。\n'
read -r -p '按回车关闭…'
