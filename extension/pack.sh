#!/bin/bash
# Makes the file to upload to the Chrome Web Store: dist/dipgod-<version>.zip
set -euo pipefail
cd "$(dirname "$0")"
version=$(node -p 'require("./manifest.json").version')
mkdir -p ../dist
out=../dist/dipgod-$version.zip
rm -f "$out"
zip -qrX "$out" . -x 'test/*' 'store/*' 'pack.sh' '*.DS_Store'
unzip -l "$out"
