# APEX LAB autobot worker

Cloudflare Workers Builds가 이 폴더(main 브랜치)를 arena-autobot 으로 자동 배포한다.
- worker.js: 엔진 (v8.5 · 🦁 30봇 정밀 패치 P1~P4 A/B: 야수 1R 30% 부분익절+본절 잠금+짧은 트레일 · 야수 진입 게이트(과열거래량 2.2x·중립 RSI 47~53·1h 역행·같은 방향 3봇 상한) · A/B 대조군 4봇(beastNoR1, 야수3·4·14·19) · 오답 노트→야수 후계자 승계 · stage 상한 3 · 판정 오염 수정(교체 슬롯 acc 승계 차단·REPAIR_DEV 5백만) · 🐞 ind.lastC→lastClose·정예 SL slPx 체결·default 봇 원래 5분봉 복구 · 이전 v8.4: 체결 비용 현실화(테이커 수수료·슬리피지 0.02%))
- wrangler.jsonc: 배포 설정 (1분 크론 유지, 대시보드 비밀값 보존)
- entry.js: 입구. `/coin/*` 요청만 coin.js 로, 나머지는 worker.js 로 넘긴다
- coin.js: 코인 라운지 알림·시세 중계 (원본 _src/coin-worker, 묶기 `_src/coin-worker/build.sh`). 끄려면 entry.js 의 `COIN` 을 false 로 — Watch 클래스와 migrations 는 지우지 말 것
