#!/bin/bash
# chromium.sh <folder>: the Chromium that the cef library expects, arranged as it does. Its own download gives up: the list of the versions has outgrown the 10 MB it accepts
set -euo pipefail
version=150.0.14+g7c1aa68+chromium-150.0.7871.129
case $(uname) in
  Darwin) system=macosx64 sum=c0591785a04404e2301cb1e216b6508231445dde;;
  *) system=linux64 sum=2e2f9915f134d237ac4fd7b8c6ad893bfc6cc544;; # to try the program elsewhere than on a Mac
esac
[ -e "$1/archive.json" ] && exit
name=cef_binary_${version}_${system}_minimal.tar.bz2
rm -rf "$1"; mkdir -p "$1/tout"
curl -fsSL --retry 5 -o "$1/$name" "https://cef-builds.spotifycdn.com/${name//+/%2B}"
echo "$sum  $1/$name" | shasum -c
tar xjf "$1/$name" -C "$1/tout" --strip-components 1
mv "$1"/tout/{Release/*,CMakeLists.txt,cmake,include,libcef_dll,CREDITS.html} "$1/"
[ $system = macosx64 ] || mv "$1"/tout/Resources/* "$1/"
rm -rf "$1/tout" "$1/$name"
echo "{\"type\":\"minimal\",\"name\":\"$name\",\"sha1\":\"$sum\"}" > "$1/archive.json"
