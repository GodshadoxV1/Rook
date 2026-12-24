#!/bin/bash
# paquet.sh <apk to make> [debug]: packs the program with the tools of the Android SDK alone (ANDROID_HOME). It is signed with the key of
# ROOK_KEY (a .p12 file) and ROOK_KEY_PASS. An update must carry the same key; without one, a throwaway key is made, for tests only
set -euo pipefail
out=$(realpath -m "$1"); debug=${2:+--debug-mode}
cd "$(dirname "$0")"
tools=$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1); jar=$ANDROID_HOME/platforms/android-34/android.jar
rm -rf target; mkdir -p target/{assets,classes,gen,res/mipmap-xxxhdpi} "$(dirname "$out")"
../pages.sh "$PWD/target/assets/pages"
cp ../../rust/icons/128x128@2x.png target/res/mipmap-xxxhdpi/icon.png
"$tools/aapt2" compile --dir res -o target/a.zip
"$tools/aapt2" compile --dir target/res -o target/b.zip
"$tools/aapt2" link $debug -I "$jar" --manifest AndroidManifest.xml --min-sdk-version 26 --target-sdk-version 34 --version-code "${ROOK_VERSION:-1}" --version-name "1.0.${ROOK_VERSION:-1}" \
  -A target/assets --java target/gen -o target/a.apk target/a.zip target/b.zip
javac --release 11 -cp "$jar" -d target/classes Rook.java $(find target/gen -name '*.java')
"$tools/d8" --release --min-api 26 --lib "$jar" --output target $(find target/classes -name '*.class')
(cd target && zip -q a.apk classes.dex)
"$tools/zipalign" -f 4 target/a.apk target/b.apk
if [ -z "${ROOK_KEY:-}" ]; then
  ROOK_KEY=target/key.p12 ROOK_KEY_PASS=essai-seulement
  keytool -genkeypair -keystore $ROOK_KEY -storetype PKCS12 -storepass $ROOK_KEY_PASS -alias rook -keyalg RSA -keysize 3072 -validity 1 -dname CN=essai
fi
ROOK_KEY_PASS=$ROOK_KEY_PASS "$tools/apksigner" sign --ks "$ROOK_KEY" --ks-pass env:ROOK_KEY_PASS --out "$out" target/b.apk
"$tools/apksigner" verify "$out"
