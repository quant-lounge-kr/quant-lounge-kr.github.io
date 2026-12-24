#!/usr/bin/env bash
# 코인 라운지 서버 묶기 → autobot-worker/coin.js (main 에 올리면 arena-autobot 과 함께 자동 배포)
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
npx --yes esbuild "$HERE/worker.ts" --bundle --format=esm --target=es2022 --external:cloudflare:workers --charset=utf8 --outfile="$HERE/../../autobot-worker/coin.js"
