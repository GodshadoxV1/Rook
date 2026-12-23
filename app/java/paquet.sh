#!/bin/bash
# paquet.sh <file to make> <maven arguments>: packs the program for the system this runs on, with the Java of JAVA_HOME.
# The file goes to app/out. The program itself stays in target/, ready to open
set -euo pipefail
cd "$(dirname "$0")"
file=$1; shift
rm -rf target
mvn -B -q package "$@"
mac= sep=:; case $OSTYPE in darwin*) mac=1;; msys*|cygwin*) sep=';';; esac
java -ea -cp "target/test-classes${sep}target/app/*" RookTest

common=(--name Rook --app-version 1.0.0 --vendor Rook --description "Jeu d’échecs" --input target/app --main-jar rook-1.0.0.jar --main-class Rook
  --add-modules java.desktop,java.logging,java.management,java.naming,jdk.unsupported,jdk.crypto.ec
  --jlink-options '--strip-debug --no-header-files --no-man-pages'
  --java-options '-Drook.pages=$APPDIR')
if [ $mac ]; then
  for p in sun.awt sun.lwawt sun.lwawt.macosx; do common+=(--java-options "--add-opens=java.desktop/$p=ALL-UNNAMED"); done
  jpackage --type app-image "${common[@]}" --icon ../rust/icons/icon.icns --mac-package-identifier io.github.godshadoxv1.rook.java --dest target
  codesign --verify --deep --strict target/Rook.app || codesign --force --deep --sign - target/Rook.app # Java 17 leaves an Intel program unsigned
  for f in MacOS/Rook runtime/Contents/Home/lib/server/libjvm.dylib; do echo "$f"; otool -l "target/Rook.app/Contents/$f" | grep -E "minos|version [0-9]+\."; done # the oldest macOS they start on
  jpackage --type dmg --name Rook --app-version 1.0.0 --app-image target/Rook.app --dest target/paquet
else
  jpackage --type app-image "${common[@]}" --icon ../rust/icons/icon.ico --dest target
  jpackage --type exe "${common[@]}" --icon ../rust/icons/icon.ico --win-per-user-install --win-menu --win-shortcut --win-upgrade-uuid 6f1d3c1e-5b0e-4a37-9d55-6b8b9b1f0c21 --dest target/paquet
fi
mkdir -p ../out
mv target/paquet/* "../out/$file"
