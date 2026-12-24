#!/bin/bash
# paquet.sh <ipa to make>, or paquet.sh <app to make> essai for the simulator of this Mac: with the tools of Xcode alone, no project.
# The ipa is not signed: AltStore or Sideloadly signs it with the Apple account of whoever installs it
set -euo pipefail
out=$1; case $out in /*) ;; *) out=$PWD/$out;; esac
cd "$(dirname "$0")"
sdk=iphoneos target=arm64-apple-ios15.0 essai=
if [ "${2:-}" = essai ]; then sdk=iphonesimulator target=$(uname -m)-apple-ios15.0-simulator essai=-DESSAI; fi
rm -rf target; app=target/Payload/Rook.app; mkdir -p "$app" "$(dirname "$out")"
xcrun -sdk $sdk swiftc -O -parse-as-library -target $target $essai Rook.swift -o "$app/Rook"
cp Info.plist "$app/"
plutil -insert CFBundleSupportedPlatforms -json "[\"$([ $essai ] && echo iPhoneSimulator || echo iPhoneOS)\"]" "$app/Info.plist"
plutil -insert DTPlatformName -string $sdk "$app/Info.plist"
icon() { sips -z "$2" "$2" ../../rust/icons/128x128@2x.png --out "$app/$1.png" > /dev/null; }
icon Icon60x60@2x 120; icon Icon60x60@3x 180; icon Icon76x76@2x~ipad 152
../pages.sh "$PWD/$app/pages"
if [ $essai ]; then
  cp ../essai.js "$app/"; codesign --force --sign - "$app"
  rm -rf "$out"; mv "$app" "$out"
else
  printf 'APPL????' > "$app/PkgInfo"
  rm -f "$out"; (cd target && zip -qr "$out" Payload)
fi
