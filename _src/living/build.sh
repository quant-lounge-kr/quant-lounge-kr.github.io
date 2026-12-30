#!/usr/bin/env bash
# 생필품 페이지(living.html)에 쓰는 Motion 묶음과 상품 이미지 만들기
#   bash build.sh          → assets/living/motion.js
#   bash build.sh images   → 상품 이미지 12장까지 다시 렌더 (블렌더 bpy, 4코어에서 약 5분)
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; OUT="$HERE/../../assets/living"; W="${WORK:-${TMPDIR:-/tmp}/living-build}"; mkdir -p "$W" "$OUT"
cd "$W"; [ -f package.json ] || npm init -y >/dev/null; npm i --silent motion@12 esbuild@0.25
echo 'export { animate, stagger } from "motion";' > entry.js
npx esbuild entry.js --bundle --minify --format=esm --target=safari15 --legal-comments=none --outfile="$OUT/motion.js"
if [ "${1:-}" = "images" ]; then
  [ -d venv ] || { python3 -m venv venv && venv/bin/pip -q install bpy==5.3.1 pillow; }
  venv/bin/python "$HERE/render.py" "$W/png" 800 48
  venv/bin/python - "$W/png" "$OUT" <<'PY'
import glob, os, sys
from PIL import Image
for f in glob.glob(sys.argv[1] + "/*.png"):
    Image.open(f).convert("RGB").save(f"{sys.argv[2]}/{os.path.basename(f)[:-4]}.jpg", quality=86, optimize=True, progressive=True)
PY
fi
