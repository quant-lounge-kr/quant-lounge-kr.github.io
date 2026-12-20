#!/usr/bin/env bash
# MONO 크리스마스 가계부 빌드 → ../../mono-xmas/app.js, app.css
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
OUT="$HERE/../../mono-xmas"
WORK="${TMPDIR:-/tmp}/mono-xmas-build"
BKLIT_REV=2f2ea6283e0f41a21901c8f03b019c0803035ee8
rm -rf "$WORK" && mkdir -p "$WORK" && cd "$WORK"
git init -q bklit && git -C bklit fetch -q --depth 1 https://github.com/bklit/bklit-ui.git "$BKLIT_REV" && git -C bklit checkout -q FETCH_HEAD
mkdir -p src && cp -r bklit/packages/ui/src src/bklit
cp "$HERE"/src/* src/ && cp "$HERE/../btc-weekday/tsconfig.json" .
echo '{"name":"monoxmas","private":true,"type":"module"}' > package.json
npm i -s react@19 react-dom@19 motion@12 d3-scale@4.0.2 d3-shape@3 d3-array@3.2.4 clsx@2 tailwind-merge@2 @number-flow/react@0.5 @base-ui/react esbuild tailwindcss@4 @tailwindcss/cli@4
npx esbuild src/main.tsx --bundle --minify --format=esm --target=es2020 --jsx=automatic --define:process.env.NODE_ENV='"production"' --legal-comments=none --outfile="$OUT/app.js"
npx @tailwindcss/cli -i src/styles.css -o "$OUT/app.css" --minify
V=$(date +%Y%m%d%H%M); sed -i -E "s/\?v=[0-9]+/?v=$V/g" "$OUT/index.html"
echo "done → $OUT"
