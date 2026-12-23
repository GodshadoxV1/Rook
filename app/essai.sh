#!/bin/bash
# essai.sh <file> <program> <seconds> <picture>: installs what has just been made as its user will, opens it, and keeps a picture of the screen
set -euo pipefail
cd "$(dirname "$0")"
if [ "$(uname)" = Darwin ]; then
  hdiutil attach -nobrowse -quiet "$1"
  rm -rf "/Applications/$2.app"
  cp -R "/Volumes/$2/$2.app" /Applications/
  hdiutil detach -quiet "/Volumes/$2"
  codesign --verify --deep --strict "/Applications/$2.app"
  open "/Applications/$2.app"
else
  case $1 in *rust*) silent=/S;; *) silent=/qn;; esac
  MSYS_NO_PATHCONV=1 "./$1" $silent
  cmd //c start "" "$(cygpath -w "$(find "$APPDATA/Microsoft/Windows/Start Menu/Programs" -name "$2.lnk")")"
fi
"$EYE" Essai.java "$3" "vues/$4.png"
# and closes it: nothing to close means that it did not hold
if [ "$(uname)" = Darwin ]; then pkill -f "/Applications/$2.app/Contents/MacOS/"; else taskkill //F //IM "$2.exe"; fi
sleep 3
