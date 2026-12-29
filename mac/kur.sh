#!/bin/bash
# Clue.app'i derler ve ~/Applications içine koyar. Proje klasörü taşınırsa yeniden çalıştır.
set -euo pipefail
cd "$(dirname "$0")/.."
KOK="$(pwd)"; NODE="$(command -v node)"; HEDEF="$HOME/Applications/Clue.app"
T="$(mktemp -d)"; A="$T/Clue.app"; trap 'rm -rf "$T"' EXIT
mkdir -p "$A/Contents/MacOS" "$A/Contents/Resources" "$T/s.iconset" "$HOME/Applications"
swiftc -O -o "$A/Contents/MacOS/defter" mac/main.swift -framework Cocoa -framework WebKit &
swift mac/simge.swift "$T/simge.png" &
wait %1; wait %2
for s in 16 32 128 256 512; do
  sips -z $s $s "$T/simge.png" --out "$T/s.iconset/icon_${s}x${s}.png" >/dev/null
  sips -z $((s*2)) $((s*2)) "$T/simge.png" --out "$T/s.iconset/icon_${s}x${s}@2x.png" >/dev/null
done
iconutil -c icns "$T/s.iconset" -o "$A/Contents/Resources/simge.icns"
cat > "$A/Contents/Info.plist" <<PL
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleName</key><string>Clue</string>
<key>CFBundleIdentifier</key><string>dev.clue.app</string>
<key>CFBundleExecutable</key><string>defter</string>
<key>CFBundleIconFile</key><string>simge</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleShortVersionString</key><string>2.0</string>
<key>LSMinimumSystemVersion</key><string>13.0</string>
<key>NSHighResolutionCapable</key><true/>
<key>DefterKok</key><string>$KOK</string>
<key>DefterNode</key><string>$NODE</string>
<key>NSDesktopFolderUsageDescription</key><string>Clue shows and edits the Markdown files in your Desktop folders.</string>
<key>NSMicrophoneUsageDescription</key><string>Clue listens only while you use voice input. Claude turns your speech into text.</string>
<key>NSAppTransportSecurity</key><dict><key>NSAllowsLocalNetworking</key><true/></dict>
</dict></plist>
PL
codesign --force --sign - "$A"
rm -rf "$HEDEF"; ditto "$A" "$HEDEF"
[ -e "$HOME/Desktop/Clue" ] || [ -L "$HOME/Desktop/Clue" ] || ln -s "$HEDEF" "$HOME/Desktop/Clue"
echo "Installed: $HEDEF"
