#!/usr/bin/env bash
# 두 번째 새벽 빌드 → ../../dawn/ (app.js, app.css, 글꼴)
# 그림(dawn/img)은 art/render.sh 로 따로 그린다
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
OUT="$HERE/../../dawn"
WORK="${WORK:-${TMPDIR:-/tmp}/dawn-build}"
BKLIT_REV=f4a6be9997ee1901885eea2042d0686ea675a8b5
mkdir -p "$WORK" "$OUT" && cd "$WORK"
if [ ! -d bklit ]; then git init -q bklit && git -C bklit fetch -q --depth 1 https://github.com/bklit/bklit-ui.git "$BKLIT_REV" && git -C bklit checkout -q FETCH_HEAD; fi
rm -rf src && mkdir src && cp -r bklit/packages/ui/src src/bklit && cp "$HERE"/src/* src/ && cp "$HERE/tsconfig.json" .
if [ ! -d node_modules/animejs ]; then
  echo '{"name":"dawn","private":true,"type":"module"}' > package.json
  npm i -s react@19 react-dom@19 motion@12 animejs@4 d3-scale@4.0.2 d3-shape@3 d3-array@3.2.4 clsx@2 tailwind-merge@2 three@0.180 @types/three@0.180 @gltf-transform/core@4 @gltf-transform/functions@4 @gltf-transform/extensions@4 meshoptimizer @number-flow/react@0.5 @base-ui/react esbuild tailwindcss@4 @tailwindcss/cli@4 typescript@5 @types/react@19 @types/react-dom@19 @fontsource/bagel-fat-one@5 pretendard@1
fi
[ -d venv ] || { python3 -m venv venv && venv/bin/pip -q install fonttools brotli; }
V=$(date +%Y%m%d%H%M)
npx esbuild src/main.tsx --bundle --minify --format=esm --target=es2020 --jsx=automatic --define:process.env.NODE_ENV='"production"' --define:VER="\"$V\"" --legal-comments=none --outfile="$OUT/app.js"
npx esbuild src/gfx.ts --bundle --minify --format=esm --target=es2020 --legal-comments=none --outfile="$OUT/gfx.js"
npx @tailwindcss/cli -i src/styles.css -o "$OUT/app.css" --minify
# 게임에 나오는 글자만 남긴 글꼴 (둘 다 SIL OFL)
venv/bin/python - "$HERE/src" "$OUT" <<'PY'
import glob, subprocess, sys
src, out = sys.argv[1:]
text = "".join(open(f, encoding="utf8").read() for f in glob.glob(src + "/*.ts*")) + "".join(map(chr, range(32, 127))) + "조억만원천·…“”‘’▲▼→"
open("chars.txt", "w", encoding="utf8").write("".join(sorted(set(text))))
from fontTools.merge import Merger
def sub(a, p): subprocess.run([sys.executable, "-m", "fontTools.subset", a, "--text-file=chars.txt", "--layout-features=kern,tnum", "--no-layout-closure", "--flavor=woff2" if p.endswith("woff2") else "--flavor=", "--output-file=" + p], check=True)
B = "node_modules/@fontsource/bagel-fat-one/files/bagel-fat-one-%s-400-normal.woff2"
for k in ("latin", "korean"): sub(B % k, k + ".ttf")
m = Merger().merge(["latin.ttf", "korean.ttf"]); m.flavor = "woff2"; m.save(out + "/bagel.woff2")
for w, n in (("Medium", 500), ("Bold", 700)): sub(f"node_modules/pretendard/dist/web/static/woff2/Pretendard-{w}.woff2", f"{out}/pret{n}.woff2")
PY
sed -i -E "s/\?v=[0-9]+/?v=$V/g" "$OUT/index.html"
echo "done → $OUT"
