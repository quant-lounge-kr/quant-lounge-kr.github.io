#!/usr/bin/env bash
# 비트코인 요일별 대시보드 빌드 → ../../btc-weekday/app.js, app.css
# Bklit UI 원본을 받아 히트맵 패치(한국어 표기, colorScale 칸 색 버그 수정)를 적용한 뒤 묶는다.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
OUT="$HERE/../../btc-weekday"
WORK="${TMPDIR:-/tmp}/btcw-build"
BKLIT_REV=2f2ea6283e0f41a21901c8f03b019c0803035ee8
rm -rf "$WORK" && mkdir -p "$WORK" && cd "$WORK"
git init -q bklit && git -C bklit fetch -q --depth 1 https://github.com/bklit/bklit-ui.git "$BKLIT_REV" && git -C bklit checkout -q FETCH_HEAD
mkdir -p src && cp -r bklit/packages/ui/src src/bklit
(cd src/bklit && patch -p1 < "$HERE/bklit-heatmap.patch")
cp "$HERE"/src/* src/ && cp "$HERE/tsconfig.json" .
echo '{"name":"btcw","private":true,"type":"module"}' > package.json
npm i -s react@19 react-dom@19 motion@12 d3-scale@4.0.2 d3-shape@3 d3-array@3.2.4 clsx@2 tailwind-merge@2 @number-flow/react@0.5 @base-ui/react esbuild tailwindcss@4 @tailwindcss/cli@4
V=$(date +%Y%m%d%H%M)
npx esbuild src/main.tsx --define:__APP_VER__="\"$V\"" --bundle --minify --format=esm --target=es2020 --jsx=automatic --define:process.env.NODE_ENV='"production"' --legal-comments=none --outfile="$OUT/app.js"
npx @tailwindcss/cli -i src/styles.css -o "$OUT/app.css" --minify
sed -i -E "s/\?v=[0-9]+/?v=$V/g" "$OUT/index.html"
# 강한 신호 AI 모델 (파이썬으로 학습해 내보낸 것)
cp "$HERE/model/signal-model.json" "$OUT/signal-model.json"
# 열려 있는 화면이 이 파일을 보고 '새 버전이 나왔어요'를 띄운다
printf '{"ver":"%s"}\n' "$V" > "$OUT/version.json"
echo "done → $OUT"
