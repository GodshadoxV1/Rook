#!/bin/bash
# essai.sh <file> <program> <seconds> <picture> <macOS>: installs what has just been made as its user will, opens it for the first time, and keeps
# a picture of the screen. On a Mac, checks as well that all of it starts on the macOS announced in LISEZMOI.md
set -euo pipefail
: "${CI:?for the machines that build: it replaces the installed program and erases its files}"
cd "$(dirname "$0")"
if [ "$(uname)" = Darwin ]; then
  app="/Applications/$2.app" data=~/Library/Application\ Support/io.github.godshadoxv1.rook.java
  rm -rf "$app" "$data" ~/Library/WebKit/io.github.godshadoxv1.rook; mkdir "$data"
  hdiutil attach -nobrowse -quiet "$1"
  cp -R "/Volumes/$2/$2.app" /Applications/
  hdiutil detach -quiet -force "/Volumes/$2" # still mounted, it would be tried in place of the next one
  codesign --verify --deep --strict "$app"
  open "$app"
else
  case $1 in *rust*) silent=/S;; *) silent=/qn;; esac
  rm -rf "$LOCALAPPDATA"/io.github.godshadoxv1.rook*
  MSYS_NO_PATHCONV=1 "./$1" $silent
  cmd //c start "" "$(cygpath -w "$(find "$APPDATA/Microsoft/Windows/Start Menu/Programs" -name "$2.lnk")")"
fi
"$EYE" Essai.java "$3" "vues/$4.png"
# the whole Stockfish, which the page fetches at the first opening and keeps in its database: two parts of 40 MB
kept=0
for _ in $(seq 40); do
  kept=$(find ~/Library/WebKit ~/Library/Application\ Support/io.github.godshadoxv1.rook* "${LOCALAPPDATA:-/none}"/io.github.godshadoxv1.rook* -ipath '*indexeddb*' -size +35M 2>/dev/null | wc -l || true)
  [ $kept -ge 2 ] && break
  sleep 3
done
echo "$kept parts of the whole Stockfish kept"
[ $kept -ge 2 ]
# and closes it: nothing to close means that it did not hold
if [ "$(uname)" = Darwin ]; then
  pkill -f "$app/Contents/MacOS/"
  # "jcef Helper (GPU)" and its like are left out: otool takes brackets for a member of an archive, and they are copies of "jcef Helper"
  needed=$(find "$app" "$data" -type f \( -name '*.dylib' -o -perm +111 \) ! -name '*(*' -exec otool -arch all -l {} \; |
    awk '/^\// { f = $0 } $1 == "cmd" { c = $2 } c == "LC_BUILD_VERSION" && $1 == "minos" || c == "LC_VERSION_MIN_MACOSX" && $1 == "version" { print $2, f }' | sort -V | tail -1)
  echo "macOS $needed needed, $5 announced"
  [ "$(printf '%s\n' "${needed%% *}" "$5" | sort -V | tail -1)" = "$5" ]
else
  taskkill //F //IM "$2.exe"
  du -sh "$LOCALAPPDATA/$2"
fi
sleep 3
