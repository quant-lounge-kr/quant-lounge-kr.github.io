#!/usr/bin/env bash
# 코인 라운지 서버 묶기 → ../../coin-worker/worker.js  (배포: cd coin-worker && npx wrangler deploy)
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
npx --yes esbuild "$HERE/worker.ts" --bundle --format=esm --target=es2022 --external:cloudflare:workers --charset=utf8 --outfile="$HERE/../../coin-worker/worker.js"
