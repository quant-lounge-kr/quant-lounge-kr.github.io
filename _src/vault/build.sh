#!/usr/bin/env bash
# 내 금고 빌드 → ../../vault/app.js, app.css
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
OUT="$HERE/../../vault"
WORK="${TMPDIR:-/tmp}/vault-build"
rm -rf "$WORK" && mkdir -p "$WORK/src" && cd "$WORK"
cp "$HERE"/src/* src/ && cp "$HERE/tsconfig.json" .
echo '{"name":"vault","private":true,"type":"module"}' > package.json
npm i -s react@19 react-dom@19 motion@12 @types/react@19 @types/react-dom@19 typescript@5 esbuild tailwindcss@4 @tailwindcss/cli@4
npx tsc -p . 
npx esbuild src/main.tsx --bundle --minify --format=esm --target=es2020 --jsx=automatic --define:process.env.NODE_ENV='"production"' --legal-comments=none --outfile="$OUT/app.js"
npx @tailwindcss/cli -i src/styles.css -o "$OUT/app.css" --minify
V=$(date +%Y%m%d%H%M); sed -i -E "s/\?v=[0-9]+/?v=$V/g" "$OUT/index.html"
echo "done → $OUT"
