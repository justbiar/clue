#!/bin/bash
# Clue.app'i derler ve ~/Applications içine koyar. Uygulama sunucu ve sayfa dosyalarını içinde taşır.
set -euo pipefail
cd "$(dirname "$0")/.."
HEDEF="$HOME/Applications/Clue.app"
T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT
DEFTER_NODE="$(command -v node || true)" bash mac/build.sh "$T"
mkdir -p "$HOME/Applications"
rm -rf "$HEDEF"; ditto "$T/Clue.app" "$HEDEF"
[ -e "$HOME/Desktop/Clue" ] || [ -L "$HOME/Desktop/Clue" ] || ln -s "$HEDEF" "$HOME/Desktop/Clue"
echo "Installed: $HEDEF"
