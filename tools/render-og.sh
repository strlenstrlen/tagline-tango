#!/usr/bin/env bash
# Render tools/og-image.html to og-image.png (1200x630) with headless Chrome.
set -euo pipefail
cd "$(dirname "$0")/.."
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
"$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
  --window-size=1200,630 --screenshot="$PWD/og-image.png" "file://$PWD/tools/og-image.html" 2>/dev/null
file og-image.png
