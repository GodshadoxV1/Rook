#!/bin/bash
# essai.sh <file> <program> <seconds> <picture> <macOS>: installs what has just been made as its user will, opens it for the first time, and keeps
# a picture of the screen. On a Mac, checks as well that all of it starts on the macOS announced in LISEZMOI.md
set -euo pipefail
: "${CI:?for the machines that build: it replaces the installed program and erases its files}"
cd "$(dirname "$0")"
if [ "$(uname)" = Darwin ]; then
  app="/Applications/$2.app"
  rm -rf "$app" ~/Library/Application\ Support/io.github.godshadoxv1.rook* ~/Library/WebKit/io.github.godshadoxv1.rook
  hdiutil attach -nobrowse -quiet "$1"
  cp -R "/Volumes/$2/$2.app" /Applications/
  hdiutil detach -quiet -force "/Volumes/$2" # still mounted, it would be tried in place of the next one
  codesign --verify --deep --strict "$app"
  open "$app"
else
  rm -rf "$LOCALAPPDATA"/io.github.godshadoxv1.rook*
  MSYS_NO_PATHCONV=1 "./$1" /S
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
  open "$app"; sleep 3; screencapture -x "vues/$4-menus.png"
  pgrep -f "$app/Contents/MacOS/"
  perl -e 'alarm 30; exec @ARGV' osascript -e "quit app \"$app\"" # as ⌘Q does: it must let the program end, and not only ask for it
  for _ in $(seq 10); do pgrep -f "$app/Contents/MacOS/" >/dev/null || break; sleep 1; done
  if pgrep -f "$app/Contents/MacOS/"; then echo "still open after a request to quit"; exit 1; fi
  # "Rook Helper (GPU)" and its like are left out: otool takes brackets for a member of an archive, and they are copies of "Rook Helper"
  needed=$(find "$app" -type f \( -name '*.dylib' -o -perm +111 \) ! -name '*(*' -exec otool -arch all -l {} \; |
    awk '/^\// { f = $0 } $1 == "cmd" { c = $2 } c == "LC_BUILD_VERSION" && $1 == "minos" || c == "LC_VERSION_MIN_MACOSX" && $1 == "version" { print $2, f }' | sort -V | tail -1)
  echo "macOS $needed needed, $5 announced"
  [ "$(printf '%s\n' "${needed%% *}" "$5" | sort -V | tail -1)" = "$5" ]
else
  taskkill //F //IM "$2.exe"
  du -sh "$LOCALAPPDATA/$2"
fi
sleep 3
