#!/bin/sh
# Construit ../Installer-Imprimante-LEONE.exe (depuis Linux : sudo apt install mingw-w64).
set -e
cd "$(dirname "$0")"
python3 - <<'PY'
src = open("installer.ps1", "rb").read().decode("utf-8")
esc = src.replace("\\", "\\\\").replace('"', '\\"').replace("\r", "").split("\n")
open("script.h", "w").write("static const char LEONE_PS1[] =\n" + "\n".join('  "%s\\r\\n"' % l for l in esc) + ";\n")
PY
x86_64-w64-mingw32-windres -c 65001 installer.rc -O coff -o installer.res
x86_64-w64-mingw32-gcc -O2 -s -municode -mwindows -o ../Installer-Imprimante-LEONE.exe installer.c installer.res -lshell32
rm -f installer.res script.h
echo "OK : printer/Installer-Imprimante-LEONE.exe"
