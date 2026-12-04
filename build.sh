#!/usr/bin/env bash
# Build a deployable archive. Files sit at the archive root, so you can expand it
# straight into any web directory (Apache, nginx, S3, GitHub Pages, ...).
#
#   ./build.sh v1.1.0
#   SITE_URL=https://example.com/tagline-tango/ ./build.sh v1.1.0
#
# Social-sharing tags default to https://filn.net/taglinetango/. Set SITE_URL to host the
# game elsewhere; link-preview crawlers need these to be absolute URLs.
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
s = s.replace("https://filn.net/taglinetango/", url)
open(path, "w").write(s)
EOF
  echo "Social tags point at ${SITE_URL}"
else
  echo "Social tags point at https://filn.net/taglinetango/ (set SITE_URL to change)"
fi

(cd dist/stage && zip -qr "../${NAME}.zip" "${FILES[@]}" -x '*/.*' && tar -czf "../${NAME}.tar.gz" --exclude='.*' "${FILES[@]}")
rm -rf dist/stage

echo "Built:"
ls -lh dist/
