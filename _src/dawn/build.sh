#!/usr/bin/env bash
# 두 번째 새벽 빌드 → ../../dawn/ (app.js, app.css, 글꼴)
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
  npm i -s react@19 react-dom@19 motion@12 animejs@4 d3-scale@4.0.2 d3-shape@3 d3-array@3.2.4 clsx@2 tailwind-merge@2 @number-flow/react@0.5 @base-ui/react esbuild tailwindcss@4 @tailwindcss/cli@4 typescript@5 @types/react@19 @types/react-dom@19 @fontsource/do-hyeon@5 @fontsource/ibm-plex-sans-kr@5
fi
[ -d venv ] || { python3 -m venv venv && venv/bin/pip -q install fonttools brotli; }
V=$(date +%Y%m%d%H%M)
npx esbuild src/main.tsx --bundle --minify --format=esm --target=es2020 --jsx=automatic --define:process.env.NODE_ENV='"production"' --legal-comments=none --outfile="$OUT/app.js"
npx @tailwindcss/cli -i src/styles.css -o "$OUT/app.css" --minify
# 게임에 나오는 글자만 남긴 글꼴 (둘 다 SIL OFL)
venv/bin/python - "$HERE/src" "$OUT" <<'PY'
import glob, subprocess, sys
src, out = sys.argv[1:]
text = "".join(open(f, encoding="utf8").read() for f in glob.glob(src + "/*.ts*")) + "".join(map(chr, range(32, 127))) + "조억만원천·…“”‘’▲▼→"
open("chars.txt", "w", encoding="utf8").write("".join(sorted(set(text))))
F = "node_modules/@fontsource/"
from fontTools.merge import Merger
for a, name in ((F + "do-hyeon/files/do-hyeon-%s-400-normal.woff2", "dohyeon"), (F + "ibm-plex-sans-kr/files/ibm-plex-sans-kr-%s-500-normal.woff2", "plex500"), (F + "ibm-plex-sans-kr/files/ibm-plex-sans-kr-%s-700-normal.woff2", "plex700")):
    parts = []
    for k in ("latin", "korean"):
        p = f"{name}-{k}.ttf"
        subprocess.run([sys.executable, "-m", "fontTools.subset", a % k, "--text-file=chars.txt", "--layout-features=kern,tnum", "--no-layout-closure", "--output-file=" + p], check=True); parts.append(p)
    m = Merger().merge(parts); m.flavor = "woff2"; m.save(f"{out}/{name}.woff2")
PY
sed -i -E "s/\?v=[0-9]+/?v=$V/g" "$OUT/index.html"
echo "done → $OUT"
