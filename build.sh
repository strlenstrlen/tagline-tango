#!/usr/bin/env bash
# Build a deployable archive. Files sit at the archive root, so you can expand it
# straight into any web directory (Apache, nginx, S3, GitHub Pages, ...).
set -euo pipefail
cd "$(dirname "$0")"

VERSION="${1:-$(git describe --tags --always 2>/dev/null || echo dev)}"
NAME="tagline-tango-${VERSION}"
FILES=(index.html favicon.svg css js logos)

rm -rf dist && mkdir -p dist
zip -qr "dist/${NAME}.zip" "${FILES[@]}" -x '.*'
tar -czf "dist/${NAME}.tar.gz" --exclude='.*' "${FILES[@]}"

echo "Built:"
ls -lh dist/
