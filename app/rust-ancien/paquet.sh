#!/bin/bash
# paquet.sh <file to make>: on a Mac, builds the program for old Macs with an Intel chip and packs it. The file goes to app/out
set -euo pipefail
cd "$(dirname "$0")"
export MACOSX_DEPLOYMENT_TARGET=12.0 CEF_PATH=$PWD/target/chromium
./chromium.sh "$CEF_PATH"
cargo test --locked --target x86_64-apple-darwin
cargo build --release --locked --target x86_64-apple-darwin
made=target/x86_64-apple-darwin/release
rm -rf target/paquet; mkdir -p target/paquet ../out
app=target/paquet/Rook.app

# bundle <folder> <name> <identifier> <executable> <more of Info.plist>
bundle() {
  mkdir -p "$1/Contents/MacOS"
  cp "$4" "$1/Contents/MacOS/$2"
  cat > "$1/Contents/Info.plist" <<P
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleName</key><string>$2</string>
<key>CFBundleDisplayName</key><string>$2</string>
<key>CFBundleExecutable</key><string>$2</string>
<key>CFBundleIdentifier</key><string>$3</string>
<key>CFBundleInfoDictionaryVersion</key><string>6.0</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleShortVersionString</key><string>1.0.0</string>
<key>CFBundleVersion</key><string>1.0.0</string>
<key>CFBundleDevelopmentRegion</key><string>fr</string>
<key>LSMinimumSystemVersion</key><string>$MACOSX_DEPLOYMENT_TARGET</string>
<key>LSEnvironment</key><dict><key>MallocNanoZone</key><string>0</string></dict>
<key>NSHighResolutionCapable</key><true/>
<key>NSSupportsAutomaticGraphicsSwitching</key><true/>
$5
</dict></plist>
P
}
id=io.github.godshadoxv1.rook.ancien
bundle $app Rook $id $made/rook '<key>CFBundleIconFile</key><string>icon.icns</string><key>LSApplicationCategoryType</key><string>public.app-category.board-games</string>'
mkdir -p $app/Contents/Resources $app/Contents/Frameworks
cp ../rust/icons/icon.icns $app/Contents/Resources/
../mobile/pages.sh "$PWD/$app/Contents/Resources/pages"
cp "$CEF_PATH/CREDITS.html" $app/Contents/Resources/chromium-licences.html
frame="$app/Contents/Frameworks/Chromium Embedded Framework.framework"
cp -R "$CEF_PATH/Chromium Embedded Framework.framework" $app/Contents/Frameworks/
find "$frame/Resources" -maxdepth 1 -name '*.lproj' ! -name 'fr.lproj' ! -name 'en.lproj' -exec rm -r {} + # the program only speaks French, and Chromium falls back on English
for kind in '' ' (GPU)' ' (Renderer)' ' (Plugin)' ' (Alerts)'; do # the names Chromium looks for
  bundle "$app/Contents/Frameworks/Rook Helper$kind.app" "Rook Helper$kind" $id.helper $made/rook-aide '<key>LSUIElement</key><string>1</string>'
done

# no paid account: signed by nobody, from the inside out
find "$frame/Libraries" -name '*.dylib' -exec codesign --force --sign - {} \;
codesign --force --sign - "$frame"
for helper in $app/Contents/Frameworks/*.app; do codesign --force --sign - "$helper"; done
codesign --force --sign - $app
codesign --verify --deep --strict $app

ln -s /Applications target/paquet/Applications
hdiutil create -quiet -volname Rook -srcfolder target/paquet -fs HFS+ -format ULMO -ov "../out/$1"
