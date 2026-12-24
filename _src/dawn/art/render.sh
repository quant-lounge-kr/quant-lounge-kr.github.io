#!/usr/bin/env bash
# 게임 그림 전부 다시 그리기 → ../../../dawn/img/*.webp (블렌더 bpy, 4코어에서 약 25분)
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; OUT="$HERE/../../../dawn/img"; W="${WORK:-${TMPDIR:-/tmp}/dawn-art}"; mkdir -p "$W/png" "$W/raw" "$OUT"
[ -d "$W/venv" ] || { python3 -m venv "$W/venv" && "$W/venv/bin/pip" -q install bpy==5.3.1 pillow; }
P="$W/venv/bin/python"; cd "$HERE"
if [ "${1:-}" != "pack" ]; then
  $P people.py "$W/png" 72 me me_tired mom bro gi boss granny suit young tenant love kid dog
  $P town.py "$W/png" 56 th:bike th:van th:truck th:cold th:ev th:villa th:newtown th:gangnam th:shop th:depot sp:bike sp:van sp:truck sp:cold sp:ev sp:me sp:me_tired title
  $P town.py "$W/png" 40 $(for k in semi room villa newtown gangnam; do for s in spring summer fall winter; do printf 'bg:%s:%s ' $k $s; done; done)
  $P models.py "$W/raw" "$W/png"  # 움직이는 3D 모형과 할 일 버튼 그림
  cp pack3d.mjs "$W/../dawn-build/" 2>/dev/null && (cd "$W/../dawn-build" && node pack3d.mjs "$W/raw" "$OUT/../3d")  # build.sh 를 먼저 한 번
fi
$P - "$W/png" "$OUT" <<'PY'
import glob, os, sys
from PIL import Image
for f in glob.glob(sys.argv[1] + "/*.png"):
    Image.open(f).save(f"{sys.argv[2]}/{os.path.basename(f)[:-4]}.webp", quality=84, alpha_quality=90, method=6)
PY
