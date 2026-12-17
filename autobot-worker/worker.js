/**
 * APEX LAB — 24H AUTOBOT 서바이벌 리그 — Cloudflare Worker (cron * * * * *)
 * 1~100개 봇 슬롯이 각자 전략 설정으로 24시간 가상 매매를 돌리고 서로 비교된다.
 *
 * 저장 (Firebase RTDB) — 100슬롯 경량 아키텍처 (v4)
 *   /posts/_autobot_v1/index.json         인덱스: 샤드 목록·순서·슬롯 요약·포지션 지도 (수십 KB)
 *   /posts/_autobot_v1/shards/{0..3}.json  샤드: 슬롯 25개씩 (전체 상태·거래·로그)
 *   /posts/_autobot_v1/server.json         서버 하트비트 + 5분봉 지표 + 실시간 이벤트 피드
 *   /posts/_autobot_v1/bots/{botId}.json   (v3 이하) — 첫 실행 시 샤드로 자동 마이그레이션(원본 보존)
 *
 * 크론은 1분마다 샤드 1개(25슬롯)만 순환 평가하고, 포지션 보유 슬롯은 인덱스 지도로
 * 별도 스캔해 TP/SL을 매분 점검한다 → 100봇도 CPU·서브리퀘스트 한도 안에서 끊김 없이 가동.
 *
 * v4 고도화: 1시간봉 추세 필터 · ATR 자동 손익 · 급변장 1시간 관망 컷 · 5×5×4 매트릭스 · 7일 세대 진화
 * v5 고도화: ADX(14)·꼬리스윕·트레일링 스탑·OKX 펀딩비 필터 · -10% 파산 퇴출 · TOP5 합작 펀드 · 중간점검 리포트
 * v5.1: 레버리지 100x 상한·20x↑ 강제청산(LIQ) · 120슬롯 · 전문 고배 단타 10명(20~100x) · 탈락 원인(오답 노트) → G+1 자동 보완
 *
 * 실제 주문이 아닌 모의(가상) 매매입니다.
 */

const FB = "https://quickflex-talk-default-rtdb.asia-southeast1.firebasedatabase.app";
const ROOT = "/posts/_autobot_v1";
const URL_SERVER = FB + ROOT + "/server.json";
const URL_BOTS = FB + ROOT + "/bots.json";          // v3 이하 레거시(마이그레이션 원본)
const URL_INDEX = FB + ROOT + "/index.json";
const URL_EVICT = FB + ROOT + "/evict.json";          // v7.6 — 퇴출 이력 별도 보관(1분 크론 트래픽 다이어트)
const urlShard = (i) => `${FB}${ROOT}/shards/${i}.json`;
const urlShardBot = (i, id) => `${FB}${ROOT}/shards/${i}/bots/${encodeURIComponent(id)}.json`;

const VERSION = 4;                                   // 저장 스키마 버전 (v5에서도 유지 — 기존 샤드 승계)
const REV = "v8.5.3-vipB";                                 // v8.5.3: ⚡ OI스윕반전 4봇 1회 손실 고정치 BEAST_OI_RISK_PCT 1.2% → 2.4% 상향(증거금·명목노출 2배, 레버 18~30x 그대로 · 손절·청산 규칙 무변경) · v8.5.2: 🛠 패치 A·B·C — A 진입 방향·위치 교정(추세 정렬 + 봉 하단 롱/상단 숏, BEAST_OI_ALIGN) · B 신호 봉 구조 손절(꼬리+0.25ATR, 0.6~1.4%) + 1회 손실 1.2% 고정 비중 역산 · C 한 크론 내 같은 방향 동시 진입 카운터(beastOpen 즉시 가산) · v8.5: 🦁 P1 1R 부분익절·본절 잠금·짧은 트레일 + P2 야수 진입 게이트 + A/B 대조군 · P3 오답노트→야수 후계자 · P4 acc 승계 차단
const REV_PREV = "v8.5.2";                           // 직전 리비전 (v8.5.2: OI스윕반전 패치 A·B·C · 1회 손실 1.2% 고정)
const SHARDS = 4;                                    // 샤드 수
const BOT_CAP = 100;                                 // v7.5 총원 상한 — 일반 정예 25 + 고배 75 = 100 (항상 이 수를 유지)
const SHARD_SOFT = BOT_CAP / SHARDS;                 // 기본 분배 목표 (4샤드 × 25)
const SHARD_CAP = SHARD_SOFT;                        // 샤드당 최대 슬롯 = 25 (4×25 = 100)
const MAX_BOTS = BOT_CAP;                            // 100
/* ✂️ v8.3 — Firebase 무료 한도(다운로드 10GB/월) 안 안정 운영을 위한 리그 목표 인원.
   샤드 구조(4×25)와 BOT_CAP은 그대로 두고, 새 봇 생성·시드 투입만 이 수에서 막는다.
   퇴출·무거래 교체는 같은 슬롯에 신인을 넣으므로 총원이 다시 늘지 않는다. */
const LEAGUE_TARGET = 50;
const TRIM_MIN_KEEP = 30;                            // /league/trim 안전선 — 한 번에 이 아래로는 줄이지 않는다
/* 💾 v8.3 — Firebase REST 쓰기(PUT·PATCH)는 기본으로 쓴 데이터를 응답 본문에 그대로 돌려준다(= 다운로드로 집계).
   print=silent 를 붙이면 성공 시 204 No Content 만 돌아와 그 다운로드가 0이 된다. 문제가 생기면 false로 되돌린다. */
const WRITE_SILENT = true;
const silentUrl = (url) => (WRITE_SILENT ? url + (url.includes("?") ? "&" : "?") + "print=silent" : url);
/* 🧾 v8.4 — 실전 체결. 크론이 1분마다 현재가로 바로 사고팔기 때문에 지정가(메이커)가 아니라 시장가(테이커)로 본다.
   시장가 체결은 호가를 한 칸 이상 밀어 불리한 쪽으로 SLIP_PCT(%)만큼 비싸게 사고 싸게 판다. 익절(TP1·TP2)은 지정가로 보고 그대로 둔다. */
const SLIP_PCT = 0.02;
const slipPx = (price, side, entry) => {
  const buy = entry ? side === "long" : side !== "long";
  return price * (1 + ((buy ? 1 : -1) * SLIP_PCT) / 100);
};
/* ---------------- v7.5 정예 25 + 고배 승률 특화 75 ---------------- */
const ELITE_N = 25;                                  // 일반 정예(highlev:false) 목표 인원
const HIGHLY_N = 75;                                 // 고배 승률 특화(highlev:true) 목표 인원
const HL_LEVS = [20, 30, 40, 50, 60, 70];            // 새 고배 신인 레버리지 사다리(고르게 배정)
const HL_SETUPS = ["sweep", "pullback", "adx", "rsi", "nonrsi"];   // 5가지 타점
const HL_TP1_MIN = 0.3, HL_TP1_MAX = 0.6;            // 승률 특화 TP1 (짧고 빠른 익절)
const HL_TP1_FULL = 1;                               // v7.6 — 고배 TP1 도달 시 100% 전량 익절(부분익절·본절 잔량 없음)
const HL_FRAC_MIN = 1, HL_FRAC_MAX = 1;              // (구) 부분익절 비중 밴드 → v7.6부터 1 고정
/* ---------------- v7.6 매 1분 고배 실행 — 샤드 배치·다이어트 ---------------- */
const ELITE_SHARD = 0;                               // 정예 25 전용 샤드(4크론마다 1회 평가)
const ELITE_ROT = 4;                                 // 정예 샤드 평가 주기(크론 수)
const HL_SHARDS = [1, 2, 3];                         // 고배 75 전용 샤드 — 매 1분 전량 평가
const PATCH_WRITES = true;                            // v7.6 — 차분(PATCH) 저장 스위치 (봇 레코드는 삭제 키 제한, 잎새 다중 경로로 전송)
const HL_MAX_TRADES = 5;                             // 고배 봇 상세 거래 보관 5건(넘치는 거래는 acc 누적 통계로 승계)
const HL_MAX_LOGS = 2;                               // 고배 봇 로그 보관 2건(1분 실행으로 쌓이는 로그 다이어트)
const HL_EVICT_EQ = 30000000;                        // 고배 고속 퇴출 ① 총자산 3,000만 원 이하
const HL_EVICT_TRADES = 15, HL_EVICT_WIN = 45;       // 고배 고속 퇴출 ② 15전 이상 · 승률 45% 미만 · 적자
/* ---------------- 💤 v7.9 4시간 무거래 완화 → 8시간 무거래 자동 교체 ----------------
   사용자 요청(2026-12-06): "매매를 4시간 넘게 안하는 애들은 작동하는 시스템".
   · 1단계(4시간 무거래): 진입 필터를 1단계 완화(volMin 절반·RSI ±5·htf off·ADX -5) — 저장 cfg 는 그대로,
     첫 신규 진입이 체결되면 즉시 원래 조건으로 복귀(idleRelax 해제)
   · 2단계(8시간 무거래): 식물 봇으로 판정 → 퇴출(evictions reason "idle_8h") → 같은 슬롯에 장세 맞는 신인
   · 보호: 오답테스트 10명 · 수익권 에이스(총자산 1.1억↑) · 사용자 직접 생성 봇 · 포지션 보유 · OFF 봇 */
const IDLE_RELAX_MIN = 240;                          // 1단계 — 4시간(240분) 무거래
const IDLE_RELAX_WT_MIN = 120;                       // v7.12 — 오답테스트 10명은 2시간(120분) 무거래에 바로 1단계 완화(실험이 멈추지 않게)
const IDLE_EVICT_MIN = 480;                          // 2단계 — 8시간(480분) 무거래(오답테스트는 이 단계에서 보호)
const IDLE_ACE_EQ = 110000000;                       // 수익권 에이스 보호선(+10%) — 이 위는 완화·교체 모두 제외
const IDLE_RSI_PAD = 5;                              // RSI 허용 범위 ±5 확장
const IDLE_ADX_DROP = 5;                             // ADX 최소 강도 -5 완화
const IDLE_VOL_FLOOR = 0.2;                          // volMin 완화 하한(절반이 이보다 낮아도 이 값)
const HL_PARENT_WIN = 55, HL_PARENT_PF = 1.2, HL_PARENT_EQ = 100000000;   // 뻥승률 차단 부모 필터(3조건 모두)
/* ---------------- v7.5b 고배 75 3개 조(A/B/C) 대결 — 사용자 지시(2026-12-05): "1-2-3번 다 섞어서 넣어" ---------------- */
/* 🧪 v7.12 오답테스트 10명 — 고배 75 중 10슬롯을 '무엇이 오답인지' 대조 실험한다.
   공통 오답 컷(① 1h 역행 금지 ② RSI 70↑ 롱·30↓ 숏 금지 ③ 거래량 최저선 ④ 급변장 방어)을 걸고
   진입 타점을 10가지로 나눠 성적을 비교한다. 손익비는 전 타점 TP1 > SL(1~5번 0.45/0.35 · 6~10번 0.50/0.40).
   5·6·7번은 역추세/스퀴즈 타점이라 1h 역행 금지를 해제하고, 2시간 무거래에 1단계 완화가 걸린다. */
const WT_N = 10;
const WT_VER = 2;                                    // v7.12 — 개편 세대(설정·계좌 재출발 판정에 쓴다)
const WT_RSI_HOT = 70, WT_RSI_COLD = 30;             // 공통 오답 컷 ② — 과열 추격 금지(그대로)
const WT_VOL_MIN = 0.5;                              // 공통 오답 컷 ③ 최저선 — 거래량 0.5x 미만 금지
/* v7.12 개편 ① 0전 족쇄 풀기 — 타점별 현실화 기준 */
const WT_RSI_EXIT_LO = 40, WT_RSI_EXIT_HI = 60;      // ⑨ RSI 30/70 극단값 → 40/60 탈출(직전봉 → 현재봉)
const WT_VOLX_MIN = 1.1;                             // ④ 거래량 폭발 1.5x → 1.1x + 추세·캔들 방향 확인
const WT_VREV_MOVE = 0.25;                           // ⑤ V자반등 — 직전 0.25%↑ 급락/급등 뒤 거래량 실린 반대봉
const WT_EMA_DEV = 0.35;                             // ⑥ EMA이격 — EMA20 대비 0.35%↑ 과이격 후 꺾임(역추세)
const WT_FUND_HOT = 0.005, WT_FUND_COLD = -0.005;    // ⑦ 펀딩비 ±0.005% (server.market.fundingRate 단위 = %, 예 0.0038)
/* v7.12 개편 ② 손익비 역전 제거 — TP1 ≥ SL (1~5번 0.45/0.35 · 6~10번 0.50/0.40, TP1 100% 전량 익절) */
const WT_TP1_HI = 0.45, WT_SL_HI = 0.35;
const WT_TP1_LO = 0.50, WT_SL_LO = 0.40;
const wtTP1Of = (i) => (Number(i) <= 5 ? WT_TP1_HI : WT_TP1_LO);
const wtSLOF = (i) => (Number(i) <= 5 ? WT_SL_HI : WT_SL_LO);
/* 5·6번은 역추세(평균 회귀) 타점이라 1h 역행 금지를 끈다 — 켜 두면 1h 추세에 늘 막혀 0전이 된다 */
const WT_DEFS = [
  { i: 1, key: "pullback1h", label: "1h눌림", lev: 20 },
  { i: 2, key: "bb", label: "볼밴", lev: 25 },
  { i: 3, key: "sweep", label: "스윕", lev: 30 },
  { i: 4, key: "volx", label: "거래량", lev: 20, volMin: WT_VOLX_MIN },
  { i: 5, key: "vrev", label: "V자반등", lev: 25, htf: false },
  { i: 6, key: "emad", label: "EMA이격", lev: 30, htf: false },
  { i: 7, key: "funding", label: "펀딩비", lev: 20, htf: false },
  { i: 8, key: "retrace", label: "되돌림", lev: 25 },
  { i: 9, key: "rsiexit", label: "RSI탈출", lev: 30 },
  { i: 10, key: "base", label: "기본컷", lev: 20 },
];
const WT_NAME_PREFIX = "[오답테스트";
/* 🛡 v7.13 S조 12명 — "승률은 본절 전환으로, 수익은 남은 물량으로" 실험군.
   · 비중: 1회 손절 시 총자산의 riskPct%만 잃도록 손절폭에서 증거금을 역산(98% 몰빵 금지)
   · 익절: TP1(≥0.6%)에서 일부 익절 → 손절선을 본절+0.12%(수수료 포함)로 이동, 남은 물량은 0.5×ATR 트레일링
   · 진입 수수료: 지정가(메이커) 0.02% 가정 · 청산은 0.05%
   · 공통 차단: 실제 거래소 롱/숏 쏠림 48h 상위·하위 10%의 같은 방향 · 3연패 후 1시간 · 하루 -3% · 손절 후 5분 대기
   · 타점 3종 × 4명: 추세 눌림(1h·5m 같은 방향) / 꼬리 스윕(1h 순방향만) / 볼린저 횡보 평균회귀(ADX<18) */
const SQ_VER = 1;
const SQ_NAME_PREFIX = "[S조";
const SQ_MAKER_FEE = 0.02;                           // 진입 수수료(%) — 지정가 가정
const SQ_BE_BUF = 0.12;                              // TP1 뒤 손절선 = 진입가 ± 0.12% (왕복 수수료를 덮어 본절 청산이 패배로 집계되지 않게)
const SQ_TP1_MIN = 0.6, SQ_MR_TP1_MIN = 0.4;         // TP1 최소폭(%) — 수수료가 수익의 20%를 넘지 않게(평균회귀는 중앙선까지라 0.4)
const SQ_LOSS_STREAK = 3, SQ_PAUSE_MS = 60 * 60 * 1000;
const SQ_CROWD_HI = 90, SQ_CROWD_LO = 10;            // 실제 거래소 롱 쏠림 백분위(rank) 차단선
const SQ_DEFS = [
  { i: 1, key: "trendpb", label: "추세눌림", lev: 10, risk: 1.0 },
  { i: 2, key: "trendpb", label: "추세눌림", lev: 12, risk: 1.5 },
  { i: 3, key: "trendpb", label: "추세눌림", lev: 15, risk: 1.5 },
  { i: 4, key: "trendpb", label: "추세눌림", lev: 15, risk: 1.0 },
  { i: 5, key: "sweep", label: "스윕반전", lev: 10, risk: 1.0 },
  { i: 6, key: "sweep", label: "스윕반전", lev: 12, risk: 1.5 },
  { i: 7, key: "sweep", label: "스윕반전", lev: 15, risk: 1.5 },
  { i: 8, key: "sweep", label: "스윕반전", lev: 15, risk: 1.0 },
  { i: 9, key: "meanrev", label: "횡보회귀", lev: 10, risk: 1.0 },
  { i: 10, key: "meanrev", label: "횡보회귀", lev: 12, risk: 1.5 },
  { i: 11, key: "meanrev", label: "횡보회귀", lev: 15, risk: 1.5 },
  { i: 12, key: "meanrev", label: "횡보회귀", lev: 15, risk: 1.0 },
];
const SQ_N = SQ_DEFS.length;
const HL_GROUPS = ["A", "B", "C"];
const HL_GROUP_N = 25;                               // 조별 목표 인원
const HL_GROUP_LABEL = {
  A: "A조 원샷 98%", B: "B조 비중 조절", C: "C조 넓은 SL(1.2×ATR)+비중 조절",
};
const HL_A_MARGIN = 98;                              // A조 — 비중 98% 그대로(= FULL_SEED_PCT)
const HL_B_RISK = 1400;                              // B조 — marginPct = clamp(round(1400/lev), 20, 98)
const HL_C_RISK = 1100;                              // C조 — marginPct = clamp(round(1100/lev), 15, 70)
const HL_C_ATR_MULT = 1.2;                           // C조 — 손절폭 1.2×ATR (약 0.6~0.9%)
const HL_C_SL_MIN = 0.5, HL_C_SL_MAX = 1.0;          // C조 — ATR 손절폭 클램프(잔파동 방어 ↔ 과대손실 방지)
const HL_SL_MIN = 0.2, HL_SL_MAX = 0.45;             // A·B조 — 타이트 SL 밴드
const LEV_MAX = 100;                                 // 레버리지 상한 (v5.1 — 고배 단타 허용)
const LIQ_LEV = 20;                                  // 20배 이상은 강제청산(liq) 체크
const UA = { "User-Agent": "autobot-worker/4.0 (+quant-lounge)" };

const BAR_MS = 5 * 60 * 1000;
const HTF_MS = 60 * 60 * 1000;                       // 1시간봉
const HTF_CACHE_MS = 15 * 60 * 1000;                 // 1시간봉 캐시 15분
const SPIKE_WINDOW_MS = 60 * 60 * 1000;              // 급변 관망 1시간
const MIN_TRADES = 10;                               // 세대 진화 최소 표본 (v6.3 — 24시간 진화)
const BANKRUPT_EQ = 15000000;                        // v7.3 퇴출 기준 — 총 자산이 시드 1억의 15%(1,500만 원) 아래로 내려가면 보유 포지션 청산 후 즉시 퇴출·신인 교체
/* ---------------- v7.3 시드 98% 풀 활용 (3가지 분할 + 원샷) ---------------- */
const FULL_SEED_PCT = 98;                            // 실질 투입 98% (수수료 버퍼 2%)
const ALLOC_CODES = ["split3_avg", "split3_pyr", "split2", "allin"];
const ALLOC_BY_CODE = ALLOC_CODES;                     // 인덱스 ac(0~3) → 투입 방식
const ALLOC = {
  split3_avg: { code: 0, label: "3분할 물타기", kind: "avg", legs: [38, 30, 30] },   // 1차 38% → 평단 -0.6% 2차 30% → -1.2% 3차 30%
  split3_pyr: { code: 1, label: "3분할 불타기", kind: "pyr", legs: [38, 30, 30] },   // 1차 38% → +0.8% 2차 30% → +1.6% 3차 30%
  split2: { code: 2, label: "2분할", kind: "confirm", legs: [49, 49] },               // 1차 49% → 5~15분 뒤 수익/추세 유지 시 49%
  allin: { code: 3, label: "원샷 98%", kind: "one", legs: [98] },                    // 한 방에 98%
};
const LEG_AVG_STEP = 0.6;                            // 물타기 계단 — 평단 대비 -0.6% / -1.2%
const LEG_PYR_STEP = 0.8;                            // 불타기 계단 — +0.8% / +1.6%
const LEG_CONFIRM_MIN = 5;                           // 2분할 확인 대기 5~15분(봇 id 해시로 분산)
const AVG_LEG_SL_MIN = 1.55;                         // 물타기 2·3차 계단을 살리려면 SL이 최소 이만큼은 넓어야 한다
const SL_LIQ_SAFE = 0.85;                            // 청산 거리(100/lev %)의 85% 안쪽에 SL — 고배 0원 깡통 방지
const FUND_SEED = 100000000;                         // TOP5 합작 펀드 출발 자본
const FUND_TOP = 5;                                  // 합작 펀드 편입 봇 수
const FUND_INTERVAL_MS = 5 * 60 * 1000;              // 합작 펀드·중간점검 5분 갱신
const FUND_HIST_MAX = 96;                            // 합작 펀드 곡선 8시간(5분×96) — v7.6 트래픽 다이어트
/* v7 🎭 장세 3대장 스위칭 펀드 — 1억 원 가상 계좌, 1분 크론에 server와 함께 저장(추가 DB I/O 0) */
const AF_SEED = 100000000;                           // 스위칭 펀드 출발 자본
const AF_LEV = 5;                                    // 추종 레버리지 고정
const AF_MARGIN_PCT = 20;                            // 1회 비중(%)
const AF_FEE = 0.05;                                 // 수수료(%)
const AF_HIST_MAX = 72;                              // 평가금액 곡선 72분(1분×72) — v7.6 트래픽 다이어트
const FUNDING_CACHE_MS = 15 * 60 * 1000;             // OKX 펀딩비 캐시 15분
const EXSQ_CACHE_MS = 5 * 60 * 1000;                 // 🧭 v7.11 실제 거래소 롱·숏 쏠림 캐시 5분 (OKX·Binance·Bybit)
const EXSQ_TIMEOUT_MS = 8000;                        // 거래소 API 1회 타임아웃 — 느린 응답이 크론을 붙잡지 않게
const FUNDING_HOT_LONG = 0.03;                       // 펀딩비 +0.03% 이상 → 롱 추격 차단
const FUNDING_HOT_SHORT = -0.02;                     // 펀딩비 -0.02% 이하 → 숏 추격 차단
const SWEEP_LOOKBACK = 12;                           // 꼬리스윕 직전 12봉(1시간)
const SWEEP_WICK_MULT = 1.5;                         // 몸통 대비 꼬리 배수
const SWEEP_VOL_MIN = 1.2;                           // 스윕 거래량 배수
const ZOMBIE_MS = 48 * 3600 * 1000;                  // 식물 봇 판정 48시간
/* ---------------- v6 장세·세션·엘리트·실전합격 ---------------- */
const REG_KEYS = ["bull", "bear", "range"];         // 장세 태그 순서(배열 축약 저장)
const REG_LABEL = { bull: "📈 상승장", bear: "📉 하락장", range: "⚖️ 횡보장" };
const SES_KEYS = ["asia", "eu", "us"];              // KST 세션 태그 순서
const SES_LABEL = { asia: "아시아 09~17", eu: "유럽 17~22", us: "미국 22~09" };
const WIDE_RSI = { rsiLongMin: 25, rsiLongMax: 72, rsiShortMin: 28, rsiShortMax: 75 };   // v6 G1 여유 RSI(대폭 개방)
const NARROW_RSI = {                                  // 비교군(좁은 RSI) — 기본형·중단기 티어
  htf: { rsiLongMin: 35, rsiLongMax: 48, rsiShortMin: 52, rsiShortMax: 65 },
  scalp: { rsiLongMin: 38, rsiLongMax: 52, rsiShortMin: 48, rsiShortMax: 62 },
  swing: { rsiLongMin: 34, rsiLongMax: 46, rsiShortMin: 54, rsiShortMax: 66 },
  auto: { rsiLongMin: 33, rsiLongMax: 47, rsiShortMin: 53, rsiShortMax: 67 },
};
/** G1 순수돌파 배분 — 1h+5m·2모드·5m단타 일부(약 30~40%) */
function g1NoRsi(key, t) {
  return (key === "htf" && (t === 0 || t === 2 || t === 4)) || (key === "auto" && (t === 2 || t === 3)) || (key === "scalp" && t === 4);
}
const NO_RSI_HOT = 82;                                // 순수돌파 안전 브레이크 — RSI>82 롱 금지
const NO_RSI_COLD = 18;                               // 순수돌파 안전 브레이크 — RSI<18 숏 금지
const ELITE_MIN_TRADES = 10, ELITE_WIN = 60, ELITE_PF = 1.3;      // 🏅 우수 봇 기준
const GRAD_DAYS = 21, GRAD_TRADES = 50, GRAD_PF = 1.5, GRAD_MDD = 10;   // 🏅 실전 합격증
const ALLSTAR_MIN = 3;                                // 올스타 표본 우선 기준(3건↑)
const DEATH_MIN_TRADES = 15;                         // 오답 노트 보완 최소 누적 거래 (v6.3 — 매일 진화)
const DEATH_MIN_BOTS = 3;                            // 오답 노트 보완 최소 탈락 봇 수 (v6.3)
const DEATH_BUCKET_MIN = 5;                          // 시간대/RSI 차단 최소 구간 표본 (v6.3)
/* v6.3 — 배팅 비중·레버 상향 밴드 */
const SZ_MARGIN_MIN = 20, SZ_MARGIN_MAX = 35;        // 일반 리그·사용자 봇 1회 비중(%)
const SZ_LEV_MIN = 5, SZ_LEV_MAX = 10;               // 일반 봇 레버리지
const EARLY_CULL_TRADES = 10, EARLY_CULL_WIN = 40;   // 10건 이상인데 승률 40% 미만 → 즉시 도태
const MAX_TRADES = 12;                               // v7.6 샤드 다이어트 — 정예·사용자 봇 상세 거래 12건(넘치는 거래는 bot.acc 누적 카운터로 승계)
const MAX_LOGS = 5;                                  // v6.4 샤드 다이어트 — 봇당 최근 5건(캔들 로그는 최신 1건만 유지)
const MAX_EVENTS = 16;
/* 💀 퇴출 이력 전용 보관함 — 일반 매매 이벤트(36건)와 달리 14일·최대 300건을 지킨다(주간 보고의 "지난 1주일 퇴출 봇" 조회용) */
const EVICT_KEEP_DAYS = 14;
const EVICT_KEEP_MS = EVICT_KEEP_DAYS * 86400000;
const EVICT_MAX = 300;
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type,X-Autobot-Pin,X-Admin-Key",
  "Cache-Control": "no-store",
};

/* ---------------- 시간 ---------------- */
const KST = 9 * 3600 * 1000;
const kstDayKey = (ts) => new Date(ts + KST).toISOString().slice(0, 10);
const kstHour = (ts) => new Date(ts + KST).getUTCHours();
const kstStr = (ts) => new Date(ts + KST).toISOString().replace("T", " ").slice(0, 19);
const hhmm = (s) => (s ? String(s).slice(11, 16) : "");            // "2026-12-05 09:00:00" → "09:00"
const hourBucket = (ts) => { const h = kstHour(ts); return h < 6 ? 0 : h < 12 ? 1 : h < 18 ? 2 : 3; };
const HOUR_LABELS = ["00~06", "06~12", "12~18", "18~24"];
/** v6 세션 태그 (KST): asia 09:00~16:59 · eu 17:00~21:59 · us 22:00~08:59 */
function sessionOf(ts) {
  const h = kstHour(ts);
  return h >= 9 && h < 17 ? "asia" : h >= 17 && h < 22 ? "eu" : "us";
}
/** v6 장세 태그: bull(1h 상승 or 5m 강상승) · bear(1h 하락 or 5m 강하락) · range */
function marketRegimeOf(ind) {
  if (!ind) return "range";
  const h = ind.htfTrend && ind.htfTrend.trend;
  const gap = Number(ind.emaGapPct) || 0;
  const adx = ind.adx == null ? 0 : Number(ind.adx) || 0;
  const strong5 = gap >= 0.25 || adx >= 25;          // 5분봉 강한 추세
  if (strong5 && ind.trend === "up") return "bull";
  if (strong5 && ind.trend === "down") return "bear";
  if (h === "up") return "bull";
  if (h === "down") return "bear";
  if (gap >= 0.08 && ind.trend === "up") return "bull";
  if (gap >= 0.08 && ind.trend === "down") return "bear";
  return "range";
}
function rsiBucket(r) {
  if (r == null) return 3;
  if (r < 30) return 0; if (r < 35) return 1; if (r < 45) return 2;
  if (r < 55) return 3; if (r < 65) return 4; if (r < 70) return 5; return 6;
}
const RSI_LABELS = ["~30", "30~35", "35~45", "45~55", "55~65", "65~70", "70~"];

/* ---------------- 지표 ---------------- */
function ema(vals, p) {
  if (vals.length < p) return null;
  const k = 2 / (p + 1);
  let e = 0;
  for (let i = 0; i < p; i++) e += vals[i];
  e /= p;
  for (let i = p; i < vals.length; i++) e = vals[i] * k + e * (1 - k);
  return e;
}
function atr14(rows, p = 14) {
  if (rows.length < p + 1) return null;
  const start = rows.length - p;
  let prev = rows[start - 1][4];
  let sum = 0;
  for (let i = start; i < rows.length; i++) {
    const h = rows[i][2], l = rows[i][3], c = rows[i][4];
    sum += Math.max(h - l, Math.abs(h - prev), Math.abs(l - prev));
    prev = c;
  }
  return sum / p;
}
function bollinger(closes, p = 20, k = 2) {
  if (closes.length < p) return null;
  const seg = closes.slice(-p);
  const mid = seg.reduce((a, b) => a + b, 0) / p;
  let v = 0;
  for (const c of seg) v += (c - mid) * (c - mid);
  const sd = Math.sqrt(v / p);
  const upper = mid + k * sd, lower = mid - k * sd;
  return { mid, upper, lower, widthPct: mid > 0 ? ((upper - lower) / mid) * 100 : 0 };
}
function rsi14(closes, p = 14) {
  if (closes.length < p + 1) return null;
  let g = 0, l = 0;
  for (let i = 1; i <= p; i++) { const d = closes[i] - closes[i - 1]; if (d > 0) g += d; else l -= d; }
  let ag = g / p, al = l / p;
  for (let i = p + 1; i < closes.length; i++) {
    const d = closes[i] - closes[i - 1];
    ag = (ag * (p - 1) + Math.max(d, 0)) / p;
    al = (al * (p - 1) + Math.max(-d, 0)) / p;
  }
  if (al === 0) return 100;
  return 100 - 100 / (1 + ag / al);
}
/** ADX(14) — Wilder. rows: [ts, o, h, l, c, v] → { adx, pdi, mdi } (봉 부족 시 null) */
function adx14(rows, p = 14) {
  if (!rows || rows.length < p * 2 + 1) return null;
  let atr = 0, pdm = 0, ndm = 0, inited = false;
  const dxs = [];
  const dxOf = () => {
    if (atr <= 0) return 0;
    const pdi = (100 * pdm) / atr, mdi = (100 * ndm) / atr;
    if (pdi + mdi === 0) return 0;
    return (100 * Math.abs(pdi - mdi)) / (pdi + mdi);
  };
  for (let i = 1; i < rows.length; i++) {
    const h = rows[i][2], l = rows[i][3], pc = rows[i - 1][4];
    const up = h - rows[i - 1][2], dn = rows[i - 1][3] - l;
    const pDM = up > dn && up > 0 ? up : 0;
    const nDM = dn > up && dn > 0 ? dn : 0;
    const tr = Math.max(h - l, Math.abs(h - pc), Math.abs(l - pc));
    if (!inited) {
      atr += tr; pdm += pDM; ndm += nDM;
      if (i === p) { atr /= p; pdm /= p; ndm /= p; inited = true; dxs.push(dxOf()); }
    } else {
      atr = (atr * (p - 1) + tr) / p;
      pdm = (pdm * (p - 1) + pDM) / p;
      ndm = (ndm * (p - 1) + nDM) / p;
      dxs.push(dxOf());
    }
  }
  if (dxs.length < p) return null;
  let a = dxs.slice(0, p).reduce((x, y) => x + y, 0) / p;
  for (let i = p; i < dxs.length; i++) a = (a * (p - 1) + dxs[i]) / p;
  const pdi = atr > 0 ? (100 * pdm) / atr : 0;
  const mdi = atr > 0 ? (100 * ndm) / atr : 0;
  return { adx: Math.round(a * 10) / 10, pdi: Math.round(pdi * 10) / 10, mdi: Math.round(mdi * 10) / 10 };
}
/** 꼬리 반전(유동성 스윕) — 직전 12봉 고/저를 순간 돌파한 뒤 긴 꼬리 + 종가 안쪽 복귀 + 거래량 1.2x */
function sweepSignal(closed) {
  const n = closed ? closed.length : 0;
  if (n < SWEEP_LOOKBACK + 3) return null;
  const last = closed[n - 1];
  const prev = closed.slice(n - 1 - SWEEP_LOOKBACK, n - 1);
  const hi = Math.max(...prev.map((r) => r[2]));
  const lo = Math.min(...prev.map((r) => r[3]));
  const o = last[1], c = last[4], h = last[2], l = last[3], v = last[5];
  const body = Math.abs(c - o), range = h - l;
  if (!(range > 0)) return null;
  const avgV = prev.reduce((a, r) => a + r[5], 0) / prev.length;
  if (!(avgV > 0) || v < avgV * SWEEP_VOL_MIN) return null;
  const lowerWick = Math.min(o, c) - l;
  const upperWick = h - Math.max(o, c);
  const longTail = l < lo && c > lo && lowerWick >= body * SWEEP_WICK_MULT && lowerWick >= range * 0.3 && c >= o;
  const shortTail = h > hi && c < hi && upperWick >= body * SWEEP_WICK_MULT && upperWick >= range * 0.3 && c <= o;
  if (longTail && !shortTail) return { side: "long", hi: Math.round(hi * 100) / 100, lo: Math.round(lo * 100) / 100, wick: Math.round(lowerWick * 100) / 100, vol: Math.round((v / avgV) * 100) / 100 };
  if (shortTail && !longTail) return { side: "short", hi: Math.round(hi * 100) / 100, lo: Math.round(lo * 100) / 100, wick: Math.round(upperWick * 100) / 100, vol: Math.round((v / avgV) * 100) / 100 };
  return null;
}

/* ---------------- 캔들 (1회 fetch → 모든 슬롯 공유) ---------------- */
async function fetchKlines() {
  const sources = [
    ["kraken", async () => {
      const r = await fetch("https://api.kraken.com/0/public/OHLC?pair=XBTUSD&interval=5", { headers: UA });
      if (!r.ok) throw new Error("kraken " + r.status);
      const j = await r.json();
      const k = Object.keys(j.result || {}).find((x) => x !== "last");
      const rows = (j.result[k] || []).map((a) => [+a[0] * 1000, +a[1], +a[2], +a[3], +a[4], +a[6]]);
      if (!rows.length) throw new Error("kraken empty");
      return { symbol: "BTC-USD", price: rows[rows.length - 1][4], rows };
    }],
    ["coinbase", async () => {
      const r = await fetch("https://api.exchange.coinbase.com/products/BTC-USD/candles?granularity=300", { headers: UA });
      if (!r.ok) throw new Error("coinbase " + r.status);
      const j = await r.json();
      const rows = j.map((k) => [k[0] * 1000, k[3], k[2], k[1], k[4], k[5]]).sort((a, b) => a[0] - b[0]);
      if (!rows.length) throw new Error("coinbase empty");
      return { symbol: "BTC-USD", price: rows[rows.length - 1][4], rows };
    }],
    ["bitstamp", async () => {
      const r = await fetch("https://www.bitstamp.net/api/v2/ohlc/btcusd/?step=300&limit=200", { headers: UA });
      if (!r.ok) throw new Error("bitstamp " + r.status);
      const j = await r.json();
      const rows = ((j.data && j.data.ohlc) || []).map((k) => [+k.timestamp * 1000, +k.open, +k.high, +k.low, +k.close, +k.volume]);
      if (!rows.length) throw new Error("bitstamp empty");
      return { symbol: "BTCUSD", price: rows[rows.length - 1][4], rows };
    }],
    ["binance", async () => {
      const r = await fetch("https://api.binance.com/api/v3/klines?symbol=BTCUSDT&interval=5m&limit=200", { headers: UA });
      if (!r.ok) throw new Error("binance " + r.status);
      const j = await r.json();
      if (!Array.isArray(j) || !j.length) throw new Error("binance empty");
      const rows = j.map((k) => [+k[0], +k[1], +k[2], +k[3], +k[4], +k[5]]);
      return { symbol: "BTCUSDT", price: rows[rows.length - 1][4], rows };
    }],
    ["okx", async () => {
      const r = await fetch("https://www.okx.com/api/v5/market/candles?instId=BTC-USDT&bar=5m&limit=200", { headers: UA });
      if (!r.ok) throw new Error("okx " + r.status);
      const j = await r.json();
      const rows = ((j.data) || []).map((k) => [+k[0], +k[1], +k[2], +k[3], +k[4], +k[5]]).sort((a, b) => a[0] - b[0]);
      if (!rows.length) throw new Error("okx empty");
      return { symbol: "BTC-USDT", price: rows[rows.length - 1][4], rows };
    }],
  ];
  // 1차: 상위 3곳 동시 조회 → 가장 최신 봉을 가진 소스를 채택
  const settled = await Promise.allSettled(sources.slice(0, 3).map(([, fn]) => fn()));
  const out = [];
  settled.forEach((r, i) => { if (r.status === "fulfilled") out.push({ ...r.value, source: sources[i][0] }); });
  if (!out.length) {
    for (const [name, fn] of sources.slice(3)) {
      try { out.push({ ...(await fn()), source: name }); break; } catch (_) {}
    }
  }
  if (!out.length) throw new Error("all candle sources failed");
  out.sort((a, b) => b.rows[b.rows.length - 1][0] - a.rows[a.rows.length - 1][0]);
  return out[0];
}

async function fetchSpot() {
  const tries = [
    async () => {
      const r = await fetch("https://api.kraken.com/0/public/Ticker?pair=XBTUSD", { headers: UA });
      if (!r.ok) throw new Error("kraken tick " + r.status);
      const j = await r.json();
      const k = Object.keys(j.result || {})[0];
      const p = Number(j.result[k].c[0]);
      if (!isFinite(p) || p <= 0) throw new Error("kraken tick bad");
      return p;
    },
    async () => {
      const r = await fetch("https://api.coinbase.com/v2/prices/BTC-USD/spot", { headers: UA });
      if (!r.ok) throw new Error("cb spot " + r.status);
      const j = await r.json();
      const p = Number(j && j.data && j.data.amount);
      if (!isFinite(p) || p <= 0) throw new Error("cb spot bad");
      return p;
    },
  ];
  for (const t of tries) { try { return await t(); } catch (_) {} }
  return null;
}

/* ---------------- 1시간봉 추세 (15분 캐시) ---------------- */
/* 🦁 v8.0 — 야수 정밀 판정용 1분봉(직전 2봉의 고/저). 실패해도 크론·매매는 그대로 진행 */
let M1_CACHE = { at: 0, rows: null, src: null };
async function fetchM1() {
  if (M1_CACHE.rows && Date.now() - M1_CACHE.at < 20_000) return M1_CACHE;
  const tries = [
    ["kraken", async () => {
      const r = await fetch("https://api.kraken.com/0/public/OHLC?pair=XBTUSD&interval=1", { headers: UA });
      if (!r.ok) throw new Error("kraken m1 " + r.status);
      const j = await r.json();
      const k = Object.keys(j.result || {}).find((x) => x !== "last");
      const rows = (j.result[k] || []).map((a) => [+a[0] * 1e3, +a[1], +a[2], +a[3], +a[4], +a[6]]);
      if (!rows.length) throw new Error("kraken m1 empty");
      return { rows, src: "kraken" };
    }],
    ["coinbase", async () => {
      const r = await fetch("https://api.exchange.coinbase.com/products/BTC-USD/candles?granularity=60", { headers: UA });
      if (!r.ok) throw new Error("coinbase m1 " + r.status);
      const j = await r.json();
      const rows = (Array.isArray(j) ? j : []).map((k) => [k[0] * 1e3, k[3], k[2], k[1], k[4], k[5]]).sort((a, b) => a[0] - b[0]);
      if (!rows.length) throw new Error("coinbase m1 empty");
      return { rows, src: "coinbase" };
    }],
    ["binance", async () => {
      const r = await fetch("https://api.binance.com/api/v3/klines?symbol=BTCUSDT&interval=1m&limit=5", { headers: UA });
      if (!r.ok) throw new Error("binance m1 " + r.status);
      const j = await r.json();
      if (!Array.isArray(j) || !j.length) throw new Error("binance m1 empty");
      const rows = j.map((k) => [+k[0], +k[1], +k[2], +k[3], +k[4], +k[5]]);
      return { rows, src: "binance" };
    }]
  ];
  for (const [, fn] of tries) {
    try {
      const r = await fn();
      M1_CACHE = { at: Date.now(), rows: r.rows, src: r.src };
      return M1_CACHE;
    } catch (_) { /* 다음 소스 */ }
  }
  return M1_CACHE.rows ? { ...M1_CACHE, stale: true } : { rows: null, src: null };
}

async function fetchHTF() {
  const tries = [
    ["binance", async () => {
      const r = await fetch("https://api.binance.com/api/v3/klines?symbol=BTCUSDT&interval=1h&limit=200", { headers: UA });
      if (!r.ok) throw new Error("binance htf " + r.status);
      const j = await r.json();
      if (!Array.isArray(j) || !j.length) throw new Error("binance htf empty");
      const rows = j.map((k) => [+k[0], +k[1], +k[2], +k[3], +k[4], +k[5]]);
      return { symbol: "BTCUSDT", rows };
    }],
    ["kraken", async () => {
      const r = await fetch("https://api.kraken.com/0/public/OHLC?pair=XBTUSD&interval=60", { headers: UA });
      if (!r.ok) throw new Error("kraken htf " + r.status);
      const j = await r.json();
      const k = Object.keys(j.result || {}).find((x) => x !== "last");
      const rows = (j.result[k] || []).map((a) => [+a[0] * 1000, +a[1], +a[2], +a[3], +a[4], +a[6]]);
      if (!rows.length) throw new Error("kraken htf empty");
      return { symbol: "BTC-USD", rows };
    }],
    ["coinbase", async () => {
      const r = await fetch("https://api.exchange.coinbase.com/products/BTC-USD/candles?granularity=3600", { headers: UA });
      if (!r.ok) throw new Error("coinbase htf " + r.status);
      const j = await r.json();
      const rows = j.map((k) => [k[0] * 1000, k[3], k[2], k[1], k[4], k[5]]).sort((a, b) => a[0] - b[0]);
      if (!rows.length) throw new Error("coinbase htf empty");
      return { symbol: "BTC-USD", rows };
    }],
  ];
  const errs = [];
  for (const [name, fn] of tries) {
    try { return { ...(await fn()), source: name }; } catch (e) { errs.push(name); }
  }
  throw new Error("1h candle sources failed: " + errs.join(","));
}

/* ---------------- OKX 펀딩비 (15분 캐시) ---------------- */
async function fetchFunding() {
  const tries = [
    ["okx", async () => {
      const r = await fetch("https://www.okx.com/api/v5/public/funding-rate?instId=BTC-USDT-SWAP", { headers: UA });
      if (!r.ok) throw new Error("okx funding " + r.status);
      const j = await r.json();
      const d = (j.data || [])[0];
      const rate = Number(d && d.fundingRate);
      if (!isFinite(rate)) throw new Error("okx funding bad");
      return { rate, pct: rate * 100, nextTime: Number(d.nextFundingTime) || 0 };
    }],
    ["binance", async () => {
      const r = await fetch("https://fapi.binance.com/fapi/v1/premiumIndex?symbol=BTCUSDT", { headers: UA });
      if (!r.ok) throw new Error("binance funding " + r.status);
      const j = await r.json();
      const rate = Number(j && j.lastFundingRate);
      if (!isFinite(rate)) throw new Error("binance funding bad");
      return { rate, pct: rate * 100, nextTime: Number(j.nextFundingTime) || 0 };
    }],
  ];
  const errs = [];
  for (const [name, fn] of tries) {
    try { const f = await fn(); return { ...f, pct: Math.round(f.pct * 10000) / 10000, source: name, at: Date.now() }; }
    catch (e) { errs.push(name); }
  }
  throw new Error("funding sources failed: " + errs.join(","));
}

/* ---------------- 🧭 v7.11 실제 거래소 롱·숏 쏠림 (OKX → Binance → Bybit 폴백) -------------
   가상 봇의 쏠림이 아니라 **실제 거래소 전체 시장의 계정 롱/숏 비율(L/S)** 을 48시간 표본과
   비교해 "지금이 얼마나 극단인가(백분위 rank)"를 낸다. OKX BTC 계정 비율은 구조적으로 롱이
   많은(48h 실측 평균 3.0 ≒ 롱 75%) 지표라, 절대값 65%만으로 경보를 걸면 항상 켜져 있게 된다.
   그래서 절대 수준 + 자기 48h 분포 대비 위치를 함께 내려 화면이 판단하게 한다.
   실패하면 throw → 호출부가 직전 값을 그대로 유지한다(크론·매매는 절대 멈추지 않음). */
async function fetchExTimeout(url, ms) {
  const ctl = typeof AbortController === "function" ? new AbortController() : null;
  const t = ctl ? setTimeout(() => { try { ctl.abort(); } catch (_) {} }, Number(ms) || EXSQ_TIMEOUT_MS) : null;
  try {
    const r = await fetch(url, ctl ? { headers: UA, signal: ctl.signal } : { headers: UA });
    if (!r.ok) throw new Error("http " + r.status);
    return await r.json();
  } finally { if (t) clearTimeout(t); }
}
/* [[ts, ratio]...] 오름차순 → 현재값·롱%·48h 평균·최소·최대·백분위 */
function exStatsOf(rows) {
  const rs = (Array.isArray(rows) ? rows : [])
    .map((r) => [Number(r[0]), Number(r[1])])
    .filter((r) => isFinite(r[0]) && isFinite(r[1]) && r[1] > 0)
    .sort((a, b) => a[0] - b[0]);
  if (rs.length < 12) return null;
  const vals = rs.map((r) => r[1]);
  const cur = vals[vals.length - 1];
  const n = vals.length;
  const avg = vals.reduce((a, b) => a + b, 0) / n;
  const longOf = (ratio) => Math.round((ratio / (1 + ratio)) * 1000) / 10;
  const curLong = longOf(cur);
  return {
    ratio: Math.round(cur * 1000) / 1000,
    longPct: curLong,
    shortPct: Math.round((100 - curLong) * 10) / 10,
    avg: Math.round(avg * 1000) / 1000,
    min: Math.round(Math.min(...vals) * 100) / 100,
    max: Math.round(Math.max(...vals) * 100) / 100,
    rank: Math.round((vals.filter((v) => v <= cur).length / n) * 1000) / 10,   // 0~100 (높을수록 롱 쏠림 극단)
    n,
  };
}
/* OKX rubik 응답 {code:"0", data:[[ts, v]...]} → [[ts, v]...] */
function okxRows(j) {
  if (!j || String(j.code) !== "0" || !Array.isArray(j.data)) return [];
  return j.data.map((r) => [Number(r[0]), Number(r[1])]);
}
/* OI 시계열 [[ts, oiUsd]...] → 현재·1시간·24시간 증감률 */
function oiOf(rows) {
  const rs = (Array.isArray(rows) ? rows : [])
    .map((r) => [Number(r[0]), Number(r[1])])
    .filter((r) => isFinite(r[0]) && isFinite(r[1]) && r[1] > 0)
    .sort((a, b) => a[0] - b[0]);
  if (rs.length < 13) return null;
  const cur = rs[rs.length - 1][1];
  const p1 = rs[rs.length - 13][1];                       // 5분 × 12 = 1시간
  const p24 = rs.length >= 289 ? rs[rs.length - 289][1] : null;
  const chg = (p) => (p > 0 ? Math.round(((cur / p) - 1) * 1000) / 10 : null);
  return { usd: Math.round(cur), h1: chg(p1), h24: p24 ? chg(p24) : null };
}
async function fetchExLs() {
  const errs = [];
  /* ① OKX — 계정 롱/숏 비율(5분·48h) + 톱트레이더 비율 + OI(USD)
     OKX가 가끔 1회 튀기는 경우(타임아웃·5xx)를 위해 0.4초 후 1회만 재시도 */
  const okxTry = async () => {
    const [jr, jt, jo] = await Promise.all([
      fetchExTimeout("https://www.okx.com/api/v5/rubik/stat/contracts/long-short-account-ratio?ccy=BTC&period=5m"),
      fetchExTimeout("https://www.okx.com/api/v5/rubik/stat/contracts/long-short-account-ratio-contract-top-trader?instId=BTC-USDT-SWAP&period=5m").catch(() => null),
      fetchExTimeout("https://www.okx.com/api/v5/rubik/stat/contracts/open-interest-volume?ccy=BTC&period=5m").catch(() => null),
    ]);
    const acc = exStatsOf(okxRows(jr));
    if (!acc) throw new Error("okx ratio empty");
    const top = exStatsOf(okxRows(jt));
    const oi = oiOf(okxRows(jo));
    return {
      ...acc,
      topLongPct: top ? top.longPct : null, topRank: top ? top.rank : null,
      oiUsd: oi ? oi.usd : null, oi1hPct: oi ? oi.h1 : null, oi24hPct: oi ? oi.h24 : null,
      src: "OKX",
      apiTs: Number((jr.data[0] || [])[0]) || 0,
    };
  };
  try {
    try { return await okxTry(); }
    catch (e1) {
      await new Promise((r) => setTimeout(r, 400));
      try { return await okxTry(); }
      catch (e2) { throw new Error(((e1 && e1.message) || "?") + " / retry " + ((e2 && e2.message) || "?")); }
    }
  } catch (e) { errs.push("okx " + ((e && e.message) || "?")); }
  /* ② Binance — 글로벌 계정 롱/숏 비율 + OI 이력 */
  try {
    const jr = await fetchExTimeout("https://fapi.binance.com/futures/data/globalLongShortAccountRatio?symbol=BTCUSDT&period=5m&limit=500");
    const rows = (Array.isArray(jr) ? jr : []).map((r) => [Number(r.timestamp), Number(r.longShortRatio)]);
    const acc = exStatsOf(rows);
    if (!acc) throw new Error("binance ratio empty");
    let oi = null;
    try {
      const jo = await fetchExTimeout("https://fapi.binance.com/futures/data/openInterestHist?symbol=BTCUSDT&period=5m&limit=500");
      oi = oiOf((Array.isArray(jo) ? jo : []).map((r) => [Number(r.timestamp), Number(r.sumOpenInterestValue)]));
    } catch (_) {}
    return {
      ...acc,
      topLongPct: null, topRank: null,
      oiUsd: oi ? oi.usd : null, oi1hPct: oi ? oi.h1 : null, oi24hPct: oi ? oi.h24 : null,
      src: "Binance",
      apiTs: rows.length ? rows[rows.length - 1][0] : 0,
    };
  } catch (e) { errs.push("binance " + ((e && e.message) || "?")); }
  /* ③ Bybit — 계정 매수/매도 비율(최후 폴백) */
  try {
    const j = await fetchExTimeout("https://api.bybit.com/v5/market/account-ratio?category=linear&symbol=BTCUSDT&period=5min&limit=500");
    const list = (j && j.result && Array.isArray(j.result.list) ? j.result.list : []);
    const rows = list.map((r) => [Number(r.timestamp), (Number(r.buyRatio) > 0 && Number(r.sellRatio) > 0) ? Number(r.buyRatio) / Number(r.sellRatio) : NaN]);
    const acc = exStatsOf(rows);
    if (!acc) throw new Error("bybit ratio empty");
    return {
      ...acc,
      topLongPct: null, topRank: null,
      oiUsd: null, oi1hPct: null, oi24hPct: null,
      src: "Bybit",
      apiTs: rows.length ? rows[rows.length - 1][0] : 0,
    };
  } catch (e) { errs.push("bybit " + ((e && e.message) || "?")); }
  throw new Error("ex ls failed: " + errs.join(" | ").slice(0, 200));
}

function htfInd(rows, now) {
  const closed = rows.filter((r) => r[0] + HTF_MS <= now);
  const closes = closed.map((r) => r[4]);
  const e20 = ema(closes, 20), e60 = ema(closes, 60);
  if (e20 == null || e60 == null) throw new Error("not enough 1h candles " + closed.length);
  const trend = e20 > e60 ? "up" : e20 < e60 ? "down" : "flat";
  return {
    trend,
    ema20: Math.round(e20 * 100) / 100,
    ema60: Math.round(e60 * 100) / 100,
    candleTs: closed.length ? closed[closed.length - 1][0] : 0,
    candleTime: closed.length ? kstStr(closed[closed.length - 1][0]) : null,
  };
}

function computeInd(rows, now) {
  const closed = rows.filter((r) => r[0] + BAR_MS <= now);
  if (closed.length < 62) throw new Error("not enough candles " + closed.length);
  const closes = closed.map((r) => r[4]);
  const vols = closed.map((r) => r[5]);
  const e20 = ema(closes, 20), e60 = ema(closes, 60), rs = rsi14(closes, 14);
  const lastVol = vols[vols.length - 1];
  const prev20 = vols.slice(-21, -1);
  const avgVol = prev20.reduce((a, b) => a + b, 0) / prev20.length;
  const lastClosed = closed[closed.length - 1];
  const live = rows[rows.length - 1];
  const price = live && live[0] + BAR_MS > now ? live[4] : lastClosed[4];
  const bb = bollinger(closes, 20, 2) || { mid: 0, upper: 0, lower: 0, widthPct: 0 };
  const atr = atr14(closed, 14);
  const atrPct = atr != null && price > 0 ? (atr / price) * 100 : 0;
  const emaGapPct = price > 0 ? (Math.abs(e20 - e60) / price) * 100 : 0;
  /* ① ADX(14) 추세 강도 · ② 꼬리 반전(유동성 스윕) */
  const adxObj = adx14(closed, 14);
  const sweepObj = sweepSignal(closed);
  // 급변 판정: 최근 15분(3개 5분봉) 고저 변동폭 ÷ (평균 ATR×3)
  const last3 = closed.slice(-3);
  const hi3 = Math.max(...last3.map((r) => r[2]));
  const lo3 = Math.min(...last3.map((r) => r[3]));
  const move15Pct = price > 0 ? ((hi3 - lo3) / price) * 100 : 0;
  /* v7.7 — 15분 방향·직전 3봉 고저(오답테스트 ⑧ 되돌림 타점용) */
  const ref3 = closed.length >= 4 ? closed[closed.length - 4][4] : closed[0][4];
  const move15Dir = lastClosed[4] > ref3 ? "up" : lastClosed[4] < ref3 ? "down" : "flat";
  const spikeRatio = atrPct > 0 ? move15Pct / (atrPct * 3) : 0;   // 1.0 이상이면 ATR의 3배 급변
  const spike = spikeRatio >= 1;
  const regime = bb.widthPct >= 0.8 || emaGapPct >= 0.25 ? "trend" : "range";
  /* v7.2 — 내 매매 참고용 단기 지지·저항(최근 24개 5분봉 = 2시간) · ATR 달러 진폭 */
  const win24 = closed.slice(-24);
  const lo24 = win24.length ? Math.min(...win24.map((r) => r[3])) : null;
  const hi24 = win24.length ? Math.max(...win24.map((r) => r[2])) : null;
  const atrUsd = atr != null && price > 0 ? Math.round((price * atrPct) / 100) : 0;
  /* v7.12 — 타점 ⑤ V자반등·⑥ EMA이격·⑨ RSI 탈출이 직전봉을 보므로 **확정봉 OHLC + 직전봉 종가/시가 + 직전봉까지의 RSI** 를 같이 남긴다 */
  const prevClosed = closed.length >= 2 ? closed[closed.length - 2] : null;
  const rsPrev = rsi14(closes.slice(0, -1), 14);
  return {
    closes,
    ema20: e20, ema60: e60, rsi: rs,
    rsiPrev: rsPrev == null ? null : Math.round(rsPrev * 100) / 100,
    lastO: Math.round(Number(lastClosed[1]) * 100) / 100,
    lastH: Math.round(Number(lastClosed[2]) * 100) / 100,
    lastL: Math.round(Number(lastClosed[3]) * 100) / 100,
    prevO: prevClosed ? Math.round(Number(prevClosed[1]) * 100) / 100 : null,
    prevC: prevClosed ? Math.round(Number(prevClosed[4]) * 100) / 100 : null,
    volRatio: avgVol > 0 ? lastVol / avgVol : 0,
    lastClose: lastClosed[4],
    candleTs: lastClosed[0],
    candleTime: kstStr(lastClosed[0]),
    price,
    trend: e20 > e60 ? "up" : e20 < e60 ? "down" : "flat",
    bbWidthPct: Math.round(bb.widthPct * 1000) / 1000,
    bbUpper: Math.round(bb.upper * 100) / 100,
    bbLower: Math.round(bb.lower * 100) / 100,
    bbMid: Math.round(bb.mid * 100) / 100,
    atrPct: Math.round(atrPct * 1000) / 1000,
    atrUsd,
    sup: lo24 == null ? null : Math.round(lo24 * 10) / 10,
    res: hi24 == null ? null : Math.round(hi24 * 10) / 10,
    adx: adxObj ? adxObj.adx : null,
    adxDetail: adxObj,
    sweep: sweepObj ? sweepObj.side : null,
    sweepDetail: sweepObj,
    emaGapPct: Math.round(emaGapPct * 1000) / 1000,
    move15Pct: Math.round(move15Pct * 1000) / 1000,
    move15Dir,
    low15: Math.round(lo3 * 10) / 10,
    high15: Math.round(hi3 * 10) / 10,
    spikeRatio: Math.round(spikeRatio * 100) / 100,
    spike,
    regime,
    regimeLabel: regime === "trend" ? "추세장" : "횡보장",
  };
}

/* ---------------- 기본값 ---------------- */
const DEF_CFG = {
  lev: 7, marginPct: 25, tp1: 1.2, tp2: 2.5, sl: 0.8, feePct: 0.05, dayStopPct: 100, cooldownMin: 0,   // v6.3 레버·비중 상향(7x·25%) · 일일 정지 해제(100) · 쿨타임 0
  emaFast: 20, emaSlow: 60, volMin: 1.2,
  rsiLongMin: 35, rsiLongMax: 48, rsiShortMin: 52, rsiShortMax: 65,
  strategyMode: "auto",   // auto | trend | range
  autoEvolve: true,       // 7일차 자동 진화 (무인 패배 구간 필터링)
  htfFilter: false,       // 1시간봉 추세와 반대 방향 진입 금지
  atrMode: false,         // ATR 기반 자동 SL/TP
  atrSlMult: 1.2,         // ATR 손절 배수
  spikeGuard: false,      // 급변장 1시간 신규 진입 정지
  adxMin: 0,              // ① ADX(14) 최소 추세 강도 (0 = 필터 OFF)
  sweepMode: false,       // ② 꼬리 반전(유동성 스윕) 진입
  trailPct: 0,            // ③ 트레일링 스탑 되돌림 % (0 = OFF)
  fundingFilter: false,   // ④ OKX 펀딩비 과열 추격 차단
  noRsi: false,           // v6 🔓 순수돌파 — 추세장에서 RSI 구간 무시(EMA+거래량만)
  tp1Frac: 0.5,           // v7.5 TP1 부분익절 비중 (0.5 = 절반 / 고배 승률 특화는 0.6~0.7)
  rangeRsiLo: 35,         // v6 횡보 역추세 롱 상한 RSI (완화 시 38)
  rangeRsiHi: 65,         // v6 횡보 역추세 숏 하한 RSI (완화 시 62)
  bbTolPct: 0.1,          // v6 볼린저 밴드 여유 % (완화 시 0.5 = 1.005/0.995)
};
const MODE_LABEL = { auto: "자동 전환", trend: "추세장", range: "횡보장" };
const REGIME_LABEL = { trend: "🔥 추세장 모드", range: "⚖️ 횡보장 모드" };
function pickMode(cfg, ind) {
  if (cfg.strategyMode === "trend" || cfg.strategyMode === "range") return cfg.strategyMode;
  return ind.regime || "trend";
}
const DEF_FILTERS = () => ({ hours: [false, false, false, false], rsi: [false, false, false, false, false, false, false], side: { long: false, short: false } });
const DEF_SEED = 100000000;

function newBot(id, name, author, now, over) {
  const o = over || {};
  const seed = o.seed || DEF_SEED;
  const cfg = { ...DEF_CFG, ...(o.cfg || {}) };
  /* v7.3 — 시드 98% 풀 활용 봇은 1회 비중 기준도 98%(수수료 버퍼 2%). seedPct로 오답 노트 상한을 승계한다 */
  if (o.allocMode) cfg.marginPct = o.seedPct != null ? Math.min(FULL_SEED_PCT, Number(o.seedPct) || FULL_SEED_PCT) : FULL_SEED_PCT;
  return {
    v: VERSION,
    id, name, author,
    pin: "",
    tag: o.tag || "",
    grp: o.grp || "",
    highlev: o.highlev != null ? !!o.highlev : (o.tag === "highlev"),   // v7.5 — 일반 정예(false) / 고배 75(true) 구분 필드
    hlGroup: o.hlGroup || (HL_GROUPS.includes(o.group) ? o.group : (o.tag === "highlev" ? "A" : "")),   // v7.5b — 고배 A/B/C 조
    gen: o.gen || 1,
    keepBase: !!o.keepBase,
    mx: o.mx != null ? o.mx : null,
    strat: o.strat || "",
    tier: o.tier || "",
    filt: o.filt || "",
    parent: o.parent || "",
    allocMode: o.allocMode && ALLOC[o.allocMode] ? o.allocMode : null,
    crown: 0,
    createdAt: now,
    updatedAt: now,
    enabled: true,
    seed,
    cash: seed,
    bankrupt: false,
    bankruptAt: 0,
    cfg,
    filters: o.filters || DEF_FILTERS(),
    pos: null,
    dayKey: kstDayKey(now),
    dayStartEquity: seed,
    dayPnl: 0,
    dayStop: false,
    lastExit: { long: 0, short: 0 },
    weekIndex: 1,
    weekStartTs: now,
    weeks: [{ i: 1, startTs: now, endTs: null, closed: false }],
    trades: [],
    logs: [],
    lastCandleTs: 0,
    lastRunTs: 0,
  };
}

async function readJSON(url) {
  const r = await fetch(url, { headers: UA });
  if (!r.ok) throw new Error("read " + r.status + " " + url);
  const t = await r.text();
  if (!t || t === "null") return null;
  return JSON.parse(t);
}
/** 읽은 원본 텍스트의 UTF-8 바이트 수까지 같이 반환(트래픽 측정용) */
async function readJSONSized(url) {
  const r = await fetch(url, { headers: UA });
  if (!r.ok) throw new Error("read " + r.status + " " + url);
  const t = await r.text();
  const bytes = new TextEncoder().encode(t || "").length;
  if (!t || t === "null") return { obj: null, bytes };
  return { obj: JSON.parse(t), bytes };
}
const jsonBytes = (o) => new TextEncoder().encode(JSON.stringify(o)).length;
async function writeJSON(url, obj) {
  const r = await fetch(silentUrl(url), { method: "PUT", headers: { ...UA, "Content-Type": "application/json" }, body: JSON.stringify(obj) });
  if (!r.ok) throw new Error("write " + r.status);
  return true;
}
function toArr(v) {
  if (Array.isArray(v)) return v;
  if (v && typeof v === "object") return Object.keys(v).map((k) => v[k]).filter((x) => x != null);
  return [];
}
function normalizeBot(bot) {
  bot.v = VERSION;
  bot.trades = toArr(bot.trades).map((t) => (Array.isArray(t) ? unpackTrade(t) : t));
  bot.logs = toArr(bot.logs);
  bot.weeks = toArr(bot.weeks);
  bot.cfg = { ...DEF_CFG, ...(bot.cfg && typeof bot.cfg === "object" ? bot.cfg : {}) };
  /* v7.3 — 옛 봇은 allocMode 없음(null) → /league/fullseed 1회 배정에서 채운다 */
  bot.allocMode = bot.allocMode && ALLOC[bot.allocMode] ? bot.allocMode : null;
  const f = bot.filters && typeof bot.filters === "object" ? bot.filters : {};
  const fh = f.hours && typeof f.hours === "object" ? f.hours : {};
  const fr = f.rsi && typeof f.rsi === "object" ? f.rsi : {};
  const bits = (n, len) => Array.from({ length: len }, (_, i) => (((Number(n) || 0) >> i) & 1) === 1);
  bot.filters = {
    /* v6.4 — 저장은 비트마스크 {h,r,s}, 메모리는 기존 {hours,rsi,side} (옛 저장본도 그대로 읽힌다) */
    hours: f.h != null ? bits(f.h, 4) : [0, 1, 2, 3].map((i) => !!fh[i]),
    rsi: f.r != null ? bits(f.r, 7) : [0, 1, 2, 3, 4, 5, 6].map((i) => !!fr[i]),
    side: f.s != null ? { long: ((Number(f.s) || 0) & 1) === 1, short: ((Number(f.s) || 0) & 2) === 2 }
      : { long: !!(f.side && f.side.long), short: !!(f.side && f.side.short) },
  };
  const le = bot.lastExit && typeof bot.lastExit === "object" ? bot.lastExit : {};
  bot.lastExit = { long: le.long || 0, short: le.short || 0 };
  bot.gen = bot.gen || 1;
  bot.highlev = !!(bot.highlev || bot.tag === "highlev" || String(bot.id || "").startsWith("HL"));   // v7.5 — 옛 저장본 호환
  bot.hlGroup = bot.highlev ? hlGroupOf(bot) : "";   // v7.5b — A/B/C 조(옛 저장본은 cfg 성향으로 역산)
  bot.keepBase = !!bot.keepBase;
  bot.crown = bot.crown || 0;
  bot.bankrupt = !!bot.bankrupt;
  bot.bankruptAt = bot.bankruptAt || 0;
  bot.mx = bot.mx != null ? bot.mx : null;
  bot.strat = bot.strat || "";
  bot.tier = bot.tier || "";
  bot.filt = bot.filt || "";
  bot.grp = bot.grp || "";
  bot.weekIndex = bot.weekIndex || 1;
  bot.weekStartTs = bot.weekStartTs || Date.now();
  if (bot.acc && (typeof bot.acc !== "object" || Array.isArray(bot.acc))) delete bot.acc;
  if (bot.acc) accOf(bot);
  if (!bot.weeks.length) bot.weeks = [{ i: bot.weekIndex, startTs: bot.weekStartTs, endTs: null, closed: false }];
  return bot;
}

/* ---------------- 저장: 인덱스 + 샤드 ---------------- */
function emptyIndex() {
  return { v: VERSION, shards: Array.from({ length: SHARDS }, () => []), order: [], pos: {}, sum: {}, updatedAt: 0 };
}
/* v6.4 인덱스 다이어트 — 기본값과 같은 칸은 저장하지 않고 읽을 때 되채운다.
 * 메모리 안의 idx.sum 항목은 항상 전체 필드이고(기존 로직 그대로), writeIndex만 압축본을 올린다. */
const IDX_DEF = {
  a: "", ac: -1, ad: 0, adl: 0, ae: true, am: 0, asm: 1.2, bbt: 0.1, bk: 0, bkt: 0, c: 0, ca: 0, cd: 0, cw: 0,
  d: 0, ds: 0, dsp: 100, e: 1, ef: 20, el: 0, es: 60, fee: 0.05, fi: "", fu: 0, fx: 0, g: "", gn: 1, gr: 0,
  ht: 0, hl: 0, hg: "", il: 0, ix: 0, kb: 0, lt: 0, lv: 7, md: "auto", mdd: 0, mp: 25, nr: 0, p: 0, pf: 0, pl: 0, pm: 0, sm: 0,
  tf: 0.5,
  rg: [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]],
  rl1: 35, rl2: 48, rrh: 65, rrl: 35, rs1: 52, rs2: 65, sg: 0, sl: 0.8,
  sd: [[0, 0], [0, 0]],
  sn: [[0, 0], [0, 0], [0, 0]], st: "", sw: 0, t: "", t1: 1.2, t2: 2.5, ti: "", tp: 0, tr: 0, vm: 1.2, wk: 1, wr: 0, wn: 0,
};
function idxFill(e) {
  const o = { ...IDX_DEF, ...(e || {}) };
  o.rg = Array.isArray(o.rg) && o.rg.length === 3 ? o.rg.map((r) => (Array.isArray(r) ? r.slice() : [0, 0, 0, 0])) : IDX_DEF.rg.map((r) => r.slice());
  o.sn = Array.isArray(o.sn) && o.sn.length === 3 ? o.sn.map((r) => (Array.isArray(r) ? r.slice() : [0, 0])) : IDX_DEF.sn.map((r) => r.slice());
  o.sd = Array.isArray(o.sd) && o.sd.length === 2 ? o.sd.map((r) => (Array.isArray(r) ? [Number(r[0]) || 0, Number(r[1]) || 0] : [0, 0])) : IDX_DEF.sd.map((r) => r.slice());
  return o;
}
function idxPack(e) {
  const o = {};
  for (const k of Object.keys(e || {})) {
    const v = e[k];
    if (v === undefined) continue;
    if (k in IDX_DEF) {
      const d = IDX_DEF[k];
      if (v === d) continue;
      if (Array.isArray(d) && Array.isArray(v) && JSON.stringify(v) === JSON.stringify(d)) continue;
    }
    o[k] = v;
  }
  return o;
}
async function readIndex() {
  try {
    const idx = await readJSON(URL_INDEX);
    if (idx && idx.v === VERSION && Array.isArray(idx.shards) && idx.shards.length === SHARDS && idx.sum && typeof idx.sum === "object") {
      idx.pos = idx.pos && typeof idx.pos === "object" ? idx.pos : {};
      idx.order = Array.isArray(idx.order) ? idx.order : [];
      for (const id of Object.keys(idx.sum)) if (idx.sum[id] && typeof idx.sum[id] === "object") idx.sum[id] = idxFill(idx.sum[id]);
      return idx;
    }
  } catch (_) {}
  return null;
}
async function writeIndex(idx) {
  idx.updatedAt = Date.now();
  const sum = {};
  for (const id of Object.keys(idx.sum)) if (idx.sum[id]) sum[id] = idxPack(idx.sum[id]);
  await writeJSON(URL_INDEX, { ...idx, sum });
}
/* v6.4 저장 포맷 — Firebase에 쓰는 순간만 압축한다(메모리·API는 기존 그대로).
 *   ① cfg: DEF_CFG와 같은 값은 빼고 다른 값만 저장(읽을 때 normalizeBot이 DEF_CFG를 다시 병합)
 *   ② filters: {hours,rsi,side} 불리언 배열 → 비트마스크 {h,r,s}
 *   ③ logs MAX_LOGS(5) · trades MAX_TRADES(25) 상한 */
const DEF_CFG_KEYS = () => Object.keys(DEF_CFG);
function cfgDelta(cfg) {
  const o = {};
  const src = cfg || {};
  for (const k of DEF_CFG_KEYS()) if (k in src && src[k] !== DEF_CFG[k]) o[k] = src[k];
  for (const k of Object.keys(src)) if (!(k in DEF_CFG)) o[k] = src[k];
  return o;
}
function bitsOf(arr, len) { let n = 0; for (let i = 0; i < len; i++) if (arr && arr[i]) n |= 1 << i; return n; }
function compactFilters(f) {
  const x = f || {};
  return {
    h: bitsOf(x.hours, 4), r: bitsOf(x.rsi, 7),
    s: (x.side && x.side.long ? 1 : 0) | (x.side && x.side.short ? 2 : 0),
  };
}
/** 저장용 사본 — 원본 봇 객체는 건드리지 않는다 */
function storeBot(bot) {
  const o = { ...bot };
  o.cfg = cfgDelta(bot.cfg);
  o.filters = compactFilters(bot.filters);
  /* v7.6 저장 다이어트 — 금액·수익률은 1원 단위 반올림, 거래·로그는 봇 종류별 보관 한도로 자른다 */
  for (const k of ["cash", "equity", "dayPnl", "dayStartEquity", "lastEquity"]) {
    const v = Number(o[k]);
    if (o[k] != null && isFinite(v)) o[k] = Math.round(v);
  }
  if (o.pos && typeof o.pos === "object") {
    const p = { ...o.pos };
    for (const k of ["qty", "margin", "initMargin", "entryFee", "pnlSoFar", "baseEq"]) { const v = Number(p[k]); if (p[k] != null && isFinite(v)) p[k] = Math.round(v * 1e6) / 1e6; }
    o.pos = p;
  }
  const capT = maxTradesOf(bot);
  if (Array.isArray(o.trades)) o.trades = o.trades.slice(-capT).map((t) => packTrade(roundTrade(t)));
  const capL = maxLogsOf(bot);
  if (Array.isArray(o.logs) && o.logs.length > capL) o.logs = o.logs.slice(0, capL);
  return o;
}
/** v7.6 거래 배열 저장 — 키 이름(약 200B/건)을 없애 거래 1건을 약 110B로 줄인다. 읽을 때 객체로 되돌린다. */
const TRADE_FIELDS = ["weekIndex", "entryTs", "exitTs", "side", "entryPx", "exitPx", "margin", "lev", "pnl", "retPct",
  "hourKst", "emaTrend", "rsiAtEntry", "volRatio", "exitReason", "tp1Done", "mode", "peakPct", "sweep", "mktRegime", "session"];
function packTrade(t) {
  return TRADE_FIELDS.map((k) => {
    const v = t[k];
    if (v === undefined) return null;
    if (k === "tp1Done") return v ? 1 : 0;
    return v;
  });
}
function unpackTrade(a) {
  const o = {};
  for (let i = 0; i < TRADE_FIELDS.length; i++) {
    const k = TRADE_FIELDS[i];
    const v = a[i];
    o[k] = k === "tp1Done" ? !!v : (v === null ? null : v);
  }
  return o;
}
/** v7.6 거래 1건 저장 반올림 — 화면 표시 정밀도(원·0.01)만 남겨 샤드 JSON을 가볍게 */
function roundTrade(t) {
  const c = { ...t };
  for (const k of ["entryPx", "exitPx", "retPct", "peakPct"]) { const v = Number(c[k]); if (c[k] != null && isFinite(v)) c[k] = Math.round(v * 100) / 100; }
  for (const k of ["pnl"]) { const v = Number(c[k]); if (c[k] != null && isFinite(v)) c[k] = Math.round(v); }
  for (const k of ["margin"]) { const v = Number(c[k]); if (c[k] != null && isFinite(v)) c[k] = Math.round(v); }
  return c;
}
function shardBotsObj(arr) {
  const bots = {};
  for (const b of arr) bots[b.id] = storeBot(b);
  return { v: VERSION, bots };
}
async function saveShard(i, data) {
  const bots = {};
  const src = data.bots || {};
  for (const k of Object.keys(src)) if (src[k]) bots[k] = storeBot(src[k]);
  await writeJSON(urlShard(i), { v: VERSION, bots });
}
/* ---------------- v7.6 차분 저장(PATCH) — 1분마다 바뀐 칸만 보낸다 ----------------
 * 샤드·인덱스·서버를 풀롤 PUT하면 1분에 수백 KB가 나간다. Firebase REST PATCH는
 * 보낸 객체를 기존 값에 깊게 병합하고 null은 삭제로 처리하므로, 바뀐 잎새만 골라
 * 보내면 쓰기 트래픽이 수십 분의 1로 줄어든다. (배열은 숫자 키 객체로 병합 — 꼬리 삭제는 null) */
async function patchJSON(url, obj) {
  return fetch(silentUrl(url), { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(obj) });
}
/** 🔑 Firebase REST PATCH는 '한 단계 update'다 — 중첩 객체를 보내면 그 노드를 통째로 갈아 끼운다.
 *  그래서 차분은 잎새까지 펼친 다중 경로({ "bots/H7002/cfg/lev": 30, "bots/H7002/pos": null })로 보낸다. */
const PATH_BAD = /[.#$\[\]\/]/;
function flattenPatch(obj, prefix, out) {
  for (const k of Object.keys(obj)) {
    if (PATH_BAD.test(k)) return null;                    // 경로로 쓸 수 없는 키 → 호출부가 풀 저장으로 폴백
    const v = obj[k];
    const p = prefix ? prefix + "/" + k : k;
    if (v && typeof v === "object" && !Array.isArray(v)) { if (flattenPatch(v, p, out) === null) return null; }
    else out[p] = v;
  }
  return out;
}
async function patchFlat(url, diff, prefix) {
  const flat = flattenPatch(diff, prefix || "", {});
  if (flat === null) throw new Error("path-unsafe key");
  await patchJSON(url, flat);
  return flat;
}
const isPlain = (x) => !!x && typeof x === "object" && !Array.isArray(x);
/** oldV → newV 로 바꾸는 차분 패치를 만든다. 같으면 undefined, 삭제는 null */
function diffPatch(oldV, newV) {
  if (newV === undefined || newV === null) {
    if (oldV === undefined || oldV === null) return undefined;
    return null;
  }
  if (Array.isArray(newV)) {
    const o = Array.isArray(oldV) ? oldV : [];
    const out = {};
    let any = false;
    for (let i = 0; i < newV.length; i++) {
      const d = diffPatch(o[i], newV[i]);
      if (d !== undefined) { out[i] = d; any = true; }
    }
    for (let i = newV.length; i < o.length; i++) { out[i] = null; any = true; }
    return any ? out : undefined;
  }
  if (isPlain(newV)) {
    const o = isPlain(oldV) ? oldV : {};
    const out = {};
    let any = false;
    for (const k of Object.keys(newV)) {
      const d = diffPatch(o[k], newV[k]);
      if (d !== undefined) { out[k] = d; any = true; }
    }
    for (const k of Object.keys(o)) if (!Object.prototype.hasOwnProperty.call(newV, k)) { out[k] = null; any = true; }
    return any ? out : undefined;
  }
  return newV === oldV ? undefined : newV;
}
/** 🛡 안전 차분 — 삭제(null)는 허용 목록 키에만 낸다. 나머지 키는 값이 있을 때만 덮어쓴다.
 *  (라이브에서 차분 저장이 봇 레코드 필드를 지운 사고 뒤, 지우기는 pos·death 등 소수로 제한)
 *  🐞 v7.7 수정 — 예전에는 자식 키를 모두 allowDel=false로 내려 `pos: null`(포지션 청산)이 아예 실리지 않았다.
 *  그래서 저장본에 옛 포지션이 남아 매 크론 같은 포지션을 다시 청산하며 현금이 불어났다(현금 인플레).
 *  이제 키 이름이 허용 목록(pos·death·evictReason·deathLogged)에 있을 때만 삭제를 낸다. */
/* 🐞 v8.5 — `acc`(누적 성적 카운터)를 삭제 목록에 넣는다. 슬롯이 신인으로 교체될 때
   차분 PATCH는 새 봇에 없는 키를 지우지 않아, 전임자의 acc가 서버에 남아 새 봇 성적에 합산됐다
   (현금은 1억인데 전적은 전임자 = 판정 오염). */
const PATCH_DEL_KEYS = new Set(["pos", "death", "evictReason", "deathLogged", "acc"]);
function diffPatchSafe(oldV, newV, allowDel) {
  if (newV === undefined) return undefined;
  if (newV === null) {
    if (oldV === undefined || oldV === null) return undefined;
    return allowDel ? null : undefined;
  }
  if (Array.isArray(newV)) {
    const o = Array.isArray(oldV) ? oldV : [];
    const out = {};
    let any = false;
    for (let i = 0; i < newV.length; i++) {
      const d = diffPatchSafe(o[i], newV[i], false);
      if (d !== undefined) { out[i] = d; any = true; }
    }
    for (let i = newV.length; i < o.length; i++) { out[i] = null; any = true; }   // 배열 꼬리만 삭제
    return any ? out : undefined;
  }
  if (isPlain(newV)) {
    const o = isPlain(oldV) ? oldV : {};
    const out = {};
    let any = false;
    for (const k of Object.keys(newV)) {
      const d = diffPatchSafe(o[k], newV[k], PATCH_DEL_KEYS.has(k));
      if (d !== undefined) { out[k] = d; any = true; }
    }
    if (allowDel) for (const k of Object.keys(o)) if (!Object.prototype.hasOwnProperty.call(newV, k) && PATCH_DEL_KEYS.has(k)) { out[k] = null; any = true; }
    return any ? out : undefined;
  }
  return newV === oldV ? undefined : newV;
}
/** 차분 패치 본문 크기(바이트) — 빈 패치면 0 */
function patchBytes(p) { return p === undefined ? 0 : new TextEncoder().encode(JSON.stringify(p)).length; }
async function writeShardPatch(i, oldBots, newBots, dbg) {
  const patch = { bots: {} };
  let n = 0, bytes = 0;
  const olds = oldBots || {}, news = newBots || {};
  for (const id of Object.keys(news)) {
    const d = diffPatchSafe(olds[id], storeBot(news[id]), true);   // olds[id]는 이미 저장 형식(삭제는 pos·death 등만)
    if (d !== undefined) { patch.bots[id] = d; n += 1; bytes += patchBytes(d) + id.length + 4; }
  }
  for (const id of Object.keys(olds)) if (!news[id]) { patch.bots[id] = null; n += 1; bytes += 8 + id.length; }
  if (!n) return { wrote: false, bytes: 0, bots: 0 };
  await patchFlat(urlShard(i), patch, "");
  return { wrote: true, bytes: bytes + 20, bots: n };
}
async function writeIndexPatch(idx, snap) {
  const oldSum = (snap && snap.sum) || {};
  const next = {};
  for (const id of Object.keys(idx.sum)) if (idx.sum[id]) next[id] = idxPack(idx.sum[id]);
  const patch = {};
  let n = 0, bytes = 0;
  for (const id of Object.keys(next)) {
    const d = diffPatch(oldSum[id], next[id]);
    if (d !== undefined) { patch[id] = d; n += 1; bytes += patchBytes(d) + id.length + 4; }
  }
  for (const id of Object.keys(oldSum)) if (!next[id]) { patch[id] = null; n += 1; bytes += 8 + id.length; }
  const meta = {};
  const oldMeta = (snap && snap.meta) || {};
  const nowMeta = { updatedAt: Date.now(), shards: idx.shards, order: idx.order, v: idx.v };
  for (const k of Object.keys(nowMeta)) {
    const d = diffPatch(oldMeta[k], nowMeta[k]);
    if (d !== undefined) { meta[k] = d; bytes += patchBytes(d) + 10; }
  }
  const touchedN = Object.keys(meta).length;
  if (!n && !touchedN) return { wrote: false, bytes: 0, bots: 0 };
  idx.updatedAt = nowMeta.updatedAt;
  await patchFlat(URL_INDEX, { sum: patch, ...meta }, "");
  return { wrote: true, bytes: bytes + 30, bots: n };
}
/** 서버 문서 차분 저장 — 이번 크론에 바뀐 키만 */
async function saveServerDiff(server, raw) {
  const d = diffPatch(raw || {}, server);
  if (d === undefined) return 0;
  const bytes = patchBytes(d);
  await patchFlat(URL_SERVER, d, "");
  return bytes;
}
async function saveShardArr(i, arr) { await writeJSON(urlShard(i), shardBotsObj(arr)); }
/** 비상용 — 압축 저장본을 옛 워커(v6.3 이하)가 읽는 전체 필드 형식으로 되돌린다 */
async function saveShardFull(i, data) { await writeJSON(urlShard(i), { v: VERSION, bots: data.bots || {} }); }
/** v6.4 — 다른 샤드의 포지션 1개만 점검할 때: 샤드 전체(수십 KB) 대신 봇 1개만 읽고 쓴다 */
async function readBotOnly(sh, id) {
  let o = null;
  try { o = await readJSON(urlShardBot(sh, id)); } catch (_) { return null; }
  if (!o || typeof o !== "object") return null;
  const b = normalizeBot(o);
  if (!b.id) b.id = id;
  return b;
}
async function saveBotOnly(sh, id, bot) { await writeJSON(urlShardBot(sh, id), storeBot(bot)); }
async function readShard(i) {
  let o = null;
  try { o = await readJSON(urlShard(i)); } catch (_) {}
  const raw = (o && o.bots && typeof o.bots === "object") ? o.bots : {};
  const bots = {};
  for (const k of Object.keys(raw)) {
    if (!raw[k] || typeof raw[k] !== "object") continue;
    /* v7.6 차분 저장용 원본(저장 형식 그대로)은 그대로 두고, 정규화는 깊은 복사본에만 한다 */
    let copy;
    try { copy = typeof structuredClone === "function" ? structuredClone(raw[k]) : JSON.parse(JSON.stringify(raw[k])); } catch (_) { copy = JSON.parse(JSON.stringify(raw[k])); }
    bots[k] = normalizeBot(copy);
    if (!bots[k].id) bots[k].id = k;
  }
  return { bots, raw };
}
function shardOfId(idx, id) {
  for (let i = 0; i < SHARDS; i++) if ((idx.shards[i] || []).includes(id)) return i;
  return null;
}

/** v3 이하 레거시(/bots/{id}) → 샤드 마이그레이션. 원본은 그대로 둔다(롤백 안전). */
async function ensureIndex() {
  const found = await readIndex();
  if (found) return found;
  let legacy = {};
  try { legacy = (await readJSON(URL_BOTS)) || {}; } catch (_) { legacy = {}; }
  const now = Date.now();
  const idx = emptyIndex();
  const ids = Object.keys(legacy).filter((k) => legacy[k] && typeof legacy[k] === "object");
  ids.sort((a, b) => (a === "default" ? -1 : b === "default" ? 1 : (legacy[a].createdAt || 0) - (legacy[b].createdAt || 0)));
  const arrs = Array.from({ length: SHARDS }, () => []);
  ids.slice(0, MAX_BOTS).forEach((id, n) => {
    const b = normalizeBot(legacy[id]);
    b.id = id;
    b.tag = b.tag || "";
    const s = n % SHARDS;
    arrs[s].push(b);
    idx.shards[s].push(id);
    idx.order.push(id);
    idx.sum[id] = idxEntry(b);
    if (b.pos) idx.pos[id] = s;
  });
  if (!idx.order.length) {
    const b = newBot("default", "타일러 기본 5분봉", "타일러", now);
    log(b, "info", "기본 슬롯 생성 · 가상 시드 1억 원");
    arrs[0].push(b);
    idx.shards[0].push("default");
    idx.order.push("default");
    idx.sum["default"] = idxEntry(b);
  }
  await Promise.all(arrs.map((a, i) => saveShardArr(i, a)));
  await writeIndex(idx);
  return idx;
}

/* ---------------- 로그·회계 ---------------- */
/** v6.4 — 최근 MAX_LOGS(5)건만 보관하되, 캔들(조건 미충족·보유 유지) 로그는 최신 1건만 남긴다.
 *  5분마다 찍히는 캔들 로그가 진입/청산 기록을 밀어내지 않으므로 화면도 더 읽힌다(샤드 JSON도 대폭 감소). */
function trimLogs(bot) {
  const logs = bot.logs || [];
  const cap = maxLogsOf(bot);
  if (logs.length <= 1) return;
  let candle = 0, cut = false;
  for (let i = 0; i < logs.length; i++) {
    if (logs[i] && logs[i].type === "candle") { if (candle >= 1) { cut = true; break; } candle += 1; }
  }
  if (!cut && logs.length <= cap) return;
  const keep = [];
  candle = 0;
  for (const l of logs) {
    if (l && l.type === "candle") { if (candle >= 1) continue; candle += 1; }
    keep.push(l);
    if (keep.length >= cap) break;
  }
  bot.logs = keep;
}
function log(bot, type, msg, extra) {
  bot.logs.unshift({ ts: Date.now(), type, msg, ...(extra || {}) });
  trimLogs(bot);
}
/** v6.4 — 옛 저장본의 긴 캔들 로그를 짧은 문구로 다시 쓴다(1회 다이어트) */
function shortCandleMsg(m) {
  const s = String(m || "");
  if (!/^5분봉 /.test(s)) return s;
  const t = s.match(/5분봉 (?:\d{4}-\d\d-\d\d )?(\d\d:\d\d)/);
  if (!t) return s;
  if (/보유/.test(s)) return `${t[1]} 봉 · 보유 유지${/본절/.test(s) ? " (본절)" : ""}`;
  const rsi = (s.match(/RSI ([\d.]+)/) || [])[1];
  const vol = (s.match(/vol ([\d.]+)x/) || [])[1];
  return `${t[1]} 봉${rsi ? ` · RSI ${rsi}` : ""}${vol ? ` · vol ${vol}x` : ""} → 미충족`;
}

const dirOf = (side) => (side === "long" ? 1 : -1);
/** 20배 이상 격리 포지션의 강제청산가 — 진입가에서 (남은 증거금/수량)만큼 역행한 지점 */
function liqPriceOf(p) {
  if (!p || !(Number(p.lev) >= LIQ_LEV) || !(p.qty > 0) || !(p.margin > 0)) return 0;
  const dist = p.margin / p.qty;
  return p.side === "long" ? p.entryPx - dist : p.entryPx + dist;
}
/** 강제청산 — 남은 증거금 전액 소진(-100%)으로 정리, 추가 손실이 현금을 뚫지 않는다 */
function liquidatePosition(bot, now, liqPx, evs) {
  const p = bot.pos;
  if (!p) return null;
  const lost = p.margin;
  p.qty = 0; p.margin = 0; p.pnlSoFar += -lost;
  const pnl = p.pnlSoFar - p.entryFee;
  const tr = {
    weekIndex: bot.weekIndex, entryTs: p.openedTs, exitTs: now,
    side: p.side, entryPx: p.entryPx, exitPx: Math.round(liqPx * 100) / 100,
    margin: Math.round(p.initMargin), lev: p.lev,
    pnl: Math.round(pnl * 100) / 100,
    retPct: Math.round((pnl / p.initMargin) * 10000) / 100,
    hourKst: p.hourKst, emaTrend: p.emaTrend,
    rsiAtEntry: p.rsiAtEntry == null ? null : Math.round(p.rsiAtEntry * 10) / 10,
    volRatio: p.volRatio == null ? null : Math.round(p.volRatio * 100) / 100,
    exitReason: "LIQ", tp1Done: p.tp1Done, mode: p.mode || "trend",
    peakPct: Math.round((p.peakPct || 0) * 100) / 100, sweep: p.sweepAtEntry ? 1 : 0,
  };
  cxStamp(tr, p);   // 💸 v8.3 — 실제 수수료·진입 명목금액(메모리 전용 · 저장 형식 불변)
  pushTrade(bot, tr);
  bot.dayPnl += pnl;
  bot.lastExit[p.side] = now;
  log(bot, "risk", `🔥 강제청산(LIQ) · ${p.side === "long" ? "롱" : "숏"} @ ${fmt(liqPx)} · ${p.lev}x · 증거금 ${fmt(lost)}원 전액 소진 (-100%)`);
  if (evs) evs.push({ ts: now, id: bot.id, n: bot.name, type: "exit", reason: "LIQ", side: p.side, px: Math.round(liqPx * 100) / 100, pnl: Math.round(pnl), ret: tr.retPct });
  bot.pos = null;
  return tr;
}
function unrealized(pos, price, feePct) {
  if (!pos) return 0;
  return pos.qty * (price - pos.entryPx) * dirOf(pos.side) - pos.qty * price * (feePct / 100);
}
const equityOf = (bot, price) => bot.cash + (bot.pos ? bot.pos.margin : 0) + unrealized(bot.pos, price, bot.cfg.feePct);
const fmt = (n) => Number(Math.round(n)).toLocaleString("en-US");

/** 진입 시점의 실효 TP/SL — ATR 모드면 변동성(atrPct)에 맞춰 자동 산정 */
function effTPSL(cfg, ind) {
  /* v7.5b C조 — 손절폭만 1.2×ATR(약 0.6~0.9%)로 넓히고 TP1/TP2는 승률 특화 값을 그대로 둔다 */
  const atrMult = Number(cfg && cfg.slAtrMult) || 0;
  if (atrMult > 0 && !cfg.atrMode) {
    const raw = (ind && Number(ind.atrPct) > 0 ? Number(ind.atrPct) : 0) * atrMult;
    const sl = Math.round(Math.min(HL_C_SL_MAX, Math.max(HL_C_SL_MIN, raw || HL_C_SL_MIN)) * 100) / 100;
    return { tp1: cfg.tp1, tp2: cfg.tp2, sl, atr: true };
  }
  if (cfg.atrMode) {
    const raw = (ind && ind.atrPct ? ind.atrPct : 0) * (cfg.atrSlMult || 1.2);
    const sl = Math.round(Math.min(3.0, Math.max(0.4, raw)) * 100) / 100;
    return { tp1: Math.round(sl * 1.4 * 100) / 100, tp2: Math.round(sl * 2.6 * 100) / 100, sl, atr: true };
  }
  return { tp1: cfg.tp1, tp2: cfg.tp2, sl: cfg.sl, atr: false };
}

/* ---------------- v7.3 시드 98% 풀 활용 ---------------- */
/** 봇에 배정된 투입 방식 (없으면 null → 기존 단발 진입) */
function allocOf(bot) {
  const m = bot && bot.allocMode;
  return m && ALLOC[m] ? m : null;
}
/** 문자열 → 결정적 해시 (봇 id로 계단·대기시간을 분산) */
function hashOf(s) {
  let h = 7;
  const t = String(s || "x");
  for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 100003;
  return h;
}
/** 청산까지의 가격 거리(%) — 격리 증거금 전액 기준이라 레버리지만으로 결정된다(100/lev) */
const liqDistPct = (lev) => 100 / Math.max(1, Number(lev) || 1);
/** 고배 청산 보호 — SL이 청산선 안쪽(청산 거리의 85%)에 오도록 깎는다 */
function guardSL(sl, lev) {
  const cap = liqDistPct(lev) * SL_LIQ_SAFE;
  return Math.round(Math.max(0.05, Math.min(Number(sl) || 0.8, cap)) * 100) / 100;
}
/** 봇의 계획 비중이 98%보다 낮으면(오답 노트 상한) 계단도 같은 비율로 줄인다 */
function legScale(bot) {
  const pct = Number(bot && bot.cfg ? bot.cfg.marginPct : FULL_SEED_PCT);
  return Math.max(0.05, Math.min(1, (isFinite(pct) && pct > 0 ? pct : FULL_SEED_PCT) / FULL_SEED_PCT));
}
/** 진입 방식별 계단 비중(%) */
function allocLegPcts(mode) {
  const a = ALLOC[mode];
  return a ? a.legs.slice() : [];
}
/** 1회 진입에 실제로 넣을 증거금 — 가용 현금(수수료 포함)을 넘지 않게 깎는다 */
function capMargin(cash, want, lev, feePct) {
  const f = (Number(feePct) || 0) / 100;
  /* v7.5 — 98% 원샷 고배는 margin+fee가 현금과 정확히 같아져 부동소수 오차로 "현금 부족"이 날 수 있다.
     1원 버퍼를 남겨 어떤 레버에서도 진입이 막히지 않게 한다. */
  const cap = Math.max(0, cash / (1 + (Number(lev) || 1) * f) - 1);
  return Math.max(0, Math.min(Number(want) || 0, cap));
}
/** 진입 방식 결정 — 고배(20x↑)는 청산 거리가 좁아 분할 계단을 담을 수 없으므로 원샷 */
function allocForBot(bot, i) {
  const lev = Number(bot && bot.cfg ? bot.cfg.lev : 0) || 0;
  if (lev >= LIQ_LEV) return "allin";
  return ALLOC_CODES[((Number(i) || 0) % ALLOC_CODES.length + ALLOC_CODES.length) % ALLOC_CODES.length];
}
/** v7.3 1회성 배정 — 아직 allocMode가 없는 봇에 방식 배정 + 비중 98% */
function assignAllocFor(bot, i) {
  if (!bot || !bot.cfg) return false;
  let ch = false;
  if (!allocOf(bot)) { bot.allocMode = allocForBot(bot, i); ch = true; }
  if (Number(bot.cfg.marginPct) !== FULL_SEED_PCT) { bot.cfg.marginPct = FULL_SEED_PCT; ch = true; }
  return ch;
}
/** 평단 기준 TP/SL 가격 재계산 — 분할 추가 진입으로 평단이 움직일 때마다 호출 */
function syncPosPrices(p) {
  const d = p.side === "long" ? 1 : -1;
  p.tp1Px = p.entryPx * (1 + (d * p.t1) / 100);
  p.tp2Px = p.entryPx * (1 + (d * p.t2) / 100);
  p.slPx = p.entryPx * (1 - (d * p.s0) / 100);
  return p;
}
/** 분할 추가 진입 — 평단·수량·증거금을 다시 계산하고 TP/SL을 새 평단에 다시 맞춘다 */
function addLeg(bot, price, want, now, evs) {
  const p = bot.pos;
  if (!p || !(price > 0)) return 0;
  price = slipPx(price, p.side, true);   // 🧾 v8.4
  const feePct = Number(bot.cfg.feePct) || 0.05;
  const margin = capMargin(bot.cash, want, p.lev, feePct);
  const entryFee = (margin * p.lev * feePct) / 100;
  if (margin < 1000 || margin + entryFee > bot.cash + 1e-6) return 0;
  const addQty = (margin * p.lev) / price;
  const totalQty = p.qty + addQty;
  p.entryPx = totalQty > 0 ? (p.entryPx * p.qty + price * addQty) / totalQty : price;
  p.qty = totalQty;
  p.margin += margin;
  p.initMargin += margin;          // 수익률 기준 = 지금까지 총 투입 증거금
  p.entryFee += entryFee;
  bot.cash -= margin + entryFee;
  p.legs = (Number(p.legs) || 1) + 1;
  const kind = p.allocMode && ALLOC[p.allocMode] ? ALLOC[p.allocMode].kind : "one";
  const oldSl = p.slPx;
  syncPosPrices(p);
  /* 불타기·2분할(이미 이익 중에 추가)은 손절을 느슨하게 풀지 않는다 — TP1 후 본절 보호 유지.
     물타기는 평단이 내려간 만큼 SL도 따라 내려가야 계단이 살아남는다. */
  if (kind !== "avg" && oldSl) p.slPx = p.side === "long" ? Math.max(oldSl, p.slPx) : Math.min(oldSl, p.slPx);
  log(bot, "entry", `➕ 분할 ${p.legs}차 추가 @ ${fmt(price)} · 증거금 ${fmt(margin)}원 → 총 ${fmt(p.initMargin)}원(${Math.round((p.initMargin / (p.baseEq || p.initMargin)) * 100)}%) · 새 평단 ${fmt(p.entryPx)} · SL ${p.s0}%`);
  return margin;
}
function openPosition(bot, now, price, side, ind, trend, mode, evs) {
  const cfg = bot.cfg;
  price = slipPx(price, side, true);   // 🧾 v8.4 — 시장가 진입 슬리피지
  const tp = cfg.sqSetup ? sqTPSL(cfg, ind, price, side) : cfg.beastSetup ? beastTPSL(cfg, ind, price, side) : effTPSL(cfg, ind);
  const am = Number(cfg.riskPct) > 0 || cfg.beastSetup ? null : allocOf(bot);   // v7.13 — 손실 고정 봇은 분할 계단을 쓰지 않는다 · 🦁 v8.0 야수는 불타기 전용
  /* v7.3 — 물타기형은 3차 계단(-1.2%)까지 살아남도록 SL 폭을 넓힌 뒤, 청산선 안쪽으로 보정 */
  const slPct = am && ALLOC[am].kind === "avg" ? guardSL(Math.max(Number(tp.sl) || 0, AVG_LEG_SL_MIN), cfg.lev) : guardSL(tp.sl, cfg.lev);
  const eq = equityOf(bot, price);
  const pcts = am ? allocLegPcts(am).map((pct) => pct * legScale(bot)) : [];
  /* 🛡 v7.13 S조 / 🛠 v8.5.2 패치 B — 1회 손절 시 총자산의 riskPct%만 잃도록 증거금을 손절폭에서 역산(최대 98%)
     OI스윕반전은 손절이 구조 손절로 넓어진 만큼 같은 손실액이 되도록 증거금을 줄인다(레버 18~30x는 그대로). */
  const oiRiskPct = cfg.beastSetup === "oisweep" ? Math.max(0, Number(BEAST_OI_RISK_PCT) || 0) : 0;
  const riskPct = Math.max(Number(cfg.riskPct) || 0, oiRiskPct);
  const want = riskPct > 0
    ? Math.min((eq * FULL_SEED_PCT) / 100, ((eq * riskPct) / 100) / (Math.max(0.05, slPct) / 100) / Math.max(1, Number(cfg.lev) || 1))
    : am ? (eq * pcts[0]) / 100 : Math.min(bot.cash, (eq * cfg.marginPct) / 100);
  const feeIn = Number(cfg.feePct) || 0.05;   // 🧾 v8.4 — 즉시 체결 진입은 테이커 수수료 (v7.13 메이커 가정 폐기: 현재가에 바로 체결되는 지정가는 없다)
  const margin = capMargin(bot.cash, want, cfg.lev, feeIn);
  const entryFee = (margin * cfg.lev * feeIn) / 100;
  if (margin < 1000 || margin + entryFee > bot.cash + 1e-6) {
    log(bot, "skip", "증거금/현금 부족으로 진입 취소");
    return false;
  }
  const qty = (margin * cfg.lev) / price;
  bot.cash -= margin + entryFee;
  bot.pos = {
    id: "p" + now, side, entryPx: price, qty,
    margin, initMargin: margin, lev: cfg.lev,
    openedTs: now, tp1Done: false, entryFee, pnlSoFar: 0, peakPct: 0,
    tp1Px: side === "long" ? price * (1 + tp.tp1 / 100) : price * (1 - tp.tp1 / 100),
    tp2Px: side === "long" ? price * (1 + tp.tp2 / 100) : price * (1 - tp.tp2 / 100),
    slPx: side === "long" ? price * (1 - slPct / 100) : price * (1 + slPct / 100),
    t1: tp.tp1, t2: tp.tp2, s0: slPct, atrMode: tp.atr,
    rsiAtEntry: ind.rsi, volRatio: ind.volRatio, emaTrend: trend || ind.trend, hourKst: kstHour(now),
    mode: mode || pickMode(cfg, ind),
    /* v6 — 진입 시점의 장세·세션 태그 (거래 기록으로 승계) */
    regAtEntry: ind.mktRegime || marketRegimeOf(ind),
    sesAtEntry: sessionOf(now),
    /* v7.3 — 시드 풀 활용 분할 계획(첫 진입 때의 총자산 기준, 나머지 계단 금액) */
    allocMode: riskPct > 0 ? null : (am || null), legs: 1, baseEq: eq, firstPx: price,
    legPlan: am && !(riskPct > 0) ? pcts.slice(1).map((pct) => Math.round((eq * pct) / 100)) : [],
    /* 🛠 v8.5.2 패치 B — 이 포지션이 손절에서 잃는 금액과 그 비중(진입 로그·검증용). 불타기 뒤에도 진입 시점 기준 */
    riskPct: riskPct || 0,
    riskEq: riskPct > 0 ? Math.round((margin * cfg.lev * (slPct / 100))) : 0,
    /* v7.13 — S조: 남은 물량 트레일링 폭(0.5×ATR, 0.15~1.0%) · TP1 뒤 본절 버퍼 */
    trailPct: Number(cfg.trailAtrMult) > 0 ? Math.round(Math.min(1.0, Math.max(0.15, (Number(ind.atrPct) || 0) * Number(cfg.trailAtrMult))) * 100) / 100 : 0,
    beBuf: Number(cfg.beBuf) || 0,
    legWaitMin: 0,
    tp1Frac: (() => { const f = Number(cfg.tp1Frac); return isFinite(f) && f > 0 ? Math.min(1, f) : 0.5; })(),   // v7.6 TP1 익절 비중(1 = 고배 전량 익절 · 정예·사용자 봇 0.5)
  };
  if (cfg.beastSetup) beastPosInit(bot.pos, cfg, ind);   // 🦁 v8.0 — 불타기·트레일 상태 초기화
  if (am === "split2") bot.pos.legWaitMin = LEG_CONFIRM_MIN + (Math.abs(hashOf(bot.id)) % 11);   // 5~15분
  log(bot, "entry", `${side === "long" ? "롱" : "숏"} 진입 @ ${fmt(price)} · 증거금 ${fmt(margin)}원 · ${cfg.lev}x · ${bot.pos.mode === "range" ? "⚖️횡보" : "🔥추세"} · RSI ${ind.rsi.toFixed(1)} · vol ${ind.volRatio.toFixed(2)}x${cfg.noRsi ? " · 🔓순수돌파" : ""}${Number(cfg.invertSignal) > 0 ? " · 🍯 정반대(원신호 반대)" : ""} · ${REG_LABEL[bot.pos.regAtEntry] || ""}·${SES_LABEL[bot.pos.sesAtEntry] || ""}${am ? ` · 💰 ${ALLOC[am].label} ${Math.round((margin / (eq || 1)) * 100)}%${bot.pos.legPlan.length ? ` (다음 ${bot.pos.legPlan.length}계단 ${fmt(bot.pos.legPlan.reduce((a, b) => a + b, 0))}원 대기)` : ""}` : ""}${cfg.beastSetup ? ` · 🦁 야수 SL ${slPct}% · TP 천장 OFF(트레일 ${bot.pos.trailAct}% 활성/${bot.pos.trailPct}%)` : tp.atr ? ` · ATR SL ${slPct}%/TP ${tp.tp1}/${tp.tp2}%` : ` · SL ${slPct}%`}${riskPct > 0 ? ` · 🛡 손실 고정 ${riskPct}%(증거금 ${Math.round((margin / (eq || 1)) * 100)}%${oiRiskPct > 0 ? " · OI구조손절" : ""})` : ""}`, { side });
  if (evs) evs.push({ ts: now, id: bot.id, n: bot.name, type: "entry", side, px: Math.round(price * 100) / 100, lev: cfg.lev, ret: 0 });
  return true;
}

function closePortion(bot, price, frac) {
  const p = bot.pos;
  if (!p) return null;
  const qty = p.qty * frac, margin = p.margin * frac;
  const gross = qty * (price - p.entryPx) * dirOf(p.side);
  const exitFee = (qty * price * bot.cfg.feePct) / 100;
  const pnl = gross - exitFee;
  bot.cash += margin + pnl;
  p.qty -= qty; p.margin -= margin; p.pnlSoFar += pnl;
  p.exitFees = (Number(p.exitFees) || 0) + exitFee;   // 💸 v8.3 — 청산 수수료 누적(비용 모델 집계용 · 회계에는 영향 없음)
  return { qty, margin, gross, exitFee, pnl };
}

function finishTrade(bot, now, price, reason, evs) {
  const p = bot.pos;
  if (!p) return null;
  if (reason !== "TP1" && reason !== "TP2") price = slipPx(price, p.side, false);   // 🧾 v8.4 — 손절·트레일·수동은 시장가 청산
  closePortion(bot, price, 1);
  const pnl = p.pnlSoFar - p.entryFee;
  const tr = {
    weekIndex: bot.weekIndex, entryTs: p.openedTs, exitTs: now,
    side: p.side, entryPx: p.entryPx, exitPx: price,
    margin: Math.round(p.initMargin), lev: p.lev,
    pnl: Math.round(pnl * 100) / 100,
    retPct: Math.round((pnl / p.initMargin) * 10000) / 100,
    hourKst: p.hourKst, emaTrend: p.emaTrend,
    rsiAtEntry: p.rsiAtEntry == null ? null : Math.round(p.rsiAtEntry * 10) / 10,
    volRatio: p.volRatio == null ? null : Math.round(p.volRatio * 100) / 100,
    exitReason: reason, tp1Done: p.tp1Done, mode: p.mode || "trend",
    peakPct: Math.round((p.peakPct || 0) * 100) / 100,
    sweep: p.sweepAtEntry ? 1 : 0,
    mktRegime: p.regAtEntry || null,
    session: p.sesAtEntry || null,
  };
  cxStamp(tr, p);   // 💸 v8.3 — 실제 수수료·진입 명목금액(메모리 전용 · 저장 형식 불변)
  pushTrade(bot, tr);
  bot.dayPnl += pnl;
  bot.lastExit[p.side] = now;
  log(bot, "exit", `${reason} · ${p.side === "long" ? "롱" : "숏"} 청산 @ ${fmt(price)} · 손익 ${pnl >= 0 ? "+" : ""}${fmt(pnl)}원 (${tr.retPct >= 0 ? "+" : ""}${tr.retPct.toFixed(2)}%)`, { reason });
  if (evs) evs.push({ ts: now, id: bot.id, n: bot.name, type: "exit", reason, side: p.side, px: Math.round(price * 100) / 100, pnl: Math.round(pnl), ret: tr.retPct });
  bot.pos = null;
  return tr;
}

/* ---------------- 통계 ---------------- */
function statsOf(trades, seedBase) {
  const n = trades.length;
  const wins = trades.filter((t) => t.pnl > 0);
  const losses = trades.filter((t) => t.pnl <= 0);
  const gp = wins.reduce((a, t) => a + t.pnl, 0);
  const gl = losses.reduce((a, t) => a + Math.abs(t.pnl), 0);
  let cum = 0, peak = 0, mdd = 0;
  const sorted = trades.slice().sort((a, b) => a.exitTs - b.exitTs);
  for (const t of sorted) {
    cum += t.pnl;
    if (cum > peak) peak = cum;
    if (peak - cum > mdd) mdd = peak - cum;
  }
  const base = seedBase || (sorted.length ? Math.max(1000, sorted[0].margin * 10) : 1);
  return {
    trades: n, wins: wins.length, losses: losses.length,
    winRate: n ? Math.round((wins.length / n) * 1000) / 10 : 0,
    pnl: Math.round(cum),
    pf: gl > 0 ? Math.round((gp / gl) * 100) / 100 : (gp > 0 ? 99 : 0),
    mdd: Math.round(mdd),
    mddPct: Math.round((mdd / base) * 10000) / 100,
    avgWin: wins.length ? Math.round(gp / wins.length) : 0,
    avgLoss: losses.length ? Math.round(gl / losses.length) : 0,
  };
}
function groupStats(trades, keyFn, labels) {
  const groups = labels.map(() => []);
  for (const t of trades) { const i = keyFn(t); if (i != null && groups[i]) groups[i].push(t); }
  return groups.map((g, i) => ({ label: labels[i], ...statsOf(g) }));
}

/* ---------------- v6.4 누적 통계(샤드 다이어트 안전장치) ----------------
 * bot.trades 는 샤드 크기를 줄이려고 최근 MAX_TRADES(25)건만 보관한다.
 * 25건을 넘겨 밀려나는 옛 거래는 버리지 않고 bot.acc(누적 카운터)에 접어 넣는다.
 *  → 승률·PF·MDD·장세/세션·롱숏·주차 통계는 acc + 최근 거래 합산으로 **전체 이력 그대로** 유지된다.
 *  → 오답 노트(시간대·RSI 구간)와 조건별 표는 최근 거래 창(최대 25건)을 쓴다(표본 문턱 15건·5건보다 크다). */
function emptyAcc() {
  return {
    n: 0, w: 0, gp: 0, gl: 0, pnl: 0, cum: 0, peak: 0, mdd: 0,
    reg: [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]],       // 장세별 [건수, 승, 손익, 총이익]
    ses: [[0, 0], [0, 0], [0, 0]],                          // 세션별 [건수, 승]
    side: { long: [0, 0, 0, 0, 0], short: [0, 0, 0, 0, 0] },// 롱숏 [건수, 승, 손익, 총이익, 총손실]
    wk: {},                                                 // 주차별 [건수, 승, 손익, 총이익, 총손실]
  };
}
/** 거래 1건을 누적 카운터에 접어 넣는다 (순서 = exitTs 오름차순 유지) */
function accFold(bot, t) {
  const a = accOf(bot);
  const win = t.pnl > 0;
  a.n += 1; if (win) a.w += 1;
  if (win) a.gp += t.pnl; else a.gl += Math.abs(t.pnl);
  a.pnl += t.pnl;
  a.cum += t.pnl;
  if (a.cum > a.peak) a.peak = a.cum;
  if (a.peak - a.cum > a.mdd) a.mdd = a.peak - a.cum;
  const ri = REG_KEYS.indexOf(t.mktRegime);
  if (ri >= 0) { const g = a.reg[ri]; g[0] += 1; if (win) { g[1] += 1; g[3] += t.pnl; } g[2] += t.pnl; }
  const si = SES_KEYS.indexOf(t.session);
  if (si >= 0) { a.ses[si][0] += 1; if (win) a.ses[si][1] += 1; }
  const sk = t.side === "short" ? "short" : "long";
  const sd = a.side[sk] || (a.side[sk] = [0, 0, 0, 0, 0]);
  sd[0] += 1; if (win) { sd[1] += 1; sd[3] += t.pnl; } else sd[4] += Math.abs(t.pnl);
  sd[2] += t.pnl;
  const wk = String(t.weekIndex == null ? bot.weekIndex : t.weekIndex);
  const w2 = a.wk[wk] || (a.wk[wk] = [0, 0, 0, 0, 0]);
  w2[0] += 1; if (win) { w2[1] += 1; w2[3] += t.pnl; } else w2[4] += Math.abs(t.pnl);
  w2[2] += t.pnl;
  return a;
}
/** 누적 카운터 정규화(옛 저장본·수동 입력 모두 안전하게) */
function accOf(bot) {
  let a = bot.acc;
  if (!a || typeof a !== "object" || Array.isArray(a)) a = bot.acc = emptyAcc();
  const row = (x, w) => { const r = []; for (let j = 0; j < w; j++) { const n = Number(x && x[j]); r.push(Number.isFinite(n) ? n : 0); } return r; };
  const mk = (v, len, w) => { const out = []; for (let i = 0; i < len; i++) out.push(row(v && v[i], w)); return out; };
  a.reg = mk(a.reg, 3, 4); a.ses = mk(a.ses, 3, 2);
  if (!a.side || typeof a.side !== "object") a.side = { long: [0, 0, 0, 0, 0], short: [0, 0, 0, 0, 0] };
  a.side.long = row(a.side.long, 5);
  a.side.short = row(a.side.short, 5);
  if (!a.wk || typeof a.wk !== "object") a.wk = {};
  for (const k of Object.keys(a.wk)) a.wk[k] = row(a.wk[k], 5);
  for (const k of ["n", "w", "gp", "gl", "pnl", "cum", "peak", "mdd"]) a[k] = Number(a[k]) || 0;
  return a;
}
/** 거래를 배열에 넣고, 넘친 옛 거래를 누적 카운터로 옮긴다 */
function pushTrade(bot, tr) {
  /* 💤 v7.9 무거래 판정 기준 — 모든 청산이 이 곳을 지나므로 마지막 체결 시각을 여기서 기록한다 */
  bot.lastTradeTs = Math.max(Number(bot.lastTradeTs) || 0, Number(tr && tr.exitTs) || Date.now());
  bot.idleRelax = false; bot.idleRelaxAt = 0;     // 매매가 있었으므로 1단계 완화는 끝난 것으로 본다
  cxAdd(bot, tr);                                 // 💸 v8.3 — 비용 누적(거래를 배열에 넣기 전 상태로 보충 집계)
  bot.trades.push(tr);
  while (bot.trades.length > maxTradesOf(bot)) accFold(bot, bot.trades.shift());
}
/* ---------------- 💸 v8.3 비용 모델 집계 ----------------
 * 순기대값 화면이 쓰는 누적 카운터. 화면이 슬리피지·메이커/테이커 수수료를 바꿔 끼워 다시 계산할 수 있도록
 * 엔진 수수료를 뺀 '수수료 전' 손익과 진입 명목금액(증거금×레버리지)을 함께 남긴다.
 *   bot.cx = [청산 건수, 순손익 합(엔진 수수료 차감 후), 엔진 수수료 합, 진입 명목금액 합, 봇 탄생 시각]
 * · 탄생 시각(createdAt)이 다르면 같은 슬롯에 교체 투입된 새 봇 → 0부터 다시 센다(차분 저장이 옛 값을 지우지 못해도 안전)
 * · 업그레이드 직후에는 남아 있는 최근 거래로 한 번 보충 집계한다(수수료는 설정 요율로 추정)
 * · Firebase 읽기·쓰기 횟수는 늘지 않는다 — 거래가 끝날 때 이미 저장되는 봇 레코드·인덱스에 숫자 몇 개가 붙을 뿐 */
function cxStamp(tr, p) {
  tr.fee = (Number(p.entryFee) || 0) + (Number(p.exitFees) || 0);
  tr.ntl = (Number(p.initMargin) || 0) * (Number(p.lev) || 1);
  return tr;
}
/** 저장 형식에 수수료가 없는 옛 거래 1건의 수수료 추정 — 진입은 메이커 요율(있으면), 청산은 기본 요율 */
function cxFeeEst(cfg, t) {
  const c = cfg || {};
  const fIn = Number(c.makerFeePct) > 0 ? Number(c.makerFeePct) : (Number(c.feePct) || 0.05);
  const fOut = Number(c.feePct) || 0.05;
  const ntl = (Number(t.margin) || 0) * (Number(t.lev) || 1);
  const ex = t.exitReason === "LIQ" ? 0 : ntl * ((Number(t.exitPx) || 0) / (Number(t.entryPx) || 1));
  return (ntl * fIn + ex * fOut) / 100;
}
function cxRow(n, net, fee, ntl) {
  return [n, Math.round(net), Math.round(fee), Math.round(ntl)];
}
/** 지금 봇의 비용 카운터(없거나 다른 봇 것이면 최근 거래로 추정) — 원본은 건드리지 않는다 */
function cxView(bot) {
  const born = Number(bot.createdAt) || 0;
  const c = bot.cx;
  if (Array.isArray(c) && c.length >= 5 && Number(c[4]) === born) return cxRow(Number(c[0]) || 0, Number(c[1]) || 0, Number(c[2]) || 0, Number(c[3]) || 0);
  let n = 0, net = 0, fee = 0, ntl = 0;
  for (const t of bot.trades || []) {
    if (!t || !(Number(t.margin) > 0)) continue;
    n += 1; net += Number(t.pnl) || 0;
    fee += t.fee != null ? Number(t.fee) || 0 : cxFeeEst(bot.cfg, t);
    ntl += t.ntl != null ? Number(t.ntl) || 0 : (Number(t.margin) || 0) * (Number(t.lev) || 1);
  }
  return cxRow(n, net, fee, ntl);
}
/** 거래 1건을 비용 카운터에 더한다(pushTrade 안에서만 호출) */
function cxAdd(bot, tr) {
  const base = cxView(bot);
  const fee = tr.fee != null ? Number(tr.fee) || 0 : cxFeeEst(bot.cfg, tr);
  const ntl = tr.ntl != null ? Number(tr.ntl) || 0 : (Number(tr.margin) || 0) * (Number(tr.lev) || 1);
  const r = cxRow(base[0] + 1, base[1] + (Number(tr.pnl) || 0), base[2] + fee, base[3] + ntl);
  r.push(Number(bot.createdAt) || 0);
  bot.cx = r;
}
/** 초기화(시드 리셋·계좌 재출발) — 차분 저장은 키 삭제를 보내지 않으므로 0으로 덮어쓴다 */
function cxReset(bot) { bot.cx = [0, 0, 0, 0, Number(bot.createdAt) || 0]; }
/** v7.6 — 고배 봇은 상세 거래를 6건만 보관(1분 실행으로 거래가 빨라져 샤드가 커지는 것을 막는다). 누적 통계는 acc로 100% 승계 */
function maxTradesOf(bot) { return bot && bot.highlev ? HL_MAX_TRADES : MAX_TRADES; }
function maxLogsOf(bot) { return bot && bot.highlev ? HL_MAX_LOGS : MAX_LOGS; }
/** 누적 카운터 + 최근 거래 → 전체 이력 통계 (MDD·누적곡선까지 acc에서 이어 계산) */
function statsAcc(a, trades, seedBase) {
  let n = a.n, wins = a.w, gp = a.gp, gl = a.gl, cum = a.cum, peak = a.peak, mdd = a.mdd;
  const sorted = trades.slice().sort((x, y) => x.exitTs - y.exitTs);
  for (const t of sorted) {
    if (t.pnl > 0) { wins += 1; gp += t.pnl; } else gl += Math.abs(t.pnl);
    cum += t.pnl;
    if (cum > peak) peak = cum;
    if (peak - cum > mdd) mdd = peak - cum;
  }
  n += sorted.length;
  const base = seedBase || (sorted.length ? Math.max(1000, sorted[0].margin * 10) : 1);
  return {
    trades: n, wins, losses: n - wins,
    winRate: n ? Math.round((wins / n) * 1000) / 10 : 0,
    pnl: Math.round(cum),
    pf: gl > 0 ? Math.round((gp / gl) * 100) / 100 : (gp > 0 ? 99 : 0),
    mdd: Math.round(mdd),
    mddPct: Math.round((mdd / base) * 10000) / 100,
    avgWin: wins ? Math.round(gp / wins) : 0,
    avgLoss: (n - wins) ? Math.round(gl / (n - wins)) : 0,
  };
}
/** 봇 전체 이력 통계 — 누적 카운터가 없으면 기존과 완전히 동일 */
function statsAll(bot) {
  if (!bot.acc) return statsOf(bot.trades, bot.seed);
  return statsAcc(accOf(bot), bot.trades, bot.seed);
}
/** 장세·세션 누적 → 인덱스 요약과 같은 축약 배열 */
function accTag(bot) {
  if (!bot.acc) return tagStats(bot.trades);
  const a = accOf(bot);
  const reg = a.reg.map((r) => [r[0], r[1], r[2], r[3]]);
  const ses = a.ses.map((s) => [s[0], s[1]]);
  for (const t of bot.trades) {
    const ri = REG_KEYS.indexOf(t.mktRegime);
    if (ri >= 0) { reg[ri][0] += 1; if (t.pnl > 0) { reg[ri][1] += 1; reg[ri][3] += t.pnl; } reg[ri][2] += t.pnl; }
    const si = SES_KEYS.indexOf(t.session);
    if (si >= 0) { ses[si][0] += 1; if (t.pnl > 0) ses[si][1] += 1; }
  }
  return { reg: reg.map((r) => [r[0], r[1], Math.round(r[2]), Math.round(r[3])]), ses };
}
/** v7.2 롱·숏 누적 → 인덱스 축약 배열 [[거래,승],[거래,승]] (long, short) */
function sideTag(bot) {
  const out = [[0, 0], [0, 0]];
  if (bot.acc) {
    const a = accOf(bot);
    for (const [i, k] of [[0, "long"], [1, "short"]]) { out[i][0] += a.side[k][0] || 0; out[i][1] += a.side[k][1] || 0; }
  }
  for (const t of bot.trades || []) { const i = t.side === "short" ? 1 : 0; out[i][0] += 1; if (t.pnl > 0) out[i][1] += 1; }
  return out;
}
/** 그룹(장세·세션·롱숏·주차) 통계 — 누적 카운터 {n,w,gp,gl,pnl} + 해당 최근 거래 */
function statsGroup(acc, trades, seedBase) {
  if (!acc) return statsOf(trades, seedBase);
  const pnl = acc.pnl || 0;
  return statsAcc({ n: acc.n || 0, w: acc.w || 0, gp: acc.gp || 0, gl: acc.gl || 0, pnl, cum: pnl, peak: 0, mdd: 0 }, trades, seedBase);
}
/** 축약 배열 [n,승,손익,총이익] → 카운터 (장세) */
const regAcc = (a) => (a ? { n: a[0], w: a[1], pnl: a[2], gp: a[3], gl: Math.max(0, (a[3] || 0) - (a[2] || 0)) } : null);
/** 축약 배열 [n,승] → 카운터 (세션) */
const sesAcc = (a) => (a ? { n: a[0], w: a[1], pnl: 0, gp: 0, gl: 0 } : null);
/** 축약 배열 [n,승,손익,총이익,총손실] → 카운터 (롱숏·주차) */
const sumAcc = (a) => (a ? { n: a[0], w: a[1], pnl: a[2], gp: a[3], gl: a[4] } : null);
/** 주차 통계 — 누적 주차 카운터 + 남아 있는 그 주차 거래 */
function weekStatsAll(bot, wi) {
  const live = bot.trades.filter((t) => t.weekIndex === wi);
  const a = bot.acc ? accOf(bot).wk[String(wi)] : null;
  if (!a) return statsOf(live, bot.seed);
  return statsGroup(sumAcc(a), live, bot.seed);
}

/* ---------------- v6 장세·세션 초경량 통계 ---------------- */
/** 거래 기록 → 장세별 [거래, 승, 누적손익, 총이익] · 세션별 [거래, 승] 배열 (인덱스 축약 저장용) */
function tagStats(trades) {
  const reg = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
  const ses = [[0, 0], [0, 0], [0, 0]];
  for (const t of trades || []) {
    const ri = REG_KEYS.indexOf(t.mktRegime);
    if (ri >= 0) {
      reg[ri][0] += 1;
      if (t.pnl > 0) { reg[ri][1] += 1; reg[ri][3] += t.pnl; }
      reg[ri][2] += t.pnl;
    }
    const si = SES_KEYS.indexOf(t.session);
    if (si >= 0) { ses[si][0] += 1; if (t.pnl > 0) ses[si][1] += 1; }
  }
  return {
    reg: reg.map((r) => [r[0], r[1], Math.round(r[2]), Math.round(r[3])]),
    ses,
  };
}
/** 장세 축약 배열 1칸 → 승률·PF 오브젝트 */
function regStatOf(a) {
  const tr = (a && Number(a[0])) || 0, wins = (a && Number(a[1])) || 0;
  const pnl = (a && Number(a[2])) || 0, gp = (a && Number(a[3])) || 0;
  const gl = gp - pnl;
  return {
    trades: tr, wins,
    winRate: tr ? Math.round((wins / tr) * 1000) / 10 : 0,
    pnl: Math.round(pnl),
    pf: gl > 0 ? Math.min(99, Math.round((gp / gl) * 100) / 100) : (gp > 0 ? 99 : 0),
  };
}
/** 세션 축약 배열 1칸 → 승률 오브젝트 */
function sesStatOf(a) {
  const tr = (a && Number(a[0])) || 0, wins = (a && Number(a[1])) || 0;
  return { trades: tr, wins, winRate: tr ? Math.round((wins / tr) * 1000) / 10 : 0 };
}
/** 🏅 우수 봇 · 실전 투입 합격증 판정 */
function gradeOf(bot, st, now) {
  const t = Number(now || Date.now());
  const aliveDays = Math.max(0, Math.floor((t - (Number(bot.createdAt) || t)) / 86400000));
  const elite = st.trades >= ELITE_MIN_TRADES && st.winRate >= ELITE_WIN && st.pf >= ELITE_PF && st.pnl > 0;
  const graduated = aliveDays >= GRAD_DAYS && !bot.bankrupt && st.trades >= GRAD_TRADES && st.pf >= GRAD_PF && st.mddPct <= GRAD_MDD;
  return { aliveDays, elite, graduated };
}

/* ---------------- 🧾 탈락 원인(오답 노트) ---------------- */
const DEATH_LABEL = { highLevLoss: "고배 손실", counterTrend: "1h 역행", lowVolChop: "저거래량 횡보", noSpikeGuard: "급변 미대응" };
const DEATH_KEYS = ["highLevLoss", "counterTrend", "lowVolChop", "noSpikeGuard"];
function emptyDeathNotes() {
  return {
    counts: { highLevLoss: 0, counterTrend: 0, lowVolChop: 0, noSpikeGuard: 0 },
    hour: { trades: [0, 0, 0, 0], wins: [0, 0, 0, 0] },
    rsi: { trades: [0, 0, 0, 0, 0, 0, 0], wins: [0, 0, 0, 0, 0, 0, 0] },
    bots: 0, trades: 0, at: 0, last: null,
  };
}
/** 탈락 봇 1개의 실패 원인 추출 (파산·세대 교체 공통) */
function classifyDeath(bot, kind) {
  const cfg = bot.cfg || {};
  const trades = bot.trades || [];
  const st = statsAll(bot);              // v6.4 — 누적 카운터 포함(오답 노트 집계 손상 없음)
  const losses = trades.filter((t) => t.pnl <= 0);
  const reasons = [];
  const losingDominant = st.trades < 5 ? st.pnl < 0 : st.winRate < 45 || st.pnl < 0;
  if ((Number(cfg.lev) >= 15 || Number(cfg.marginPct) >= 20) && (kind === "bankrupt" || st.pnl < 0 || losingDominant)) reasons.push("highLevLoss");
  if (!cfg.htfFilter && losingDominant && trades.length) reasons.push("counterTrend");
  if (Number(cfg.volMin) < 1.3 && trades.some((t) => (t.volRatio == null ? 1 : t.volRatio) < 1.3) && losingDominant) reasons.push("lowVolChop");
  if (!cfg.spikeGuard && losingDominant && trades.length) reasons.push("noSpikeGuard");
  const hour = { trades: [0, 0, 0, 0], wins: [0, 0, 0, 0] };
  const rsi = { trades: [0, 0, 0, 0, 0, 0, 0], wins: [0, 0, 0, 0, 0, 0, 0] };
  for (const t of trades) {
    const hb = hourBucket(t.entryTs), rb = rsiBucket(t.rsiAtEntry);
    if (hour.trades[hb] != null) { hour.trades[hb]++; if (t.pnl > 0) hour.wins[hb]++; }
    if (rsi.trades[rb] != null) { rsi.trades[rb]++; if (t.pnl > 0) rsi.wins[rb]++; }
  }
  return { id: bot.id, n: bot.name, kind, gen: bot.gen || 1, lev: Number(cfg.lev) || 0, reasons, hour, rsi, trades: st.trades, winRate: st.winRate, pnl: st.pnl, at: Date.now() };
}
/** 오답 노트 누적 */
function mergeDeath(notes, d) {
  const n = notes || emptyDeathNotes();
  if (!n.counts) n.counts = { highLevLoss: 0, counterTrend: 0, lowVolChop: 0, noSpikeGuard: 0 };
  for (const k of d.reasons || []) if (n.counts[k] != null) n.counts[k] += 1;
  for (let i = 0; i < 4; i++) { if (!n.hour) n.hour = { trades: [0, 0, 0, 0], wins: [0, 0, 0, 0] }; n.hour.trades[i] += d.hour.trades[i] || 0; n.hour.wins[i] += d.hour.wins[i] || 0; }
  if (n.rsi) for (let i = 0; i < 7; i++) { n.rsi.trades[i] += d.rsi.trades[i] || 0; n.rsi.wins[i] += d.rsi.wins[i] || 0; }
  n.bots = (n.bots || 0) + 1;
  n.trades = (n.trades || 0) + (d.trades || 0);
  n.at = Date.now();
  n.last = { id: d.id, n: d.n, reasons: d.reasons, kind: d.kind, at: d.at };
  return n;
}
/** 여러 탈락 봇을 한 번에 누적 */
function mergeDeathNotes(notes, list) {
  let n = notes || emptyDeathNotes();
  for (const d of list || []) n = mergeDeath(n, d);
  return n;
}
/** 주요 탈락 원인 TOP N + 최악 시간대/RSI 구간 */
function deathTop(notes, n) {
  if (!notes || !notes.counts) return [];
  return DEATH_KEYS
    .map((k) => ({ key: k, label: DEATH_LABEL[k], count: notes.counts[k] || 0 }))
    .filter((x) => x.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, n || 2);
}
function deathWorst(notes, minSample) {
  if (!notes) return { hour: null, rsi: null };
  const pick = (arr, labels) => {
    let worst = null;
    (arr ? arr.trades : []).forEach((t, i) => {
      if (t < (minSample || 3)) return;
      const wr = (arr.wins[i] / t) * 100;
      if (!worst || wr < worst.winRate) worst = { i, label: labels[i], trades: t, winRate: Math.round(wr * 10) / 10 };
    });
    return worst;
  };
  return { hour: pick(notes.hour, HOUR_LABELS), rsi: pick(notes.rsi, RSI_LABELS) };
}
/** 자동 보완 발동 조건 — v6.3: 누적 거래 15건 이상 + 탈락봇 3개 이상 (매일 진화에 맞춰 민감하게) */
function remediesReady(notes) {
  const trades = (notes && notes.trades) || 0;
  const bots = (notes && notes.bots) || 0;
  return { ready: trades >= DEATH_MIN_TRADES && bots >= DEATH_MIN_BOTS, trades, bots, needTrades: DEATH_MIN_TRADES, needBots: DEATH_MIN_BOTS };
}
/** 누적 오답 노트 → G+1 신인 설정 보완 — v6.3 고정 사다리: G2 1h역행 → G3 ADX → G4 급변컷 → G5 거래량 1.5x → G6 레버·비중 축소 → G7 시간대/RSI 차단 */
const REMEDY_STEPS = [
  { key: "counterTrend", label: "1h 역행 필터 ON" },
  { key: "adx", label: "ADX≈22 추세 강도" },
  { key: "noSpikeGuard", label: "급변컷 ON" },
  { key: "lowVolChop", label: "거래량 1.5x" },
  { key: "highLevLoss", label: "레버 5x·비중 15% 상한" },
  { key: "guards", label: "취약 시간대/RSI 차단" },
];
const REMEDY_LADDER = REMEDY_STEPS.map((s) => s.key);
const REMEDY_STAGE_MAX = REMEDY_STEPS.length;
function applyRemedies(cfg, filters, notes, opt) {
  const gate = remediesReady(notes);
  const stage = opt && Number(opt.stage) > 0 ? Math.min(REMEDY_STAGE_MAX, Math.floor(Number(opt.stage))) : 0;   // 0 = 기존 TOP2 모드
  const rank = deathTop(notes, 4).slice().sort((a, b) => (Number(b.count) || 0) - (Number(a.count) || 0));
  const top = stage ? rank.slice(0, Math.min(stage, 4)) : deathTop(notes, 2);   // 표시용 탈락 원인
  const fixes = [];
  const f = filters ? JSON.parse(JSON.stringify(filters)) : DEF_FILTERS();
  if (!gate.ready) {
    return {
      cfg, filters: f, fixes, top, deferred: true, gate, stage,
      line: `오답 데이터 축적 중 (${gate.trades}/${DEATH_MIN_TRADES}건 · 표본 부족으로 보완 보류)`,
    };
  }
  /* v7 뺄셈 진화 — 세대가 올라가도 새 지표를 얹지 않는다(변주는 기존 설정값만 조정).
     오답 노트가 가리킨 지는 자리는 **차단(시간대·RSI)** 과 **상한(레버·비중·역행)** 으로 덜어낸다.
     고정 사다리 순서는 v6.3에서 사용자가 승인한 점진 조이기를 그대로 유지한다. */
  /* 단계가 있으면 고정 사다리 앞에서부터 stage개 적용, 0단계는 기존처럼 빈도 TOP2 */
  const steps = stage ? REMEDY_STEPS.slice(0, stage) : top.map((t) => ({ key: t.key, label: t.label }));
  for (const s of steps) {
    if (s.key === "highLevLoss") {
      if (Number(cfg.lev) > 5) { cfg.lev = 5; fixes.push(`레버리지 상한 5x`); }
      if (Number(cfg.marginPct) > 15) { cfg.marginPct = 15; fixes.push(`비중 15% 이하`); }
    } else if (s.key === "counterTrend") {
      if (!cfg.htfFilter) { cfg.htfFilter = true; fixes.push(`1h 역행 필터 ON`); }
    } else if (s.key === "adx") {
      if (!(Number(cfg.adxMin) > 0)) { cfg.adxMin = 22; fixes.push(`ADX≥22`); }
    } else if (s.key === "lowVolChop") {
      if (Number(cfg.volMin) < 1.5) { cfg.volMin = 1.5; fixes.push(`거래량 1.5x`); }
    } else if (s.key === "noSpikeGuard") {
      if (!cfg.spikeGuard) { cfg.spikeGuard = true; fixes.push(`급변컷 ON`); }
    } else if (s.key === "guards") {
      const worst = deathWorst(notes, DEATH_BUCKET_MIN);
      if (worst.hour && !f.hours[worst.hour.i]) { f.hours[worst.hour.i] = true; fixes.push(`시간대 ${worst.hour.label} 차단`); }
      if (worst.rsi && !f.rsi[worst.rsi.i]) { f.rsi[worst.rsi.i] = true; fixes.push(`RSI ${worst.rsi.label} 차단`); }
    }
  }
  /* 기존(0단계) 호출은 예전처럼 마지막에 취약 시간대/RSI 차단까지 적용 */
  if (!stage) {
    const worst = deathWorst(notes, DEATH_BUCKET_MIN);
    if (worst.hour && !f.hours[worst.hour.i]) { f.hours[worst.hour.i] = true; fixes.push(`시간대 ${worst.hour.label} 차단`); }
    if (worst.rsi && !f.rsi[worst.rsi.i]) { f.rsi[worst.rsi.i] = true; fixes.push(`RSI ${worst.rsi.label} 차단`); }
  }
  const topText = top.map((t) => `${t.label} ${t.count}`).join(" · ");
  return {
    cfg, filters: f, fixes, top, deferred: false, gate, stage,
    line: `주요 탈락 원인 ${topText || "-"} → G+1 자동 보완${stage ? ` (${stage}단계/${REMEDY_STAGE_MAX})` : ""}: ${fixes.join(" · ") || "없음"}`,
  };
}

/* ---------------- 주차 ---------------- */
const WEEK_MS = 24 * 3600 * 1000;                    // v6.3 — 7일 → 24시간(매일 세대 진화·주차 마감)

/** 주차 마감 자동 진화 — 직전 주차의 최악 패배 구간(시간대·RSI 각 1개)을 차단 필터에 추가 */
function evolveWeek(bot, weekTrades, now) {
  if (bot.cfg.autoEvolve === false) {
    log(bot, "week", "🧠 주차 자동 진화: OFF 상태라 건너뜀");
    return [];
  }
  if (weekTrades.length < 10) {
    log(bot, "week", `🧠 주차 자동 진화 대기 · 이번 주 거래 ${weekTrades.length}건 (10건 이상부터 학습)`);
    return [];
  }
  if (!bot.filters) bot.filters = DEF_FILTERS();
  const worstOf = (groups) => {
    let worst = null;
    groups.forEach((g, i) => {
      if (g.trades < 5) return;                       // 표본 5건 이상
      if (!(g.winRate < 35 && g.pf < 1)) return;      // 승률 35% 미만 & PF 1.0 미만
      if (!worst || g.winRate < worst.winRate || (g.winRate === worst.winRate && g.pnl < worst.pnl)) {
        worst = { i, label: g.label, trades: g.trades, winRate: g.winRate, pf: g.pf, pnl: g.pnl };
      }
    });
    return worst;
  };
  const applied = [];
  const wh = worstOf(groupStats(weekTrades, (t) => hourBucket(t.entryTs), HOUR_LABELS));
  if (wh && !bot.filters.hours[wh.i]) {
    bot.filters.hours[wh.i] = true;
    applied.push(`시간대 ${wh.label}`);
  }
  const wr = worstOf(groupStats(weekTrades, (t) => rsiBucket(t.rsiAtEntry), RSI_LABELS));
  if (wr && !bot.filters.rsi[wr.i]) {
    bot.filters.rsi[wr.i] = true;
    applied.push(`RSI ${wr.label}`);
  }
  if (applied.length) {
    log(bot, "week", `🧠 주차 자동 진화: ${applied.join(" · ")} 차단 적용`, { applied });
  } else {
    log(bot, "week", `🧠 주차 자동 진화: 차단할 패배 구간 없음 (${weekTrades.length}건 검사)`);
  }
  return applied;
}

/** 현재 주차를 마감하고 다음 주차를 연다 (자동 7일 경과·수동 /new-week 공통) */
function closeWeek(bot, now, reason) {
  const wi = bot.weekIndex;
  const cur = bot.weeks.find((w) => w.i === wi && !w.closed);
  const wSt = weekStatsAll(bot, wi);                  // v6.4 — 마감 시점 성적을 주차 행에 고정(거래가 밀려나도 유지)
  if (cur) { cur.endTs = now; cur.closed = true; cur.st = wSt; }
  if (bot.acc && bot.acc.wk && bot.acc.wk[String(wi)]) delete bot.acc.wk[String(wi)];
  const weekTrades = bot.trades.filter((t) => t.weekIndex === wi);
  let applied = [];
  try { applied = evolveWeek(bot, weekTrades, now); } catch (_) {}
  bot.weekIndex = wi + 1;
  bot.weekStartTs = now;
  bot.weeks.push({ i: bot.weekIndex, startTs: now, endTs: null, closed: false });
  return { closedWeek: wi, applied, reviewed: weekTrades.length };
}
function rollWeeks(bot, now) {
  let guard = 0;
  while (now - bot.weekStartTs >= WEEK_MS && guard++ < 10) {
    const r = closeWeek(bot, now);
    log(bot, "week", `24시간 주기 자동 마감 → W${bot.weekIndex} 시작`);
    if (r.applied.length) log(bot, "week", `W${r.closedWeek} 진화 필터 유지 중 · 상단 조건별 승률표에서 해제할 수 있습니다`);
  }
  if (bot.weeks.length > 60) bot.weeks = bot.weeks.slice(-60);
}

/* ---------------- 💤 v7.9 무거래 판정 ---------------- */
/** 배포·초기화 유예 기준 시각 — 크론이 server.idleBaseAt 으로 맞춘다(모듈 전역, isolate 수명 동안 유지) */
let IDLE_BASE_TS = 0;
function setIdleBase(ts) { IDLE_BASE_TS = Number(ts) || 0; }
/**
 * 마지막 매매 시각 — ① 저장 필드(lastTradeTs) ② 최근 거래의 마지막 체결 시각 ③ 마지막 청산 시각
 * ④ 봇 탄생(createdAt) ⑤ 배포·초기화 유예 시각 중 가장 최근.
 * ⑤가 있어서 배포 직후에 "이미 8시간 넘었다"고 기존 봇이 한꺼번에 교체되지 않는다.
 */
function lastActTsOf(bot, base) {
  if (!bot) return 0;
  let t = Math.max(
    Number(bot.lastTradeTs) || 0,
    Number(bot.lastExit && bot.lastExit.long) || 0,
    Number(bot.lastExit && bot.lastExit.short) || 0,
    Number(bot.createdAt) || 0,
  );
  const trs = Array.isArray(bot.trades) ? bot.trades : [];
  for (let i = trs.length - 1; i >= 0 && i >= trs.length - 6; i--) {   // 최근 6건만(보관 한도 안의 마지막 체결)
    const tr = trs[i] || {};
    t = Math.max(t, Number(tr.exitTs) || 0, Number(tr.entryTs) || 0);
  }
  return Math.max(t, Number(base) || 0);
}
/** 무거래 분(minute) — opt.idleBase 를 주면 모듈 전역 대신 그 값을 유예 기준으로 쓴다(단위검증용) */
function idleBaseFor(o) { return o && o.idleBase != null ? (Number(o.idleBase) || 0) : (Number(IDLE_BASE_TS) || 0); }
function idleMinOf(bot, now, base) { return Math.max(0, Math.floor((now - lastActTsOf(bot, base)) / 60000)); }
/** 사용자가 직접 만든 봇(리그·고배가 아닌) — 무거래 시스템에서 제외 */
function isUserBot(x) { return !!x && !isHighLev(x) && x.tag !== "league"; }
/** 제외·보호 사유(없으면 null) — 파산·OFF·포지션 보유·사용자 봇·수익권 에이스
 *  v7.12 — 1단계 완화는 오답테스트 10명에게도 적용되어야 하므로 이 함수에서는 뺐다(퇴출 보호는 idleSkipReason). */
function idleRelaxSkipReason(bot, now, price, base) {
  if (!bot) return "none";
  if (bot.bankrupt) return "bankrupt";
  if (bot.enabled === false) return "off";
  if (bot.pos) return "pos";
  if (isUserBot(bot)) return "user";
  if (isSq(bot)) return "sq";
  if (isBeast(bot)) return "beast";   // 🦁 v8.0 — 야수는 무거래 완화·8시간 교체 대상이 아니다                         // v7.13 — S조는 쉬는 것도 전략(무거래 완화·교체 제외)
  if (Number(price) > 0 && equityOf(bot, price) >= IDLE_ACE_EQ) return "ace";
  return null;
}
/** 8시간 자동 교체 제외·보호 사유 — 오답테스트 10명도 여기서는 교체하지 않는다 */
function idleSkipReason(bot, now, price, base) {
  const r = idleRelaxSkipReason(bot, now, price, base);
  if (r) return r;
  if (isWrongTest(bot)) return "wrongtest";
  return null;
}
/** 1단계 완화 기준 분 — v7.12부터 오답테스트 10명은 2시간(120분), 나머지는 4시간(240분) */
function idleRelaxMinOf(bot) { return isWrongTest(bot) ? IDLE_RELAX_WT_MIN : IDLE_RELAX_MIN; }
/** 1단계 완화값 — 저장 cfg 는 건드리지 않고 진입 판단에만 쓸 임시 조건을 만든다(절대 더 조이지 않는다) */
function idleRelaxCfg(cfg) {
  const c = cfg || {};
  const num = (v, d) => (isFinite(Number(v)) ? Number(v) : d);
  const clamp = (v) => Math.max(0, Math.min(100, v));
  const vm = num(c.volMin, 0);
  return {
    volMin: vm <= 0 ? 0 : Math.min(vm, Math.max(IDLE_VOL_FLOOR, Math.round(vm * 50) / 100)),   // 0(무제한)은 그대로, 절반이 더 낮을 때만 낮춘다
    rsiLongMin: clamp(num(c.rsiLongMin, 35) - IDLE_RSI_PAD),
    rsiLongMax: clamp(num(c.rsiLongMax, 48) + IDLE_RSI_PAD),
    rsiShortMin: clamp(num(c.rsiShortMin, 52) - IDLE_RSI_PAD),
    rsiShortMax: clamp(num(c.rsiShortMax, 65) + IDLE_RSI_PAD),
    rangeRsiLo: clamp(num(c.rangeRsiLo == null ? 35 : c.rangeRsiLo, 35) + IDLE_RSI_PAD),
    rangeRsiHi: clamp(num(c.rangeRsiHi == null ? 65 : c.rangeRsiHi, 65) - IDLE_RSI_PAD),
    adxMin: Math.max(0, num(c.adxMin, 0) - IDLE_ADX_DROP),
  };
}

/* ---------------- 슬롯 1개 사이클 ---------------- */
function runBot(bot, now, ind, opt, evs) {
  const o = opt || {};
  const price = ind.price;
  const cfg = bot.cfg;
  const closes = ind.closes || [];
  const ev = evs || [];
  let ef = ind.ema20, es = ind.ema60;
  if (cfg.emaFast !== 20 || cfg.emaSlow !== 60) {
    ef = closes.length >= cfg.emaSlow ? ema(closes, cfg.emaFast) : null;
    es = closes.length >= cfg.emaSlow ? ema(closes, cfg.emaSlow) : null;
  }
  const trend = ef == null || es == null ? "flat" : ef > es ? "up" : ef < es ? "down" : "flat";

  const dk = kstDayKey(now);
  if (bot.dayKey !== dk) {
    bot.dayKey = dk; bot.dayPnl = 0; bot.dayStop = false;
    bot.dayStartEquity = equityOf(bot, price);
  }
  rollWeeks(bot, now);

  /* ⑤ 💀 퇴출 판정 — v7.3: 총 자산이 1,500만 원(시드 1억의 15%) 이하로 내려가면 보유 포지션 청산 후 즉시 퇴출·신인 교체
     v7.5 고배 75 한정 고속 퇴출: ① 총자산 3,000만 원 이하 ② 15전 이상 · 승률 45% 미만 · 적자 → 즉시 퇴출 */
  if (!bot.bankrupt && isHighLev(bot) && !isBeast(bot)) {
    const eqHl = equityOf(bot, price);
    const stHl = statsAll(bot);
    const nHl = (Number(stHl.wins) || 0) + (Number(stHl.losses) || 0);
    const hlReason = eqHl <= HL_EVICT_EQ ? "hl_30m"
      : (nHl >= HL_EVICT_TRADES && (Number(stHl.winRate) || 0) < HL_EVICT_WIN && eqHl < bot.seed) ? "hl_low_wr" : null;
    if (hlReason) {
      if (bot.pos) finishTrade(bot, now, price, "BANKRUPT", ev);
      bot.bankrupt = true; bot.bankruptAt = now; bot.enabled = false; bot.evictReason = hlReason;
      const eqEnd = equityOf(bot, price);
      bot.lastEquity = eqEnd;
      const why = hlReason === "hl_30m"
        ? `총 자산 ${fmt(eqEnd)}원 ≤ 3,000만 원`
        : `${nHl}전 승률 ${(Number(stHl.winRate) || 0).toFixed(1)}% < ${HL_EVICT_WIN}% · 적자 ${fmt(stHl.pnl)}원`;
      log(bot, "risk", `💀 고배 고속 퇴출(${hlReason}) · ${why} · 새 1억 원 고배 신인을 같은 슬롯에 즉시 투입`, { bankrupt: true, reason: hlReason });
      bot.death = classifyDeath(bot, "bankrupt");
      bot.death.primary = hlReason;
      bot.deathLogged = false;
      ev.push({ ts: now, id: bot.id, n: bot.name, type: "bankrupt", reason: hlReason, px: Math.round(price * 100) / 100, eq: Math.round(eqEnd), ret: Math.round(((eqEnd - bot.seed) / bot.seed) * 10000) / 100, msg: `고배 고속 퇴출(${hlReason}) · ${why}` });
      bot.lastRunTs = now; bot.equity = eqEnd;
      return { decision: `고배 고속 퇴출(${hlReason})`, posOnly: !!o.posOnly };
    }
  }
  if (!bot.bankrupt && isBeast(bot)) {
    /* 🦁 v8.0 — 야수는 승률로 자르지 않는다. 총자산 1,000만 원 이하(또는 청산)일 때만 퇴출 */
    const eqB = equityOf(bot, price);
    if (eqB <= BEAST_EVICT_EQ) {
      if (bot.pos) finishTrade(bot, now, price, "BANKRUPT", ev);
      bot.bankrupt = true;
      bot.bankruptAt = now;
      bot.enabled = false;
      bot.evictReason = "beast_1e7";
      const eqB2 = equityOf(bot, price);
      bot.lastEquity = eqB2;
      bot.death = null;
      bot.deathLogged = true;
      log(bot, "risk", `🦁 야수 퇴출 · 총자산 ${fmt(eqB2)}원 ≤ 1,000만 원 · 수익률·PF 상위 봇을 부모로 새 야수 후계자 투입`, { bankrupt: true, reason: "beast_1e7" });
      ev.push({ ts: now, id: bot.id, n: bot.name, type: "bankrupt", reason: "beast_1e7", px: Math.round(price * 100) / 100, eq: Math.round(eqB2), ret: Math.round(((eqB2 - bot.seed) / bot.seed) * 1e4) / 100, msg: `야수 퇴출 · ${fmt(eqB2)}원` });
      bot.lastRunTs = now;
      bot.equity = eqB2;
      return { decision: "야수 1,000만 원 미만 퇴출", posOnly: !!o.posOnly };
    }
  }
  if (!bot.bankrupt && bot.seed === DEF_SEED && !isBeast(bot)) {
    const eqNow = equityOf(bot, price);
    if (eqNow <= BANKRUPT_EQ) {
      if (bot.pos) finishTrade(bot, now, price, "BANKRUPT", ev);
      bot.bankrupt = true; bot.bankruptAt = now; bot.enabled = false;
      const eqEnd = equityOf(bot, price);
      log(bot, "risk", `💀 퇴출 · 총 자산 ${fmt(eqEnd)}원 ≤ 1,500만 원 · 상위권 변주 신인을 같은 슬롯에 즉시 투입`, { bankrupt: true });
      bot.death = classifyDeath(bot, "bankrupt");
      bot.deathLogged = false;
      ev.push({ ts: now, id: bot.id, n: bot.name, type: "bankrupt", px: Math.round(price * 100) / 100, eq: Math.round(eqEnd), ret: Math.round(((eqEnd - bot.seed) / bot.seed) * 10000) / 100, msg: `1,500만 원 미만 퇴출 · ${fmt(eqEnd)}원` });
      bot.lastRunTs = now; bot.equity = eqEnd;
      return { decision: "1,500만 원 미만 퇴출", posOnly: !!o.posOnly };
    }
  }

  /* 💤 v7.9 ② 8시간 무거래 → 식물 봇 퇴출(idle_8h). 1단계 완화(4시간)에도 진입이 없었던 봇만 해당.
     같은 슬롯은 다음 판정에서 refillSlot 이 현재 장세에 맞는 상위 생존 봇 변주 신인으로 교체한다. */
  if (!bot.bankrupt && !o.posOnly && Number(price) > 0) {
    const idleBase = idleBaseFor(o);
    if (!idleSkipReason(bot, now, price, idleBase)) {
      const im = idleMinOf(bot, now, idleBase);
      bot.idleMin = im;
      if (im >= IDLE_EVICT_MIN) {
        const eqIdle = equityOf(bot, price);
        const hh = Math.floor(im / 60), mm = im % 60;
        bot.bankrupt = true; bot.bankruptAt = now; bot.enabled = false;
        bot.evictReason = "idle_8h"; bot.idleRelax = false; bot.idleMin = im;
        bot.lastEquity = eqIdle; bot.death = null; bot.deathLogged = true;   // 전략 실패가 아니므로 오답 노트에는 넣지 않는다
        log(bot, "risk", `💤 8시간 무거래 퇴출(idle_8h) · ${hh}시간 ${mm}분째 매매 없음 · 총자산 ${fmt(eqIdle)}원 · 같은 슬롯에 장세 맞는 신인 자동 교체`, { bankrupt: true, reason: "idle_8h" });
        ev.push({ ts: now, id: bot.id, n: bot.name, type: "bankrupt", reason: "idle_8h", px: Math.round(price * 100) / 100, eq: Math.round(eqIdle), ret: Math.round(((eqIdle - bot.seed) / bot.seed) * 10000) / 100, msg: `8시간 무거래(idle_8h) · ${hh}시간 ${mm}분 · ${fmt(eqIdle)}원` });
        bot.lastRunTs = now; bot.equity = eqIdle;
        return { decision: "8시간 무거래 퇴출", posOnly: !!o.posOnly, idleEvicted: true };
      }
    }
  }

  /* 보유 포지션 청산 점검 (매 1분) — 분할 추가진입 → TP1 → TP2 → 트레일링 → SL */
  if (bot.pos && (isBeast(bot) || bot.pos.beast)) {
    beastManage(bot, now, ind, ev);   // 🦁 야수 전용: 불타기 → SL 우선 → 트레일 (TP 없음)
  } else if (bot.pos) {
    const p = bot.pos;
    let movePct = ((price - p.entryPx) / p.entryPx) * 100 * dirOf(p.side);
    if (!isFinite(Number(p.peakPct))) p.peakPct = 0;
    p.peakPct = Math.max(Number(p.peakPct) || 0, movePct);

    /* ---------------- v7.3 시드 98% 풀 활용 — 남은 계단 추가 진입 ----------------
       물타기: 평단 대비 -0.6% / -1.2% 눌릴 때 30%씩 | 불타기: +0.8% / +1.6% 추세 맞을 때
       2분할: 진입 5~15분 뒤 수익 중이거나 추세 유지 시 | 원샷: 계단 없음 */
    if (Array.isArray(p.legPlan) && p.legPlan.length && !o.posOnly) {
      const am = p.allocMode && ALLOC[p.allocMode] ? p.allocMode : null;
      const kind = am ? ALLOC[am].kind : "one";
      const step = Number(p.legs) || 1;                       // 다음 계단 번호(2, 3)
      let hit = false, why = "";
      if (kind === "avg") {
        hit = movePct <= -LEG_AVG_STEP * step + 1e-6;          // 계단 정확도(부동소수) 보정
        why = `평단 대비 ${movePct.toFixed(2)}% (기준 -${(LEG_AVG_STEP * step).toFixed(2)}%)`;
      } else if (kind === "pyr") {
        const base = Number(p.firstPx) || p.entryPx;                 // 불타기는 1차 진입가 대비 수익률
        const run = ((price - base) / base) * 100 * dirOf(p.side);
        hit = run >= LEG_PYR_STEP * step;
        why = `1차가 대비 수익 ${run.toFixed(2)}% (기준 +${(LEG_PYR_STEP * step).toFixed(2)}%)`;
      } else if (kind === "confirm") {
        const wait = Number(p.legWaitMin) || LEG_CONFIRM_MIN;
        const held = (now - p.openedTs) / 60000;
        const trendKeep = trend !== "flat" && trend === (p.emaTrend || trend);
        hit = held >= wait && (movePct > 0 || trendKeep);
        why = `${Math.round(held)}분 경과 · 수익 ${movePct.toFixed(2)}%${trendKeep ? " · 추세 유지" : ""}`;
      }
      if (hit) {
        const amt = p.legPlan.shift();
        const added = addLeg(bot, price, amt, now, ev);
        if (added > 0) {
          movePct = ((price - p.entryPx) / p.entryPx) * 100 * dirOf(p.side);
          p.peakPct = Math.max(Number(p.peakPct) || 0, movePct);
          if (ev) ev.push({ ts: now, id: bot.id, n: bot.name, type: "entry", side: p.side, px: Math.round(price * 100) / 100, lev: p.lev, leg: p.legs, msg: `${ALLOC[am] ? ALLOC[am].label : "분할"} ${p.legs}차 · ${why}` });
        } else p.legPlan.unshift(amt);                          // 현금 부족 — 다음 점검에 다시
      }
    }

    const t1 = p.t1 != null ? p.t1 : cfg.tp1;
    const t2 = p.t2 != null ? p.t2 : cfg.tp2;
    if (!p.tp1Done && movePct >= t1) {
      /* v7.6 — tp1Frac 1 = TP1 도달 시 100% 전량 익절(고배 75). 0<f<1은 기존 부분익절·본절 이동(정예·사용자 봇) */
      const t1f = (() => { const f = Number(p.tp1Frac); return isFinite(f) && f > 0 ? Math.min(1, f) : 0.5; })();
      if (t1f >= 1) {
        const trFull = finishTrade(bot, now, price, "TP1", ev);
        if (trFull) log(bot, "exit", `TP1 +${t1}% 도달 · 100% 전량 익절 @ ${fmt(price)} · ${trFull.pnl >= 0 ? "+" : ""}${fmt(trFull.pnl)}원`, { reason: "TP1" });
        ev.push({ ts: now, id: bot.id, n: bot.name, type: "tp1", side: p.side, px: Math.round(price * 100) / 100, ret: Math.round(((price - p.entryPx) / p.entryPx) * 100 * dirOf(p.side) * cfg.lev * 100) / 100 });
      } else {
        closePortion(bot, price, t1f);
        p.tp1Done = true;
        /* v7.13 — beBuf(%)가 있으면 본절+수수료로: 본절 청산이 패배로 집계되지 않게 */
        p.slPx = p.entryPx * (1 + (dirOf(p.side) * (Number(p.beBuf) || 0)) / 100);
        log(bot, "exit", `TP1 +${t1}% 도달 · ${Math.round(t1f * 100)}% 부분익절 @ ${fmt(price)} · 남은 ${Math.round((1 - t1f) * 100)}% SL을 본절로 이동`, { reason: "TP1" });
        ev.push({ ts: now, id: bot.id, n: bot.name, type: "tp1", side: p.side, px: Math.round(price * 100) / 100, ret: Math.round(((price - p.entryPx) / p.entryPx) * 100 * dirOf(p.side) * cfg.lev * 100) / 100 });
      }
    }
    /* ③ 트레일링 스탑: min(1.0%, TP1) 도달 후 peak 대비 trailPct 되돌림 → 추적 익절 */
    const trailPct = Number(p.trailPct) || Number(cfg.trailPct) || 0;   // v7.13 — 포지션별(ATR) 트레일 우선
    const trailAct = Math.min(1.0, t1);
    const trailHit = trailPct > 0 && p.peakPct >= trailAct && p.peakPct - movePct >= trailPct;
    if (bot.pos && movePct >= t2) finishTrade(bot, now, price, "TP2", ev);
    else if (bot.pos && trailHit) {
      const tr = finishTrade(bot, now, price, "TRAIL", ev);
      if (tr) log(bot, "risk", `🎯 트레일링 스탑 발동 · 최고 +${p.peakPct.toFixed(2)}% → +${movePct.toFixed(2)}% 되돌림 ${(p.peakPct - movePct).toFixed(2)}% (기준 ${trailPct}%)`, { reason: "TRAIL" });
    }
    else if (bot.pos) {
      /* 🔥 20배 이상 강제청산 — 갭으로 증거금을 넘겨도 -100%에서 멈춘다 */
      const lqPx = liqPriceOf(p);
      const lqHit = lqPx && (dirOf(p.side) > 0 ? price <= lqPx : price >= lqPx);
      if (lqHit) liquidatePosition(bot, now, lqPx, ev);
      else {
        const slHit = dirOf(p.side) > 0 ? price <= p.slPx : price >= p.slPx;
        /* 🐞 v8.5 — 손절은 실제 스탑 주문처럼 **slPx에 체결**한다(현재가 체결이면 SL 2%인데 -2.371%로 밀렸다).
           v8.4 슬리피지 0.02%는 finishTrade가 그대로 적용한다. */
        if (slHit) finishTrade(bot, now, p.slPx, p.tp1Done ? "BE" : "SL", ev);
      }
    }
  }

  /* 신규 진입 평가 — v6.2: 5분봉 마감을 기다리지 않고 매 점검(1분 크론)마다 최신 실시간 가격·지표로 평가.
     posOnly(보유 포지션 점검 전용 호출)에서는 건너뛰고, 이미 포지션이 있으면 !bot.pos 로 1포지션을 유지한다.
     미충족 안내 로그는 5분봉이 바뀔 때(candleTs 변경)만 남겨 매분 스팸을 막고, 진입·차단 이벤트는 즉시 남긴다. */
  const newCandle = !o.posOnly && bot.lastCandleTs !== ind.candleTs;
  if (newCandle) bot.lastCandleTs = ind.candleTs;
  const evalEntry = !o.posOnly;
  let decision = null;

  if (evalEntry && !bot.pos && !bot.bankrupt) {
    const hb = hourBucket(now), rb = rsiBucket(ind.rsi);
    const mode = pickMode(cfg, ind);
    /* 💤 v7.9 ① 4시간 무거래 → 진입 필터 1단계 완화. 저장 cfg 는 그대로 두고 이번 판정에만 임시 조건을 쓴다.
       보호 대상(사용자 봇·수익권 에이스·포지션 보유)은 완화하지 않는다. */
    /* 💤 v7.12 ① — 오답테스트 10명은 2시간 무거래부터 바로 1단계 완화(실험 정지 방지). 퇴출(8시간)은 그대로 보호. */
    const idleBase = idleBaseFor(o);
    const idleMin = idleMinOf(bot, now, idleBase);
    bot.idleMin = idleMin;
    const relaxMin = idleRelaxMinOf(bot);
    const rlx = (!idleRelaxSkipReason(bot, now, price, idleBase) && idleMin >= relaxMin) ? idleRelaxCfg(cfg) : null;
    if (rlx && !bot.idleRelax) {
      bot.idleRelax = true; bot.idleRelaxAt = now;
      log(bot, "info", `💤 ${isWrongTest(bot) ? "2시간" : "4시간"} 무거래 → 진입 필터 1단계 완화 · ${Math.floor(idleMin / 60)}시간 ${idleMin % 60}분째 무거래 · volMin ${Number(cfg.volMin) || 0}→${rlx.volMin}x · RSI 롱 ${rlx.rsiLongMin}~${rlx.rsiLongMax} / 숏 ${rlx.rsiShortMin}~${rlx.rsiShortMax} · 1h역행 ${cfg.htfFilter ? "OFF" : "-"} · ADX ${Number(cfg.adxMin) || 0}→${rlx.adxMin} · 첫 체결 시 원래 조건으로 복귀`);
    } else if (!rlx && bot.idleRelax) {
      bot.idleRelax = false; bot.idleRelaxAt = 0;
      log(bot, "config", `♻️ 무거래 완화 해제 · 보호 대상 복귀(수익권·포지션·수동 변경) → 원래 진입 필터로 동작`);
    }
    const volMinUse = rlx ? rlx.volMin : cfg.volMin;
    const volNeed = mode === "range" ? Math.min(volMinUse, 0.8) : volMinUse;
    /* 🧪 v7.12 — 오답테스트 거래량 문턱: 최저선 0.5x와 자기 volMin(예: 4번 1.1x) 중 큰 값, 완화 중엔 그 절반 */
    const wtFloor = cfg.wtCut ? Math.max(WT_VOL_MIN, Number(cfg.volMin) || 0) : WT_VOL_MIN;
    const wtVolNeed = cfg.wtCut ? (rlx ? Math.min(wtFloor, rlx.volMin) : wtFloor) : WT_VOL_MIN;
    const eRsiLMin = rlx ? rlx.rsiLongMin : cfg.rsiLongMin;
    const eRsiLMax = rlx ? rlx.rsiLongMax : cfg.rsiLongMax;
    const eRsiSMin = rlx ? rlx.rsiShortMin : cfg.rsiShortMin;
    const eRsiSMax = rlx ? rlx.rsiShortMax : cfg.rsiShortMax;
    const eAdxMin = rlx ? rlx.adxMin : cfg.adxMin;
    const eHtf = rlx ? false : cfg.htfFilter;
    let want = null;
    let nrBreak = false;   // 🔓 순수돌파 안전 브레이크(RSI 극단)
    if (cfg.wtCut) {
      /* 🧪 v7.7 오답테스트 — 타점별 신호만 뽑고 공통 오답 컷은 아래 차단 단계에서 건다 */
      want = wtSignal(cfg, ind, trend, price, rlx);
    } else if (cfg.beastSetup) {
      want = beastSignal(cfg, ind, trend, price);
    } else if (cfg.sqSetup) {
      /* 🛡 v7.13 S조 — 타점 3종 */
      want = sqSignal(cfg, ind, trend, price);
    } else if (mode === "range") {
      // 횡보장: 박스권 역추세 (볼린저 밴드 이탈 후 되돌림) — v6 완화 임계값(cfg)
      const bl = ind.bbLower, bu = ind.bbUpper;
      const loRsi = rlx ? rlx.rangeRsiLo : (cfg.rangeRsiLo == null ? 35 : Number(cfg.rangeRsiLo));
      const hiRsi = rlx ? rlx.rangeRsiHi : (cfg.rangeRsiHi == null ? 65 : Number(cfg.rangeRsiHi));
      const tol = (cfg.bbTolPct == null ? 0.1 : Number(cfg.bbTolPct)) / 100;
      if (ind.rsi <= loRsi && bl && price <= bl * (1 + tol) && ind.volRatio >= volNeed) want = "long";
      else if (ind.rsi >= hiRsi && bu && price >= bu * (1 - tol) && ind.volRatio >= volNeed) want = "short";
    } else if (cfg.noRsi) {
      // v6 🔓 순수돌파: RSI 구간 제한을 완전히 무시하고 EMA 방향 + 거래량만으로 즉시 진입
      if (trend === "up" && ind.volRatio >= volNeed) want = "long";
      else if (trend === "down" && ind.volRatio >= volNeed) want = "short";
      nrBreak = want === "long" ? ind.rsi > NO_RSI_HOT : want === "short" ? ind.rsi < NO_RSI_COLD : false;
    } else {
      // 추세장: 기존 5분봉 추세 눌림목
      if (trend === "up" && ind.rsi >= eRsiLMin && ind.rsi <= eRsiLMax && ind.volRatio >= volNeed) want = "long";
      else if (trend === "down" && ind.rsi >= eRsiSMin && ind.rsi <= eRsiSMax && ind.volRatio >= volNeed) want = "short";
    }
    /* ② 꼬리 반전(유동성 스윕) — 기본 조건이 없을 때 반전 진입 신호로 진입 */
    let sweepEntry = false;
    if (cfg.sweepMode && ind.sweep) {
      if (!want) { want = ind.sweep; sweepEntry = true; }
      else if (want === ind.sweep) sweepEntry = true;
    }
    /* 🍯 v8.2 — 반꿀(정반대) 타점: 원 신호가 롱이면 숏, 숏이면 롱으로 뒤집는다.
       손절·불타기·트레일 골격은 야수 그대로이므로 방향만 바꿔도 그대로 동작한다(ATR 손절은 대칭). */
    if (Number(cfg.invertSignal) > 0 && want) {
      want = want === "long" ? "short" : "long";
      if (cfg.noRsi) nrBreak = want === "long" ? ind.rsi > NO_RSI_HOT : ind.rsi < NO_RSI_COLD;   // 순수돌파 안전 브레이크도 뒤집힌 방향 기준으로
    }
    const fdr = ind.fundingRate != null ? Number(ind.fundingRate) : 0;
    const sqBlock = cfg.sqSetup && want ? sqGate(bot, ind, want, now) : null;
    const beastBlock = cfg.beastSetup && want ? beastGate(bot, ind, want, now, o) : null;   // v8.5 P2 — 동시 진입 상한은 o.beastOpen

    if (!want) {
      decision = "조건 미충족";
      if (newCandle) log(bot, "candle", `${hhmm(ind.candleTime)} 봉 · ${mode === "range" ? "⚖️횡보" : "🔥추세"} · RSI ${ind.rsi.toFixed(1)} · vol ${ind.volRatio.toFixed(2)}x → 미충족${cfg.noRsi ? " (순수돌파)" : ""}`);
    } else if (beastBlock) {
      decision = "야수 차단";
      log(bot, "filter", `🦁 ${beastBlock} → ${want === "long" ? "롱" : "숏"} 진입 보류`, { side: want });
    } else if (sqBlock) {
      decision = "S조 차단";
      log(bot, "filter", `🛡 ${sqBlock} → ${want === "long" ? "롱" : "숏"} 진입 보류`, { side: want });
    } else if (nrBreak) {
      decision = "RSI 극단";
      log(bot, "filter", `🔓 순수돌파 안전 브레이크 · RSI ${ind.rsi.toFixed(1)} ${want === "long" ? `> ${NO_RSI_HOT}` : `< ${NO_RSI_COLD}`} 극단 과열/과냉 → ${want === "long" ? "롱" : "숏"} 진입 보류`, { side: want });
    } else if (cfg.wtCut && ind.volRatio < wtVolNeed) {
      /* 🧪 오답 컷 ③ — 거래량 최소선 미달 진입 금지(0.5x 기본 · 4번은 1.1x) */
      decision = "오답컷 거래량";
      log(bot, "filter", `🧪 오답컷 · 거래량 ${ind.volRatio.toFixed(2)}x < ${wtVolNeed}x → ${want === "long" ? "롱" : "숏"} 진입 보류`, { side: want });
    } else if (cfg.wtCut && ((want === "long" && ind.rsi > WT_RSI_HOT) || (want === "short" && ind.rsi < WT_RSI_COLD))) {
      /* 🧪 오답 컷 ② — RSI 70↑ 롱 금지 / 30↓ 숏 금지(과열·과냉 추격 금지) */
      decision = "오답컷 RSI";
      log(bot, "filter", `🧪 오답컷 · RSI ${ind.rsi.toFixed(1)} ${want === "long" ? `> ${WT_RSI_HOT} 과열` : `< ${WT_RSI_COLD} 과냉`} → ${want === "long" ? "롱" : "숏"} 추격 금지`, { side: want });
    } else if (cfg.spikeGuard && ind.spikeActive) {
      decision = "급변 관망";
      const left = Math.max(1, Math.ceil(((ind.spikeUntil || now) - now) / 60000));
      log(bot, "risk", `🌊 급변장 관망 컷 발동 · ${want === "long" ? "롱" : "숏"} 신규 진입 정지 (약 ${left}분 남음)`, { side: want });
    } else if (cfg.fundingFilter && ((want === "long" && fdr >= FUNDING_HOT_LONG) || (want === "short" && fdr <= FUNDING_HOT_SHORT))) {
      /* ④ OKX 펀딩비 과열 쏠림 → 같은 방향 추격 진입 차단 */
      decision = "펀딩비 과열";
      log(bot, "filter", `💰 펀딩비 ${fdr.toFixed(4)}% 과열 쏠림 · ${want === "long" ? "롱" : "숏"} 추격 진입 차단`, { side: want });
    } else if (!sweepEntry && eAdxMin > 0 && ind.adx != null && ind.adx < eAdxMin) {
      /* ① ADX(14) 추세 강도 필터 — 꼬리스윕 역추세 진입은 제외 */
      decision = "ADX 미달";
      log(bot, "filter", `📐 ADX(14) ${Number(ind.adx).toFixed(1)} < 최소 ${eAdxMin} · 추세 강도 부족으로 ${want === "long" ? "롱" : "숏"} 진입 보류`, { side: want });
    } else if (eHtf && ind.htfTrend && ind.htfTrend.trend && ind.htfTrend.trend !== "flat" &&
      ((want === "long" && ind.htfTrend.trend === "down") || (want === "short" && ind.htfTrend.trend === "up"))) {
      decision = "1h 역행 금지";
      log(bot, "filter", `1시간봉 추세 ${ind.htfTrend.trend === "up" ? "상승" : "하락"} · ${want === "long" ? "롱" : "숏"} 진입 금지 (1h 역행 필터)`, { side: want });
    } else if (blocked(bot, hb, rb, want)) {
      decision = "필터 차단";
      log(bot, "filter", `필터로 ${want === "long" ? "롱" : "숏"} 진입 차단 (시간대 ${HOUR_LABELS[hb]} / RSI ${RSI_LABELS[rb]})`, { side: want });
    } else if (bot.dayStop) {
      decision = "당일 손실 한도 정지";
      log(bot, "risk", "당일 손실 한도로 신규 진입 정지 중");
    } else if (!bot.enabled) {
      decision = "봇 OFF";
    } else if (bot.lastExit[want] && now - bot.lastExit[want] < cfg.cooldownMin * 60000) {
      const left = Math.ceil((cfg.cooldownMin * 60000 - (now - bot.lastExit[want])) / 60000);
      decision = `쿨타임 ${left}분`;
      log(bot, "skip", `${want === "long" ? "롱" : "숏"} 재진입 쿨타임 ${left}분 남음 (${cfg.cooldownMin}분 규칙)`, { side: want });
    } else {
      const opened = openPosition(bot, now, price, want, ind, trend, mode, ev);
      /* 🛠 v8.5.2 패치 C — runAll(크론) 은 beastOpen 스냅샷 한 개를 4샤드 모든 봇에게 같이 넘긴다.
         그래서 같은 신호가 나면 4계좌가 한 크론에서 상한(BEAST_SIDE_CAP)을 넘어 동시에 들어갔다
         (실측 5건 entryTs·entryPx 동일). 진입 성공 즉시 공유 카운터를 올려 다음 봇이 보게 한다. */
      if (BEAST_OI_SYNC_CAP && opened && o && o.beastOpen && isBeast(bot)) {
        o.beastOpen[want] = (Number(o.beastOpen[want]) || 0) + 1;
      }
      /* 💤 v7.9 — 완화 상태에서 첫 신규 진입이 체결되면 즉시 원래 cfg 조건으로 복귀 */
      if (opened && bot.idleRelax) {
        bot.idleRelax = false; bot.idleRelaxAt = 0;
        log(bot, "info", `✅ 무거래 완화 해제 · ${want === "long" ? "롱" : "숏"} 진입 체결 → 원래 진입 필터로 복귀`);
      }
      if (opened && sweepEntry && bot.pos) {
        bot.pos.sweepAtEntry = true;
        const sd = ind.sweepDetail || {};
        log(bot, "info", `🪝 꼬리스윕 ${want === "long" ? "롱" : "숏"} 반전 진입 · 직전 1시간 ${want === "long" ? "저점" : "고점"} ${fmt(sd.side === "long" ? sd.lo : sd.hi)}원 돌파 후 꼬리 ${sd.wick != null ? sd.wick : "-"} · 거래량 ${sd.vol != null ? sd.vol : "-"}x`, { side: want });
      }
      decision = opened ? want + " 진입" : "진입 실패";
    }
  } else if (newCandle) {
    log(bot, "candle", `${hhmm(ind.candleTime)} 봉 · 보유 유지 (${bot.pos.side === "long" ? "롱" : "숏"}${bot.pos.tp1Done ? "·본절" : ""})`);
  }

  /* 리스크 가드 — v6.2: 일일 정지 해제(dayStopPct 기본 100 = 사실상 무제한). 100 미만으로 직접 설정한 봇만 작동 */
  const dsp = Number(cfg.dayStopPct);
  if (!bot.dayStop && dsp > 0 && dsp < 100 && bot.dayPnl <= -(bot.dayStartEquity * dsp) / 100) {
    bot.dayStop = true;
    log(bot, "risk", `일일 손실 한도 -${dsp}% 도달 → 당일 신규 진입 정지 (당일 ${fmt(bot.dayPnl)}원)`);
  }

  bot.lastRunTs = now;
  bot.equity = equityOf(bot, price);
  return { decision, posOnly: !!o.posOnly };
}
function blocked(bot, hb, rb, side) {
  const f = bot.filters || {};
  if ((f.hours || [])[hb]) return true;
  if ((f.rsi || [])[rb]) return true;
  if (f.side && f.side[side]) return true;
  return false;
}

/* ---------------- PIN (선택) ---------------- */
async function pinHash(botId, pin) {
  const data = new TextEncoder().encode("autobot|" + botId + "|" + pin);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(buf)].slice(0, 8).map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function checkPin(bot, req, body) {
  if (!bot.pin) return true;
  const given = (req.headers.get("X-Autobot-Pin") || body.pin || "").toString().trim();
  if (!given) return false;
  return (await pinHash(bot.id, given)) === bot.pin;
}

/* ---------------- 인덱스 요약·응답 빌더 ---------------- */
/** v7.5 — 고배 75(highlev:true) 판별. 필드·태그·옛 id(HL…) 어느 하나라도 해당하면 고배로 본다(저장본 호환) */
function isHighLev(x) {
  if (!x) return false;
  return !!(x.highlev || x.hl === 1 || x.tag === "highlev" || String(x.id || "").startsWith("HL"));
}
/** 인덱스 숫자 — 소수 6자리까지만 남긴다. 현금·증거금을 정수로 반올림하면 평가금액이 /status와 1원씩 어긋나므로 최소 정밀도만 유지 */
function idxNum6(x) { const v = Number(x); return isFinite(v) ? Math.round(v * 1e6) / 1e6 : 0; }
/** 인덱스에 남기는 초경량 슬롯 요약 (수십 바이트~수백 바이트) */
function idxEntry(bot, now) {
  const st = statsAll(bot);              // v6.4 — 누적 카운터 + 최근 거래(전체 이력 그대로)
  const cfg = bot.cfg;
  const tg = accTag(bot);                // 장세·세션 누적 포함
  const gd = gradeOf(bot, st, now);
  const e = {
    id: bot.id, n: bot.name, a: bot.author, e: bot.enabled ? 1 : 0,
    t: bot.tag || "", p: bot.pin ? 1 : 0, c: bot.createdAt || 0,
    g: bot.grp || "",
    s: bot.seed, ca: Math.round(bot.cash), pm: bot.pos ? idxNum6(bot.pos.margin) : 0,   // v8.1 — pm = 남은 증거금(pos.margin·소수 6자리)
    lv: cfg.lev, mp: cfg.marginPct, t1: cfg.tp1, t2: cfg.tp2, sl: cfg.sl, fee: cfg.feePct,
    md: cfg.strategyMode || "auto", ae: cfg.autoEvolve !== false,
    ef: cfg.emaFast, es: cfg.emaSlow, vm: cfg.volMin,
    cd: Number(cfg.cooldownMin) || 0,
    ht: cfg.htfFilter ? 1 : 0, am: cfg.atrMode ? 1 : 0, sg: cfg.spikeGuard ? 1 : 0, asm: cfg.atrSlMult,
    ad: Number(cfg.adxMin) || 0, sw: cfg.sweepMode ? 1 : 0, tp: Number(cfg.trailPct) || 0, fu: cfg.fundingFilter ? 1 : 0,
    rrl: cfg.rangeRsiLo == null ? null : Number(cfg.rangeRsiLo), rrh: cfg.rangeRsiHi == null ? null : Number(cfg.rangeRsiHi), bbt: cfg.bbTolPct == null ? null : Number(cfg.bbTolPct),
    bk: bot.bankrupt ? 1 : 0, bkt: bot.bankruptAt || 0, fx: filtersOn(bot) ? 1 : 0,
    ac: allocOf(bot) ? ALLOC[allocOf(bot)].code : -1,          // v7.3 투입 방식(0 물타기·1 불타기·2 2분할·3 원샷)
    hl: bot.highlev ? 1 : 0, tf: Number(cfg.tp1Frac) || 0.5,   // v7.5 — 고배 75 구분 · TP1 부분익절 비중
    hg: bot.highlev ? hlGroupOf(bot) : "", sm: Number(cfg.slAtrMult) || 0,   // v7.5b — A/B/C 조 · ATR 손절 배수
    gn: bot.gen || 1, kb: bot.keepBase ? 1 : 0, cw: bot.crown || 0,
    st: bot.strat || "", ti: bot.tier || "", fi: bot.filt || "",
    rl1: cfg.rsiLongMin, rl2: cfg.rsiLongMax, rs1: cfg.rsiShortMin, rs2: cfg.rsiShortMax,
    d: Math.round(bot.dayPnl), ds: bot.dayStop ? 1 : 0, dsp: Number(cfg.dayStopPct) || 0, wk: bot.weekIndex,
    tr: st.trades, wr: st.winRate, wn: st.wins, pf: st.pf, pl: st.pnl, mdd: st.mddPct,
    /* v6 — 장세·세션 승률/세션별 승수 · 순수돌파 · 엘리트/실전합격 (배열 축약) */
    rg: tg.reg, sn: tg.ses, nr: cfg.noRsi ? 1 : 0,
    sd: sideTag(bot),
    el: gd.elite ? 1 : 0, gr: gd.graduated ? 1 : 0, adl: gd.aliveDays,
    lt: bot.trades.length ? bot.trades[bot.trades.length - 1].exitTs || 0 : 0,
    lr: bot.lastRunTs || 0,
  };
  /* 💸 v8.3 — 비용 모델 카운터 [건수, 순손익, 엔진 수수료, 진입 명목금액] (거래가 있는 봇만 · 약 30바이트) */
  { const cx = cxView(bot); if (cx[0] > 0) e.cx = cx; }
  /* 💤 v7.9 — 무거래 봇만 마커를 싣는다(정상 봇 인덱스 크기 영향 0 · 화면·검증용) */
  if (Number(bot.idleMin) >= idleRelaxMinOf(bot)) { e.il = Math.round(Number(bot.idleMin)) || 0; if (bot.idleRelax) e.ix = 1; }
  /* 🧪 v7.7 — 오답테스트 10명만 마커를 실어 보낸다(일반 봇 인덱스 크기 영향 0) */
  if (bot.wt || cfg.wtSetup) { e.wt = Number(bot.wt) || Number(cfg.wtIdx) || 1; e.ws = cfg.wtSetup || ""; }
  /* 🛡 v7.13 — S조 표식(번호·타점·1회 손실%) */
  if (bot.sq || cfg.sqSetup) { e.sq = Number(bot.sq) || Number(cfg.sqIdx) || 1; e.qs = cfg.sqSetup || ""; e.rk = Number(cfg.riskPct) || 0; }
  /* 🦁 v8.0 — 야수 표식: 타점·불타기 단계·재투입 비율·트레일 설정을 인덱스에 축약 저장 */
  if (isBeast(bot) || cfg.beastSetup) {
    e.bf = 1;
    e.bi = Number(cfg.beastIdx) || Number(bot.beast) || 0;
    e.bs = cfg.beastSetup || "";
    e.bx = Number(cfg.beastPyr) || 0;
    e.bta = Number(cfg.beastTrailAct) || 0;
    e.btp = Number(cfg.beastTrail) || 0;
    e.bst = Array.isArray(cfg.beastStage) ? cfg.beastStage.join("/") : "";
    e.bmx = Array.isArray(cfg.beastStage) ? cfg.beastStage.length : 0;
    if (Number(cfg.invertSignal) > 0) e.iv = 1;   // 🍯 v8.2 — 정반대 봇(반꿀)만 표식을 싣는다
    if (Number(cfg.beastNoR1) > 0) e.ab = 1;     // 🧪 v8.5 — A/B 대조군( P1·P2 제외 ) 표식
    if (Number(cfg.beastVolGate) > 0) e.bvg = Number(cfg.beastVolGate);   // 🧬 v8.5 P3 — 오답 노트에서 물려받은 거래량 문턱
    if (Number(cfg.beastHtfGate) > 0) e.bhg = 1;
  }
  if (bot.pos) e.ps = {
    s: bot.pos.side, e: bot.pos.entryPx, q: bot.pos.qty, m: bot.pos.initMargin, l: bot.pos.lev,
    o: bot.pos.openedTs, d: bot.pos.tp1Done ? 1 : 0, p: bot.pos.slPx, md: bot.pos.mode || "trend",
    t1: bot.pos.t1 != null ? bot.pos.t1 : cfg.tp1, t2: bot.pos.t2 != null ? bot.pos.t2 : cfg.tp2,
    pk: Math.round((Number(bot.pos.peakPct) || 0) * 100) / 100,
    /* v7.3 — 남은 분할 계단·진행 차수(인덱스 스냅샷으로 화면·판정에 사용) */
    lg: Number(bot.pos.legs) || 1, lt: 1 + ((bot.pos.legPlan || []).length + (Number(bot.pos.legs) || 1) - 1),
    rl: (bot.pos.legPlan || []).length,
    /* 🦁 v8.0 — 야수: 불타기 단수·트레일 상태(인덱스만으로 화면·posActionOf 판정) */
    ...(bot.pos.beast ? {
      b: 1, bs: Number(bot.pos.pyrStage) || 0, ta: Number(bot.pos.trailAct) || 0, tc: Number(bot.pos.trailPct) || 0,
      bm: Number(bot.pos.pyrMax) || 0, on: Number(bot.pos.trailOn) || 0,
      pp: Math.round((Number(bot.pos.peakPx) || 0) * 100) / 100, fp: Math.round((Number(bot.pos.firstPx) || 0) * 100) / 100
    } : {}),
  };
  return e;
}
/** 차단 필터·세대 진화 적용 여부 (중간점검 학습 전/후 비교용) */
function filtersOn(bot) {
  if ((bot.gen || 1) > 1) return true;
  const f = bot.filters || {};
  if ((f.hours || []).some(Boolean)) return true;
  if ((f.rsi || []).some(Boolean)) return true;
  if (f.side && (f.side.long || f.side.short)) return true;
  return false;
}
/** 인덱스 요약 → API 슬롯 요약 (현재가로 실시간 평가) */
function idxToApi(e, price, seq) {
  const p = e.ps;
  const dir = p && p.s === "short" ? -1 : 1;
  const t1p = p ? (p.t1 != null ? p.t1 : e.t1) : null;
  const t2p = p ? (p.t2 != null ? p.t2 : e.t2) : null;
  const pxOf = (pct) => (p && p.e && pct != null ? Math.round(p.e * (1 + (dir * pct) / 100) * 100) / 100 : null);
  const upnl = p && price ? p.q * (price - p.e) * (p.s === "long" ? 1 : -1) - p.q * price * (e.fee / 100) : 0;
  /* 🐞 v8.1 — 평가금액 = 현금 + **남은** 증거금(e.pm) + 미실현손익.  (구버전은 p.m = 초기 증거금 initMargin 을 더해,
     TP1 부분익절로 현금에 돌아온 증거금까지 중복 합산 → 랭킹 자산이 부풀었다. 이제 equityOf(bot, price)와 같은 식) */
  const pm = p ? (e.pm != null ? Number(e.pm) : Number(p.m) || 0) : 0;
  const eq = (Number(e.ca) || 0) + pm + upnl;
  const reg = {};
  REG_KEYS.forEach((k, i) => { const r = regStatOf((e.rg || [])[i]); reg[k] = { trades: r.trades, winRate: r.winRate, pf: r.pf }; });
  const ses = {};
  SES_KEYS.forEach((k, i) => { const s = sesStatOf((e.sn || [])[i]); ses[k] = { trades: s.trades, winRate: s.winRate }; });
  return {
    id: e.id, seq,
    name: e.n, author: e.a,
    enabled: !!e.e, hasPin: !!e.p, tag: e.t || "",
    league: e.t === "league",
    highlev: !!e.hl || e.t === "highlev",
    /* v7.7 — 오답테스트 봇만 표식을 내린다(일반 봇 응답 크기 영향 0) */
    ...(e.wt ? { wrongtest: true, wt: Number(e.wt) } : {}),
    /* 🛡 v7.13 — S조 표식 */
    ...(e.sq ? { squad: "S", sq: Number(e.sq), sqSetup: e.qs || null, riskPct: Number(e.rk) || null } : {}),
    /* 🦁 v8.0 — 야수 표식 + 불타기 단수·트레일 상태 */
    ...(e.bf ? {
      beast: Number(e.bi) || 1,
      beastSetup: e.bs || null,
      beastStage: e.bst || "",
      beastMaxStage: Number(e.bmx) || 0,
      beastPyr: Number(e.bx) || 0,
      trailAct: Number(e.bta) || 0,
      trailPct: Number(e.btp) || 0,
      pyrStage: p ? Number(p.bs) || 0 : 0,
      pyrMax: p ? Number(p.bm) || Number(e.bmx) || 0 : Number(e.bmx) || 0,
      trailOn: p ? !!p.on : false,
      trailDrop: p && Number(p.pp) > 0 && price > 0 ? Math.round((Math.abs(Number(p.pp) - price) / Number(p.pp)) * 1e4) / 100 : 0,
      invertSignal: !!e.iv,   // 🍯 v8.2 — 반꿀(정반대 타점) 여부
      beastAB: !!e.ab,        // 🧪 v8.5 — A/B 대조군(P1·P2 미적용)
      beastVolGate: Number(e.bvg) || 0,
      beastHtfGate: !!e.bhg,
    } : {}),
    /* v7.7 — 봇 탄생 시각(ms). 화면에서 KST로 포맷한다(교체 투입 시 createdAt = now) */
    createdAt: Number(e.c) || 0,
    /* 💸 v8.3 — 비용 모델 집계(순기대값 화면) · 엔진 수수료 요율(진입 메이커 요율은 cfg에만 있어 따로 싣는다) */
    ...(Array.isArray(e.cx) ? { cost: { n: Number(e.cx[0]) || 0, net: Number(e.cx[1]) || 0, fee: Number(e.cx[2]) || 0, ntl: Number(e.cx[3]) || 0 } } : {}),
    feePct: Number(e.fee) || 0.05,
    /* 💤 v7.9 — 무거래 경과(분)·1단계 완화 여부(무거래 봇만 값이 실린다) */
    idleMin: Number(e.il) || 0,
    idleRelax: !!e.ix,
    hlGroup: e.bf ? null : e.sq ? "S" : (e.hl || e.t === "highlev") ? (HL_GROUPS.includes(e.hg) ? e.hg : (Number(e.sm) > 0 ? "C" : (Number(e.mp) < 90 ? "B" : "A"))) : null,
    group: e.g || "",
    hasPos: !!p,
    posSide: p ? p.s : null,
    posEntry: p ? p.e : null,
    posLev: p ? p.l : null,
    posMargin: p ? Math.round(pm) : 0,        // v8.1 — 남은 증거금(포지션을 지탱하는 실제 금액)
    posOpenedTs: p && p.o ? Number(p.o) : null,
    posOpenedKst: p && p.o ? kstStr(p.o).slice(5, 16) : null,
    posRetPct: p && pm > 0 && price ? Math.round((upnl / pm) * 10000) / 100 : 0,   // v8.1 — 남은 증거금 기준(TP1 뒤 수익률이 반토막 나 보이지 않게)
    posSlPx: p && p.p ? Math.round(p.p * 100) / 100 : null,
    posTp1Pct: t1p, posTp2Pct: t2p,
    posTp1Px: pxOf(t1p), posTp2Px: pxOf(t2p),
    posPeakPct: p ? Math.round((Number(p.pk) || 0) * 100) / 100 : 0,
    posMode: p ? p.md || null : null,
    upnl: Math.round(upnl),
    generation: e.gn || 1,
    keepBase: !!e.kb,
    crowned: !!e.cw,
    bankrupt: !!e.bk,
    bankruptAtKst: e.bkt ? kstStr(e.bkt).slice(5, 16) : null,
    filtersOn: !!e.fx,
    strategy: e.st || "",
    tierTag: e.ti || "",
    filterTag: e.fi || "",
    autoEvolve: e.ae,
    cfg: {
      lev: e.lv, marginPct: e.mp, tp1: e.t1, tp2: e.t2, sl: e.sl, feePct: e.fee,
      emaFast: e.ef, emaSlow: e.es, volMin: e.vm,
      cooldownMin: Number(e.cd) || 0,
      dayStopPct: e.dsp == null ? 100 : Number(e.dsp),
      rsiLongMin: e.rl1, rsiLongMax: e.rl2, rsiShortMin: e.rs1, rsiShortMax: e.rs2,
      strategyMode: e.md, autoEvolve: e.ae,
      htfFilter: !!e.ht, atrMode: !!e.am, spikeGuard: !!e.sg, atrSlMult: e.asm,
      adxMin: Number(e.ad) || 0, sweepMode: !!e.sw, trailPct: Number(e.tp) || 0, fundingFilter: !!e.fu,
      noRsi: !!e.nr,
      tp1Frac: e.tf == null ? 0.5 : Number(e.tf),
      slAtrMult: Number(e.sm) || 0,
      rangeRsiLo: e.rrl == null ? 35 : Number(e.rrl), rangeRsiHi: e.rrh == null ? 65 : Number(e.rrh), bbTolPct: e.bbt == null ? 0.1 : Number(e.bbt),
      wtCut: !!e.ws, wtSetup: e.ws || null, wtIdx: e.wt == null ? null : Number(e.wt),
    },
    account: {
      seed: e.s, cash: Math.round(Number(e.ca) || 0), locked: p ? Math.round(pm) : 0,   // v8.1 — locked = 남은 증거금(/status와 동일)
      equity: Math.round(eq),
      totalPnl: Math.round(eq - e.s),
      retPct: e.s > 0 ? Math.round(((eq - e.s) / e.s) * 10000) / 100 : 0,
      dayPnl: e.d,
    },
    stats: (() => {
      /* v7 — 승수(wn)를 함께 내려 프런트에서 바로 `3승 1패` 표시. 옛 인덱스(wn 없음)는 승률로 역산 */
      const tr = Number(e.tr) || 0;
      const wins = Number(e.wn) || (tr && Number(e.wr) ? Math.round((tr * Number(e.wr)) / 100) : 0);
      return { trades: tr, wins, losses: Math.max(0, tr - wins), winRate: e.wr, pf: e.pf, pnl: e.pl, mddPct: e.mdd };
    })(),
    regimeStats: reg,
    sessionStats: ses,
    elite: !!(e.el || e.gr),
    graduated: !!e.gr,
    aliveDays: Number(e.adl) || 0,
    noRsi: !!e.nr,
    alloc: e.ac >= 0 && ALLOC_BY_CODE[e.ac] ? e.ac : null,    // v7.3 투입 방식 코드(0~3) — 라벨은 화면에서 매핑
    dayStop: !!e.ds,
    weekIndex: e.wk,
    lastRunKst: e.lr ? kstStr(e.lr).slice(5) : null,
  };
}

function summaryOf(bot, price) {
  const eq = equityOf(bot, price);
  const acc = bot.acc ? accOf(bot) : null;
  const stAll = statsAll(bot);
  return {
    id: bot.id,
    name: bot.name,
    author: bot.author,
    hasPin: !!bot.pin,
    tag: bot.tag || "",
    league: bot.tag === "league",
    group: bot.grp || "",
    generation: bot.gen || 1,
    keepBase: !!bot.keepBase,
    crowned: !!bot.crown,
    bankrupt: !!bot.bankrupt,
    filtersOn: filtersOn(bot),
    /* 💤 v7.9 — 무거래 경과(분)·1단계 완화 여부(/status 상세 확인용) */
    idleMin: Number(bot.idleMin) || 0,
    idleRelax: !!bot.idleRelax,
    strategy: bot.strat || "",
    tierTag: bot.tier || "",
    filterTag: bot.filt || "",
    allocMode: allocOf(bot),
    allocLabel: allocOf(bot) ? ALLOC[allocOf(bot)].label : null,
    enabled: !!bot.enabled,
    createdAt: bot.createdAt,
    cfg: bot.cfg,
    strategyMode: bot.cfg.strategyMode || "auto",
    autoEvolve: bot.cfg.autoEvolve !== false,
    filters: bot.filters,
    seed: bot.seed,
    account: {
      seed: bot.seed, cash: Math.round(bot.cash),
      locked: bot.pos ? Math.round(bot.pos.margin) : 0,
      equity: Math.round(eq),
      totalPnl: Math.round(eq - bot.seed),
      retPct: Math.round(((eq - bot.seed) / bot.seed) * 10000) / 100,
      dayPnl: Math.round(bot.dayPnl),
    },
    hasPos: !!bot.pos,
    posSide: bot.pos ? bot.pos.side : null,
    dayStop: !!bot.dayStop,
    weekIndex: bot.weekIndex,
    weekStartKst: new Date(bot.weekStartTs + KST).toISOString().slice(0, 10),
    stats: stAll,
    cost: (() => { const c = cxView(bot); return { n: c[0], net: c[1], fee: c[2], ntl: c[3] }; })(),   // 💸 v8.3
    weekStats: weekStatsAll(bot, bot.weekIndex),
    weeks: bot.weeks.map((w) => ({
      i: w.i, startKst: new Date(w.startTs + KST).toISOString().slice(0, 10),
      endKst: w.endTs ? new Date(w.endTs + KST).toISOString().slice(0, 10) : "진행중",
      closed: !!w.closed,
      ...(w.st || weekStatsAll(bot, w.i)),      // v6.4 — 마감된 주차는 그 시점에 고정된 성적
    })),
    byHour: groupStats(bot.trades, (t) => hourBucket(t.entryTs), HOUR_LABELS),
    byRsi: groupStats(bot.trades, (t) => rsiBucket(t.rsiAtEntry), RSI_LABELS),
    byRegime: REG_KEYS.map((k, i) => ({ key: k, label: REG_LABEL[k], ...statsGroup(regAcc(acc ? acc.reg[i] : null), bot.trades.filter((t) => t.mktRegime === k), bot.seed) })),
    bySession: SES_KEYS.map((k, i) => ({ key: k, label: SES_LABEL[k], ...statsGroup(sesAcc(acc ? acc.ses[i] : null), bot.trades.filter((t) => t.session === k), bot.seed) })),
    aliveDays: gradeOf(bot, stAll, bot.lastRunTs || Date.now()).aliveDays,
    elite: (() => { const g = gradeOf(bot, stAll, bot.lastRunTs || Date.now()); return g.elite || g.graduated; })(),
    graduated: (() => gradeOf(bot, stAll, bot.lastRunTs || Date.now()).graduated)(),
    bySide: (() => {
      const out = {};
      for (const [k, label] of [["long", "롱"], ["short", "숏"]]) out[k] = { key: k, label, ...statsGroup(sumAcc(acc ? acc.side[k] : null), bot.trades.filter((t) => t.side === k), bot.seed) };
      return out;
    })(),
    lastRunKst: bot.lastRunTs ? kstStr(bot.lastRunTs).slice(5) : null,
  };
}

function detailOf(bot, server) {
  const price = server && server.ind ? server.ind.price : 0;
  const s = summaryOf(bot, price);
  const p = bot.pos;
  return {
    ...s,
    regime: server && server.ind ? server.ind.regime || null : null,
    pos: p ? {
      side: p.side, entryPx: p.entryPx, qty: p.qty, margin: Math.round(p.margin),
      initMargin: Math.round(p.initMargin), lev: p.lev, openedTs: p.openedTs,
      openedKst: kstStr(p.openedTs).slice(5, 16),
      tp1Px: p.tp1Px, tp2Px: p.tp2Px, slPx: p.slPx, tp1Done: p.tp1Done,
      peakPct: Math.round((Number(p.peakPct) || 0) * 100) / 100,
      trailPct: Number(bot.cfg.trailPct) || 0,
      sweepEntry: !!p.sweepAtEntry,
      /* v7.3 — 분할 진행 상황(계단 차수·남은 계단 금액·기준가) */
      allocMode: allocOf(bot), legs: Number(p.legs) || 1, legPlan: (p.legPlan || []).slice(),
      firstPx: p.firstPx || p.entryPx, slPct: Number(p.s0) || null,
      markPx: price,
      upnl: Math.round(unrealized(p, price, bot.cfg.feePct)),
      movePct: Math.round(((price - p.entryPx) / p.entryPx) * 100 * dirOf(p.side) * 100) / 100,
      retPct: Math.round((unrealized(p, price, bot.cfg.feePct) / p.initMargin) * 10000) / 100,
      rsiAtEntry: p.rsiAtEntry, volRatio: p.volRatio,
    } : null,
    trades: bot.trades.slice(-50).reverse(),
    logs: bot.logs.slice(0, 14),
    serverAgo: server && server.lastCronTs ? Math.round((Date.now() - server.lastCronTs) / 1000) : null,
  };
}

function serverView(server) {
  const now = Date.now();
  const ex = server && server.ind && server.ind.exchange ? server.ind.exchange : null;
  return {
    alive: !!server,
    lastCronTs: server ? server.lastCronTs : null,
    lastCronAgoSec: server && server.lastCronTs ? Math.round((now - server.lastCronTs) / 1000) : null,
    lastCronKst: server && server.lastCronTs ? kstStr(server.lastCronTs).slice(5) : null,
    cron: "* * * * *",
    trigger: server ? server.lastTrigger : null,
    cronCount: server ? server.cronCount || 0 : 0,
    botsOn: server ? server.botsOn || 0 : 0,
    botsTotal: server ? server.botsTotal || 0 : 0,
    posCount: server ? server.posCount || 0 : 0,
    rot: server && server.rot != null ? server.rot : null,
    lastShard: server && server.lastShard != null ? server.lastShard : null,
    /* v7.6 — 이번 크론이 전량 평가한 샤드 · 정예 샤드 순환 표시 */
    evalShards: server && Array.isArray(server.evalShards) ? server.evalShards : null,
    evalN: server && server.evalN ? server.evalN : null,
    audit: server && server.audit ? server.audit : null,
    eliteDue: server ? !!server.eliteDue : null,
    rotElite: server && server.rotElite != null ? server.rotElite : null,
    /* 💤 v7.9 — 무거래 유예 기준·완화 중 봇 수·8시간 무거래 교체(이번/누적) */
    idle: server && server.idle ? server.idle : null,
    /* 🦁 v8.0 — 야수 리그(불타기 단수·트레일 켜진 봇 수) */
    beast: server && server.beast ? server.beast : null,
    rev: REV,
    gen: server && server.gen ? server.gen : 1,
    genStartKst: server && server.genStartTs ? kstStr(server.genStartTs).slice(0, 10) : null,
    evolveAtKst: server && server.lastEvolveAt ? kstStr(server.lastEvolveAt).slice(5, 16) : null,
    evolve: server && server.lastEvolveSummary ? server.lastEvolveSummary : null,
    events: (server && Array.isArray(server.events) ? server.events : []).slice(0, MAX_EVENTS),
    /* 💀 최근 7일 퇴출 수 — 숫자 1개만 내린다(응답 트래픽 유지). 전체 목록은 /evictions */
    evictions7dCount: server ? (Number(server.evict7d) || (Array.isArray(server.evictions) ? server.evictions.filter((e) => e && Number(e.ts) >= now - 7 * 86400000).length : 0)) : 0,
    fund: server && server.fund ? server.fund : null,
    check: server && server.check ? server.check : null,
    allstar: server && server.allstar ? server.allstar : null,
    /* v7.6 — PATCH(차분) 저장은 null 칸을 지우므로, 화면 계약(3분야 키)은 항상 채워서 내린다 */
    champions: server && server.champions ? Object.fromEntries(REG_KEYS.map((k) => [k, server.champions[k] || null])) : null,
    /* v7 🎭 장세 3대장 스위칭 펀드 */
    allstarFund: server && server.allstarFund ? server.allstarFund : null,
    deathNotes: server && server.deathNotes ? (() => {
      const dn = server.deathNotes, gate = remediesReady(dn);
      return {
        counts: dn.counts || {}, top: deathTop(dn, 2), worst: deathWorst(dn, DEATH_BUCKET_MIN),
        trades: dn.trades || 0, bots: dn.bots || 0,
        needTrades: DEATH_MIN_TRADES, needBots: DEATH_MIN_BOTS, ready: gate.ready,
        line: gate.ready
          ? `오답 노트 ${dn.trades || 0}건/${dn.bots || 0}봇 → G+1 보완 준비됨`
          : `오답 데이터 축적 중 (${dn.trades || 0}/${DEATH_MIN_TRADES}건 · 표본 부족으로 보완 보류)`,
      };
    })() : null,
    maxBots: MAX_BOTS,
    botCap: BOT_CAP,
    split: server && server.split ? server.split : null,
    reorg: server && server.lastReorg ? server.lastReorg : null,
    lastMix: server && server.lastMix ? server.lastMix : null,
    levMax: LEV_MAX,
    error: server ? server.error || null : null,
    mig: server && server.mig ? server.mig : null,
    market: server && server.ind ? {
      symbol: server.ind.symbol || "BTCUSDT",
      source: server.ind.source, price: server.ind.price,
      ema20: server.ind.ema20, ema60: server.ind.ema60, rsi: server.ind.rsi,
      volRatio: server.ind.volRatio, trend: server.ind.trend,
      bbWidthPct: server.ind.bbWidthPct, bbUpper: server.ind.bbUpper, bbLower: server.ind.bbLower, bbMid: server.ind.bbMid,
      atrPct: server.ind.atrPct, emaGapPct: server.ind.emaGapPct,
      atrUsd: server.ind.atrUsd == null ? null : server.ind.atrUsd,
      sup: server.ind.sup == null ? null : server.ind.sup,
      res: server.ind.res == null ? null : server.ind.res,
      move15Pct: server.ind.move15Pct,
      spikeRatio: server.ind.spikeRatio,
      adx: server.ind.adx == null ? null : server.ind.adx,
      adxDetail: server.ind.adxDetail || null,
      sweep: server.ind.sweep || null,
      sweepDetail: server.ind.sweepDetail || null,
      fundingRate: server.ind.fundingRate == null ? 0 : server.ind.fundingRate,
      /* 🧭 v7.11 — 실제 거래소 롱·숏 쏠림(OKX) · 48h 백분위 rank · OI (가상 100봇 쏠림 대체) */
      exSource: ex ? ex.src || null : null,
      exLongPct: ex && ex.longPct != null ? ex.longPct : null,
      exShortPct: ex && ex.shortPct != null ? ex.shortPct : null,
      exLsRatio: ex && ex.ratio != null ? ex.ratio : null,
      exRank: ex && ex.rank != null ? ex.rank : null,
      exAvgRatio: ex && ex.avg != null ? ex.avg : null,
      exMinRatio: ex && ex.min != null ? ex.min : null,
      exMaxRatio: ex && ex.max != null ? ex.max : null,
      exTopLongPct: ex && ex.topLongPct != null ? ex.topLongPct : null,
      exTopRank: ex && ex.topRank != null ? ex.topRank : null,
      exOiUsd: ex && ex.oiUsd ? ex.oiUsd : null,
      exOi1hPct: ex && ex.oi1hPct != null ? ex.oi1hPct : null,
      exOi24hPct: ex && ex.oi24hPct != null ? ex.oi24hPct : null,
      exTs: ex && ex.apiTs ? ex.apiTs : 0,
      exAt: ex && ex.at ? ex.at : 0,
      exStale: !!(ex && ex.stale),
      exN: ex && ex.n ? ex.n : 0,
      exErr: ex && ex.err ? String(ex.err).slice(0, 160) : null,
      funding: server.ind.funding ? {
        pct: Number(server.ind.funding.pct) || 0,
        rate: Number(server.ind.funding.rate) || 0,
        source: server.ind.funding.source || null,
        atKst: server.ind.funding.at ? kstStr(server.ind.funding.at).slice(5, 16) : null,
        nextKst: server.ind.funding.nextTime ? kstStr(server.ind.funding.nextTime).slice(5, 16) : null,
        stale: !!server.ind.funding.stale,
        error: server.ind.funding.error || null,
      } : null,
      spike: { active: !!(server.ind.spikeUntil && server.ind.spikeUntil > now), until: server.ind.spikeUntil || 0, at: server.ind.spikeAt || 0, ratio: server.ind.spikeRatio || 0 },
      htfTrend: server.ind.htfTrend ? {
        trend: server.ind.htfTrend.trend || "flat",
        ema20: server.ind.htfTrend.ema20, ema60: server.ind.htfTrend.ema60,
        candleTime: server.ind.htfTrend.candleTime || null,
        atKst: server.ind.htfTrend.at ? kstStr(server.ind.htfTrend.at).slice(5, 16) : null,
        stale: !!(server.ind.htfTrend.at && now - server.ind.htfTrend.at > 30 * 60 * 1000),
      } : null,
      regime: server.ind.regime, regimeLabel: server.ind.regimeLabel,
      mktRegime: server.ind.mktRegime || null,
      mktRegimeLabel: server.ind.mktRegime ? REG_LABEL[server.ind.mktRegime] || null : null,
      candleTs: server.ind.candleTs, candleTime: server.ind.candleTime,
      candleAgeSec: Math.max(0, Math.round((now - server.ind.candleTs - BAR_MS) / 1000)),
    } : null,
    nowKst: kstStr(now),
    v: VERSION,
  };
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), { status, headers: { ...CORS, "Content-Type": "application/json; charset=utf-8" } });
}
async function readBody(req) {
  try {
    const t = await req.text();
    if (!t) return {};
    try { return JSON.parse(t); } catch (_) { return Object.fromEntries(new URLSearchParams(t)); }
  } catch (_) { return {}; }
}
function num(v, def, min, max) {
  const n = Number(v);
  if (!isFinite(n)) return def;
  return Math.min(max, Math.max(min, n));
}
function safeName(s, def, max) {
  const t = (s == null ? "" : String(s)).replace(/[<>&"']/g, "").trim().slice(0, max || 20);
  return t || def;
}

/* ---------------- 리그 자동 생성 프리셋: 5 × 5 × 4 = 100 매트릭스 ---------------- */
const LEAGUE_GROUPS = [
  { key: "trend", label: "추세", desc: "추세 눌림목" },
  { key: "scalp", label: "스캘핑", desc: "단타 스캘핑" },
  { key: "range", label: "역추세", desc: "횡보 역추세" },
  { key: "hybrid", label: "2모드", desc: "2모드 하이브리드" },
];
const EMA_SETS = [[9, 21], [12, 48], [20, 60], [30, 90]];

/* 전략 5종 — v6: 추세형 4종은 기본 RSI를 넓게(32~72 / 28~68) 갖고, 비교군만 좁게 덮는다 */
const MX_STRATS = [
  { k: "htf", s: "1h+5m", label: "1h추세+5m", grp: "trend",
    cfg: { strategyMode: "trend", emaFast: 20, emaSlow: 60, htfFilter: true, volMin: 0.5, ...WIDE_RSI } },
  { k: "scalp", s: "5m단타", label: "5m단타", grp: "scalp",
    cfg: { strategyMode: "trend", emaFast: 5, emaSlow: 20, cooldownMin: 0, volMin: 0.4, ...WIDE_RSI } },
  { k: "swing", s: "15m스윙", label: "15m스윙(EMA12/48)", grp: "trend",
    cfg: { strategyMode: "trend", emaFast: 12, emaSlow: 48, cooldownMin: 0, volMin: 0.5, ...WIDE_RSI } },
  { k: "range", s: "횡보역추세", label: "횡보역추세", grp: "range",
    cfg: { strategyMode: "range", volMin: 0.4, rsiLongMin: 25, rsiLongMax: 31, rsiShortMin: 69, rsiShortMax: 75 } },
  { k: "auto", s: "2모드", label: "2모드자동", grp: "hybrid",
    cfg: { strategyMode: "auto", emaFast: 9, emaSlow: 21, autoEvolve: true, volMin: 0.5, ...WIDE_RSI } },
];
/* 손절/익절 5단계 */
const MX_TIERS = [
  { k: "타이트", cfg: { tp1: 0.5, tp2: 1.0, sl: 0.5 } },
  { k: "중단기", cfg: { tp1: 0.8, tp2: 1.8, sl: 0.8 } },
  { k: "여유", cfg: { tp1: 1.4, tp2: 2.8, sl: 1.4 } },
  { k: "스윙", cfg: { tp1: 2.0, tp2: 3.8, sl: 2.0 } },
  { k: "ATR", cfg: { atrMode: true, atrSlMult: 1.2, tp1: 1.2, tp2: 2.5, sl: 0.8 } },
];
/* 필터 4종 */
const MX_FILTERS = [
  { k: "기본", cfg: {} },
  { k: "거래량", cfg: { volMin: 1.5 } },
  { k: "급변컷", cfg: { spikeGuard: true } },
  { k: "1h역행", cfg: { htfFilter: true } },
];

/** v6 G1 매트릭스 제약 배분 — 비교군(기본형·중단기·거래량)만 좁게 유지, 나머지는 대폭 완화 + 순수돌파 30~40% */
function matrixRsi(key, i) {
  const f = i % 4, t = Math.floor(i / 4) % 5;                     // f: 필터, t: 손익 티어
  const comparison = matrixKeepBase(i) || t === 1 || f === 1;      // 기본형·중단기·거래량 1.5x 티어는 기존 제약 유지
  if (!NARROW_RSI[key]) return { mode: "none", noRsi: false, comparison };   // 횡보역추세는 RSI 임계값 전용
  if (comparison) return { mode: "narrow", noRsi: false, comparison };
  const nr = g1NoRsi(key, t);
  return { mode: "wide", noRsi: nr, comparison };
}
/** 매트릭스 인덱스(0~99) → 전략·손익·필터 조합 프로필 */
function matrixProfile(i) {
  const f = i % 4, t = Math.floor(i / 4) % 5, s = Math.floor(i / 20) % 5;
  const st = MX_STRATS[s], tr = MX_TIERS[t], fl = MX_FILTERS[f];
  const lev = SZ_LEV_MIN + ((s * 2 + t + f) % (SZ_LEV_MAX - SZ_LEV_MIN + 1));            // v6.3 — 5~10x
  const marginPct = SZ_MARGIN_MIN + ((s + t * 2 + f) % 4) * 5;                          // v6.3 — 20/25/30/35%
  const cfg = { ...st.cfg, ...tr.cfg, ...fl.cfg, lev, marginPct };
  const rs = matrixRsi(st.k, i);
  if (rs.mode === "narrow") Object.assign(cfg, NARROW_RSI[st.k]);
  cfg.noRsi = !!rs.noRsi;
  const relaxed = !rs.comparison;
  if (relaxed) {
    if (fl.k !== "거래량") cfg.volMin = 0.3;                        // G1은 거래량 하한도 완화
    if (st.k === "range") { cfg.rangeRsiLo = 38; cfg.rangeRsiHi = 62; cfg.bbTolPct = 0.5; }   // 횡보 반등 완화
  }
  const tag = rs.noRsi ? "·🔓" : "";
  const rsiNote = rs.noRsi ? " · 🔓순수돌파(RSI 무시)" : rs.mode === "wide" ? ` · RSI 넓게 롱 ${WIDE_RSI.rsiLongMin}~${WIDE_RSI.rsiLongMax}/숏 ${WIDE_RSI.rsiShortMin}~${WIDE_RSI.rsiShortMax}` : rs.mode === "narrow" ? " · RSI 좁게(비교군)" : " · 횡보 완화(RSI 38/62·BB 0.5%)";
  return {
    name: `[${st.s}·${tr.k}·${fl.k}${tag}]`,
    cfg, grp: st.grp, strat: st.k, tier: tr.k, filt: fl.k, mx: i,
    detail: `${st.label} · 손익 ${tr.k} · 필터 ${fl.k} · ${lev}x · 비중 ${marginPct}%${rsiNote}`,
  };
}
/** 기본형 10명 — 각 전략의 타이트·중단기 + 기본 필터 */
function matrixKeepBase(i) {
  const t = Math.floor(i / 4) % 5, f = i % 4;
  return f === 0 && (t === 0 || t === 1);
}

/** v6 라이브 G1 완화 — 비교군(기본형·중단기·거래량 1.5x·사용자 봇)만 기존 제약 유지.
    일반 G1 봇은 RSI 개방(25~72/28~75)·volMin 0.3·횡보 38/62·BB 0.5%·일부 순수돌파로 완화.
    거래 기록은 건드리지 않는다(설정만 1회 변경). */
const TIER_IDX = { "타이트": 0, "중단기": 1, "여유": 2, "스윙": 3, "ATR": 4 };
function relaxG1For(bot) {
  if (!bot || bot.bankrupt) return false;
  const cfg = bot.cfg || {};
  const strat = bot.strat || "";
  const isRange = strat === "range";
  if (!NARROW_RSI[strat] && !isRange) return false;                        // 사용자 봇·고배·미분류 제외
  if (isRange ? cfg.strategyMode !== "range" : !(cfg.strategyMode === "trend" || cfg.strategyMode === "auto")) return false;
  const comparison = !!(bot.keepBase || bot.tier === "중단기" || bot.filt === "거래량");
  if (comparison) return false;                                            // 비교군은 기존 제약 그대로
  let ch = false;
  const set = (k, v) => { if (cfg[k] !== v) { cfg[k] = v; ch = true; } };
  if (isRange) {
    set("rangeRsiLo", 38); set("rangeRsiHi", 62); set("bbTolPct", 0.5); set("volMin", 0.3);
    return ch;
  }
  for (const k of Object.keys(WIDE_RSI)) set(k, WIDE_RSI[k]);
  set("volMin", 0.3);
  const nr = g1NoRsi(strat, TIER_IDX[bot.tier] != null ? TIER_IDX[bot.tier] : -1);
  if (!!cfg.noRsi !== nr) { cfg.noRsi = nr; ch = true; }
  return ch;
}

/* ---------------- v6.2 제약 해제: 일일 정지 · 파산 기준 ---------------- */
/** 일일 -4% 당일 정지 해제 — dayStopPct 100(사실상 무제한)으로 바꾸고 당일 정지 상태를 즉시 푼다. */
function relaxDayStopFor(bot) {
  if (!bot || bot.bankrupt) return false;
  if (!bot.cfg || typeof bot.cfg !== "object") bot.cfg = { ...DEF_CFG };
  let ch = false;
  if (Number(bot.cfg.dayStopPct) !== 100) { bot.cfg.dayStopPct = 100; ch = true; }
  if (bot.dayStop) {
    bot.dayStop = false; ch = true;
    log(bot, "risk", "🔓 일일 손실 한도 정지 해제 · dayStopPct 100%(사실상 무제한) → 신규 진입 재개 (-10% 파산 퇴출도 폐지)");
  }
  return ch;
}
/** 예전 -10% 기준으로 파산 처리된 봇 복구 — 총 자산이 완전 깡통 기준을 넘으면 bankrupt:false·가동 재개 */
function restoreWipedBot(bot, price) {  if (!bot || !bot.bankrupt) return false;
  const eq = equityOf(bot, price);
  if (!(eq > BANKRUPT_EQ)) return false;
  bot.bankrupt = false; bot.bankruptAt = 0; bot.enabled = true; bot.deathLogged = true;
  log(bot, "risk", `♻️ 퇴출 해제 · 총 자산 ${fmt(eq)}원 > 1,500만 원 기준 · 가동 재개`);
  return true;
}

/* ---------------- v6.3 배팅 비중·레버 상향 ---------------- */
/** 일반 봇 = 비중 20~35%·레버 5~10x (상향만, 사용자가 더 크게 잡은 값은 그대로) /
    고배 단타 = 20x→20% … 100x→10% 밴드로 재설정 */
function boostSizingFor(bot) {
  if (!bot || !bot.cfg || typeof bot.cfg !== "object" || bot.bankrupt) return false;
  if (isHighLev(bot)) return false;          // v7.5 — 고배 75의 비중·레버는 전용 프로파일이 관리한다
  const c = bot.cfg;
  let ch = false;
  const h = (bot.tag === "highlev" || (bot.id || "").startsWith("HL")) ? HIGHLEV.find((x) => x.id === bot.id) : null;
  if (h) {
    if (Number(c.marginPct) !== h.marginPct) { c.marginPct = h.marginPct; ch = true; }
    if (Number(c.lev) !== h.lev) { c.lev = h.lev; ch = true; }
    return ch;
  }
  let hv = 7;
  const sid = String(bot.id || "x");
  for (let i = 0; i < sid.length; i++) hv = (hv * 31 + sid.charCodeAt(i)) % 997;
  const mp = Number(c.marginPct) || 0;
  if (mp < SZ_MARGIN_MIN) { c.marginPct = SZ_MARGIN_MIN + (hv % 4) * 5; ch = true; }     // 20/25/30/35%
  const lev = Number(c.lev) || 0;
  if (lev < SZ_LEV_MIN) { c.lev = SZ_LEV_MIN + (hv % (SZ_LEV_MAX - SZ_LEV_MIN + 1)); ch = true; }   // 5~10x
  return ch;
}

/* ---------------- v5.1 전문 고배 단타 10명 (20~100x) ---------------- */
const HIGHLEV = [
  { id: "HL020", lev: 20, label: "스캘핑", marginPct: 20, sl: 0.45, tp1: 0.7, tp2: 1.3, trail: 0.35, ema: [5, 20], sweep: false, adx: 0, spike: false, fund: false },
  { id: "HL025", lev: 25, label: "스윕", marginPct: 19, sl: 0.42, tp1: 0.65, tp2: 1.25, trail: 0.32, ema: [5, 20], sweep: true, adx: 20, spike: false, fund: false },
  { id: "HL030", lev: 30, label: "ADX", marginPct: 18, sl: 0.4, tp1: 0.6, tp2: 1.2, trail: 0.3, ema: [5, 20], sweep: false, adx: 25, spike: true, fund: false },
  { id: "HL040", lev: 40, label: "스캘핑", marginPct: 17, sl: 0.38, tp1: 0.58, tp2: 1.15, trail: 0.3, ema: [5, 20], sweep: false, adx: 20, spike: false, fund: false },
  { id: "HL050", lev: 50, label: "스윕", marginPct: 15, sl: 0.35, tp1: 0.55, tp2: 1.1, trail: 0.28, ema: [5, 20], sweep: true, adx: 0, spike: true, fund: true },
  { id: "HL060", lev: 60, label: "ADX", marginPct: 14, sl: 0.33, tp1: 0.52, tp2: 1.05, trail: 0.26, ema: [5, 20], sweep: false, adx: 22, spike: false, fund: false },
  { id: "HL075", lev: 75, label: "초단타", marginPct: 12, sl: 0.3, tp1: 0.48, tp2: 1.0, trail: 0.24, ema: [5, 20], sweep: false, adx: 20, spike: false, fund: true },
  { id: "HL080", lev: 80, label: "스윕", marginPct: 11, sl: 0.29, tp1: 0.46, tp2: 0.95, trail: 0.23, ema: [5, 20], sweep: true, adx: 20, spike: false, fund: true },
  { id: "HL090", lev: 90, label: "ADX", marginPct: 11, sl: 0.27, tp1: 0.44, tp2: 0.9, trail: 0.22, ema: [5, 20], sweep: false, adx: 25, spike: true, fund: true },
  { id: "HL100", lev: 100, label: "초단타", marginPct: 10, sl: 0.25, tp1: 0.4, tp2: 0.8, trail: 0.2, ema: [5, 20], sweep: false, adx: 20, spike: true, fund: true },
];
function highlevCfg(h) {
  return {
    lev: h.lev, marginPct: h.marginPct, sl: h.sl, tp1: h.tp1, tp2: h.tp2,
    trailPct: h.trail, strategyMode: "trend", emaFast: h.ema[0], emaSlow: h.ema[1],
    cooldownMin: 0, volMin: 0.4, dayStopPct: 100,
    sweepMode: !!h.sweep, adxMin: h.adx || 0, spikeGuard: !!h.spike, fundingFilter: !!h.fund,
    rsiLongMin: 45, rsiLongMax: 72, rsiShortMin: 28, rsiShortMax: 55,
    atrMode: false, htfFilter: false, feePct: 0.05, autoEvolve: true,
  };
}
/* ---------------- v7.5 고배 승률 특화 75명 프로파일 ---------------- */
const HL_SETUP_TAG = { sweep: "스윕", pullback: "눌림", adx: "ADX", rsi: "RSI", nonrsi: "돌파" };
/** 고배 5가지 타점별 RSI 밴드 — volMin 0·쿨타임 0·1h역행 해제 상태에서도 방향은 지킨다 */
const HL_SETUP_RSI = {
  sweep: { rsiLongMin: 32, rsiLongMax: 72, rsiShortMin: 28, rsiShortMax: 68 },     // 유동성 스윕 반전
  pullback: { rsiLongMin: 40, rsiLongMax: 68, rsiShortMin: 32, rsiShortMax: 60 },  // 5m 눌림
  adx: { rsiLongMin: 35, rsiLongMax: 75, rsiShortMin: 25, rsiShortMax: 65 },       // ADX 추세
  rsi: { rsiLongMin: 25, rsiLongMax: 40, rsiShortMin: 60, rsiShortMax: 78 },       // RSI 극단 역추세
  nonrsi: { rsiLongMin: 25, rsiLongMax: 75, rsiShortMin: 25, rsiShortMax: 75 },    // Non-RSI 순수돌파
};
/** 고배 프로파일 cfg — 진입 제약 완전 해제(volMin 0·급변쟄 off·쿨타임 0·1h역행 off) +
 *  승률 특화 TP1(0.3~0.6% 변주) · v7.6 TP1 도달 시 100% 전량 익절 · guardSL 청산 보호 유지 */
/** 조별 배팅 비중 — A 98% · B clamp(1400/lev, 20, 98) · C clamp(1100/lev, 15, 70) */
function hlGroupMargin(group, lev) {
  const L = Math.max(1, Number(lev) || 1);
  if (group === "B") return Math.max(20, Math.min(98, Math.round(HL_B_RISK / L)));
  if (group === "C") return Math.max(15, Math.min(70, Math.round(HL_C_RISK / L)));
  return HL_A_MARGIN;
}
/** 봇의 조 판별 — 저장 필드 우선, 없으면 cfg 성향(ATR 손절/비중)으로 역산 */
function hlGroupOf(x) {
  if (!x) return "A";
  if (x.hlGroup === "S" || x.hg === "S" || isSq(x)) return "S";   // v7.13 S조
  if (HL_GROUPS.includes(x.hlGroup)) return x.hlGroup;
  const c = x.cfg || x;
  if (Number(c && c.slAtrMult) > 0) return "C";
  if (Number(c && c.marginPct) > 0 && Number(c.marginPct) < 90) return "B";
  return "A";
}
function highlev75Cfg(lev, setup, v, group) {
  const n = Math.abs(Math.floor(Number(v) || 0));
  const pick = (arr) => arr[n % arr.length];
  const g = HL_GROUPS.includes(group) ? group : "A";
  const tp1 = pick([0.3, 0.35, 0.4, 0.45, 0.5, 0.6]);
  const tp2 = Math.round((tp1 + pick([0.5, 0.7, 0.9])) * 100) / 100;
  const sl = pick([0.25, 0.3, 0.35, 0.4, 0.45]);
  const frac = HL_TP1_FULL;                    // v7.6 — TP1 도달 시 100% 전량 익절
  const rsi = HL_SETUP_RSI[setup] || HL_SETUP_RSI.pullback;
  const c = {
    ...DEF_CFG,
    lev: Math.max(20, Math.min(70, Number(lev) || 30)), marginPct: hlGroupMargin(g, lev),
    tp1, tp2, sl, tp1Frac: frac, trailPct: 0, slAtrMult: 0,
    strategyMode: "trend", emaFast: setup === "pullback" ? 5 : 20, emaSlow: setup === "pullback" ? 20 : 60,
    cooldownMin: 0, volMin: 0, spikeGuard: false, htfFilter: false, dayStopPct: 100, feePct: 0.05,
    autoEvolve: true, atrMode: false, atrSlMult: 1.2, fundingFilter: false,
    sweepMode: setup === "sweep", adxMin: setup === "adx" ? 22 : 0, noRsi: setup === "nonrsi",
    rangeRsiLo: 35, rangeRsiHi: 65, bbTolPct: 0.1,
    ...rsi,
  };
  if (g === "C") { c.slAtrMult = HL_C_ATR_MULT; c.sl = 0.7; }   // 손절폭은 진입 시점 1.2×ATR(0.5~1.0% 클램프)
  return c;
}
/** 75명 안에서 레버(20·30·40·50·60·70x)와 타점(5종)을 고르게 도는 프로파일 */
function hl75Profile(i, group) {
  const k = ((Math.floor(Number(i) || 0) % 30) + 30) % 30;
  const lev = HL_LEVS[k % HL_LEVS.length];
  const setup = HL_SETUPS[Math.floor(k / HL_LEVS.length) % HL_SETUPS.length];
  const g = HL_GROUPS.includes(group) ? group : "A";
  return { i: k, lev, setup, label: HL_SETUP_TAG[setup], group: g, cfg: highlev75Cfg(lev, setup, k, g), name: `[고배${lev}x·${HL_SETUP_TAG[setup]}]` };
}
/** cfg → 타점 이름(보존 봇·부모 뼈대 판별) */
function hlSetupOf(cfg) {
  const c = cfg || {};
  if (c.noRsi) return "nonrsi";
  if (c.sweepMode) return "sweep";
  if (Number(c.adxMin) > 0) return "adx";
  if (Number(c.rsiLongMax) <= 45) return "rsi";
  return "pullback";
}
/* ---------------- 🛡 v7.13 S조 ---------------- */
function isSq(x) {
  if (!x) return false;
  if (Number(x.sq) > 0) return true;
  if (x.cfg && x.cfg.sqSetup) return true;
  if (x.qs) return true;
  return String(x.name || x.n || "").startsWith(SQ_NAME_PREFIX);
}
/** 재편·변주·부모 선정에서 건드리지 않는 실험 슬롯(오답테스트·S조) */
function isProtectedHl(x) { return isWrongTest(x) || isSq(x) || isBeast(x); }   // 🦁 v8.0 야수도 재편·정리에서 보호
function sqDef(i) { const n = ((Math.floor(Number(i) || 1) - 1) % SQ_N + SQ_N) % SQ_N; return SQ_DEFS[n]; }
function sqName(i) { const d = sqDef(i); return `[S조${d.i}·${d.label}${d.lev}x]`; }
function sqCfg(i) {
  const d = sqDef(i);
  const c = {
    ...DEF_CFG,
    lev: d.lev, marginPct: FULL_SEED_PCT, riskPct: d.risk, feePct: 0.05, makerFeePct: SQ_MAKER_FEE,
    tp1: 0.8, tp2: 1.8, sl: 0.5, tp1Frac: 0.6, trailPct: 0, trailAtrMult: 0.5, slAtrMult: 0, atrMode: false,
    strategyMode: "trend", emaFast: 20, emaSlow: 60, cooldownMin: 5, dayStopPct: 3, autoEvolve: false,
    volMin: 1.0, spikeGuard: true, fundingFilter: true, htfFilter: true, adxMin: 20, sweepMode: false, noRsi: false,
    rsiLongMin: 40, rsiLongMax: 55, rsiShortMin: 45, rsiShortMax: 60, rangeRsiLo: 32, rangeRsiHi: 68, bbTolPct: 0.05,
    sqSetup: d.key, sqIdx: d.i, sqVer: SQ_VER, sqTp1R: 1.0, sqTp2R: 2.2, beBuf: SQ_BE_BUF,
  };
  if (d.key === "sweep") { c.tp1Frac = 0.7; c.adxMin = 0; c.volMin = 1.2; }
  if (d.key === "meanrev") { c.tp1Frac = 1; c.htfFilter = false; c.adxMin = 0; c.volMin = 0.8; c.trailAtrMult = 0; c.strategyMode = "range"; }
  return c;
}
function sqConforms(cfg) {
  const c = cfg || {};
  const d = SQ_DEFS.find((x) => x.i === Number(c.sqIdx));
  return !!d && c.sqSetup === d.key && Number(c.sqVer) === SQ_VER && Number(c.lev) === d.lev && Number(c.riskPct) === d.risk;
}
/** S조 타점 신호 — 방향만 낸다(차단은 sqGate·runBot 공통 필터) */
function sqSignal(cfg, ind, trend, price) {
  const s = cfg.sqSetup, r = Number(ind.rsi) || 0, ema20 = Number(ind.ema20) || 0;
  if (s === "trendpb") {
    if (!(ema20 > 0 && price > 0)) return null;
    if (trend === "up" && r >= cfg.rsiLongMin && r <= cfg.rsiLongMax && price <= ema20 * 1.0015) return "long";
    if (trend === "down" && r >= cfg.rsiShortMin && r <= cfg.rsiShortMax && price >= ema20 * 0.9985) return "short";
    return null;
  }
  if (s === "sweep") return ind.sweep || null;
  if (s === "meanrev") {
    const adx = ind.adx == null ? null : Number(ind.adx);
    if (adx == null || adx >= 18) return null;
    const bw = Number(ind.bbWidthPct) || 0;
    if (!(bw > 0 && bw <= 1.2)) return null;
    const tol = (Number(cfg.bbTolPct) || 0.05) / 100;
    if (ind.bbLower && price <= ind.bbLower * (1 + tol) && r <= Number(cfg.rangeRsiLo)) return "long";
    if (ind.bbUpper && price >= ind.bbUpper * (1 - tol) && r >= Number(cfg.rangeRsiHi)) return "short";
    return null;
  }
  return null;
}
/** S조 공통 차단 — 사유 문자열(없으면 null) */
function sqGate(bot, ind, want, now) {
  const cfg = bot.cfg || {};
  if (Number(ind.volRatio) < Number(cfg.volMin || 0)) return `거래량 ${Number(ind.volRatio).toFixed(2)}x < ${cfg.volMin}x`;
  const ex = ind.exchange;
  if (ex && !ex.stale && ex.rank != null) {
    const rk = Number(ex.rank);
    if (want === "long" && rk >= SQ_CROWD_HI) return `거래소 롱 쏠림 상위 ${Math.round(100 - rk)}% (rank ${rk})`;
    if (want === "short" && rk <= SQ_CROWD_LO) return `거래소 숏 쏠림 상위 ${Math.round(rk)}% (rank ${rk})`;
  }
  const tr = Array.isArray(bot.trades) ? bot.trades : [];
  if (tr.length >= SQ_LOSS_STREAK) {
    const tail = tr.slice(-SQ_LOSS_STREAK);
    const lastExit = Number(tail[tail.length - 1].exitTs) || 0;
    if (tail.every((t) => Number(t.pnl) <= 0) && now - lastExit < SQ_PAUSE_MS) {
      return `${SQ_LOSS_STREAK}연패 휴식 (${Math.ceil((SQ_PAUSE_MS - (now - lastExit)) / 60000)}분 남음)`;
    }
  }
  return null;
}
/** S조 진입 시점 TP/SL(%) — 손절은 구조(꼬리·밴드폭·ATR)에서, 익절은 손절폭의 R배수(최소폭 보장) */
function sqTPSL(cfg, ind, price, side) {
  const cl = (v, lo, hi) => Math.round(Math.min(hi, Math.max(lo, Number(v) || 0)) * 100) / 100;
  const atr = Number(ind.atrPct) || 0;
  let sl;
  if (cfg.sqSetup === "sweep" && price > 0) {
    const ext = side === "long" ? Number(ind.lastL) : Number(ind.lastH);
    sl = ext > 0 ? cl((Math.abs(price - ext) / price) * 100 + 0.05, 0.3, 1.0) : cl(atr, 0.35, 0.8);
  } else if (cfg.sqSetup === "meanrev") {
    sl = cl((Number(ind.bbWidthPct) || 0) * 0.6, 0.3, 0.8);
  } else sl = cl(atr, 0.35, 0.8);
  let tp1, tp2;
  if (cfg.sqSetup === "meanrev" && Number(ind.bbMid) > 0 && price > 0) {
    tp1 = cl((Math.abs(Number(ind.bbMid) - price) / price) * 100, SQ_MR_TP1_MIN, 1.2);
    tp2 = Math.round((tp1 + 0.4) * 100) / 100;
  } else {
    tp1 = Math.max(SQ_TP1_MIN, Math.round(sl * (Number(cfg.sqTp1R) || 1) * 100) / 100);
    tp2 = Math.max(Math.round((tp1 + 0.3) * 100) / 100, Math.round(sl * (Number(cfg.sqTp2R) || 2.2) * 100) / 100);
  }
  return { tp1, tp2, sl, atr: true };
}

/** v7.7 오답테스트 봇 판별 — 저장 필드(wt)·cfg 표식·이름 어느 것으로도 인식한다(인덱스 요약은 이름으로) */
/* ================= 🦁 v8.0 야 수 리 그 (Beast League) =================
   300~1,000배 성장을 노리는 초고손익비 리그 — 정예·고배·S조와 별도 규칙으로 돈다.
   · 다단 불타기(Pyramiding): 미실현 수익(UPnL)의 60~80%를 추가 증거금으로 재투입, 최대 3~4단
   · TP(익절 천장) 삭제 — 고정 TP1/TP2로 자르지 않고 트레일링 스탑으로만 전량 청산
   · 1분봉 고/저가로 장중 SL·트레일 터치를 정밀 판정(같은 구간 동시 터치면 SL 우선)
   · 수급(OKX 롱/숏 비율·OI·펀딩비) + 유동성 스윕 + 거래량 폭발 + 추세 정렬 = 야수형 타점 5종
   · 승률로 자르지 않는다 — 총자산 1,000만 원 이하(또는 청산)일 때만 퇴출, 후계자는 수익률·PF 상위 봇
*/
var BEAST_VER = 1;
var BEAST_N = 25;
var BEAST_NAME_PREFIX = "[야수";
var BEAST_EVICT_EQ = 1e7;
var BEAST_MAX_STAGES = 4;
var BEAST_SETUPS = [
  { key: "squeeze", label: "스퀴즈돌파" },
  { key: "oisweep", label: "OI스윕반전" },
  { key: "flowfade", label: "수급역행" },
  { key: "volbreak", label: "거래량폭발" },
  { key: "fundrev", label: "펀딩반전" }
];
var BEAST_LEV_SET = [15, 20, 25, 30, 18];
var BEAST_STAGE_SET = [
  [1.2, 2.5, 4.5],
  [1.0, 2.0, 3.5, 5.5],
  [1.4, 3.0, 5.0],
  [1.1, 2.2, 4.0],
  [1.5, 3.2, 5.5, 8.0]
];
var BEAST_PYR_SET = [0.7, 0.65, 0.75, 0.8, 0.6];
var BEAST_ACT_SET = [1.5, 1.8, 2.2, 1.4, 2.0];
var BEAST_TRAIL_SET = [0.9, 1.2, 1.5, 1.0, 1.8];
var BEAST_ATR_SET = [0, 0, 1.2, 0, 1.5];
var BEAST_MARGIN_SET = [30, 25, 35, 40, 20];
var BEAST_SL_ATR = { squeeze: 1.6, oisweep: 1.1, flowfade: 1.3, volbreak: 1.5, fundrev: 1.2 };
var BEAST_SETUP_LABEL = { squeeze: "스퀴즈돌파", oisweep: "OI스윕반전", flowfade: "수급역행", volbreak: "거래량폭발", fundrev: "펀딩반전" };
/* ================= 🦁 v8.5 — P1 · P2 야수 패치 =================
 * P1 청산 2단화 — 손절거리 1R 도달 시 일부 익절 + 본절 잠금 + 짧은 트레일(큰 승의 꼬리는 남긴다)
 * P2 진입 게이트 — 과열 거래량·중립 RSI·1h 역행·같은 방향 동시 진입 상한
 * A/B 대조군(cfg.beastNoR1 = 1)은 두 패치를 모두 건너뛰고 v8.4 규칙 그대로 달린다.
 * 각 스위치를 false로 되돌리면 즉시 v8.4 동작(저장된 p.r1Done 필드는 다음 청산 때 자연 소멸).
 */
var BEAST_R1_ON = true;              // false 한 줄로 P1 전체 롤백
var BEAST_R1_FRAC = 0.3;             // 1R에서 덜어낼 비중 — 0.5는 꼬리를 너무 짤라 0.3
var BEAST_R1_R = 1.0;                // 첫 익절 = 손절 거리의 1.0배
var BEAST_TRAIL_AFTER_R1 = 0.4;      // 1R 익절 뒤 트레일 활성(손절거리 대비)
var BEAST_GIVE_AFTER_R1 = 0.8;       // 1R 익절 뒤 되돌림 허용(손절거리 대비)
var BEAST_GATE_ON = true;            // false 한 줄로 P2 전체 롤백
var BEAST_VOL_MAX = 2.2;             // 이 이상 거래량은 소진 구간 — 추격 금지
var BEAST_RSI_MID_LO = 47, BEAST_RSI_MID_HI = 53;   // 중립 RSI(방향 우위 0) 차단 범위
var BEAST_SIDE_CAP = 3;              // 같은 방향 야수 포지션 상한
var BEAST_AB_NUMS = [3, 4, 14, 19];  // 🧪 A/B 대조군 — 이 번호 야수는 P1·P2 제외(v8.4 규칙)
/* ================= 🛠 v8.5.2 — OI스윕반전 패치 A·B·C =================
 * 진단(work/apex-oisweep-diag.md): ① OI 급감 뒤 봉 상단에서 롱 = 숏커버 반등 소진 지점 매수 · 5m/1h 추세 무시
 *                              ② 손절 0.6% 고정이 신호 봉 한 개 폭과 겹쳐 구조 안쪽에 놓임
 *                              ③ 한 크론에서 4계좌가 같은 신호에 동시 진입 → 상한 3이 새지 않음
 * 모든 스위치를 0으로 되돌리면 v8.5.1 동작 그대로(저장 데이터·계좌는 건드리지 않는다).
 */
var BEAST_OI_ALIGN = 1;              // 패치 A — OI스윕 진입을 '추세 정렬 + 봉 극단'으로 교정(0 = v8.5.1 규칙)
var BEAST_OI_POS_LOW = 0.45;         // 롱은 신호 봉 하단 45% 안쪽(눌림)에서만
var BEAST_OI_POS_HIGH = 0.55;        // 숏은 신호 봉 상단 55% 위(반등 소진)에서만
var BEAST_OI_STRUCT = 1;             // 패치 B — OI스윕 손절을 신호 봉 구조 밖으로(0 = ATR 손절만)
var BEAST_STRUCT_SL_BUF = 0.25;      // 구조 손절 여유 = 0.25 × ATR(봉 꼬리 밖)
var BEAST_STRUCT_SL_MIN = 0.6, BEAST_STRUCT_SL_MAX = 1.4;   // 구조 손절 하한·상한(%)
var BEAST_OI_RISK_PCT = 2.4;         // 패치 B 세트 — OI스윕 1회 손실 = 총자산의 2.4%(증거금 역산, 0 = 기존 비중) · v8.5.3 1.2%에서 2배 상향
var BEAST_OI_SYNC_CAP = 1;           // 패치 C — 한 크론 안에서도 같은 방향 동시 진입 상한을 지킨다
function beastAB(cfg) { return Number(cfg && cfg.beastNoR1) > 0; }
function beastDef(i) {
  const n = (Math.floor(Number(i) || 1) - 1) % BEAST_N + BEAST_N;
  const k = ((n % BEAST_N) + BEAST_N) % BEAST_N;
  const v = k % 5, s = Math.floor(k / 5) % BEAST_SETUPS.length;
  const setup = BEAST_SETUPS[s];
  return {
    i: k + 1,
    key: setup.key,
    label: setup.label,
    ver: BEAST_VER,
    lev: BEAST_LEV_SET[v],
    stages: BEAST_STAGE_SET[v].slice(),
    pyrFrac: BEAST_PYR_SET[v],
    trailAct: BEAST_ACT_SET[v],
    trailPct: BEAST_TRAIL_SET[v],
    atrTrail: BEAST_ATR_SET[v],
    marginPct: BEAST_MARGIN_SET[v],
    slAtr: BEAST_SL_ATR[setup.key] || 1.3
  };
}
/* 🦁 v8.5 — 야수 판정은 **cfg.beastSetup** 하나로 한다. 이름 접두어나 bot.beast 번호만으로 세면
   설정을 복사당한 사용자 봇(`default`)이 야수 집계·야수 슬롯 후보로 끌려 들어간다. */
function isBeast(x) {
  if (!x) return false;
  if (x.cfg && x.cfg.beastSetup) return true;
  if (x.bf === 1) return true;                       // 인덱스 요약 표식
  return false;
}
function beastName(i) {
  const d = beastDef(i);
  return `[야수${d.i}·${d.label}${d.lev}x]`;
}
function beastCfg(i) {
  const d = beastDef(i);
  return {
    ...DEF_CFG,
    lev: d.lev,
    marginPct: d.marginPct,
    tp1: 999,
    tp2: 999,
    sl: 1.2,
    tp1Frac: 1,
    feePct: 0.05,
    makerFeePct: 0.02,
    trailPct: 0,
    trailAtrMult: 0,
    slAtrMult: 0,
    cooldownMin: 3,
    dayStopPct: 100,
    autoEvolve: false,
    strategyMode: "trend",
    emaFast: 20,
    emaSlow: 60,
    volMin: 1,
    rsiLongMin: 0,
    rsiLongMax: 100,
    rsiShortMin: 0,
    rsiShortMax: 100,
    htfFilter: false,
    atrMode: false,
    spikeGuard: false,
    adxMin: 0,
    sweepMode: false,
    fundingFilter: false,
    noRsi: false,
    beastSetup: d.key,
    beastIdx: d.i,
    beastVer: BEAST_VER,
    beastStage: d.stages,
    beastPyr: d.pyrFrac,
    beastTrailAct: d.trailAct,
    beastTrail: d.trailPct,
    beastAtrTrail: d.atrTrail,
    beastSlAtr: d.slAtr
  };
}
function beastConforms(cfg) {
  const c = cfg || {};
  if (!c.beastSetup || Number(c.beastVer) !== BEAST_VER) return false;
  const d = beastDef(c.beastIdx);
  return c.beastSetup === d.key && Number(c.lev) === d.lev && Number(c.beastIdx) === d.i;
}
/* 수급·추세 기반 야수형 타점 5종 — 봇마다 하나씩 맡는다 */
function beastSignal(cfg, ind, trend, price) {
  if (!(Number(price) > 0)) return null;
  const s = cfg.beastSetup;
  const r = Number(ind.rsi) || 0;
  const vol = Number(ind.volRatio) || 0;
  const bw = Number(ind.bbWidthPct) || 0;
  const adx = ind.adx == null ? null : Number(ind.adx);
  const ex = ind.exchange || {};
  const rank = ex && ex.rank != null ? Number(ex.rank) : null;
  const oi1 = ex && ex.oi1hPct != null ? Number(ex.oi1hPct) : null;
  const rate = Number(ind.fundingRate) || 0;
  if (s === "squeeze") {
    if (!(bw > 0 && bw <= 1.6) || vol < 1.2) return null;   // v8.0b — 실제 5분봉 볼밴 폭(1~3%)에 맞춰 1.6%·1.2x
    if (trend === "up" && r >= 45) return "long";
    if (trend === "down" && r <= 55) return "short";
    return null;
  }
  if (s === "oisweep") {
    if (ind.sweep) return ind.sweep;
    /* 🛠 v8.5.2 패치 A — OI 급감은 디레버리싱 신호다. "OI 급감 + 봉 위쪽 롱"은 숏커버 반등의 꼭대기를
       사는 자리였고(실측 4건 pos 0.69~0.94 · 5m·1h 전부 down · 최대 유리 0.00~0.55%), 이긴 1건은
       반대로 '추세 정렬 + 봉 극단 돌파'였다. 그래서 롱은 상승추세 + 봉 하단(눌림), 숏은 하락추세 +
       봉 상단(반등 소진)일 때만 낸다. 1h 역행이면 아예 내지 않는다(P2 게이트가 이 타점만 예외로 둔 자리를 메움). */
    if (BEAST_OI_ALIGN) {
      if (oi1 != null && oi1 <= -0.6) {
        const o = Number(ind.lastO), h = Number(ind.lastH), l = Number(ind.lastL);
        if (o > 0 && h > l) {
          const pos = (price - l) / (h - l);
          const t1 = ind.htfTrend && ind.htfTrend.trend;
          const htfOk = (dir) => !t1 || t1 === "flat" || t1 !== (dir === "long" ? "down" : "up");
          if (trend === "up" && pos <= BEAST_OI_POS_LOW && vol >= 1.1 && htfOk("long")) return "long";
          if (trend === "down" && pos >= BEAST_OI_POS_HIGH && vol >= 1.1 && htfOk("short")) return "short";
        }
      }
      return null;
    }
    if (oi1 != null && oi1 <= -0.6) {   // v8.5.1 규칙(롤백용 원형)
      const o = Number(ind.lastO), h = Number(ind.lastH), l = Number(ind.lastL);
      if (o > 0 && h > l) {
        const pos = (price - l) / (h - l);
        if (pos >= 0.6 && vol >= 1.1) return "long";
        if (pos <= 0.4 && vol >= 1.1) return "short";
      }
    }
    return null;
  }
  if (s === "flowfade") {
    if (rank == null || vol < 1) return null;
    if (rank >= 80 && trend !== "up") return "short";
    if (rank <= 20 && trend !== "down") return "long";
    return null;
  }
  if (s === "volbreak") {
    if (vol < 1.5 || adx == null || adx < 20) return null;
    if (trend === "up" && r >= 45 && r <= 78) return "long";
    if (trend === "down" && r <= 55 && r >= 22) return "short";
    return null;
  }
  if (s === "fundrev") {
    if (vol < 0.8) return null;
    if (rate >= 0.01 && trend !== "up") return "short";
    if (rate <= -0.01 && trend !== "down") return "long";
    return null;
  }
  return null;
}
function beastGate(bot, ind, want, now, opt) {
  const price = Number(ind.price) || 0;
  if (!(price > 0)) return "가격 없음";
  if (!want) return "방향 없음";
  const cfg = (bot && bot.cfg) || {};
  if (beastAB(cfg)) return null;                 // 🧪 A/B 대조군 — v8.4 규칙 그대로(게이트 없음)
  if (!BEAST_GATE_ON) return null;
  const setup = cfg.beastSetup || "";
  const vol = Number(ind.volRatio) || 0;
  const r = Number(ind.rsi) || 0;
  /* 🧬 P3 — 후계자가 오답 노트에서 물려받은 거래량 문턱(있을 때만 먼저 본다) */
  const vGate = Number(cfg.beastVolGate) || 0;
  if (vGate > 0 && vol < vGate) return `저거래량 ${vol.toFixed(2)}x < ${vGate}x (오답 노트)`;
  /* ① 과열 거래량 — 폭발 뒤 추격은 소진 구간(표본 25건 1승) */
  if (vol >= BEAST_VOL_MAX) return `과열 거래량 ${vol.toFixed(2)}x ≥ ${BEAST_VOL_MAX}x`;
  /* ② 중립 RSI — 방향 우위가 없는 자리. 되돌림형(oisweep/flowfade/fundrev)은 예외 */
  const fade = setup === "oisweep" || setup === "flowfade" || setup === "fundrev";
  if (!fade && r > BEAST_RSI_MID_LO && r < BEAST_RSI_MID_HI) return `중립 RSI ${r.toFixed(1)} (${BEAST_SETUP_LABEL[setup] || setup})`;
  /* ③ 1h 역행 — 추세형(squeeze/volbreak)만. 오답 노트로 htf 게이트를 물려받은 후계자는 되돌림형도 적용 */
  const htf = ind.htfTrend && ind.htfTrend.trend;
  const htfOn = !fade || Number(cfg.beastHtfGate) > 0;
  if (htfOn && htf && htf !== "flat" &&
      ((want === "long" && htf === "down") || (want === "short" && htf === "up"))) return `1h 역행(${htf})`;
  /* ④ 같은 방향 동시 진입 상한 — 13봇이 1~3개 베팅을 나눠 들지 않게 */
  const bo = opt && opt.beastOpen ? opt.beastOpen : null;
  if (bo && Number(bo[want] || 0) >= BEAST_SIDE_CAP) return `같은 방향 포지션 ${Number(bo[want]) || 0}개 (상한 ${BEAST_SIDE_CAP})`;
  return null;
}
/* TP 천장 OFF — 손절선만 ATR로 잡는다(수익은 트레일이 끝낸다) */
function beastTPSL(cfg, ind, price, side) {
  const atr = Number(ind.atrPct) || 0;
  const mult = Number(cfg.beastSlAtr) || 1.3;
  const raw = atr > 0 ? atr * mult : 1.2;
  let sl = Math.round(Math.min(1.8, Math.max(0.6, raw)) * 100) / 100;
  /* 🛠 v8.5.2 패치 B — OI스윕은 ATR 손절(실측 0.24~0.45% → 항상 하한 0.6%)이 신호 봉 한 개 폭(0.23~0.54%)과
     겹쳐 손절선이 방금 만든 봉 안쪽/경계에 놓였다(패자 MAE −1.55/−0.11/−1.60%). 신호 봉 구조(꼬리) 밖으로
     0.25×ATR 더 밀어 두고, ATR 손절보다 좁게는 잡지 않는다(더 먼 쪽 = 바깥쪽). 상한 1.4%는 손실 확대 방지선이다. */
  if (BEAST_OI_STRUCT && cfg && cfg.beastSetup === "oisweep") {
    const px = Number(price) || 0;
    const h = Number(ind.lastH), l = Number(ind.lastL);
    if (px > 0 && h > l) {
      const bufPct = (atr > 0 ? atr : 0.3) * BEAST_STRUCT_SL_BUF;      // ATR% 의 25% = 봉 꼬리 밖 여유(%)
      const d = side === "long"
        ? ((px - l * (1 - bufPct / 100)) / px) * 100                    // 진입가 → 신호 봉 저가 − 여유
        : ((h * (1 + bufPct / 100) - px) / px) * 100;                   // 진입가 → 신호 봉 고가 + 여유
      const struct = Math.max(Number(d) || 0, raw);                     // ATR 손절보다 좁게는 잡지 않는다
      sl = Math.round(Math.min(BEAST_STRUCT_SL_MAX, Math.max(BEAST_STRUCT_SL_MIN, struct)) * 100) / 100;
    }
  }
  return { tp1: 999, tp2: 999, sl, atr: true };
}
function beastPosInit(p, cfg, ind) {
  p.beast = 1;
  p.pyrStage = 0;
  p.pyrMax = Math.min(BEAST_MAX_STAGES, Array.isArray(cfg.beastStage) ? cfg.beastStage.length : 3);
  p.pyrFrac = Number(cfg.beastPyr) || 0.7;
  p.trailAct = Number(cfg.beastTrailAct) || 1.5;
  const at = Number(cfg.beastAtrTrail) || 0;
  const atr = Number(ind.atrPct) || 0;
  p.trailPct = at > 0 && atr > 0 ? Math.round(Math.min(2.4, Math.max(0.8, atr * at)) * 100) / 100 : Number(cfg.beastTrail) || 1.2;
  p.trailOn = 0;
  p.tp1Done = 0;
  p.r1Done = 0;      // 🦁 v8.5 P1 — 1R 부분익절 여부
  p.peakPx = p.entryPx;
  p.firstPx = p.entryPx;
  return p;
}
/* 불타기 — 미실현 수익의 일부를 추가 증거금으로 넣고 평단·수량을 가중 갱신 */
function beastAdd(bot, price, amt, now) {
  const p = bot.pos;
  if (!p || !(price > 0)) return 0;
  price = slipPx(price, p.side, true);   // 🧾 v8.4 — 불타기도 시장가
  const feePct = Number(bot.cfg.feePct) || 0.05;   // 🧾 v8.4 — 테이커
  const margin = capMargin(bot.cash, amt, p.lev, feePct);
  const fee = margin * p.lev * feePct / 100;
  if (!(margin >= 1e4) || margin + fee > bot.cash + 1e-6) return 0;
  const addQty = margin * p.lev / price;
  const qty = p.qty + addQty;
  p.entryPx = qty > 0 ? (p.entryPx * p.qty + price * addQty) / qty : price;
  p.qty = qty;
  p.margin += margin;
  p.initMargin += margin;
  p.entryFee += fee;
  bot.cash -= margin + fee;
  p.legs = (Number(p.legs) || 1) + 1;
  syncPosPrices(p);
  return margin;
}
/* 불타기 뒤 손절선을 본절(1단) 또는 직전 단 기준가 위(2단~)로 끌어올린다 */
function beastLockSl(bot) {
  const p = bot.pos;
  if (!p) return 0;
  const cfg = bot.cfg || {};
  const st = Number(p.pyrStage) || 0;
  if (!st) return p.slPx;
  const dir = p.side === "long" ? 1 : -1;
  const base = Number(p.firstPx) || p.entryPx;
  const stages = Array.isArray(cfg.beastStage) ? cfg.beastStage : [];
  let lockPct = 0;
  if (st >= 2 && stages[st - 2] != null) lockPct = Math.max(0.05, Number(stages[st - 2]) - 0.1);
  const lockPx = base * (1 + dir * lockPct / 100);
  const bePx = p.entryPx * (1 + dir * 0.05 / 100);
  const want = dir > 0 ? Math.max(lockPx, bePx) : Math.min(lockPx, bePx);
  const cur = Number(p.slPx) || 0;
  let next = want;
  if (cur > 0) next = dir > 0 ? Math.max(cur, want) : Math.min(cur, want);
  /* 손절선은 반드시 현재가 안쪽(불리한 쪽)에 있어야 한다 */
  const price = Number(p.markPx) || 0;
  if (price > 0) next = dir > 0 ? Math.min(next, price * 0.9995) : Math.max(next, price * 1.0005);
  p.slPx = Math.round(next * 100) / 100;
  p.tp1Done = 1;
  return p.slPx;
}
/* 야수 포지션 관리 — 불타기 → (유리/불리 극단 반영) → SL 우선 → 트레일 청산. TP는 없다. */
function beastManage(bot, now, ind, evs) {
  const p = bot.pos, cfg = bot.cfg || {};
  if (!p) return null;
  const ev = evs || [];
  const price = Number(ind.price) || 0;
  if (!(price > 0)) return null;
  const dir = p.side === "long" ? 1 : -1;
  if (!(Number(p.firstPx) > 0)) p.firstPx = p.entryPx;
  if (!(Number(p.peakPx) > 0)) p.peakPx = p.entryPx;
  const m1 = ind.m1 || null;
  const hi = m1 && Number(m1.hi) > 0 ? Math.max(price, Number(m1.hi)) : price;
  const lo = m1 && Number(m1.lo) > 0 ? Math.min(price, Number(m1.lo)) : price;
  const fav = dir > 0 ? hi : lo;
  const adv = dir > 0 ? lo : hi;
  p.markPx = price;
  /* 고점은 절대가로 추적한다(불타기로 평단이 올라가도 흔들리지 않게) */
  p.peakPx = dir > 0 ? Math.max(Number(p.peakPx) || fav, fav) : Math.min(Number(p.peakPx) || fav, fav);
  const firstPct = (x) => (Number(x) - p.firstPx) / p.firstPx * 100 * dir;
  const entryPct = (x) => (Number(x) - p.entryPx) / p.entryPx * 100 * dir;
  p.peakPct = Math.round(entryPct(p.peakPx) * 100) / 100;
  /* ① 다단 불타기 — 첫 진입가 기준 단계별 기준 도달 시마다 UPnL 일부 재투입 */
  const stages = Array.isArray(cfg.beastStage) ? cfg.beastStage : [];
  const maxSt = Math.min(BEAST_MAX_STAGES, stages.length);
  let guard = 0;
  while ((Number(p.pyrStage) || 0) < maxSt && guard++ < BEAST_MAX_STAGES) {
    const nextStage = (Number(p.pyrStage) || 0) + 1;
    if (firstPct(price) < Number(stages[nextStage - 1])) break;
    const upnl = p.qty * (price - p.entryPx) * dir;
    const amt = Math.max(0, upnl) * (Number(p.pyrFrac) || 0.7);
    const added = amt > 0 ? beastAdd(bot, price, amt, now) : 0;
    if (!(added > 0)) break;
    p.pyrStage = nextStage;
    beastLockSl(bot);
    p.peakPct = Math.round(entryPct(p.peakPx) * 100) / 100;
    log(bot, "entry", `🔥 ${nextStage}단 불타기 @ ${fmt(price)} · 미실현 ${fmt(Math.max(0, upnl))}원의 ${Math.round((Number(p.pyrFrac) || 0.7) * 100)}% ${fmt(added)}원 재투입 · 증거금 ${fmt(p.margin)}원 · 평단 ${fmt(p.entryPx)} · SL ${Math.round(p.slPx * 100) / 100}`);
    ev.push({ ts: now, id: bot.id, n: bot.name, type: "entry", side: p.side, px: Math.round(price * 100) / 100, lev: p.lev, leg: p.legs, stage: nextStage, msg: `🔥 ${nextStage}단 불타기 · 재투입 ${fmt(added)}원` });
  }
  /* ② 정밀 판정 — 고점(절대가) 대비 되돌림 · 같은 구간에서 SL과 트레일이 겹치면 SL 우선 */
  const slPx = Number(p.slPx) || 0;
  const slHit = slPx > 0 && (dir > 0 ? adv <= slPx : adv >= slPx);
  const peakPx = Number(p.peakPx) || price;
  const drop = peakPx > 0 ? Math.abs(peakPx - adv) / peakPx * 100 : 0;
  const lqPx = liqPriceOf(p);
  const lqHit = lqPx && (dir > 0 ? adv <= lqPx : adv >= lqPx);
  if (lqHit) {
    liquidatePosition(bot, now, lqPx, ev);
    return "LIQ";
  }
  if (slHit) {
    const reason = p.tp1Done ? "BE" : "SL";
    finishTrade(bot, now, slPx, reason, ev);
    log(bot, "risk", `🩸 ${reason === "BE" ? "잠금 손절(본절 위)" : "손절"} @ ${fmt(slPx)} · 불타기 ${Number(p.pyrStage) || 0}단 · 고점 ${firstPct(peakPx).toFixed(2)}%`, { reason });
    return reason;
  }
  /* ---- 🦁 v8.5 P1 — 손절거리 1R 도달 시 일부 익절 + 남은 물량 본절 잠금 ----
     손절 도달 전에 익절할 자리가 코드에 없어서 38~40%의 거래가 "1R까지 갔다가 손절"로 끝났다.
     탐지는 1분봉 유리 극단(fav·SL 판정과 같은 기준), 체결은 1R 이상에서 한다. */
  const useR1 = BEAST_R1_ON && !beastAB(cfg);
  const slD = Number(p.s0) > 0 ? Number(p.s0) : (Number(cfg.sl) || 0.6);
  if (useR1 && !p.r1Done && bot.pos && Number(p.qty) > 0) {
    const r1Px = p.firstPx * (1 + (dir * (slD * BEAST_R1_R)) / 100);
    if (dir > 0 ? fav >= r1Px : fav <= r1Px) {
      const fillPx = dir > 0 ? Math.max(price, r1Px) : Math.min(price, r1Px);
      const got = closePortion(bot, fillPx, BEAST_R1_FRAC);
      p.r1Done = 1; p.tp1Done = 1;
      const be = p.side === "long" ? p.entryPx * 1.0005 : p.entryPx * 0.9995;
      p.slPx = p.side === "long" ? Math.max(Number(p.slPx) || 0, be) : Math.min(Number(p.slPx) || 1e12, be);
      log(bot, "exit", `🩹 1R 익절 · ${Math.round(BEAST_R1_FRAC * 100)}% @ ${fmt(fillPx)} (${firstPct(fillPx).toFixed(2)}% = ${(firstPct(fillPx) / slD).toFixed(2)}R · ${got ? fmt(got.pnl) + "원" : "-"}) · 남은 물량 SL 본절 ${Math.round(p.slPx * 100) / 100}`);
      ev.push({ ts: now, id: bot.id, n: bot.name, type: "tp1", side: p.side, px: Math.round(fillPx * 100) / 100, ret: Math.round((got ? got.pnl / Math.max(1, got.margin) : 0) * 10000) / 100, msg: `🩹 1R 익절 ${Math.round(BEAST_R1_FRAC * 100)}%` });
    }
  }
  /* ②-1 트레일 — 1R 익절 뒤에는 활성·되돌림 기준을 손절거리 비율로 짧게 바꾼다(남은 70% 보호) */
  const r1Done = useR1 && !!p.r1Done;
  const actPct = r1Done ? slD * BEAST_TRAIL_AFTER_R1 : Number(p.trailAct);
  const givePct = r1Done ? Math.max(0.2, slD * BEAST_GIVE_AFTER_R1) : (Number(p.trailPct) || 0);
  const trailOn = actPct > 0 && firstPct(peakPx) >= actPct;
  p.trailOn = trailOn ? 1 : 0;
  const trailHit = trailOn && drop >= givePct;
  if (trailHit && bot.pos) {
    finishTrade(bot, now, price, "TRAIL", ev);
    log(bot, "risk", `🎯 트레일링 청산 · 고점 $${fmt(peakPx)} (${firstPct(peakPx).toFixed(2)}%) → 되돌림 ${drop.toFixed(2)}% ≥ ${givePct}% · 불타기 ${Number(p.pyrStage) || 0}단${r1Done ? " · 1R 익절 후 짧은 트레일" : ""}`, { reason: "TRAIL" });
    return "TRAIL";
  }
  return null;
}
function newBeastBot(id, i, now, gen, parent, notes) {
  const d = beastDef(i);
  const cfg = beastCfg(d.i);
  const pName = parent && (parent.name || parent.n) ? String(parent.name || parent.n) : "";
  if (parent && parent.cfg && parent.cfg.beastSetup) {
    /* 부모가 야수면 그 불타기·트레일 곡선을 물려받는다(강한 곡선의 복제) */
    const pc = parent.cfg;
    if (Array.isArray(pc.beastStage) && pc.beastStage.length) cfg.beastStage = pc.beastStage.slice(0, BEAST_MAX_STAGES);
    if (Number(pc.beastPyr) > 0) cfg.beastPyr = Number(pc.beastPyr);
    if (Number(pc.beastTrailAct) > 0) cfg.beastTrailAct = Number(pc.beastTrailAct);
    if (Number(pc.beastTrail) > 0) cfg.beastTrail = Number(pc.beastTrail);
    if (Number(pc.lev) >= 15 && Number(pc.lev) <= 30) cfg.lev = Number(pc.lev);
  } else if (parent) {
    /* 부모가 일반 봇이면 그 성적(PF·수익률)에 맞춰 손절 배수를 조인다 */
    const pf = Number(parent.pf) || 0;
    const ret = Number(parent.retPct) || 0;
    if (pf >= 1.2 && ret > 0) cfg.beastSlAtr = Math.round(Math.max(0.9, Number(cfg.beastSlAtr) - 0.15) * 10) / 10;
    else if (pf < 1) cfg.beastPyr = Math.min(0.85, Math.round((Number(cfg.beastPyr) + 0.05) * 100) / 100);
  }
  /* 🧬 v8.5 P3 — 야수는 일일 세대 진화 대상이 아니라 학습 루프 밖에 있었다(원인은 쌓이는데 자식에게 안 간다).
     후계자에게 죽은 원인 TOP3을 설정으로 옮긴다. highLevLoss은 레버가 아니라 손절폭 쪽으로 매핑(손실을 키우지 않게). */
  let nx = "";
  if (notes) {
    const top = deathTop(notes, 3).map((t) => t.key);
    if (top.includes("lowVolChop")) { cfg.beastVolGate = Math.max(1.2, Number(cfg.beastVolGate) || 0); nx += ` · 저거래량 문턱 ${cfg.beastVolGate}x`; }
    if (top.includes("counterTrend")) { cfg.beastHtfGate = 1; nx += " · 1h 정렬 요구"; }
    if (top.includes("highLevLoss")) { cfg.beastSlAtr = Math.min(2.0, Math.round(((Number(cfg.beastSlAtr) || 1.3) + 0.2) * 10) / 10); nx += ` · SL ${cfg.beastSlAtr}×ATR`; }
  }
  const bot = newBot(id, beastName(d.i).slice(0, 24), "APEX 야수", now, {
    cfg,
    seed: DEF_SEED,
    gen: gen || 1,
    mx: null,
    highlev: true,
    hlGroup: "",
    strat: "beast",
    tier: "야수",
    filt: d.key,
    grp: "highlev",
    tag: "highlev",
    filters: DEF_FILTERS(),
    allocMode: null,
    parent: parent && parent.id ? parent.id : ""
  });
  bot.hlGroup = "";
  bot.beast = d.i;
  bot.beastVer = BEAST_VER;
  bot.parentName = pName;
  bot.enabled = true;
  const stages = cfg.beastStage || d.stages;
  log(bot, "config", `🦁 야수 ${d.i} 투입 · ${d.label} · ${cfg.lev}x · 불타기 ${stages.join("/")}% ×최대 ${stages.length}단 (미실현 ${Math.round((Number(cfg.beastPyr) || 0.7) * 100)}% 재투입) · TP 천장 OFF · 트레일 ${cfg.beastTrailAct}% 활성/${Number(cfg.beastAtrTrail) > 0 ? cfg.beastAtrTrail + "×ATR" : cfg.beastTrail + "%"} · 1,000만 원 이하만 퇴출${pName ? ` · 부모 ${pName}` : ""}${nx ? ` · 🧬 오답 노트 승계:${nx}` : ""}`);
  return bot;
}
/* 후계자 부모 — 수익률·PF 상위 봇에서 고른다 */
function pickBeastParent(idx, excludeId) {
  let best = null, bestScore = -1e12;
  for (const id of (idx && idx.order) || []) {
    const e = idx.sum[id];
    if (!e || e.id === excludeId || e.bk || !e.e) continue;
    const seed = Number(e.s) > 0 ? Number(e.s) : DEF_SEED;
    const ret = (Number(e.pl) || 0) / seed * 100;
    const pf = Math.min(9, Math.max(0, Number(e.pf) || 0));
    const trades = Math.min(80, Number(e.tr) || 0);
    const sc = ret + pf * 3 + trades * 0.15;
    if (sc > bestScore) {
      bestScore = sc;
      best = { id: e.id, name: e.n, n: e.n, cfg: null, pf, retPct: Math.round(ret * 100) / 100, trades };
    }
  }
  return best;
}
function beastSlotId(datas, used) {
  for (let k = 0; k < 200; k++) {
    const id = "B" + Math.random().toString(36).slice(2, 7);
    if (used && used.has(id)) continue;
    let dup = false;
    for (let i = 0; i < SHARDS; i++) if (datas[i] && datas[i].bots && datas[i].bots[id]) dup = true;
    if (!dup) return id;
  }
  return "B" + Date.now().toString(36).slice(-5) + Math.random().toString(36).slice(2, 4);
}
/* POST /league/beast25 — 야수 25명 투입(멱등). 기존 정예·에이스·오답테스트·S조는 건드리지 않는다. */
async function leagueBeast25(idx, now, server) {
  const out = { ok: true, ver: BEAST_VER, created: 0, kept: 0, reset: 0, missing: [], bots: [], total: 0, highlev: 0, beast: 0, replaced: [] };
  const datas = {};
  for (let i = 0; i < SHARDS; i++) datas[i] = await readShard(i);
  const all = [];
  for (let i = 0; i < SHARDS; i++) {
    for (const id of Object.keys(datas[i].bots || {})) {
      const b = datas[i].bots[id];
      if (!b) continue;
      if (!b.id) b.id = id;
      all.push({ b, sh: i });
    }
  }
  if (all.length < 12) return { ...out, ok: false, error: `봇을 충분히 읽지 못했습니다(${all.length}명) — 저장소 상태를 확인하세요` };
  const byIdx = new Map();
  for (const x of all.filter((x2) => isBeast(x2.b) && !isBankkul(x2.b) && !isUserBot(x2.b))) {
    const k = Number(x.b.beast) || Number(x.b.cfg && x.b.cfg.beastIdx || 0);   // 🐞 v8.2 — 반복 본문 변수명 오타(x2)로 야수가 이미 있으면 ReferenceError 가 나던 것을 수정
    if (!(k >= 1 && k <= BEAST_N)) continue;
    /* 🐞 v8.2 — 같은 번호를 쓰는 봇이 둘 이상(사용자 봇이 야수 설정을 복사한 경우 등)이면 이름이 정규 야수명인 봇을 슬롯 주인으로 고른다 */
    const cur = byIdx.get(k);
    if (!cur || (String(cur.b.name) !== beastName(k) && String(x.b.name) === beastName(k))) byIdx.set(k, x);
  }
  const fresh = (x, d) => !!x && !!x.b && !x.b.bankrupt && beastConforms(x.b.cfg) && x.b.name === beastName(d.i);
  if (byIdx.size === BEAST_N && Array.from({ length: BEAST_N }, (_, k) => fresh(byIdx.get(k + 1), beastDef(k + 1))).every(Boolean)) {
    out.kept = BEAST_N;
    out.beast = BEAST_N;
    out.total = idx.order.length;
    out.bots = Array.from(byIdx.values()).sort((a, b) => Number(a.b.beast) - Number(b.b.beast)).map((x) => ({ id: x.b.id, name: x.b.name, beast: Number(x.b.beast), lev: x.b.cfg.lev, stages: x.b.cfg.beastStage }));
    return out;
  }
  const victims = all.filter((x) => isHighLev(x.b) && !isProtectedHl(x.b) && !x.b.bankrupt && !isBankkul(x.b));
  victims.forEach((x) => {
    const s = surviveScore(x.b);
    x.sc = s.score * (s.lowSample ? Math.min(1, (Number(s.st.trades) || 0) / MIN_TRADES) : 1) + (x.b.pos ? 1e6 : 0);
  });
  victims.sort((a, b) => a.sc - b.sc || (String(a.b.id) < String(b.b.id) ? -1 : 1));
  const parentIdx = pickBeastParent(idx, "");
  const parent = parentIdx ? { ...parentIdx, cfg: null } : null;
  const used = new Set(all.map((x) => x.b.id));
  const dirty = {};
  for (let i = 1; i <= BEAST_N; i++) {
    const d = beastDef(i);
    const have = byIdx.get(i) || null;
    if (have && fresh(have, d)) {
      out.kept += 1;
      out.bots.push({ id: have.b.id, name: have.b.name, beast: i, lev: have.b.cfg.lev, stages: have.b.cfg.beastStage });
      continue;
    }
    let slot = have;
    let mode = "reset";
    if (!slot) {
      slot = victims.shift() || null;
      mode = "replace";
    }
    if (!slot) {
      const order = [1, 2, 3].sort((a, b) => Object.keys(datas[a].bots || {}).length - Object.keys(datas[b].bots || {}).length);
      const sh = order[0];
      const id = beastSlotId(datas, used);
      used.add(id);
      const bot2 = newBeastBot(id, i, now, 1, parent);
      datas[sh].bots[id] = bot2;
      idxSync(idx, bot2, sh);
      if (!idx.order.includes(id)) idx.order.push(id);
      dirty[sh] = 1;
      out.created += 1;
      out.bots.push({ id, name: bot2.name, beast: i, lev: bot2.cfg.lev, stages: bot2.cfg.beastStage, newSlot: true });
      continue;
    }
    const bot = newBeastBot(slot.b.id, i, now, 1, parent);
    if (mode === "replace") addEviction(server, { ...slot.b, evictReason: "beast_slot" }, now, bot);
    datas[slot.sh].bots[slot.b.id] = bot;
    idxSync(idx, bot, slot.sh);
    dirty[slot.sh] = 1;
    out.created += 1;
    if (mode === "reset") out.reset += 1;
    out.replaced.push({ id: bot.id, from: slot.b.name, to: bot.name, beast: i, mode });
    out.bots.push({ id: bot.id, name: bot.name, beast: i, lev: bot.cfg.lev, stages: bot.cfg.beastStage, mode });
  }
  for (const k of Object.keys(dirty)) await saveShard(Number(k), datas[k]);
  if (out.created || out.reset) await writeIndex(idx);
  out.total = idx.order.length;
  out.highlev = all.filter((x) => isHighLev(x.b)).length;
  out.beast = out.kept + out.created;
  if (server) {
    server.lastBeast = { at: now, atKst: kstStr(now), ver: BEAST_VER, created: out.created, kept: out.kept, ids: out.bots.map((b) => b.name).slice(0, 30) };
    server.split = { ...server.split || {}, beast: out.beast, total: idx.order.length };
  }
  return out;
}
/* ================= 🧪 v8.5 A/B 대조군 · 🛠 default 봇 복구 =================
 * 합류(since v8.5.1) — 3일 A/B 관찰이 끝나 사용자 승인으로 대조군 4봇도 v8.5 규칙에 합류한다.
 *       `cfg.beastNoR1`만 지우면 P1(1R 30% 부분익절)·P2(진입 게이트)가 그대로 켜진다(`beastAB()` 판정).
 *       BEAST_R1_ON · BEAST_GATE_ON 스위치는 건드리지 않는다.
 * A/B — 야수3·4·14·19를 `cfg.beastNoR1 = 1`로 표시해 P1(1R 익절)·P2(진입 게이트)를 건너뛰게 한다.
 *       같은 신호를 받는 4봇이 v8.4 규칙으로 달리면 패치의 순수 효과가 분리된다.
 * 복구 — 사용자 봇 `타일러 기본 5분봉`(id `default`)이 야수8 설정으로 덮여 25x·TP 천장 OFF로 돌던 것을
 *       원래 5분봉 설정(2026-12-05 생성 시점 스냅샷 · v3 레거시 저장분)으로 되돌린다. 보유 중인
 *       야수 포지션은 p.beast 표식이 남아 있어 기존 규칙으로 자연 청산될 때까지 그대로 관리된다.
 */
const DEFAULT_RESTORE_CFG = {
  lev: 5, marginPct: 98, tp1: 1.2, tp2: 2.5, sl: 0.8, tp1Frac: 0.5,
  emaFast: 20, emaSlow: 60, volMin: 1.2,
  rsiLongMin: 35, rsiLongMax: 48, rsiShortMin: 52, rsiShortMax: 65,
  strategyMode: "auto", autoEvolve: true, cooldownMin: 0, dayStopPct: 100, feePct: 0.05,
};
const DEFAULT_BEAST_KEYS = ["beastSetup", "beastIdx", "beastVer", "beastStage", "beastPyr", "beastTrailAct", "beastTrail", "beastAtrTrail", "beastSlAtr", "beastNoR1", "beastVolGate", "beastHtfGate"];
async function leagueBeastAB(idx, now) {
  const out = { ok: true, nums: BEAST_AB_NUMS.slice(), ids: [], names: [] };
  const datas = {};
  for (let i = 0; i < SHARDS; i++) datas[i] = await readShard(i);
  const dirty = {};
  for (let i = 0; i < SHARDS; i++) {
    for (const id of Object.keys(datas[i].bots || {})) {
      const b = datas[i].bots[id];
      if (!b || !isBeast(b) || isBankkul(b) || isUserBot(b)) continue;
      const n = Number(b.cfg && b.cfg.beastIdx) || Number(b.beast) || 0;
      if (!BEAST_AB_NUMS.includes(n)) continue;
      out.ids.push(id);
      if (Number(b.cfg.beastNoR1) > 0) { out.names.push(`${b.name} (유지)`); continue; }
      b.cfg.beastNoR1 = 1;
      log(b, "config", `🧪 A/B 대조군 — v8.4 규칙 그대로 유지(P1 1R 익절·P2 진입 게이트 제외) · 같은 신호에서 패치 효과를 분리 측정`);
      idxSync(idx, b, i);
      dirty[i] = 1;
      out.names.push(b.name);
    }
  }
  for (const k of Object.keys(dirty)) await saveShard(Number(k), datas[k]);
  if (Object.keys(dirty).length) await writeIndex(idx);
  return out;
}
/* 🧪 v8.5.1 — A/B 대조군 합류: `cfg.beastNoR1` 표식을 가진 야수 봇(야수3·4·14·19)에서 표식을 지워
   P1(1R 30% 부분익절 + 본절 잠금 + 짧은 트레일)·P2(진입 게이트)를 켠다. 12봇 전원이 같은 규칙으로 달린다.
   스위치(BEAST_R1_ON·BEAST_GATE_ON)는 그대로 두므로 롤백은 두 줄로 언제든 가능하다. 멱등(재호출 시 changed 0). */
async function leagueBeastABJoin(idx, now) {
  const out = { ok: true, changed: 0, ids: [], names: [], nums: BEAST_AB_NUMS.slice() };
  const datas = {};
  for (let i = 0; i < SHARDS; i++) datas[i] = await readShard(i);
  const dirty = {};
  for (let i = 0; i < SHARDS; i++) {
    for (const id of Object.keys(datas[i].bots || {})) {
      const b = datas[i].bots[id];
      if (!b || !b.cfg || !(Number(b.cfg.beastNoR1) > 0)) continue;   // 대조군 표식이 있는 봇만
      delete b.cfg.beastNoR1;
      log(b, "config", "🧪 A/B 대조군 종료 → v8.5 규칙 합류 · 1R 30% 부분익절 + 본절 잠금 + 짧은 트레일 · 진입 게이트(과열거래량·중립 RSI·1h 역행·같은 방향 3봇) 적용");
      idxSync(idx, b, i);
      dirty[i] = 1;
      out.changed += 1;
      out.ids.push(id);
      out.names.push(b.name);
    }
  }
  for (const k of Object.keys(dirty)) await saveShard(Number(k), datas[k]);
  if (Object.keys(dirty).length) await writeIndex(idx);
  return out;
}
async function restoreDefaultBot(idx, now) {
  const data = await readShard(0);
  const bot = data.bots && data.bots["default"];
  if (!bot) return { ok: false, error: "default 봇 없음" };
  const cfg = bot.cfg || {};
  if (!cfg.beastSetup && !(Number(bot.beast) > 0)) return { ok: true, changed: 0, note: "이미 정상" };
  const before = { lev: cfg.lev, marginPct: cfg.marginPct, tp1: cfg.tp1, sl: cfg.sl, beastSetup: cfg.beastSetup };
  for (const k of DEFAULT_BEAST_KEYS) delete cfg[k];
  Object.assign(cfg, DEFAULT_RESTORE_CFG);
  bot.cfg = cfg;
  bot.beast = 0;
  delete bot.beastVer;
  log(bot, "config", `🛠 설정 복구 — 야수${before.beastSetup ? "8" : ""} 설정( ${before.lev}x · 비중 ${before.marginPct}% · TP ${before.tp1} · SL ${before.sl}% · ${before.beastSetup} )을 지우고 원래 5분봉 전략으로 복귀 · ${cfg.lev}x · TP ${cfg.tp1}/${cfg.tp2}% · SL ${cfg.sl}% · RSI ${cfg.rsiLongMin}~${cfg.rsiLongMax}/${cfg.rsiShortMin}~${cfg.rsiShortMax} · volMin ${cfg.volMin}x · 자동 모드`);
  data.bots["default"] = bot;
  await saveShard(0, data);
  idxSync(idx, bot, 0);
  await writeIndex(idx);
  return { ok: true, changed: 1, id: "default", name: bot.name, before, after: { lev: cfg.lev, marginPct: cfg.marginPct, tp1: cfg.tp1, tp2: cfg.tp2, sl: cfg.sl, rsi: [cfg.rsiLongMin, cfg.rsiLongMax, cfg.rsiShortMin, cfg.rsiShortMax], volMin: cfg.volMin } };
}
/* ================= 🍯 v8.2 반 꿀 — [야수8·OI스윕반전25x] 정반대 봇 =================
   야수8의 타점(낙폭 캔들 저점 숏 · OI 급감 스윕)을 **그대로 받아 방향만 뒤집는다**(롱↔숏).
   · cfg.invertSignal = 1 — beastSignal(long) → short, beastSignal(short) → long
   · 골격은 야수 동일: 25x · 다단 불타기 · TP 천장 OFF · 트레일링 전용 올리기 · 1,000만 원 이하일 때만 퇴출
   · 1회 비중만 35% → 30% — 26전 24패(-61%)로 계좌가 먼저 녹은 것을 반영해 연패 버퍼를 남긴다
*/
var BANK_VER = 1;
var BANK_SRC = 8;                       // 기준 야수 번호([야수8·OI스윕반전25x])
var BANK_NAME = "반꿀";
var BANK_MARGIN_PCT = 30;               // 야수8 35% → 30%(손실 1회 4.5%) — 연패 시 계좌 수명 확보
function isBankkul(x) {
  if (!x) return false;
  if (Number(x.bankkul) > 0) return true;
  if (x.cfg && Number(x.cfg.bankkul) > 0) return true;
  return String(x.name || x.n || "") === BANK_NAME;
}
function bankkulCfg() {
  const d = beastDef(BANK_SRC);
  const cfg = beastCfg(BANK_SRC);       // 25x · 불타기 1.4/3/5% ×0.75 · 트레일 2.2% 활성/1.2×ATR · SL ATR×1.1
  cfg.marginPct = BANK_MARGIN_PCT;
  cfg.invertSignal = 1;                // 🍯 정반대 — 신호 방향만 뒤집는다
  cfg.bankkul = 1;
  cfg.bankkulSrc = d.i;
  return cfg;
}
function newBankkulBot(id, now, gen) {
  const cfg = bankkulCfg();
  const bot = newBot(id, BANK_NAME, "APEX 야수", now, {
    cfg,
    seed: DEF_SEED,
    gen: gen || 1,
    mx: null,
    highlev: true,
    hlGroup: "",
    strat: "beast",
    tier: "야수",
    filt: "oisweep",
    grp: "highlev",
    tag: "highlev",
    filters: DEF_FILTERS(),
    allocMode: null
  });
  bot.beast = BANK_SRC;
  bot.beastVer = BEAST_VER;
  bot.bankkul = 1;
  bot.hlGroup = "";            // 야수와 같이 A/B/C 조 표식을 쓰지 않는다
  bot.enabled = true;
  log(bot, "config", `🍯 반꿀 투입 · [야수${BANK_SRC}·${BEAST_SETUP_LABEL.oisweep}25x] 정반대 · 1억 원 · ${cfg.lev}x · 신호 반전(롱↔숏) · 불타기 ${(cfg.beastStage || []).join("/")}% ×최대 ${(cfg.beastStage || []).length}단 (미실현 ${Math.round(Number(cfg.beastPyr) * 100)}% 재투입) · TP 천장 OFF · 트레일 ${cfg.beastTrailAct}% 활성/${Number(cfg.beastAtrTrail) > 0 ? cfg.beastAtrTrail + "×ATR" : cfg.beastTrail + "%"} · 1,000만 원 이하만 퇴출`);
  return bot;
}
/* 🍯 반꿀 1명 투입(멱등) — 이미 살아 있으면 그대로 둔다. 빈 슬롯(고배 샤드)에만 새로 넣는다. */
async function leagueBankkul(idx, now, server) {
  const out = { ok: true, ver: BANK_VER, created: 0, kept: 0, id: null, name: BANK_NAME, src: BANK_SRC, lev: 25, seed: DEF_SEED, total: 0 };
  const datas = {};
  for (let i = 0; i < SHARDS; i++) datas[i] = await readShard(i);
  const all = [];
  for (let i = 0; i < SHARDS; i++) {
    for (const id of Object.keys(datas[i].bots || {})) {
      const b = datas[i].bots[id];
      if (!b) continue;
      if (!b.id) b.id = id;
      all.push({ b, sh: i });
    }
  }
  const have = all.find((x) => isBankkul(x.b) && !x.b.bankrupt);
  out.total = idx && idx.order ? idx.order.length : all.length;
  if (have) {
    out.kept = 1;
    out.id = have.b.id;
    out.total = idx.order.length;
    return out;
  }
  if (out.total >= BOT_CAP) return { ...out, ok: false, error: `슬롯 상한 ${out.total}/${BOT_CAP} — 반꿀을 넣을 자리가 없습니다` };
  /* 고배 샤드(1~3)는 매 1분 평가된다 → 야수8과 같은 주기로 방향이 뒤집힌 신호를 받는다 */
  const order = HL_SHARDS.slice().sort((a, b) => Object.keys(datas[a].bots || {}).length - Object.keys(datas[b].bots || {}).length);
  const sh = order[0];
  const used = new Set(all.map((x) => x.b.id));
  const id = beastSlotId(datas, used);
  const bot = newBankkulBot(id, now, 1);
  datas[sh].bots[id] = bot;
  idxSync(idx, bot, sh);
  if (!idx.order.includes(id)) idx.order.push(id);
  await saveShard(sh, datas[sh]);
  await writeIndex(idx);
  out.created = 1;
  out.id = id;
  out.total = idx.order.length;
  if (server) {
    server.lastBankkul = { at: now, atKst: kstStr(now), ver: BANK_VER, id, name: BANK_NAME, src: BANK_SRC };
    server.split = { ...server.split || {}, total: idx.order.length };
  }
  return out;
}
function isWrongTest(x) {
  if (!x) return false;
  if (Number(x.wt) > 0) return true;
  if (x.cfg && x.cfg.wtSetup) return true;
  return String(x.name || x.n || "").startsWith(WT_NAME_PREFIX);
}
function wtDef(i) {
  const n = ((Math.floor(Number(i) || 1) - 1) % WT_N + WT_N) % WT_N;
  return WT_DEFS[n];
}
/** 🧪 오답테스트 cfg (v7.12) — 공통 오답 컷 + 타점별 진입 + 손익비 교정(TP1 ≥ SL) */
function wrongtestCfg(i) {
  const d = wtDef(i);
  const tp1 = wtTP1Of(d.i), sl = wtSLOF(d.i);
  return {
    ...DEF_CFG,
    lev: d.lev, marginPct: FULL_SEED_PCT,
    tp1, tp2: Math.round((tp1 + 0.6) * 100) / 100, sl, tp1Frac: 1, trailPct: 0, slAtrMult: 0,
    strategyMode: "trend",
    emaFast: 20, emaSlow: 60,
    cooldownMin: 0, volMin: d.volMin == null ? WT_VOL_MIN : d.volMin, spikeGuard: true, htfFilter: d.htf === false ? false : true, dayStopPct: 100, feePct: 0.05,
    autoEvolve: true, atrMode: false, atrSlMult: 1.2, fundingFilter: false,
    sweepMode: d.key === "sweep", adxMin: 0, noRsi: false,
    rsiLongMin: WT_RSI_COLD, rsiLongMax: WT_RSI_HOT, rsiShortMin: WT_RSI_COLD, rsiShortMax: WT_RSI_HOT,
    rangeRsiLo: 38, rangeRsiHi: 62, bbTolPct: 0.15,
    wtCut: true, wtSetup: d.key, wtIdx: d.i, wtVer: WT_VER,
  };
}
/** 오답테스트 규격 부합 — 재편·보정 루프가 이 10명을 일반 고배로 되돌리지 않게 하는 보호 판정 */
function wtConforms(cfg) {
  const c = cfg || {};
  const d = WT_DEFS.find((x) => x.key === c.wtSetup);
  if (!d || !c.wtCut) return false;
  const volNeed = d.volMin == null ? WT_VOL_MIN : d.volMin;
  const htfNeed = d.htf === false ? false : true;
  return Number(c.volMin) === volNeed && !!c.htfFilter === htfNeed && !!c.spikeGuard
    && Number(c.tp1Frac) === 1 && Number(c.marginPct) === FULL_SEED_PCT
    && Number(c.rsiLongMax) === WT_RSI_HOT && Number(c.rsiShortMin) === WT_RSI_COLD
    && Number(c.tp1) === wtTP1Of(d.i) && Number(c.sl) === wtSLOF(d.i) && Number(c.lev) === d.lev;
}
function wtName(i) {
  const d = wtDef(i);
  return `[오답테스트${d.i}·${d.label}]`;
}
/** 타점별 진입 신호 — 기존 ind 지표만 사용. 방향만 돌려주고 컷·필터는 runBot 공통 차단이 담당한다.
 *  rlx(1단계 완화값)를 주면 타점 문턱도 한 단계 낮춘다 — 2시간/4시간 무거래 봇이 완화의 효과를 실제로 받게(0전 탈출). */
function wtSignal(cfg, ind, trend, price, rlx) {
  const s = cfg && cfg.wtSetup ? cfg.wtSetup : "base";
  const r = Number(ind.rsi) || 0;
  const v = Number(ind.volRatio) || 0;
  /* v7.12 — 완화 중 타점 문턱(거래량 1.1x→최대 0.55x · RSI 40/60→37/63 · 이격 0.35→0.25% · V자 0.25→0.17% · 펀딩 ±0.005→±0.0025%) */
  const volSig = rlx ? Math.max(IDLE_VOL_FLOOR, Math.min(WT_VOLX_MIN, Number(rlx.volMin) || WT_VOLX_MIN)) : WT_VOLX_MIN;
  const rsiLo = rlx ? Math.max(5, WT_RSI_EXIT_LO - 3) : WT_RSI_EXIT_LO;
  const rsiHi = rlx ? Math.min(95, WT_RSI_EXIT_HI + 3) : WT_RSI_EXIT_HI;
  const devNeed = rlx ? Math.max(0.2, Math.round((WT_EMA_DEV - 0.1) * 100) / 100) : WT_EMA_DEV;
  const vrevNeed = rlx ? Math.max(0.15, Math.round((WT_VREV_MOVE - 0.08) * 100) / 100) : WT_VREV_MOVE;
  const fHot = rlx ? WT_FUND_HOT / 2 : WT_FUND_HOT, fCold = rlx ? WT_FUND_COLD / 2 : WT_FUND_COLD;
  const htf = ind.htfTrend && ind.htfTrend.trend && ind.htfTrend.trend !== "flat" ? ind.htfTrend.trend : null;
  const adx = ind.adx == null ? null : Number(ind.adx);
  const fdr = ind.fundingRate == null ? 0 : Number(ind.fundingRate);
  /* v7.12 — 확정봉 몸통(방향)·직전봉 대비 급변·직전봉 RSI */
  const o = Number(ind.lastO), c = Number(ind.lastClose), po = Number(ind.prevO), pc = Number(ind.prevC);   // 🐞 v8.5 — ind.lastC → ind.lastClose (computeInd는 lastClose만 내려서 volx·vrev·emad가 영구 NaN → 항상 null이었다)
  const barUp = o > 0 && c > 0 ? c > o : false, barDown = o > 0 && c > 0 ? c < o : false;
  if (s === "pullback1h") {                    // ① 1h 추세 방향 + 5m 눌림목(EMA20 회귀)
    if (!htf) return null;
    if (r < 40 || r > 60) return null;
    if (htf === "up" && price <= Number(ind.ema20)) return "long";
    if (htf === "down" && price >= Number(ind.ema20)) return "short";
    return null;
  }
  if (s === "bb") {                            // ② 볼린저 상·하단 터치 반등
    const tol = (cfg.bbTolPct == null ? 0.15 : Number(cfg.bbTolPct)) / 100;
    if (ind.bbLower && price <= ind.bbLower * (1 + tol) && r <= 40) return "long";
    if (ind.bbUpper && price >= ind.bbUpper * (1 - tol) && r >= 60) return "short";
    return null;
  }
  if (s === "sweep") return ind.sweep || null; // ③ 직전 고·저점 유동성 꼬리 스윕 반전
  if (s === "volx") {                          // ④ 거래량 1.1x↑ 폭발 + 추세/캔들 방향 확인(1.5x는 굶어 0전)
    if (v < volSig) return null;
    if (trend === "up" && barUp && (!(Number(price) > 0) || Number(price) >= Number(ind.ema20))) return "long";
    if (trend === "down" && barDown && (!(Number(price) > 0) || Number(price) <= Number(ind.ema20))) return "short";
    return null;
  }
  if (s === "adx") {                           // (v7.7 구형) ADX 25↑ 강추세 돌파
    if (adx == null || adx < 25) return null;
    return trend === "up" ? "long" : trend === "down" ? "short" : null;
  }
  if (s === "vrev") {                          // ⑤ V자반등 — 직전 0.25%↑ 급락 뒤 거래량 실린 양봉 / 급등 뒤 음봉
    if (!(o > 0 && c > 0 && po > 0 && pc > 0)) return null;
    const bodyNow = ((c - o) / o) * 100;                          // 이번 확정봉 몸통
    const gapPrev = ((o - pc) / pc) * 100;                        // 직전 종가 → 이번봉 시가
    const barPrev = ((pc - po) / po) * 100;                       // 직전봉 몸통
    const drop = Math.min(gapPrev, barPrev);                      // 급락 폭(직전봉 하락 또는 시가 갭다운)
    const rise = Math.max(gapPrev, barPrev);                      // 급등 폭
    if (drop <= -vrevNeed && bodyNow > 0 && v >= volSig) return "long";
    if (rise >= vrevNeed && bodyNow < 0 && v >= volSig) return "short";
    return null;
  }
  if (s === "emad") {                          // ⑥ EMA이격 — EMA20 대비 0.35%↑ 과이격 뒤 꺾임(평균 회귀)
    const ema20 = Number(ind.ema20) || 0;
    const px = Number(price) > 0 ? Number(price) : c;
    if (!(ema20 > 0 && px > 0)) return null;
    const dev = ((px - ema20) / ema20) * 100;
    if (dev >= devNeed && barDown) return "short";            // 위로 과히 멀어진 뒤 음봉 → 숏
    if (dev <= -devNeed && barUp) return "long";              // 아래로 과히 멀어진 뒤 양봉 → 롱
    return null;
  }
  if (s === "cross") {                         // (v7.7 구형) EMA 5/20 단기 크로스 모멘텀
    if (trend === "up" && price >= Number(ind.ema20)) return "long";
    if (trend === "down" && price <= Number(ind.ema20)) return "short";
    return null;
  }
  if (s === "funding") {                       // ⑦ 펀딩비 쏠림 반대 스퀴즈 — 실제 OKX 폭 ±0.005%
    if (fdr >= fHot) return "short";
    if (fdr <= fCold) return "long";
    return null;
  }
  if (s === "retrace") {                       // ⑧ 단기 급변 후 0.2~0.3% 기술적 되돌림
    const mv = Number(ind.move15Pct) || 0;
    if (mv < 0.5) return null;
    if (ind.move15Dir === "down" && ind.low15) {
      const back = ((price - ind.low15) / ind.low15) * 100;
      if (back >= 0.1 && back <= 0.3) return "long";
    }
    if (ind.move15Dir === "up" && ind.high15) {
      const back = ((ind.high15 - price) / ind.high15) * 100;
      if (back >= 0.1 && back <= 0.3) return "short";
    }
    return null;
  }
  if (s === "rsiexit") {                       // ⑨ RSI 40↓ 탈출 롱 / 60↑ 이탈 숏 (v7.12 — 30/70 극단값은 0전)
    const rp = ind.rsiPrev == null ? null : Number(ind.rsiPrev);
    if (rp == null) return null;
    if (rp <= rsiLo && r > rsiLo) return "long";
    if (rp >= rsiHi && r < rsiHi) return "short";
    return null;
  }
  /* ⑩ 기본컷 — 오답 4컷만 적용한 기본 대조군(추세 방향 추종) */
  if (trend === "up" && r >= WT_RSI_COLD && r <= WT_RSI_HOT) return "long";
  if (trend === "down" && r >= WT_RSI_COLD && r <= WT_RSI_HOT) return "short";
  return null;
}
/** v7.5 고배 규격 부합 여부 — 재편 멱등 판정·검증용 */
function hlConforms(cfg, group) {
  const c = cfg || {};
  if (c.wtSetup) return wtConforms(c);
  if (c.sqSetup) return sqConforms(c);      // 🛡 v7.13 S조는 자기 규격      // 🧪 오답테스트 10명은 자기 규격(오답 컷)으로 판정한다
  const lev = Number(c.lev) || 0, tp1 = Number(c.tp1), fr = Number(c.tp1Frac);
  const base = lev >= 20 && lev <= 70 && Number(c.volMin) === 0 && !c.spikeGuard && Number(c.cooldownMin) === 0 && !c.htfFilter
    && tp1 >= HL_TP1_MIN - 1e-9 && tp1 <= HL_TP1_MAX + 1e-9 && Math.abs(fr - HL_TP1_FULL) < 1e-9;
  if (!base) return false;
  if (group == null) return true;
  const g = HL_GROUPS.includes(group) ? group : "A";
  if (Number(c.marginPct) !== hlGroupMargin(g, lev)) return false;
  if (g === "C" ? !(Number(c.slAtrMult) > 0) : Number(c.slAtrMult) !== 0) return false;
  return true;
}
/** 고배 신인 변주 — 부모 cfg에서 레버(±1단)·TP1±0.05·SL±0.05·부분익절±0.05·RSI±3만 흔든다(제약 해제는 유지) */
function highlevMutate(srcCfg, rnd, group) {
  const r = typeof rnd === "function" ? rnd : Math.random;
  /* 🧪 오답테스트 뼈대는 변주하지 않는다(오답 컷·타점·손절 설정 보호) */
  if (srcCfg && srcCfg.wtSetup) return wrongtestCfg(Number(srcCfg.wtIdx) || 1);
  if (srcCfg && srcCfg.sqSetup) return sqCfg(Number(srcCfg.sqIdx) || 1);
  const c = JSON.parse(JSON.stringify(srcCfg || {}));
  const g = HL_GROUPS.includes(group) ? group : hlGroupOf({ cfg: c });
  const cur = Number(c.lev) || 30;
  const at = HL_LEVS.reduce((best, L, i) => (Math.abs(L - cur) < Math.abs(HL_LEVS[best] - cur) ? i : best), 0);
  const nx = Math.max(0, Math.min(HL_LEVS.length - 1, at + (r() < 0.5 ? -1 : 1)));
  c.lev = HL_LEVS[nx];
  const jit = (v, d, lo, hi) => Math.round(Math.min(hi, Math.max(lo, v + (r() * 2 - 1) * d)) * 100) / 100;
  c.tp1 = jit(Number(c.tp1) || 0.4, 0.05, HL_TP1_MIN, HL_TP1_MAX);
  c.tp2 = Math.max(Math.round((c.tp1 + 0.3) * 100) / 100, jit(Number(c.tp2) || c.tp1 + 0.6, 0.1, 0.5, 2.0));
  c.tp1Frac = HL_TP1_FULL;                  // v7.6 — TP1 전량 익절 고정(변주 없음)
  if (g === "C") {                       // C조 — ATR 손절 배수만 변주, SL 폴백은 0.7
    c.slAtrMult = jit(Number(c.slAtrMult) || HL_C_ATR_MULT, 0.1, 1.0, 1.4);
    c.sl = 0.7;
  } else {                               // A·B조 — 타이트 SL 밴드
    c.slAtrMult = 0;
    c.sl = jit(Number(c.sl) || 0.35, 0.05, HL_SL_MIN, HL_SL_MAX);
  }
  const r3 = () => Math.round((r() * 2 - 1) * 3);
  c.rsiLongMin = Math.min(70, Math.max(0, Math.round((Number(c.rsiLongMin) || 35) + r3())));
  c.rsiLongMax = Math.min(99, Math.max(c.rsiLongMin + 1, Math.round((Number(c.rsiLongMax) || 60) + r3())));
  c.rsiShortMin = Math.min(80, Math.max(0, Math.round((Number(c.rsiShortMin) || 32) + r3())));
  c.rsiShortMax = Math.min(100, Math.max(c.rsiShortMin + 1, Math.round((Number(c.rsiShortMax) || 60) + r3())));
  c.marginPct = hlGroupMargin(g, c.lev);   // 조의 비중 성향 승계(A 98% · B/C 레버 역수)
  c.volMin = 0; c.spikeGuard = false; c.cooldownMin = 0; c.htfFilter = false;   // 제약 해제 유지
  c.trailPct = 0; c.dayStopPct = 100;
  return c;
}
/**
 * v7.5 뼘승률 차단 부모 필터 — 승률만 높고 터지는 봇을 피해 '승률 55%↑ · PF 1.2↑ · 시드 1억↑'을 다 채운 고배 봇을 우선 부모로 삼는다.
 *  세 조건을 모두 채운 봇이 아직 없으면 생존 고배 중 PF·equity 상위 3마리 안에서 고른다(결정적 해시로 분산).
 */
function pickHighLevParent(cands, deadId, price) {
  const list = (cands || []).filter((x) => x && x.e && isHighLev(x.e) && !isProtectedHl(x.e));
  if (!list.length) return null;
  const eqOf = (e) => (Number(price) > 0 ? idxEquityOf(e, price) : (Number(e.ca) || 0) + (Number(e.pm) || 0));
  const strict = list.filter((x) => (Number(x.e.wr) || 0) >= HL_PARENT_WIN && (Number(x.e.pf) || 0) >= HL_PARENT_PF && eqOf(x.e) >= HL_PARENT_EQ);
  strict.sort((a, b) => (b.score || 0) - (a.score || 0) || eqOf(b.e) - eqOf(a.e));
  if (strict.length) return strict[hashOf(deadId) % strict.length].e;
  const top = list.slice().sort((a, b) => (Number(b.e.pf) || 0) - (Number(a.e.pf) || 0) || eqOf(b.e) - eqOf(a.e)).slice(0, 3);
  return top[hashOf(deadId) % top.length].e;
}

/** 고배 단타 10명 시드 — 고정 id라 재호출해도 중복 생성 없이 ON 상태만 보장 */
async function leagueSeedHighLev(idx, now) {
  /* v7.5 — 100명(25+75) 체제에서는 재편 API를 쓴다(기존 보존 고배 봇을 옛 10명 프로필로 되돌리지 않는다) */
  const hlNow = idx.order.filter((id) => isHighLev(idx.sum[id])).length;
  if (idx.order.length >= BOT_CAP || hlNow >= HIGHLY_N) {
    return { ok: false, error: `v7.5는 정예 ${ELITE_N} + 고배 ${HIGHLY_N} = ${BOT_CAP}명 체제입니다 — POST /league/reorg75 로 재편하세요`, created: [], existing: [], total: idx.order.length, highlev: hlNow };
  }
  const created = [], existing = [];
  for (const h of HIGHLEV) {
    const id = h.id;
    const name = `[고배${h.lev}x·${h.label}]`;
    const sh = shardOfId(idx, id);
    if (sh != null) {
      const data = await readShard(sh);
      const bot = data.bots[id];
      if (bot) {
        if (!hlConforms(bot.cfg)) bot.cfg = { ...DEF_CFG, ...highlevCfg(h) };   // v7.5 규격이면 건드리지 않는다
        if (bot.bankrupt || (Number(bot.cash) + (bot.pos ? Number(bot.pos.margin) : 0)) <= BANKRUPT_EQ) {
          bot.seed = DEF_SEED;
          bot.cash = DEF_SEED;
          bot.pos = null;
          bot.trades = [];
          delete bot.acc; cxReset(bot);
          bot.dayPnl = 0; bot.dayStop = false; bot.dayKey = kstDayKey(now); bot.dayStartEquity = DEF_SEED;
          bot.lastExit = { long: 0, short: 0 };
          log(bot, "config", `♻️ 파산 고배 봇 재투입 · 시드를 1억 원으로 재직립(거래 기록 초기화)`);
        }
        bot.enabled = true;
        bot.bankrupt = false;
        bot.bankruptAt = 0;
        bot.highlev = true;
        bot.allocMode = "allin";   // v7.5 — 고배는 원샷 98%
        bot.cfg.marginPct = FULL_SEED_PCT;   // v7.3 — 원샷 98%
        log(bot, "config", `⚡ 고배 단타 재투입 · ${h.lev}x · 비중 ${h.marginPct}% · SL ${h.sl}% · TP ${h.tp1}/${h.tp2}% · 트레일 ${h.trail}%`);
        idxSync(idx, bot, sh);
        await saveShard(sh, data);
        existing.push(id);
        continue;
      }
    }
    if (idx.order.length >= MAX_BOTS) return { ok: false, error: `슬롯 가득 참 (${MAX_BOTS})`, created, existing };
    let target = 0;
    for (let i = 1; i < SHARDS; i++) if (idx.shards[i].length < idx.shards[target].length) target = i;
    const data = await readShard(target);
    const bot = newBot(id, name, "APEX 고배", now, {
      cfg: highlev75Cfg(Math.min(70, h.lev), { "스윕": "sweep", "ADX": "adx", "스캘핑": "pullback", "초단타": "nonrsi" }[h.label] || "pullback", h.lev),
      grp: "highlev", tag: "highlev", highlev: true, gen: 1, mx: null,
      strat: "highlev", tier: h.label, filt: `고배${h.lev}x`, allocMode: "allin",   // v7.3 — 고배는 원샷 98%
    });
    bot.enabled = true;
    log(bot, "info", `⚡ 고배 단타 투입 · ${h.lev}x · 비중 ${h.marginPct}% · SL ${h.sl}% · TP1 ${h.tp1}% / TP2 ${h.tp2}% · 트레일 ${h.trail}%${h.sweep ? " · 꼬리스윕" : ""}${h.adx ? ` · ADX≥${h.adx}` : ""}${h.spike ? " · 급변컷" : ""}${h.fund ? " · 펀딩필터" : ""} · 20x↑ 강제청산 감시`);
    data.bots[id] = bot;
    idx.shards[target].push(id);
    idx.order.push(id);
    idx.sum[id] = idxEntry(bot);
    await saveShard(target, data);
    created.push(id);
  }
  await writeIndex(idx);
  return { ok: true, created, existing, total: idx.order.length, highlev: HIGHLEV.length };
}

/* ---------------- 세대 진화 ---------------- */
/** v7 생존 점수 — 승률이 아니라 **손익비(PF) × 기대값 × MDD 방어**가 핵심.
 *  · PF(최대 4)            : 번 돈 ÷ 잃은 돈 — 작게 10번 따고 크게 1번 터지는 봇은 PF가 낮다
 *  · 기대값(expR)           : 승률×손익비 − 패율 — 45~50% 승률이어도 칼손절·트레일링으로 크게 먹는 봇이 높다
 *  · 총손익%(totalPct)      : 1억 원 대비 누적 수익 — 실질 성과 가중(±50% 상한)
 *  · MDD 방어(mddDef)       : 100 − min(MDD%, 50) — 크게 한 번 터진 봇은 50%까지만 깎여도 치명적
 *  승률 가산은 없앴다. 승률 80%·PF 0.5(작은 이익 다수·큰 손실 1회) 봇이 승률 48%·PF 2.7 봇보다
 *  반드시 낮은 점수를 받도록 곱셈 구조로 만들었다. */
function surviveScore(bot) {
  const st = statsAll(bot);              // v6.4 — 세대 진화 채점도 전체 이력 기준
  const seed = Number(bot.seed) > 0 ? Number(bot.seed) : DEF_SEED;
  const wr = Math.max(0, Math.min(100, Number(st.winRate) || 0)) / 100;
  const pf = Math.max(0, Math.min(4, Number(st.pf) || 0));
  const avgW = Math.max(0, Number(st.avgWin) || 0);
  const avgL = Math.max(0, Number(st.avgLoss) || 0);
  const rr = avgL > 0 ? Math.min(8, avgW / avgL) : (avgW > 0 ? 8 : 1);   // 손익비(평균 수익 ÷ 평균 손실)
  const expR = wr * rr - (1 - wr);                                        // 건당 기대값(평균 손실 1단위)
  const totalPct = ((Number(st.pnl) || 0) / seed) * 100;                  // 총손익%
  const mddDef = 100 - Math.min(Math.max(Number(st.mddPct) || 0, 0), 50); // MDD 방어 50~100
  let score = mddDef * (0.4 + 0.6 * pf) * (1 + 0.5 * Math.max(-1, Math.min(3, expR))) * (1 + Math.max(-30, Math.min(100, totalPct)) / 200);
  if (st.pnl > 0 && pf >= 1.5) score *= 1.05;
  const lowSample = st.trades < MIN_TRADES;
  return {
    st, score: Math.round(score * 10) / 10, lowSample, weighted: 0,
    pf: Math.round(pf * 100) / 100, rr: Math.round(rr * 100) / 100,
    expR: Math.round(expR * 100) / 100, mddDef, totalPct: Math.round(totalPct * 100) / 100,
  };
}

/** 상위 봇 설정 복사 + 미세 변주 (SL/TP ±0.2%, 레버리지 ±1x, RSI ±3) */
function mutateCfg(src, rnd) {
  const r = typeof rnd === "function" ? rnd : Math.random;
  const c = JSON.parse(JSON.stringify(src.cfg || {}));
  const jit = (v, d, min, max) => Math.round(Math.min(max, Math.max(min, v + (r() * 2 - 1) * d)) * 100) / 100;
  c.sl = jit(Number(c.sl) || 0.8, 0.2, 0.2, 10);
  c.tp1 = jit(Number(c.tp1) || 1.2, 0.2, 0.2, 20);
  c.tp2 = jit(Math.max(Number(c.tp2) || 2.5, (Number(c.tp1) || 1) + 0.2), 0.2, 0.3, 40);
  c.tp2 = Math.max(c.tp2, Math.round((c.tp1 + 0.2) * 100) / 100);
  c.lev = Math.min(20, Math.max(1, Math.round((Number(c.lev) || 5) + (r() < 0.5 ? -1 : 1))));
  const r3 = () => Math.round((r() * 2 - 1) * 3);
  c.rsiLongMin = Math.min(97, Math.max(0, Math.round((Number(c.rsiLongMin) || 35) + r3())));
  c.rsiLongMax = Math.min(99, Math.max(c.rsiLongMin + 1, Math.round((Number(c.rsiLongMax) || 48) + r3())));
  c.rsiShortMin = Math.min(97, Math.max(0, Math.round((Number(c.rsiShortMin) || 52) + r3())));
  c.rsiShortMax = Math.min(100, Math.max(c.rsiShortMin + 1, Math.round((Number(c.rsiShortMax) || 65) + r3())));
  if (c.atrMode) c.atrSlMult = jit(Number(c.atrSlMult) || 1.2, 0.2, 0.6, 2.5);
  return c;
}

/** 리그 봇 전체 채점 → 상위 20 생존 · 기본형 10 유지 · 중위 30 잔류 · 하위 40을 다음 세대 신인으로 교체 */
async function leagueEvolve(idx, now, opts) {
  const o = opts || {};
  const ids = idx.order.filter((id) => idx.sum[id] && idx.sum[id].t === "league");
  if (!ids.length) return { ok: false, error: "진화할 리그 봇이 없습니다" };
  const byShard = {};
  for (const id of ids) { const s = shardOfId(idx, id); if (s != null) (byShard[s] || (byShard[s] = [])).push(id); }
  const data = {};
  await Promise.all(Object.keys(byShard).map(async (k) => { data[k] = await readShard(Number(k)); }));
  const entries = [];
  for (const k of Object.keys(byShard)) for (const id of byShard[k]) {
    const bot = data[k].bots[id];
    if (bot) entries.push({ bot, sh: Number(k), sc: surviveScore(bot) });
  }
  if (!entries.length) return { ok: false, error: "리그 봇 상태를 읽지 못했습니다" };

  // 표본 15건 미만은 거래수 비례 가중치로 뒤에 배치 (15건 이상이 모자라도 테스트 가능)
  entries.forEach((x) => { x.w = x.sc.lowSample ? x.sc.score * Math.min(1, (x.sc.st.trades || 0) / MIN_TRADES) : x.sc.score; });
  const cmp = (a, b) => {
    if (a.sc.lowSample !== b.sc.lowSample) return a.sc.lowSample ? 1 : -1;
    const d = b.w - a.w;
    return d !== 0 ? d : (b.sc.st.pnl || 0) - (a.sc.st.pnl || 0);
  };
  const base = entries.filter((x) => x.bot.keepBase).slice(0, 10);
  const pool = entries.filter((x) => !base.includes(x)).sort(cmp);
  const nTop = Math.min(20, pool.length);
  const nBottom = Math.min(Math.round(entries.length * 0.4), Math.max(0, pool.length - nTop));
  /* v6.3 조기 도태 — 10건 이상 거래했는데 승률 40% 미만이면 하위 40%가 아니어도 즉시 교체 */
  const byRank = new Set(pool.slice(Math.max(0, pool.length - nBottom)).map((x) => x.bot.id));
  const earlyCull = pool.filter((x) => (x.sc.st.trades || 0) >= EARLY_CULL_TRADES && (x.sc.st.winRate || 0) < EARLY_CULL_WIN);
  const earlyCullIds = new Set(earlyCull.map((x) => x.bot.id));
  const losers = pool.filter((x) => byRank.has(x.bot.id) || earlyCullIds.has(x.bot.id));
  const survivors = pool.filter((x) => !byRank.has(x.bot.id) && !earlyCullIds.has(x.bot.id));
  const parents = survivors.slice(0, nTop);
  const retained = survivors.slice(nTop);
  const earlyCulled = [...byRank].filter((id) => earlyCullIds.has(id)).length;
  const gen = (entries.reduce((m, x) => Math.max(m, x.bot.gen || 1), 1)) + (losers.length ? 1 : 0);

  for (const x of parents) x.bot.crown = gen;
  for (const x of base) x.bot.crown = 0;
  for (const x of retained) x.bot.crown = 0;

  const tagOf = (k, def) => { const s = MX_STRATS.find((z) => z.k === k); return s ? s.s : (k || def); };
  /* 🧾 탈락 원인(오답 노트) — 이번 세대 교체 대상 분석·누적 */
  const notes = mergeDeathNotes(o.notes || emptyDeathNotes(), losers.map((x) => classifyDeath(x.bot, "evolve")));
  const gate = remediesReady(notes);
  const allFixes = [];
  let remediesLine = "";
  const stage = Math.min(3, Math.max(1, gen - 1));   // v8.5 P3 — 자식이 영구 6단계로 태어나던 폭주 차단(상한 3)
  const children = [];
  losers.forEach((x, n) => {
    const p = parents.length ? parents[n % parents.length].bot : x.bot;
    const cfg = mutateCfg(p);
    const rem = applyRemedies(cfg, p.filters, notes, { stage });
    for (const fx of rem.fixes) if (!allFixes.includes(fx)) allFixes.push(fx);
    if (rem.line) remediesLine = rem.line;
    const nm = `[${tagOf(p.strat, "리그")}·${p.tier || "변주"}·${p.filt || "기본"}]G${gen}`;
    const bot = newBot(x.bot.id, nm.slice(0, 24), x.bot.author || "APEX 리그", now, {
      cfg, seed: x.bot.seed, gen, mx: x.bot.mx, strat: p.strat, tier: p.tier, filt: p.filt,
      grp: p.grp || x.bot.grp, parent: p.id, tag: "league", filters: rem.filters,
      allocMode: p.allocMode || x.bot.allocMode || null, seedPct: Number(cfg.marginPct) || FULL_SEED_PCT,
    });
    bot.enabled = true;
    log(bot, "info", `🧬 G${gen} 신인 · ${p.name} 변주 → ${cfg.lev}x · SL ${cfg.sl}% · TP ${cfg.tp1}/${cfg.tp2}% · RSI ${cfg.rsiLongMin}~${cfg.rsiLongMax}/${cfg.rsiShortMin}~${cfg.rsiShortMax}${cfg.atrMode ? " · ATR자동" : ""}`);
    if (rem.fixes.length) log(bot, "week", `🧾 오답 노트 보완 적용 · ${rem.fixes.join(" · ")}`);
    data[x.sh].bots[x.bot.id] = bot;
    idxSync(idx, bot, x.sh);
    children.push({ id: bot.id, name: bot.name, from: p.id, fromName: p.name });
  });

  for (const x of [...parents, ...retained]) idxSync(idx, x.bot, x.sh);
  const summary = {
    gen, at: now, atKst: kstStr(now), total: entries.length,
    survived: parents.length, baseProtected: base.length, retained: retained.length,
    replaced: losers.length, earlyCull: earlyCull.length, earlyCullExtra: earlyCulled,
    excludedLowSample: entries.filter((x) => x.sc.lowSample).length,
    minTrades: MIN_TRADES, cycleMs: WEEK_MS, mode: "subtract",
    top: parents.slice(0, 5).map((x) => ({ id: x.bot.id, n: x.bot.name, score: x.sc.score, wr: x.sc.st.winRate, pf: x.sc.st.pf })),
    notes: {
      trades: notes.trades || 0, bots: notes.bots || 0,
      needTrades: DEATH_MIN_TRADES, needBots: DEATH_MIN_BOTS,
      applied: gate.ready, stage, ladder: REMEDY_LADDER, top: deathTop(notes, 2),
      worst: deathWorst(notes, DEATH_BUCKET_MIN),
      fixes: allFixes,
      line: remediesLine || (gate.ready
        ? `주요 탈락 원인 ${deathTop(notes, 2).map((t) => `${t.label} ${t.count}`).join(" · ") || "-"} → G+1 자동 보완: ${allFixes.join(" · ") || "없음"}`
        : `오답 데이터 축적 중 (${notes.trades || 0}/${DEATH_MIN_TRADES}건 · 표본 부족으로 보완 보류)`),
    },
  };
  await Promise.all(Object.keys(data).map((k) => saveShard(Number(k), data[k])));
  await writeIndex(idx);
  return { ok: true, summary, children: children.slice(0, 6), notes };
}

/** 인덱스 요약만으로 생산 점수(대랙) — 신인 부모(상위 1~5등) 선정용 */
function idxScore(e) {
  const seed = Number(e.s) > 0 ? Number(e.s) : DEF_SEED;
  const wr = Math.max(0, Math.min(100, Number(e.wr) || 0)) / 100;
  const pf = Math.max(0, Math.min(4, Number(e.pf) || 0));
  const mddDef = 100 - Math.min(Math.max(Number(e.mdd) || 0, 0), 50);
  const totalPct = ((Number(e.pl) || 0) / seed) * 100;
  const expR = wr * Math.min(3, Math.max(1, pf)) - (1 - wr);
  let score = mddDef * (0.4 + 0.6 * pf) * (1 + 0.5 * Math.max(-1, Math.min(3, expR))) * (1 + Math.max(-30, Math.min(100, totalPct)) / 200);
  if (Number(e.pl) > 0 && pf >= 1.5) score *= 1.05;
  return Math.round(score * 10) / 10;
}
/** 인덱스 요약 → cfg (다른 샤드를 읽지 않고 상위 생존 봇의 뼈대를 물려받는다) */
function cfgFromIdx(e) {
  return {
    ...DEF_CFG,
    lev: e.lv, marginPct: e.mp, tp1: e.t1, tp2: e.t2, sl: e.sl, feePct: e.fee,
    dayStopPct: e.dsp == null ? 100 : Number(e.dsp), cooldownMin: Number(e.cd) || 0,
    tp1Frac: e.tf == null ? 0.5 : Number(e.tf),
    emaFast: e.ef, emaSlow: e.es, volMin: e.vm,
    rsiLongMin: e.rl1, rsiLongMax: e.rl2, rsiShortMin: e.rs1, rsiShortMax: e.rs2,
    strategyMode: e.md || "auto", autoEvolve: e.ae !== false,
    htfFilter: !!e.ht, atrMode: !!e.am, atrSlMult: e.asm, spikeGuard: !!e.sg,
    adxMin: Number(e.ad) || 0, sweepMode: !!e.sw, trailPct: Number(e.tp) || 0, fundingFilter: !!e.fu,
    noRsi: !!e.nr,
    rangeRsiLo: e.rrl == null ? 35 : Number(e.rrl), rangeRsiHi: e.rrh == null ? 65 : Number(e.rrh), bbTolPct: e.bbt == null ? 0.1 : Number(e.bbt),
  };
}
/** 🩹 v7.6 복구 — 저장 레코드에서 사라진 봇 정보를 인덱스 요약(idx.sum)으로 되살린다.
 *  차분 저장 실험 중 일부 샤드 레코드가 비어 버린 것을 되돌리기 위한 1회용 도구. */
function botFromIdxEntry(e, base, now) {
  const b = normalizeBot(base && typeof base === "object" ? base : {});
  b.id = e.id || b.id;
  b.name = b.name || e.n || `복구봇 ${b.id}`;
  b.author = b.author || e.a || "APEX";
  b.tag = b.tag || e.t || "";
  b.grp = b.grp || e.g || "";
  b.tier = b.tier || e.ti || "";
  b.filt = b.filt || e.fi || "";
  b.strat = b.strat || e.st || "";
  b.gen = Number(b.gen) || Number(e.gn) || 1;
  b.highlev = !!e.hl;
  b.hlGroup = e.hg || b.hlGroup || "";
  b.seed = Number(e.s) || b.seed || DEF_SEED;
  const ca = Number(e.ca);
  b.cash = Number.isFinite(ca) && ca > 0 ? ca : (Number(b.cash) > 0 ? Number(b.cash) : b.seed);
  b.cfg = cfgFromIdx(e);
  b.allocMode = ALLOC_BY_CODE[e.ac] != null ? ALLOC_BY_CODE[e.ac] : b.allocMode;
  b.dayPnl = Number(e.d) || 0;
  b.dayStop = !!e.ds;
  b.weekIndex = Number(e.wk) || 1;
  b.lastRunTs = Number(e.lr) || b.lastRunTs || 0;
  b.enabled = e.e !== 0;
  b.bankrupt = !!e.bk;
  b.keepBase = !!e.kb;
  b.crown = Number(e.cw) || 0;
  b.createdAt = Number(b.createdAt) || Number(e.c) || now;
  b.equity = Number(b.equity) || b.cash;
  const p = e.ps;
  if (p && Number(p.q) > 0) {
    const feePct = Number(b.cfg.feePct) || 0.05;
    const dir = p.s === "long" ? 1 : -1;
    const ep = Number(p.e) || 0, m = Number(p.m) || 0, lv = Number(p.l) || b.cfg.lev;
    /* 🐞 v8.1 — p.m 은 초기 증거금(initMargin), 실제 잠긴 금액은 e.pm(남은 증거금). 예전엔 둘 다 초기값으로 복원해
       TP1 부분익절 봇을 되살리면 현금 + 초기 증거금이 되어 자산이 부풀었다. */
    const curM = Number(e.pm) > 0 ? Number(e.pm) : m;
    b.pos = {
      id: "r" + (Number(p.o) || now), side: p.s, entryPx: ep, qty: Number(p.q), margin: curM, initMargin: m,
      lev: lv, openedTs: Number(p.o) || now, tp1Done: !!p.d, entryFee: (m * lv * feePct) / 100,
      pnlSoFar: 0, peakPct: Number(p.pk) || 0,
      tp1Px: ep * (1 + (dir * (Number(p.t1) || b.cfg.tp1)) / 100),
      tp2Px: ep * (1 + (dir * (Number(p.t2) || b.cfg.tp2)) / 100),
      slPx: Number(p.p) || ep * (1 - (dir * b.cfg.sl) / 100),
      t1: Number(p.t1) || b.cfg.tp1, t2: Number(p.t2) || b.cfg.tp2, s0: b.cfg.sl, atrMode: false,
      rsiAtEntry: null, volRatio: null, emaTrend: null, hourKst: kstHour(now), mode: p.md || "trend",
      regAtEntry: null, sesAtEntry: null, allocMode: b.allocMode, legs: Number(p.lg) || 1,
      baseEq: b.cash + curM, firstPx: ep, legPlan: [], legWaitMin: 0, tp1Frac: b.cfg.tp1Frac,
    };
  } else b.pos = null;
  /* 누적 통계 복원 — 요약(건수·승·손익·PF·MDD·장세·세션·롱숏)만 남아 있으므로 그 값으로 acc를 되살린다.
     상세 거래 목록은 요약에 이미 포함돼 있으므로 비운다(이중 집계 방지). */
  const tr = Number(e.tr) || 0, wn = Number(e.wn) || 0, pl = Number(e.pl) || 0, pf = Number(e.pf) || 0, mdd = Number(e.mdd) || 0;
  if (tr > 0 || pl !== 0) {
    const gp = pf > 1 ? (pl * pf) / Math.max(1e-9, pf - 1) : Math.max(0, pl);
    const gl = Math.max(0, gp - pl);
    const a = emptyAcc();
    a.n = tr; a.w = wn; a.pnl = pl; a.cum = pl; a.gp = Math.max(0, gp); a.gl = gl; a.mdd = mdd;
    if (Array.isArray(e.rg) && e.rg.length === 3) a.reg = e.rg.map((r) => [Number(r[0]) || 0, Number(r[1]) || 0, Number(r[2]) || 0, Number(r[3]) || 0]);
    if (Array.isArray(e.sn) && e.sn.length === 3) a.ses = e.sn.map((r) => [Number(r[0]) || 0, Number(r[1]) || 0]);
    if (Array.isArray(e.sd) && e.sd.length === 2) {
      a.side = {
        long: [Number(e.sd[0][0]) || 0, Number(e.sd[0][1]) || 0, 0, 0, 0],
        short: [Number(e.sd[1][0]) || 0, Number(e.sd[1][1]) || 0, 0, 0, 0],
      };
    }
    b.acc = a;
    b.trades = [];
  }
  return b;
}

/**
 * 💀 퇴출 이력(server.evictions) — 퇴출된 봇 1마리의 경량 기록.
 *  · refillSlot이 슬롯을 신인으로 덮어쓰기 전에 이 함수로 남긴다 → 1주일 뒤에도 "누가 몇 마리 나갔나"를 셀 수 있다.
 *  · 보관: 최근 14일 · 최대 300건(ts 내림차순). Firebase 저장량은 300건 × 0.2KB ≈ 60KB로 고정.
 */
function evictionRec(deadBot, now, rep) {
  /* 봇의 승·패는 저장 필드가 아니라 누적 카운터(bot.acc)에서 계산된다 — 통계 계산이 실패해도 기록은 남긴다 */
  const st = (() => { try { return statsAll(deadBot) || {}; } catch (_) { return deadBot.stats || {}; } })();
  return {
    ts: deadBot.bankruptAt || now,
    id: deadBot.id,
    name: deadBot.name,
    gen: deadBot.generation || 1,
    lev: (deadBot.cfg && deadBot.cfg.lev) || 1,
    strategy: (deadBot.cfg && deadBot.cfg.strategyMode) || "",
    alloc: deadBot.allocMode || "allin",
    eq: Math.round(deadBot.lastEquity || deadBot.equity || deadBot.cash || 0),
    wins: Number(st.wins) || 0,
    losses: Number(st.losses) || 0,
    reason: deadBot.evictReason || (deadBot.death && deadBot.death.primary) || "bankrupt",
    replacedBy: rep ? rep.name : null,
  };
}
/** 14일 창 밖·300건 초과 기록 정리(ts 내림차순 유지) */
function trimEvictions(list, now) {
  const cut = now - EVICT_KEEP_MS;
  return (Array.isArray(list) ? list : [])
    .filter((e) => e && Number(e.ts) >= cut)
    .sort((a, b) => (Number(b.ts) || 0) - (Number(a.ts) || 0))
    .slice(0, EVICT_MAX);
}
/** 퇴출 1건 적재 — 같은 봇·같은 퇴출 시각(±60초)은 중복으로 보아 다시 넣지 않는다(크론·마이그레이션이 겹치거나 같은 봇을 두 번 처리해도 1건) */
function pushEviction(server, rec, now) {
  if (!server || !rec || !rec.id) return null;
  const list = Array.isArray(server.evictions) ? server.evictions : [];
  const q = Array.isArray(server.evQueue) ? server.evQueue : (server.evQueue = []);
  const dup = [...list, ...q].some((e) => e && e.id === rec.id && Math.abs((Number(e.ts) || 0) - Number(rec.ts)) < 60000);
  if (dup) return null;
  q.push(rec);
  return rec;
}
/** v7.6 — 이번 크론에 쌓인 퇴출 기록을 evict.json에 반영(바뀐 게 있을 때만 읽고 쓴다) */
async function flushEvictions(server, now) {
  const q = Array.isArray(server.evQueue) ? server.evQueue : [];
  if (!q.length) return 0;
  let list = [];
  try { list = (await readJSON(URL_EVICT)) || []; } catch (_) { list = []; }
  if (!Array.isArray(list)) list = [];
  let added = 0;
  for (const rec of q) {
    const dup = list.some((e) => e && e.id === rec.id && Math.abs((Number(e.ts) || 0) - Number(rec.ts)) < 60000);
    if (!dup) { list.push(rec); added += 1; }
  }
  list = trimEvictions(list, now);
  try { await writeJSON(URL_EVICT, list); } catch (_) {}
  server.evict7d = list.filter((e) => e && Number(e.ts) >= now - 7 * 86400000).length;
  delete server.evQueue;
  return added;
}
function addEviction(server, deadBot, now, rep) {
  if (!server || !deadBot || !deadBot.id) return null;
  return pushEviction(server, evictionRec(deadBot, now, rep), now);
}
/** 1회 보완 — server.events에 아직 남아 있는 type=bankrupt 항목을 퇴출 이력으로 옮긴다(배포 직전 퇴출분 구제) */
function backfillEvictions(server, now) {
  const evs = Array.isArray(server && server.events) ? server.events : [];
  let added = 0;
  for (const ev of evs) {
    if (!ev || ev.type !== "bankrupt" || !ev.id) continue;
    const rec = {
      ts: Number(ev.ts) || now, id: ev.id, name: ev.n || ev.id, gen: 1, lev: 1, strategy: "",
      alloc: "allin", eq: Math.round(Number(ev.eq) || 0), wins: 0, losses: 0, reason: "bankrupt",
      replacedBy: null, est: true,
    };
    if (Number(rec.ts) < now - EVICT_KEEP_MS) continue;
    if (pushEviction(server, rec, now)) added += 1;
  }
  return added;
}

/**
 * v7.5 빈자리 즉시 총원 — 퇴출된 봇의 슬롯에 같은 풀의 생존 봇을 뼈대로 한 신인을 넣는다.
 *  · 일반 정예 25 퇴출 → **일반 25 풀 안에서만** 부모 선택 (상위 1~5등 생존 봇의 strategy·allocMode 승계 + 변주)
 *  · 고배 75 퇴출 → **고배 75 풀 안에서만** 부모 선택 (pickHighLevParent — 뼘승률 차단 3조건 우선)
 *  · 25/75 비율이 무너지지 않는다 · 새 1억 원 시드 · gen = max(기존)+1 · 다른 샤드를 읽지 않는다(인덱스 요약만)
 */
function refillSlot(idx, shardBots, shId, deadBot, now, server, deaths) {
  if (!deadBot || !shardBots) return null;
  const isHl = isHighLev(deadBot);
  const price = Number(server && server.ind && server.ind.price) || 0;
  const cands = [];
  for (const id of idx.order) {
    const e = idx.sum[id];
    if (!e || e.id === deadBot.id || e.bk || !e.e) continue;
    if (isHighLev(e) !== isHl) continue;          // 25/75 비율 유지 — 같은 풀에서만 부모를 고른다
    cands.push({ e, score: idxScore(e) });
  }
  const gen = idx.order.reduce((m, id) => Math.max(m, Number((idx.sum[id] || {}).gn) || 1), 1) + 1;
  const leaked = [];
  if (deadBot.death && !deadBot.deathLogged) { deadBot.deathLogged = true; leaked.push(deadBot.death); }
  const notes = mergeDeathNotes(server.deathNotes || emptyDeathNotes(), leaked);
  if (deaths) for (const d of leaked) deaths.push(d);

  /* ---------- 고배 75 슬롯 — 고배 부모(뼘승률 차단 필터) 뼈대 + 변주, 없으면 75명 프로파일에서 새로 ---------- */
  if (isHl) {
    /* 🦁 v8.0 — 야수는 같은 슬롯·같은 타점으로, 수익률·PF 상위 봇을 부모로 후계자를 넣는다 */
    if (isBeast(deadBot)) {
      /* 🍯 v8.2 — 반꿀은 같은 슬롯에 같은 반전 설정으로 다시 넣는다(야수8 후계자로 바뀌지 않는다) */
      if (isBankkul(deadBot)) {
        const bot = newBankkulBot(deadBot.id, now, gen);
        addEviction(server, deadBot, now, bot);
        shardBots[deadBot.id] = bot;
        idx.shards[shId] = idx.shards[shId] || [];
        if (!idx.order.includes(bot.id)) idx.order.push(bot.id);
        idx.sum[bot.id] = idxEntry(bot);
        delete idx.pos[bot.id];
        server.gen = Math.max(Number(server.gen) || 1, gen);
        server.deathNotes = notes;
        return { id: bot.id, name: bot.name, from: deadBot.id, fromName: deadBot.name, allocMode: null, gen, highlev: true, beast: BANK_SRC, bankkul: 1 };
      }
      const bi = Number(deadBot.beast) || Number((deadBot.cfg && deadBot.cfg.beastIdx) || 1);
      const parent = pickBeastParent(idx, deadBot.id);
      /* 🧬 v8.5 P3 — 오답 노트(notes)를 후계자에게 넘긴다. v8.5 이전에는 부모 설정만 물려줬다 */
      const bot = newBeastBot(deadBot.id, bi, now, gen, parent, notes);
      /* 🧪 v8.5 — A/B 대조군 봇이 교체되면 후계자도 대조군으로 남긴다(실험군이 섞이지 않게) */
      if (deadBot.cfg && Number(deadBot.cfg.beastNoR1) > 0) bot.cfg.beastNoR1 = 1;
      addEviction(server, deadBot, now, bot);
      shardBots[deadBot.id] = bot;
      idx.shards[shId] = idx.shards[shId] || [];
      if (!idx.order.includes(bot.id)) idx.order.push(bot.id);
      idx.sum[bot.id] = idxEntry(bot);
      delete idx.pos[bot.id];
      server.gen = Math.max(Number(server.gen) || 1, gen);
      server.deathNotes = notes;
      return { id: bot.id, name: bot.name, from: parent ? parent.id : deadBot.id, fromName: parent ? parent.n : deadBot.name, allocMode: null, gen, highlev: true, beast: bi };
    }
    /* 🧪 v7.7 — 오답테스트 슬롯은 실험을 이어간다: 같은 타점·오답컷으로 새 1억 원 봇을 다시 넣는다(변주 없음) */
    if (isSq(deadBot)) {
      /* 🛡 v7.13 — S조 슬롯은 같은 규격으로 새 1억 원 봇을 다시 넣는다(변주 없음) */
      const qi = Number(deadBot.sq) || Number((deadBot.cfg && deadBot.cfg.sqIdx) || 1);
      const bot = newSqBot(deadBot.id, qi, now, gen);
      addEviction(server, deadBot, now, bot);
      shardBots[deadBot.id] = bot;
      idx.shards[shId] = idx.shards[shId] || [];
      if (!idx.order.includes(bot.id)) idx.order.push(bot.id);
      idx.sum[bot.id] = idxEntry(bot);
      delete idx.pos[bot.id];
      server.gen = Math.max(Number(server.gen) || 1, gen);
      server.deathNotes = notes;
      return { id: bot.id, name: bot.name, from: deadBot.id, fromName: deadBot.name, allocMode: null, gen, highlev: true, sq: sqDef(qi).i };
    }
    if (isWrongTest(deadBot)) {
      const wi = Number(deadBot.wt) || Number((deadBot.cfg && deadBot.cfg.wtIdx) || 1);
      const cfg = wrongtestCfg(wi);
      const bot = newBot(deadBot.id, wtName(wi).slice(0, 24), deadBot.author || "APEX 오답테스트", now, {
        cfg, seed: DEF_SEED, gen, mx: null, seedPct: FULL_SEED_PCT, highlev: true, hlGroup: HL_GROUPS.includes(deadBot.hlGroup) ? deadBot.hlGroup : "A",
        strat: "highlev", tier: "오답테스트", filt: `오답${wtDef(wi).i}`, grp: "highlev", tag: "highlev", filters: DEF_FILTERS(), allocMode: "allin",
      });
      bot.wt = wtDef(wi).i;
      bot.wtVer = WT_VER;
      bot.enabled = true;
      addEviction(server, deadBot, now, bot);
      log(bot, "info", `🧪 오답테스트 ${wtDef(wi).i} 재투입(v${WT_VER}) · ${wtDef(wi).label} · ${cfg.lev}x · TP1 ${cfg.tp1}% / SL ${cfg.sl}% · 오답 컷 유지`);
      shardBots[deadBot.id] = bot;
      idx.shards[shId] = idx.shards[shId] || [];
      if (!idx.order.includes(bot.id)) idx.order.push(bot.id);
      idx.sum[bot.id] = idxEntry(bot);
      delete idx.pos[bot.id];
      server.gen = Math.max(Number(server.gen) || 1, gen);
      server.deathNotes = notes;
      return { id: bot.id, name: bot.name, from: deadBot.id, fromName: deadBot.name, allocMode: "allin", gen, highlev: true, wrongtest: wtDef(wi).i };
    }
    const parent = pickHighLevParent(cands, deadBot.id, price);
    /* v7.5b — 살아남은 승자의 조(A/B/C · 비중·SL 성향)를 그대로 물려받는다 */
    const grp = parent ? (HL_GROUPS.includes(parent.hg) ? parent.hg : (Number(parent.sm) > 0 ? "C" : (Number(parent.mp) < 90 ? "B" : "A")))
      : HL_GROUPS[hashOf(deadBot.id) % HL_GROUPS.length];
    const prof = hl75Profile(hashOf(deadBot.id) % 30, grp);
    const baseCfg = parent ? cfgFromIdx(parent) : prof.cfg;
    const cfg = highlevMutate(baseCfg, null, grp);
    const setup = hlSetupOf(cfg);
    const nm = `[고배${cfg.lev}x·${HL_SETUP_TAG[setup]}]`;
    const bot = newBot(deadBot.id, nm.slice(0, 24), deadBot.author || "APEX 고배", now, {
      cfg, seed: DEF_SEED, gen, mx: null, seedPct: Number(cfg.marginPct) || FULL_SEED_PCT, highlev: true, hlGroup: grp,
      strat: "highlev", tier: HL_SETUP_TAG[setup], filt: `고배${cfg.lev}x`,
      grp: "highlev", tag: "highlev", filters: DEF_FILTERS(), allocMode: "allin", parent: parent ? parent.id : "",
    });
    bot.enabled = true;
    bot.parentName = parent ? parent.n : "v7.5 75명 프로파일";
    addEviction(server, deadBot, now, bot);
    log(bot, "info", `🧬 고배 신인 즉시 투입 · 부모 ${parent ? parent.n : "(75명 프로파일)"} · ${grp}조 → ${cfg.lev}x · ${HL_SETUP_TAG[setup]} · 비중 ${cfg.marginPct}% · TP1 ${cfg.tp1}%(${Math.round(cfg.tp1Frac * 100)}% 전량 익절) / TP2 ${cfg.tp2}% · SL ${cfg.slAtrMult ? `${cfg.slAtrMult}×ATR(0.5~1.0%)` : cfg.sl + "%"} · volMin 0·급변컷 off·쿨타임 0`);
    shardBots[deadBot.id] = bot;
    idx.shards[shId] = idx.shards[shId] || [];
    if (!idx.order.includes(bot.id)) idx.order.push(bot.id);
    idx.sum[bot.id] = idxEntry(bot);
    delete idx.pos[bot.id];
    server.gen = Math.max(Number(server.gen) || 1, gen);
    server.deathNotes = notes;
    return { id: bot.id, name: bot.name, from: parent ? parent.id : null, fromName: parent ? parent.n : null, allocMode: "allin", gen, highlev: true, hlGroup: grp };
  }

  /* ---------- 일반 정예 25 슬롯 ---------- */
  if (!cands.length) return null;
  cands.sort((a, b) => b.score - a.score);
  const top = cands.slice(0, 5);
  const donor = top[hashOf(deadBot.id) % top.length].e;
  const cfg = mutateCfg({ cfg: cfgFromIdx(donor) }, () => 0.5 + Math.random() * 0.5);
  const baseCfg = cfg;
  const donorsAlloc = donor.ac >= 0 && ALLOC_BY_CODE[donor.ac] ? ALLOC_BY_CODE[donor.ac] : allocForBot({ cfg }, hashOf(deadBot.id));
  const am = ALLOC[donorsAlloc].kind === "avg" && guardSL(Math.max(Number(baseCfg.sl) || 0.8, AVG_LEG_SL_MIN), baseCfg.lev) < AVG_LEG_SL_MIN - 0.01
    ? "allin" : donorsAlloc;   // 청산 거리가 좀아 물타기 계단을 담지 못하는 봇은 원샷으로
  const stage = Math.min(3, Math.max(1, gen - 1));   // v8.5 P3 — gen 174가 모든 자식을 6단계(레버 5x·비중 15%)로 만들던 폭주 차단(상한 3)
  const rem = applyRemedies(baseCfg, DEF_FILTERS(), notes, { stage });
  const nm = `[${donor.st || "리그"}·${donor.ti || "변주"}·${donor.fi || "기본"}]G${gen}`;
  const bot = newBot(deadBot.id, nm.slice(0, 24), deadBot.author || "APEX 리그", now, {
    cfg: rem.cfg, seed: DEF_SEED, gen, mx: null, seedPct: Number(rem.cfg.marginPct) || FULL_SEED_PCT, highlev: false,
    strat: donor.st, tier: donor.ti, filt: donor.fi,
    grp: donor.g || deadBot.grp, tag: deadBot.tag || "league",
    filters: rem.filters, allocMode: am, parent: donor.id,
  });
  bot.enabled = true;
  bot.parentName = donor.n;
  /* 💀 퇴출 이력 — 신인으로 덮어쓰기 전에 원래 봇의 마지막 모습을 남긴다(슬롯 하나당 정확히 1건) */
  addEviction(server, deadBot, now, bot);
  log(bot, "info", `🧬 신인 즉시 투입 · ${donor.n} 뼈대(${ALLOC[am].label}) → ${rem.cfg.lev}x · SL ${rem.cfg.sl}% · TP ${rem.cfg.tp1}/${rem.cfg.tp2}%${rem.fixes.length ? ` · 오답 노트 ${rem.fixes.join("·")}` : ""}`);
  shardBots[deadBot.id] = bot;
  idx.shards[shId] = idx.shards[shId] || [];
  if (!idx.order.includes(bot.id)) idx.order.push(bot.id);
  idx.sum[bot.id] = idxEntry(bot);
  delete idx.pos[bot.id];
  server.gen = Math.max(Number(server.gen) || 1, gen);
  server.deathNotes = notes;
  return { id: bot.id, name: bot.name, from: donor.id, fromName: donor.n, allocMode: am, gen };
}

/** v7.3 1회 마이그레이션 — 전 봇에 투입 방식·비중 98% 배정 + 1,500만 원 미만 봇 즉시 정리·충원 (멱등) */
async function fullSeedAll(idx, now, server) {
  const price = Number(server && server.ind && server.ind.price) || 0;
  const out = { ok: true, scanned: 0, changed: 0, culled: 0, refilled: 0, byMode: {}, seedPct: FULL_SEED_PCT, deaths: 0 };
  const deaths = [];
  for (let i = 0; i < SHARDS; i++) {
    const data = await readShard(i);
    let ch = false;
    for (const id of Object.keys(data.bots || {})) {
      let bot = data.bots[id];
      if (!bot || typeof bot !== "object") continue;
      out.scanned += 1;
      bot = normalizeBot(bot);
      if (!bot.id) bot.id = id;
      const eq = price > 0 ? equityOf(bot, price) : null;
      const dead = bot.bankrupt || (bot.seed === DEF_SEED && eq != null && eq <= BANKRUPT_EQ);
      if (dead) {
        if (!bot.bankrupt) {
          if (bot.pos) finishTrade(bot, now, price, "BANKRUPT", []);
          bot.bankrupt = true; bot.bankruptAt = now; bot.enabled = false;
          bot.death = classifyDeath(bot, "bankrupt"); bot.deathLogged = false;
          log(bot, "risk", `💀 1,500만 원 미만 퇴출 · 총 자산 ${fmt(eq)}원 · 포지션 청산 후 신인 교체`);
        }
        const rep = refillSlot(idx, data.bots, i, bot, now, server, deaths);
        if (rep) { out.culled += 1; out.refilled += 1; ch = true; continue; }
      }
      const seq = idx.order.indexOf(id);
      /* v7.5 고배 슬롯 보정 — highlev인데 v7.5 규격(20~70x·제약 해제·승률 특화 TP1)을 벗어나면 프로파일을 다시 맞춘다 */
      if (isHighLev(bot) && !hlConforms(bot.cfg, bot.hlGroup)) {
        const lev = Math.max(20, Math.min(70, Number(bot.cfg.lev) || 30));
        const setup = hlSetupOf(bot.cfg);
        const g0 = HL_GROUPS.includes(bot.hlGroup) ? bot.hlGroup : hlGroupOf(bot);
        bot.hlGroup = g0;
        bot.cfg = highlev75Cfg(lev, setup, hashOf(bot.id) % 30, g0);
        bot.cfg.marginPct = FULL_SEED_PCT;
        bot.allocMode = "allin";
        bot.highlev = true; bot.tag = "highlev"; bot.grp = "highlev"; bot.strat = "highlev";
        bot.tier = HL_SETUP_TAG[setup]; bot.filt = `고배${lev}x`;
        bot.name = `[고배${lev}x·${HL_SETUP_TAG[setup]}]`;
        log(bot, "config", `♻️ 고배 슬롯 보정 · ${lev}x · ${HL_SETUP_TAG[setup]} · 원샷 98%`);
        idxSync(idx, bot, i);
        ch = true;
        out.repaired = (out.repaired || 0) + 1;
        data.bots[id] = bot;
        const m2 = allocOf(bot); if (m2) out.byMode[m2] = (out.byMode[m2] || 0) + 1;
        continue;
      }
      if (assignAllocFor(bot, seq < 0 ? out.scanned : seq)) {
        ch = true; out.changed += 1;
        log(bot, "config", `💰 시드 98% 풀 활용 · ${ALLOC[bot.allocMode].label} · 1회 비중 기준 ${bot.cfg.marginPct}%`);
        idxSync(idx, bot, i);
      }
      const m = allocOf(bot);
      if (m) out.byMode[m] = (out.byMode[m] || 0) + 1;
      idxSync(idx, bot, i);        // v7.6 — 인덱스는 4크론마다만 갱신되므로, 일괄 마이그레이션은 여기서 항상 동기화
      data.bots[id] = bot;
    }
    if (ch) await saveShard(i, data);
  }
  out.deaths = deaths.length;
  await writeIndex(idx);
  return out;
}

/**
 * v7.5 1회 마이그레이션 — 110명 → **정예 25 + 고배 75 = 100명** 체제로 재편 (멱등).
 *  ① 일반(비고배) 봇을 성적·표본(surviveScore·수익률·승률·거래수) 순으로 정렬해 상위 25를 그대로 유지
 *     — 사용자가 직접 만든 봇(내 봇)은 성적과 무관하게 보존(자기 데이터를 지우지 않는다)
 *  ② 살아있는 고배 봇은 시드·통계 그대로 75명 안에 포함시키되 v7.5 규격(20~70x · 제약 해제 · 승률 특화 TP1)으로 재프로파일
 *  ③ 나머지 슬롯은 새 1억 원 고배 신인(20·30·40·50·60·70x · 타점 5종 고르게)으로 채워 정확히 75명
 *  ④ 4샤드 25×4로 다시 나누고, 초과분은 정리 — 결과는 항상 25/75 = 100명
 *  이미 규격을 만족하면 아무것도 바꾸지 않는다(created 0 · removed 0).
 */
/** v7.6 — 봇 종류별 샤드 배치: 정예(highlev:false) 25명은 샤드 0, 고배(highlev:true) 75명은 샤드 1~3에 25씩.
 *  매 1분 크론이 샤드 1~3만 읽으면 고배 75명 전원을 평가할 수 있고, 정예는 4크론마다 한 번만 읽으면 된다. */
function placeByType(list) {
  const byShard = Array.from({ length: SHARDS }, () => ({}));
  const el = [], hl = [];
  for (const b of list) (isHighLev(b) ? hl : el).push(b);
  const hlN = SHARDS - 1;
  el.forEach((b, k) => {
    const s = k < SHARD_CAP ? ELITE_SHARD : 1 + ((k - SHARD_CAP) % hlN);   // 정상은 전원 샤드 0
    byShard[s][b.id] = b;
  });
  hl.forEach((b, k) => { byShard[1 + (k % hlN)][b.id] = b; });
  return byShard;
}
function shardOfArr(byShard, id) {
  for (let i = 0; i < SHARDS; i++) if (byShard[i] && byShard[i][id]) return i;
  return null;
}
/** v7.6 1회 다이어트 — 기존 샤드를 새 보관 한도(거래·로그)와 1원 반올림 형식으로 다시 쓴다.
 *  넘치는 옛 거래는 acc 누적 카운터로 승계하므로 승률·PF·MDD·장세/세션 통계는 100% 보존된다. */
async function dietPass76() {
  let folded = 0, bots = 0, shards = 0;
  for (let i = 0; i < SHARDS; i++) {
    const data = await readShard(i);
    let ch = false;
    for (const id of Object.keys(data.bots)) {
      const b = data.bots[id];
      accOf(b);
      while (b.trades.length > maxTradesOf(b)) { accFold(b, b.trades.shift()); folded += 1; ch = true; }
      const before = b.logs.length;
      trimLogs(b);
      if (b.logs.length !== before) ch = true;
      bots += 1;
    }
    if (ch) { await saveShard(i, data); shards += 1; }
  }
  return { folded, bots, shards };
}
/** v7.6 1회 마이그레이션 — 정예·고배를 타입별 샤드로 재배치(시드·통계·포지션 그대로, 멱등) */
async function leagueLayout(idx, now) {
  const datas = [];
  for (let i = 0; i < SHARDS; i++) datas[i] = await readShard(i);
  const all = [];
  for (let i = 0; i < SHARDS; i++) {
    const bots = (datas[i] && datas[i].bots) || {};
    for (const id of Object.keys(bots)) { const b = bots[id]; if (!b) continue; if (!b.id) b.id = id; all.push(b); }
  }
  if (!all.length) return { ok: false, error: "봇이 없습니다" };
  const byShard = placeByType(all);
  const next = byShard.map((m) => Object.keys(m).sort().join(","));
  const cur = (idx.shards || []).map((a) => a.slice().sort().join(","));
  let moved = 0;
  for (let i = 0; i < SHARDS; i++) if (cur[i] !== next[i]) moved += 1;
  const lens = byShard.map((m) => Object.keys(m).length);
  const hlN = all.filter((b) => isHighLev(b)).length;
  if (!moved) return { ok: true, moved: 0, unchanged: true, shards: lens, elite: lens[ELITE_SHARD] || 0, highlev: hlN };
  for (let i = 0; i < SHARDS; i++) await saveShard(i, { bots: byShard[i] });
  idx.shards = byShard.map((m) => Object.keys(m));
  idx.order = []; idx.pos = {}; idx.sum = {};
  for (let i = 0; i < SHARDS; i++) {
    for (const id of idx.shards[i]) {
      const b = byShard[i][id];
      idx.order.push(id);
      idx.sum[id] = idxEntry(b, now);
      if (b.pos) idx.pos[id] = i;
    }
  }
  await writeIndex(idx);
  return { ok: true, moved, shards: lens, elite: lens[ELITE_SHARD] || 0, highlev: hlN };
}
async function leagueReorg75(idx, now, server, opts) {
  const o = opts || {};
  const price = Number(server && server.ind && server.ind.price) || 0;
  const out = { ok: true, elite: 0, highlev: 0, botsTotal: 0, keptNormal: 0, keptHighlev: 0, created: 0, removed: 0, changed: 0,
    userKept: [], preserved: [], removedIds: [], shards: [0, 0, 0, 0], unchanged: false, levs: {}, setups: {} };
  const data = {};
  for (let i = 0; i < SHARDS; i++) data[i] = await readShard(i);
  const all = [];
  for (let i = 0; i < SHARDS; i++) {
    const bots = (data[i] && data[i].bots) || {};
    for (const id of Object.keys(bots)) {
      const b = normalizeBot(bots[id]);
      if (!b || typeof b !== "object") continue;
      if (!b.id) b.id = id;
      all.push({ b, sh: i });
    }
  }
  if (!all.length) return { ...out, ok: false, error: "봇이 없습니다", botsTotal: 0 };

  /* ---------- ① 일반 정예 25 ---------- */
  const userBots = all.filter((x) => !isHighLev(x.b) && x.b.tag !== "league");
  const normal = all.filter((x) => !isHighLev(x.b) && x.b.tag === "league");
  const sc = (x) => { const s = surviveScore(x.b); return s.score * (s.lowSample ? Math.min(1, (Number(s.trades) || 0) / MIN_TRADES) : 1); };
  normal.forEach((x) => { x.sc = sc(x); });
  normal.sort((a, b) => (b.sc - a.sc) || ((Number((b.b.lastEquity || b.b.equity)) || 0) - (Number((a.b.lastEquity || a.b.equity)) || 0)));
  const userKeep = userBots.slice(0, ELITE_N);                                  // 내 봇은 먼저 보존
  const keepNormal = [...userKeep, ...normal.slice(0, Math.max(0, ELITE_N - userKeep.length))];

  /* ---------- ② 고배 75 — 살아있는 고배 봇은 시드·통계 보존 + v7.5 규격 재적용 (🧪 오답테스트 10명은 그대로 보존) ---------- */
  const wtBots = all.filter((x) => isHighLev(x.b) && isProtectedHl(x.b));   // 🧪 오답테스트 + 🛡 S조(v7.13) 보존
  const hlBots = all.filter((x) => isHighLev(x.b) && !isProtectedHl(x.b));
  hlBots.forEach((x) => { x.sc = sc(x); });
  hlBots.sort((a, b) => (b.sc - a.sc));
  const hlQuota = Math.max(0, HIGHLY_N - wtBots.length);        // 오답테스트 10명을 빼고 남는 고배 자리
  const keepHl = hlBots.slice(0, hlQuota);
  /* 100명이 차 있는 체제에서만 75명까지 새 신인으로 메운다(그보다 적게 돌고 있으면 있는 만큼만 재편) */
  const fillTo = all.length >= BOT_CAP ? hlQuota : keepHl.length;
  const need = Math.max(0, fillTo - keepHl.length);
  out.elite = keepNormal.length;
  out.highlev = keepHl.length + need + wtBots.length;
  out.keptNormal = keepNormal.length;
  out.keptHighlev = keepHl.length + wtBots.length;

  /* 멱등 판정 — 이미 25/75 · 4×25 · 고배 규격을 만족하면 아무것도 바꾸지 않는다 */
  const shardLens = (idx.shards || []).map((a) => a.length);
  const conform = all.length === BOT_CAP && keepNormal.length === ELITE_N && (hlBots.length + wtBots.length) === HIGHLY_N    && shardLens.length === SHARDS && shardLens.every((n) => n === SHARD_SOFT)
    && keepHl.every((x) => x.b.tag === "highlev" && x.b.grp === "highlev" && hlConforms(x.b.cfg, x.b.hlGroup))
    && wtBots.every((x) => (isSq(x.b) ? sqConforms(x.b.cfg) : wtConforms(x.b.cfg)))
    && (wtBots.length ? true : HL_GROUPS.every((g) => hlBots.filter((x) => hlGroupOf(x.b) === g).length === HL_GROUP_N));
  if (conform) { out.unchanged = true; out.botsTotal = all.length; out.created = 0; out.removed = 0; out.changed = 0; return out; }

  /* 정예 25 — 고배 필드·태그만 정리하고 시드·통계·보유 포지션은 그대로 둔다 */
  keepNormal.forEach((x) => {
    x.b.highlev = false;
    if (x.b.tag === "highlev") x.b.tag = "league";
    if (x.b.grp === "highlev") x.b.grp = "";
  });

  keepHl.forEach((x, k) => {
    const b = x.b;
    const oldLev = Number(b.cfg && b.cfg.lev) || 30;
    const lev = HL_LEVS.reduce((best, L) => (Math.abs(L - oldLev) < Math.abs(best - oldLev) ? L : best), HL_LEVS[0]);   // 20~70 사다리로 내림
    const setup = hlSetupOf(b.cfg);
    const g = HL_GROUPS[k % HL_GROUPS.length];                                             // A/B/C 25명씩 균등
    b.cfg = highlev75Cfg(lev, setup, k + (Number(b.gen) || 1), g);
    b.allocMode = "allin";
    b.hlGroup = g;
    b.highlev = true; b.tag = "highlev"; b.grp = "highlev"; b.strat = "highlev";
    b.tier = HL_SETUP_TAG[setup]; b.filt = `고배${lev}x`;
    b.name = `[고배${lev}x·${HL_SETUP_TAG[setup]}]`.slice(0, 24);
    log(b, "config", `⚡ v7.5 고배 75 규격 적용 · ${g}조 · ${lev}x · ${HL_SETUP_TAG[setup]} · 비중 ${b.cfg.marginPct}% · TP1 ${b.cfg.tp1}%(${Math.round(b.cfg.tp1Frac * 100)}% 전량 익절) · SL ${b.cfg.slAtrMult ? `${b.cfg.slAtrMult}×ATR(0.5~1.0%)` : b.cfg.sl + "%"} · volMin 0 · 급변컷 off · 쿨타임 0 · 1h역행 해제`);
    out.preserved.push({ id: b.id, name: b.name, lev, setup, group: g, seed: b.seed, trades: (statsAll(b).trades || 0) });
  });

  /* ---------- ③ 빈 고배 슬롯 — 새 1억 원 고배 신인 ---------- */
  const usedIds = new Set(all.map((x) => x.b.id));
  const fresh = [];
  let seq = 0;
  for (let k = 0; k < need; k++) {
    const g = HL_GROUPS[(keepHl.length + k) % HL_GROUPS.length];
    const prof = hl75Profile(keepHl.length + k, g);
    let id = "";
    do { id = "H7" + String(++seq).padStart(3, "0"); } while (usedIds.has(id));
    usedIds.add(id);
    const bot = newBot(id, prof.name.slice(0, 24), "APEX 고배", now, {
      cfg: prof.cfg, seed: DEF_SEED, gen: 1, mx: null, seedPct: Number(prof.cfg.marginPct) || FULL_SEED_PCT, highlev: true, hlGroup: g,
      strat: "highlev", tier: prof.label, filt: `고배${prof.lev}x`, grp: "highlev", tag: "highlev", allocMode: "allin",
    });
    bot.enabled = true;
    log(bot, "info", `⚡ 고배 75 신인 투입 · ${g}조 · ${prof.lev}x · ${prof.label} · 비중 ${prof.cfg.marginPct}% · TP1 ${prof.cfg.tp1}%(${Math.round(prof.cfg.tp1Frac * 100)}% 전량 익절) / TP2 ${prof.cfg.tp2}% · SL ${prof.cfg.slAtrMult ? `${prof.cfg.slAtrMult}×ATR` : prof.cfg.sl + "%"} · 진입 제약 완전 해제`);
    fresh.push({ b: bot, isNew: true });
  }
  const keepHlAll = [...keepHl, ...fresh];

  /* ---------- ④ 초과분 정리 + 4샤드 25×4 재배치 (🧪 오답테스트 10명 포함) ---------- */
  const finalList = [...keepNormal.map((x) => x.b), ...keepHlAll.map((x) => x.b), ...wtBots.map((x) => x.b)];
  const finalIds = new Set(finalList.map((b) => b.id));
  for (const x of all) if (!finalIds.has(x.b.id)) out.removedIds.push(x.b.id);
  out.removed = out.removedIds.length;
  out.created = fresh.length;
  out.botsTotal = finalList.length;
  out.changed = out.created + out.removed;

  /* 샤드 다시 채우기 — 정예 25는 샤드 0, 고배 75는 샤드 1~3에 25씩(v7.6 매 1분 실행 배치) */
  const byShard = placeByType(finalList);
  for (let i = 0; i < SHARDS; i++) {
    await saveShard(i, { bots: byShard[i] });
    out.shards[i] = Object.keys(byShard[i]).length;
  }
  /* 인덱스 재구성 */
  idx.shards = byShard.map((m) => Object.keys(m));
  idx.order = finalList.map((b) => b.id);
  idx.sum = {}; idx.pos = {};
  finalList.forEach((b) => {
    idx.sum[b.id] = idxEntry(b, now);
    if (b.pos) idx.pos[b.id] = shardOfArr(byShard, b.id);
  });
  idx.reorgAt = now;
  await writeIndex(idx);

  out.groups = { A: 0, B: 0, C: 0 };
  for (const b of finalList) {
    if (b.highlev) {
      const lev = Number(b.cfg.lev) || 0;
      out.levs[lev] = (out.levs[lev] || 0) + 1;
      const st2 = hlSetupOf(b.cfg);
      out.setups[st2] = (out.setups[st2] || 0) + 1;
      const g2 = hlGroupOf(b);
      out.groups[g2] = (out.groups[g2] || 0) + 1;
    }
  }
  out.userKept = keepNormal.filter((x) => x.b.tag !== "league").map((x) => ({ id: x.b.id, name: x.b.name }));
  if (server) {
    server.botsTotal = out.botsTotal;
    server.split = { elite: out.elite, highlev: out.highlev, total: out.botsTotal, at: now, atKst: kstStr(now) };
    server.lastReorg = { at: now, atKst: kstStr(now), created: out.created, removed: out.removed, keptNormal: out.keptNormal, keptHighlev: out.keptHighlev, levs: out.levs, setups: out.setups };
  }
  return out;
}

/**
 * v7.5b 1회 마이그레이션 — 고배 75명을 A/B/C 3개 조 25명씩으로 섞어 대결시킨다(멱등).
 *  A조: 비중 98% · 타이트 SL 0.2~0.45% · TP1 0.3~0.6% + 100% 전량 익절   (v7.6)
 *  B조: 같은 타이트 SL/TP1 규격 + marginPct = clamp(round(1400/lev), 20, 98)
 *  C조: SL = 1.2×ATR(0.5~1.0% 클램프, guardSL로 청산선 안쪽) + marginPct = clamp(round(1100/lev), 15, 70)
 *  · 성적 좋은 봇은 시드·통계·포지션 그대로 두고 조 성향(비중·SL)만 다시 입힌다.
 *  · 생존점수 순으로 A→B→C 를 돌려 배정해 세 조의 전력이 비슷하게 맞는다.
 */
async function leagueMix75(idx, now, server, opts) {
  const out = { ok: true, scanned: 0, highlev: 0, changed: 0, groups: { A: 0, B: 0, C: 0 }, unchanged: false, shards: [], kept: [] };
  const data = {};
  for (let i = 0; i < SHARDS; i++) data[i] = await readShard(i);
  const bots = [];
  for (let i = 0; i < SHARDS; i++) {
    for (const id of Object.keys((data[i] && data[i].bots) || {})) {
      const b = normalizeBot(data[i].bots[id]);
      if (!b || !isHighLev(b)) continue;
      b.id = b.id || id;
      if (isProtectedHl(b)) continue;        // 🧪🛡 오답테스트 10명은 A/B/C 혼합 배정에서 제외(오답 컷·손절 설정 보존)
      bots.push({ b, sh: i });
    }
  }
  if (!bots.length) return { ...out, ok: false, error: "고배 봇이 없습니다" };
  out.scanned = bots.length;
  out.highlev = bots.length;
  /* 생존점수 높은 봇부터 A→B→C 로 돌려 배정 → 각 조에 강·약이 고르게 섞인다 */
  bots.forEach((x) => { const s = surviveScore(x.b); x.sc = s.score * (s.lowSample ? Math.min(1, (Number(s.trades) || 0) / MIN_TRADES) : 1); });
  bots.sort((a, b) => (b.sc - a.sc) || (String(a.b.id) < String(b.b.id) ? -1 : 1));
  bots.forEach((x, k) => { x.g = HL_GROUPS[k % HL_GROUPS.length]; });
  const same = bots.every((x) => hlGroupOf(x.b) === x.g && hlConforms(x.b.cfg, x.g) && (!x.b.hlGroup || x.b.hlGroup === x.g));
  if (same) { out.unchanged = true; bots.forEach((x) => { out.groups[x.g] += 1; }); out.kept = bots.map((x) => ({ id: x.b.id, group: x.g })); return out; }
  const dirty = {};
  bots.forEach((x, k) => {
    const b = x.b;
    const oldLev = Number(b.cfg && b.cfg.lev) || 30;
    const lev = HL_LEVS.reduce((best, L) => (Math.abs(L - oldLev) < Math.abs(best - oldLev) ? L : best), HL_LEVS[0]);
    const setup = hlSetupOf(b.cfg);
    b.cfg = highlev75Cfg(lev, setup, k + (Number(b.gen) || 1), x.g);
    b.hlGroup = x.g;
    b.highlev = true; b.tag = "highlev"; b.grp = "highlev"; b.strat = "highlev";
    b.tier = HL_SETUP_TAG[setup]; b.filt = `고배${lev}x`;
    b.name = `[고배${lev}x·${HL_SETUP_TAG[setup]}]`.slice(0, 24);
    b.allocMode = "allin";
    log(b, "config", `🎲 A/B/C 혼합 배정 · ${x.g}조 · ${lev}x · ${HL_SETUP_TAG[setup]} · 비중 ${b.cfg.marginPct}% · SL ${b.cfg.slAtrMult ? `${b.cfg.slAtrMult}×ATR(0.5~1.0%)` : b.cfg.sl + "%"} · TP1 ${b.cfg.tp1}%(${Math.round(b.cfg.tp1Frac * 100)}% 전량 익절)`);
    data[x.sh].bots[b.id] = b;
    idxSync(idx, b, x.sh);
    dirty[x.sh] = true;
    out.changed += 1;
    out.groups[x.g] += 1;
    out.kept.push({ id: b.id, group: x.g, lev, setup, marginPct: b.cfg.marginPct, sl: b.cfg.slAtrMult ? `1.2×ATR` : b.cfg.sl, trades: statsAll(b).trades || 0 });
  });
  for (const k of Object.keys(dirty)) await saveShard(Number(k), data[k]);
  await writeIndex(idx);
  if (server) {
    server.lastMix = { at: now, atKst: kstStr(now), groups: out.groups, changed: out.changed };
    server.split = { ...(server.split || {}), elite: (idx.order || []).filter((id) => idx.sum[id] && !isHighLev(idx.sum[id])).length, highlev: bots.length, total: (idx.order || []).length, at: now, atKst: kstStr(now), mix: out.groups };
  }
  return out;
}

/** 🛡 v7.13 S조 봇 1명 생성(슬롯 id 재사용) */
function newSqBot(id, i, now, gen) {
  const d = sqDef(i);
  const cfg = sqCfg(d.i);
  const bot = newBot(id, sqName(d.i).slice(0, 24), "APEX S조", now, {
    cfg, seed: DEF_SEED, gen: gen || 1, mx: null, highlev: true, hlGroup: "S",
    strat: "highlev", tier: "S조", filt: `S${d.i}`, grp: "highlev", tag: "highlev", filters: DEF_FILTERS(), allocMode: null,
  });
  bot.allocMode = null;
  bot.sq = d.i;
  bot.sqVer = SQ_VER;
  bot.enabled = true;
  log(bot, "config", `🛡 S조 ${d.i} 투입 · ${d.label} · ${d.lev}x · 1회 손실 ${d.risk}% 고정 · TP1 ≥${d.key === "meanrev" ? SQ_MR_TP1_MIN : SQ_TP1_MIN}%에서 ${Math.round(cfg.tp1Frac * 100)}% 익절 → 본절+${SQ_BE_BUF}%${cfg.trailAtrMult ? ` · 남은 물량 ${cfg.trailAtrMult}×ATR 트레일` : ""} · 메이커 진입 ${SQ_MAKER_FEE}% · 쏠림 회피 · 3연패 1시간 휴식 · 하루 -3% 정지`);
  return bot;
}
/**
 * 🛡 v7.13 S조 12명 투입(멱등) — 같은 번호 슬롯이 있으면 그대로, 없으면 고배 비보호 슬롯 중 생존점수·표본이 낮은 봇을 대체한다.
 *  총원(100)·샤드 배치는 그대로다(슬롯 id·샤드 재사용).
 */
async function leagueSq12(idx, now, server) {
  const out = { ok: true, ver: SQ_VER, created: 0, kept: 0, missing: [], bots: [] };
  const datas = {};
  for (let i = 0; i < SHARDS; i++) datas[i] = await readShard(i);
  const all = [];
  for (let i = 0; i < SHARDS; i++) for (const id of Object.keys(datas[i].bots || {})) { const b = datas[i].bots[id]; if (!b) continue; if (!b.id) b.id = id; all.push({ b, sh: i }); }
  if (all.length < 50) return { ...out, ok: false, error: `봇을 충분히 읽지 못했습니다(${all.length}명) — 저장소 상태를 확인하세요` };
  const byIdx = new Map();
  for (const x of all.filter((x) => isSq(x.b))) {
    const k = Number(x.b.sq) || Number((x.b.cfg && x.b.cfg.sqIdx) || 0);
    if (k >= 1 && k <= SQ_N && !byIdx.has(k)) byIdx.set(k, x);
  }
  const victims = all.filter((x) => isHighLev(x.b) && !isProtectedHl(x.b) && !x.b.pos);
  const sc = (x) => { const s2 = surviveScore(x.b); return s2.score * (s2.lowSample ? Math.min(1, (Number(s2.st.trades) || 0) / MIN_TRADES) : 1); };
  victims.forEach((x) => { x.sc = sc(x); });
  victims.sort((a, b) => (a.sc - b.sc) || (String(a.b.id) < String(b.b.id) ? -1 : 1));
  const dirty = {};
  for (const d of SQ_DEFS) {
    const have = byIdx.get(d.i);
    if (have && sqConforms(have.b.cfg)) { out.kept += 1; out.bots.push({ id: have.b.id, name: have.b.name, sq: d.i }); continue; }
    const slot = have || victims.shift() || null;
    if (!slot) { out.missing.push(d.i); continue; }
    const bot = newSqBot(slot.b.id, d.i, now, 1);
    if (!have) addEviction(server, { ...slot.b, evictReason: "sq_slot" }, now, bot);
    datas[slot.sh].bots[slot.b.id] = bot;
    idxSync(idx, bot, slot.sh);
    dirty[slot.sh] = 1;
    out.created += 1;
    out.bots.push({ id: bot.id, name: bot.name, sq: d.i, replaced: have ? null : slot.b.name });
  }
  for (const k of Object.keys(dirty)) await saveShard(Number(k), datas[k]);
  if (out.created) await writeIndex(idx);
  if (server) server.lastSq = { at: now, atKst: kstStr(now), ver: SQ_VER, created: out.created, kept: out.kept };
  return out;
}

/**
 * ✂️ v7.13 고배 성적 미달 정리 — 오답테스트·S조를 뺀 고배 봇 중
 *   ① 누적 수익률 < 0 (총자산 < 시드) 또는 ② 5전 이상 · PF < 1 인 봇을 **삭제**한다(빈자리를 채우지 않는다 = 총원 축소).
 *   서버 부담(Firebase 다운로드)을 줄이려는 목적. apply:false 면 목록만 돌려준다(드라이런).
 */
const PRUNE_MIN_TRADES = 5;
/**
 * ✂️ v8.3 리그 50명 정리 — 기본은 드라이런(아무것도 지우지 않음).
 *   · 드라이런: 전 봇의 배율·수익률·거래수·승률·PF·보호 여부와, 50명까지 줄일 '추천 제외 후보'를 돌려준다.
 *     추천 순서: ① 보호 안 된 고배(A·B·C조) 성적 미달 → ② 보호 안 된 고배 나머지(낮은 점수부터)
 *     → ③ 실험군(오답테스트·S조·야수) 성적 미달. 정예·사용자 봇은 추천하지 않는다.
 *   · 실제 삭제: { apply:true, ids:[...] } — 사람이 고른 id 목록만 지운다(추천 목록을 자동 적용하지 않음).
 *     포지션이 있으면 현재가로 청산 기록 후 퇴출 이력(evict) "trim"으로 남긴다. 결과 총원이 TRIM_MIN_KEEP 미만이면 거부.
 */
async function leagueTrim(idx, now, server, opts) {
  const o = opts || {};
  const target = Math.max(TRIM_MIN_KEEP, Math.floor(Number(o.target) || LEAGUE_TARGET));
  const price = Number(server && server.ind && server.ind.price) || 0;
  const out = { ok: true, apply: !!o.apply, target, before: 0, after: 0, bots: [], suggest: [], removed: [], missing: [], shortfall: 0 };
  if (!(price > 0)) return { ...out, ok: false, error: "현재가가 없어 평가할 수 없습니다" };
  const datas = {};
  for (let i = 0; i < SHARDS; i++) datas[i] = await readShard(i);
  const all = [];
  for (let i = 0; i < SHARDS; i++) for (const id of Object.keys(datas[i].bots || {})) { const b = datas[i].bots[id]; if (b) { if (!b.id) b.id = id; all.push({ b, sh: i }); } }
  out.before = all.length;
  if (all.length < TRIM_MIN_KEEP) return { ...out, ok: false, error: `봇을 충분히 읽지 못했습니다(${all.length}명) — 중단` };
  const groupOf = (b) => isBankkul(b) ? "반꿀" : isBeast(b) ? "야수" : isSq(b) ? "S조" : isWrongTest(b) ? "오답테스트" : isHighLev(b) ? (hlGroupOf(b) || "A") + "조" : isUserBot(b) ? "사용자" : "정예";
  const rows = all.map(({ b, sh }) => {
    const st = statsAll(b);
    const eq = equityOf(b, price);
    const ret = b.seed > 0 ? ((eq - b.seed) / b.seed) * 100 : 0;
    const tr = Number(st.trades) || 0, pf = Number(st.pf) || 0;
    const bad = ret < 0 || (tr >= PRUNE_MIN_TRADES && pf < 1);
    return { id: b.id, sh, name: b.name, group: groupOf(b), highlev: isHighLev(b), protected: isProtectedHl(b), lev: Number(b.cfg && b.cfg.lev) || 0,
      retPct: Math.round(ret * 100) / 100, trades: tr, winRate: st.winRate, pf: st.pf, pos: !!b.pos, bad, score: surviveScore(b).score };
  });
  rows.sort((a, b) => (a.highlev === b.highlev ? 0 : a.highlev ? -1 : 1) || a.retPct - b.retPct);
  out.bots = rows;
  const need = Math.max(0, all.length - target);
  const byScore = (a, b) => (a.score - b.score) || (a.retPct - b.retPct);
  const t1 = rows.filter((r) => r.highlev && !r.protected && r.bad).sort(byScore);
  const t2 = rows.filter((r) => r.highlev && !r.protected && !r.bad).sort(byScore);
  const t3 = rows.filter((r) => r.highlev && r.protected && r.bad).sort(byScore);
  out.suggest = [...t1.map((r) => ({ ...r, why: "고배 성적 미달" })), ...t2.map((r) => ({ ...r, why: "고배 하위 점수" })), ...t3.map((r) => ({ ...r, why: "실험군 성적 미달" }))].slice(0, need);
  out.shortfall = Math.max(0, need - out.suggest.length);
  out.after = all.length;
  if (!o.apply) return out;
  const ids = Array.isArray(o.ids) ? Array.from(new Set(o.ids.map(String))) : [];
  if (!ids.length) return { ...out, ok: false, error: "지울 봇 id 목록(ids)이 필요합니다 — 드라이런 결과에서 골라 보내세요" };
  const at = new Map(all.map((x) => [String(x.b.id), x]));
  out.missing = ids.filter((id) => !at.has(id));
  if (out.missing.length) return { ...out, ok: false, error: `없는 봇 id: ${out.missing.join(", ")}` };
  if (all.length - ids.length < TRIM_MIN_KEEP) return { ...out, ok: false, error: `정리 후 ${all.length - ids.length}명 — 안전선 ${TRIM_MIN_KEEP}명 미만이라 중단` };
  const dirty = {};
  for (const id of ids) {
    const { b, sh } = at.get(id);
    if (b.pos) finishTrade(b, now, price, "TRIM", []);
    b.bankruptAt = now; b.lastEquity = equityOf(b, price); b.evictReason = "trim";
    addEviction(server, b, now, null);
    delete datas[sh].bots[id];
    idxRemove(idx, id);
    dirty[sh] = 1;
    out.removed.push({ id, name: b.name, sh });
  }
  for (const k of Object.keys(dirty)) await saveShard(Number(k), datas[k]);
  await writeIndex(idx);
  out.after = idx.order.length;
  if (server) {
    server.botsTotal = idx.order.length;
    server.lastTrim = { at: now, atKst: kstStr(now), removed: out.removed.length, total: idx.order.length, target };
    server.split = { ...(server.split || {}), total: idx.order.length };
  }
  return out;
}

async function leaguePruneHl(idx, now, server, opts) {
  const o = opts || {};
  const price = Number(server && server.ind && server.ind.price) || 0;
  const out = { ok: true, apply: !!o.apply, scanned: 0, removed: [], kept: [], before: 0, after: 0 };
  if (!(price > 0)) return { ...out, ok: false, error: "현재가가 없어 평가할 수 없습니다" };
  const datas = {};
  for (let i = 0; i < SHARDS; i++) datas[i] = await readShard(i);
  let total = 0;
  for (let i = 0; i < SHARDS; i++) total += Object.keys(datas[i].bots || {}).length;
  out.before = total;
  if (total < 30) return { ...out, ok: false, error: `봇을 충분히 읽지 못했습니다(${total}명) — 중단` };
  const dirty = {};
  for (let i = 0; i < SHARDS; i++) {
    for (const id of Object.keys(datas[i].bots || {})) {
      const b = datas[i].bots[id];
      if (!b || !isHighLev(b) || isProtectedHl(b)) continue;
      out.scanned += 1;
      const st = statsAll(b);
      const eq = equityOf(b, price);
      const ret = b.seed > 0 ? ((eq - b.seed) / b.seed) * 100 : 0;
      const bad = ret < 0 || ((Number(st.trades) || 0) >= PRUNE_MIN_TRADES && (Number(st.pf) || 0) < 1);
      const rec = { id, name: b.name, retPct: Math.round(ret * 100) / 100, trades: st.trades, pf: st.pf, pos: !!b.pos };
      if (!bad) { out.kept.push(rec); continue; }
      out.removed.push(rec);
      if (!o.apply) continue;
      if (b.pos) finishTrade(b, now, price, "PRUNE", []);
      b.bankruptAt = now; b.lastEquity = equityOf(b, price); b.evictReason = "prune";
      addEviction(server, b, now, null);
      delete datas[i].bots[id];
      idxRemove(idx, id);
      dirty[i] = 1;
    }
  }
  out.after = out.before - (o.apply ? out.removed.length : 0);
  if (o.apply && out.removed.length) {
    for (const k of Object.keys(dirty)) await saveShard(Number(k), datas[k]);
    await writeIndex(idx);
    if (server) {
      server.botsTotal = idx.order.length;
      server.lastPrune = { at: now, atKst: kstStr(now), removed: out.removed.length, kept: out.kept.length, total: idx.order.length };
      server.split = { ...(server.split || {}), total: idx.order.length, pruned: out.removed.length };
    }
  }
  return out;
}

/**
 * 🧪 v7.12 오답테스트 10명 v2 — 기존 [오답테스트1~10] 슬롯의 설정·이름·타점을 새 규격으로 갱신하고
 *   계좌를 1억 원에서 깨끗하게 다시 출발시킨다(거래·포지션·로그 초기화 · createdAt 갱신 · 멱등).
 *   · 슬롯 id·샤드는 그대로(색인·샤드 순서 변화 0) · 같은 타점 슬롯이 없으면 고배 비오답 저성적 슬롯을 대체.
 *   · 공통 오답 컷(1h역행·RSI 70/30·거래량 최저선·급변) 위에 v7.12 타점 10종(5·6·7번은 1h 역행 금지 해제).
 *   · 손익비 교정: 1~5번 TP1 0.45% / SL 0.35% · 6~10번 TP1 0.50% / SL 0.40% · TP1 100% 전량 익절.
 *   · 이미 v2 규격이면 unchanged(멱등).
 */
async function leagueWrongTest10(idx, now, server) {
  const out = { ok: true, ver: WT_VER, created: 0, reset: 0, unchanged: false, replaced: [], bots: [], total: 0, highlev: 0, wrongtest: 0, missing: [], dupes: 0 };
  const datas = {};
  for (let i = 0; i < SHARDS; i++) datas[i] = await readShard(i);
  const all = [];
  for (let i = 0; i < SHARDS; i++) {
    for (const id of Object.keys(datas[i].bots || {})) {
      const b = datas[i].bots[id];
      if (!b) continue;
      if (!b.id) b.id = id;
      all.push({ b, sh: i });
    }
  }
  if (!all.length) return { ...out, ok: false, error: "봇이 없습니다" };
  const alive = all.filter((x) => isHighLev(x.b) && !x.b.bankrupt);
  /* 같은 타점 슬롯(파산 포함 — 슬롯을 재사용해 1억으로 되살린다) */
  const byIdx = new Map();
  let dupes = 0;
  for (const x of all.filter((x) => isWrongTest(x.b))) {
    const k = Number(x.b.wt) || Number((x.b.cfg && x.b.cfg.wtIdx) || 0);
    if (!(k >= 1 && k <= WT_N)) continue;
    if (byIdx.has(k)) { dupes += 1; continue; }
    byIdx.set(k, x);
  }
  out.dupes = dupes;
  out.wrongtest = byIdx.size;
  const fresh = (x, d) => {
    const b = x.b, c = b.cfg || {};
    return Number(b.wtVer) === WT_VER && !b.bankrupt && b.id && b.name === wtName(d.i) && !!c.wtCut && Number(c.wtIdx) === d.i && wtConforms(c);
  };
  const ready = byIdx.size === WT_N && WT_DEFS.every((d) => fresh(byIdx.get(d.i), d)) && !dupes;
  const list = () => [...byIdx.values()]
    .sort((a, b) => (Number(a.b.wt) || 0) - (Number(b.b.wt) || 0))
    .map((x) => ({ id: x.b.id, name: x.b.name, wt: Number(x.b.wt) || Number(x.b.cfg.wtIdx) || 0, lev: x.b.cfg.lev, sl: x.b.cfg.sl, tp1: x.b.cfg.tp1, createdAt: x.b.createdAt }));
  if (ready) {
    out.unchanged = true;
    out.bots = list();
    out.total = idx.order.length;
    out.highlev = alive.length;
    return out;
  }
  /* 빈 타점은 고배 비오답 중 생존점수·표본이 낮은 슬롯부터 대체 */
  const victims = alive.filter((x) => !isProtectedHl(x.b));
  const sc = (x) => { const s = surviveScore(x.b); return s.score * (s.lowSample ? Math.min(1, (Number(s.trades) || 0) / MIN_TRADES) : 1); };
  victims.forEach((x) => { x.sc = sc(x); });
  victims.sort((a, b) => (a.sc - b.sc) || (String(a.b.id) < String(b.b.id) ? -1 : 1));

  const dirty = {};
  for (const d of WT_DEFS) {
    let slot = byIdx.get(d.i) || null;
    let reused = !!slot;
    if (!slot) { slot = victims.shift() || null; reused = false; }
    if (!slot) { out.missing.push(d.i); continue; }
    const cfg = wrongtestCfg(d.i);
    const bot = newBot(slot.b.id, wtName(d.i).slice(0, 24), "APEX 오답테스트", now, {
      cfg, seed: DEF_SEED, gen: 1, mx: null, seedPct: FULL_SEED_PCT, highlev: true,
      hlGroup: HL_GROUPS.includes(slot.b.hlGroup) ? slot.b.hlGroup : "A",
      strat: "highlev", tier: "오답테스트", filt: `오답${d.i}`, grp: "highlev", tag: "highlev", filters: DEF_FILTERS(), allocMode: "allin",
    });
    bot.wt = d.i;
    bot.wtVer = WT_VER;
    bot.enabled = true;
    const volTxt = cfg.volMin > WT_VOL_MIN ? `${WT_VOL_MIN}→${cfg.volMin}x` : `${WT_VOL_MIN}x`;
    log(bot, "config", `🧪 오답테스트 ${d.i} v${WT_VER} 투입 · ${d.label} · ${cfg.lev}x · 비중 ${cfg.marginPct}% · TP1 ${cfg.tp1}%(100% 전량) / SL ${cfg.sl}%(손익비 ${(cfg.tp1 / cfg.sl).toFixed(2)}) · 오답 컷(1h역행 ${cfg.htfFilter ? "ON" : "해제"}·RSI ${WT_RSI_HOT}/${WT_RSI_COLD}·거래량 ${volTxt}·급변) · 2시간 무거래 시 완화`);
    datas[slot.sh].bots[slot.b.id] = bot;
    idxSync(idx, bot, slot.sh);
    dirty[slot.sh] = 1;
    if (reused) out.reset += 1; else out.created += 1;
    out.replaced.push({ id: slot.b.id, from: slot.b.name, to: bot.name, wt: d.i, mode: reused ? "reset" : "new" });
    out.bots.push({ id: bot.id, name: bot.name, wt: d.i, lev: cfg.lev, sl: cfg.sl, tp1: cfg.tp1, createdAt: bot.createdAt });
    byIdx.set(d.i, { b: bot, sh: slot.sh });
  }
  for (const k of Object.keys(dirty)) await saveShard(Number(k), datas[k]);
  await writeIndex(idx);
  out.total = idx.order.length;
  out.highlev = all.filter((x) => isHighLev(x.b)).length;
  out.wrongtest = out.bots.length;
  if (server) {
    server.lastWrongTest = { at: now, atKst: kstStr(now), ver: WT_VER, created: out.created, reset: out.reset, ids: out.bots.map((b) => b.name) };
    server.split = { ...(server.split || {}), wrongtest: out.wrongtest };
  }
  return out;
}

/** 🧪 v7.7.1 계좌 복구 — v7.6 차분 저장 버그로 현금이 불어난(유령 포지션 반복 청산) 봇을 찾아 1억 원에서 다시 출발시킨다.
 *  · 기본은 드라이런(목록만 응답). `{apply:true}` 또는 `{apply:true, ids:[...]}`로만 실제 적용.
 *  · 대상: |보유현금 + 잠긴증거금 − (시드 + 누적손익)| > REPAIR_DEV(5,000,000원) 인 봇. 설정(cfg)·세대는 그대로 두고 계좌·거래 기록만 초기화.
 */
const REPAIR_DEV = 5000000;   // v8.5 — 5천만 원에서 5백만 원으로. 5천만 기준은 편차 2,200만~3,250만 원인 4봇을 놓쳤다
async function leagueRepairAccounts(idx, now, server, opts) {
  const o = opts || {};
  const only = Array.isArray(o.ids) && o.ids.length ? new Set(o.ids) : null;
  const out = { ok: true, scanned: 0, damaged: [], repaired: [], apply: !!o.apply, threshold: REPAIR_DEV };
  const datas = {};
  for (let i = 0; i < SHARDS; i++) datas[i] = await readShard(i);
  for (let i = 0; i < SHARDS; i++) {
    let ch = false;
    for (const id of Object.keys(datas[i].bots || {})) {
      const bot = datas[i].bots[id];
      if (!bot) continue;
      out.scanned += 1;
      const st = statsAll(bot);
      const locked = bot.pos ? Number(bot.pos.margin) || 0 : 0;
      const expected = Number(bot.seed) + (Number(st.pnl) || 0);
      const dev = Math.round((Number(bot.cash) || 0) + locked - expected);
      if (Math.abs(dev) <= REPAIR_DEV) continue;
      const rec = { id, name: bot.name, cash: Math.round(bot.cash), locked: Math.round(locked), pnl: Math.round(st.pnl), dev };
      out.damaged.push(rec);
      if (!o.apply || (only && !only.has(id))) continue;
      if (bot.pos) { bot.pos = null; }
      bot.cash = bot.seed;
      bot.trades = [];
      delete bot.acc; cxReset(bot);
      bot.dayPnl = 0; bot.dayStop = false; bot.dayKey = kstDayKey(now); bot.dayStartEquity = bot.seed;
      bot.lastExit = { long: 0, short: 0 };
      bot.weekIndex = 1; bot.weekStartTs = now; bot.weeks = [{ i: 1, startTs: now, endTs: null, closed: false }];
      bot.bankrupt = false; bot.bankruptAt = 0; bot.enabled = true;
      log(bot, "config", `🛠 계좌 복구 · 저장 차분 버그로 중복 청산된 현금(편차 ${fmt(dev)}원)을 정리하고 1억 원에서 다시 출발(설정·세대 유지)`);
      idxSync(idx, bot, i);
      datas[i].bots[id] = bot;
      out.repaired.push(rec);
      ch = true;
    }
    if (ch) await saveShard(i, datas[i]);
  }
  out.damaged.sort((a, b) => b.dev - a.dev);
  if (out.repaired.length) {
    await writeIndex(idx);
    if (server) server.lastRepair = { at: now, atKst: kstStr(now), repaired: out.repaired.length, ids: out.repaired.map((r) => r.id) };
  }
  return out;
}

/** 매트릭스 재구성 시 기존 리그 봇만 제거 (사용자 봇 보존) */
async function removeLeagueBots(idx) {
  const ids = idx.order.filter((id) => idx.sum[id] && idx.sum[id].t === "league");
  const byShard = {};
  for (const id of ids) { const s = shardOfId(idx, id); if (s != null) (byShard[s] || (byShard[s] = [])).push(id); }
  await Promise.all(Object.keys(byShard).map(async (k) => {
    const i = Number(k);
    const data = await readShard(i);
    for (const id of byShard[k]) { delete data.bots[id]; idxRemove(idx, id); }
    await saveShard(i, data);
  }));
  return ids.length;
}

/** 1~100 리그 봇 생성/채우기 — 5×5×4 매트릭스 (matrix:true면 기존 리그를 재구성) */
async function leagueSeed(idx, count, now, opts) {
  const o = opts || {};
  const removed = o.matrix ? await removeLeagueBots(idx) : 0;
  const existing = idx.order.filter((id) => idx.sum[id]);
  const target = Math.min(MAX_BOTS, Math.max(0, Math.floor(Number(count) || 0)));
  const add = Math.min(target - existing.length, MAX_BOTS - existing.length);
  if (add <= 0) {
    if (removed) await writeIndex(idx);
    return { created: 0, removed, total: existing.length, skipped: true };
  }
  const caps = idx.shards.map((a) => Math.max(0, Math.min(SHARD_SOFT - a.length, SHARD_CAP - a.length)));
  const per = [];
  let left = add;
  for (let i = 0; i < SHARDS && left > 0; i++) { const n = Math.max(0, Math.min(caps[i], left)); per[i] = n; left -= n; }
  const loaded = {};
  await Promise.all(per.map(async (n, i) => { if (n > 0) loaded[i] = await readShard(i); }));

  const used = new Set();
  if (!o.matrix) for (const id of existing) { const e = idx.sum[id]; if (e && e.mx != null) used.add(e.mx); }
  const nextMx = () => { let i = 0; while (used.has(i)) i++; used.add(i); return i; };

  let created = 0;
  let leagueN = existing.filter((id) => idx.sum[id].t === "league").length;
  const byGroup = { trend: 0, scalp: 0, range: 0, hybrid: 0 };
  for (let i = 0; i < SHARDS; i++) {
    const n = per[i] || 0;
    for (let c = 0; c < n; c++) {
      const mxi = nextMx();
      const prof = matrixProfile(mxi);
      const id = "L" + String(leagueN + 1).padStart(3, "0") + Math.random().toString(36).slice(2, 5);
      const bot = newBot(id, prof.name, "APEX 리그", now, {
        cfg: prof.cfg, grp: prof.grp, gen: 1, keepBase: matrixKeepBase(mxi),
        mx: mxi, strat: prof.strat, tier: prof.tier, filt: prof.filt, tag: "league",
        allocMode: allocForBot({ cfg: prof.cfg }, mxi),   // v7.3 — 4방식을 고르게(25×4) 배정
      });
      bot.enabled = true;
      log(bot, "info", `🧬 5×5×4 매트릭스 · ${prof.detail}`);
      loaded[i].bots[id] = bot;
      idx.shards[i].push(id);
      idx.order.push(id);
      idx.sum[id] = idxEntry(bot);
      byGroup[prof.grp] = (byGroup[prof.grp] || 0) + 1;
      created += 1;
      leagueN += 1;
    }
  }
  await Promise.all(Object.keys(loaded).map((i) => saveShard(Number(i), loaded[i])));
  await writeIndex(idx);
  return { created, removed, total: idx.order.length, groups: byGroup, matrix: true, combos: used.size };
}

/* ---------------- 전체 실행 (샤드 순환) ---------------- */
async function runAll(trigger, opts) {
  const o = opts || {};
  const now = Date.now();
  let server = (await readServer()) || { cronCount: 0 };
  let serverRaw = null;
  try { serverRaw = JSON.parse(JSON.stringify(server)); } catch (_) { serverRaw = null; }   // v7.6 차분 저장 기준점
  /* 💤 v7.9 — 무거래 유예 기준 시각. 배포 후 첫 크론에 그 시각을 기준으로 잡아,
     예전에 마지막 매매를 한 기존 봇들이 첫 크론에서 한꺼번에 '8시간 무거래'로 교체되지 않게 한다.
     이후에는 마지막 매매 시각이 더 최근이면 그 시각이 기준이 된다(server.idleBaseAt 은 한 번만 기록). */
  if (!(Number(server.idleBaseAt) > 0)) { server.idleBaseAt = now; server.idleBaseAtKst = kstStr(now); }
  setIdleBase(Number(server.idleBaseAt));
  let ind;
  try {
    const k = await fetchKlines();
    ind = computeInd(k.rows, now);
    ind.source = k.source; ind.symbol = k.symbol;
    const spot = await fetchSpot();
    if (spot) { ind.price = spot; ind.spot = true; }
    /* 🦁 v8.0 — 직전 1분봉 고/저(장중 SL·트레일 터치 정밀 판정) */
    try {
      const m1 = await fetchM1();
      const rows = (m1 && Array.isArray(m1.rows) ? m1.rows : []).filter((r) => r && r[0] + 60_000 <= now + 2_000);
      const a = rows[rows.length - 1], b = rows[rows.length - 2];
      if (a) {
        const hi = Math.max(Number(a[2]) || 0, b ? Number(b[2]) || 0 : 0);
        const lo = Math.min(Number(a[3]) || 1e12, b ? Number(b[3]) || 1e12 : 1e12);
        ind.m1 = { hi: hi > 0 ? Math.round(hi * 100) / 100 : 0, lo: lo < 1e12 ? Math.round(lo * 100) / 100 : 0, t: Number(a[0]) || 0, src: m1.src || null, stale: !!m1.stale };
      } else ind.m1 = null;
    } catch (_) { ind.m1 = null; }
  } catch (e) {
    server.lastCronTs = now; server.lastTrigger = trigger; server.error = String((e && e.message) || e);
    await saveServer(server);
    return { ok: false, error: server.error };
  }

  /* ① 1시간봉 추세 — 15분 캐시, 실패 시 직전 값 유지 */
  const prevHtf = server.ind && server.ind.htfTrend ? server.ind.htfTrend : null;
  let htf = prevHtf && prevHtf.trend ? prevHtf : null;
  if (!htf || !htf.at || now - htf.at >= HTF_CACHE_MS) {
    try {
      const h = await fetchHTF();
      htf = { ...htfInd(h.rows, now), at: now, source: h.source };
    } catch (e) {
      htf = htf ? { ...htf, stale: true } : { trend: "flat", ema20: null, ema60: null, at: 0, error: "1h 시세 실패" };
    }
  }
  ind.htfTrend = htf;

  /* ④ OKX 펀딩비 — 15분 캐시, 실패 시 0 폴백 */
  const prevF = server.ind && server.ind.funding ? server.ind.funding : null;
  let funding = prevF;
  if (!funding || !funding.at || now - funding.at >= FUNDING_CACHE_MS) {
    try {
      const f = await fetchFunding();
      funding = { ...f, stale: false };
    } catch (e) {
      funding = prevF ? { ...prevF, stale: true } : { rate: 0, pct: 0, at: 0, source: null, stale: true, error: "펀딩비 조회 실패" };
    }
  }
  ind.funding = funding;
  ind.fundingRate = Number(funding.pct) || 0;

  /* 🧭 v7.11 실제 거래소 롱·숏 쏠림 — 5분 캐시, 실패 시 직전 값 유지(크론·매매는 계속) */
  const prevEx = server.ind && server.ind.exchange ? server.ind.exchange : null;
  let exq = prevEx;
  if (!exq || !exq.at || now - Number(exq.at) >= EXSQ_CACHE_MS) {
    try {
      exq = { ...(await fetchExLs()), at: now, stale: false, err: null };
    } catch (e) {
      const msg = String((e && e.message) || e).slice(0, 160);
      exq = prevEx ? { ...prevEx, stale: true, err: msg } : { at: now, stale: true, err: msg, src: null };
    }
  }
  ind.exchange = exq;

  /* v6 장세 태그 — 이번 크론의 진입에 기록되고 올스타 스위처 기준이 된다 */
  ind.mktRegime = marketRegimeOf(ind);

  /* ③ 급변장 1시간 관망 컷 */
  const prevUntil = (server.ind && Number(server.ind.spikeUntil)) || 0;
  const spikeNew = !!ind.spike && prevUntil < now;
  ind.spikeUntil = spikeNew ? now + SPIKE_WINDOW_MS : (prevUntil > now ? prevUntil : 0);
  ind.spikeAt = spikeNew ? now : ((server.ind && Number(server.ind.spikeAt)) || 0);
  ind.spikeActive = ind.spikeUntil > now;

  /* 🕐 v7.6 — 인덱스는 정예 샤드 차례(4크론마다)에만 읽는다. 고배만 도는 크론에서는 샤드 1~3만 읽어
     읽기 트래픽을 크게 줄인다. 봇 퇴출·충원처럼 인덱스가 꼭 필요한 순간에는 그때 지연 로드한다. */
  const rotE = Number.isFinite(Number(server.rotElite)) ? ((Number(server.rotElite) % ELITE_ROT) + ELITE_ROT) % ELITE_ROT : 0;
  const eliteDue = !!o.allShards || rotE === 0;
  let idx = null, idxSnap = null;
  const loadIdx = async () => {
    if (idx) return idx;
    idx = await ensureIndex();
    idxSnap = { sum: {}, meta: {} };
    try {
      for (const id of Object.keys(idx.sum)) if (idx.sum[id]) idxSnap.sum[id] = idxPack(idx.sum[id]);
      idxSnap.meta = { v: idx.v, shards: JSON.parse(JSON.stringify(idx.shards || [])), order: (idx.order || []).slice(), updatedAt: idx.updatedAt || 0 };
    } catch (_) { idxSnap.meta = {}; }
    return idx;
  };
  if (eliteDue) await loadIdx();

  /* ⑤ 주간 자동 세대 진화 (7일 경과 시 1회) */
  server.gen = server.gen || 1;
  if (!server.genStartTs) server.genStartTs = now;
  let autoEvolved = null;
  if (!o.noEvolve && now - Number(server.genStartTs) >= WEEK_MS) {
    try {
      const er = await leagueEvolve(await loadIdx(), now, { notes: server.deathNotes });
      if (er.ok) {
        autoEvolved = er.summary;
        server.gen = er.summary.gen;
        server.genStartTs = now;
        server.lastEvolveAt = now;
        server.lastEvolveSummary = er.summary;
        if (er.notes) server.deathNotes = er.notes;
      }
    } catch (e) { server.lastEvolveError = String((e && e.message) || e); }
  }

  const price = ind.price;
  /* 🎯 v7.5 1회 마이그레이션 — 정예 25 + 고배 승률 특화 75 = 100명 체제로 재편(멱등) */
  if (!(server.mig && server.mig.reorg75)) {
    try {
      const rr = await leagueReorg75(await loadIdx(), now, server);
      if (rr && rr.ok) server.mig = { ...(server.mig || {}), reorg75: true, reorg75At: now, reorg75Created: rr.created, reorg75Removed: rr.removed };
    } catch (e) { server.migError = String((e && e.message) || e); }
  }
  /* 🕐 v7.6 1회 마이그레이션 — 정예 25 = 샤드 0 · 고배 75 = 샤드 1~3 재배치(매 1분 실행의 전제, 멱등) */
  if (!(server.mig && server.mig.layout1m)) {
    try {
      const lr = await leagueLayout(await loadIdx(), now);
      if (lr && lr.ok) server.mig = { ...(server.mig || {}), layout1m: true, layout1mAt: now, layout1mMoved: lr.moved, layout1mShards: lr.shards };
    } catch (e) { server.migError = String((e && e.message) || e); }
  }
  /* 🛡 v7.13 1회 투입 — S조 12명(멱등) */
  if (!(server.mig && server.mig.sq12) && server.mig && server.mig.reorg75) {
    try {
      const sr = await leagueSq12(await loadIdx(), now, server);
      if (sr && sr.ok) server.mig = { ...(server.mig || {}), sq12: true, sq12At: now, sq12Created: sr.created };
      else server.migError = (sr && sr.error) || "sq12 failed";
    } catch (e) { server.migError = String((e && e.message) || e); }
  }
  /* ✂️ v7.13 1회 정리 — S조 투입 뒤, 고배 성적 미달 삭제(총원 축소 · 서버 부담 절감) */
  if (!(server.mig && server.mig.beast25) && server.mig && server.mig.sq12) {
    /* 🦁 v8.0 — 야수 25명 1회 자동 투입. 슬롯 상한을 넘기면 투입하지 않고 표시만 남긴다(재시도 트래픽 0) */
    const inLg = idx ? idx.order.length : Number(server.botsTotal) || 0;
    if (inLg + BEAST_N > BOT_CAP) {
      server.mig = { ...(server.mig || {}), beast25: "skip", beast25At: now, beast25Reason: `슬롯 ${inLg}/${BOT_CAP} — ${BEAST_N}명 투입 시 상한 초과` };
    } else {
      try {
        const br = await leagueBeast25(await loadIdx(), now, server);
        if (br && br.ok) server.mig = { ...(server.mig || {}), beast25: true, beast25At: now, beast25Created: br.created, beast25Kept: br.kept };
        else {
          const tries = (Number(server.mig && server.mig.beast25Try) || 0) + 1;
          server.mig = { ...(server.mig || {}), beast25Try: tries, beast25Err: (br && br.error) || "beast25 failed" };
          server.migError = (br && br.error) || "beast25 failed";
          if (tries >= 5) server.mig.beast25 = "error";
        }
      } catch (e) {
        const tries = (Number(server.mig && server.mig.beast25Try) || 0) + 1;
        server.mig = { ...(server.mig || {}), beast25Try: tries };
        server.migError = String((e && e.message) || e);
        if (tries >= 5) server.mig.beast25 = "error";
      }
    }
  }
  /* 🍯 v8.2 1회 투입 — [야수8·OI스윕반전25x] 정반대 봇 '반꿀' 1명(멱등 · 빈 슬롯에만 · 상한 초과 시 skip) */
  if (!(server.mig && server.mig.bankkul) && server.mig && server.mig.beast25) {
    const inLg2 = idx ? idx.order.length : Number(server.botsTotal) || 0;
    if (inLg2 >= BOT_CAP) {
      server.mig = { ...(server.mig || {}), bankkul: "skip", bankkulAt: now, bankkulReason: `슬롯 ${inLg2}/${BOT_CAP} — 반꿀 1명 투입 시 상한 초과` };
    } else {
      try {
        const kr = await leagueBankkul(await loadIdx(), now, server);
        if (kr && kr.ok) server.mig = { ...(server.mig || {}), bankkul: true, bankkulAt: now, bankkulCreated: kr.created, bankkulKept: kr.kept, bankkulId: kr.id };
        else {
          const tries = (Number(server.mig && server.mig.bankkulTry) || 0) + 1;
          server.mig = { ...(server.mig || {}), bankkulTry: tries, bankkulErr: (kr && kr.error) || "bankkul failed" };
          server.migError = (kr && kr.error) || "bankkul failed";
          if (tries >= 5) server.mig.bankkul = "error";
        }
      } catch (e) {
        const tries = (Number(server.mig && server.mig.bankkulTry) || 0) + 1;
        server.mig = { ...(server.mig || {}), bankkulTry: tries };
        server.migError = String((e && e.message) || e);
        if (tries >= 5) server.mig.bankkul = "error";
      }
    }
  }
  /* 🧪 v8.5 1회 — 야수 A/B 대조군 4봇(야수3·4·14·19)을 P1·P2 제외로 표시(멱등 · 같은 신호에서 효과 분리) */
  if (!(server.mig && server.mig.beastAB) && server.mig && server.mig.beast25) {
    try {
      const ab = await leagueBeastAB(await loadIdx(), now);
      if (ab && ab.ok) server.mig = { ...(server.mig || {}), beastAB: true, beastABAt: now, beastABIds: ab.ids, beastABNames: ab.names };
      else server.migError = (ab && ab.error) || "beastAB failed";
    } catch (e) { server.migError = String((e && e.message) || e); }
  }
  /* 🧪 v8.5.1 1회 — A/B 대조군 4봇(야수3·4·14·19)의 beastNoR1 해제 → 12봇 전원 v8.5 규칙(멱등) */
  if (!(server.mig && server.mig.beastABJoin)) {
    try {
      const abj = await leagueBeastABJoin(await loadIdx(), now);
      if (abj && abj.ok) server.mig = { ...(server.mig || {}), beastABJoin: true, beastABJoinAt: now, beastABJoinIds: abj.ids, beastABJoinNames: abj.names, beastABJoinChanged: abj.changed };
      else server.migError = (abj && abj.error) || "beastABJoin failed";
    } catch (e) { server.migError = String((e && e.message) || e); }
  }
  /* 🛠 v8.5 1회 — 사용자 봇 `default`가 야수8 설정으로 덮여 있던 것을 원래 5분봉 설정으로 복구 */
  if (!(server.mig && server.mig.defaultRestore)) {
    try {
      const dr = await restoreDefaultBot(await loadIdx(), now);
      if (dr && dr.ok) server.mig = { ...(server.mig || {}), defaultRestore: true, defaultRestoreAt: now, defaultRestoreChanged: dr.changed, defaultRestoreBefore: dr.before || null, defaultRestoreAfter: dr.after || null, defaultRestoreNote: dr.note || null };
      else server.migError = (dr && dr.error) || "defaultRestore failed";
    } catch (e) { server.migError = String((e && e.message) || e); }
  }
  if (!(server.mig && server.mig.prune1) && server.mig && server.mig.sq12) {
    try {
      const pr = await leaguePruneHl(await loadIdx(), now, { ...server, ind: { ...(server.ind || {}), price: ind.price } }, { apply: true });
      if (pr && pr.ok) {
        server.mig = { ...(server.mig || {}), prune1: true, prune1At: now, prune1Removed: pr.removed.length, prune1After: pr.after };
        server.botsTotal = pr.after;
        server.lastPrune = { at: now, atKst: kstStr(now), removed: pr.removed.length, kept: pr.kept.length, total: pr.after };
      } else server.migError = (pr && pr.error) || "prune failed";
    } catch (e) { server.migError = String((e && e.message) || e); }
  }
  /* 🧃 v7.6 1회 다이어트 — 기존 샤드를 새 보관 한도로 다시 쓴다(통계는 acc로 100% 승계) */
  if (!(server.mig && server.mig.diet76)) {
    try {
      const dd = await dietPass76();
      server.mig = { ...(server.mig || {}), diet76: true, diet76At: now, diet76Folded: dd.folded, diet76Bots: dd.bots };
    } catch (e) { server.migError = String((e && e.message) || e); }
  }
  /* 📦 v7.6 1회 재포장 — 기존 샤드를 거래 배열 압축·1원 반올림 형식으로 한 번 다시 쓴다 */
  if (!(server.mig && server.mig.pack76)) {
    try {
      let n = 0;
      for (let i = 0; i < SHARDS; i++) { const d = await readShard(i); await saveShard(i, d); n += Object.keys(d.bots || {}).length; }
      server.mig = { ...(server.mig || {}), pack76: true, pack76At: now, pack76Bots: n };
    } catch (e) { server.migError = String((e && e.message) || e); }
  }
  /* 🕐 v7.6 — 고배 75(샤드 1·2·3)는 매 1분 신규 진입 평가 + 보유 포지션 평가를 모두 돌리고,
     정예 25(샤드 0)는 4크론마다 1회만 전량 평가한다. 정예 보유 포지션은 그 사이에도
     인덱스 스냅샷 선판정(closeMap)으로 잡아 봇 1개만 읽어 점검한다(기존 1분 점검 유지). */
  const evalShards = eliteDue ? [ELITE_SHARD, ...HL_SHARDS] : HL_SHARDS.slice();
  const usePatch = PATCH_WRITES && !(server && server.patchOff);   // 🛡 사고 시 server.patchOff=true 로 즉시 풀 저장 전환
  const evalSet = new Set(evalShards);
  const evalShard = eliteDue ? ELITE_SHARD : HL_SHARDS[HL_SHARDS.length - 1];   // 호환용 표시값(마지막 평가 샤드)

  /* 포지션 보유 슬롯: 인덱스 스냅샷으로 TP/SL 선판정 → 걸린 샤드만 로드 */
  const closeMap = {};
  for (const id of idx ? idx.order : []) {
    const e = idx.sum[id];
    if (!e || !e.ps || !e.e) continue;
    const act = posActionOf(e, price);
    if (!act) continue;
    const sh = shardOfId(idx, id);
    if (sh == null || evalSet.has(sh)) continue;   // 이번에 전량 평가하는 샤드는 아래 전체 실행에서 처리
    (closeMap[sh] || (closeMap[sh] = new Set())).add(id);
  }

  const SOLO_TOTAL = 12;                    // 봇 1개씩 읽는 후보 총합(2회 호출씩) — 넘으면 샤드 통째로(서브리퀘스트 50 보호)
  const loadList = evalShards.slice();
  const solo = {};
  const soloIds = [];
  let soloCount = 0;
  for (const sh of Object.keys(closeMap)) {
    const ids = Array.from(closeMap[sh]);
    if (soloCount + ids.length > SOLO_TOTAL) { loadList.push(Number(sh)); continue; }
    soloCount += ids.length;
    for (const id of ids) soloIds.push({ id, sh: Number(sh) });
  }
  const datas = {};
  await Promise.all(loadList.map(async (i) => { datas[i] = await readShard(i); }));
  /* v6.4 — 다른 샤드 청산 후보는 샤드 전체가 아니라 해당 봇 1개만 읽는다(읽기·쓰기 모두 1/20 이하) */
  await Promise.all(soloIds.map(async (x) => { const b = await readBotOnly(x.sh, x.id); if (b) solo[x.id] = { bot: b, sh: x.sh }; }));

  const evs = [];
  const freshDeaths = [];          // v7.3 — 이번 크론에서 퇴출된 봇의 사망 원인(오답 노트로 승계)
  const refilled = [];
  /* 🦁 v8.5 P2 — 같은 방향 동시 진입 상한용 현황. 인덱스를 읽은 크론은 인덱스에서 정확히,
     고배만 도는 크론(인덱스 미로딩)은 직전 인덱스 크론의 server.beast 방향 요약으로 근사한다. */
  const beastOpen = { long: 0, short: 0 };
  if (idx) {
    for (const id of idx.order) { const e = idx.sum[id]; if (e && e.bf && e.ps) beastOpen[e.ps.s === "short" ? "short" : "long"] += 1; }
  } else if (server.beast) {
    beastOpen.long = Number(server.beast.dirL) || 0;
    beastOpen.short = Number(server.beast.dirS) || 0;
  }
  if (spikeNew) evs.push({ ts: now, id: "market", n: "급변장 감지", type: "spike", msg: `15분 변동폭 ATR×3 초과(${ind.spikeRatio}x) → 1시간 신규 진입 정지` });
  if (autoEvolved) evs.push({ ts: now, id: "league", n: `🧬 세대 진화 G${autoEvolved.gen}`, type: "evolve", msg: `생존 ${autoEvolved.survived} · 기본 ${autoEvolved.baseProtected} · 교체 ${autoEvolved.replaced}` });
  const results = [];
  const sig = (b) => `${b.trades.length}|${b.logs.length}|${Math.round(b.cash)}|${b.pos ? `1:${b.pos.tp1Done ? 1 : 0}:${Math.round((Number(b.pos.peakPct) || 0) * 100)}:${Number(b.pos.pyrStage) || 0}:${Math.round(Number(b.pos.slPx) || 0)}` : 0}|${Math.round(b.dayPnl)}|${b.dayStop ? 1 : 0}|${b.weekIndex}|${b.lastCandleTs}|${b.idleRelax ? 1 : 0}`;
  const dirty = {};
  const touched = new Set();
  let tp1Fixed = 0, evalHl = 0, evalEl = 0, badN = 0, idleEv = 0;
  for (const i of evalShards) {
    for (const id of Object.keys((datas[i] && datas[i].bots) || {})) {
      const bot = datas[i] && datas[i].bots ? datas[i].bots[id] : null;
      if (!bot) { if (idx) { delete idx.sum[id]; delete idx.pos[id]; } continue; }
      if (isHighLev(bot)) evalHl += 1; else evalEl += 1;
      if (!bot.name || !(Number(bot.cash) > 0)) badN += 1;   // 🩺 저장 손상 감시(이름·현금 유실)
      /* v7.3 — 퇴출된 슬롯은 방치하지 않는다: 상위 1~5등 생존 봇 변주 신인을 즉시 투입(항상 100명 가동) */
      if (bot.bankrupt) {
        try {
          const rep = refillSlot(await loadIdx(), datas[i].bots, i, bot, now, server, freshDeaths);
          if (rep) { dirty[i] = true; touched.add(id); results.push({ id, ok: true, decision: `신인 즉시 충원 · ${rep.fromName}` }); continue; }
        } catch (e) { results.push({ id, ok: false, error: String((e && e.message) || e) }); continue; }
      }
      /* 🎯 v7.6 — 고배 75는 TP1 도달 시 100% 전량 익절 고정(보유 포지션에도 즉시 반영, 멱등) */
      if (isHighLev(bot) && !isSq(bot) && !isBeast(bot)) {   // v7.13 — S조는 부분익절(0.6~0.7) 유지 · 🦁 야수는 TP 없음
        if (!bot.cfg) bot.cfg = { ...DEF_CFG };
        if (Number(bot.cfg.tp1Frac) !== HL_TP1_FULL) { bot.cfg.tp1Frac = HL_TP1_FULL; dirty[i] = true; tp1Fixed += 1; }
        if (bot.pos && Number(bot.pos.tp1Frac) !== HL_TP1_FULL) { bot.pos.tp1Frac = HL_TP1_FULL; dirty[i] = true; }
      }
      bot.enabled = bot.enabled !== false;
      if (!bot.enabled) { bot.lastRunTs = bot.lastRunTs || 0; results.push({ id, ok: true, skipped: "off" }); continue; }
      const before = sig(bot);
      try {
        const r = runBot(bot, now, ind, { beastOpen }, evs);
        if (sig(bot) !== before) dirty[i] = true;
        touched.add(id);
        /* 💤 v7.9 — 8시간 무거래 퇴출은 같은 크론에서 바로 신인 교체(최대 4분을 기다리지 않는다) */
        if (r && r.idleEvicted) {
          idleEv += 1;
          try {
            const rep = refillSlot(await loadIdx(), datas[i].bots, i, bot, now, server, freshDeaths);
            if (rep) { dirty[i] = true; results.push({ id, ok: true, decision: `💤 무거래 교체 · ${rep.fromName}` }); continue; }
          } catch (e) { results.push({ id, ok: false, error: String((e && e.message) || e) }); continue; }
        }
        results.push({ id, ok: true, decision: r.decision });
      } catch (e) {
        results.push({ id, ok: false, error: String((e && e.message) || e) });
      }
    }
  }
  /* 후보가 많은 샤드는 통째로 읽어 처리(기존 방식) */
  for (const shIdx of loadList) {
    if (evalSet.has(shIdx)) continue;
    const db = datas[shIdx] && datas[shIdx].bots ? datas[shIdx].bots : {};
    for (const id of closeMap[shIdx] || []) {
      const bot = db[id];
      if (!bot) { if (idx) { delete idx.sum[id]; delete idx.pos[id]; } continue; }
      bot.enabled = bot.enabled !== false;
      const before = sig(bot);
      try {
        runBot(bot, now, ind, { posOnly: true }, evs);
        if (sig(bot) !== before) dirty[shIdx] = true;
        touched.add(id);
        /* v7.5 — 이 경로에서 퇴출된 고배 슬롯도 같은 크론에서 신인으로 교체(순환 4분을 기다리지 않는다) */
        if (bot.bankrupt) {
          const rep = refillSlot(idx, db, shIdx, bot, now, server, freshDeaths);
          if (rep) { dirty[shIdx] = true; touched.add(id); refilled.push(rep); }
        }
      } catch (e) {
        results.push({ id, ok: false, error: String((e && e.message) || e) });
      }
    }
  }
  /* 다른 샤드 포지션 점검·청산 — 봇 1개 단위로 저장 */
  for (const id of Object.keys(solo)) {
    const rec = solo[id];
    const bot = rec.bot;
    /* v7.3 — 다른 샤드에서 퇴출된 슬롯도 같은 크론에서 신인으로 교체 */
    if (bot.bankrupt) {
      const box = { [id]: bot };
      const rep = refillSlot(idx, box, rec.sh, bot, now, server, freshDeaths);
      if (rep) { await saveBotOnly(rec.sh, id, box[id]); touched.add(id); rec.bot = box[id]; refilled.push(rep); continue; }   // 🐞 v8.5 — rec.bot을 새 봇으로 교체(아래 인덱스 동기화가 전임자를 다시 쓰지 않게)
    }
    bot.enabled = bot.enabled !== false;
    const before = sig(bot);
    try {
      runBot(bot, now, ind, { posOnly: true }, evs);
      touched.add(id);
      if (sig(bot) !== before) { await saveBotOnly(rec.sh, id, bot); rec.saved = true; }
    } catch (e) {
      results.push({ id, ok: false, error: String((e && e.message) || e) });
    }
  }

  await Promise.all(Object.keys(dirty).map((i) => (usePatch ? writeShardPatch(Number(i), (datas[i] && datas[i].raw) || {}, datas[i] && datas[i].bots, server) : saveShard(Number(i), datas[i]))));

  /* 🔁 v5.1 1회성 마이그레이션 — 전 슬롯 재진입 쿨타임 0분(해제) */
  if (!(server.mig && server.mig.cooldown0)) {
    try {
      for (let i = 0; i < SHARDS; i++) {
        const d0 = datas[i] || (datas[i] = await readShard(i));
        let ch = false;
        for (const id of Object.keys(d0.bots || {})) {
          const b = d0.bots[id];
          if (b && b.cfg && Number(b.cfg.cooldownMin) !== 0) { b.cfg.cooldownMin = 0; ch = true; idxSync(idx, b, i); }
        }
        if (ch) { await saveShard(i, d0); dirty[i] = true; }
      }
      server.mig = { ...(server.mig || {}), cooldown0: true, cooldown0At: now };
    } catch (e) { server.migError = String((e && e.message) || e); }
  }

  /* 🔓 v6 1회성 마이그레이션 — 추세 봇 RSI 여유 확장(32~72/28~68) + 일부 순수돌파 (거래 기록 유지) */
  if (!(server.mig && server.mig.g1)) {
    try {
      let rChanged = 0, rNoRsi = 0;
      for (let i = 0; i < SHARDS; i++) {
        const d0 = datas[i] || (datas[i] = await readShard(i));
        let ch = false;
        for (const id of Object.keys(d0.bots || {})) {
          const b = d0.bots[id];
          if (b && relaxG1For(b)) { ch = true; rChanged += 1; if (b.cfg.noRsi) rNoRsi += 1; idxSync(idx, b, i); }
        }
        if (ch) { await saveShard(i, d0); dirty[i] = true; }
      }
      server.mig = { ...(server.mig || {}), g1: true, g1At: now, g1Changed: rChanged, g1NoRsi: rNoRsi };
    } catch (e) { server.migError = String((e && e.message) || e); }
  }

  /* 🔓 v6.2 1회성 마이그레이션 — 일일 -4% 당일 정지 해제 + 예전 -10% 기준 파산 봇 복구 (거래 기록 유지) */
  if (!(server.mig && server.mig.limits)) {
    try {
      let dsChanged = 0, restored = 0;
      for (let i = 0; i < SHARDS; i++) {
        const d0 = datas[i] || (datas[i] = await readShard(i));
        let ch = false;
        for (const id of Object.keys(d0.bots || {})) {
          const b = d0.bots[id];
          if (!b) continue;
          if (relaxDayStopFor(b)) { ch = true; dsChanged += 1; idxSync(idx, b, i); }
          if (restoreWipedBot(b, price)) { ch = true; restored += 1; idxSync(idx, b, i); }
        }
        if (ch) { await saveShard(i, d0); dirty[i] = true; }
      }
      server.mig = { ...(server.mig || {}), limits: true, limitsAt: now, dayStopChanged: dsChanged, restored };
    } catch (e) { server.migError = String((e && e.message) || e); }
  }

  /* 🔥 v6.3 1회성 마이그레이션 — 배팅 비중·레버 상향 (거래 기록 유지) */
  if (!(server.mig && server.mig.sizing)) {
    try {
      let sized = 0;
      for (let i = 0; i < SHARDS; i++) {
        const d0 = datas[i] || (datas[i] = await readShard(i));
        let ch = false;
        for (const id of Object.keys(d0.bots || {})) {
          const b = d0.bots[id];
          if (b && boostSizingFor(b)) { ch = true; sized += 1; idxSync(idx, b, i); }
        }
        if (ch) { await saveShard(i, d0); dirty[i] = true; }
      }
      server.mig = { ...(server.mig || {}), sizing: true, sizingAt: now, sizingChanged: sized };
    } catch (e) { server.migError = String((e && e.message) || e); }
  }

  /* 💰 v7.3 1회성 마이그레이션 — 전 봇 투입 방식·비중 98% 배정 + 1,500만 원 미만 퇴출·신인 충원 */
  if (!(server.mig && server.mig.fullseed)) {
    try {
      const fs = await fullSeedAll(idx, now, server);
      server.mig = { ...(server.mig || {}), fullseed: true, fullseedAt: now, fullseedChanged: fs.changed, fullseedCulled: fs.culled, fullseedByMode: fs.byMode };
    } catch (e) { server.migError = String((e && e.message) || e); }
  }

  /* 🧾 이번 크론에서 파산한 봇의 탈락 원인을 오답 노트에 누적 (idempotent) */
  for (const i of loadList) {
    const db = datas[i] && datas[i].bots ? datas[i].bots : {};
    for (const id of Object.keys(db)) {
      const b = db[id];
      if (b && b.death && !b.deathLogged) { freshDeaths.push(b.death); b.deathLogged = true; dirty[i] = true; }
    }
  }
  for (const id of Object.keys(solo)) {
    const b = solo[id].bot;
    if (b && b.death && !b.deathLogged) { freshDeaths.push(b.death); b.deathLogged = true; await saveBotOnly(solo[id].sh, id, b); }
  }
  if (freshDeaths.length) {
    server.deathNotes = mergeDeathNotes(server.deathNotes, freshDeaths);
    await Promise.all(Object.keys(dirty).map((i) => (usePatch ? writeShardPatch(Number(i), (datas[i] && datas[i].raw) || {}, datas[i] && datas[i].bots, server) : saveShard(Number(i), datas[i]))));
  }

  /* 🎭 v6 장세별 올스타 스위처 · 🏆 3분야 챔피언 — 인덱스 요약만 사용(초경량) */
  const curRegime = ind.mktRegime || marketRegimeOf(ind);
  /* 펀드·중간점검 차례(5분)에는 인덱스가 필요하다 — 그때만 지연 로드 */
  const fundDue = !server.check || server.check.bucket !== Math.floor(now / FUND_INTERVAL_MS);
  if (!idx && fundDue) await loadIdx();
  /* 인덱스 요약 동기화 (가동 수·포지션 수는 전체 인덱스 기준) — 인덱스를 확보한 **뒤에** 센다.
     🐞 v7.7 수정: 예전에는 이 집계가 지연 로드보다 앞에 있어 5분 펀드 크론마다 0/0/0을 덮어썼다. */
  let on = 0, posN = 0, total = 0;
  for (const id of idx ? idx.order : []) {
    const sh = shardOfId(idx, id);
    const bot = touched.has(id)
      ? ((datas[sh] && datas[sh].bots && datas[sh].bots[id]) || (solo[id] && solo[id].bot))
      : null;
    if (bot) idxSync(idx, bot, sh);
    const e = idx.sum[id];
    if (!e) continue;
    total += 1;
    if (e.e) on += 1;
    if (e.ps) posN += 1;
  }
  /* (v7.6 — 인덱스는 cron 끝에서 차분(PATCH) 저장한다. 여기서 풀롤 PUT하지 않는다) */
  if (idx) {
    try {
      server.allstar = computeAllstar(idx, curRegime, now);
      server.champions = {};
      for (const k of REG_KEYS) server.champions[k] = championOf(idx, k);
      server.allstarError = null;
    } catch (e) { server.allstarError = String((e && e.message) || e); }

    /* 🎭 v7 장세 3대장 스위칭 펀드 — 인덱스를 읽은 크론에서 가볍게 갱신(추가 DB I/O 0) */
    try {
      server.allstarFund = updateAllstarFund(server, idx, curRegime, price, now);
      server.allstarFundError = null;
    } catch (e) { server.allstarFundError = String((e && e.message) || e); }

    /* ⑥ 🏆 TOP5 합작 펀드 · 🩺 중간점검 — 5분마다 (초경량: 인덱스 요약만 사용) */
    const fundBucket = Math.floor(now / FUND_INTERVAL_MS);
    if (!server.check || server.check.bucket !== fundBucket) {
      try {
        server.deathNotes = server.deathNotes || emptyDeathNotes();
        server.fund = computeFund(idx, price, now, server.fund);
        server.check = computeCheck(idx, now, server);
        server.fundError = null;
      } catch (e) {
        server.fundError = String((e && e.message) || e);
      }
    }
    server.botsOn = on; server.botsTotal = total; server.posCount = posN;
    /* 💤 v7.9 무거래 현황 — 완화 중인 봇 수·이번 크론 교체 수·누적 교체 수(인덱스 요약만 사용, 추가 DB I/O 0) */
    let relaxN = 0;
    for (const id of idx.order) { const e = idx.sum[id]; if (e && e.ix) relaxN += 1; }
    const idleTotal = (Number(server.idleEvictN) || 0) + idleEv;
    server.idleEvictN = idleTotal;
    server.idle = { base: Number(server.idleBaseAt) || 0, relax: relaxN, added: idleEv, total: idleTotal, at: now };
    /* 🦁 v8.0 야수 리그 요약 — 몇 명이 몇 단까지 불타고 트레일이 켜졌는지 */
    let bN = 0, bPos = 0, bStageSum = 0, bTrail = 0, bMaxStage = 0, bDirL = 0, bDirS = 0, bAB = 0;
    for (const id of idx.order) {
      const e = idx.sum[id];
      if (!e || !e.bf) continue;
      bN += 1;
      if (e.ab) bAB += 1;
      if (e.ps) {
        bPos += 1;
        if (e.ps.s === "short") bDirS += 1; else bDirL += 1;
        bStageSum += Number(e.ps.bs) || 0;
        if (e.ps.on) bTrail += 1;
        bMaxStage = Math.max(bMaxStage, Number(e.ps.bs) || 0);
      }
    }
    server.beast = { n: bN, pos: bPos, dirL: bDirL, dirS: bDirS, ab: bAB, stageSum: bStageSum, maxStage: bMaxStage, trailOn: bTrail, ver: BEAST_VER, at: now, atKst: kstStr(now), r1On: BEAST_R1_ON ? 1 : 0, gateOn: BEAST_GATE_ON ? 1 : 0, r1Frac: BEAST_R1_FRAC, sideCap: BEAST_SIDE_CAP, volMax: BEAST_VOL_MAX, rsiMid: [BEAST_RSI_MID_LO, BEAST_RSI_MID_HI], oiAlign: BEAST_OI_ALIGN, oiStruct: BEAST_OI_STRUCT, oiRisk: BEAST_OI_RISK_PCT, oiSync: BEAST_OI_SYNC_CAP };
  }

  server.lastCronTs = now;
  server.lastTrigger = trigger;
  server.cronCount = (server.cronCount || 0) + 1;
  const { closes: _c, ...indLean } = ind;
  server.ind = indLean;
  /* 🐞 v7.7 — 인덱스를 읽지 않은 고배 크론은 직전 값을 **그대로 둔다**(0으로 덮어쓰지 않는다).
     가동 수·포지션 수는 정예 크론(≤4분)·5분 펀드 크론에서만 갱신된다. */
  if (!idx) {
    if (!(Number(server.botsTotal) > 0)) server.botsTotal = Number(server.botsTotal) || 0;
    if (!(Number(server.botsOn) > 0)) server.botsOn = Number(server.botsOn) || 0;
    if (!(Number(server.posCount) >= 0)) server.posCount = 0;
  }
  server.rotElite = (rotE + 1) % ELITE_ROT;
  if (tp1Fixed && !(server.mig && server.mig.hlTp1Full)) server.mig = { ...(server.mig || {}), hlTp1Full: true, hlTp1FullAt: now, hlTp1FullChanged: tp1Fixed };
  server.rot = rotE;
  server.lastShard = evalShard;
  server.evalShards = evalShards;
  server.eliteDue = eliteDue;
  /* v7.6 — 이번 크론이 실제로 평가한 봇 수(고배/정예) — 라이브 검증용 요약 2개 숫자 */
  server.evalN = { n: results.length, hl: evalHl, el: evalEl, at: now };
  server.audit = { bad: badN, at: now, patch: usePatch ? 1 : 0 };
  if (evs.length) server.events = [...evs, ...(Array.isArray(server.events) ? server.events : [])].slice(0, MAX_EVENTS);
  /* 💀 퇴출 이력 — v7.6부터 evict.json에 따로 쌓는다(새 기록이 있을 때만 read/write) */
  try { await flushEvictions(server, now); } catch (e) { server.evictLogError = String((e && e.message) || e); }
  /* 1회 이전 — server.evictions → evict.json */
  if (!(server.mig && server.mig.evictFile)) {
    try {
      const oldList = Array.isArray(server.evictions) ? server.evictions : [];
      let list = [];
      try { list = (await readJSON(URL_EVICT)) || []; } catch (_) {}
      if (!Array.isArray(list)) list = [];
      const merged = trimEvictions([...list, ...oldList], now);
      await writeJSON(URL_EVICT, merged);
      server.evict7d = merged.filter((e) => e && Number(e.ts) >= now - 7 * 86400000).length;
      delete server.evictions;
      server.mig = { ...(server.mig || {}), evictFile: true, evictFileAt: now, evictFileN: merged.length };
    } catch (e) { server.evictLogError = String((e && e.message) || e); }
  }
  if (!(server.mig && server.mig.evictLog)) {
    try {
      const added = backfillEvictions(server, now);
      server.mig = { ...(server.mig || {}), evictLog: true, evictLogAt: now, evictLogBackfill: added };
      server.evictLogError = null;
    } catch (e) { server.evictLogError = String((e && e.message) || e); }
  }
  server.error = null;
  if (idx) { try { if (usePatch) await writeIndexPatch(idx, idxSnap); else await writeIndex(idx); } catch (e) { server.writePatchError = String((e && e.message) || e); await writeIndex(idx); } }
  try { if (usePatch) await saveServerDiff(server, serverRaw); else await saveServer(server); } catch (e) { server.writePatchError = String((e && e.message) || e); await saveServer(server); }
  return { ok: true, results, server, evalShard };
}

/** 인덱스 요약만으로 현재가 평가금액 — v8.1: 남은 증거금(e.pm)을 쓴다(idxToApi와 같은 식) */
function idxEquityOf(e, price) {
  const p = e.ps;
  const upnl = p && price ? p.q * (price - p.e) * (p.s === "long" ? 1 : -1) - p.q * price * (e.fee / 100) : 0;
  const pm = p ? (e.pm != null ? Number(e.pm) : Number(p.m) || 0) : 0;
  return (Number(e.ca) || 0) + pm + upnl;
}

/** ⑥ 🏆 TOP5 합작 펀드 — 살아남은(파산 제외) 봇 상위 5의 실시간 수익률 평균(각 20%), 1억 원 기준 */
function computeFund(idx, price, now, prev) {
  const list = [];
  for (const id of idx.order) {
    const e = idx.sum[id];
    if (!e || e.bk) continue;
    const eq = idxEquityOf(e, price);
    list.push({ id: e.id, n: e.n, eq, retPct: e.s > 0 ? ((eq - e.s) / e.s) * 100 : 0 });
  }
  list.sort((a, b) => b.retPct - a.retPct);
  const top = list.slice(0, FUND_TOP);
  const avg = top.length ? top.reduce((a, t) => a + t.retPct, 0) / top.length : 0;
  const eq = FUND_SEED * (1 + avg / 100);
  const hist = prev && Array.isArray(prev.hist) ? prev.hist.slice(-(FUND_HIST_MAX - 1)) : [];
  hist.push([now, Math.round(eq)]);
  return {
    seed: FUND_SEED, eq: Math.round(eq), retPct: Math.round(avg * 100) / 100,
    at: now, atKst: kstStr(now), since: (prev && prev.since) || now,
    n: top.length, intervalMin: FUND_INTERVAL_MS / 60000,
    top: top.map((t) => ({ id: t.id, n: t.n, retPct: Math.round(t.retPct * 100) / 100, eq: Math.round(t.eq) })),
    hist,
  };
}

/* ---------------- v7 🎭 장세 3대장 스위칭 펀드 ----------------
 * 1억 원 가상 계좌를 현재 장세(bull/bear/range)의 챔피언 봇에 그대로 붙여 운용한다.
 *  · 추가 DB 읽기/쓰기 없음 — 1분 크론이 server를 저장할 때 allstarFund도 함께 저장된다.
 *  · 진입: 챔피언이 포지션을 보유 중이면 같은 방향·5x·20% 비중·같은 TP/SL/트레일링으로 가상 진입
 *  · 청산: TP1(50% 부분익절) → TP2 → 트레일링 → SL/BE, 장세가 바뀌어 챔피언이 교체되고
 *          반대 방향이면 정리 후 스위칭.
 *  · hist는 1분 1포인트, 최대 144포인트. */
function allstarFundInit(now) {
  const t = now || Date.now();
  return {
    seed: AF_SEED, cash: AF_SEED, pos: null, trades: 0, wins: 0, pnl: 0, realized: 0,
    activeRegime: null, activeBotId: null, activeBotName: null, activeSide: null,
    hist: [], since: t, at: t, atKst: kstStr(t), eq: AF_SEED, retPct: 0, winRate: 0,
    lev: AF_LEV, marginPct: AF_MARGIN_PCT, fee: AF_FEE,
  };
}
/** 스위칭 펀드 평가금액 — 현금 + 남은 증거금 + 미실현 손익(수수료 반영) */
function afEquity(f, price) {
  if (!f) return 0;
  const cash = Number(f.cash) || 0;
  const p = f.pos;
  if (!p) return cash;
  const px = Number(price) || Number(p.entryPx) || 0;
  const qty = Number(p.qty) || 0;
  const upnl = qty * (px - Number(p.entryPx)) * dirOf(p.side) - qty * px * ((Number(f.fee) || AF_FEE) / 100);
  return cash + (Number(p.margin) || 0) + upnl;
}
/** 스위칭 펀드 청산(부분/전체) — 봇과 같은 회계(수수료·부분익절)를 쓴다 */
function afClose(f, price, frac, reason, now) {
  const p = f.pos;
  if (!p) return null;
  const qty = Number(p.qty) * frac, margin = Number(p.margin) * frac;
  const gross = qty * (price - Number(p.entryPx)) * dirOf(p.side);
  const exitFee = qty * price * ((Number(f.fee) || AF_FEE) / 100);
  const pnl = gross - exitFee;
  f.cash = (Number(f.cash) || 0) + margin + pnl;
  p.qty -= qty; p.margin -= margin; p.pnlSoFar = (Number(p.pnlSoFar) || 0) + pnl;
  if (frac >= 1) {
    const net = p.pnlSoFar - (Number(p.entryFee) || 0);
    f.trades = (Number(f.trades) || 0) + 1;
    if (net > 0) f.wins = (Number(f.wins) || 0) + 1;
    f.realized = Math.round(((Number(f.realized) || 0) + net) * 100) / 100;
    f.last = { at: now, side: p.side, reason, pnl: Math.round(net), botId: p.botId || null, botName: p.botName || null };
    f.pos = null;
    return net;
  }
  return pnl;
}
/** 현재 장세 챔피언 — server.champions[regime], 없으면 전체 1등 봇으로 폴백 */
function allstarChampion(idx, regime, server) {
  const c = server && server.champions ? server.champions[regime] : null;
  if (c && c.id && idx.sum[c.id]) return c;
  let best = null;
  for (const id of idx.order) {
    const e = idx.sum[id];
    if (!e || e.bk || !e.e || !e.tr) continue;
    const cand = { id: e.id, name: e.n, n: e.n, trades: e.tr, winRate: e.wr || 0, pf: e.pf || 0, pnl: e.pl || 0, fallback: true };
    if (!best || cand.winRate > best.winRate || (cand.winRate === best.winRate && cand.pf > best.pf)) best = cand;
  }
  return best;
}
/** 1분 크론 갱신 — server와 함께 저장되므로 추가 Firebase I/O가 없다 */
function updateAllstarFund(server, idx, regime, price, now) {
  let f = server.allstarFund;
  if (!f || typeof f !== "object" || Array.isArray(f) || !(Number(f.seed) > 0)) f = allstarFundInit(now);
  f.seed = AF_SEED; f.lev = AF_LEV; f.marginPct = AF_MARGIN_PCT; f.fee = AF_FEE;
  f.cash = Number(f.cash); if (!isFinite(f.cash)) f.cash = AF_SEED;
  f.trades = Number(f.trades) || 0; f.wins = Number(f.wins) || 0;
  f.realized = Number(f.realized) || 0;
  if (!Array.isArray(f.hist)) f.hist = [];

  const champ = allstarChampion(idx, regime, server);
  const champId = champ && champ.id ? champ.id : null;
  const champName = champ ? (champ.name || champ.n || null) : null;
  const ce = champId ? idx.sum[champId] : null;
  const cps = ce && ce.ps ? ce.ps : null;
  const px = Number(price) || 0;

  /* ① 보유 포지션 — 챔피언과 동일한 TP1 → TP2 → 트레일링 → SL/BE 순서로 청산 */
  if (f.pos && px > 0) {
    const p = f.pos;
    const movePct = ((px - p.entryPx) / p.entryPx) * 100 * dirOf(p.side);
    p.peakPct = Math.max(Number(p.peakPct) || 0, movePct);
    const t1 = Number(p.t1) || 0, t2 = Number(p.t2) || 0;
    if (!p.tp1Done && movePct >= t1) {
      afClose(f, px, 0.5, "TP1", now);
      p.tp1Done = true;
      p.slPx = p.entryPx;
    }
    if (f.pos) {
      const trailPct = Number(p.trailPct) || 0;
      const trailAct = Math.min(1.0, t1);
      const trailHit = trailPct > 0 && p.peakPct >= trailAct && p.peakPct - movePct >= trailPct;
      if (movePct >= t2) afClose(f, px, 1, "TP2", now);
      else if (trailHit) afClose(f, px, 1, "TRAIL", now);
      else {
        const slHit = dirOf(p.side) > 0 ? px <= p.slPx : px >= p.slPx;
        if (slHit) afClose(f, px, 1, p.tp1Done ? "BE" : "SL", now);
      }
    }
  }

  /* ② 장세가 바뀌어 챔피언이 교체됐고 반대 방향이면 정리 후 스위칭 */
  if (f.pos && px > 0 && regime !== f.pos.regime && champId && champId !== f.pos.botId && cps && cps.s !== f.pos.side) {
    afClose(f, px, 1, "SWITCH", now);
  }

  /* ③ 무포지션 + 챔피언이 보유 중 → 같은 방향·5x·20%·같은 TP/SL/트레일링으로 가상 진입 */
  if (!f.pos && cps && px > 0) {
    const eq = afEquity(f, px);
    const margin = Math.min(Number(f.cash) || 0, (eq * AF_MARGIN_PCT) / 100);
    const entryFee = (margin * AF_LEV * AF_FEE) / 100;
    if (margin >= 1000 && f.cash >= margin + entryFee) {
      const ePx = Number(cps.e) || px;
      const slPx = Number(cps.p) || 0;
      const slPct = slPx > 0 && ePx > 0 ? Math.abs((slPx - ePx) / ePx) * 100 : (Number(ce.sl) || 0.8);
      const qty = (margin * AF_LEV) / px;
      f.cash -= margin + entryFee;
      f.pos = {
        side: cps.s, entryPx: px, qty, margin, initMargin: margin, lev: AF_LEV,
        openedTs: now, tp1Done: false, entryFee, pnlSoFar: 0, peakPct: 0,
        t1: Number(cps.t1) || Number(ce.t1) || 1.2,
        t2: Number(cps.t2) || Number(ce.t2) || 2.5,
        slPct: Math.round(slPct * 100) / 100,
        slPx: cps.s === "long" ? px * (1 - slPct / 100) : px * (1 + slPct / 100),
        trailPct: Number(ce.tp) || 0,
        botId: champId, botName: champName, regime,
      };
    }
  }

  /* ④ 표시용 상태 */
  f.activeRegime = regime;
  if (f.pos) {
    f.activeBotId = f.pos.botId;
    f.activeBotName = f.pos.botName;
    f.activeSide = f.pos.side;
  } else if (champId) {
    f.activeBotId = champId;
    f.activeBotName = champName;
    f.activeSide = cps ? cps.s : null;
  }
  const eq = px > 0 ? afEquity(f, px) : (Number(f.eq) || AF_SEED);
  f.eq = Math.round(eq);
  f.retPct = Math.round(((eq - AF_SEED) / AF_SEED) * 10000) / 100;
  f.pnl = Math.round(eq - AF_SEED);
  f.winRate = f.trades ? Math.round((f.wins / f.trades) * 1000) / 10 : 0;
  f.at = now; f.atKst = kstStr(now);
  f.posInfo = f.pos ? {
    side: f.pos.side, entryPx: Math.round(f.pos.entryPx * 100) / 100,
    qty: f.pos.qty, margin: Math.round(f.pos.margin),
    t1: f.pos.t1, t2: f.pos.t2, slPx: Math.round(f.pos.slPx * 100) / 100,
    slPct: f.pos.slPct, tp1Done: !!f.pos.tp1Done, peakPct: Math.round((Number(f.pos.peakPct) || 0) * 100) / 100,
    openedKst: kstStr(f.pos.openedTs).slice(5, 16), botName: f.pos.botName,
  } : null;
  const last = f.hist.length ? f.hist[f.hist.length - 1] : null;
  if (!last || now - Number(last[0]) >= 55000) {
    f.hist.push([now, Math.round(eq)]);
    while (f.hist.length > AF_HIST_MAX) f.hist.shift();
  } else {
    f.hist[f.hist.length - 1] = [now, Math.round(eq)];
  }
  return f;
}

/** 거래량 가중 승률·PF 집계 (중간점검 학습 전/후 비교) */
function aggPerf(list) {
  let bots = 0, trades = 0, wins = 0, pfW = 0;
  for (const e of list) {
    const t = Number(e.tr) || 0;
    if (!t) continue;
    bots += 1; trades += t;
    wins += Math.round((t * (Number(e.wr) || 0)) / 100);
    pfW += (Number(e.pf) || 0) * t;
  }
  return {
    bots, trades,
    winRate: trades ? Math.round((wins / trades) * 1000) / 10 : 0,
    pf: trades ? Math.round((pfW / trades) * 100) / 100 : 0,
  };
}

/** 🩺 중간점검 — 학습 전/후 · 식물 봇 · 파산 · 크론 상태 */
function computeCheck(idx, now, server) {
  const entries = idx.order.map((id) => idx.sum[id]).filter(Boolean);
  const learned = entries.filter((e) => (e.gn || 1) > 1 || e.fx);
  const raw = entries.filter((e) => !((e.gn || 1) > 1 || e.fx));
  const zombies = entries.filter((e) => {
    if (e.bk) return false;
    if (!e.tr) return now - (e.c || now) >= ZOMBIE_MS;
    return e.lt ? now - e.lt >= ZOMBIE_MS : false;
  });
  return {
    bucket: Math.floor(now / FUND_INTERVAL_MS), at: now, atKst: kstStr(now),
    learn: { on: aggPerf(learned), off: aggPerf(raw) },
    zombies: zombies.length,
    zombieNames: zombies.slice(0, 4).map((e) => e.n),
    bankrupt: entries.filter((e) => e.bk).length,
    cronOk: !server.error,
    cronError: server.error || null,
    totals: { bots: entries.length, on: entries.filter((e) => e.e).length, pos: entries.filter((e) => e.ps).length },
  };
}

/** 🏆 장세 1봇 — 해당 장세 표본 3건↑ 우선, 없으면 장세 표본 보유 봇 중 최고 */
function championOf(idx, regime) {
  const ri = REG_KEYS.indexOf(regime);
  const pool = [];
  for (const id of idx.order) {
    const e = idx.sum[id];
    if (!e || e.bk || !e.e) continue;
    const rs = regStatOf((e.rg || [])[ri]);
    if (!rs.trades) continue;
    pool.push({ id: e.id, n: e.n, ...rs });
  }
  const ranked = (list) => list.slice().sort((a, b) => (b.winRate - a.winRate) || (b.pf - a.pf) || (b.trades - a.trades) || (b.pnl - a.pnl));
  const sample = pool.filter((p) => p.trades >= ALLSTAR_MIN);
  const pick = (ranked(sample)[0]) || (ranked(pool)[0]) || null;
  if (!pick) return null;
  return {
    regime, regimeLabel: REG_LABEL[regime] || regime,
    id: pick.id, name: pick.n, n: pick.n, trades: pick.trades, wins: pick.wins,
    winRate: pick.winRate, pf: pick.pf, pnl: pick.pnl,
    sample: sample.length ? "표본 3건↑" : "표본 부족",
    pool: pool.length, minSample: ALLSTAR_MIN,
  };
}
/** 🎭 현재 장세 올스타 — 표본 3건↑ 최고 승률/PF 봇, 표본 없으면 전체 최고 봇 */
function computeAllstar(idx, regime, now) {
  const c = championOf(idx, regime);
  if (c) {
    return {
      ...c,
      reason: c.sample === "표본 3건↑" ? `${REG_LABEL[regime] || regime} 표본 ${ALLSTAR_MIN}건↑ 최고 승률` : `${REG_LABEL[regime] || regime} 표본 부족 — 현재 장세 최고 봇`,
      at: now, atKst: kstStr(now),
    };
  }
  let best = null;
  for (const id of idx.order) {
    const e = idx.sum[id];
    if (!e || e.bk || !e.e || !e.tr) continue;
    const cand = { id: e.id, n: e.n, trades: e.tr, wins: Math.round((e.tr * (e.wr || 0)) / 100), winRate: e.wr || 0, pf: e.pf || 0, pnl: e.pl || 0 };
    if (!best || cand.winRate > best.winRate || (cand.winRate === best.winRate && cand.pf > best.pf)) best = cand;
  }
  if (!best) return { regime, regimeLabel: REG_LABEL[regime] || regime, id: null, name: null, n: null, reason: "표본 없음", sample: "표본 없음", pool: 0, at: now, atKst: kstStr(now) };
  return { regime, regimeLabel: REG_LABEL[regime] || regime, ...best, name: best.n, sample: "표본 없음", reason: "해당 장세 표본 없음 — 전체 최고 봇", pool: 0, at: now, atKst: kstStr(now) };
}

/** 인덱스 스냅샷만으로 TP/SL 판정 (샤드 로드 없이) */
function posActionOf(e, price) {
  const p = e.ps;
  if (!p || !price || !(p.e > 0)) return null;
  const dir = p.s === "long" ? 1 : -1;
  const move = ((price - p.e) / p.e) * 100 * dir;
  if (p.b) {
    /* 🦁 v8.0 — 야수: TP 없음. SL 먼저, 그다음 절대 고점 대비 트레일 되돌림 */
    const slB = Number(p.p) || 0;
    if (slB > 0 && (dir > 0 ? price <= slB : price >= slB)) return p.d ? "BE" : "SL";
    const fp = Number(p.fp) || Number(p.e) || 0;
    const pk = dir > 0 ? Math.max(Number(p.pp) || price, price) : Math.min(Number(p.pp) || price, price);
    const firstPct = fp > 0 ? ((pk - fp) / fp) * 100 * dir : 0;
    const drop = pk > 0 ? (Math.abs(pk - price) / pk) * 100 : 0;
    if (Number(p.ta) > 0 && firstPct >= Number(p.ta) && Number(p.tc) > 0 && drop >= Number(p.tc)) return "TRAIL";
    return null;
  }
  const t1 = p.t1 != null ? p.t1 : e.t1;
  const t2 = p.t2 != null ? p.t2 : e.t2;
  if (!p.d && move >= t1) return "TP1";
  if (move >= t2) return "TP2";
  /* 🔥 20배 이상 강제청산 — 스냅샷의 남은 증거금(e.pm)으로 판정(v8.1). 옛 인덱스(pm 없음)는 초기 증거금×TP1 잔량으로 근사 */
  const curM = Number(e.pm) > 0 ? Number(e.pm) : p.m * (p.d ? 0.5 : 1);
  if ((p.l || 0) >= LIQ_LEV && p.q > 0 && curM > 0) {
    const lq = p.s === "long" ? p.e - curM / p.q : p.e + curM / p.q;
    if (p.s === "long" ? price <= lq : price >= lq) return "LIQ";
  }
  /* ③ 트레일링 스탑 — 스냅샷 peak 기준 */
  const trail = Number(e.tp) || 0;
  const peak = Math.max(Number(p.pk) || 0, move);
  if (trail > 0 && peak >= Math.min(1.0, t1) && peak - move >= trail) return "TRAIL";
  if (p.p && (dir > 0 ? price <= p.p : price >= p.p)) return p.d ? "BE" : "SL";
  return null;
}

function idxSync(idx, bot, shardIdx) {
  const id = bot.id;
  if (!idx.order.includes(id)) idx.order.push(id);
  if (!idx.shards[shardIdx].includes(id)) {
    for (const a of idx.shards) { const k = a.indexOf(id); if (k >= 0) a.splice(k, 1); }
    idx.shards[shardIdx].push(id);
  }
  idx.sum[id] = idxEntry(bot);
  if (bot.pos) idx.pos[id] = shardIdx; else delete idx.pos[id];
}
function idxRemove(idx, id) {
  for (const a of idx.shards) { const k = a.indexOf(id); if (k >= 0) a.splice(k, 1); }
  const k2 = idx.order.indexOf(id); if (k2 >= 0) idx.order.splice(k2, 1);
  delete idx.sum[id]; delete idx.pos[id];
}

async function readServer() {
  try { return (await readJSON(URL_SERVER)) || null; } catch (_) { return null; }
}
async function saveServer(s) { try { await writeJSON(URL_SERVER, s); } catch (_) {} }

/* ---------------- 🧊 v7.13 조회 응답 캐시 ----------------
   화면은 15초마다 /bots·/status 를 부르는데, 데이터는 1분 크론에서만 바뀐다.
   같은 Worker 인스턴스에서는 30초 동안 같은 주소의 응답을 다시 쓰고 Firebase 를 읽지 않는다
   (Firebase 다운로드 한도 보호). POST(설정 변경 등)가 오면 즉시 비운다. */
const RESP_CACHE = new Map();
const RESP_CACHE_MS = 30000;
const RESP_CACHE_MAX = 60;
function respCacheGet(key) {
  const h = RESP_CACHE.get(key);
  if (!h) return null;
  if (Date.now() - h.at > RESP_CACHE_MS) { RESP_CACHE.delete(key); return null; }
  return new Response(h.body, { status: h.status, headers: { ...CORS, "Content-Type": "application/json; charset=utf-8", "X-Autobot-Cache": "hit" } });
}
async function respCachePut(key, res) {
  if (!res || res.status !== 200) return res;
  const body = await res.text();
  if (RESP_CACHE.size >= RESP_CACHE_MAX) { const k0 = RESP_CACHE.keys().next().value; RESP_CACHE.delete(k0); }
  RESP_CACHE.set(key, { at: Date.now(), body, status: res.status });
  return new Response(body, { status: res.status, headers: { ...CORS, "Content-Type": "application/json; charset=utf-8", "X-Autobot-Cache": "miss" } });
}

/* ---------------- HTTP ---------------- */
async function handle(req, env) {
  const url = new URL(req.url);
  const path = url.pathname.replace(/\/+$/, "") || "/";
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  /* 🔑 v7.13 — 리그 일괄 관리(/league/*)는 관리자 비밀번호가 있어야 한다.
     비밀번호는 Cloudflare 대시보드의 Secret(ADMIN_KEY)에만 저장하고 코드에는 넣지 않는다(코드 공개 대비).
     ADMIN_KEY 를 아직 설정하지 않았으면 이 경로들은 잠긴 상태다. 화면은 X-Admin-Key 헤더로 보낸다. */
  if (req.method === "POST" && path.startsWith("/league/")) {
    const want = env && env.ADMIN_KEY ? String(env.ADMIN_KEY) : "";
    const given = String(req.headers.get("X-Admin-Key") || "");
    if (!want) return json({ ok: false, needAdmin: true, error: "관리자 비밀번호(ADMIN_KEY)가 아직 설정되지 않아 리그 관리 기능이 잠겨 있습니다" }, 403);
    if (given !== want) return json({ ok: false, needAdmin: true, error: "관리자 비밀번호가 맞지 않습니다" }, 401);
  }

  if(req.method==="POST"&&(path==="/league/btc1000"||path==="/league/btc50000"||path==="/league/vipgrad")){
    const b=await milRead(path.split("/").pop()),cmd=await req.json();
    if(!b||b.bankrupt||typeof cmd.enabled!=="boolean")return json({ok:false},400);
    b.enabled=cmd.enabled;
    b.note=b.enabled?"진입 대기":"신규 진입 중지";
    if(!b.pos)b.nextHour=(Math.floor(Date.now()/MIL_H)+1)*MIL_H;
    await writeJSON(milURL(b.id),b);RESP_CACHE.clear();
    return json({ok:true,enabled:b.enabled});
  }
  if (req.method === "GET" && (path === "/bots" || path === "/overview" || path === "/status" || path === "/server" || path === "/evictions")) {
    const key = path + "?" + url.searchParams.toString();
    const hit = respCacheGet(key);
    if (hit) return hit;
    return respCachePut(key, await handleGet(req, url, path));
  }
  if (req.method !== "GET") RESP_CACHE.clear();
  return handleGet(req, url, path);
}
async function handleGet(req, url, path) {
  if (req.method === "GET") {
    if (path === "/" || path === "/ping") {
      return json({ ok: true, service: "arena-autobot", v: VERSION, rev: REV, multi: true, league: MAX_BOTS, ts: Date.now() });
    }
    if (path === "/server") {
      return json({ ok: true, ...serverView(await readServer()) });
    }
    if (path === "/bots" || path === "/overview") {
      const server = await readServer();
      const idx = await ensureIndex();
      const price = server && server.ind ? server.ind.price : 0;
      /* v7.2 — 전체 봇 롱·숏 누적 승률(인덱스 요약 sd 합산: 추가 DB I/O 0, 응답 크기 +0.2KB) */
      const sides = (() => {
        const acc = [[0, 0], [0, 0]];
        idx.order.forEach((id) => {
          const e = idx.sum[id];
          if (!e || !Array.isArray(e.sd)) return;
          for (const i of [0, 1]) { const r = e.sd[i]; if (!r) continue; acc[i][0] += Number(r[0]) || 0; acc[i][1] += Number(r[1]) || 0; }
        });
        const one = (r) => { const tr = r[0], w = r[1]; return { trades: tr, wins: w, losses: Math.max(0, tr - w), winRate: tr ? Math.round((w / tr) * 1000) / 10 : 0 }; };
        return { long: one(acc[0]), short: one(acc[1]) };
      })();
      const list = [];
      idx.order.forEach((id, i) => { const e = idx.sum[id]; if (e) list.push(idxToApi(e, price, i + 1)); });
      const papers=await Promise.all([MIL_ID,V3_ID,VIP_ID].map(id=>milRead(id).catch(()=>null)));
      for(const paper of papers.filter(Boolean)){
        const item=idxToApi(idxEntry(paper,Date.now()),price,list.length+1);
        list.push({...item,league:true,name:paper.name,note:paper.note});
        for(const key of ["long","short"]){
          const stats=summaryOf(paper,price).bySide[key],side=sides[key];
          side.trades+=stats.trades||0;side.wins+=stats.wins||0;
          side.losses=side.trades-side.wins;side.winRate=side.trades?Math.round(side.wins*1000/side.trades)/10:0;
        }
      }
      list.sort((a, b) => b.account.retPct - a.account.retPct);
      return json({
        ok: true, server: serverView(server), bots: list, count: list.length,
        league: { total: list.length, on: list.filter((b) => b.enabled).length, pos: list.filter((b) => b.hasPos).length, cap: MAX_BOTS, sides,
          elite: list.filter((b) => !b.highlev).length, highlev: list.filter((b) => b.highlev).length, beast: list.filter((b) => !!b.beast).length },
      });
    }
    /* 💀 /evictions?days=7 — 최근 N일(기본 7·최대 14) 퇴출 목록. 일반 events(36건)에서 밀려난 기록도 여기에 남는다 */
    if (path === "/evictions") {
      const now = Date.now();
      const raw = url.searchParams.get("days");
      const days = raw == null || raw === "" ? 7 : num(raw, 7, 1, EVICT_KEEP_DAYS);
      const server = await readServer();
      let evAll = null;
      try { evAll = await readJSON(URL_EVICT); } catch (_) {}
      if (!Array.isArray(evAll)) evAll = server && Array.isArray(server.evictions) ? server.evictions : [];
      const since = now - days * 86400000;
      const items = evAll
        .filter((e) => e && Number(e.ts) >= since)
        .sort((a, b) => (Number(b.ts) || 0) - (Number(a.ts) || 0))
        .map((e) => ({ ...e, tsKst: kstStr(Number(e.ts) || now), ageMin: Math.max(0, Math.round((now - (Number(e.ts) || now)) / 60000)) }));
      return json({
        ok: true, days, count: items.length, items,
        kept: evAll.length,
        keepDays: EVICT_KEEP_DAYS, nowKst: kstStr(now),
      });
    }
    if (path === "/status") {
      const id = url.searchParams.get("botId") || "default";
      const server = await readServer();
      if(id===MIL_ID||id===V3_ID||id===VIP_ID){
        const b=await milRead(id);
        if(!b)return json({ok:false,error:"initializing"},404);
        return json({ok:true,server:serverView(server),bot:{...detailOf(b,server),league:true,note:b.note,feedError:b.error||"",nextHour:b.nextHour,score:b.vipScore,scoreTime:b.vipTime,signalSource:b.source,feedTs:b.feedTs}});
      }
      const idx = await ensureIndex();
      const sh = shardOfId(idx, id);
      if (sh == null) return json({ ok: false, error: "bot not found: " + id, ids: idx.order.slice(0, 120) }, 404);
      const data = await readShard(sh);
      const bot = data.bots[id];
      if (!bot) return json({ ok: false, error: "bot not found: " + id }, 404);
      return json({ ok: true, server: serverView(server), bot: detailOf(bot, server), shard: sh });
    }
    return json({ ok: false, error: "unknown endpoint" }, 404);
  }

  if (req.method !== "POST") return json({ ok: false, error: "method not allowed" }, 405);
  const body = await readBody(req);
  const server = (await readServer()) || {};
  const idx = await ensureIndex();

  /* ---------- 리그 일괄 제어 ---------- */
  if (path === "/league/seed") {
    const count = Math.min(LEAGUE_TARGET, Math.max(1, Math.floor(Number(body.count != null ? body.count : LEAGUE_TARGET)) || LEAGUE_TARGET));
    const matrix = !!(body.matrix === true || body.matrix === "true");
    const r = await leagueSeed(idx, count, Date.now(), { matrix });
    if (!server.gen) server.gen = 1;
    if (!server.genStartTs) server.genStartTs = Date.now();
    await saveServer(server);
    return json({ ok: true, ...r, cap: MAX_BOTS, gen: server.gen, league: { total: r.total } });
  }

  if (path === "/league/evolve") {
    const now = Date.now();
    const r = await leagueEvolve(idx, now, { notes: server.deathNotes });
    if (!r.ok) return json({ ok: false, error: r.error }, 400);
    server.gen = r.summary.gen;
    server.genStartTs = now;
    server.lastEvolveAt = now;
    server.lastEvolveSummary = r.summary;
    if (r.notes) server.deathNotes = r.notes;
    await saveServer(server);
    return json({ ok: true, summary: r.summary, children: r.children, notes: r.notes });
  }

  if (path === "/league/seed-highlev") {
    const now = Date.now();
    const r = await leagueSeedHighLev(idx, now);
    if (!r.ok) return json({ ok: false, error: r.error }, r.error && /가득/.test(r.error) ? 429 : 400);
    if (!server.gen) server.gen = 1;
    if (!server.genStartTs) server.genStartTs = now;
    await saveServer(server);
    return json({ ok: true, ...r, cap: MAX_BOTS, levMax: LEV_MAX });
  }

  if (path === "/league/wrongtest10" || path === "/league/wrongtest10_v2") {
    /* 🧪 오답테스트 10명 투입·개편 — v7.12부터는 기존 10슬롯을 새 규격으로 갈아끼우고 계좌를 1억에서 재출발(멱등) */
    const now = Date.now();
    const r = await leagueWrongTest10(idx, now, server);
    await saveServer(server);
    return json({ ok: true, ...r, cap: MAX_BOTS });
  }

  if (path === "/league/beast25") {
    const now = Date.now();
    const r = await leagueBeast25(idx, now, server);
    if (r.ok) server.mig = { ...(server.mig || {}), beast25: true, beast25At: now, beast25Created: r.created, beast25Kept: r.kept };
    await saveServer(server);
    return json({ ...r, cap: MAX_BOTS, ver: BEAST_VER, rules: { evictEq: BEAST_EVICT_EQ, maxStage: BEAST_MAX_STAGES, tp: "OFF(트레일링 전용)", sets: BEAST_SETUPS.map((x) => x.label) } }, r.ok ? 200 : 400);
  }
  if (path === "/league/bankkul") {
    /* 🍯 v8.2 반꿀(야수8 정반대) 투입·재확인(멱등) — 살아 있으면 kept 1 */
    const now = Date.now();
    const r = await leagueBankkul(idx, now, server);
    if (r.ok) server.mig = { ...(server.mig || {}), bankkul: true, bankkulAt: now, bankkulCreated: r.created, bankkulKept: r.kept, bankkulId: r.id };
    await saveServer(server);
    return json({ ...r, cap: MAX_BOTS, rules: { invertSignal: 1, src: `[야수${BANK_SRC}·OI스윕반전25x]`, lev: 25, marginPct: BANK_MARGIN_PCT, tp: "OFF(트레일링 전용)", evictEq: BEAST_EVICT_EQ } }, r.ok ? 200 : 400);
  }
  if (path === "/league/sq12") {
    /* 🛡 v7.13 S조 12명 투입·보정(멱등) */
    const now = Date.now();
    const r = await leagueSq12(idx, now, server);
    if (r.ok) server.mig = { ...(server.mig || {}), sq12: true, sq12At: now, sq12Created: r.created };
    await saveServer(server);
    return json({ ...r, cap: MAX_BOTS }, r.ok ? 200 : 400);
  }

  if (path === "/league/trim") {
    /* ✂️ v8.3 리그 50명 정리 — 기본 드라이런. {apply:true, ids:[...]} 로 고른 봇만 실제 삭제 */
    const now = Date.now();
    const r = await leagueTrim(idx, now, server, { apply: body.apply === true || body.apply === "true", ids: body.ids, target: body.target });
    if (r.ok && r.apply) await saveServer(server);
    return json(r, r.ok ? 200 : 400);
  }

  if (path === "/league/prune-hl") {
    /* ✂️ v7.13 고배 성적 미달 정리 — 기본 드라이런, {apply:true} 로 실제 삭제 */
    const now = Date.now();
    const r = await leaguePruneHl(idx, now, server, { apply: body.apply === true || body.apply === "true" });
    if (r.ok && r.apply) { server.mig = { ...(server.mig || {}), prune1: true, prune1At: now, prune1Removed: r.removed.length }; await saveServer(server); }
    return json(r, r.ok ? 200 : 400);
  }

  if (path === "/league/sync-counts") {
    /* 🔢 /server 최상위 가동·포지션 수 재집계 — 인덱스 기준으로 다시 써 넣는다(0 표시 복구용, 멱등) */
    const on = idx.order.filter((id) => idx.sum[id] && idx.sum[id].e).length;
    const posN = idx.order.filter((id) => idx.sum[id] && idx.sum[id].ps).length;
    server.botsOn = on; server.botsTotal = idx.order.length; server.posCount = posN;
    await saveServer(server);
    return json({ ok: true, botsOn: on, botsTotal: idx.order.length, posCount: posN });
  }

  if (path === "/league/repair-accounts") {
    /* 🛠 v7.7.1 — 차분 버그로 현금이 불어난 봇 계좌 복구(기본 드라이런, {apply:true}로 적용) */
    const now = Date.now();
    const r = await leagueRepairAccounts(idx, now, server, { apply: !!(body.apply === true || body.apply === "true"), ids: Array.isArray(body.ids) ? body.ids : null });
    await saveServer(server);
    return json({ ok: true, ...r });
  }

  if (path === "/league/beast-ab") {
    /* 🧪 v8.5 — 야수 A/B 대조군(3·4·14·19) 표시 재적용(멱등) */
    const now = Date.now();
    const r = await leagueBeastAB(idx, now);
    if (r.ok) server.mig = { ...(server.mig || {}), beastAB: true, beastABAt: now, beastABIds: r.ids, beastABNames: r.names };
    await saveServer(server);
    return json(r, r.ok ? 200 : 400);
  }

  if (path === "/league/beast-ab-join") {
    /* 🧪 v8.5.1 — A/B 대조군 4봇(야수3·4·14·19) v8.5 합류: cfg.beastNoR1 해제(멱등) */
    const now = Date.now();
    const r = await leagueBeastABJoin(idx, now);
    if (r.ok) server.mig = { ...(server.mig || {}), beastABJoin: true, beastABJoinAt: now, beastABJoinIds: r.ids, beastABJoinNames: r.names, beastABJoinChanged: r.changed };
    await saveServer(server);
    return json(r, r.ok ? 200 : 400);
  }

  if (path === "/league/restore-default") {
    /* 🛠 v8.5 — 사용자 봇 `default`(타일러 기본 5분봉) 설정 복구(멱등) */
    const now = Date.now();
    const r = await restoreDefaultBot(idx, now);
    if (r.ok) server.mig = { ...(server.mig || {}), defaultRestore: true, defaultRestoreAt: now, defaultRestoreChanged: r.changed, defaultRestoreAfter: r.after || null };
    await saveServer(server);
    return json(r, r.ok ? 200 : 400);
  }

  if (path === "/league/cooldown-zero") {
    const now = Date.now();
    let changed = 0;
    for (let i = 0; i < SHARDS; i++) {
      const data = await readShard(i);
      let ch = false;
      for (const id of Object.keys(data.bots || {})) {
        const bot = data.bots[id];
        if (bot && bot.cfg && Number(bot.cfg.cooldownMin) !== 0) { bot.cfg.cooldownMin = 0; ch = true; changed += 1; idxSync(idx, bot, i); }
      }
      if (ch) await saveShard(i, data);
    }
    await writeIndex(idx);
    server.mig = { ...(server.mig || {}), cooldown0: true, cooldown0At: now };
    await saveServer(server);
    return json({ ok: true, changed, cooldownMin: 0, total: idx.order.length });
  }

  if (path === "/league/relax-g1" || path === "/league/relax-rsi") {    const now = Date.now();
    let changed = 0, noRsi = 0, scanned = 0, comparison = 0;
    for (let i = 0; i < SHARDS; i++) {
      const data = await readShard(i);
      let ch = false;
      for (const id of Object.keys(data.bots || {})) {
        const bot = data.bots[id];
        scanned += 1;
        if (bot && relaxG1For(bot)) { ch = true; changed += 1; if (bot.cfg.noRsi) noRsi += 1; idxSync(idx, bot, i); }
        else if (bot && (bot.keepBase || bot.tier === "중단기" || bot.filt === "거래량")) comparison += 1;
      }
      if (ch) await saveShard(i, data);
    }
    await writeIndex(idx);
    server.mig = { ...(server.mig || {}), g1: true, g1At: now, g1Changed: changed, g1NoRsi: noRsi };
    await saveServer(server);
    return json({ ok: true, changed, noRsi, scanned, comparison, wide: WIDE_RSI, volMin: 0.3, range: { rsiLo: 38, rsiHi: 62, bbTolPct: 0.5 }, total: idx.order.length });
  }

  /* 🔓 v6.2 — 일일 -4% 당일 정지 일괄 해제 (dayStopPct 100 · dayStop:false), 멱등 */
  if (path === "/league/relax-daystop") {
    const now = Date.now();
    let changed = 0, scanned = 0;
    for (let i = 0; i < SHARDS; i++) {
      const data = await readShard(i);
      let ch = false;
      for (const id of Object.keys(data.bots || {})) {
        const bot = data.bots[id];
        scanned += 1;
        if (bot && relaxDayStopFor(bot)) { ch = true; changed += 1; idxSync(idx, bot, i); }
      }
      if (ch) await saveShard(i, data);
    }
    await writeIndex(idx);
    server.mig = { ...(server.mig || {}), limits: true, limitsAt: now, dayStopChanged: changed };
    await saveServer(server);
    return json({ ok: true, changed, scanned, dayStopPct: 100, total: idx.order.length });
  }

  /* ♻️ v6.2 — 예전 -10% 기준 파산 봇 복구 (총 자산 > 10만 원이면 bankrupt:false·가동 재개), 멱등 */  if (path === "/league/restore-wiped") {
    const now = Date.now();
    const price = server && server.ind && server.ind.price ? Number(server.ind.price) : 0;
    let restored = 0, scanned = 0;
    const restoredIds = [];
    for (let i = 0; i < SHARDS; i++) {
      const data = await readShard(i);
      let ch = false;
      for (const id of Object.keys(data.bots || {})) {
        const bot = data.bots[id];
        scanned += 1;
        if (bot && restoreWipedBot(bot, price)) { ch = true; restored += 1; restoredIds.push(id); idxSync(idx, bot, i); }
      }
      if (ch) await saveShard(i, data);
    }
    await writeIndex(idx);
    await saveServer(server);
    return json({ ok: true, restored, scanned, restoredIds, bankruptEq: BANKRUPT_EQ, price, total: idx.order.length });
  }

  /* 🪶 v6.4 — 1회 라이브 샤드 다이어트: 밀려나는 옛 거래 → 누적 카운터(bot.acc), 로그 5건·짧은 캔들 문구,
   *   cfg는 기본값 제거·필터는 비트마스크로 압축 저장. 기존 110봇의 포지션·수익률·거래·통계는 그대로 승계. */
  if (path === "/league/compact") {
    const before = { shards: [], index: 0, total: 0 };
    const after = { shards: [], index: 0, total: 0 };
    let folded = 0, trimmedTrades = 0, trimmedLogs = 0, scanned = 0, shortened = 0;
    const rawIdx = await readJSONSized(URL_INDEX);
    before.index = rawIdx.bytes;
    for (let i = 0; i < SHARDS; i++) {
      const raw = await readJSONSized(urlShard(i));
      before.shards.push(raw.bytes);
      const src = raw.obj && raw.obj.bots && typeof raw.obj.bots === "object" ? raw.obj.bots : {};
      const bots = {};
      for (const k of Object.keys(src)) {
        if (!src[k] || typeof src[k] !== "object") continue;
        const bot = normalizeBot(src[k]);
        if (!bot.id) bot.id = k;
        scanned += 1;
        const t0 = (bot.trades || []).length, l0 = (bot.logs || []).length;
        while (bot.trades.length > MAX_TRADES) { accFold(bot, bot.trades.shift()); folded += 1; }
        if (t0 > MAX_TRADES) trimmedTrades += 1;
        for (const l of bot.logs || []) {
          if (l && l.type === "candle") { const m2 = shortCandleMsg(l.msg); if (m2 !== l.msg) { l.msg = m2; shortened += 1; } }
        }
        trimLogs(bot);
        if (l0 > (bot.logs || []).length) trimmedLogs += 1;
        bots[k] = bot;
        idxSync(idx, bot, i);
      }
      const payload = { v: VERSION, bots: (() => { const m = {}; for (const k of Object.keys(bots)) m[k] = storeBot(bots[k]); return m; })() };
      await writeJSON(urlShard(i), payload);
      after.shards.push(jsonBytes(payload));
    }
    await writeIndex(idx);
    const rawIdx2 = await readJSONSized(URL_INDEX);
    after.index = rawIdx2.bytes;
    before.total = before.shards.reduce((a, b) => a + b, 0) + before.index;
    after.total = after.shards.reduce((a, b) => a + b, 0) + after.index;
    return json({
      ok: true, scanned, foldedTrades: folded, botsTrimmedTrades: trimmedTrades, botsTrimmedLogs: trimmedLogs, shortenedCandleLogs: shortened,
      maxTrades: MAX_TRADES, maxLogs: MAX_LOGS,
      before, after, savedPct: before.total ? Math.round((1 - after.total / before.total) * 1000) / 10 : 0,
      ratio: before.total ? Math.round((after.total / before.total) * 1000) / 1000 : 0,
    });
  }

  /* ↩️ v6.4 비상용 — 압축 저장본을 옛 워커(v6.3 이하)가 읽는 전체 필드 형식으로 되돌린다(롤백 직전 1회).
   *   cfg 기본값 복원 · filters {hours,rsi,side} · 인덱스 전체 필드. 누적 카운터(acc)는 그대로 둔다(옛 워커는 무시). */
  if (path === "/league/expand") {
    let bots = 0;
    for (let i = 0; i < SHARDS; i++) { const d = await readShard(i); bots += Object.keys(d.bots || {}).length; await saveShardFull(i, d); }
    idx.updatedAt = Date.now();
    await writeJSON(URL_INDEX, idx);
    return json({ ok: true, bots, note: "옛 워커(v6.3 이하)가 읽는 전체 필드 형식으로 되돌렸습니다 — 곧 롤백한다면 그대로 업로드하세요" });
  }

  /* 🔥 v6.3 — 배팅 비중·레버 상향 일괄 적용(일반 20~35%·5~10x, 고배 10~20%), 멱등 */
  if (path === "/league/boost-sizing") {
    const now = Date.now();
    let changed = 0, scanned = 0, highlev = 0;
    const changedIds = [];
    for (let i = 0; i < SHARDS; i++) {
      const data = await readShard(i);
      let ch = false;
      for (const id of Object.keys(data.bots || {})) {
        const bot = data.bots[id];
        scanned += 1;
        if (bot && boostSizingFor(bot)) {
          ch = true; changed += 1; changedIds.push(id);
          if (bot.tag === "highlev") highlev += 1;
          log(bot, "config", `🔥 배팅 비중 상향 · 비중 ${bot.cfg.marginPct}% · ${bot.cfg.lev}x`);
          idxSync(idx, bot, i);
        }
      }
      if (ch) await saveShard(i, data);
    }
    await writeIndex(idx);
    server.mig = { ...(server.mig || {}), sizing: true, sizingAt: now, sizingChanged: changed };
    await saveServer(server);
    return json({ ok: true, changed, scanned, highlev, changedIds: changedIds.slice(0, 20), band: { marginPct: [SZ_MARGIN_MIN, SZ_MARGIN_MAX], lev: [SZ_LEV_MIN, SZ_LEV_MAX] }, total: idx.order.length });
  }

  /* 💰 v7.3 — 시드 100% 풀 활용(분할·원샷)·비중 98% 일괄 배정 + 1,500만 원 미만 퇴출·신인 즉시 충원 (멱등) */
  if (path === "/league/fullseed") {
    const now = Date.now();
    const price = server.ind && server.ind.price ? Number(server.ind.price) : 0;
    let fs;
    try {
      fs = await fullSeedAll(idx, now, server);
    } catch (e) {
      return json({ ok: false, error: String((e && e.message) || e) }, 500);
    }
    server.mig = { ...(server.mig || {}), fullseed: true, fullseedAt: now, fullseedChanged: fs.changed, fullseedCulled: fs.culled, fullseedByMode: fs.byMode };
    await saveServer(server);
    return json({
      ok: true, ...fs, price, total: idx.order.length, bankruptEq: BANKRUPT_EQ,
      modes: Object.keys(ALLOC).map((k) => ({ key: k, label: ALLOC[k].label, legs: ALLOC[k].legs })),
    });
  }

  /* 🎯 v7.5 — 110명 → 정예 25 + 고배 승률 특화 75 = 100명 체제로 1회 재편(멱등) */
  if (path === "/league/patch") {
    const off = body.off === true || body.off === "true" || body.off === 1 || body.off === "1";
    server.patchOff = off;
    await saveServer(server);
    return json({ ok: true, patchOff: off, patchOn: PATCH_WRITES && !off });
  }

  if (path === "/league/repair76") {
    const now = Date.now();
    const idx2 = await ensureIndex();
    let scanned = 0, fixed = 0, shards = 0;
    for (let i = 0; i < SHARDS; i++) {
      const data = await readShard(i);
      let ch = false;
      for (const id of Object.keys(data.bots || {})) {
        const bot = data.bots[id];
        const e = idx2.sum[id];
        scanned += 1;
        if (!e) continue;
        const broken = !bot.name || !(Number(bot.cash) > 0) || (!!bot.highlev !== !!e.hl);
        if (!broken && body.force !== true) continue;
        data.bots[id] = botFromIdxEntry(e, bot, now);
        idxSync(idx2, data.bots[id], i);
        ch = true; fixed += 1;
      }
      if (ch) { await saveShard(i, data); shards += 1; }
    }
    await writeIndex(idx2);
    return json({ ok: true, scanned, fixed, shards, total: idx2.order.length });
  }

  if (path === "/league/reorg75") {
    const now = Date.now();
    let rr;
    try {
      rr = await leagueReorg75(idx, now, server);
    } catch (e) {
      return json({ ok: false, error: String((e && e.message) || e) }, 500);
    }
    if (!rr.ok) return json(rr, 400);
    let mix = null;
    if (body.force === true || body.force === "true" || body.force === 1 || body.mix === true || body.mix === "true") {
      try { mix = await leagueMix75(idx, now, server); } catch (e) { mix = { ok: false, error: String((e && e.message) || e) }; }
    }
    server.mig = { ...(server.mig || {}), reorg75: true, reorg75At: now, reorg75Created: rr.created, reorg75Removed: rr.removed, ...(mix && mix.ok ? { mix75: true, mix75At: now, mix75Groups: mix.groups } : {}) };
    await saveServer(server);
    if (mix) rr.mix = mix;
    return json({
      ok: true, ...rr, cap: BOT_CAP, eliteN: ELITE_N, highlevN: HIGHLY_N,
      levs: HL_LEVS, setups: HL_SETUPS.map((k) => ({ key: k, label: HL_SETUP_TAG[k] })),
    });
  }

  /* 🎲 v7.5b — 고배 75명을 A/B/C 3개 조 25명씩으로 섞어 대결(멱등) */
  if (path === "/league/mix75") {
    const now = Date.now();
    let mx;
    try {
      mx = await leagueMix75(idx, now, server);
    } catch (e) {
      return json({ ok: false, error: String((e && e.message) || e) }, 500);
    }
    if (!mx.ok) return json(mx, 400);
    server.mig = { ...(server.mig || {}), mix75: true, mix75At: now, mix75Groups: mx.groups };
    await saveServer(server);
    return json({
      ...mx, ok: true, cap: BOT_CAP, highlevN: HIGHLY_N,
      rules: {
        A: { marginPct: "98 (고정)", sl: "타이트 0.2~0.45%", tp1: "0.3~0.6% · 100% 전량 익절" },
        B: { marginPct: "clamp(round(1400/lev), 20, 98)", sl: "타이트 0.2~0.45%", tp1: "0.3~0.6% · 100% 전량 익절" },
        C: { marginPct: "clamp(round(1100/lev), 15, 70)", sl: "1.2×ATR (0.5~1.0% 클램프 · guardSL 청산 보호)", tp1: "0.3~0.6% · 100% 전량 익절" },
      },
    });
  }

  if (path === "/league/toggle-all") {
    const want = body.enabled === undefined ? true : !(body.enabled === false || body.enabled === "false" || body.enabled === 0);
    const scopeLeague = body.onlyLeague === true || body.onlyLeague === "true";
    const ids = idx.order.filter((id) => idx.sum[id] && (!scopeLeague || idx.sum[id].t === "league"));
    const byShard = {};
    for (const id of ids) { const sh = shardOfId(idx, id); if (sh != null) (byShard[sh] || (byShard[sh] = [])).push(id); }
    let n = 0;
    await Promise.all(Object.keys(byShard).map(async (k) => {
      const i = Number(k);
      const data = await readShard(i);
      for (const id of byShard[k]) {
        const bot = data.bots[id];
        if (!bot) continue;
        bot.enabled = want;
        log(bot, "config", want ? "리그 일괄 ON · 서버 가동 재개" : "리그 일괄 OFF · 신규 진입 정지(보유 포지션은 계속 점검)");
        idxSync(idx, bot, i);
        n += 1;
      }
      await saveShard(i, data);
    }));
    await writeIndex(idx);
    return json({ ok: true, enabled: want, changed: n, league: { total: idx.order.length } });
  }

  if (path === "/league/clear-league") {
    const ids = idx.order.filter((id) => idx.sum[id] && idx.sum[id].t === "league");
    const byShard = {};
    for (const id of ids) { const sh = shardOfId(idx, id); if (sh != null) (byShard[sh] || (byShard[sh] = [])).push(id); }
    await Promise.all(Object.keys(byShard).map(async (k) => {
      const i = Number(k);
      const data = await readShard(i);
      for (const id of byShard[k]) { delete data.bots[id]; idxRemove(idx, id); }
      await saveShard(i, data);
    }));
    await writeIndex(idx);
    return json({ ok: true, deleted: ids.length, remain: idx.order.length });
  }

  if (path === "/bot/create") {
    if (idx.order.length >= LEAGUE_TARGET) return json({ ok: false, error: `리그는 ${LEAGUE_TARGET}명 체제입니다(Firebase 무료 한도 보호) — 봇을 빼고 만드세요` }, 429);
    const now = Date.now();
    // 빈 자리가 가장 많은 샤드에 배치
    let shard = 0;
    for (let i = 1; i < SHARDS; i++) if (idx.shards[i].length < idx.shards[shard].length) shard = i;
    const data = await readShard(shard);
    const id = "b" + now.toString(36) + Math.random().toString(36).slice(2, 6);
    const over = {
      seed: num(body.seed, DEF_SEED, 100000, 1e12),
      cfg: {
        lev: num(body.lev, 7, 1, LEV_MAX), marginPct: num(body.marginPct, 25, 1, 100),
        tp1: num(body.tp1, 1.2, 0.1, 20), tp2: num(body.tp2, 2.5, 0.1, 40),
        sl: num(body.sl, 0.8, 0.1, 20), tp1Frac: num(body.tp1Frac, 0.5, 0.1, 1),
        dayStopPct: num(body.dayStopPct, 100, 0.5, 100), cooldownMin: num(body.cooldownMin, 0, 0, 240),
        emaFast: num(body.emaFast, 20, 3, 120), emaSlow: num(body.emaSlow, 60, 10, 200),
        volMin: num(body.volMin, 1.2, 0, 10),
        rsiLongMin: num(body.rsiLongMin, 35, 0, 100), rsiLongMax: num(body.rsiLongMax, 48, 0, 100),
        rsiShortMin: num(body.rsiShortMin, 52, 0, 100), rsiShortMax: num(body.rsiShortMax, 65, 0, 100),
        strategyMode: ["auto", "trend", "range"].includes(body.strategyMode) ? body.strategyMode : "auto",
        autoEvolve: body.autoEvolve === undefined ? true : !(body.autoEvolve === false || body.autoEvolve === "false" || body.autoEvolve === 0),
        htfFilter: body.htfFilter === true || body.htfFilter === "true",
        atrMode: body.atrMode === true || body.atrMode === "true",
        spikeGuard: body.spikeGuard === true || body.spikeGuard === "true",
        atrSlMult: num(body.atrSlMult, 1.2, 0.2, 5),
        adxMin: num(body.adxMin, 0, 0, 60),
        sweepMode: body.sweepMode === true || body.sweepMode === "true",
        trailPct: num(body.trailPct, 0, 0, 10),
        fundingFilter: body.fundingFilter === true || body.fundingFilter === "true",
        noRsi: body.noRsi === true || body.noRsi === "true",
      },
    };
    const bot = newBot(id, safeName(body.name, "무제 전략 " + id.slice(-3), 24), safeName(body.author, "익명", 16), now, over);
    bot.enabled = body.enabled === undefined ? true : !!body.enabled;
    if (body.filters && typeof body.filters === "object") {
      const f = body.filters;
      if (Array.isArray(f.hours)) bot.filters.hours = [0, 1, 2, 3].map((i) => !!f.hours[i]);
      if (Array.isArray(f.rsi)) bot.filters.rsi = [0, 1, 2, 3, 4, 5, 6].map((i) => !!f.rsi[i]);
      if (f.side && typeof f.side === "object") bot.filters.side = { long: !!f.side.long, short: !!f.side.short };
    }
    const pin = String(body.pin || "").trim();
    if (/^\d{4}$/.test(pin)) bot.pin = await pinHash(id, pin);
    log(bot, "info", `전략 슬롯 생성 · ${bot.name} (${bot.cfg.lev}x · TP ${bot.cfg.tp1}/${bot.cfg.tp2}% · SL ${bot.cfg.sl}%)`);
    data.bots[id] = bot;
    await saveShard(shard, data);
    idxSync(idx, bot, shard);
    await writeIndex(idx);
    const srv = await readServer();
    return json({ ok: true, botId: id, shard, bot: detailOf(bot, srv) });
  }

  const botId = body.botId || url.searchParams.get("botId") || "default";

  if (path === "/run-once" && !body.botId) {
    const r = await runAll("manual-all");
    if (!r.ok) return json({ ok: false, error: r.error }, 502);
    return json({ ok: true, ranAll: true, shard: r.evalShard, results: r.results });
  }

  const shardIdx = shardOfId(idx, botId);
  if (shardIdx == null) return json({ ok: false, error: "bot not found: " + botId }, 404);
  const data = await readShard(shardIdx);
  const bot = data.bots[botId];
  if (!bot) return json({ ok: false, error: "bot not found: " + botId }, 404);
  const persist = async () => { idxSync(idx, bot, shardIdx); await Promise.all([saveShard(shardIdx, data), writeIndex(idx)]); };

  if (path === "/config") {
    if (body.name !== undefined) bot.name = safeName(body.name, bot.name, 24);
    if (body.author !== undefined) bot.author = safeName(body.author, bot.author, 16);
    if (body.enabled !== undefined) bot.enabled = !(body.enabled === false || body.enabled === "false" || body.enabled === 0);
    const c = bot.cfg;
    const touchCfg = ["lev", "marginPct", "tp1", "tp2", "sl", "tp1Frac", "dayStopPct", "cooldownMin",
      "emaFast", "emaSlow", "volMin", "rsiLongMin", "rsiLongMax", "rsiShortMin", "rsiShortMax", "strategyMode",
      "htfFilter", "atrMode", "spikeGuard", "atrSlMult",
      "adxMin", "sweepMode", "trailPct", "fundingFilter", "noRsi"].some((k) => body[k] !== undefined);
    if ((touchCfg || body.enabled !== undefined) && !(await checkPin(bot, req, body))) return json({ ok: false, error: "PIN이 필요합니다", needPin: true }, 403);
    if (body.strategyMode !== undefined) {
      const m = String(body.strategyMode);
      if (["auto", "trend", "range"].includes(m)) c.strategyMode = m;
    }
    if (body.autoEvolve !== undefined) c.autoEvolve = !(body.autoEvolve === false || body.autoEvolve === "false" || body.autoEvolve === 0);
    if (body.lev !== undefined) c.lev = num(body.lev, c.lev, 1, LEV_MAX);
    /* 20배 이상으로 올리면 강제청산(liq) 감시가 자동으로 켜집니다. */
    if (body.marginPct !== undefined) c.marginPct = num(body.marginPct, c.marginPct, 1, 100);
    if (body.tp1 !== undefined) c.tp1 = num(body.tp1, c.tp1, 0.1, 20);
    if (body.tp2 !== undefined) c.tp2 = num(body.tp2, c.tp2, 0.1, 40);
    if (body.sl !== undefined) c.sl = num(body.sl, c.sl, 0.1, 20);
    if (body.tp1Frac !== undefined) c.tp1Frac = num(body.tp1Frac, c.tp1Frac == null ? 0.5 : c.tp1Frac, 0.1, 1);
    if (body.dayStopPct !== undefined) c.dayStopPct = num(body.dayStopPct, c.dayStopPct, 0.5, 100);
    if (body.cooldownMin !== undefined) c.cooldownMin = num(body.cooldownMin, c.cooldownMin, 0, 240);
    if (body.emaFast !== undefined) c.emaFast = num(body.emaFast, c.emaFast, 3, 120);
    if (body.emaSlow !== undefined) c.emaSlow = num(body.emaSlow, c.emaSlow, 10, 200);
    if (body.volMin !== undefined) c.volMin = num(body.volMin, c.volMin, 0, 10);
    if (body.rsiLongMin !== undefined) c.rsiLongMin = num(body.rsiLongMin, c.rsiLongMin, 0, 100);
    if (body.rsiLongMax !== undefined) c.rsiLongMax = num(body.rsiLongMax, c.rsiLongMax, 0, 100);
    if (body.rsiShortMin !== undefined) c.rsiShortMin = num(body.rsiShortMin, c.rsiShortMin, 0, 100);
    if (body.rsiShortMax !== undefined) c.rsiShortMax = num(body.rsiShortMax, c.rsiShortMax, 0, 100);
    if (body.htfFilter !== undefined) c.htfFilter = !(body.htfFilter === false || body.htfFilter === "false" || body.htfFilter === 0);
    if (body.atrMode !== undefined) c.atrMode = !(body.atrMode === false || body.atrMode === "false" || body.atrMode === 0);
    if (body.spikeGuard !== undefined) c.spikeGuard = !(body.spikeGuard === false || body.spikeGuard === "false" || body.spikeGuard === 0);
    if (body.atrSlMult !== undefined) c.atrSlMult = num(body.atrSlMult, c.atrSlMult, 0.2, 5);
    if (body.adxMin !== undefined) c.adxMin = num(body.adxMin, c.adxMin, 0, 60);
    if (body.sweepMode !== undefined) c.sweepMode = !(body.sweepMode === false || body.sweepMode === "false" || body.sweepMode === 0);
    if (body.trailPct !== undefined) c.trailPct = num(body.trailPct, c.trailPct || 0, 0, 10);
    if (body.fundingFilter !== undefined) c.fundingFilter = !(body.fundingFilter === false || body.fundingFilter === "false" || body.fundingFilter === 0);
    if (body.noRsi !== undefined) c.noRsi = !(body.noRsi === false || body.noRsi === "false" || body.noRsi === 0);
    if (body.filters && typeof body.filters === "object") {
      const f = body.filters;
      if (Array.isArray(f.hours)) bot.filters.hours = [0, 1, 2, 3].map((i) => !!f.hours[i]);
      if (Array.isArray(f.rsi)) bot.filters.rsi = [0, 1, 2, 3, 4, 5, 6].map((i) => !!f.rsi[i]);
      if (f.side && typeof f.side === "object") bot.filters.side = { long: !!f.side.long, short: !!f.side.short };
    }
    if (body.pin !== undefined) {
      const np = String(body.pin || "").trim();
      bot.pin = /^\d{4}$/.test(np) ? await pinHash(bot.id, np) : "";
    }
    log(bot, "config", `설정 변경 · ${bot.enabled ? "봇 ON" : "봇 OFF"} · ${c.lev}x · 비중 ${c.marginPct}% · TP1 ${c.tp1}% / TP2 ${c.tp2}% / SL ${c.sl}% · ${MODE_LABEL[c.strategyMode] || "자동 전환"}${c.htfFilter ? " · 1h필터" : ""}${c.atrMode ? " · ATR" : ""}${c.spikeGuard ? " · 급변컷" : ""}${c.adxMin ? " · ADX≥" + c.adxMin : ""}${c.sweepMode ? " · 꼬리스윕" : ""}${c.trailPct ? " · 트레일 " + c.trailPct + "%" : ""}${c.fundingFilter ? " · 펀딩필터" : ""}${c.noRsi ? " · 🔓순수돌파" : ""}`);
    await persist();
    return json({ ok: true, bot: detailOf(bot, server) });
  }

  if (path === "/config/apply") {
    // 다른 전략 설정을 내 봇으로 복사
    const srcId = body.fromBotId;
    const srcSh = shardOfId(idx, srcId);
    if (srcSh == null) return json({ ok: false, error: "source bot not found" }, 404);
    let src = srcId === botId ? bot : null;
    if (!src) { const sd = await readShard(srcSh); src = sd.bots[srcId] || null; }
    if (!src) return json({ ok: false, error: "source bot not found" }, 404);
    if (!(await checkPin(bot, req, body))) return json({ ok: false, error: "PIN이 필요합니다", needPin: true }, 403);
    bot.cfg = { ...src.cfg };
    bot.filters = JSON.parse(JSON.stringify(src.filters || DEF_FILTERS()));
    if (body.withSeed) { bot.seed = src.seed; }
    log(bot, "config", `전략 설정 복사 ← ${src.name} (${src.author}) · ${bot.cfg.lev}x · TP ${bot.cfg.tp1}/${bot.cfg.tp2}% · SL ${bot.cfg.sl}%`);
    await persist();
    return json({ ok: true, bot: detailOf(bot, server) });
  }

  if (path === "/run-once") {
    /* 💤 v7.9 — 수동 점검도 크론과 같은 무거래 유예 기준을 쓴다(isolate 전역이 비었을 때 대비) */
    setIdleBase(Number(server.idleBaseAt) || 0);
    const k = await fetchKlines();
    const ind = computeInd(k.rows, Date.now());
    ind.source = k.source; ind.symbol = k.symbol;
    const spot = await fetchSpot();
    if (spot) { ind.price = spot; ind.spot = true; }
    ind.htfTrend = (server.ind && server.ind.htfTrend) || null;
    ind.funding = (server.ind && server.ind.funding) || { rate: 0, pct: 0, at: 0, stale: true };
    ind.fundingRate = Number(ind.funding.pct) || 0;
    ind.spikeActive = !!(server.ind && server.ind.spikeUntil && server.ind.spikeUntil > Date.now());
    ind.spikeUntil = (server.ind && server.ind.spikeUntil) || 0;
    const evs = [];
    const r = runBot(bot, Date.now(), ind, {}, evs);
    await persist();
    if (evs.length) {
      server.events = [...evs, ...(Array.isArray(server.events) ? server.events : [])].slice(0, MAX_EVENTS);
      server.lastCronTs = Date.now();
      server.lastTrigger = "manual:" + botId;
      await saveServer(server);
    }
    const d = detailOf(bot, server);
    d.decision = r.decision;
    return json({ ok: true, bot: d });
  }

  if (path === "/close-all") {
    if (!(await checkPin(bot, req, body))) return json({ ok: false, error: "PIN이 필요합니다", needPin: true }, 403);
    const k = await fetchKlines();
    const ind = computeInd(k.rows, Date.now());
    if (bot.pos) finishTrade(bot, Date.now(), ind.price, "MANUAL");
    else log(bot, "info", "수동 청산 요청 · 보유 포지션 없음");
    await persist();
    return json({ ok: true, bot: detailOf(bot, server) });
  }

  if (path === "/reset-seed") {
    if (!(await checkPin(bot, req, body))) return json({ ok: false, error: "PIN이 필요합니다", needPin: true }, 403);
    const amount = num(body.amount || body.seed, DEF_SEED, 100000, 1e12);
    bot.seed = amount; bot.cash = amount; bot.pos = null;
    bot.trades = []; delete bot.acc; cxReset(bot); bot.dayPnl = 0; bot.dayStop = false;
    bot.dayKey = kstDayKey(Date.now()); bot.dayStartEquity = amount;
    bot.lastExit = { long: 0, short: 0 };
    bot.weeks = [{ i: bot.weekIndex, startTs: Date.now(), endTs: null, closed: false }];
    bot.weekStartTs = Date.now();
    log(bot, "config", `시드 리셋 → ${fmt(amount)}원 · 거래 기록 초기화 · W${bot.weekIndex} 재시작`);
    await persist();
    return json({ ok: true, bot: detailOf(bot, server) });
  }

  if (path === "/new-week") {
    if (!(await checkPin(bot, req, body))) return json({ ok: false, error: "PIN이 필요합니다", needPin: true }, 403);
    const now = Date.now();
    const r = closeWeek(bot, now);
    log(bot, "week", `수동 주차 마감 → W${bot.weekIndex} 시작 (${kstDayKey(now)})`);
    await persist();
    const d = detailOf(bot, server);
    d.evolved = r.applied;
    d.reviewed = r.reviewed;
    return json({ ok: true, bot: d });
  }

  if (path === "/bot/delete") {
    if (!(await checkPin(bot, req, body))) return json({ ok: false, error: "PIN이 필요합니다", needPin: true }, 403);
    if (botId === "default") return json({ ok: false, error: "기본 슬롯은 삭제할 수 없습니다" }, 400);
    delete data.bots[botId];
    await saveShard(shardIdx, data);
    idxRemove(idx, botId);
    await writeIndex(idx);
    return json({ ok: true, deleted: botId });
  }

  return json({ ok: false, error: "unknown endpoint " + path }, 404);
}

// Arena BTC league. Isolated from the bot book. Only the server handles prices and balances.
const League=(()=>{
const seed=10000000, minute=60000, rate=.0004, origin='https://quant-lounge-kr.github.io';
const encode=s=>new TextEncoder().encode(s),decode=b=>new TextDecoder().decode(b);
function b64(arr){let str='',a=new Uint8Array(arr);for(let i=0;i<a.length;i+=8192)str+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(str).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')}
function bytes(s){return Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))}
function join(...arr){let b=new Uint8Array(arr.reduce((n,a)=>n+a.length,0)),i=0;for(let a of arr){b.set(a,i);i+=a.length}return b}
const hash=s=>crypto.subtle.digest('SHA-256',encode(s));
const month=t=>new Date(t+32400000).toISOString().slice(0,7);
const day=t=>new Date(t+32400000).toISOString().slice(0,10);
const check=(ok,msg)=>{if(!ok)throw new Error('L:'+msg)};
function equity(u,px){return u.cash+(u.pos?u.pos.margin+u.pos.side*(px-u.pos.entry)*u.pos.qty:0)}
function standings(db){
 return Object.values(db.players).map(u=>{
  const value=Math.round(equity(u,db.px)),ret=+(100*(value/seed-1)).toFixed(3);
  const tier=ret>=50?'챌린저':ret>=25?'다이아':ret>=10?'골드':ret>=3?'실버':'브론즈';
  return {id:u.id,nick:u.nick,value,ret,tier,count:u.count,live:u.live?u.pos||null:null,visible:!!u.live};
 }).sort((a,b)=>b.value-a.value||a.id.localeCompare(b.id))
}
function log(db,u,ts,kind,amount,price){
 let e={ts,kind,amount:Math.round(amount),price,nick:u.nick};u.last=e;
 if(kind==='진입'||kind==='목표가'||kind==='청산 임박')return;
 u.count++;if(!db.best||e.amount>db.best.amount)db.best=e;if(!db.worst||e.amount<db.worst.amount)db.worst=e;
 if(kind==='강제청산')db.liquidated+=Math.abs(e.amount);
}
function close(db,u,t,px,why){
 const p=u.pos;
 let cashBack=Math.max(0,p.margin+(px-p.entry)*p.side*p.qty-p.qty*px*rate);
 if(why==='강제청산')cashBack=0;
 u.cash+=cashBack;u.pos=null;
 log(db,u,t,why,cashBack-p.margin-p.fee,px);
}
function open(db,u,t,o,px){
 const margin=Math.floor(u.cash*o.pct/100),qty=margin*o.lev/px,fee=qty*px*rate;
 if(margin<1000||margin+fee>u.cash)return;
 u.cash-=margin+fee;
 u.pos={entry:px,qty,margin,fee,side:o.side,lev:o.lev,ts:t,
  liq:px*(1-o.side*(1/o.lev-.002)),tp:o.tp||0,sl:o.sl||0};
 log(db,u,t,'진입',0,px);
}
function risk(db,u,t,b,fresh){
 let p=u.pos;if(!p)return;
 let [_,o,h,l,c]=b,s=p.side;
 let adv=x=>x>0&&(s===1?l<=x:h>=x),fav=x=>x>0&&(s===1?h>=x:l<=x);
 if(adv(p.liq)&&(!p.sl||s*(p.sl-p.liq)<=0||s*(o-p.liq)<=0))return close(db,u,t,p.liq,'강제청산');
 if(adv(p.sl))return close(db,u,t,s===1?Math.min(o,p.sl):Math.max(o,p.sl),'손절');
 if(fav(p.tp)&&(!fresh||s*(c-p.tp)>=0))return close(db,u,t,p.tp,'익절');
 if(!p.warn&&Math.abs(c-p.liq)/c<.03){p.warn=true;log(db,u,t,'청산 임박',0,c)}
}
function settle(db,b){
 let [t,o,h,l,c]=b;if(t<=db.cursor||![t,o,h,l,c].every(v=>Number.isFinite(v)&&v>0)||h<Math.max(o,c)||l>Math.min(o,c))return;
 if(month(t)!==db.month){
   let rows=standings(db).filter(r=>r.count||db.players[r.id].pos);
   if(rows.length)db.hall.unshift({month:db.month,top:rows.slice(0,3).map(({nick,ret})=>({nick,ret})),best:db.best||null});
   db.month=month(t);db.best=db.worst=null;
   for(let u of Object.values(db.players))Object.assign(u,{cash:seed,order:null,pos:null,copy:null,count:0,last:null});
 }
 if(day(t)!==db.day){db.day=day(t);db.liquidated=0}
 let players=Object.values(db.players);
 // Copy the prior completed minute, never a future signal.
 let signals=new Map(players.map(u=>[u.id,u.live&&!u.copy&&u.pos?{...u.pos}:null]));
 for(let u of players){
   if(u.alert&&u.alert.at<=t&&(u.alert.above?h>=u.alert.px:l<=u.alert.px)){log(db,u,t,'목표가',0,u.alert.px);u.alert=null}
   if(u.copy&&u.copy.at<=t){
     let src=signals.get(u.copy.id);
     if(u.pos&&(!src||u.copy.seen!==src.ts))close(db,u,t,o,'복사 종료');
     if(src&&u.copy.seen!==src.ts&&!u.pos){
       u.copy.seen=src.ts;open(db,u,t,{pct:u.copy.pct,lev:Math.min(src.lev,5),side:src.side},o)
     }
   }
   let a=u.order,limitFill=false;
   if(a&&a.at<=t){
     if(a.exit){if(u.pos)close(db,u,t,o,'수동 종료');u.order=null}
     else if(!u.pos&&(!a.price||(a.side===1?l<=a.price:h>=a.price))){
       let px=a.price||o;
       limitFill=!!a.price&&a.side*(o-a.price)>0;
       if(a.price&&!limitFill)px=o;
       if(a.sl&&a.side*(px-a.sl)<=0||a.tp&&a.side*(px-a.tp)>=0){u.last={ts:t,kind:'가격 갭으로 취소',price:px}}
       else open(db,u,t,a,px);
       u.order=null;
     }
   }
   risk(db,u,t,b,limitFill)
 }
 db.cursor=t;db.px=c;
}
function action(db,id,a,now){
 let u=db.players[id],at=(Math.floor(now/minute)+1)*minute;
 if(a.cmd==='join'&&!u){
   check(Object.keys(db.players).length<100,'리그 정원 100명');
   let nick=String(a.nick||'').trim().slice(0,12);check(nick&&!/[<>&]/.test(nick),'닉네임 확인');
   db.players[id]={nick,id,cash:seed,count:0};return;
 }
 check(u,'먼저 리그에 참가하세요');
 if(a.cmd==='join')return;
 if(a.cmd==='live'){u.live=a.on===true;return}
 if(a.cmd==='stop'){u.copy=null;return}
 if(a.cmd==='cancel'){u.order=null;return}
 if(a.cmd==='push'){u.push=a.sub||null;return}
 if(a.cmd==='alert'){check(Number.isFinite(a.price)&&a.price>=0,'목표 가격 확인');u.alert=a.price?{px:a.price,above:a.price>db.px,at}:null;return}
 check(!u.order,'대기 주문부터 취소하세요');
 if(a.cmd==='exit'){check(u.pos,'보유 포지션 없음');u.copy=null;u.order={exit:true,at};return}
 check(!u.pos&&!u.copy,'기존 포지션이나 복사 설정을 확인하세요');
 check([5,10,25,50].includes(a.pct)&&u.cash*a.pct/100>=1000,'주문 비중 또는 잔액 확인');
 if(a.cmd==='copy'){
   check(a.id!==id&&db.players[a.id]?.live&&!db.players[a.id].copy,'공개 중인 직접 매매 참가자만 선택하세요');
   u.copy={id:a.id,pct:Math.min(a.pct,25),at};return
 }
 check(a.cmd==='order'&&[1,-1].includes(a.side)&&[1,3,5,10,20].includes(a.lev),'주문 확인');
 let {side,lev,pct,price,sl,tp}=a,ref=price||db.px;
 check([price,sl,tp].every(n=>Number.isFinite(n)&&n>=0&&n<=1e9),'가격 확인');
 check(!price||side*(db.px-price)>0,'현재 가격보다 유리한 지정가를 입력하세요');
 check((!sl||side*(ref-sl)>0)&&(!tp||side*(tp-ref)>0),'손절·익절 방향 확인');
 u.order={at,side,lev,pct,price,sl,tp}
}
const curve={name:'ECDH',namedCurve:'P-256'},sig={name:'ECDSA',namedCurve:'P-256'};
function pushUrl(sub){
 let url=new URL(sub.endpoint);
 check(url.protocol==='https:'&&!url.username&&!url.password&&!url.port&&
 ['web.push.apple.com','fcm.googleapis.com','updates.push.services.mozilla.com'].includes(url.hostname)&&url.pathname.length>10,'지원되지 않는 푸시 주소');
 check(bytes(sub.keys.p256dh).length===65&&bytes(sub.keys.auth).length===16,'구독 키 확인');
 return url;
}
async function derive(raw,salt,info,n){
 let key=await crypto.subtle.importKey('raw',raw,'HKDF',false,['deriveBits']);
 return new Uint8Array(await crypto.subtle.deriveBits({name:'HKDF',hash:'SHA-256',salt,info},key,n*8));
}
async function notify(sub,v,event){
 let url=pushUrl(sub),pair=await crypto.subtle.generateKey(curve,true,['deriveBits']);
 let target=bytes(sub.keys.p256dh),pub=new Uint8Array(await crypto.subtle.exportKey('raw',pair.publicKey));
 let remote=await crypto.subtle.importKey('raw',target,curve,false,[]);
 let shared=await crypto.subtle.deriveBits({name:'ECDH',public:remote},pair.privateKey,256);
 let ikm=await derive(shared,bytes(sub.keys.auth),join(encode('WebPush: info\0'),target,pub),32),salt=crypto.getRandomValues(new Uint8Array(16));
 let key=await derive(ikm,salt,encode('Content-Encoding: aes128gcm\0'),16),iv=await derive(ikm,salt,encode('Content-Encoding: nonce\0'),12);
 let aes=await crypto.subtle.importKey('raw',key,'AES-GCM',false,['encrypt']);
 let cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},aes,join(encode('BTC '+event.kind+' · $'+event.price.toFixed(2)),new Uint8Array([2])));
 let body=join(salt,new Uint8Array([0,0,16,0,65]),pub,new Uint8Array(cipher));
 let token=b64(encode('{"typ":"JWT","alg":"ES256"}'))+'.'+b64(encode(JSON.stringify({aud:url.origin,exp:Math.floor(Date.now()/1000)+3600,sub:origin+'/arena.html'})));
 let priv=await crypto.subtle.importKey('jwk',v.priv,sig,false,['sign']);
 token+='.'+b64(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},priv,encode(token)));
 return fetch(url,{method:'POST',redirect:'error',headers:{TTL:'300','Content-Encoding':'aes128gcm','Content-Type':'application/octet-stream',Authorization:'vapid t='+token+', k='+v.pub},body});
}
async function ledger(env,req){
 let keyMaterial=env.ARENA_SECRET||env.ADMIN_KEY;
 check(keyMaterial,'서버 리그 보안 키 설정 대기');
 let key=await crypto.subtle.importKey('raw',await hash('arena-v3/book:'+keyMaterial),'AES-GCM',false,['encrypt','decrypt']);
 let url=FB+'/posts/_arena_btc_v3.json';
 let a=req?await req.json():{cmd:'tick'},id='';
 if(req){
   check(req.method==='POST'&&a.cmd!=='tick','잘못된 요청');
   if(a.token||a.cmd!=='read'){
     check(typeof a.token==='string'&&a.token.length<4096,'로그인이 필요합니다');
     check(typeof a.web==='string'&&b64(await hash(a.web))==='QCISH10XGYJS6EhyK4OgErD5D70csX6ZFRK-vsrOFBU','앱 버전 확인');
     let r=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key='+encodeURIComponent(a.web),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:a.token})});
     let uid=(await r.json()).users?.[0]?.localId;check(r.ok&&uid,'다시 로그인하세요');
     id=b64(await hash('league-user:'+uid)).slice(0,24);
   }
 }
 let read=await fetch(url,{headers:{'X-Firebase-ETag':'true'}});check(read.ok,'원장 연결 대기');
 let raw=await read.json(),tag=read.headers.get('ETag'),db;
 if(raw){
   const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(raw.iv)},key,bytes(raw.data));db=JSON.parse(decode(plain))
 }else{
   if(!req)return;
   db={month:month(Date.now()),day:day(Date.now()),players:{},hall:[],liquidated:0,cursor:0,px:0}
 }
 let before=db.cursor,last=new Map(Object.values(db.players).map(u=>[u.id,u.last]));
 if(!req||!before||Date.now()-before>130000){
   let quote=await fetchM1(),now=Date.now();
   let rows=(quote.rows||[]).filter(b=>b[0]>before&&b[0]+minute<=now).sort((a,b)=>a[0]-b[0]);
   if(!before)rows=rows.slice(-1);
   for(let b of rows){
     if(db.cursor&&b[0]>db.cursor+minute)db.gap=b[0];
     settle(db,b);
   }
 }
 if(req&&a.cmd!=='read'){
   if(['copy','order','join','alert'].includes(a.cmd))check(db.px&&Date.now()-db.cursor<190000,'시세 갱신 후 다시 시도하세요');
   if(a.cmd==='push'&&a.sub){check(JSON.stringify(a.sub).length<2500,'구독 크기 초과');pushUrl(a.sub)}
   action(db,id,a,Date.now());
   if(!db.vapid){
     const pair=await crypto.subtle.generateKey(sig,true,['sign','verify']);
     db.vapid={pub:b64(await crypto.subtle.exportKey('raw',pair.publicKey)),priv:await crypto.subtle.exportKey('jwk',pair.privateKey)};
   }
 }
 if((a.cmd!=='read'&&(req||before!==db.cursor))||(before&&before!==db.cursor)){
   let iv=crypto.getRandomValues(new Uint8Array(12));
   let data=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,encode(JSON.stringify(db)));
   check(tag,'저장소 버전 확인 실패');
   let res=await fetch(url,{method:'PUT',headers:{'If-Match':tag,'Content-Type':'application/json'},body:JSON.stringify({iv:b64(iv),data:b64(data)})});
   check(res.ok,'동시 변경 감지 · 새로고침 후 재시도');await res.body?.cancel();
   let alerts=Object.values(db.players).filter(u=>u.push&&u.last&&u.last!==last.get(u.id));
   for(let i=0;i<alerts.length;i+=4)await Promise.allSettled(alerts.slice(i,i+4).map(u=>notify(u.push,db.vapid,u.last)));
 }
 if(!req)return;
 let u=db.players[id];
 return json({ok:true,version:3,px:db.px,time:db.cursor,gap:db.gap||0,month:db.month,top:standings(db),hall:db.hall,liquidated:db.liquidated,best:db.best,worst:db.worst,
   pub:db.vapid?.pub,me:u?{...u,push:!!u.push}:null});
}
return {async handle(req,env){
 if(req.method==='OPTIONS')return json({ok:true});
 if(req.method==='GET')return json({version:3,ready:!!(env.ARENA_SECRET||env.ADMIN_KEY)});
 try{check(req.headers.get('origin')===origin,'아레나에서 접속하세요');return await ledger(env,req)}
 catch(e){return json({ok:false,error:e.message?.startsWith('L:')?e.message.slice(2):'서버 리그 연결을 확인하세요'},400)}
},tick:env=>ledger(env,null)};
})();

// Isolated BTCUSDT hourly paper portfolio. No exchange order API or account keys.
const MIL_ID="btc1000", MIL_URL=FB+ROOT+"/btc1000.json", MIL_H=3600000;
const V3_ID="btc50000", VIP_ID="vipgrad";
const VIP_LIMIT=6.7607511421889459;
const VIP_WEIGHTS=[0.61259744692511842,0.57600226652057351,-2.0277452115149566,0.39837363633803685,2.7451166392931774,-1.2081978327927294,-0.77231411384594806,0.8943107495315411,0.32693804932796933,-1.1413649634084089,-0.048300824510571057,-0.32208534503128466,0.81097592938675889,0.41446516099825992,2.1068040337402629,-0.017663755321403046,1.867276691515414,-0.059493765920422596];
function vipSignal(t,rows){
  const j=t-MIL_H,[,,h,l,c]=rows.get(j);
  const v=[1,2,4,8,12,24,48,72,120,168,240,336,504,720].map(k=>
    Math.max(-3,Math.min(3,Math.log(c/rows.get(j-k*MIL_H)[4])*300/Math.sqrt(k))));
  const phase=kstHour(t)*Math.PI/12;
  v.push((2*c-h-l)/Math.max(.01,h-l),Math.sin(phase),Math.cos(phase),1);
  const score=v.reduce((s,x,i)=>s+x*VIP_WEIGHTS[i],0);
  if(!Number.isFinite(score))throw Error("invalid VIP signal");
  return score;
}
const milURL=id=>id===VIP_ID?FB+ROOT+"/vipgrad.json":id===V3_ID?FB+ROOT+"/btc50000.json":MIL_URL;
const milWindow=(id,t)=>id===VIP_ID?true:id===V3_ID?kstHour(t)<4:kstHour(t)>=16&&kstHour(t)<=19;
function milNew(t,id=MIL_ID){
  const b=newBot(id,id===VIP_ID?"vip졸업 테스트":id===V3_ID?"50000%":"1000%봇","APEX LAB",t,{strat:"BTC 1h",cfg:{
    lev:5,marginPct:100,tp1:2,tp2:2,tp1Frac:1,sl:6,feePct:.05,autoEvolve:false,
    strategyMode:"trend",noRsi:true,volMin:0,trailPct:0,atrMode:false,htfFilter:false,spikeGuard:false,
    interval:"1h",maxHours:336,entryHoursKST:[16,17,18,19],trendHours:120,pullbackHours:4,pullbackPct:.5,edgePct:30
  }});
  if(id===V3_ID)Object.assign(b.cfg,{lev:10,tp1:2.75,tp2:2.75,sl:8,entryHoursKST:[0,1,2,3],
    trendHours:336,pullbackHours:1,pullbackPct:null,maxDirectionalPct:1,edgePct:40,notionalCapUSDT:15000000,maintenancePct:2.5});
  if(id===VIP_ID){
    b.strat="V4 B · 1h";
    Object.assign(b.cfg,{lev:10,tp1:2.25,tp2:2.25,sl:6,entryHoursKST:Array.from({length:24},(_,i)=>i),
      trendHours:720,maxHours:168,pullbackHours:null,pullbackPct:null,edgePct:null,
      threshold:VIP_LIMIT,notionalCapUSDT:35000000,maintenancePct:2.5});
  }
  b.nextHour=(Math.floor(t/MIL_H)+1)*MIL_H;
  log(b,"info",id===VIP_ID?"vip졸업 테스트 ON · BTC 모의투자 · 매시간 확정봉 평가":id===V3_ID?"50000% ON · BTC 모의투자 · 00~03시 정각 진입 평가":"1000%봇 ON · BTC 모의투자 · 16~19시 정각 진입 평가");
  return b;
}
async function milRead(id=MIL_ID){
  const b=await readJSON(milURL(id));
  if(!b)return null;
  if(b.id!==id || !b.nextHour || !b.cfg)throw Error("invalid paper state");
  for(const k of ["logs","trades","weeks"])b[k]=toArr(b[k]);
  return b;
}
function milEntry(b,t,rows){
  if(b.pos||!b.enabled||!milWindow(b.id,t))return;
  const v3=b.id===V3_ID,{lev,tp1,sl}=b.cfg;
  const [_,o,h,l,c]=rows.get(t-MIL_H);
  let d;
  if(b.id===VIP_ID){
    const score=vipSignal(t,rows);
    b.vipScore=score;b.vipTime=t;
    if(Math.abs(score)<VIP_LIMIT)return;
    d=score>0?1:-1;
  }else{
  d=c>rows.get(t-(b.cfg.trendHours+1)*MIL_H)[4]?1:-1;
  if(v3){
    if(d*(c/rows.get(t-2*MIL_H)[4]-1)>.01||(d===1?c-l:h-c)*100<60*(h-l))return;
  }else
  if(d*(c/rows.get(t-5*MIL_H)[4]-1)>-.005 || (d===1?c-l:h-c)*100>30*(h-l))return;
  }
  const side=d===1?"long":"short", x=slipPx(rows.get(t)[1],side,true);
  // Display in league units. 10,000 simulated USDT equals the starting league seed.
  const scale=b.seed/10000,qty=Math.floor(Math.min(b.cash*lev/scale,b.cfg.notionalCapUSDT||Infinity)/x*1000)/1000*scale;
  if(!qty)return;
  const margin=qty*x/lev,entryFee=qty*x*.0005;
  b.cash-=margin+entryFee;
  b.pos={id:"p"+t,side,entryPx:x,qty,margin,initMargin:margin,lev,openedTs:t,tp1Done:false,
    entryFee,pnlSoFar:0,peakPct:0,tp1Px:x*(1+d*tp1/100),tp2Px:x*(1+d*tp1/100),slPx:x*(1-d*sl/100),
    t1:tp1,t2:tp1,s0:sl,tp1Frac:1,hourKst:kstHour(t),mode:"trend",sesAtEntry:sessionOf(t)};
  log(b,"entry",side+" · "+lev+"x @ "+fmt(x));
}
function milExit(b,t,row,mark,funding){
  const p=b.pos;if(!p)return;
  const d=dirOf(p.side),[,o,h,l,c]=row,m=d===1?mark[3]:mark[2];
  if(t>p.openedTs){const fee=d*p.qty*funding;b.cash-=fee;p.pnlSoFar-=fee;}
  let px,why;
  if(b.cash+p.margin+d*p.qty*(m-p.entryPx)<=(b.cfg.maintenancePct||1)/100*m*p.qty){
    why="LIQ";px=m;
  }else if(d===1?l<=p.slPx:h>=p.slPx){
    why="SL";px=d===1?Math.min(o,p.slPx):Math.max(o,p.slPx);
  }else if(d===1?h>=p.tp1Px:l<=p.tp1Px){
    why="TP1";px=slipPx(p.tp1Px,p.side,false);
  }else if(t+MIL_H-p.openedTs>=b.cfg.maxHours*MIL_H){why="TIME";px=c;}
  if(!why)return;
  if(why==="LIQ"){
    const adjustment=b.cash+p.margin+p.qty*(d*(slipPx(px,p.side,false)-p.entryPx)-.0005*slipPx(px,p.side,false));
    p.pnlSoFar-=adjustment;b.cash-=adjustment;
  }
  finishTrade(b,t+MIL_H,px,why);
  if(why==="LIQ"||b.cash<=0){b.cash=0;b.enabled=false;b.bankrupt=true;}
}
async function milMarket(kind,args){
  const r=await fetch("https://fapi.binance.com/fapi/v1/"+kind+"?symbol=BTCUSDT&"+args,{headers:UA,signal:AbortSignal.timeout(9000)});
  if(!r.ok)throw Error(kind+" "+r.status);
  const a=await r.json();if(!Array.isArray(a))throw Error("invalid "+kind);
  return a;
}
async function milOKX(path,params){
  const res=await fetch("https://www.okx.com/api/v5/"+path+"?instId=BTC-USDT-SWAP&"+params,{headers:UA,signal:AbortSignal.timeout(9000)});
  if(!res.ok)throw Error("OKX "+res.status);
  const j=await res.json();
  if(j.code!=="0"||!Array.isArray(j.data)||!j.data.length)throw Error("OKX data unavailable");
  return j.data;
}
async function milBitget(kind,limit=180){
  const r=await fetch("https://api.bitget.com/api/v2/mix/market/"+kind+"?symbol=BTCUSDT&productType=USDT-FUTURES&granularity=1H&limit="+limit,{headers:UA,signal:AbortSignal.timeout(9000)});
  if(!r.ok)throw Error("Bitget "+r.status);
  const j=await r.json();
  if(j.code!=="00000"||!Array.isArray(j.data)||!j.data.length)throw Error("Bitget data unavailable");
  return j.data;
}
async function milKraken(kind){
  const path=kind==="fund"?"derivatives/api/v4/historicalfundingrates?symbol=PF_XBTUSD":"api/charts/v1/"+kind+"/PF_XBTUSD/1h";
  const r=await fetch("https://futures.kraken.com/"+path,{headers:UA,signal:AbortSignal.timeout(12000)});
  if(!r.ok)throw Error("Kraken "+r.status);
  const j=await r.json();
  if(kind==="fund")return j.rates;
  return j.candles.map(c=>[c.time,c.open,c.high,c.low,c.close]);
}
async function vipOkx(b,end){
  // Keep only completed candles. No mixed venues or future data.
  const old=new Map((b.okxHistory||[]).map(r=>[r[0],r]));
  const get=async before=>{
    const page=await milOKX("market/candles","bar=1H&limit=300&after="+before);
    for(const raw of page){
      const r=raw.slice(0,5).map(Number);
      if(r[0]<end&&raw[8]==="1")old.set(r[0],r);
    }
    b.okxHistory=Array.from(old.values()).sort((a,z)=>a[0]-z[0]).slice(-750);
    return page;
  };
  const latest=await get(end+MIL_H);
  for(let j=0;j<3;j++){
    let missing=end-MIL_H;
    while(missing>=end-721*MIL_H&&old.has(missing))missing-=MIL_H;
    if(missing<end-721*MIL_H)break;
    await get(missing+MIL_H);
  }
  return [...b.okxHistory,...latest];
}
async function milTick(id=MIL_ID){
  const now=Date.now(),hour=Math.floor(now/MIL_H)*MIL_H;
  const saved=await milRead(id),b=saved||milNew(now,id);
  if(saved&&(b.source||b.error)&&((!b.enabled&&!b.pos)||(!b.error&&b.nextHour>hour)||(!b.error&&b.checkedHour===hour)))return;
  if(!saved && kstHour(hour)<16) b.note="진입 시간 대기";
  try{
    const start=b.nextHour, end=Math.min(hour,start+96*MIL_H);
    let source=b.pos?b.source:"Binance";
    if(!saved || !b.source || b.error || b.pos || (start<=end && milWindow(id,end) && now-end<300000)){
      const lookback=b.cfg.trendHours+1;
      const bars=async kind=>{
        let a;
        if(source==="Binance")try{a=await milMarket(kind,"interval=1h&limit=1000&startTime="+(start-(lookback+1)*MIL_H)+"&endTime="+end);}
        catch(err){if(b.pos)throw err;source="OKX";}
        if(source==="OKX")try{a=id===VIP_ID&&kind==="klines"?await vipOkx(b,end):await milOKX(kind==="klines"?"market/candles":"market/mark-price-candles","bar=1H&limit=300&after="+(end+MIL_H));
          if(id===V3_ID&&kind==="klines"&&a.length){
            const oldest=Math.min(...a.map(r=>+r[0]));
            a=a.concat(await milOKX("market/candles","bar=1H&limit=200&after="+oldest));
          }
        }
        catch(err){if(b.pos)throw err;source="Bitget";}
        if(source==="Bitget")try{a=await milBitget(kind==="klines"?"candles":"history-mark-candles",kind==="klines"&&id===VIP_ID?1000:kind==="klines"&&id===V3_ID?500:180);}
        catch(err){if(b.pos)throw err;source="Kraken";}
        if(source==="Kraken")a=await milKraken(kind==="klines"?"trade":"mark");
        
        const m=new Map(a.map(r=>[+r[0],r.slice(0,5).map(Number)]));
        for(let t=id===VIP_ID&&kind==="klines"?end-lookback*MIL_H:b.pos?start:start-lookback*MIL_H;t<=end-(kind==="klines"?0:MIL_H);t+=MIL_H){
          const r=m.get(t);if(!r||r.length!==5||r.slice(1).some(x=>!(x>0&&Number.isFinite(x)))||r[2]<Math.max(r[1],r[4])||r[3]>Math.min(r[1],r[4]))throw Error("missing "+kind);
        }return m;
      };
      let rows;
      try{rows=await bars("klines");}
      catch(err){
        if((id!==V3_ID&&id!==VIP_ID)||b.pos||source==="Kraken")throw err;
        source="Kraken";rows=await bars("klines");
      }
      b.source=source;
      b.feedTs=now;
      if(id===VIP_ID&&!b.pos){b.vipScore=vipSignal(end,rows);b.vipTime=end;}
      if(b.pos){
        const marks=await bars("markPriceKlines"),funds=new Map();
        const first=Math.ceil(start/(8*MIL_H))*8*MIL_H;
        if(source==="Kraken"){
          for(const f of await milKraken("fund"))funds.set(Date.parse(f.timestamp),Number(f.fundingRate));
          for(let t=start;t<end;t+=MIL_H)if(!Number.isFinite(funds.get(t)))throw Error("funding pending");
        }else if(first<end){
          if(source==="Bitget"){
            for(const f of await milBitget("history-fund-rate")){
              const t=Number(f.fundingTime);
              if(t>=start&&t<end&&marks.has(t))funds.set(t,Number(f.fundingRate)*marks.get(t)[1]);
            }
          }else if(source==="OKX"){
            for(const f of await milOKX("public/funding-rate-history","limit=100")){
              const t=Number(f.fundingTime);
              if(t>=start&&t<end&&marks.has(t))funds.set(t,Number(f.realizedRate||f.fundingRate)*marks.get(t)[1]);
            }
          }else for(const f of await milMarket("fundingRate","startTime="+start+"&endTime="+(end-1)))
            funds.set(Math.floor(f.fundingTime/MIL_H)*MIL_H,Number(f.fundingRate)*Number(f.markPrice));
          for(let t=first;t<end;t+=8*MIL_H)if(t>b.pos.openedTs&&!Number.isFinite(funds.get(t)))throw Error("funding pending");
        }
        for(let t=start;t<end&&b.pos;t+=MIL_H)milExit(b,t,rows.get(t),marks.get(t),funds.get(t)||0);
      }
      if(saved&&start<=end&&now-end<300000)milEntry(b,end,rows);
    }
    b.nextHour=b.pos?end:end+MIL_H;b.checkedHour=hour;
    b.note=b.pos?"보유 중 · 시간봉 마감 시 정산":!b.enabled?"중지":milWindow(id,hour)?"조건 대기":"진입 시간 대기";
    b.error="";
    if(b.source)b.note+=" · "+b.source+(b.source==="Kraken"?" BTC/USD 무기한":" BTCUSDT");
  }catch(e){b.error=String(e.message).slice(0,90);b.note="시세 확인 지연 · 진입 보류";}
  b.updatedAt=b.lastRunTs=now;
  await writeJSON(milURL(b.id),b);
}

export default {
  async fetch(request, env) {
    if(new URL(request.url).pathname==="/arena-v3")return League.handle(request,env);
    try { return await handle(request, env); }
    catch (e) { return json({ ok: false, error: String((e && e.message) || e) }, 500); }
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(milTick(VIP_ID).catch(()=>console.warn("VIP hourly paper tick deferred")));
    ctx.waitUntil(milTick(V3_ID).catch(()=>console.warn("BTC 50000 paper tick deferred")));
    ctx.waitUntil(milTick().catch(()=>console.warn("BTC hourly paper tick deferred")));
    if(env?.ARENA_SECRET||env?.ADMIN_KEY)ctx.waitUntil(League.tick(env).catch(()=>console.warn("Arena league update deferred")));
    try { await runAll("cron"); }
    catch (e) {
      try {
        const s = (await readServer()) || {};
        s.lastCronTs = Date.now(); s.error = String((e && e.message) || e);
        await saveServer(s);
      } catch (_) {}
    }
  },
};
