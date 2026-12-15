#!/usr/bin/env bash
# Fabrique resources/app.asar de l'appli « Ecran Escape Game » (à copier dans le dossier de l'appli sur le PC).
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
out="${1:-$here/dist}"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
cp "$here/main.js" "$here/preload.js" "$here/package.json" "$tmp/"
mkdir "$tmp/web"
cp "$here/web/player.html" "$tmp/web/"
cp "$here/../fin.js" "$tmp/web/fin.js"
cp "$here/../noel.js" "$tmp/web/noel.js"
(cd "$tmp" && npm install --omit=dev --no-audit --no-fund --silent)
mkdir -p "$out"
npx -y @electron/asar pack "$tmp" "$out/app.asar"
echo "$out/app.asar"
