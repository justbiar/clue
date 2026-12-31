#!/bin/bash
# Clue.app'i derler ve ~/Applications içine koyar.
# Varsayılan olarak sunucu ve sayfa dosyalarını içinde taşır.
# --dev verilirse klonlanan klasörden çalışır (kod değişiklikleri yeniden derlemeden görünür).
set -euo pipefail
cd "$(dirname "$0")/.."

DEV_KOK=""
if [ "${1:-}" = "--dev" ]; then
  DEV_KOK="$(pwd)"
elif [ "$#" -gt 0 ]; then
  echo "Usage: ./mac/kur.sh [--dev]" >&2
  exit 1
fi

HEDEF="$HOME/Applications/Clue.app"
T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT
DEFTER_KOK="$DEV_KOK" DEFTER_NODE="$(command -v node || true)" bash mac/build.sh "$T"
mkdir -p "$HOME/Applications"
rm -rf "$HEDEF"; ditto "$T/Clue.app" "$HEDEF"
[ -e "$HOME/Desktop/Clue" ] || [ -L "$HOME/Desktop/Clue" ] || ln -s "$HEDEF" "$HOME/Desktop/Clue"
if [ -n "$DEV_KOK" ]; then
  echo "Installed (dev, running from $DEV_KOK): $HEDEF"
else
  echo "Installed: $HEDEF"
fi
