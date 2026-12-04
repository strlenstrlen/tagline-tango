#!/usr/bin/env bash
# Build a deployable archive. Files sit at the archive root, so you can expand it
# straight into any web directory (Apache, nginx, S3, GitHub Pages, ...).
#
#   ./build.sh v1.1.0
#   SITE_URL=https://example.com/tagline-tango/ ./build.sh v1.1.0
#
# SITE_URL (optional) is where the game will be served. When set, the social-sharing
# tags get absolute URLs, which Facebook, LinkedIn, Slack and X need to show the preview image.
set -euo pipefail
cd "$(dirname "$0")"

VERSION="${1:-$(git describe --tags --always 2>/dev/null || echo dev)}"
NAME="tagline-tango-${VERSION}"
FILES=(index.html favicon.svg og-image.png css js logos)

rm -rf dist && mkdir -p dist/stage
cp -R "${FILES[@]}" dist/stage/

if [[ -n "${SITE_URL:-}" ]]; then
  [[ "$SITE_URL" == */ ]] || SITE_URL="${SITE_URL}/"
  python3 -I - "$SITE_URL" dist/stage/index.html <<'EOF'
import sys
url, path = sys.argv[1], sys.argv[2]
s = open(path).read()
s = s.replace('content="og-image.png"', f'content="{url}og-image.png"')
s = s.replace('<meta property="og:url" content="./">', f'<meta property="og:url" content="{url}">')
open(path, "w").write(s)
EOF
  echo "Social tags point at ${SITE_URL}"
else
  echo "SITE_URL not set: social tags use relative URLs (preview images may not show on some sites)"
fi

(cd dist/stage && zip -qr "../${NAME}.zip" "${FILES[@]}" -x '*/.*' && tar -czf "../${NAME}.tar.gz" --exclude='.*' "${FILES[@]}")
rm -rf dist/stage

echo "Built:"
ls -lh dist/
