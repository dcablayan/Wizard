#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
SOURCE="$ROOT/source"
PLUGIN_PARENT="$ROOT/wordpress-plugin"
PLUGIN_DIR="$PLUGIN_PARENT/htdc-form-wizard"
ZIP_PATH="$PLUGIN_PARENT/htdc-form-wizard.zip"

cd "$SOURCE"
npm ci
npm run verify

cd "$PLUGIN_PARENT"
rm -f "$ZIP_PATH"
zip -qr "$ZIP_PATH" "$(basename "$PLUGIN_DIR")" -x '*.DS_Store'

echo "$ZIP_PATH"

