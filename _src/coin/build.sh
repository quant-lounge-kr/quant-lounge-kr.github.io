#!/usr/bin/env bash
# 코인 라운지 빌드 → ../../coin/
# 차트는 Bklit UI 원본, UI 움직임은 Motion, 인트로는 Anime.js
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
OUT="$HERE/../../coin"
WORK="${TMPDIR:-/tmp}/coin-build"
BKLIT_REV=f5259219177abb3b0f908db9e2de95e2e7ec4e2b
mkdir -p "$WORK" && cd "$WORK"
[ -d bklit ] || { git init -q bklit && git -C bklit fetch -q --depth 1 https://github.com/bklit/bklit-ui.git "$BKLIT_REV" && git -C bklit checkout -q FETCH_HEAD; }
rm -rf src && mkdir src && cp -r bklit/packages/ui/src src/bklit
(cd src/bklit && patch -sp1 < "$HERE/bklit-area.patch")
cp "$HERE"/src/* src/ && cp "$HERE/tsconfig.json" .
echo '{"name":"coin","private":true,"type":"module"}' > package.json
npm i -s react@19 react-dom@19 @types/react@19 @types/react-dom@19 typescript@5 motion@12 animejs@4 d3-scale@4.0.2 @types/d3-scale@4 d3-shape@3 d3-array@3.2.4 clsx@2 tailwind-merge@2 @number-flow/react@0.5 @base-ui/react esbuild tailwindcss@4 @tailwindcss/cli@4 @web3icons/core
node "$HERE/icons.mjs" node_modules/@web3icons/core src/icons.json
V=$(date +%Y%m%d%H%M)
npx esbuild src/main.tsx --bundle --minify --format=esm --target=es2020 --jsx=automatic --define:process.env.NODE_ENV='"production"' --define:__APP_VER__="\"$V\"" --legal-comments=none --outfile="$OUT/app.js"
npx @tailwindcss/cli -i src/styles.css -o "$OUT/app.css" --minify
printf '{"ver":"%s"}\n' "$V" > "$OUT/version.json"
sed "s/__V__/$V/g" src/sw.js > "$OUT/sw.js"
cp src/theme.js "$OUT/theme.js"
cp bklit/LICENSE "$OUT/LICENSE-bklit.txt"
sed -i -E "s/\?v=[0-9]+/?v=$V/g" "$OUT/index.html"
echo "done → $OUT"
