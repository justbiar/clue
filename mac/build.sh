#!/bin/bash
# Builds Clue.app (self-contained by default, with server and page files inside Contents/Resources/app).
# Usage: ./mac/build.sh [output_dir]
# Env:
#   VERSION       Version for Info.plist (default: package.json version)
#   UNIVERSAL     Set to 1 to build an arm64 + x86_64 universal binary
#   DEFTER_KOK    Optional repo path to run from directly (skips bundling Resources/app; used by kur.sh --dev)
#   DEFTER_NODE   Optional fallback path to node (omitted in release builds)
#   SIGN_IDENTITY Developer ID signing identity (default: ad-hoc "-")
set -euo pipefail
cd "$(dirname "$0")/.."

OUT_DIR="${1:-dist}"
VERSION="${VERSION:-$(sed -n 's/.*"version": *"\([^"]*\)".*/\1/p' package.json | head -n 1)}"
VERSION="${VERSION#v}"
UNIVERSAL="${UNIVERSAL:-0}"
DEFTER_KOK="${DEFTER_KOK:-}"
DEFTER_NODE="${DEFTER_NODE:-}"
SIGN_IDENTITY="${SIGN_IDENTITY:-}"

xml_escape() {
  printf '%s' "$1" | sed -e 's/&/\&amp;/g' -e 's/</\&lt;/g' -e 's/>/\&gt;/g'
}

T="$(mktemp -d)"
A="$T/Clue.app"
trap 'rm -rf "$T"' EXIT

mkdir -p "$A/Contents/MacOS" "$A/Contents/Resources" "$T/s.iconset"

if [ "$UNIVERSAL" = "1" ]; then
  swiftc -O -target arm64-apple-macos13.0 -o "$T/defter-arm64" mac/main.swift -framework Cocoa -framework WebKit &
  swiftc -O -target x86_64-apple-macos13.0 -o "$T/defter-x86_64" mac/main.swift -framework Cocoa -framework WebKit &
  swift mac/simge.swift "$T/simge.png" &
  wait %1; wait %2; wait %3
  lipo -create "$T/defter-arm64" "$T/defter-x86_64" -output "$A/Contents/MacOS/defter"
else
  swiftc -O -o "$A/Contents/MacOS/defter" mac/main.swift -framework Cocoa -framework WebKit &
  swift mac/simge.swift "$T/simge.png" &
  wait %1; wait %2
fi

for s in 16 32 128 256 512; do
  sips -z $s $s "$T/simge.png" --out "$T/s.iconset/icon_${s}x${s}.png" >/dev/null
  sips -z $((s*2)) $((s*2)) "$T/simge.png" --out "$T/s.iconset/icon_${s}x${s}@2x.png" >/dev/null
done
iconutil -c icns "$T/s.iconset" -o "$A/Contents/Resources/simge.icns"

KOK_PLIST=""
if [ -n "$DEFTER_KOK" ]; then
  KOK_PLIST="<key>DefterKok</key><string>$(xml_escape "$DEFTER_KOK")</string>"
else
  # Bundle server and page files so Clue.app does not depend on the cloned folder
  mkdir -p "$A/Contents/Resources/app"
  cp package.json fiyatlar.json "$A/Contents/Resources/app/"
  for f in *.mjs; do
    [ "$f" = "test.mjs" ] && continue
    cp "$f" "$A/Contents/Resources/app/"
  done
  ditto public "$A/Contents/Resources/app/public"
fi

NODE_PLIST=""
if [ -n "$DEFTER_NODE" ]; then
  NODE_PLIST="<key>DefterNode</key><string>$(xml_escape "$DEFTER_NODE")</string>"
fi

cat > "$A/Contents/Info.plist" <<PL
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleName</key><string>Clue</string>
<key>CFBundleIdentifier</key><string>dev.clue.app</string>
<key>CFBundleExecutable</key><string>defter</string>
<key>CFBundleIconFile</key><string>simge</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleShortVersionString</key><string>$(xml_escape "$VERSION")</string>
<key>CFBundleVersion</key><string>$(xml_escape "$VERSION")</string>
<key>LSMinimumSystemVersion</key><string>13.0</string>
<key>NSHighResolutionCapable</key><true/>
${KOK_PLIST}
${NODE_PLIST}
<key>NSDesktopFolderUsageDescription</key><string>Clue shows and edits the Markdown files in your Desktop folders.</string>
<key>NSMicrophoneUsageDescription</key><string>Clue listens only while you use voice input. Claude turns your speech into text.</string>
<key>NSAppTransportSecurity</key><dict><key>NSAllowsLocalNetworking</key><true/></dict>
</dict></plist>
PL

if [ -n "$SIGN_IDENTITY" ]; then
  codesign --force --options runtime --timestamp --sign "$SIGN_IDENTITY" "$A/Contents/MacOS/defter"
  codesign --force --options runtime --timestamp --sign "$SIGN_IDENTITY" "$A"
else
  codesign --force --deep --sign - "$A"
fi

mkdir -p "$OUT_DIR"
rm -rf "$OUT_DIR/Clue.app"
ditto "$A" "$OUT_DIR/Clue.app"
echo "Built: $OUT_DIR/Clue.app (v$VERSION)"
