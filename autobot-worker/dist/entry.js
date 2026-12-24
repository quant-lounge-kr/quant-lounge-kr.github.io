var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// worker.js
var FB = "https://quickflex-talk-default-rtdb.asia-southeast1.firebasedatabase.app";
var ROOT = "/posts/_autobot_v1";
var URL_SERVER = FB + ROOT + "/server.json";
var URL_BOTS = FB + ROOT + "/bots.json";
var URL_INDEX = FB + ROOT + "/index.json";
var URL_EVICT = FB + ROOT + "/evict.json";
var urlShard = /* @__PURE__ */ __name((i) => `${FB}${ROOT}/shards/${i}.json`, "urlShard");
var urlShardBot = /* @__PURE__ */ __name((i, id) => `${FB}${ROOT}/shards/${i}/bots/${encodeURIComponent(id)}.json`, "urlShardBot");
var VERSION = 4;
var REV = "v8.5.3-vipB";
var SHARDS = 4;
var BOT_CAP = 100;
var SHARD_SOFT = BOT_CAP / SHARDS;
var SHARD_CAP = SHARD_SOFT;
var MAX_BOTS = BOT_CAP;
var LEAGUE_TARGET = 50;
var TRIM_MIN_KEEP = 30;
var WRITE_SILENT = true;
var silentUrl = /* @__PURE__ */ __name((url) => WRITE_SILENT ? url + (url.includes("?") ? "&" : "?") + "print=silent" : url, "silentUrl");
var SLIP_PCT = 0.02;
var slipPx = /* @__PURE__ */ __name((price2, side, entry) => {
  const buy = entry ? side === "long" : side !== "long";
  return price2 * (1 + (buy ? 1 : -1) * SLIP_PCT / 100);
}, "slipPx");
var ELITE_N = 25;
var HIGHLY_N = 75;
var HL_LEVS = [20, 30, 40, 50, 60, 70];
var HL_SETUPS = ["sweep", "pullback", "adx", "rsi", "nonrsi"];
var HL_TP1_MIN = 0.3;
var HL_TP1_MAX = 0.6;
var HL_TP1_FULL = 1;
var ELITE_SHARD = 0;
var ELITE_ROT = 4;
var HL_SHARDS = [1, 2, 3];
var PATCH_WRITES = true;
var HL_MAX_TRADES = 5;
var HL_MAX_LOGS = 2;
var HL_EVICT_EQ = 3e7;
var HL_EVICT_TRADES = 15;
var HL_EVICT_WIN = 45;
var IDLE_RELAX_MIN = 240;
var IDLE_RELAX_WT_MIN = 120;
var IDLE_EVICT_MIN = 480;
var IDLE_ACE_EQ = 11e7;
var IDLE_RSI_PAD = 5;
var IDLE_ADX_DROP = 5;
var IDLE_VOL_FLOOR = 0.2;
var HL_PARENT_WIN = 55;
var HL_PARENT_PF = 1.2;
var HL_PARENT_EQ = 1e8;
var WT_N = 10;
var WT_VER = 2;
var WT_RSI_HOT = 70;
var WT_RSI_COLD = 30;
var WT_VOL_MIN = 0.5;
var WT_RSI_EXIT_LO = 40;
var WT_RSI_EXIT_HI = 60;
var WT_VOLX_MIN = 1.1;
var WT_VREV_MOVE = 0.25;
var WT_EMA_DEV = 0.35;
var WT_FUND_HOT = 5e-3;
var WT_FUND_COLD = -5e-3;
var WT_TP1_HI = 0.45;
var WT_SL_HI = 0.35;
var WT_TP1_LO = 0.5;
var WT_SL_LO = 0.4;
var wtTP1Of = /* @__PURE__ */ __name((i) => Number(i) <= 5 ? WT_TP1_HI : WT_TP1_LO, "wtTP1Of");
var wtSLOF = /* @__PURE__ */ __name((i) => Number(i) <= 5 ? WT_SL_HI : WT_SL_LO, "wtSLOF");
var WT_DEFS = [
  { i: 1, key: "pullback1h", label: "1h\uB20C\uB9BC", lev: 20 },
  { i: 2, key: "bb", label: "\uBCFC\uBC34", lev: 25 },
  { i: 3, key: "sweep", label: "\uC2A4\uC715", lev: 30 },
  { i: 4, key: "volx", label: "\uAC70\uB798\uB7C9", lev: 20, volMin: WT_VOLX_MIN },
  { i: 5, key: "vrev", label: "V\uC790\uBC18\uB4F1", lev: 25, htf: false },
  { i: 6, key: "emad", label: "EMA\uC774\uACA9", lev: 30, htf: false },
  { i: 7, key: "funding", label: "\uD380\uB529\uBE44", lev: 20, htf: false },
  { i: 8, key: "retrace", label: "\uB418\uB3CC\uB9BC", lev: 25 },
  { i: 9, key: "rsiexit", label: "RSI\uD0C8\uCD9C", lev: 30 },
  { i: 10, key: "base", label: "\uAE30\uBCF8\uCEF7", lev: 20 }
];
var WT_NAME_PREFIX = "[\uC624\uB2F5\uD14C\uC2A4\uD2B8";
var SQ_VER = 1;
var SQ_NAME_PREFIX = "[S\uC870";
var SQ_MAKER_FEE = 0.02;
var SQ_BE_BUF = 0.12;
var SQ_TP1_MIN = 0.6;
var SQ_MR_TP1_MIN = 0.4;
var SQ_LOSS_STREAK = 3;
var SQ_PAUSE_MS = 60 * 60 * 1e3;
var SQ_CROWD_HI = 90;
var SQ_CROWD_LO = 10;
var SQ_DEFS = [
  { i: 1, key: "trendpb", label: "\uCD94\uC138\uB20C\uB9BC", lev: 10, risk: 1 },
  { i: 2, key: "trendpb", label: "\uCD94\uC138\uB20C\uB9BC", lev: 12, risk: 1.5 },
  { i: 3, key: "trendpb", label: "\uCD94\uC138\uB20C\uB9BC", lev: 15, risk: 1.5 },
  { i: 4, key: "trendpb", label: "\uCD94\uC138\uB20C\uB9BC", lev: 15, risk: 1 },
  { i: 5, key: "sweep", label: "\uC2A4\uC715\uBC18\uC804", lev: 10, risk: 1 },
  { i: 6, key: "sweep", label: "\uC2A4\uC715\uBC18\uC804", lev: 12, risk: 1.5 },
  { i: 7, key: "sweep", label: "\uC2A4\uC715\uBC18\uC804", lev: 15, risk: 1.5 },
  { i: 8, key: "sweep", label: "\uC2A4\uC715\uBC18\uC804", lev: 15, risk: 1 },
  { i: 9, key: "meanrev", label: "\uD6A1\uBCF4\uD68C\uADC0", lev: 10, risk: 1 },
  { i: 10, key: "meanrev", label: "\uD6A1\uBCF4\uD68C\uADC0", lev: 12, risk: 1.5 },
  { i: 11, key: "meanrev", label: "\uD6A1\uBCF4\uD68C\uADC0", lev: 15, risk: 1.5 },
  { i: 12, key: "meanrev", label: "\uD6A1\uBCF4\uD68C\uADC0", lev: 15, risk: 1 }
];
var SQ_N = SQ_DEFS.length;
var HL_GROUPS = ["A", "B", "C"];
var HL_GROUP_N = 25;
var HL_A_MARGIN = 98;
var HL_B_RISK = 1400;
var HL_C_RISK = 1100;
var HL_C_ATR_MULT = 1.2;
var HL_C_SL_MIN = 0.5;
var HL_C_SL_MAX = 1;
var HL_SL_MIN = 0.2;
var HL_SL_MAX = 0.45;
var LEV_MAX = 100;
var LIQ_LEV = 20;
var UA = { "User-Agent": "autobot-worker/4.0 (+quant-lounge)" };
var BAR_MS = 5 * 60 * 1e3;
var HTF_MS = 60 * 60 * 1e3;
var HTF_CACHE_MS = 15 * 60 * 1e3;
var SPIKE_WINDOW_MS = 60 * 60 * 1e3;
var MIN_TRADES = 10;
var BANKRUPT_EQ = 15e6;
var FULL_SEED_PCT = 98;
var ALLOC_CODES = ["split3_avg", "split3_pyr", "split2", "allin"];
var ALLOC_BY_CODE = ALLOC_CODES;
var ALLOC = {
  split3_avg: { code: 0, label: "3\uBD84\uD560 \uBB3C\uD0C0\uAE30", kind: "avg", legs: [38, 30, 30] },
  // 1차 38% → 평단 -0.6% 2차 30% → -1.2% 3차 30%
  split3_pyr: { code: 1, label: "3\uBD84\uD560 \uBD88\uD0C0\uAE30", kind: "pyr", legs: [38, 30, 30] },
  // 1차 38% → +0.8% 2차 30% → +1.6% 3차 30%
  split2: { code: 2, label: "2\uBD84\uD560", kind: "confirm", legs: [49, 49] },
  // 1차 49% → 5~15분 뒤 수익/추세 유지 시 49%
  allin: { code: 3, label: "\uC6D0\uC0F7 98%", kind: "one", legs: [98] }
  // 한 방에 98%
};
var LEG_AVG_STEP = 0.6;
var LEG_PYR_STEP = 0.8;
var LEG_CONFIRM_MIN = 5;
var AVG_LEG_SL_MIN = 1.55;
var SL_LIQ_SAFE = 0.85;
var FUND_SEED = 1e8;
var FUND_TOP = 5;
var FUND_INTERVAL_MS = 5 * 60 * 1e3;
var FUND_HIST_MAX = 96;
var AF_SEED = 1e8;
var AF_LEV = 5;
var AF_MARGIN_PCT = 20;
var AF_FEE = 0.05;
var AF_HIST_MAX = 72;
var FUNDING_CACHE_MS = 15 * 60 * 1e3;
var EXSQ_CACHE_MS = 5 * 60 * 1e3;
var EXSQ_TIMEOUT_MS = 8e3;
var FUNDING_HOT_LONG = 0.03;
var FUNDING_HOT_SHORT = -0.02;
var SWEEP_LOOKBACK = 12;
var SWEEP_WICK_MULT = 1.5;
var SWEEP_VOL_MIN = 1.2;
var ZOMBIE_MS = 48 * 3600 * 1e3;
var REG_KEYS = ["bull", "bear", "range"];
var REG_LABEL = { bull: "\u{1F4C8} \uC0C1\uC2B9\uC7A5", bear: "\u{1F4C9} \uD558\uB77D\uC7A5", range: "\u2696\uFE0F \uD6A1\uBCF4\uC7A5" };
var SES_KEYS = ["asia", "eu", "us"];
var SES_LABEL = { asia: "\uC544\uC2DC\uC544 09~17", eu: "\uC720\uB7FD 17~22", us: "\uBBF8\uAD6D 22~09" };
var WIDE_RSI = { rsiLongMin: 25, rsiLongMax: 72, rsiShortMin: 28, rsiShortMax: 75 };
var NARROW_RSI = {
  // 비교군(좁은 RSI) — 기본형·중단기 티어
  htf: { rsiLongMin: 35, rsiLongMax: 48, rsiShortMin: 52, rsiShortMax: 65 },
  scalp: { rsiLongMin: 38, rsiLongMax: 52, rsiShortMin: 48, rsiShortMax: 62 },
  swing: { rsiLongMin: 34, rsiLongMax: 46, rsiShortMin: 54, rsiShortMax: 66 },
  auto: { rsiLongMin: 33, rsiLongMax: 47, rsiShortMin: 53, rsiShortMax: 67 }
};
function g1NoRsi(key, t) {
  return key === "htf" && (t === 0 || t === 2 || t === 4) || key === "auto" && (t === 2 || t === 3) || key === "scalp" && t === 4;
}
__name(g1NoRsi, "g1NoRsi");
var NO_RSI_HOT = 82;
var NO_RSI_COLD = 18;
var ELITE_MIN_TRADES = 10;
var ELITE_WIN = 60;
var ELITE_PF = 1.3;
var GRAD_DAYS = 21;
var GRAD_TRADES = 50;
var GRAD_PF = 1.5;
var GRAD_MDD = 10;
var ALLSTAR_MIN = 3;
var DEATH_MIN_TRADES = 15;
var DEATH_MIN_BOTS = 3;
var DEATH_BUCKET_MIN = 5;
var SZ_MARGIN_MIN = 20;
var SZ_MARGIN_MAX = 35;
var SZ_LEV_MIN = 5;
var SZ_LEV_MAX = 10;
var EARLY_CULL_TRADES = 10;
var EARLY_CULL_WIN = 40;
var MAX_TRADES = 12;
var MAX_LOGS = 5;
var MAX_EVENTS = 16;
var EVICT_KEEP_DAYS = 14;
var EVICT_KEEP_MS = EVICT_KEEP_DAYS * 864e5;
var EVICT_MAX = 300;
var CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type,X-Autobot-Pin,X-Admin-Key",
  "Cache-Control": "no-store"
};
var KST = 9 * 3600 * 1e3;
var kstDayKey = /* @__PURE__ */ __name((ts) => new Date(ts + KST).toISOString().slice(0, 10), "kstDayKey");
var kstHour = /* @__PURE__ */ __name((ts) => new Date(ts + KST).getUTCHours(), "kstHour");
var kstStr = /* @__PURE__ */ __name((ts) => new Date(ts + KST).toISOString().replace("T", " ").slice(0, 19), "kstStr");
var hhmm = /* @__PURE__ */ __name((s) => s ? String(s).slice(11, 16) : "", "hhmm");
var hourBucket = /* @__PURE__ */ __name((ts) => {
  const h = kstHour(ts);
  return h < 6 ? 0 : h < 12 ? 1 : h < 18 ? 2 : 3;
}, "hourBucket");
var HOUR_LABELS = ["00~06", "06~12", "12~18", "18~24"];
function sessionOf(ts) {
  const h = kstHour(ts);
  return h >= 9 && h < 17 ? "asia" : h >= 17 && h < 22 ? "eu" : "us";
}
__name(sessionOf, "sessionOf");
function marketRegimeOf(ind) {
  if (!ind) return "range";
  const h = ind.htfTrend && ind.htfTrend.trend;
  const gap = Number(ind.emaGapPct) || 0;
  const adx = ind.adx == null ? 0 : Number(ind.adx) || 0;
  const strong5 = gap >= 0.25 || adx >= 25;
  if (strong5 && ind.trend === "up") return "bull";
  if (strong5 && ind.trend === "down") return "bear";
  if (h === "up") return "bull";
  if (h === "down") return "bear";
  if (gap >= 0.08 && ind.trend === "up") return "bull";
  if (gap >= 0.08 && ind.trend === "down") return "bear";
  return "range";
}
__name(marketRegimeOf, "marketRegimeOf");
function rsiBucket(r) {
  if (r == null) return 3;
  if (r < 30) return 0;
  if (r < 35) return 1;
  if (r < 45) return 2;
  if (r < 55) return 3;
  if (r < 65) return 4;
  if (r < 70) return 5;
  return 6;
}
__name(rsiBucket, "rsiBucket");
var RSI_LABELS = ["~30", "30~35", "35~45", "45~55", "55~65", "65~70", "70~"];
function ema(vals, p) {
  if (vals.length < p) return null;
  const k = 2 / (p + 1);
  let e = 0;
  for (let i = 0; i < p; i++) e += vals[i];
  e /= p;
  for (let i = p; i < vals.length; i++) e = vals[i] * k + e * (1 - k);
  return e;
}
__name(ema, "ema");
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
__name(atr14, "atr14");
function bollinger(closes, p = 20, k = 2) {
  if (closes.length < p) return null;
  const seg = closes.slice(-p);
  const mid = seg.reduce((a, b) => a + b, 0) / p;
  let v = 0;
  for (const c of seg) v += (c - mid) * (c - mid);
  const sd = Math.sqrt(v / p);
  const upper = mid + k * sd, lower = mid - k * sd;
  return { mid, upper, lower, widthPct: mid > 0 ? (upper - lower) / mid * 100 : 0 };
}
__name(bollinger, "bollinger");
function rsi14(closes, p = 14) {
  if (closes.length < p + 1) return null;
  let g = 0, l = 0;
  for (let i = 1; i <= p; i++) {
    const d = closes[i] - closes[i - 1];
    if (d > 0) g += d;
    else l -= d;
  }
  let ag = g / p, al = l / p;
  for (let i = p + 1; i < closes.length; i++) {
    const d = closes[i] - closes[i - 1];
    ag = (ag * (p - 1) + Math.max(d, 0)) / p;
    al = (al * (p - 1) + Math.max(-d, 0)) / p;
  }
  if (al === 0) return 100;
  return 100 - 100 / (1 + ag / al);
}
__name(rsi14, "rsi14");
function adx14(rows, p = 14) {
  if (!rows || rows.length < p * 2 + 1) return null;
  let atr = 0, pdm = 0, ndm = 0, inited = false;
  const dxs = [];
  const dxOf = /* @__PURE__ */ __name(() => {
    if (atr <= 0) return 0;
    const pdi2 = 100 * pdm / atr, mdi2 = 100 * ndm / atr;
    if (pdi2 + mdi2 === 0) return 0;
    return 100 * Math.abs(pdi2 - mdi2) / (pdi2 + mdi2);
  }, "dxOf");
  for (let i = 1; i < rows.length; i++) {
    const h = rows[i][2], l = rows[i][3], pc = rows[i - 1][4];
    const up = h - rows[i - 1][2], dn = rows[i - 1][3] - l;
    const pDM = up > dn && up > 0 ? up : 0;
    const nDM = dn > up && dn > 0 ? dn : 0;
    const tr = Math.max(h - l, Math.abs(h - pc), Math.abs(l - pc));
    if (!inited) {
      atr += tr;
      pdm += pDM;
      ndm += nDM;
      if (i === p) {
        atr /= p;
        pdm /= p;
        ndm /= p;
        inited = true;
        dxs.push(dxOf());
      }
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
  const pdi = atr > 0 ? 100 * pdm / atr : 0;
  const mdi = atr > 0 ? 100 * ndm / atr : 0;
  return { adx: Math.round(a * 10) / 10, pdi: Math.round(pdi * 10) / 10, mdi: Math.round(mdi * 10) / 10 };
}
__name(adx14, "adx14");
function sweepSignal(closed) {
  const n2 = closed ? closed.length : 0;
  if (n2 < SWEEP_LOOKBACK + 3) return null;
  const last = closed[n2 - 1];
  const prev = closed.slice(n2 - 1 - SWEEP_LOOKBACK, n2 - 1);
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
  if (longTail && !shortTail) return { side: "long", hi: Math.round(hi * 100) / 100, lo: Math.round(lo * 100) / 100, wick: Math.round(lowerWick * 100) / 100, vol: Math.round(v / avgV * 100) / 100 };
  if (shortTail && !longTail) return { side: "short", hi: Math.round(hi * 100) / 100, lo: Math.round(lo * 100) / 100, wick: Math.round(upperWick * 100) / 100, vol: Math.round(v / avgV * 100) / 100 };
  return null;
}
__name(sweepSignal, "sweepSignal");
async function fetchKlines() {
  const sources = [
    ["kraken", async () => {
      const r = await fetch("https://api.kraken.com/0/public/OHLC?pair=XBTUSD&interval=5", { headers: UA });
      if (!r.ok) throw new Error("kraken " + r.status);
      const j = await r.json();
      const k = Object.keys(j.result || {}).find((x) => x !== "last");
      const rows = (j.result[k] || []).map((a) => [+a[0] * 1e3, +a[1], +a[2], +a[3], +a[4], +a[6]]);
      if (!rows.length) throw new Error("kraken empty");
      return { symbol: "BTC-USD", price: rows[rows.length - 1][4], rows };
    }],
    ["coinbase", async () => {
      const r = await fetch("https://api.exchange.coinbase.com/products/BTC-USD/candles?granularity=300", { headers: UA });
      if (!r.ok) throw new Error("coinbase " + r.status);
      const j = await r.json();
      const rows = j.map((k) => [k[0] * 1e3, k[3], k[2], k[1], k[4], k[5]]).sort((a, b) => a[0] - b[0]);
      if (!rows.length) throw new Error("coinbase empty");
      return { symbol: "BTC-USD", price: rows[rows.length - 1][4], rows };
    }],
    ["bitstamp", async () => {
      const r = await fetch("https://www.bitstamp.net/api/v2/ohlc/btcusd/?step=300&limit=200", { headers: UA });
      if (!r.ok) throw new Error("bitstamp " + r.status);
      const j = await r.json();
      const rows = (j.data && j.data.ohlc || []).map((k) => [+k.timestamp * 1e3, +k.open, +k.high, +k.low, +k.close, +k.volume]);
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
      const rows = (j.data || []).map((k) => [+k[0], +k[1], +k[2], +k[3], +k[4], +k[5]]).sort((a, b) => a[0] - b[0]);
      if (!rows.length) throw new Error("okx empty");
      return { symbol: "BTC-USDT", price: rows[rows.length - 1][4], rows };
    }]
  ];
  const settled = await Promise.allSettled(sources.slice(0, 3).map(([, fn]) => fn()));
  const out = [];
  settled.forEach((r, i) => {
    if (r.status === "fulfilled") out.push({ ...r.value, source: sources[i][0] });
  });
  if (!out.length) {
    for (const [name, fn] of sources.slice(3)) {
      try {
        out.push({ ...await fn(), source: name });
        break;
      } catch (_) {
      }
    }
  }
  if (!out.length) throw new Error("all candle sources failed");
  out.sort((a, b) => b.rows[b.rows.length - 1][0] - a.rows[a.rows.length - 1][0]);
  return out[0];
}
__name(fetchKlines, "fetchKlines");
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
    }
  ];
  for (const t of tries) {
    try {
      return await t();
    } catch (_) {
    }
  }
  return null;
}
__name(fetchSpot, "fetchSpot");
var M1_CACHE = { at: 0, rows: null, src: null };
async function fetchM1() {
  if (M1_CACHE.rows && Date.now() - M1_CACHE.at < 2e4) return M1_CACHE;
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
    } catch (_) {
    }
  }
  return M1_CACHE.rows ? { ...M1_CACHE, stale: true } : { rows: null, src: null };
}
__name(fetchM1, "fetchM1");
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
      const rows = (j.result[k] || []).map((a) => [+a[0] * 1e3, +a[1], +a[2], +a[3], +a[4], +a[6]]);
      if (!rows.length) throw new Error("kraken htf empty");
      return { symbol: "BTC-USD", rows };
    }],
    ["coinbase", async () => {
      const r = await fetch("https://api.exchange.coinbase.com/products/BTC-USD/candles?granularity=3600", { headers: UA });
      if (!r.ok) throw new Error("coinbase htf " + r.status);
      const j = await r.json();
      const rows = j.map((k) => [k[0] * 1e3, k[3], k[2], k[1], k[4], k[5]]).sort((a, b) => a[0] - b[0]);
      if (!rows.length) throw new Error("coinbase htf empty");
      return { symbol: "BTC-USD", rows };
    }]
  ];
  const errs = [];
  for (const [name, fn] of tries) {
    try {
      return { ...await fn(), source: name };
    } catch (e) {
      errs.push(name);
    }
  }
  throw new Error("1h candle sources failed: " + errs.join(","));
}
__name(fetchHTF, "fetchHTF");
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
    }]
  ];
  const errs = [];
  for (const [name, fn] of tries) {
    try {
      const f = await fn();
      return { ...f, pct: Math.round(f.pct * 1e4) / 1e4, source: name, at: Date.now() };
    } catch (e) {
      errs.push(name);
    }
  }
  throw new Error("funding sources failed: " + errs.join(","));
}
__name(fetchFunding, "fetchFunding");
async function fetchExTimeout(url, ms) {
  const ctl = typeof AbortController === "function" ? new AbortController() : null;
  const t = ctl ? setTimeout(() => {
    try {
      ctl.abort();
    } catch (_) {
    }
  }, Number(ms) || EXSQ_TIMEOUT_MS) : null;
  try {
    const r = await fetch(url, ctl ? { headers: UA, signal: ctl.signal } : { headers: UA });
    if (!r.ok) throw new Error("http " + r.status);
    return await r.json();
  } finally {
    if (t) clearTimeout(t);
  }
}
__name(fetchExTimeout, "fetchExTimeout");
function exStatsOf(rows) {
  const rs = (Array.isArray(rows) ? rows : []).map((r) => [Number(r[0]), Number(r[1])]).filter((r) => isFinite(r[0]) && isFinite(r[1]) && r[1] > 0).sort((a, b) => a[0] - b[0]);
  if (rs.length < 12) return null;
  const vals = rs.map((r) => r[1]);
  const cur = vals[vals.length - 1];
  const n2 = vals.length;
  const avg = vals.reduce((a, b) => a + b, 0) / n2;
  const longOf = /* @__PURE__ */ __name((ratio) => Math.round(ratio / (1 + ratio) * 1e3) / 10, "longOf");
  const curLong = longOf(cur);
  return {
    ratio: Math.round(cur * 1e3) / 1e3,
    longPct: curLong,
    shortPct: Math.round((100 - curLong) * 10) / 10,
    avg: Math.round(avg * 1e3) / 1e3,
    min: Math.round(Math.min(...vals) * 100) / 100,
    max: Math.round(Math.max(...vals) * 100) / 100,
    rank: Math.round(vals.filter((v) => v <= cur).length / n2 * 1e3) / 10,
    // 0~100 (높을수록 롱 쏠림 극단)
    n: n2
  };
}
__name(exStatsOf, "exStatsOf");
function okxRows(j) {
  if (!j || String(j.code) !== "0" || !Array.isArray(j.data)) return [];
  return j.data.map((r) => [Number(r[0]), Number(r[1])]);
}
__name(okxRows, "okxRows");
function oiOf(rows) {
  const rs = (Array.isArray(rows) ? rows : []).map((r) => [Number(r[0]), Number(r[1])]).filter((r) => isFinite(r[0]) && isFinite(r[1]) && r[1] > 0).sort((a, b) => a[0] - b[0]);
  if (rs.length < 13) return null;
  const cur = rs[rs.length - 1][1];
  const p1 = rs[rs.length - 13][1];
  const p24 = rs.length >= 289 ? rs[rs.length - 289][1] : null;
  const chg = /* @__PURE__ */ __name((p) => p > 0 ? Math.round((cur / p - 1) * 1e3) / 10 : null, "chg");
  return { usd: Math.round(cur), h1: chg(p1), h24: p24 ? chg(p24) : null };
}
__name(oiOf, "oiOf");
async function fetchExLs() {
  const errs = [];
  const okxTry = /* @__PURE__ */ __name(async () => {
    const [jr, jt, jo] = await Promise.all([
      fetchExTimeout("https://www.okx.com/api/v5/rubik/stat/contracts/long-short-account-ratio?ccy=BTC&period=5m"),
      fetchExTimeout("https://www.okx.com/api/v5/rubik/stat/contracts/long-short-account-ratio-contract-top-trader?instId=BTC-USDT-SWAP&period=5m").catch(() => null),
      fetchExTimeout("https://www.okx.com/api/v5/rubik/stat/contracts/open-interest-volume?ccy=BTC&period=5m").catch(() => null)
    ]);
    const acc = exStatsOf(okxRows(jr));
    if (!acc) throw new Error("okx ratio empty");
    const top = exStatsOf(okxRows(jt));
    const oi = oiOf(okxRows(jo));
    return {
      ...acc,
      topLongPct: top ? top.longPct : null,
      topRank: top ? top.rank : null,
      oiUsd: oi ? oi.usd : null,
      oi1hPct: oi ? oi.h1 : null,
      oi24hPct: oi ? oi.h24 : null,
      src: "OKX",
      apiTs: Number((jr.data[0] || [])[0]) || 0
    };
  }, "okxTry");
  try {
    try {
      return await okxTry();
    } catch (e1) {
      await new Promise((r) => setTimeout(r, 400));
      try {
        return await okxTry();
      } catch (e2) {
        throw new Error((e1 && e1.message || "?") + " / retry " + (e2 && e2.message || "?"));
      }
    }
  } catch (e) {
    errs.push("okx " + (e && e.message || "?"));
  }
  try {
    const jr = await fetchExTimeout("https://fapi.binance.com/futures/data/globalLongShortAccountRatio?symbol=BTCUSDT&period=5m&limit=500");
    const rows = (Array.isArray(jr) ? jr : []).map((r) => [Number(r.timestamp), Number(r.longShortRatio)]);
    const acc = exStatsOf(rows);
    if (!acc) throw new Error("binance ratio empty");
    let oi = null;
    try {
      const jo = await fetchExTimeout("https://fapi.binance.com/futures/data/openInterestHist?symbol=BTCUSDT&period=5m&limit=500");
      oi = oiOf((Array.isArray(jo) ? jo : []).map((r) => [Number(r.timestamp), Number(r.sumOpenInterestValue)]));
    } catch (_) {
    }
    return {
      ...acc,
      topLongPct: null,
      topRank: null,
      oiUsd: oi ? oi.usd : null,
      oi1hPct: oi ? oi.h1 : null,
      oi24hPct: oi ? oi.h24 : null,
      src: "Binance",
      apiTs: rows.length ? rows[rows.length - 1][0] : 0
    };
  } catch (e) {
    errs.push("binance " + (e && e.message || "?"));
  }
  try {
    const j = await fetchExTimeout("https://api.bybit.com/v5/market/account-ratio?category=linear&symbol=BTCUSDT&period=5min&limit=500");
    const list = j && j.result && Array.isArray(j.result.list) ? j.result.list : [];
    const rows = list.map((r) => [Number(r.timestamp), Number(r.buyRatio) > 0 && Number(r.sellRatio) > 0 ? Number(r.buyRatio) / Number(r.sellRatio) : NaN]);
    const acc = exStatsOf(rows);
    if (!acc) throw new Error("bybit ratio empty");
    return {
      ...acc,
      topLongPct: null,
      topRank: null,
      oiUsd: null,
      oi1hPct: null,
      oi24hPct: null,
      src: "Bybit",
      apiTs: rows.length ? rows[rows.length - 1][0] : 0
    };
  } catch (e) {
    errs.push("bybit " + (e && e.message || "?"));
  }
  throw new Error("ex ls failed: " + errs.join(" | ").slice(0, 200));
}
__name(fetchExLs, "fetchExLs");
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
    candleTime: closed.length ? kstStr(closed[closed.length - 1][0]) : null
  };
}
__name(htfInd, "htfInd");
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
  const price2 = live && live[0] + BAR_MS > now ? live[4] : lastClosed[4];
  const bb = bollinger(closes, 20, 2) || { mid: 0, upper: 0, lower: 0, widthPct: 0 };
  const atr = atr14(closed, 14);
  const atrPct = atr != null && price2 > 0 ? atr / price2 * 100 : 0;
  const emaGapPct = price2 > 0 ? Math.abs(e20 - e60) / price2 * 100 : 0;
  const adxObj = adx14(closed, 14);
  const sweepObj = sweepSignal(closed);
  const last3 = closed.slice(-3);
  const hi3 = Math.max(...last3.map((r) => r[2]));
  const lo3 = Math.min(...last3.map((r) => r[3]));
  const move15Pct = price2 > 0 ? (hi3 - lo3) / price2 * 100 : 0;
  const ref3 = closed.length >= 4 ? closed[closed.length - 4][4] : closed[0][4];
  const move15Dir = lastClosed[4] > ref3 ? "up" : lastClosed[4] < ref3 ? "down" : "flat";
  const spikeRatio = atrPct > 0 ? move15Pct / (atrPct * 3) : 0;
  const spike = spikeRatio >= 1;
  const regime = bb.widthPct >= 0.8 || emaGapPct >= 0.25 ? "trend" : "range";
  const win24 = closed.slice(-24);
  const lo24 = win24.length ? Math.min(...win24.map((r) => r[3])) : null;
  const hi24 = win24.length ? Math.max(...win24.map((r) => r[2])) : null;
  const atrUsd = atr != null && price2 > 0 ? Math.round(price2 * atrPct / 100) : 0;
  const prevClosed = closed.length >= 2 ? closed[closed.length - 2] : null;
  const rsPrev = rsi14(closes.slice(0, -1), 14);
  return {
    closes,
    ema20: e20,
    ema60: e60,
    rsi: rs,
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
    price: price2,
    trend: e20 > e60 ? "up" : e20 < e60 ? "down" : "flat",
    bbWidthPct: Math.round(bb.widthPct * 1e3) / 1e3,
    bbUpper: Math.round(bb.upper * 100) / 100,
    bbLower: Math.round(bb.lower * 100) / 100,
    bbMid: Math.round(bb.mid * 100) / 100,
    atrPct: Math.round(atrPct * 1e3) / 1e3,
    atrUsd,
    sup: lo24 == null ? null : Math.round(lo24 * 10) / 10,
    res: hi24 == null ? null : Math.round(hi24 * 10) / 10,
    adx: adxObj ? adxObj.adx : null,
    adxDetail: adxObj,
    sweep: sweepObj ? sweepObj.side : null,
    sweepDetail: sweepObj,
    emaGapPct: Math.round(emaGapPct * 1e3) / 1e3,
    move15Pct: Math.round(move15Pct * 1e3) / 1e3,
    move15Dir,
    low15: Math.round(lo3 * 10) / 10,
    high15: Math.round(hi3 * 10) / 10,
    spikeRatio: Math.round(spikeRatio * 100) / 100,
    spike,
    regime,
    regimeLabel: regime === "trend" ? "\uCD94\uC138\uC7A5" : "\uD6A1\uBCF4\uC7A5"
  };
}
__name(computeInd, "computeInd");
var DEF_CFG = {
  lev: 7,
  marginPct: 25,
  tp1: 1.2,
  tp2: 2.5,
  sl: 0.8,
  feePct: 0.05,
  dayStopPct: 100,
  cooldownMin: 0,
  // v6.3 레버·비중 상향(7x·25%) · 일일 정지 해제(100) · 쿨타임 0
  emaFast: 20,
  emaSlow: 60,
  volMin: 1.2,
  rsiLongMin: 35,
  rsiLongMax: 48,
  rsiShortMin: 52,
  rsiShortMax: 65,
  strategyMode: "auto",
  // auto | trend | range
  autoEvolve: true,
  // 7일차 자동 진화 (무인 패배 구간 필터링)
  htfFilter: false,
  // 1시간봉 추세와 반대 방향 진입 금지
  atrMode: false,
  // ATR 기반 자동 SL/TP
  atrSlMult: 1.2,
  // ATR 손절 배수
  spikeGuard: false,
  // 급변장 1시간 신규 진입 정지
  adxMin: 0,
  // ① ADX(14) 최소 추세 강도 (0 = 필터 OFF)
  sweepMode: false,
  // ② 꼬리 반전(유동성 스윕) 진입
  trailPct: 0,
  // ③ 트레일링 스탑 되돌림 % (0 = OFF)
  fundingFilter: false,
  // ④ OKX 펀딩비 과열 추격 차단
  noRsi: false,
  // v6 🔓 순수돌파 — 추세장에서 RSI 구간 무시(EMA+거래량만)
  tp1Frac: 0.5,
  // v7.5 TP1 부분익절 비중 (0.5 = 절반 / 고배 승률 특화는 0.6~0.7)
  rangeRsiLo: 35,
  // v6 횡보 역추세 롱 상한 RSI (완화 시 38)
  rangeRsiHi: 65,
  // v6 횡보 역추세 숏 하한 RSI (완화 시 62)
  bbTolPct: 0.1
  // v6 볼린저 밴드 여유 % (완화 시 0.5 = 1.005/0.995)
};
var MODE_LABEL = { auto: "\uC790\uB3D9 \uC804\uD658", trend: "\uCD94\uC138\uC7A5", range: "\uD6A1\uBCF4\uC7A5" };
function pickMode(cfg, ind) {
  if (cfg.strategyMode === "trend" || cfg.strategyMode === "range") return cfg.strategyMode;
  return ind.regime || "trend";
}
__name(pickMode, "pickMode");
var DEF_FILTERS = /* @__PURE__ */ __name(() => ({ hours: [false, false, false, false], rsi: [false, false, false, false, false, false, false], side: { long: false, short: false } }), "DEF_FILTERS");
var DEF_SEED = 1e8;
function newBot(id, name, author, now, over) {
  const o = over || {};
  const seed = o.seed || DEF_SEED;
  const cfg = { ...DEF_CFG, ...o.cfg || {} };
  if (o.allocMode) cfg.marginPct = o.seedPct != null ? Math.min(FULL_SEED_PCT, Number(o.seedPct) || FULL_SEED_PCT) : FULL_SEED_PCT;
  return {
    v: VERSION,
    id,
    name,
    author,
    pin: "",
    tag: o.tag || "",
    grp: o.grp || "",
    highlev: o.highlev != null ? !!o.highlev : o.tag === "highlev",
    // v7.5 — 일반 정예(false) / 고배 75(true) 구분 필드
    hlGroup: o.hlGroup || (HL_GROUPS.includes(o.group) ? o.group : o.tag === "highlev" ? "A" : ""),
    // v7.5b — 고배 A/B/C 조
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
    lastRunTs: 0
  };
}
__name(newBot, "newBot");
async function readJSON(url) {
  const r = await fetch(url, { headers: UA });
  if (!r.ok) throw new Error("read " + r.status + " " + url);
  const t = await r.text();
  if (!t || t === "null") return null;
  return JSON.parse(t);
}
__name(readJSON, "readJSON");
async function readJSONSized(url) {
  const r = await fetch(url, { headers: UA });
  if (!r.ok) throw new Error("read " + r.status + " " + url);
  const t = await r.text();
  const bytes = new TextEncoder().encode(t || "").length;
  if (!t || t === "null") return { obj: null, bytes };
  return { obj: JSON.parse(t), bytes };
}
__name(readJSONSized, "readJSONSized");
var jsonBytes = /* @__PURE__ */ __name((o) => new TextEncoder().encode(JSON.stringify(o)).length, "jsonBytes");
async function writeJSON(url, obj) {
  const r = await fetch(silentUrl(url), { method: "PUT", headers: { ...UA, "Content-Type": "application/json" }, body: JSON.stringify(obj) });
  if (!r.ok) throw new Error("write " + r.status);
  return true;
}
__name(writeJSON, "writeJSON");
function toArr(v) {
  if (Array.isArray(v)) return v;
  if (v && typeof v === "object") return Object.keys(v).map((k) => v[k]).filter((x) => x != null);
  return [];
}
__name(toArr, "toArr");
function normalizeBot(bot) {
  bot.v = VERSION;
  bot.trades = toArr(bot.trades).map((t) => Array.isArray(t) ? unpackTrade(t) : t);
  bot.logs = toArr(bot.logs);
  bot.weeks = toArr(bot.weeks);
  bot.cfg = { ...DEF_CFG, ...bot.cfg && typeof bot.cfg === "object" ? bot.cfg : {} };
  bot.allocMode = bot.allocMode && ALLOC[bot.allocMode] ? bot.allocMode : null;
  const f = bot.filters && typeof bot.filters === "object" ? bot.filters : {};
  const fh = f.hours && typeof f.hours === "object" ? f.hours : {};
  const fr = f.rsi && typeof f.rsi === "object" ? f.rsi : {};
  const bits = /* @__PURE__ */ __name((n2, len) => Array.from({ length: len }, (_, i) => ((Number(n2) || 0) >> i & 1) === 1), "bits");
  bot.filters = {
    /* v6.4 — 저장은 비트마스크 {h,r,s}, 메모리는 기존 {hours,rsi,side} (옛 저장본도 그대로 읽힌다) */
    hours: f.h != null ? bits(f.h, 4) : [0, 1, 2, 3].map((i) => !!fh[i]),
    rsi: f.r != null ? bits(f.r, 7) : [0, 1, 2, 3, 4, 5, 6].map((i) => !!fr[i]),
    side: f.s != null ? { long: ((Number(f.s) || 0) & 1) === 1, short: ((Number(f.s) || 0) & 2) === 2 } : { long: !!(f.side && f.side.long), short: !!(f.side && f.side.short) }
  };
  const le = bot.lastExit && typeof bot.lastExit === "object" ? bot.lastExit : {};
  bot.lastExit = { long: le.long || 0, short: le.short || 0 };
  bot.gen = bot.gen || 1;
  bot.highlev = !!(bot.highlev || bot.tag === "highlev" || String(bot.id || "").startsWith("HL"));
  bot.hlGroup = bot.highlev ? hlGroupOf(bot) : "";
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
__name(normalizeBot, "normalizeBot");
function emptyIndex() {
  return { v: VERSION, shards: Array.from({ length: SHARDS }, () => []), order: [], pos: {}, sum: {}, updatedAt: 0 };
}
__name(emptyIndex, "emptyIndex");
var IDX_DEF = {
  a: "",
  ac: -1,
  ad: 0,
  adl: 0,
  ae: true,
  am: 0,
  asm: 1.2,
  bbt: 0.1,
  bk: 0,
  bkt: 0,
  c: 0,
  ca: 0,
  cd: 0,
  cw: 0,
  d: 0,
  ds: 0,
  dsp: 100,
  e: 1,
  ef: 20,
  el: 0,
  es: 60,
  fee: 0.05,
  fi: "",
  fu: 0,
  fx: 0,
  g: "",
  gn: 1,
  gr: 0,
  ht: 0,
  hl: 0,
  hg: "",
  il: 0,
  ix: 0,
  kb: 0,
  lt: 0,
  lv: 7,
  md: "auto",
  mdd: 0,
  mp: 25,
  nr: 0,
  p: 0,
  pf: 0,
  pl: 0,
  pm: 0,
  sm: 0,
  tf: 0.5,
  rg: [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]],
  rl1: 35,
  rl2: 48,
  rrh: 65,
  rrl: 35,
  rs1: 52,
  rs2: 65,
  sg: 0,
  sl: 0.8,
  sd: [[0, 0], [0, 0]],
  sn: [[0, 0], [0, 0], [0, 0]],
  st: "",
  sw: 0,
  t: "",
  t1: 1.2,
  t2: 2.5,
  ti: "",
  tp: 0,
  tr: 0,
  vm: 1.2,
  wk: 1,
  wr: 0,
  wn: 0
};
function idxFill(e) {
  const o = { ...IDX_DEF, ...e || {} };
  o.rg = Array.isArray(o.rg) && o.rg.length === 3 ? o.rg.map((r) => Array.isArray(r) ? r.slice() : [0, 0, 0, 0]) : IDX_DEF.rg.map((r) => r.slice());
  o.sn = Array.isArray(o.sn) && o.sn.length === 3 ? o.sn.map((r) => Array.isArray(r) ? r.slice() : [0, 0]) : IDX_DEF.sn.map((r) => r.slice());
  o.sd = Array.isArray(o.sd) && o.sd.length === 2 ? o.sd.map((r) => Array.isArray(r) ? [Number(r[0]) || 0, Number(r[1]) || 0] : [0, 0]) : IDX_DEF.sd.map((r) => r.slice());
  return o;
}
__name(idxFill, "idxFill");
function idxPack(e) {
  const o = {};
  for (const k of Object.keys(e || {})) {
    const v = e[k];
    if (v === void 0) continue;
    if (k in IDX_DEF) {
      const d = IDX_DEF[k];
      if (v === d) continue;
      if (Array.isArray(d) && Array.isArray(v) && JSON.stringify(v) === JSON.stringify(d)) continue;
    }
    o[k] = v;
  }
  return o;
}
__name(idxPack, "idxPack");
async function readIndex() {
  try {
    const idx = await readJSON(URL_INDEX);
    if (idx && idx.v === VERSION && Array.isArray(idx.shards) && idx.shards.length === SHARDS && idx.sum && typeof idx.sum === "object") {
      idx.pos = idx.pos && typeof idx.pos === "object" ? idx.pos : {};
      idx.order = Array.isArray(idx.order) ? idx.order : [];
      for (const id of Object.keys(idx.sum)) if (idx.sum[id] && typeof idx.sum[id] === "object") idx.sum[id] = idxFill(idx.sum[id]);
      return idx;
    }
  } catch (_) {
  }
  return null;
}
__name(readIndex, "readIndex");
async function writeIndex(idx) {
  idx.updatedAt = Date.now();
  const sum = {};
  for (const id of Object.keys(idx.sum)) if (idx.sum[id]) sum[id] = idxPack(idx.sum[id]);
  await writeJSON(URL_INDEX, { ...idx, sum });
}
__name(writeIndex, "writeIndex");
var DEF_CFG_KEYS = /* @__PURE__ */ __name(() => Object.keys(DEF_CFG), "DEF_CFG_KEYS");
function cfgDelta(cfg) {
  const o = {};
  const src = cfg || {};
  for (const k of DEF_CFG_KEYS()) if (k in src && src[k] !== DEF_CFG[k]) o[k] = src[k];
  for (const k of Object.keys(src)) if (!(k in DEF_CFG)) o[k] = src[k];
  return o;
}
__name(cfgDelta, "cfgDelta");
function bitsOf(arr, len) {
  let n2 = 0;
  for (let i = 0; i < len; i++) if (arr && arr[i]) n2 |= 1 << i;
  return n2;
}
__name(bitsOf, "bitsOf");
function compactFilters(f) {
  const x = f || {};
  return {
    h: bitsOf(x.hours, 4),
    r: bitsOf(x.rsi, 7),
    s: (x.side && x.side.long ? 1 : 0) | (x.side && x.side.short ? 2 : 0)
  };
}
__name(compactFilters, "compactFilters");
function storeBot(bot) {
  const o = { ...bot };
  o.cfg = cfgDelta(bot.cfg);
  o.filters = compactFilters(bot.filters);
  for (const k of ["cash", "equity", "dayPnl", "dayStartEquity", "lastEquity"]) {
    const v = Number(o[k]);
    if (o[k] != null && isFinite(v)) o[k] = Math.round(v);
  }
  if (o.pos && typeof o.pos === "object") {
    const p = { ...o.pos };
    for (const k of ["qty", "margin", "initMargin", "entryFee", "pnlSoFar", "baseEq"]) {
      const v = Number(p[k]);
      if (p[k] != null && isFinite(v)) p[k] = Math.round(v * 1e6) / 1e6;
    }
    o.pos = p;
  }
  const capT = maxTradesOf(bot);
  if (Array.isArray(o.trades)) o.trades = o.trades.slice(-capT).map((t) => packTrade(roundTrade(t)));
  const capL = maxLogsOf(bot);
  if (Array.isArray(o.logs) && o.logs.length > capL) o.logs = o.logs.slice(0, capL);
  return o;
}
__name(storeBot, "storeBot");
var TRADE_FIELDS = [
  "weekIndex",
  "entryTs",
  "exitTs",
  "side",
  "entryPx",
  "exitPx",
  "margin",
  "lev",
  "pnl",
  "retPct",
  "hourKst",
  "emaTrend",
  "rsiAtEntry",
  "volRatio",
  "exitReason",
  "tp1Done",
  "mode",
  "peakPct",
  "sweep",
  "mktRegime",
  "session"
];
function packTrade(t) {
  return TRADE_FIELDS.map((k) => {
    const v = t[k];
    if (v === void 0) return null;
    if (k === "tp1Done") return v ? 1 : 0;
    return v;
  });
}
__name(packTrade, "packTrade");
function unpackTrade(a) {
  const o = {};
  for (let i = 0; i < TRADE_FIELDS.length; i++) {
    const k = TRADE_FIELDS[i];
    const v = a[i];
    o[k] = k === "tp1Done" ? !!v : v === null ? null : v;
  }
  return o;
}
__name(unpackTrade, "unpackTrade");
function roundTrade(t) {
  const c = { ...t };
  for (const k of ["entryPx", "exitPx", "retPct", "peakPct"]) {
    const v = Number(c[k]);
    if (c[k] != null && isFinite(v)) c[k] = Math.round(v * 100) / 100;
  }
  for (const k of ["pnl"]) {
    const v = Number(c[k]);
    if (c[k] != null && isFinite(v)) c[k] = Math.round(v);
  }
  for (const k of ["margin"]) {
    const v = Number(c[k]);
    if (c[k] != null && isFinite(v)) c[k] = Math.round(v);
  }
  return c;
}
__name(roundTrade, "roundTrade");
function shardBotsObj(arr) {
  const bots = {};
  for (const b of arr) bots[b.id] = storeBot(b);
  return { v: VERSION, bots };
}
__name(shardBotsObj, "shardBotsObj");
async function saveShard(i, data) {
  const bots = {};
  const src = data.bots || {};
  for (const k of Object.keys(src)) if (src[k]) bots[k] = storeBot(src[k]);
  await writeJSON(urlShard(i), { v: VERSION, bots });
}
__name(saveShard, "saveShard");
async function patchJSON(url, obj) {
  return fetch(silentUrl(url), { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(obj) });
}
__name(patchJSON, "patchJSON");
var PATH_BAD = /[.#$\[\]\/]/;
function flattenPatch(obj, prefix, out) {
  for (const k of Object.keys(obj)) {
    if (PATH_BAD.test(k)) return null;
    const v = obj[k];
    const p = prefix ? prefix + "/" + k : k;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      if (flattenPatch(v, p, out) === null) return null;
    } else out[p] = v;
  }
  return out;
}
__name(flattenPatch, "flattenPatch");
async function patchFlat(url, diff, prefix) {
  const flat = flattenPatch(diff, prefix || "", {});
  if (flat === null) throw new Error("path-unsafe key");
  await patchJSON(url, flat);
  return flat;
}
__name(patchFlat, "patchFlat");
var isPlain = /* @__PURE__ */ __name((x) => !!x && typeof x === "object" && !Array.isArray(x), "isPlain");
function diffPatch(oldV, newV) {
  if (newV === void 0 || newV === null) {
    if (oldV === void 0 || oldV === null) return void 0;
    return null;
  }
  if (Array.isArray(newV)) {
    const o = Array.isArray(oldV) ? oldV : [];
    const out = {};
    let any = false;
    for (let i = 0; i < newV.length; i++) {
      const d = diffPatch(o[i], newV[i]);
      if (d !== void 0) {
        out[i] = d;
        any = true;
      }
    }
    for (let i = newV.length; i < o.length; i++) {
      out[i] = null;
      any = true;
    }
    return any ? out : void 0;
  }
  if (isPlain(newV)) {
    const o = isPlain(oldV) ? oldV : {};
    const out = {};
    let any = false;
    for (const k of Object.keys(newV)) {
      const d = diffPatch(o[k], newV[k]);
      if (d !== void 0) {
        out[k] = d;
        any = true;
      }
    }
    for (const k of Object.keys(o)) if (!Object.prototype.hasOwnProperty.call(newV, k)) {
      out[k] = null;
      any = true;
    }
    return any ? out : void 0;
  }
  return newV === oldV ? void 0 : newV;
}
__name(diffPatch, "diffPatch");
var PATCH_DEL_KEYS = /* @__PURE__ */ new Set(["pos", "death", "evictReason", "deathLogged", "acc"]);
function diffPatchSafe(oldV, newV, allowDel) {
  if (newV === void 0) return void 0;
  if (newV === null) {
    if (oldV === void 0 || oldV === null) return void 0;
    return allowDel ? null : void 0;
  }
  if (Array.isArray(newV)) {
    const o = Array.isArray(oldV) ? oldV : [];
    const out = {};
    let any = false;
    for (let i = 0; i < newV.length; i++) {
      const d = diffPatchSafe(o[i], newV[i], false);
      if (d !== void 0) {
        out[i] = d;
        any = true;
      }
    }
    for (let i = newV.length; i < o.length; i++) {
      out[i] = null;
      any = true;
    }
    return any ? out : void 0;
  }
  if (isPlain(newV)) {
    const o = isPlain(oldV) ? oldV : {};
    const out = {};
    let any = false;
    for (const k of Object.keys(newV)) {
      const d = diffPatchSafe(o[k], newV[k], PATCH_DEL_KEYS.has(k));
      if (d !== void 0) {
        out[k] = d;
        any = true;
      }
    }
    if (allowDel) {
      for (const k of Object.keys(o)) if (!Object.prototype.hasOwnProperty.call(newV, k) && PATCH_DEL_KEYS.has(k)) {
        out[k] = null;
        any = true;
      }
    }
    return any ? out : void 0;
  }
  return newV === oldV ? void 0 : newV;
}
__name(diffPatchSafe, "diffPatchSafe");
function patchBytes(p) {
  return p === void 0 ? 0 : new TextEncoder().encode(JSON.stringify(p)).length;
}
__name(patchBytes, "patchBytes");
async function writeShardPatch(i, oldBots, newBots, dbg) {
  const patch = { bots: {} };
  let n2 = 0, bytes = 0;
  const olds = oldBots || {}, news = newBots || {};
  for (const id of Object.keys(news)) {
    const d = diffPatchSafe(olds[id], storeBot(news[id]), true);
    if (d !== void 0) {
      patch.bots[id] = d;
      n2 += 1;
      bytes += patchBytes(d) + id.length + 4;
    }
  }
  for (const id of Object.keys(olds)) if (!news[id]) {
    patch.bots[id] = null;
    n2 += 1;
    bytes += 8 + id.length;
  }
  if (!n2) return { wrote: false, bytes: 0, bots: 0 };
  await patchFlat(urlShard(i), patch, "");
  return { wrote: true, bytes: bytes + 20, bots: n2 };
}
__name(writeShardPatch, "writeShardPatch");
async function writeIndexPatch(idx, snap) {
  const oldSum = snap && snap.sum || {};
  const next = {};
  for (const id of Object.keys(idx.sum)) if (idx.sum[id]) next[id] = idxPack(idx.sum[id]);
  const patch = {};
  let n2 = 0, bytes = 0;
  for (const id of Object.keys(next)) {
    const d = diffPatch(oldSum[id], next[id]);
    if (d !== void 0) {
      patch[id] = d;
      n2 += 1;
      bytes += patchBytes(d) + id.length + 4;
    }
  }
  for (const id of Object.keys(oldSum)) if (!next[id]) {
    patch[id] = null;
    n2 += 1;
    bytes += 8 + id.length;
  }
  const meta = {};
  const oldMeta = snap && snap.meta || {};
  const nowMeta = { updatedAt: Date.now(), shards: idx.shards, order: idx.order, v: idx.v };
  for (const k of Object.keys(nowMeta)) {
    const d = diffPatch(oldMeta[k], nowMeta[k]);
    if (d !== void 0) {
      meta[k] = d;
      bytes += patchBytes(d) + 10;
    }
  }
  const touchedN = Object.keys(meta).length;
  if (!n2 && !touchedN) return { wrote: false, bytes: 0, bots: 0 };
  idx.updatedAt = nowMeta.updatedAt;
  await patchFlat(URL_INDEX, { sum: patch, ...meta }, "");
  return { wrote: true, bytes: bytes + 30, bots: n2 };
}
__name(writeIndexPatch, "writeIndexPatch");
async function saveServerDiff(server, raw) {
  const d = diffPatch(raw || {}, server);
  if (d === void 0) return 0;
  const bytes = patchBytes(d);
  await patchFlat(URL_SERVER, d, "");
  return bytes;
}
__name(saveServerDiff, "saveServerDiff");
async function saveShardArr(i, arr) {
  await writeJSON(urlShard(i), shardBotsObj(arr));
}
__name(saveShardArr, "saveShardArr");
async function saveShardFull(i, data) {
  await writeJSON(urlShard(i), { v: VERSION, bots: data.bots || {} });
}
__name(saveShardFull, "saveShardFull");
async function readBotOnly(sh, id) {
  let o = null;
  try {
    o = await readJSON(urlShardBot(sh, id));
  } catch (_) {
    return null;
  }
  if (!o || typeof o !== "object") return null;
  const b = normalizeBot(o);
  if (!b.id) b.id = id;
  return b;
}
__name(readBotOnly, "readBotOnly");
async function saveBotOnly(sh, id, bot) {
  await writeJSON(urlShardBot(sh, id), storeBot(bot));
}
__name(saveBotOnly, "saveBotOnly");
async function readShard(i) {
  let o = null;
  try {
    o = await readJSON(urlShard(i));
  } catch (_) {
  }
  const raw = o && o.bots && typeof o.bots === "object" ? o.bots : {};
  const bots = {};
  for (const k of Object.keys(raw)) {
    if (!raw[k] || typeof raw[k] !== "object") continue;
    let copy;
    try {
      copy = typeof structuredClone === "function" ? structuredClone(raw[k]) : JSON.parse(JSON.stringify(raw[k]));
    } catch (_) {
      copy = JSON.parse(JSON.stringify(raw[k]));
    }
    bots[k] = normalizeBot(copy);
    if (!bots[k].id) bots[k].id = k;
  }
  return { bots, raw };
}
__name(readShard, "readShard");
function shardOfId(idx, id) {
  for (let i = 0; i < SHARDS; i++) if ((idx.shards[i] || []).includes(id)) return i;
  return null;
}
__name(shardOfId, "shardOfId");
async function ensureIndex() {
  const found = await readIndex();
  if (found) return found;
  let legacy = {};
  try {
    legacy = await readJSON(URL_BOTS) || {};
  } catch (_) {
    legacy = {};
  }
  const now = Date.now();
  const idx = emptyIndex();
  const ids = Object.keys(legacy).filter((k) => legacy[k] && typeof legacy[k] === "object");
  ids.sort((a, b) => a === "default" ? -1 : b === "default" ? 1 : (legacy[a].createdAt || 0) - (legacy[b].createdAt || 0));
  const arrs = Array.from({ length: SHARDS }, () => []);
  ids.slice(0, MAX_BOTS).forEach((id, n2) => {
    const b = normalizeBot(legacy[id]);
    b.id = id;
    b.tag = b.tag || "";
    const s = n2 % SHARDS;
    arrs[s].push(b);
    idx.shards[s].push(id);
    idx.order.push(id);
    idx.sum[id] = idxEntry(b);
    if (b.pos) idx.pos[id] = s;
  });
  if (!idx.order.length) {
    const b = newBot("default", "\uD0C0\uC77C\uB7EC \uAE30\uBCF8 5\uBD84\uBD09", "\uD0C0\uC77C\uB7EC", now);
    log(b, "info", "\uAE30\uBCF8 \uC2AC\uB86F \uC0DD\uC131 \xB7 \uAC00\uC0C1 \uC2DC\uB4DC 1\uC5B5 \uC6D0");
    arrs[0].push(b);
    idx.shards[0].push("default");
    idx.order.push("default");
    idx.sum["default"] = idxEntry(b);
  }
  await Promise.all(arrs.map((a, i) => saveShardArr(i, a)));
  await writeIndex(idx);
  return idx;
}
__name(ensureIndex, "ensureIndex");
function trimLogs(bot) {
  const logs = bot.logs || [];
  const cap = maxLogsOf(bot);
  if (logs.length <= 1) return;
  let candle = 0, cut = false;
  for (let i = 0; i < logs.length; i++) {
    if (logs[i] && logs[i].type === "candle") {
      if (candle >= 1) {
        cut = true;
        break;
      }
      candle += 1;
    }
  }
  if (!cut && logs.length <= cap) return;
  const keep = [];
  candle = 0;
  for (const l of logs) {
    if (l && l.type === "candle") {
      if (candle >= 1) continue;
      candle += 1;
    }
    keep.push(l);
    if (keep.length >= cap) break;
  }
  bot.logs = keep;
}
__name(trimLogs, "trimLogs");
function log(bot, type, msg, extra) {
  bot.logs.unshift({ ts: Date.now(), type, msg, ...extra || {} });
  trimLogs(bot);
}
__name(log, "log");
function shortCandleMsg(m) {
  const s = String(m || "");
  if (!/^5분봉 /.test(s)) return s;
  const t = s.match(/5분봉 (?:\d{4}-\d\d-\d\d )?(\d\d:\d\d)/);
  if (!t) return s;
  if (/보유/.test(s)) return `${t[1]} \uBD09 \xB7 \uBCF4\uC720 \uC720\uC9C0${/본절/.test(s) ? " (\uBCF8\uC808)" : ""}`;
  const rsi = (s.match(/RSI ([\d.]+)/) || [])[1];
  const vol = (s.match(/vol ([\d.]+)x/) || [])[1];
  return `${t[1]} \uBD09${rsi ? ` \xB7 RSI ${rsi}` : ""}${vol ? ` \xB7 vol ${vol}x` : ""} \u2192 \uBBF8\uCDA9\uC871`;
}
__name(shortCandleMsg, "shortCandleMsg");
var dirOf = /* @__PURE__ */ __name((side) => side === "long" ? 1 : -1, "dirOf");
function liqPriceOf(p) {
  if (!p || !(Number(p.lev) >= LIQ_LEV) || !(p.qty > 0) || !(p.margin > 0)) return 0;
  const dist = p.margin / p.qty;
  return p.side === "long" ? p.entryPx - dist : p.entryPx + dist;
}
__name(liqPriceOf, "liqPriceOf");
function liquidatePosition(bot, now, liqPx, evs) {
  const p = bot.pos;
  if (!p) return null;
  const lost = p.margin;
  p.qty = 0;
  p.margin = 0;
  p.pnlSoFar += -lost;
  const pnl = p.pnlSoFar - p.entryFee;
  const tr = {
    weekIndex: bot.weekIndex,
    entryTs: p.openedTs,
    exitTs: now,
    side: p.side,
    entryPx: p.entryPx,
    exitPx: Math.round(liqPx * 100) / 100,
    margin: Math.round(p.initMargin),
    lev: p.lev,
    pnl: Math.round(pnl * 100) / 100,
    retPct: Math.round(pnl / p.initMargin * 1e4) / 100,
    hourKst: p.hourKst,
    emaTrend: p.emaTrend,
    rsiAtEntry: p.rsiAtEntry == null ? null : Math.round(p.rsiAtEntry * 10) / 10,
    volRatio: p.volRatio == null ? null : Math.round(p.volRatio * 100) / 100,
    exitReason: "LIQ",
    tp1Done: p.tp1Done,
    mode: p.mode || "trend",
    peakPct: Math.round((p.peakPct || 0) * 100) / 100,
    sweep: p.sweepAtEntry ? 1 : 0
  };
  cxStamp(tr, p);
  pushTrade(bot, tr);
  bot.dayPnl += pnl;
  bot.lastExit[p.side] = now;
  log(bot, "risk", `\u{1F525} \uAC15\uC81C\uCCAD\uC0B0(LIQ) \xB7 ${p.side === "long" ? "\uB871" : "\uC20F"} @ ${fmt(liqPx)} \xB7 ${p.lev}x \xB7 \uC99D\uAC70\uAE08 ${fmt(lost)}\uC6D0 \uC804\uC561 \uC18C\uC9C4 (-100%)`);
  if (evs) evs.push({ ts: now, id: bot.id, n: bot.name, type: "exit", reason: "LIQ", side: p.side, px: Math.round(liqPx * 100) / 100, pnl: Math.round(pnl), ret: tr.retPct });
  bot.pos = null;
  return tr;
}
__name(liquidatePosition, "liquidatePosition");
function unrealized(pos, price2, feePct) {
  if (!pos) return 0;
  return pos.qty * (price2 - pos.entryPx) * dirOf(pos.side) - pos.qty * price2 * (feePct / 100);
}
__name(unrealized, "unrealized");
var equityOf = /* @__PURE__ */ __name((bot, price2) => bot.cash + (bot.pos ? bot.pos.margin : 0) + unrealized(bot.pos, price2, bot.cfg.feePct), "equityOf");
var fmt = /* @__PURE__ */ __name((n2) => Number(Math.round(n2)).toLocaleString("en-US"), "fmt");
function effTPSL(cfg, ind) {
  const atrMult = Number(cfg && cfg.slAtrMult) || 0;
  if (atrMult > 0 && !cfg.atrMode) {
    const raw = (ind && Number(ind.atrPct) > 0 ? Number(ind.atrPct) : 0) * atrMult;
    const sl = Math.round(Math.min(HL_C_SL_MAX, Math.max(HL_C_SL_MIN, raw || HL_C_SL_MIN)) * 100) / 100;
    return { tp1: cfg.tp1, tp2: cfg.tp2, sl, atr: true };
  }
  if (cfg.atrMode) {
    const raw = (ind && ind.atrPct ? ind.atrPct : 0) * (cfg.atrSlMult || 1.2);
    const sl = Math.round(Math.min(3, Math.max(0.4, raw)) * 100) / 100;
    return { tp1: Math.round(sl * 1.4 * 100) / 100, tp2: Math.round(sl * 2.6 * 100) / 100, sl, atr: true };
  }
  return { tp1: cfg.tp1, tp2: cfg.tp2, sl: cfg.sl, atr: false };
}
__name(effTPSL, "effTPSL");
function allocOf(bot) {
  const m = bot && bot.allocMode;
  return m && ALLOC[m] ? m : null;
}
__name(allocOf, "allocOf");
function hashOf(s) {
  let h = 7;
  const t = String(s || "x");
  for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 100003;
  return h;
}
__name(hashOf, "hashOf");
var liqDistPct = /* @__PURE__ */ __name((lev) => 100 / Math.max(1, Number(lev) || 1), "liqDistPct");
function guardSL(sl, lev) {
  const cap = liqDistPct(lev) * SL_LIQ_SAFE;
  return Math.round(Math.max(0.05, Math.min(Number(sl) || 0.8, cap)) * 100) / 100;
}
__name(guardSL, "guardSL");
function legScale(bot) {
  const pct = Number(bot && bot.cfg ? bot.cfg.marginPct : FULL_SEED_PCT);
  return Math.max(0.05, Math.min(1, (isFinite(pct) && pct > 0 ? pct : FULL_SEED_PCT) / FULL_SEED_PCT));
}
__name(legScale, "legScale");
function allocLegPcts(mode) {
  const a = ALLOC[mode];
  return a ? a.legs.slice() : [];
}
__name(allocLegPcts, "allocLegPcts");
function capMargin(cash, want, lev, feePct) {
  const f = (Number(feePct) || 0) / 100;
  const cap = Math.max(0, cash / (1 + (Number(lev) || 1) * f) - 1);
  return Math.max(0, Math.min(Number(want) || 0, cap));
}
__name(capMargin, "capMargin");
function allocForBot(bot, i) {
  const lev = Number(bot && bot.cfg ? bot.cfg.lev : 0) || 0;
  if (lev >= LIQ_LEV) return "allin";
  return ALLOC_CODES[((Number(i) || 0) % ALLOC_CODES.length + ALLOC_CODES.length) % ALLOC_CODES.length];
}
__name(allocForBot, "allocForBot");
function assignAllocFor(bot, i) {
  if (!bot || !bot.cfg) return false;
  let ch = false;
  if (!allocOf(bot)) {
    bot.allocMode = allocForBot(bot, i);
    ch = true;
  }
  if (Number(bot.cfg.marginPct) !== FULL_SEED_PCT) {
    bot.cfg.marginPct = FULL_SEED_PCT;
    ch = true;
  }
  return ch;
}
__name(assignAllocFor, "assignAllocFor");
function syncPosPrices(p) {
  const d = p.side === "long" ? 1 : -1;
  p.tp1Px = p.entryPx * (1 + d * p.t1 / 100);
  p.tp2Px = p.entryPx * (1 + d * p.t2 / 100);
  p.slPx = p.entryPx * (1 - d * p.s0 / 100);
  return p;
}
__name(syncPosPrices, "syncPosPrices");
function addLeg(bot, price2, want, now, evs) {
  const p = bot.pos;
  if (!p || !(price2 > 0)) return 0;
  price2 = slipPx(price2, p.side, true);
  const feePct = Number(bot.cfg.feePct) || 0.05;
  const margin = capMargin(bot.cash, want, p.lev, feePct);
  const entryFee = margin * p.lev * feePct / 100;
  if (margin < 1e3 || margin + entryFee > bot.cash + 1e-6) return 0;
  const addQty = margin * p.lev / price2;
  const totalQty = p.qty + addQty;
  p.entryPx = totalQty > 0 ? (p.entryPx * p.qty + price2 * addQty) / totalQty : price2;
  p.qty = totalQty;
  p.margin += margin;
  p.initMargin += margin;
  p.entryFee += entryFee;
  bot.cash -= margin + entryFee;
  p.legs = (Number(p.legs) || 1) + 1;
  const kind = p.allocMode && ALLOC[p.allocMode] ? ALLOC[p.allocMode].kind : "one";
  const oldSl = p.slPx;
  syncPosPrices(p);
  if (kind !== "avg" && oldSl) p.slPx = p.side === "long" ? Math.max(oldSl, p.slPx) : Math.min(oldSl, p.slPx);
  log(bot, "entry", `\u2795 \uBD84\uD560 ${p.legs}\uCC28 \uCD94\uAC00 @ ${fmt(price2)} \xB7 \uC99D\uAC70\uAE08 ${fmt(margin)}\uC6D0 \u2192 \uCD1D ${fmt(p.initMargin)}\uC6D0(${Math.round(p.initMargin / (p.baseEq || p.initMargin) * 100)}%) \xB7 \uC0C8 \uD3C9\uB2E8 ${fmt(p.entryPx)} \xB7 SL ${p.s0}%`);
  return margin;
}
__name(addLeg, "addLeg");
function openPosition(bot, now, price2, side, ind, trend, mode, evs) {
  const cfg = bot.cfg;
  price2 = slipPx(price2, side, true);
  const tp = cfg.sqSetup ? sqTPSL(cfg, ind, price2, side) : cfg.beastSetup ? beastTPSL(cfg, ind, price2, side) : effTPSL(cfg, ind);
  const am = Number(cfg.riskPct) > 0 || cfg.beastSetup ? null : allocOf(bot);
  const slPct = am && ALLOC[am].kind === "avg" ? guardSL(Math.max(Number(tp.sl) || 0, AVG_LEG_SL_MIN), cfg.lev) : guardSL(tp.sl, cfg.lev);
  const eq = equityOf(bot, price2);
  const pcts = am ? allocLegPcts(am).map((pct) => pct * legScale(bot)) : [];
  const oiRiskPct = cfg.beastSetup === "oisweep" ? Math.max(0, Number(BEAST_OI_RISK_PCT) || 0) : 0;
  const riskPct = Math.max(Number(cfg.riskPct) || 0, oiRiskPct);
  const want = riskPct > 0 ? Math.min(eq * FULL_SEED_PCT / 100, eq * riskPct / 100 / (Math.max(0.05, slPct) / 100) / Math.max(1, Number(cfg.lev) || 1)) : am ? eq * pcts[0] / 100 : Math.min(bot.cash, eq * cfg.marginPct / 100);
  const feeIn = Number(cfg.feePct) || 0.05;
  const margin = capMargin(bot.cash, want, cfg.lev, feeIn);
  const entryFee = margin * cfg.lev * feeIn / 100;
  if (margin < 1e3 || margin + entryFee > bot.cash + 1e-6) {
    log(bot, "skip", "\uC99D\uAC70\uAE08/\uD604\uAE08 \uBD80\uC871\uC73C\uB85C \uC9C4\uC785 \uCDE8\uC18C");
    return false;
  }
  const qty = margin * cfg.lev / price2;
  bot.cash -= margin + entryFee;
  bot.pos = {
    id: "p" + now,
    side,
    entryPx: price2,
    qty,
    margin,
    initMargin: margin,
    lev: cfg.lev,
    openedTs: now,
    tp1Done: false,
    entryFee,
    pnlSoFar: 0,
    peakPct: 0,
    tp1Px: side === "long" ? price2 * (1 + tp.tp1 / 100) : price2 * (1 - tp.tp1 / 100),
    tp2Px: side === "long" ? price2 * (1 + tp.tp2 / 100) : price2 * (1 - tp.tp2 / 100),
    slPx: side === "long" ? price2 * (1 - slPct / 100) : price2 * (1 + slPct / 100),
    t1: tp.tp1,
    t2: tp.tp2,
    s0: slPct,
    atrMode: tp.atr,
    rsiAtEntry: ind.rsi,
    volRatio: ind.volRatio,
    emaTrend: trend || ind.trend,
    hourKst: kstHour(now),
    mode: mode || pickMode(cfg, ind),
    /* v6 — 진입 시점의 장세·세션 태그 (거래 기록으로 승계) */
    regAtEntry: ind.mktRegime || marketRegimeOf(ind),
    sesAtEntry: sessionOf(now),
    /* v7.3 — 시드 풀 활용 분할 계획(첫 진입 때의 총자산 기준, 나머지 계단 금액) */
    allocMode: riskPct > 0 ? null : am || null,
    legs: 1,
    baseEq: eq,
    firstPx: price2,
    legPlan: am && !(riskPct > 0) ? pcts.slice(1).map((pct) => Math.round(eq * pct / 100)) : [],
    /* 🛠 v8.5.2 패치 B — 이 포지션이 손절에서 잃는 금액과 그 비중(진입 로그·검증용). 불타기 뒤에도 진입 시점 기준 */
    riskPct: riskPct || 0,
    riskEq: riskPct > 0 ? Math.round(margin * cfg.lev * (slPct / 100)) : 0,
    /* v7.13 — S조: 남은 물량 트레일링 폭(0.5×ATR, 0.15~1.0%) · TP1 뒤 본절 버퍼 */
    trailPct: Number(cfg.trailAtrMult) > 0 ? Math.round(Math.min(1, Math.max(0.15, (Number(ind.atrPct) || 0) * Number(cfg.trailAtrMult))) * 100) / 100 : 0,
    beBuf: Number(cfg.beBuf) || 0,
    legWaitMin: 0,
    tp1Frac: (() => {
      const f = Number(cfg.tp1Frac);
      return isFinite(f) && f > 0 ? Math.min(1, f) : 0.5;
    })()
    // v7.6 TP1 익절 비중(1 = 고배 전량 익절 · 정예·사용자 봇 0.5)
  };
  if (cfg.beastSetup) beastPosInit(bot.pos, cfg, ind);
  if (am === "split2") bot.pos.legWaitMin = LEG_CONFIRM_MIN + Math.abs(hashOf(bot.id)) % 11;
  log(bot, "entry", `${side === "long" ? "\uB871" : "\uC20F"} \uC9C4\uC785 @ ${fmt(price2)} \xB7 \uC99D\uAC70\uAE08 ${fmt(margin)}\uC6D0 \xB7 ${cfg.lev}x \xB7 ${bot.pos.mode === "range" ? "\u2696\uFE0F\uD6A1\uBCF4" : "\u{1F525}\uCD94\uC138"} \xB7 RSI ${ind.rsi.toFixed(1)} \xB7 vol ${ind.volRatio.toFixed(2)}x${cfg.noRsi ? " \xB7 \u{1F513}\uC21C\uC218\uB3CC\uD30C" : ""}${Number(cfg.invertSignal) > 0 ? " \xB7 \u{1F36F} \uC815\uBC18\uB300(\uC6D0\uC2E0\uD638 \uBC18\uB300)" : ""} \xB7 ${REG_LABEL[bot.pos.regAtEntry] || ""}\xB7${SES_LABEL[bot.pos.sesAtEntry] || ""}${am ? ` \xB7 \u{1F4B0} ${ALLOC[am].label} ${Math.round(margin / (eq || 1) * 100)}%${bot.pos.legPlan.length ? ` (\uB2E4\uC74C ${bot.pos.legPlan.length}\uACC4\uB2E8 ${fmt(bot.pos.legPlan.reduce((a, b) => a + b, 0))}\uC6D0 \uB300\uAE30)` : ""}` : ""}${cfg.beastSetup ? ` \xB7 \u{1F981} \uC57C\uC218 SL ${slPct}% \xB7 TP \uCC9C\uC7A5 OFF(\uD2B8\uB808\uC77C ${bot.pos.trailAct}% \uD65C\uC131/${bot.pos.trailPct}%)` : tp.atr ? ` \xB7 ATR SL ${slPct}%/TP ${tp.tp1}/${tp.tp2}%` : ` \xB7 SL ${slPct}%`}${riskPct > 0 ? ` \xB7 \u{1F6E1} \uC190\uC2E4 \uACE0\uC815 ${riskPct}%(\uC99D\uAC70\uAE08 ${Math.round(margin / (eq || 1) * 100)}%${oiRiskPct > 0 ? " \xB7 OI\uAD6C\uC870\uC190\uC808" : ""})` : ""}`, { side });
  if (evs) evs.push({ ts: now, id: bot.id, n: bot.name, type: "entry", side, px: Math.round(price2 * 100) / 100, lev: cfg.lev, ret: 0 });
  return true;
}
__name(openPosition, "openPosition");
function closePortion(bot, price2, frac) {
  const p = bot.pos;
  if (!p) return null;
  const qty = p.qty * frac, margin = p.margin * frac;
  const gross = qty * (price2 - p.entryPx) * dirOf(p.side);
  const exitFee = qty * price2 * bot.cfg.feePct / 100;
  const pnl = gross - exitFee;
  bot.cash += margin + pnl;
  p.qty -= qty;
  p.margin -= margin;
  p.pnlSoFar += pnl;
  p.exitFees = (Number(p.exitFees) || 0) + exitFee;
  return { qty, margin, gross, exitFee, pnl };
}
__name(closePortion, "closePortion");
function finishTrade(bot, now, price2, reason, evs) {
  const p = bot.pos;
  if (!p) return null;
  if (reason !== "TP1" && reason !== "TP2") price2 = slipPx(price2, p.side, false);
  closePortion(bot, price2, 1);
  const pnl = p.pnlSoFar - p.entryFee;
  const tr = {
    weekIndex: bot.weekIndex,
    entryTs: p.openedTs,
    exitTs: now,
    side: p.side,
    entryPx: p.entryPx,
    exitPx: price2,
    margin: Math.round(p.initMargin),
    lev: p.lev,
    pnl: Math.round(pnl * 100) / 100,
    retPct: Math.round(pnl / p.initMargin * 1e4) / 100,
    hourKst: p.hourKst,
    emaTrend: p.emaTrend,
    rsiAtEntry: p.rsiAtEntry == null ? null : Math.round(p.rsiAtEntry * 10) / 10,
    volRatio: p.volRatio == null ? null : Math.round(p.volRatio * 100) / 100,
    exitReason: reason,
    tp1Done: p.tp1Done,
    mode: p.mode || "trend",
    peakPct: Math.round((p.peakPct || 0) * 100) / 100,
    sweep: p.sweepAtEntry ? 1 : 0,
    mktRegime: p.regAtEntry || null,
    session: p.sesAtEntry || null
  };
  cxStamp(tr, p);
  pushTrade(bot, tr);
  bot.dayPnl += pnl;
  bot.lastExit[p.side] = now;
  log(bot, "exit", `${reason} \xB7 ${p.side === "long" ? "\uB871" : "\uC20F"} \uCCAD\uC0B0 @ ${fmt(price2)} \xB7 \uC190\uC775 ${pnl >= 0 ? "+" : ""}${fmt(pnl)}\uC6D0 (${tr.retPct >= 0 ? "+" : ""}${tr.retPct.toFixed(2)}%)`, { reason });
  if (evs) evs.push({ ts: now, id: bot.id, n: bot.name, type: "exit", reason, side: p.side, px: Math.round(price2 * 100) / 100, pnl: Math.round(pnl), ret: tr.retPct });
  bot.pos = null;
  return tr;
}
__name(finishTrade, "finishTrade");
function statsOf(trades, seedBase) {
  const n2 = trades.length;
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
  const base = seedBase || (sorted.length ? Math.max(1e3, sorted[0].margin * 10) : 1);
  return {
    trades: n2,
    wins: wins.length,
    losses: losses.length,
    winRate: n2 ? Math.round(wins.length / n2 * 1e3) / 10 : 0,
    pnl: Math.round(cum),
    pf: gl > 0 ? Math.round(gp / gl * 100) / 100 : gp > 0 ? 99 : 0,
    mdd: Math.round(mdd),
    mddPct: Math.round(mdd / base * 1e4) / 100,
    avgWin: wins.length ? Math.round(gp / wins.length) : 0,
    avgLoss: losses.length ? Math.round(gl / losses.length) : 0
  };
}
__name(statsOf, "statsOf");
function groupStats(trades, keyFn, labels) {
  const groups = labels.map(() => []);
  for (const t of trades) {
    const i = keyFn(t);
    if (i != null && groups[i]) groups[i].push(t);
  }
  return groups.map((g, i) => ({ label: labels[i], ...statsOf(g) }));
}
__name(groupStats, "groupStats");
function emptyAcc() {
  return {
    n: 0,
    w: 0,
    gp: 0,
    gl: 0,
    pnl: 0,
    cum: 0,
    peak: 0,
    mdd: 0,
    reg: [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]],
    // 장세별 [건수, 승, 손익, 총이익]
    ses: [[0, 0], [0, 0], [0, 0]],
    // 세션별 [건수, 승]
    side: { long: [0, 0, 0, 0, 0], short: [0, 0, 0, 0, 0] },
    // 롱숏 [건수, 승, 손익, 총이익, 총손실]
    wk: {}
    // 주차별 [건수, 승, 손익, 총이익, 총손실]
  };
}
__name(emptyAcc, "emptyAcc");
function accFold(bot, t) {
  const a = accOf(bot);
  const win = t.pnl > 0;
  a.n += 1;
  if (win) a.w += 1;
  if (win) a.gp += t.pnl;
  else a.gl += Math.abs(t.pnl);
  a.pnl += t.pnl;
  a.cum += t.pnl;
  if (a.cum > a.peak) a.peak = a.cum;
  if (a.peak - a.cum > a.mdd) a.mdd = a.peak - a.cum;
  const ri = REG_KEYS.indexOf(t.mktRegime);
  if (ri >= 0) {
    const g = a.reg[ri];
    g[0] += 1;
    if (win) {
      g[1] += 1;
      g[3] += t.pnl;
    }
    g[2] += t.pnl;
  }
  const si = SES_KEYS.indexOf(t.session);
  if (si >= 0) {
    a.ses[si][0] += 1;
    if (win) a.ses[si][1] += 1;
  }
  const sk = t.side === "short" ? "short" : "long";
  const sd = a.side[sk] || (a.side[sk] = [0, 0, 0, 0, 0]);
  sd[0] += 1;
  if (win) {
    sd[1] += 1;
    sd[3] += t.pnl;
  } else sd[4] += Math.abs(t.pnl);
  sd[2] += t.pnl;
  const wk = String(t.weekIndex == null ? bot.weekIndex : t.weekIndex);
  const w2 = a.wk[wk] || (a.wk[wk] = [0, 0, 0, 0, 0]);
  w2[0] += 1;
  if (win) {
    w2[1] += 1;
    w2[3] += t.pnl;
  } else w2[4] += Math.abs(t.pnl);
  w2[2] += t.pnl;
  return a;
}
__name(accFold, "accFold");
function accOf(bot) {
  let a = bot.acc;
  if (!a || typeof a !== "object" || Array.isArray(a)) a = bot.acc = emptyAcc();
  const row = /* @__PURE__ */ __name((x, w) => {
    const r = [];
    for (let j = 0; j < w; j++) {
      const n2 = Number(x && x[j]);
      r.push(Number.isFinite(n2) ? n2 : 0);
    }
    return r;
  }, "row");
  const mk = /* @__PURE__ */ __name((v, len, w) => {
    const out = [];
    for (let i = 0; i < len; i++) out.push(row(v && v[i], w));
    return out;
  }, "mk");
  a.reg = mk(a.reg, 3, 4);
  a.ses = mk(a.ses, 3, 2);
  if (!a.side || typeof a.side !== "object") a.side = { long: [0, 0, 0, 0, 0], short: [0, 0, 0, 0, 0] };
  a.side.long = row(a.side.long, 5);
  a.side.short = row(a.side.short, 5);
  if (!a.wk || typeof a.wk !== "object") a.wk = {};
  for (const k of Object.keys(a.wk)) a.wk[k] = row(a.wk[k], 5);
  for (const k of ["n", "w", "gp", "gl", "pnl", "cum", "peak", "mdd"]) a[k] = Number(a[k]) || 0;
  return a;
}
__name(accOf, "accOf");
function pushTrade(bot, tr) {
  bot.lastTradeTs = Math.max(Number(bot.lastTradeTs) || 0, Number(tr && tr.exitTs) || Date.now());
  bot.idleRelax = false;
  bot.idleRelaxAt = 0;
  cxAdd(bot, tr);
  bot.trades.push(tr);
  while (bot.trades.length > maxTradesOf(bot)) accFold(bot, bot.trades.shift());
}
__name(pushTrade, "pushTrade");
function cxStamp(tr, p) {
  tr.fee = (Number(p.entryFee) || 0) + (Number(p.exitFees) || 0);
  tr.ntl = (Number(p.initMargin) || 0) * (Number(p.lev) || 1);
  return tr;
}
__name(cxStamp, "cxStamp");
function cxFeeEst(cfg, t) {
  const c = cfg || {};
  const fIn = Number(c.makerFeePct) > 0 ? Number(c.makerFeePct) : Number(c.feePct) || 0.05;
  const fOut = Number(c.feePct) || 0.05;
  const ntl = (Number(t.margin) || 0) * (Number(t.lev) || 1);
  const ex = t.exitReason === "LIQ" ? 0 : ntl * ((Number(t.exitPx) || 0) / (Number(t.entryPx) || 1));
  return (ntl * fIn + ex * fOut) / 100;
}
__name(cxFeeEst, "cxFeeEst");
function cxRow(n2, net, fee, ntl) {
  return [n2, Math.round(net), Math.round(fee), Math.round(ntl)];
}
__name(cxRow, "cxRow");
function cxView(bot) {
  const born = Number(bot.createdAt) || 0;
  const c = bot.cx;
  if (Array.isArray(c) && c.length >= 5 && Number(c[4]) === born) return cxRow(Number(c[0]) || 0, Number(c[1]) || 0, Number(c[2]) || 0, Number(c[3]) || 0);
  let n2 = 0, net = 0, fee = 0, ntl = 0;
  for (const t of bot.trades || []) {
    if (!t || !(Number(t.margin) > 0)) continue;
    n2 += 1;
    net += Number(t.pnl) || 0;
    fee += t.fee != null ? Number(t.fee) || 0 : cxFeeEst(bot.cfg, t);
    ntl += t.ntl != null ? Number(t.ntl) || 0 : (Number(t.margin) || 0) * (Number(t.lev) || 1);
  }
  return cxRow(n2, net, fee, ntl);
}
__name(cxView, "cxView");
function cxAdd(bot, tr) {
  const base = cxView(bot);
  const fee = tr.fee != null ? Number(tr.fee) || 0 : cxFeeEst(bot.cfg, tr);
  const ntl = tr.ntl != null ? Number(tr.ntl) || 0 : (Number(tr.margin) || 0) * (Number(tr.lev) || 1);
  const r = cxRow(base[0] + 1, base[1] + (Number(tr.pnl) || 0), base[2] + fee, base[3] + ntl);
  r.push(Number(bot.createdAt) || 0);
  bot.cx = r;
}
__name(cxAdd, "cxAdd");
function cxReset(bot) {
  bot.cx = [0, 0, 0, 0, Number(bot.createdAt) || 0];
}
__name(cxReset, "cxReset");
function maxTradesOf(bot) {
  return bot && bot.highlev ? HL_MAX_TRADES : MAX_TRADES;
}
__name(maxTradesOf, "maxTradesOf");
function maxLogsOf(bot) {
  return bot && bot.highlev ? HL_MAX_LOGS : MAX_LOGS;
}
__name(maxLogsOf, "maxLogsOf");
function statsAcc(a, trades, seedBase) {
  let n2 = a.n, wins = a.w, gp = a.gp, gl = a.gl, cum = a.cum, peak = a.peak, mdd = a.mdd;
  const sorted = trades.slice().sort((x, y) => x.exitTs - y.exitTs);
  for (const t of sorted) {
    if (t.pnl > 0) {
      wins += 1;
      gp += t.pnl;
    } else gl += Math.abs(t.pnl);
    cum += t.pnl;
    if (cum > peak) peak = cum;
    if (peak - cum > mdd) mdd = peak - cum;
  }
  n2 += sorted.length;
  const base = seedBase || (sorted.length ? Math.max(1e3, sorted[0].margin * 10) : 1);
  return {
    trades: n2,
    wins,
    losses: n2 - wins,
    winRate: n2 ? Math.round(wins / n2 * 1e3) / 10 : 0,
    pnl: Math.round(cum),
    pf: gl > 0 ? Math.round(gp / gl * 100) / 100 : gp > 0 ? 99 : 0,
    mdd: Math.round(mdd),
    mddPct: Math.round(mdd / base * 1e4) / 100,
    avgWin: wins ? Math.round(gp / wins) : 0,
    avgLoss: n2 - wins ? Math.round(gl / (n2 - wins)) : 0
  };
}
__name(statsAcc, "statsAcc");
function statsAll(bot) {
  if (!bot.acc) return statsOf(bot.trades, bot.seed);
  return statsAcc(accOf(bot), bot.trades, bot.seed);
}
__name(statsAll, "statsAll");
function accTag(bot) {
  if (!bot.acc) return tagStats(bot.trades);
  const a = accOf(bot);
  const reg = a.reg.map((r) => [r[0], r[1], r[2], r[3]]);
  const ses = a.ses.map((s) => [s[0], s[1]]);
  for (const t of bot.trades) {
    const ri = REG_KEYS.indexOf(t.mktRegime);
    if (ri >= 0) {
      reg[ri][0] += 1;
      if (t.pnl > 0) {
        reg[ri][1] += 1;
        reg[ri][3] += t.pnl;
      }
      reg[ri][2] += t.pnl;
    }
    const si = SES_KEYS.indexOf(t.session);
    if (si >= 0) {
      ses[si][0] += 1;
      if (t.pnl > 0) ses[si][1] += 1;
    }
  }
  return { reg: reg.map((r) => [r[0], r[1], Math.round(r[2]), Math.round(r[3])]), ses };
}
__name(accTag, "accTag");
function sideTag(bot) {
  const out = [[0, 0], [0, 0]];
  if (bot.acc) {
    const a = accOf(bot);
    for (const [i, k] of [[0, "long"], [1, "short"]]) {
      out[i][0] += a.side[k][0] || 0;
      out[i][1] += a.side[k][1] || 0;
    }
  }
  for (const t of bot.trades || []) {
    const i = t.side === "short" ? 1 : 0;
    out[i][0] += 1;
    if (t.pnl > 0) out[i][1] += 1;
  }
  return out;
}
__name(sideTag, "sideTag");
function statsGroup(acc, trades, seedBase) {
  if (!acc) return statsOf(trades, seedBase);
  const pnl = acc.pnl || 0;
  return statsAcc({ n: acc.n || 0, w: acc.w || 0, gp: acc.gp || 0, gl: acc.gl || 0, pnl, cum: pnl, peak: 0, mdd: 0 }, trades, seedBase);
}
__name(statsGroup, "statsGroup");
var regAcc = /* @__PURE__ */ __name((a) => a ? { n: a[0], w: a[1], pnl: a[2], gp: a[3], gl: Math.max(0, (a[3] || 0) - (a[2] || 0)) } : null, "regAcc");
var sesAcc = /* @__PURE__ */ __name((a) => a ? { n: a[0], w: a[1], pnl: 0, gp: 0, gl: 0 } : null, "sesAcc");
var sumAcc = /* @__PURE__ */ __name((a) => a ? { n: a[0], w: a[1], pnl: a[2], gp: a[3], gl: a[4] } : null, "sumAcc");
function weekStatsAll(bot, wi) {
  const live = bot.trades.filter((t) => t.weekIndex === wi);
  const a = bot.acc ? accOf(bot).wk[String(wi)] : null;
  if (!a) return statsOf(live, bot.seed);
  return statsGroup(sumAcc(a), live, bot.seed);
}
__name(weekStatsAll, "weekStatsAll");
function tagStats(trades) {
  const reg = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
  const ses = [[0, 0], [0, 0], [0, 0]];
  for (const t of trades || []) {
    const ri = REG_KEYS.indexOf(t.mktRegime);
    if (ri >= 0) {
      reg[ri][0] += 1;
      if (t.pnl > 0) {
        reg[ri][1] += 1;
        reg[ri][3] += t.pnl;
      }
      reg[ri][2] += t.pnl;
    }
    const si = SES_KEYS.indexOf(t.session);
    if (si >= 0) {
      ses[si][0] += 1;
      if (t.pnl > 0) ses[si][1] += 1;
    }
  }
  return {
    reg: reg.map((r) => [r[0], r[1], Math.round(r[2]), Math.round(r[3])]),
    ses
  };
}
__name(tagStats, "tagStats");
function regStatOf(a) {
  const tr = a && Number(a[0]) || 0, wins = a && Number(a[1]) || 0;
  const pnl = a && Number(a[2]) || 0, gp = a && Number(a[3]) || 0;
  const gl = gp - pnl;
  return {
    trades: tr,
    wins,
    winRate: tr ? Math.round(wins / tr * 1e3) / 10 : 0,
    pnl: Math.round(pnl),
    pf: gl > 0 ? Math.min(99, Math.round(gp / gl * 100) / 100) : gp > 0 ? 99 : 0
  };
}
__name(regStatOf, "regStatOf");
function sesStatOf(a) {
  const tr = a && Number(a[0]) || 0, wins = a && Number(a[1]) || 0;
  return { trades: tr, wins, winRate: tr ? Math.round(wins / tr * 1e3) / 10 : 0 };
}
__name(sesStatOf, "sesStatOf");
function gradeOf(bot, st, now) {
  const t = Number(now || Date.now());
  const aliveDays = Math.max(0, Math.floor((t - (Number(bot.createdAt) || t)) / 864e5));
  const elite = st.trades >= ELITE_MIN_TRADES && st.winRate >= ELITE_WIN && st.pf >= ELITE_PF && st.pnl > 0;
  const graduated = aliveDays >= GRAD_DAYS && !bot.bankrupt && st.trades >= GRAD_TRADES && st.pf >= GRAD_PF && st.mddPct <= GRAD_MDD;
  return { aliveDays, elite, graduated };
}
__name(gradeOf, "gradeOf");
var DEATH_LABEL = { highLevLoss: "\uACE0\uBC30 \uC190\uC2E4", counterTrend: "1h \uC5ED\uD589", lowVolChop: "\uC800\uAC70\uB798\uB7C9 \uD6A1\uBCF4", noSpikeGuard: "\uAE09\uBCC0 \uBBF8\uB300\uC751" };
var DEATH_KEYS = ["highLevLoss", "counterTrend", "lowVolChop", "noSpikeGuard"];
function emptyDeathNotes() {
  return {
    counts: { highLevLoss: 0, counterTrend: 0, lowVolChop: 0, noSpikeGuard: 0 },
    hour: { trades: [0, 0, 0, 0], wins: [0, 0, 0, 0] },
    rsi: { trades: [0, 0, 0, 0, 0, 0, 0], wins: [0, 0, 0, 0, 0, 0, 0] },
    bots: 0,
    trades: 0,
    at: 0,
    last: null
  };
}
__name(emptyDeathNotes, "emptyDeathNotes");
function classifyDeath(bot, kind) {
  const cfg = bot.cfg || {};
  const trades = bot.trades || [];
  const st = statsAll(bot);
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
    if (hour.trades[hb] != null) {
      hour.trades[hb]++;
      if (t.pnl > 0) hour.wins[hb]++;
    }
    if (rsi.trades[rb] != null) {
      rsi.trades[rb]++;
      if (t.pnl > 0) rsi.wins[rb]++;
    }
  }
  return { id: bot.id, n: bot.name, kind, gen: bot.gen || 1, lev: Number(cfg.lev) || 0, reasons, hour, rsi, trades: st.trades, winRate: st.winRate, pnl: st.pnl, at: Date.now() };
}
__name(classifyDeath, "classifyDeath");
function mergeDeath(notes, d) {
  const n2 = notes || emptyDeathNotes();
  if (!n2.counts) n2.counts = { highLevLoss: 0, counterTrend: 0, lowVolChop: 0, noSpikeGuard: 0 };
  for (const k of d.reasons || []) if (n2.counts[k] != null) n2.counts[k] += 1;
  for (let i = 0; i < 4; i++) {
    if (!n2.hour) n2.hour = { trades: [0, 0, 0, 0], wins: [0, 0, 0, 0] };
    n2.hour.trades[i] += d.hour.trades[i] || 0;
    n2.hour.wins[i] += d.hour.wins[i] || 0;
  }
  if (n2.rsi) for (let i = 0; i < 7; i++) {
    n2.rsi.trades[i] += d.rsi.trades[i] || 0;
    n2.rsi.wins[i] += d.rsi.wins[i] || 0;
  }
  n2.bots = (n2.bots || 0) + 1;
  n2.trades = (n2.trades || 0) + (d.trades || 0);
  n2.at = Date.now();
  n2.last = { id: d.id, n: d.n, reasons: d.reasons, kind: d.kind, at: d.at };
  return n2;
}
__name(mergeDeath, "mergeDeath");
function mergeDeathNotes(notes, list) {
  let n2 = notes || emptyDeathNotes();
  for (const d of list || []) n2 = mergeDeath(n2, d);
  return n2;
}
__name(mergeDeathNotes, "mergeDeathNotes");
function deathTop(notes, n2) {
  if (!notes || !notes.counts) return [];
  return DEATH_KEYS.map((k) => ({ key: k, label: DEATH_LABEL[k], count: notes.counts[k] || 0 })).filter((x) => x.count > 0).sort((a, b) => b.count - a.count).slice(0, n2 || 2);
}
__name(deathTop, "deathTop");
function deathWorst(notes, minSample) {
  if (!notes) return { hour: null, rsi: null };
  const pick = /* @__PURE__ */ __name((arr, labels) => {
    let worst = null;
    (arr ? arr.trades : []).forEach((t, i) => {
      if (t < (minSample || 3)) return;
      const wr = arr.wins[i] / t * 100;
      if (!worst || wr < worst.winRate) worst = { i, label: labels[i], trades: t, winRate: Math.round(wr * 10) / 10 };
    });
    return worst;
  }, "pick");
  return { hour: pick(notes.hour, HOUR_LABELS), rsi: pick(notes.rsi, RSI_LABELS) };
}
__name(deathWorst, "deathWorst");
function remediesReady(notes) {
  const trades = notes && notes.trades || 0;
  const bots = notes && notes.bots || 0;
  return { ready: trades >= DEATH_MIN_TRADES && bots >= DEATH_MIN_BOTS, trades, bots, needTrades: DEATH_MIN_TRADES, needBots: DEATH_MIN_BOTS };
}
__name(remediesReady, "remediesReady");
var REMEDY_STEPS = [
  { key: "counterTrend", label: "1h \uC5ED\uD589 \uD544\uD130 ON" },
  { key: "adx", label: "ADX\u224822 \uCD94\uC138 \uAC15\uB3C4" },
  { key: "noSpikeGuard", label: "\uAE09\uBCC0\uCEF7 ON" },
  { key: "lowVolChop", label: "\uAC70\uB798\uB7C9 1.5x" },
  { key: "highLevLoss", label: "\uB808\uBC84 5x\xB7\uBE44\uC911 15% \uC0C1\uD55C" },
  { key: "guards", label: "\uCDE8\uC57D \uC2DC\uAC04\uB300/RSI \uCC28\uB2E8" }
];
var REMEDY_LADDER = REMEDY_STEPS.map((s) => s.key);
var REMEDY_STAGE_MAX = REMEDY_STEPS.length;
function applyRemedies(cfg, filters, notes, opt) {
  const gate = remediesReady(notes);
  const stage = opt && Number(opt.stage) > 0 ? Math.min(REMEDY_STAGE_MAX, Math.floor(Number(opt.stage))) : 0;
  const rank = deathTop(notes, 4).slice().sort((a, b) => (Number(b.count) || 0) - (Number(a.count) || 0));
  const top = stage ? rank.slice(0, Math.min(stage, 4)) : deathTop(notes, 2);
  const fixes = [];
  const f = filters ? JSON.parse(JSON.stringify(filters)) : DEF_FILTERS();
  if (!gate.ready) {
    return {
      cfg,
      filters: f,
      fixes,
      top,
      deferred: true,
      gate,
      stage,
      line: `\uC624\uB2F5 \uB370\uC774\uD130 \uCD95\uC801 \uC911 (${gate.trades}/${DEATH_MIN_TRADES}\uAC74 \xB7 \uD45C\uBCF8 \uBD80\uC871\uC73C\uB85C \uBCF4\uC644 \uBCF4\uB958)`
    };
  }
  const steps = stage ? REMEDY_STEPS.slice(0, stage) : top.map((t) => ({ key: t.key, label: t.label }));
  for (const s of steps) {
    if (s.key === "highLevLoss") {
      if (Number(cfg.lev) > 5) {
        cfg.lev = 5;
        fixes.push(`\uB808\uBC84\uB9AC\uC9C0 \uC0C1\uD55C 5x`);
      }
      if (Number(cfg.marginPct) > 15) {
        cfg.marginPct = 15;
        fixes.push(`\uBE44\uC911 15% \uC774\uD558`);
      }
    } else if (s.key === "counterTrend") {
      if (!cfg.htfFilter) {
        cfg.htfFilter = true;
        fixes.push(`1h \uC5ED\uD589 \uD544\uD130 ON`);
      }
    } else if (s.key === "adx") {
      if (!(Number(cfg.adxMin) > 0)) {
        cfg.adxMin = 22;
        fixes.push(`ADX\u226522`);
      }
    } else if (s.key === "lowVolChop") {
      if (Number(cfg.volMin) < 1.5) {
        cfg.volMin = 1.5;
        fixes.push(`\uAC70\uB798\uB7C9 1.5x`);
      }
    } else if (s.key === "noSpikeGuard") {
      if (!cfg.spikeGuard) {
        cfg.spikeGuard = true;
        fixes.push(`\uAE09\uBCC0\uCEF7 ON`);
      }
    } else if (s.key === "guards") {
      const worst = deathWorst(notes, DEATH_BUCKET_MIN);
      if (worst.hour && !f.hours[worst.hour.i]) {
        f.hours[worst.hour.i] = true;
        fixes.push(`\uC2DC\uAC04\uB300 ${worst.hour.label} \uCC28\uB2E8`);
      }
      if (worst.rsi && !f.rsi[worst.rsi.i]) {
        f.rsi[worst.rsi.i] = true;
        fixes.push(`RSI ${worst.rsi.label} \uCC28\uB2E8`);
      }
    }
  }
  if (!stage) {
    const worst = deathWorst(notes, DEATH_BUCKET_MIN);
    if (worst.hour && !f.hours[worst.hour.i]) {
      f.hours[worst.hour.i] = true;
      fixes.push(`\uC2DC\uAC04\uB300 ${worst.hour.label} \uCC28\uB2E8`);
    }
    if (worst.rsi && !f.rsi[worst.rsi.i]) {
      f.rsi[worst.rsi.i] = true;
      fixes.push(`RSI ${worst.rsi.label} \uCC28\uB2E8`);
    }
  }
  const topText = top.map((t) => `${t.label} ${t.count}`).join(" \xB7 ");
  return {
    cfg,
    filters: f,
    fixes,
    top,
    deferred: false,
    gate,
    stage,
    line: `\uC8FC\uC694 \uD0C8\uB77D \uC6D0\uC778 ${topText || "-"} \u2192 G+1 \uC790\uB3D9 \uBCF4\uC644${stage ? ` (${stage}\uB2E8\uACC4/${REMEDY_STAGE_MAX})` : ""}: ${fixes.join(" \xB7 ") || "\uC5C6\uC74C"}`
  };
}
__name(applyRemedies, "applyRemedies");
var WEEK_MS = 24 * 3600 * 1e3;
function evolveWeek(bot, weekTrades, now) {
  if (bot.cfg.autoEvolve === false) {
    log(bot, "week", "\u{1F9E0} \uC8FC\uCC28 \uC790\uB3D9 \uC9C4\uD654: OFF \uC0C1\uD0DC\uB77C \uAC74\uB108\uB700");
    return [];
  }
  if (weekTrades.length < 10) {
    log(bot, "week", `\u{1F9E0} \uC8FC\uCC28 \uC790\uB3D9 \uC9C4\uD654 \uB300\uAE30 \xB7 \uC774\uBC88 \uC8FC \uAC70\uB798 ${weekTrades.length}\uAC74 (10\uAC74 \uC774\uC0C1\uBD80\uD130 \uD559\uC2B5)`);
    return [];
  }
  if (!bot.filters) bot.filters = DEF_FILTERS();
  const worstOf = /* @__PURE__ */ __name((groups) => {
    let worst = null;
    groups.forEach((g, i) => {
      if (g.trades < 5) return;
      if (!(g.winRate < 35 && g.pf < 1)) return;
      if (!worst || g.winRate < worst.winRate || g.winRate === worst.winRate && g.pnl < worst.pnl) {
        worst = { i, label: g.label, trades: g.trades, winRate: g.winRate, pf: g.pf, pnl: g.pnl };
      }
    });
    return worst;
  }, "worstOf");
  const applied = [];
  const wh = worstOf(groupStats(weekTrades, (t) => hourBucket(t.entryTs), HOUR_LABELS));
  if (wh && !bot.filters.hours[wh.i]) {
    bot.filters.hours[wh.i] = true;
    applied.push(`\uC2DC\uAC04\uB300 ${wh.label}`);
  }
  const wr = worstOf(groupStats(weekTrades, (t) => rsiBucket(t.rsiAtEntry), RSI_LABELS));
  if (wr && !bot.filters.rsi[wr.i]) {
    bot.filters.rsi[wr.i] = true;
    applied.push(`RSI ${wr.label}`);
  }
  if (applied.length) {
    log(bot, "week", `\u{1F9E0} \uC8FC\uCC28 \uC790\uB3D9 \uC9C4\uD654: ${applied.join(" \xB7 ")} \uCC28\uB2E8 \uC801\uC6A9`, { applied });
  } else {
    log(bot, "week", `\u{1F9E0} \uC8FC\uCC28 \uC790\uB3D9 \uC9C4\uD654: \uCC28\uB2E8\uD560 \uD328\uBC30 \uAD6C\uAC04 \uC5C6\uC74C (${weekTrades.length}\uAC74 \uAC80\uC0AC)`);
  }
  return applied;
}
__name(evolveWeek, "evolveWeek");
function closeWeek(bot, now, reason) {
  const wi = bot.weekIndex;
  const cur = bot.weeks.find((w) => w.i === wi && !w.closed);
  const wSt = weekStatsAll(bot, wi);
  if (cur) {
    cur.endTs = now;
    cur.closed = true;
    cur.st = wSt;
  }
  if (bot.acc && bot.acc.wk && bot.acc.wk[String(wi)]) delete bot.acc.wk[String(wi)];
  const weekTrades = bot.trades.filter((t) => t.weekIndex === wi);
  let applied = [];
  try {
    applied = evolveWeek(bot, weekTrades, now);
  } catch (_) {
  }
  bot.weekIndex = wi + 1;
  bot.weekStartTs = now;
  bot.weeks.push({ i: bot.weekIndex, startTs: now, endTs: null, closed: false });
  return { closedWeek: wi, applied, reviewed: weekTrades.length };
}
__name(closeWeek, "closeWeek");
function rollWeeks(bot, now) {
  let guard = 0;
  while (now - bot.weekStartTs >= WEEK_MS && guard++ < 10) {
    const r = closeWeek(bot, now);
    log(bot, "week", `24\uC2DC\uAC04 \uC8FC\uAE30 \uC790\uB3D9 \uB9C8\uAC10 \u2192 W${bot.weekIndex} \uC2DC\uC791`);
    if (r.applied.length) log(bot, "week", `W${r.closedWeek} \uC9C4\uD654 \uD544\uD130 \uC720\uC9C0 \uC911 \xB7 \uC0C1\uB2E8 \uC870\uAC74\uBCC4 \uC2B9\uB960\uD45C\uC5D0\uC11C \uD574\uC81C\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4`);
  }
  if (bot.weeks.length > 60) bot.weeks = bot.weeks.slice(-60);
}
__name(rollWeeks, "rollWeeks");
var IDLE_BASE_TS = 0;
function setIdleBase(ts) {
  IDLE_BASE_TS = Number(ts) || 0;
}
__name(setIdleBase, "setIdleBase");
function lastActTsOf(bot, base) {
  if (!bot) return 0;
  let t = Math.max(
    Number(bot.lastTradeTs) || 0,
    Number(bot.lastExit && bot.lastExit.long) || 0,
    Number(bot.lastExit && bot.lastExit.short) || 0,
    Number(bot.createdAt) || 0
  );
  const trs = Array.isArray(bot.trades) ? bot.trades : [];
  for (let i = trs.length - 1; i >= 0 && i >= trs.length - 6; i--) {
    const tr = trs[i] || {};
    t = Math.max(t, Number(tr.exitTs) || 0, Number(tr.entryTs) || 0);
  }
  return Math.max(t, Number(base) || 0);
}
__name(lastActTsOf, "lastActTsOf");
function idleBaseFor(o) {
  return o && o.idleBase != null ? Number(o.idleBase) || 0 : Number(IDLE_BASE_TS) || 0;
}
__name(idleBaseFor, "idleBaseFor");
function idleMinOf(bot, now, base) {
  return Math.max(0, Math.floor((now - lastActTsOf(bot, base)) / 6e4));
}
__name(idleMinOf, "idleMinOf");
function isUserBot(x) {
  return !!x && !isHighLev(x) && x.tag !== "league";
}
__name(isUserBot, "isUserBot");
function idleRelaxSkipReason(bot, now, price2, base) {
  if (!bot) return "none";
  if (bot.bankrupt) return "bankrupt";
  if (bot.enabled === false) return "off";
  if (bot.pos) return "pos";
  if (isUserBot(bot)) return "user";
  if (isSq(bot)) return "sq";
  if (isBeast(bot)) return "beast";
  if (Number(price2) > 0 && equityOf(bot, price2) >= IDLE_ACE_EQ) return "ace";
  return null;
}
__name(idleRelaxSkipReason, "idleRelaxSkipReason");
function idleSkipReason(bot, now, price2, base) {
  const r = idleRelaxSkipReason(bot, now, price2, base);
  if (r) return r;
  if (isWrongTest(bot)) return "wrongtest";
  return null;
}
__name(idleSkipReason, "idleSkipReason");
function idleRelaxMinOf(bot) {
  return isWrongTest(bot) ? IDLE_RELAX_WT_MIN : IDLE_RELAX_MIN;
}
__name(idleRelaxMinOf, "idleRelaxMinOf");
function idleRelaxCfg(cfg) {
  const c = cfg || {};
  const num2 = /* @__PURE__ */ __name((v, d) => isFinite(Number(v)) ? Number(v) : d, "num");
  const clamp = /* @__PURE__ */ __name((v) => Math.max(0, Math.min(100, v)), "clamp");
  const vm = num2(c.volMin, 0);
  return {
    volMin: vm <= 0 ? 0 : Math.min(vm, Math.max(IDLE_VOL_FLOOR, Math.round(vm * 50) / 100)),
    // 0(무제한)은 그대로, 절반이 더 낮을 때만 낮춘다
    rsiLongMin: clamp(num2(c.rsiLongMin, 35) - IDLE_RSI_PAD),
    rsiLongMax: clamp(num2(c.rsiLongMax, 48) + IDLE_RSI_PAD),
    rsiShortMin: clamp(num2(c.rsiShortMin, 52) - IDLE_RSI_PAD),
    rsiShortMax: clamp(num2(c.rsiShortMax, 65) + IDLE_RSI_PAD),
    rangeRsiLo: clamp(num2(c.rangeRsiLo == null ? 35 : c.rangeRsiLo, 35) + IDLE_RSI_PAD),
    rangeRsiHi: clamp(num2(c.rangeRsiHi == null ? 65 : c.rangeRsiHi, 65) - IDLE_RSI_PAD),
    adxMin: Math.max(0, num2(c.adxMin, 0) - IDLE_ADX_DROP)
  };
}
__name(idleRelaxCfg, "idleRelaxCfg");
function runBot(bot, now, ind, opt, evs) {
  const o = opt || {};
  const price2 = ind.price;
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
    bot.dayKey = dk;
    bot.dayPnl = 0;
    bot.dayStop = false;
    bot.dayStartEquity = equityOf(bot, price2);
  }
  rollWeeks(bot, now);
  if (!bot.bankrupt && isHighLev(bot) && !isBeast(bot)) {
    const eqHl = equityOf(bot, price2);
    const stHl = statsAll(bot);
    const nHl = (Number(stHl.wins) || 0) + (Number(stHl.losses) || 0);
    const hlReason = eqHl <= HL_EVICT_EQ ? "hl_30m" : nHl >= HL_EVICT_TRADES && (Number(stHl.winRate) || 0) < HL_EVICT_WIN && eqHl < bot.seed ? "hl_low_wr" : null;
    if (hlReason) {
      if (bot.pos) finishTrade(bot, now, price2, "BANKRUPT", ev);
      bot.bankrupt = true;
      bot.bankruptAt = now;
      bot.enabled = false;
      bot.evictReason = hlReason;
      const eqEnd = equityOf(bot, price2);
      bot.lastEquity = eqEnd;
      const why = hlReason === "hl_30m" ? `\uCD1D \uC790\uC0B0 ${fmt(eqEnd)}\uC6D0 \u2264 3,000\uB9CC \uC6D0` : `${nHl}\uC804 \uC2B9\uB960 ${(Number(stHl.winRate) || 0).toFixed(1)}% < ${HL_EVICT_WIN}% \xB7 \uC801\uC790 ${fmt(stHl.pnl)}\uC6D0`;
      log(bot, "risk", `\u{1F480} \uACE0\uBC30 \uACE0\uC18D \uD1F4\uCD9C(${hlReason}) \xB7 ${why} \xB7 \uC0C8 1\uC5B5 \uC6D0 \uACE0\uBC30 \uC2E0\uC778\uC744 \uAC19\uC740 \uC2AC\uB86F\uC5D0 \uC989\uC2DC \uD22C\uC785`, { bankrupt: true, reason: hlReason });
      bot.death = classifyDeath(bot, "bankrupt");
      bot.death.primary = hlReason;
      bot.deathLogged = false;
      ev.push({ ts: now, id: bot.id, n: bot.name, type: "bankrupt", reason: hlReason, px: Math.round(price2 * 100) / 100, eq: Math.round(eqEnd), ret: Math.round((eqEnd - bot.seed) / bot.seed * 1e4) / 100, msg: `\uACE0\uBC30 \uACE0\uC18D \uD1F4\uCD9C(${hlReason}) \xB7 ${why}` });
      bot.lastRunTs = now;
      bot.equity = eqEnd;
      return { decision: `\uACE0\uBC30 \uACE0\uC18D \uD1F4\uCD9C(${hlReason})`, posOnly: !!o.posOnly };
    }
  }
  if (!bot.bankrupt && isBeast(bot)) {
    const eqB = equityOf(bot, price2);
    if (eqB <= BEAST_EVICT_EQ) {
      if (bot.pos) finishTrade(bot, now, price2, "BANKRUPT", ev);
      bot.bankrupt = true;
      bot.bankruptAt = now;
      bot.enabled = false;
      bot.evictReason = "beast_1e7";
      const eqB2 = equityOf(bot, price2);
      bot.lastEquity = eqB2;
      bot.death = null;
      bot.deathLogged = true;
      log(bot, "risk", `\u{1F981} \uC57C\uC218 \uD1F4\uCD9C \xB7 \uCD1D\uC790\uC0B0 ${fmt(eqB2)}\uC6D0 \u2264 1,000\uB9CC \uC6D0 \xB7 \uC218\uC775\uB960\xB7PF \uC0C1\uC704 \uBD07\uC744 \uBD80\uBAA8\uB85C \uC0C8 \uC57C\uC218 \uD6C4\uACC4\uC790 \uD22C\uC785`, { bankrupt: true, reason: "beast_1e7" });
      ev.push({ ts: now, id: bot.id, n: bot.name, type: "bankrupt", reason: "beast_1e7", px: Math.round(price2 * 100) / 100, eq: Math.round(eqB2), ret: Math.round((eqB2 - bot.seed) / bot.seed * 1e4) / 100, msg: `\uC57C\uC218 \uD1F4\uCD9C \xB7 ${fmt(eqB2)}\uC6D0` });
      bot.lastRunTs = now;
      bot.equity = eqB2;
      return { decision: "\uC57C\uC218 1,000\uB9CC \uC6D0 \uBBF8\uB9CC \uD1F4\uCD9C", posOnly: !!o.posOnly };
    }
  }
  if (!bot.bankrupt && bot.seed === DEF_SEED && !isBeast(bot)) {
    const eqNow = equityOf(bot, price2);
    if (eqNow <= BANKRUPT_EQ) {
      if (bot.pos) finishTrade(bot, now, price2, "BANKRUPT", ev);
      bot.bankrupt = true;
      bot.bankruptAt = now;
      bot.enabled = false;
      const eqEnd = equityOf(bot, price2);
      log(bot, "risk", `\u{1F480} \uD1F4\uCD9C \xB7 \uCD1D \uC790\uC0B0 ${fmt(eqEnd)}\uC6D0 \u2264 1,500\uB9CC \uC6D0 \xB7 \uC0C1\uC704\uAD8C \uBCC0\uC8FC \uC2E0\uC778\uC744 \uAC19\uC740 \uC2AC\uB86F\uC5D0 \uC989\uC2DC \uD22C\uC785`, { bankrupt: true });
      bot.death = classifyDeath(bot, "bankrupt");
      bot.deathLogged = false;
      ev.push({ ts: now, id: bot.id, n: bot.name, type: "bankrupt", px: Math.round(price2 * 100) / 100, eq: Math.round(eqEnd), ret: Math.round((eqEnd - bot.seed) / bot.seed * 1e4) / 100, msg: `1,500\uB9CC \uC6D0 \uBBF8\uB9CC \uD1F4\uCD9C \xB7 ${fmt(eqEnd)}\uC6D0` });
      bot.lastRunTs = now;
      bot.equity = eqEnd;
      return { decision: "1,500\uB9CC \uC6D0 \uBBF8\uB9CC \uD1F4\uCD9C", posOnly: !!o.posOnly };
    }
  }
  if (!bot.bankrupt && !o.posOnly && Number(price2) > 0) {
    const idleBase = idleBaseFor(o);
    if (!idleSkipReason(bot, now, price2, idleBase)) {
      const im = idleMinOf(bot, now, idleBase);
      bot.idleMin = im;
      if (im >= IDLE_EVICT_MIN) {
        const eqIdle = equityOf(bot, price2);
        const hh = Math.floor(im / 60), mm = im % 60;
        bot.bankrupt = true;
        bot.bankruptAt = now;
        bot.enabled = false;
        bot.evictReason = "idle_8h";
        bot.idleRelax = false;
        bot.idleMin = im;
        bot.lastEquity = eqIdle;
        bot.death = null;
        bot.deathLogged = true;
        log(bot, "risk", `\u{1F4A4} 8\uC2DC\uAC04 \uBB34\uAC70\uB798 \uD1F4\uCD9C(idle_8h) \xB7 ${hh}\uC2DC\uAC04 ${mm}\uBD84\uC9F8 \uB9E4\uB9E4 \uC5C6\uC74C \xB7 \uCD1D\uC790\uC0B0 ${fmt(eqIdle)}\uC6D0 \xB7 \uAC19\uC740 \uC2AC\uB86F\uC5D0 \uC7A5\uC138 \uB9DE\uB294 \uC2E0\uC778 \uC790\uB3D9 \uAD50\uCCB4`, { bankrupt: true, reason: "idle_8h" });
        ev.push({ ts: now, id: bot.id, n: bot.name, type: "bankrupt", reason: "idle_8h", px: Math.round(price2 * 100) / 100, eq: Math.round(eqIdle), ret: Math.round((eqIdle - bot.seed) / bot.seed * 1e4) / 100, msg: `8\uC2DC\uAC04 \uBB34\uAC70\uB798(idle_8h) \xB7 ${hh}\uC2DC\uAC04 ${mm}\uBD84 \xB7 ${fmt(eqIdle)}\uC6D0` });
        bot.lastRunTs = now;
        bot.equity = eqIdle;
        return { decision: "8\uC2DC\uAC04 \uBB34\uAC70\uB798 \uD1F4\uCD9C", posOnly: !!o.posOnly, idleEvicted: true };
      }
    }
  }
  if (bot.pos && (isBeast(bot) || bot.pos.beast)) {
    beastManage(bot, now, ind, ev);
  } else if (bot.pos) {
    const p = bot.pos;
    let movePct = (price2 - p.entryPx) / p.entryPx * 100 * dirOf(p.side);
    if (!isFinite(Number(p.peakPct))) p.peakPct = 0;
    p.peakPct = Math.max(Number(p.peakPct) || 0, movePct);
    if (Array.isArray(p.legPlan) && p.legPlan.length && !o.posOnly) {
      const am = p.allocMode && ALLOC[p.allocMode] ? p.allocMode : null;
      const kind = am ? ALLOC[am].kind : "one";
      const step = Number(p.legs) || 1;
      let hit = false, why = "";
      if (kind === "avg") {
        hit = movePct <= -LEG_AVG_STEP * step + 1e-6;
        why = `\uD3C9\uB2E8 \uB300\uBE44 ${movePct.toFixed(2)}% (\uAE30\uC900 -${(LEG_AVG_STEP * step).toFixed(2)}%)`;
      } else if (kind === "pyr") {
        const base = Number(p.firstPx) || p.entryPx;
        const run = (price2 - base) / base * 100 * dirOf(p.side);
        hit = run >= LEG_PYR_STEP * step;
        why = `1\uCC28\uAC00 \uB300\uBE44 \uC218\uC775 ${run.toFixed(2)}% (\uAE30\uC900 +${(LEG_PYR_STEP * step).toFixed(2)}%)`;
      } else if (kind === "confirm") {
        const wait = Number(p.legWaitMin) || LEG_CONFIRM_MIN;
        const held = (now - p.openedTs) / 6e4;
        const trendKeep = trend !== "flat" && trend === (p.emaTrend || trend);
        hit = held >= wait && (movePct > 0 || trendKeep);
        why = `${Math.round(held)}\uBD84 \uACBD\uACFC \xB7 \uC218\uC775 ${movePct.toFixed(2)}%${trendKeep ? " \xB7 \uCD94\uC138 \uC720\uC9C0" : ""}`;
      }
      if (hit) {
        const amt = p.legPlan.shift();
        const added = addLeg(bot, price2, amt, now, ev);
        if (added > 0) {
          movePct = (price2 - p.entryPx) / p.entryPx * 100 * dirOf(p.side);
          p.peakPct = Math.max(Number(p.peakPct) || 0, movePct);
          if (ev) ev.push({ ts: now, id: bot.id, n: bot.name, type: "entry", side: p.side, px: Math.round(price2 * 100) / 100, lev: p.lev, leg: p.legs, msg: `${ALLOC[am] ? ALLOC[am].label : "\uBD84\uD560"} ${p.legs}\uCC28 \xB7 ${why}` });
        } else p.legPlan.unshift(amt);
      }
    }
    const t1 = p.t1 != null ? p.t1 : cfg.tp1;
    const t2 = p.t2 != null ? p.t2 : cfg.tp2;
    if (!p.tp1Done && movePct >= t1) {
      const t1f = (() => {
        const f = Number(p.tp1Frac);
        return isFinite(f) && f > 0 ? Math.min(1, f) : 0.5;
      })();
      if (t1f >= 1) {
        const trFull = finishTrade(bot, now, price2, "TP1", ev);
        if (trFull) log(bot, "exit", `TP1 +${t1}% \uB3C4\uB2EC \xB7 100% \uC804\uB7C9 \uC775\uC808 @ ${fmt(price2)} \xB7 ${trFull.pnl >= 0 ? "+" : ""}${fmt(trFull.pnl)}\uC6D0`, { reason: "TP1" });
        ev.push({ ts: now, id: bot.id, n: bot.name, type: "tp1", side: p.side, px: Math.round(price2 * 100) / 100, ret: Math.round((price2 - p.entryPx) / p.entryPx * 100 * dirOf(p.side) * cfg.lev * 100) / 100 });
      } else {
        closePortion(bot, price2, t1f);
        p.tp1Done = true;
        p.slPx = p.entryPx * (1 + dirOf(p.side) * (Number(p.beBuf) || 0) / 100);
        log(bot, "exit", `TP1 +${t1}% \uB3C4\uB2EC \xB7 ${Math.round(t1f * 100)}% \uBD80\uBD84\uC775\uC808 @ ${fmt(price2)} \xB7 \uB0A8\uC740 ${Math.round((1 - t1f) * 100)}% SL\uC744 \uBCF8\uC808\uB85C \uC774\uB3D9`, { reason: "TP1" });
        ev.push({ ts: now, id: bot.id, n: bot.name, type: "tp1", side: p.side, px: Math.round(price2 * 100) / 100, ret: Math.round((price2 - p.entryPx) / p.entryPx * 100 * dirOf(p.side) * cfg.lev * 100) / 100 });
      }
    }
    const trailPct = Number(p.trailPct) || Number(cfg.trailPct) || 0;
    const trailAct = Math.min(1, t1);
    const trailHit = trailPct > 0 && p.peakPct >= trailAct && p.peakPct - movePct >= trailPct;
    if (bot.pos && movePct >= t2) finishTrade(bot, now, price2, "TP2", ev);
    else if (bot.pos && trailHit) {
      const tr = finishTrade(bot, now, price2, "TRAIL", ev);
      if (tr) log(bot, "risk", `\u{1F3AF} \uD2B8\uB808\uC77C\uB9C1 \uC2A4\uD0D1 \uBC1C\uB3D9 \xB7 \uCD5C\uACE0 +${p.peakPct.toFixed(2)}% \u2192 +${movePct.toFixed(2)}% \uB418\uB3CC\uB9BC ${(p.peakPct - movePct).toFixed(2)}% (\uAE30\uC900 ${trailPct}%)`, { reason: "TRAIL" });
    } else if (bot.pos) {
      const lqPx = liqPriceOf(p);
      const lqHit = lqPx && (dirOf(p.side) > 0 ? price2 <= lqPx : price2 >= lqPx);
      if (lqHit) liquidatePosition(bot, now, lqPx, ev);
      else {
        const slHit = dirOf(p.side) > 0 ? price2 <= p.slPx : price2 >= p.slPx;
        if (slHit) finishTrade(bot, now, p.slPx, p.tp1Done ? "BE" : "SL", ev);
      }
    }
  }
  const newCandle = !o.posOnly && bot.lastCandleTs !== ind.candleTs;
  if (newCandle) bot.lastCandleTs = ind.candleTs;
  const evalEntry = !o.posOnly;
  let decision = null;
  if (evalEntry && !bot.pos && !bot.bankrupt) {
    const hb = hourBucket(now), rb = rsiBucket(ind.rsi);
    const mode = pickMode(cfg, ind);
    const idleBase = idleBaseFor(o);
    const idleMin = idleMinOf(bot, now, idleBase);
    bot.idleMin = idleMin;
    const relaxMin = idleRelaxMinOf(bot);
    const rlx = !idleRelaxSkipReason(bot, now, price2, idleBase) && idleMin >= relaxMin ? idleRelaxCfg(cfg) : null;
    if (rlx && !bot.idleRelax) {
      bot.idleRelax = true;
      bot.idleRelaxAt = now;
      log(bot, "info", `\u{1F4A4} ${isWrongTest(bot) ? "2\uC2DC\uAC04" : "4\uC2DC\uAC04"} \uBB34\uAC70\uB798 \u2192 \uC9C4\uC785 \uD544\uD130 1\uB2E8\uACC4 \uC644\uD654 \xB7 ${Math.floor(idleMin / 60)}\uC2DC\uAC04 ${idleMin % 60}\uBD84\uC9F8 \uBB34\uAC70\uB798 \xB7 volMin ${Number(cfg.volMin) || 0}\u2192${rlx.volMin}x \xB7 RSI \uB871 ${rlx.rsiLongMin}~${rlx.rsiLongMax} / \uC20F ${rlx.rsiShortMin}~${rlx.rsiShortMax} \xB7 1h\uC5ED\uD589 ${cfg.htfFilter ? "OFF" : "-"} \xB7 ADX ${Number(cfg.adxMin) || 0}\u2192${rlx.adxMin} \xB7 \uCCAB \uCCB4\uACB0 \uC2DC \uC6D0\uB798 \uC870\uAC74\uC73C\uB85C \uBCF5\uADC0`);
    } else if (!rlx && bot.idleRelax) {
      bot.idleRelax = false;
      bot.idleRelaxAt = 0;
      log(bot, "config", `\u267B\uFE0F \uBB34\uAC70\uB798 \uC644\uD654 \uD574\uC81C \xB7 \uBCF4\uD638 \uB300\uC0C1 \uBCF5\uADC0(\uC218\uC775\uAD8C\xB7\uD3EC\uC9C0\uC158\xB7\uC218\uB3D9 \uBCC0\uACBD) \u2192 \uC6D0\uB798 \uC9C4\uC785 \uD544\uD130\uB85C \uB3D9\uC791`);
    }
    const volMinUse = rlx ? rlx.volMin : cfg.volMin;
    const volNeed = mode === "range" ? Math.min(volMinUse, 0.8) : volMinUse;
    const wtFloor = cfg.wtCut ? Math.max(WT_VOL_MIN, Number(cfg.volMin) || 0) : WT_VOL_MIN;
    const wtVolNeed = cfg.wtCut ? rlx ? Math.min(wtFloor, rlx.volMin) : wtFloor : WT_VOL_MIN;
    const eRsiLMin = rlx ? rlx.rsiLongMin : cfg.rsiLongMin;
    const eRsiLMax = rlx ? rlx.rsiLongMax : cfg.rsiLongMax;
    const eRsiSMin = rlx ? rlx.rsiShortMin : cfg.rsiShortMin;
    const eRsiSMax = rlx ? rlx.rsiShortMax : cfg.rsiShortMax;
    const eAdxMin = rlx ? rlx.adxMin : cfg.adxMin;
    const eHtf = rlx ? false : cfg.htfFilter;
    let want = null;
    let nrBreak = false;
    if (cfg.wtCut) {
      want = wtSignal(cfg, ind, trend, price2, rlx);
    } else if (cfg.beastSetup) {
      want = beastSignal(cfg, ind, trend, price2);
    } else if (cfg.sqSetup) {
      want = sqSignal(cfg, ind, trend, price2);
    } else if (mode === "range") {
      const bl = ind.bbLower, bu = ind.bbUpper;
      const loRsi = rlx ? rlx.rangeRsiLo : cfg.rangeRsiLo == null ? 35 : Number(cfg.rangeRsiLo);
      const hiRsi = rlx ? rlx.rangeRsiHi : cfg.rangeRsiHi == null ? 65 : Number(cfg.rangeRsiHi);
      const tol = (cfg.bbTolPct == null ? 0.1 : Number(cfg.bbTolPct)) / 100;
      if (ind.rsi <= loRsi && bl && price2 <= bl * (1 + tol) && ind.volRatio >= volNeed) want = "long";
      else if (ind.rsi >= hiRsi && bu && price2 >= bu * (1 - tol) && ind.volRatio >= volNeed) want = "short";
    } else if (cfg.noRsi) {
      if (trend === "up" && ind.volRatio >= volNeed) want = "long";
      else if (trend === "down" && ind.volRatio >= volNeed) want = "short";
      nrBreak = want === "long" ? ind.rsi > NO_RSI_HOT : want === "short" ? ind.rsi < NO_RSI_COLD : false;
    } else {
      if (trend === "up" && ind.rsi >= eRsiLMin && ind.rsi <= eRsiLMax && ind.volRatio >= volNeed) want = "long";
      else if (trend === "down" && ind.rsi >= eRsiSMin && ind.rsi <= eRsiSMax && ind.volRatio >= volNeed) want = "short";
    }
    let sweepEntry = false;
    if (cfg.sweepMode && ind.sweep) {
      if (!want) {
        want = ind.sweep;
        sweepEntry = true;
      } else if (want === ind.sweep) sweepEntry = true;
    }
    if (Number(cfg.invertSignal) > 0 && want) {
      want = want === "long" ? "short" : "long";
      if (cfg.noRsi) nrBreak = want === "long" ? ind.rsi > NO_RSI_HOT : ind.rsi < NO_RSI_COLD;
    }
    const fdr = ind.fundingRate != null ? Number(ind.fundingRate) : 0;
    const sqBlock = cfg.sqSetup && want ? sqGate(bot, ind, want, now) : null;
    const beastBlock = cfg.beastSetup && want ? beastGate(bot, ind, want, now, o) : null;
    if (!want) {
      decision = "\uC870\uAC74 \uBBF8\uCDA9\uC871";
      if (newCandle) log(bot, "candle", `${hhmm(ind.candleTime)} \uBD09 \xB7 ${mode === "range" ? "\u2696\uFE0F\uD6A1\uBCF4" : "\u{1F525}\uCD94\uC138"} \xB7 RSI ${ind.rsi.toFixed(1)} \xB7 vol ${ind.volRatio.toFixed(2)}x \u2192 \uBBF8\uCDA9\uC871${cfg.noRsi ? " (\uC21C\uC218\uB3CC\uD30C)" : ""}`);
    } else if (beastBlock) {
      decision = "\uC57C\uC218 \uCC28\uB2E8";
      log(bot, "filter", `\u{1F981} ${beastBlock} \u2192 ${want === "long" ? "\uB871" : "\uC20F"} \uC9C4\uC785 \uBCF4\uB958`, { side: want });
    } else if (sqBlock) {
      decision = "S\uC870 \uCC28\uB2E8";
      log(bot, "filter", `\u{1F6E1} ${sqBlock} \u2192 ${want === "long" ? "\uB871" : "\uC20F"} \uC9C4\uC785 \uBCF4\uB958`, { side: want });
    } else if (nrBreak) {
      decision = "RSI \uADF9\uB2E8";
      log(bot, "filter", `\u{1F513} \uC21C\uC218\uB3CC\uD30C \uC548\uC804 \uBE0C\uB808\uC774\uD06C \xB7 RSI ${ind.rsi.toFixed(1)} ${want === "long" ? `> ${NO_RSI_HOT}` : `< ${NO_RSI_COLD}`} \uADF9\uB2E8 \uACFC\uC5F4/\uACFC\uB0C9 \u2192 ${want === "long" ? "\uB871" : "\uC20F"} \uC9C4\uC785 \uBCF4\uB958`, { side: want });
    } else if (cfg.wtCut && ind.volRatio < wtVolNeed) {
      decision = "\uC624\uB2F5\uCEF7 \uAC70\uB798\uB7C9";
      log(bot, "filter", `\u{1F9EA} \uC624\uB2F5\uCEF7 \xB7 \uAC70\uB798\uB7C9 ${ind.volRatio.toFixed(2)}x < ${wtVolNeed}x \u2192 ${want === "long" ? "\uB871" : "\uC20F"} \uC9C4\uC785 \uBCF4\uB958`, { side: want });
    } else if (cfg.wtCut && (want === "long" && ind.rsi > WT_RSI_HOT || want === "short" && ind.rsi < WT_RSI_COLD)) {
      decision = "\uC624\uB2F5\uCEF7 RSI";
      log(bot, "filter", `\u{1F9EA} \uC624\uB2F5\uCEF7 \xB7 RSI ${ind.rsi.toFixed(1)} ${want === "long" ? `> ${WT_RSI_HOT} \uACFC\uC5F4` : `< ${WT_RSI_COLD} \uACFC\uB0C9`} \u2192 ${want === "long" ? "\uB871" : "\uC20F"} \uCD94\uACA9 \uAE08\uC9C0`, { side: want });
    } else if (cfg.spikeGuard && ind.spikeActive) {
      decision = "\uAE09\uBCC0 \uAD00\uB9DD";
      const left = Math.max(1, Math.ceil(((ind.spikeUntil || now) - now) / 6e4));
      log(bot, "risk", `\u{1F30A} \uAE09\uBCC0\uC7A5 \uAD00\uB9DD \uCEF7 \uBC1C\uB3D9 \xB7 ${want === "long" ? "\uB871" : "\uC20F"} \uC2E0\uADDC \uC9C4\uC785 \uC815\uC9C0 (\uC57D ${left}\uBD84 \uB0A8\uC74C)`, { side: want });
    } else if (cfg.fundingFilter && (want === "long" && fdr >= FUNDING_HOT_LONG || want === "short" && fdr <= FUNDING_HOT_SHORT)) {
      decision = "\uD380\uB529\uBE44 \uACFC\uC5F4";
      log(bot, "filter", `\u{1F4B0} \uD380\uB529\uBE44 ${fdr.toFixed(4)}% \uACFC\uC5F4 \uC3E0\uB9BC \xB7 ${want === "long" ? "\uB871" : "\uC20F"} \uCD94\uACA9 \uC9C4\uC785 \uCC28\uB2E8`, { side: want });
    } else if (!sweepEntry && eAdxMin > 0 && ind.adx != null && ind.adx < eAdxMin) {
      decision = "ADX \uBBF8\uB2EC";
      log(bot, "filter", `\u{1F4D0} ADX(14) ${Number(ind.adx).toFixed(1)} < \uCD5C\uC18C ${eAdxMin} \xB7 \uCD94\uC138 \uAC15\uB3C4 \uBD80\uC871\uC73C\uB85C ${want === "long" ? "\uB871" : "\uC20F"} \uC9C4\uC785 \uBCF4\uB958`, { side: want });
    } else if (eHtf && ind.htfTrend && ind.htfTrend.trend && ind.htfTrend.trend !== "flat" && (want === "long" && ind.htfTrend.trend === "down" || want === "short" && ind.htfTrend.trend === "up")) {
      decision = "1h \uC5ED\uD589 \uAE08\uC9C0";
      log(bot, "filter", `1\uC2DC\uAC04\uBD09 \uCD94\uC138 ${ind.htfTrend.trend === "up" ? "\uC0C1\uC2B9" : "\uD558\uB77D"} \xB7 ${want === "long" ? "\uB871" : "\uC20F"} \uC9C4\uC785 \uAE08\uC9C0 (1h \uC5ED\uD589 \uD544\uD130)`, { side: want });
    } else if (blocked(bot, hb, rb, want)) {
      decision = "\uD544\uD130 \uCC28\uB2E8";
      log(bot, "filter", `\uD544\uD130\uB85C ${want === "long" ? "\uB871" : "\uC20F"} \uC9C4\uC785 \uCC28\uB2E8 (\uC2DC\uAC04\uB300 ${HOUR_LABELS[hb]} / RSI ${RSI_LABELS[rb]})`, { side: want });
    } else if (bot.dayStop) {
      decision = "\uB2F9\uC77C \uC190\uC2E4 \uD55C\uB3C4 \uC815\uC9C0";
      log(bot, "risk", "\uB2F9\uC77C \uC190\uC2E4 \uD55C\uB3C4\uB85C \uC2E0\uADDC \uC9C4\uC785 \uC815\uC9C0 \uC911");
    } else if (!bot.enabled) {
      decision = "\uBD07 OFF";
    } else if (bot.lastExit[want] && now - bot.lastExit[want] < cfg.cooldownMin * 6e4) {
      const left = Math.ceil((cfg.cooldownMin * 6e4 - (now - bot.lastExit[want])) / 6e4);
      decision = `\uCFE8\uD0C0\uC784 ${left}\uBD84`;
      log(bot, "skip", `${want === "long" ? "\uB871" : "\uC20F"} \uC7AC\uC9C4\uC785 \uCFE8\uD0C0\uC784 ${left}\uBD84 \uB0A8\uC74C (${cfg.cooldownMin}\uBD84 \uADDC\uCE59)`, { side: want });
    } else {
      const opened = openPosition(bot, now, price2, want, ind, trend, mode, ev);
      if (BEAST_OI_SYNC_CAP && opened && o && o.beastOpen && isBeast(bot)) {
        o.beastOpen[want] = (Number(o.beastOpen[want]) || 0) + 1;
      }
      if (opened && bot.idleRelax) {
        bot.idleRelax = false;
        bot.idleRelaxAt = 0;
        log(bot, "info", `\u2705 \uBB34\uAC70\uB798 \uC644\uD654 \uD574\uC81C \xB7 ${want === "long" ? "\uB871" : "\uC20F"} \uC9C4\uC785 \uCCB4\uACB0 \u2192 \uC6D0\uB798 \uC9C4\uC785 \uD544\uD130\uB85C \uBCF5\uADC0`);
      }
      if (opened && sweepEntry && bot.pos) {
        bot.pos.sweepAtEntry = true;
        const sd = ind.sweepDetail || {};
        log(bot, "info", `\u{1FA9D} \uAF2C\uB9AC\uC2A4\uC715 ${want === "long" ? "\uB871" : "\uC20F"} \uBC18\uC804 \uC9C4\uC785 \xB7 \uC9C1\uC804 1\uC2DC\uAC04 ${want === "long" ? "\uC800\uC810" : "\uACE0\uC810"} ${fmt(sd.side === "long" ? sd.lo : sd.hi)}\uC6D0 \uB3CC\uD30C \uD6C4 \uAF2C\uB9AC ${sd.wick != null ? sd.wick : "-"} \xB7 \uAC70\uB798\uB7C9 ${sd.vol != null ? sd.vol : "-"}x`, { side: want });
      }
      decision = opened ? want + " \uC9C4\uC785" : "\uC9C4\uC785 \uC2E4\uD328";
    }
  } else if (newCandle) {
    log(bot, "candle", `${hhmm(ind.candleTime)} \uBD09 \xB7 \uBCF4\uC720 \uC720\uC9C0 (${bot.pos.side === "long" ? "\uB871" : "\uC20F"}${bot.pos.tp1Done ? "\xB7\uBCF8\uC808" : ""})`);
  }
  const dsp = Number(cfg.dayStopPct);
  if (!bot.dayStop && dsp > 0 && dsp < 100 && bot.dayPnl <= -(bot.dayStartEquity * dsp) / 100) {
    bot.dayStop = true;
    log(bot, "risk", `\uC77C\uC77C \uC190\uC2E4 \uD55C\uB3C4 -${dsp}% \uB3C4\uB2EC \u2192 \uB2F9\uC77C \uC2E0\uADDC \uC9C4\uC785 \uC815\uC9C0 (\uB2F9\uC77C ${fmt(bot.dayPnl)}\uC6D0)`);
  }
  bot.lastRunTs = now;
  bot.equity = equityOf(bot, price2);
  return { decision, posOnly: !!o.posOnly };
}
__name(runBot, "runBot");
function blocked(bot, hb, rb, side) {
  const f = bot.filters || {};
  if ((f.hours || [])[hb]) return true;
  if ((f.rsi || [])[rb]) return true;
  if (f.side && f.side[side]) return true;
  return false;
}
__name(blocked, "blocked");
async function pinHash(botId, pin) {
  const data = new TextEncoder().encode("autobot|" + botId + "|" + pin);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(buf)].slice(0, 8).map((b) => b.toString(16).padStart(2, "0")).join("");
}
__name(pinHash, "pinHash");
async function checkPin(bot, req, body) {
  if (!bot.pin) return true;
  const given = (req.headers.get("X-Autobot-Pin") || body.pin || "").toString().trim();
  if (!given) return false;
  return await pinHash(bot.id, given) === bot.pin;
}
__name(checkPin, "checkPin");
function isHighLev(x) {
  if (!x) return false;
  return !!(x.highlev || x.hl === 1 || x.tag === "highlev" || String(x.id || "").startsWith("HL"));
}
__name(isHighLev, "isHighLev");
function idxNum6(x) {
  const v = Number(x);
  return isFinite(v) ? Math.round(v * 1e6) / 1e6 : 0;
}
__name(idxNum6, "idxNum6");
function idxEntry(bot, now) {
  const st = statsAll(bot);
  const cfg = bot.cfg;
  const tg = accTag(bot);
  const gd = gradeOf(bot, st, now);
  const e = {
    id: bot.id,
    n: bot.name,
    a: bot.author,
    e: bot.enabled ? 1 : 0,
    t: bot.tag || "",
    p: bot.pin ? 1 : 0,
    c: bot.createdAt || 0,
    g: bot.grp || "",
    s: bot.seed,
    ca: Math.round(bot.cash),
    pm: bot.pos ? idxNum6(bot.pos.margin) : 0,
    // v8.1 — pm = 남은 증거금(pos.margin·소수 6자리)
    lv: cfg.lev,
    mp: cfg.marginPct,
    t1: cfg.tp1,
    t2: cfg.tp2,
    sl: cfg.sl,
    fee: cfg.feePct,
    md: cfg.strategyMode || "auto",
    ae: cfg.autoEvolve !== false,
    ef: cfg.emaFast,
    es: cfg.emaSlow,
    vm: cfg.volMin,
    cd: Number(cfg.cooldownMin) || 0,
    ht: cfg.htfFilter ? 1 : 0,
    am: cfg.atrMode ? 1 : 0,
    sg: cfg.spikeGuard ? 1 : 0,
    asm: cfg.atrSlMult,
    ad: Number(cfg.adxMin) || 0,
    sw: cfg.sweepMode ? 1 : 0,
    tp: Number(cfg.trailPct) || 0,
    fu: cfg.fundingFilter ? 1 : 0,
    rrl: cfg.rangeRsiLo == null ? null : Number(cfg.rangeRsiLo),
    rrh: cfg.rangeRsiHi == null ? null : Number(cfg.rangeRsiHi),
    bbt: cfg.bbTolPct == null ? null : Number(cfg.bbTolPct),
    bk: bot.bankrupt ? 1 : 0,
    bkt: bot.bankruptAt || 0,
    fx: filtersOn(bot) ? 1 : 0,
    ac: allocOf(bot) ? ALLOC[allocOf(bot)].code : -1,
    // v7.3 투입 방식(0 물타기·1 불타기·2 2분할·3 원샷)
    hl: bot.highlev ? 1 : 0,
    tf: Number(cfg.tp1Frac) || 0.5,
    // v7.5 — 고배 75 구분 · TP1 부분익절 비중
    hg: bot.highlev ? hlGroupOf(bot) : "",
    sm: Number(cfg.slAtrMult) || 0,
    // v7.5b — A/B/C 조 · ATR 손절 배수
    gn: bot.gen || 1,
    kb: bot.keepBase ? 1 : 0,
    cw: bot.crown || 0,
    st: bot.strat || "",
    ti: bot.tier || "",
    fi: bot.filt || "",
    rl1: cfg.rsiLongMin,
    rl2: cfg.rsiLongMax,
    rs1: cfg.rsiShortMin,
    rs2: cfg.rsiShortMax,
    d: Math.round(bot.dayPnl),
    ds: bot.dayStop ? 1 : 0,
    dsp: Number(cfg.dayStopPct) || 0,
    wk: bot.weekIndex,
    tr: st.trades,
    wr: st.winRate,
    wn: st.wins,
    pf: st.pf,
    pl: st.pnl,
    mdd: st.mddPct,
    /* v6 — 장세·세션 승률/세션별 승수 · 순수돌파 · 엘리트/실전합격 (배열 축약) */
    rg: tg.reg,
    sn: tg.ses,
    nr: cfg.noRsi ? 1 : 0,
    sd: sideTag(bot),
    el: gd.elite ? 1 : 0,
    gr: gd.graduated ? 1 : 0,
    adl: gd.aliveDays,
    lt: bot.trades.length ? bot.trades[bot.trades.length - 1].exitTs || 0 : 0,
    lr: bot.lastRunTs || 0
  };
  {
    const cx = cxView(bot);
    if (cx[0] > 0) e.cx = cx;
  }
  if (Number(bot.idleMin) >= idleRelaxMinOf(bot)) {
    e.il = Math.round(Number(bot.idleMin)) || 0;
    if (bot.idleRelax) e.ix = 1;
  }
  if (bot.wt || cfg.wtSetup) {
    e.wt = Number(bot.wt) || Number(cfg.wtIdx) || 1;
    e.ws = cfg.wtSetup || "";
  }
  if (bot.sq || cfg.sqSetup) {
    e.sq = Number(bot.sq) || Number(cfg.sqIdx) || 1;
    e.qs = cfg.sqSetup || "";
    e.rk = Number(cfg.riskPct) || 0;
  }
  if (isBeast(bot) || cfg.beastSetup) {
    e.bf = 1;
    e.bi = Number(cfg.beastIdx) || Number(bot.beast) || 0;
    e.bs = cfg.beastSetup || "";
    e.bx = Number(cfg.beastPyr) || 0;
    e.bta = Number(cfg.beastTrailAct) || 0;
    e.btp = Number(cfg.beastTrail) || 0;
    e.bst = Array.isArray(cfg.beastStage) ? cfg.beastStage.join("/") : "";
    e.bmx = Array.isArray(cfg.beastStage) ? cfg.beastStage.length : 0;
    if (Number(cfg.invertSignal) > 0) e.iv = 1;
    if (Number(cfg.beastNoR1) > 0) e.ab = 1;
    if (Number(cfg.beastVolGate) > 0) e.bvg = Number(cfg.beastVolGate);
    if (Number(cfg.beastHtfGate) > 0) e.bhg = 1;
  }
  if (bot.pos) e.ps = {
    s: bot.pos.side,
    e: bot.pos.entryPx,
    q: bot.pos.qty,
    m: bot.pos.initMargin,
    l: bot.pos.lev,
    o: bot.pos.openedTs,
    d: bot.pos.tp1Done ? 1 : 0,
    p: bot.pos.slPx,
    md: bot.pos.mode || "trend",
    t1: bot.pos.t1 != null ? bot.pos.t1 : cfg.tp1,
    t2: bot.pos.t2 != null ? bot.pos.t2 : cfg.tp2,
    pk: Math.round((Number(bot.pos.peakPct) || 0) * 100) / 100,
    /* v7.3 — 남은 분할 계단·진행 차수(인덱스 스냅샷으로 화면·판정에 사용) */
    lg: Number(bot.pos.legs) || 1,
    lt: 1 + ((bot.pos.legPlan || []).length + (Number(bot.pos.legs) || 1) - 1),
    rl: (bot.pos.legPlan || []).length,
    /* 🦁 v8.0 — 야수: 불타기 단수·트레일 상태(인덱스만으로 화면·posActionOf 판정) */
    ...bot.pos.beast ? {
      b: 1,
      bs: Number(bot.pos.pyrStage) || 0,
      ta: Number(bot.pos.trailAct) || 0,
      tc: Number(bot.pos.trailPct) || 0,
      bm: Number(bot.pos.pyrMax) || 0,
      on: Number(bot.pos.trailOn) || 0,
      pp: Math.round((Number(bot.pos.peakPx) || 0) * 100) / 100,
      fp: Math.round((Number(bot.pos.firstPx) || 0) * 100) / 100
    } : {}
  };
  return e;
}
__name(idxEntry, "idxEntry");
function filtersOn(bot) {
  if ((bot.gen || 1) > 1) return true;
  const f = bot.filters || {};
  if ((f.hours || []).some(Boolean)) return true;
  if ((f.rsi || []).some(Boolean)) return true;
  if (f.side && (f.side.long || f.side.short)) return true;
  return false;
}
__name(filtersOn, "filtersOn");
function idxToApi(e, price2, seq) {
  const p = e.ps;
  const dir = p && p.s === "short" ? -1 : 1;
  const t1p = p ? p.t1 != null ? p.t1 : e.t1 : null;
  const t2p = p ? p.t2 != null ? p.t2 : e.t2 : null;
  const pxOf = /* @__PURE__ */ __name((pct) => p && p.e && pct != null ? Math.round(p.e * (1 + dir * pct / 100) * 100) / 100 : null, "pxOf");
  const upnl = p && price2 ? p.q * (price2 - p.e) * (p.s === "long" ? 1 : -1) - p.q * price2 * (e.fee / 100) : 0;
  const pm = p ? e.pm != null ? Number(e.pm) : Number(p.m) || 0 : 0;
  const eq = (Number(e.ca) || 0) + pm + upnl;
  const reg = {};
  REG_KEYS.forEach((k, i) => {
    const r = regStatOf((e.rg || [])[i]);
    reg[k] = { trades: r.trades, winRate: r.winRate, pf: r.pf };
  });
  const ses = {};
  SES_KEYS.forEach((k, i) => {
    const s = sesStatOf((e.sn || [])[i]);
    ses[k] = { trades: s.trades, winRate: s.winRate };
  });
  return {
    id: e.id,
    seq,
    name: e.n,
    author: e.a,
    enabled: !!e.e,
    hasPin: !!e.p,
    tag: e.t || "",
    league: e.t === "league",
    highlev: !!e.hl || e.t === "highlev",
    /* v7.7 — 오답테스트 봇만 표식을 내린다(일반 봇 응답 크기 영향 0) */
    ...e.wt ? { wrongtest: true, wt: Number(e.wt) } : {},
    /* 🛡 v7.13 — S조 표식 */
    ...e.sq ? { squad: "S", sq: Number(e.sq), sqSetup: e.qs || null, riskPct: Number(e.rk) || null } : {},
    /* 🦁 v8.0 — 야수 표식 + 불타기 단수·트레일 상태 */
    ...e.bf ? {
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
      trailDrop: p && Number(p.pp) > 0 && price2 > 0 ? Math.round(Math.abs(Number(p.pp) - price2) / Number(p.pp) * 1e4) / 100 : 0,
      invertSignal: !!e.iv,
      // 🍯 v8.2 — 반꿀(정반대 타점) 여부
      beastAB: !!e.ab,
      // 🧪 v8.5 — A/B 대조군(P1·P2 미적용)
      beastVolGate: Number(e.bvg) || 0,
      beastHtfGate: !!e.bhg
    } : {},
    /* v7.7 — 봇 탄생 시각(ms). 화면에서 KST로 포맷한다(교체 투입 시 createdAt = now) */
    createdAt: Number(e.c) || 0,
    /* 💸 v8.3 — 비용 모델 집계(순기대값 화면) · 엔진 수수료 요율(진입 메이커 요율은 cfg에만 있어 따로 싣는다) */
    ...Array.isArray(e.cx) ? { cost: { n: Number(e.cx[0]) || 0, net: Number(e.cx[1]) || 0, fee: Number(e.cx[2]) || 0, ntl: Number(e.cx[3]) || 0 } } : {},
    feePct: Number(e.fee) || 0.05,
    /* 💤 v7.9 — 무거래 경과(분)·1단계 완화 여부(무거래 봇만 값이 실린다) */
    idleMin: Number(e.il) || 0,
    idleRelax: !!e.ix,
    hlGroup: e.bf ? null : e.sq ? "S" : e.hl || e.t === "highlev" ? HL_GROUPS.includes(e.hg) ? e.hg : Number(e.sm) > 0 ? "C" : Number(e.mp) < 90 ? "B" : "A" : null,
    group: e.g || "",
    hasPos: !!p,
    posSide: p ? p.s : null,
    posEntry: p ? p.e : null,
    posLev: p ? p.l : null,
    posMargin: p ? Math.round(pm) : 0,
    // v8.1 — 남은 증거금(포지션을 지탱하는 실제 금액)
    posOpenedTs: p && p.o ? Number(p.o) : null,
    posOpenedKst: p && p.o ? kstStr(p.o).slice(5, 16) : null,
    posRetPct: p && pm > 0 && price2 ? Math.round(upnl / pm * 1e4) / 100 : 0,
    // v8.1 — 남은 증거금 기준(TP1 뒤 수익률이 반토막 나 보이지 않게)
    posSlPx: p && p.p ? Math.round(p.p * 100) / 100 : null,
    posTp1Pct: t1p,
    posTp2Pct: t2p,
    posTp1Px: pxOf(t1p),
    posTp2Px: pxOf(t2p),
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
      lev: e.lv,
      marginPct: e.mp,
      tp1: e.t1,
      tp2: e.t2,
      sl: e.sl,
      feePct: e.fee,
      emaFast: e.ef,
      emaSlow: e.es,
      volMin: e.vm,
      cooldownMin: Number(e.cd) || 0,
      dayStopPct: e.dsp == null ? 100 : Number(e.dsp),
      rsiLongMin: e.rl1,
      rsiLongMax: e.rl2,
      rsiShortMin: e.rs1,
      rsiShortMax: e.rs2,
      strategyMode: e.md,
      autoEvolve: e.ae,
      htfFilter: !!e.ht,
      atrMode: !!e.am,
      spikeGuard: !!e.sg,
      atrSlMult: e.asm,
      adxMin: Number(e.ad) || 0,
      sweepMode: !!e.sw,
      trailPct: Number(e.tp) || 0,
      fundingFilter: !!e.fu,
      noRsi: !!e.nr,
      tp1Frac: e.tf == null ? 0.5 : Number(e.tf),
      slAtrMult: Number(e.sm) || 0,
      rangeRsiLo: e.rrl == null ? 35 : Number(e.rrl),
      rangeRsiHi: e.rrh == null ? 65 : Number(e.rrh),
      bbTolPct: e.bbt == null ? 0.1 : Number(e.bbt),
      wtCut: !!e.ws,
      wtSetup: e.ws || null,
      wtIdx: e.wt == null ? null : Number(e.wt)
    },
    account: {
      seed: e.s,
      cash: Math.round(Number(e.ca) || 0),
      locked: p ? Math.round(pm) : 0,
      // v8.1 — locked = 남은 증거금(/status와 동일)
      equity: Math.round(eq),
      totalPnl: Math.round(eq - e.s),
      retPct: e.s > 0 ? Math.round((eq - e.s) / e.s * 1e4) / 100 : 0,
      dayPnl: e.d
    },
    stats: (() => {
      const tr = Number(e.tr) || 0;
      const wins = Number(e.wn) || (tr && Number(e.wr) ? Math.round(tr * Number(e.wr) / 100) : 0);
      return { trades: tr, wins, losses: Math.max(0, tr - wins), winRate: e.wr, pf: e.pf, pnl: e.pl, mddPct: e.mdd };
    })(),
    regimeStats: reg,
    sessionStats: ses,
    elite: !!(e.el || e.gr),
    graduated: !!e.gr,
    aliveDays: Number(e.adl) || 0,
    noRsi: !!e.nr,
    alloc: e.ac >= 0 && ALLOC_BY_CODE[e.ac] ? e.ac : null,
    // v7.3 투입 방식 코드(0~3) — 라벨은 화면에서 매핑
    dayStop: !!e.ds,
    weekIndex: e.wk,
    lastRunKst: e.lr ? kstStr(e.lr).slice(5) : null
  };
}
__name(idxToApi, "idxToApi");
function summaryOf(bot, price2) {
  const eq = equityOf(bot, price2);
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
      seed: bot.seed,
      cash: Math.round(bot.cash),
      locked: bot.pos ? Math.round(bot.pos.margin) : 0,
      equity: Math.round(eq),
      totalPnl: Math.round(eq - bot.seed),
      retPct: Math.round((eq - bot.seed) / bot.seed * 1e4) / 100,
      dayPnl: Math.round(bot.dayPnl)
    },
    hasPos: !!bot.pos,
    posSide: bot.pos ? bot.pos.side : null,
    dayStop: !!bot.dayStop,
    weekIndex: bot.weekIndex,
    weekStartKst: new Date(bot.weekStartTs + KST).toISOString().slice(0, 10),
    stats: stAll,
    cost: (() => {
      const c = cxView(bot);
      return { n: c[0], net: c[1], fee: c[2], ntl: c[3] };
    })(),
    // 💸 v8.3
    weekStats: weekStatsAll(bot, bot.weekIndex),
    weeks: bot.weeks.map((w) => ({
      i: w.i,
      startKst: new Date(w.startTs + KST).toISOString().slice(0, 10),
      endKst: w.endTs ? new Date(w.endTs + KST).toISOString().slice(0, 10) : "\uC9C4\uD589\uC911",
      closed: !!w.closed,
      ...w.st || weekStatsAll(bot, w.i)
      // v6.4 — 마감된 주차는 그 시점에 고정된 성적
    })),
    byHour: groupStats(bot.trades, (t) => hourBucket(t.entryTs), HOUR_LABELS),
    byRsi: groupStats(bot.trades, (t) => rsiBucket(t.rsiAtEntry), RSI_LABELS),
    byRegime: REG_KEYS.map((k, i) => ({ key: k, label: REG_LABEL[k], ...statsGroup(regAcc(acc ? acc.reg[i] : null), bot.trades.filter((t) => t.mktRegime === k), bot.seed) })),
    bySession: SES_KEYS.map((k, i) => ({ key: k, label: SES_LABEL[k], ...statsGroup(sesAcc(acc ? acc.ses[i] : null), bot.trades.filter((t) => t.session === k), bot.seed) })),
    aliveDays: gradeOf(bot, stAll, bot.lastRunTs || Date.now()).aliveDays,
    elite: (() => {
      const g = gradeOf(bot, stAll, bot.lastRunTs || Date.now());
      return g.elite || g.graduated;
    })(),
    graduated: (() => gradeOf(bot, stAll, bot.lastRunTs || Date.now()).graduated)(),
    bySide: (() => {
      const out = {};
      for (const [k, label] of [["long", "\uB871"], ["short", "\uC20F"]]) out[k] = { key: k, label, ...statsGroup(sumAcc(acc ? acc.side[k] : null), bot.trades.filter((t) => t.side === k), bot.seed) };
      return out;
    })(),
    lastRunKst: bot.lastRunTs ? kstStr(bot.lastRunTs).slice(5) : null
  };
}
__name(summaryOf, "summaryOf");
function detailOf(bot, server) {
  const price2 = server && server.ind ? server.ind.price : 0;
  const s = summaryOf(bot, price2);
  const p = bot.pos;
  return {
    ...s,
    regime: server && server.ind ? server.ind.regime || null : null,
    pos: p ? {
      side: p.side,
      entryPx: p.entryPx,
      qty: p.qty,
      margin: Math.round(p.margin),
      initMargin: Math.round(p.initMargin),
      lev: p.lev,
      openedTs: p.openedTs,
      openedKst: kstStr(p.openedTs).slice(5, 16),
      tp1Px: p.tp1Px,
      tp2Px: p.tp2Px,
      slPx: p.slPx,
      tp1Done: p.tp1Done,
      peakPct: Math.round((Number(p.peakPct) || 0) * 100) / 100,
      trailPct: Number(bot.cfg.trailPct) || 0,
      sweepEntry: !!p.sweepAtEntry,
      /* v7.3 — 분할 진행 상황(계단 차수·남은 계단 금액·기준가) */
      allocMode: allocOf(bot),
      legs: Number(p.legs) || 1,
      legPlan: (p.legPlan || []).slice(),
      firstPx: p.firstPx || p.entryPx,
      slPct: Number(p.s0) || null,
      markPx: price2,
      upnl: Math.round(unrealized(p, price2, bot.cfg.feePct)),
      movePct: Math.round((price2 - p.entryPx) / p.entryPx * 100 * dirOf(p.side) * 100) / 100,
      retPct: Math.round(unrealized(p, price2, bot.cfg.feePct) / p.initMargin * 1e4) / 100,
      rsiAtEntry: p.rsiAtEntry,
      volRatio: p.volRatio
    } : null,
    trades: bot.trades.slice(-50).reverse(),
    logs: bot.logs.slice(0, 14),
    serverAgo: server && server.lastCronTs ? Math.round((Date.now() - server.lastCronTs) / 1e3) : null
  };
}
__name(detailOf, "detailOf");
function serverView(server) {
  const now = Date.now();
  const ex = server && server.ind && server.ind.exchange ? server.ind.exchange : null;
  return {
    alive: !!server,
    lastCronTs: server ? server.lastCronTs : null,
    lastCronAgoSec: server && server.lastCronTs ? Math.round((now - server.lastCronTs) / 1e3) : null,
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
    evictions7dCount: server ? Number(server.evict7d) || (Array.isArray(server.evictions) ? server.evictions.filter((e) => e && Number(e.ts) >= now - 7 * 864e5).length : 0) : 0,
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
        counts: dn.counts || {},
        top: deathTop(dn, 2),
        worst: deathWorst(dn, DEATH_BUCKET_MIN),
        trades: dn.trades || 0,
        bots: dn.bots || 0,
        needTrades: DEATH_MIN_TRADES,
        needBots: DEATH_MIN_BOTS,
        ready: gate.ready,
        line: gate.ready ? `\uC624\uB2F5 \uB178\uD2B8 ${dn.trades || 0}\uAC74/${dn.bots || 0}\uBD07 \u2192 G+1 \uBCF4\uC644 \uC900\uBE44\uB428` : `\uC624\uB2F5 \uB370\uC774\uD130 \uCD95\uC801 \uC911 (${dn.trades || 0}/${DEATH_MIN_TRADES}\uAC74 \xB7 \uD45C\uBCF8 \uBD80\uC871\uC73C\uB85C \uBCF4\uC644 \uBCF4\uB958)`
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
      source: server.ind.source,
      price: server.ind.price,
      ema20: server.ind.ema20,
      ema60: server.ind.ema60,
      rsi: server.ind.rsi,
      volRatio: server.ind.volRatio,
      trend: server.ind.trend,
      bbWidthPct: server.ind.bbWidthPct,
      bbUpper: server.ind.bbUpper,
      bbLower: server.ind.bbLower,
      bbMid: server.ind.bbMid,
      atrPct: server.ind.atrPct,
      emaGapPct: server.ind.emaGapPct,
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
        error: server.ind.funding.error || null
      } : null,
      spike: { active: !!(server.ind.spikeUntil && server.ind.spikeUntil > now), until: server.ind.spikeUntil || 0, at: server.ind.spikeAt || 0, ratio: server.ind.spikeRatio || 0 },
      htfTrend: server.ind.htfTrend ? {
        trend: server.ind.htfTrend.trend || "flat",
        ema20: server.ind.htfTrend.ema20,
        ema60: server.ind.htfTrend.ema60,
        candleTime: server.ind.htfTrend.candleTime || null,
        atKst: server.ind.htfTrend.at ? kstStr(server.ind.htfTrend.at).slice(5, 16) : null,
        stale: !!(server.ind.htfTrend.at && now - server.ind.htfTrend.at > 30 * 60 * 1e3)
      } : null,
      regime: server.ind.regime,
      regimeLabel: server.ind.regimeLabel,
      mktRegime: server.ind.mktRegime || null,
      mktRegimeLabel: server.ind.mktRegime ? REG_LABEL[server.ind.mktRegime] || null : null,
      candleTs: server.ind.candleTs,
      candleTime: server.ind.candleTime,
      candleAgeSec: Math.max(0, Math.round((now - server.ind.candleTs - BAR_MS) / 1e3))
    } : null,
    nowKst: kstStr(now),
    v: VERSION
  };
}
__name(serverView, "serverView");
function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), { status, headers: { ...CORS, "Content-Type": "application/json; charset=utf-8" } });
}
__name(json, "json");
async function readBody(req) {
  try {
    const t = await req.text();
    if (!t) return {};
    try {
      return JSON.parse(t);
    } catch (_) {
      return Object.fromEntries(new URLSearchParams(t));
    }
  } catch (_) {
    return {};
  }
}
__name(readBody, "readBody");
function num(v, def, min, max) {
  const n2 = Number(v);
  if (!isFinite(n2)) return def;
  return Math.min(max, Math.max(min, n2));
}
__name(num, "num");
function safeName(s, def, max) {
  const t = (s == null ? "" : String(s)).replace(/[<>&"']/g, "").trim().slice(0, max || 20);
  return t || def;
}
__name(safeName, "safeName");
var MX_STRATS = [
  {
    k: "htf",
    s: "1h+5m",
    label: "1h\uCD94\uC138+5m",
    grp: "trend",
    cfg: { strategyMode: "trend", emaFast: 20, emaSlow: 60, htfFilter: true, volMin: 0.5, ...WIDE_RSI }
  },
  {
    k: "scalp",
    s: "5m\uB2E8\uD0C0",
    label: "5m\uB2E8\uD0C0",
    grp: "scalp",
    cfg: { strategyMode: "trend", emaFast: 5, emaSlow: 20, cooldownMin: 0, volMin: 0.4, ...WIDE_RSI }
  },
  {
    k: "swing",
    s: "15m\uC2A4\uC719",
    label: "15m\uC2A4\uC719(EMA12/48)",
    grp: "trend",
    cfg: { strategyMode: "trend", emaFast: 12, emaSlow: 48, cooldownMin: 0, volMin: 0.5, ...WIDE_RSI }
  },
  {
    k: "range",
    s: "\uD6A1\uBCF4\uC5ED\uCD94\uC138",
    label: "\uD6A1\uBCF4\uC5ED\uCD94\uC138",
    grp: "range",
    cfg: { strategyMode: "range", volMin: 0.4, rsiLongMin: 25, rsiLongMax: 31, rsiShortMin: 69, rsiShortMax: 75 }
  },
  {
    k: "auto",
    s: "2\uBAA8\uB4DC",
    label: "2\uBAA8\uB4DC\uC790\uB3D9",
    grp: "hybrid",
    cfg: { strategyMode: "auto", emaFast: 9, emaSlow: 21, autoEvolve: true, volMin: 0.5, ...WIDE_RSI }
  }
];
var MX_TIERS = [
  { k: "\uD0C0\uC774\uD2B8", cfg: { tp1: 0.5, tp2: 1, sl: 0.5 } },
  { k: "\uC911\uB2E8\uAE30", cfg: { tp1: 0.8, tp2: 1.8, sl: 0.8 } },
  { k: "\uC5EC\uC720", cfg: { tp1: 1.4, tp2: 2.8, sl: 1.4 } },
  { k: "\uC2A4\uC719", cfg: { tp1: 2, tp2: 3.8, sl: 2 } },
  { k: "ATR", cfg: { atrMode: true, atrSlMult: 1.2, tp1: 1.2, tp2: 2.5, sl: 0.8 } }
];
var MX_FILTERS = [
  { k: "\uAE30\uBCF8", cfg: {} },
  { k: "\uAC70\uB798\uB7C9", cfg: { volMin: 1.5 } },
  { k: "\uAE09\uBCC0\uCEF7", cfg: { spikeGuard: true } },
  { k: "1h\uC5ED\uD589", cfg: { htfFilter: true } }
];
function matrixRsi(key, i) {
  const f = i % 4, t = Math.floor(i / 4) % 5;
  const comparison = matrixKeepBase(i) || t === 1 || f === 1;
  if (!NARROW_RSI[key]) return { mode: "none", noRsi: false, comparison };
  if (comparison) return { mode: "narrow", noRsi: false, comparison };
  const nr = g1NoRsi(key, t);
  return { mode: "wide", noRsi: nr, comparison };
}
__name(matrixRsi, "matrixRsi");
function matrixProfile(i) {
  const f = i % 4, t = Math.floor(i / 4) % 5, s = Math.floor(i / 20) % 5;
  const st = MX_STRATS[s], tr = MX_TIERS[t], fl = MX_FILTERS[f];
  const lev = SZ_LEV_MIN + (s * 2 + t + f) % (SZ_LEV_MAX - SZ_LEV_MIN + 1);
  const marginPct = SZ_MARGIN_MIN + (s + t * 2 + f) % 4 * 5;
  const cfg = { ...st.cfg, ...tr.cfg, ...fl.cfg, lev, marginPct };
  const rs = matrixRsi(st.k, i);
  if (rs.mode === "narrow") Object.assign(cfg, NARROW_RSI[st.k]);
  cfg.noRsi = !!rs.noRsi;
  const relaxed = !rs.comparison;
  if (relaxed) {
    if (fl.k !== "\uAC70\uB798\uB7C9") cfg.volMin = 0.3;
    if (st.k === "range") {
      cfg.rangeRsiLo = 38;
      cfg.rangeRsiHi = 62;
      cfg.bbTolPct = 0.5;
    }
  }
  const tag = rs.noRsi ? "\xB7\u{1F513}" : "";
  const rsiNote = rs.noRsi ? " \xB7 \u{1F513}\uC21C\uC218\uB3CC\uD30C(RSI \uBB34\uC2DC)" : rs.mode === "wide" ? ` \xB7 RSI \uB113\uAC8C \uB871 ${WIDE_RSI.rsiLongMin}~${WIDE_RSI.rsiLongMax}/\uC20F ${WIDE_RSI.rsiShortMin}~${WIDE_RSI.rsiShortMax}` : rs.mode === "narrow" ? " \xB7 RSI \uC881\uAC8C(\uBE44\uAD50\uAD70)" : " \xB7 \uD6A1\uBCF4 \uC644\uD654(RSI 38/62\xB7BB 0.5%)";
  return {
    name: `[${st.s}\xB7${tr.k}\xB7${fl.k}${tag}]`,
    cfg,
    grp: st.grp,
    strat: st.k,
    tier: tr.k,
    filt: fl.k,
    mx: i,
    detail: `${st.label} \xB7 \uC190\uC775 ${tr.k} \xB7 \uD544\uD130 ${fl.k} \xB7 ${lev}x \xB7 \uBE44\uC911 ${marginPct}%${rsiNote}`
  };
}
__name(matrixProfile, "matrixProfile");
function matrixKeepBase(i) {
  const t = Math.floor(i / 4) % 5, f = i % 4;
  return f === 0 && (t === 0 || t === 1);
}
__name(matrixKeepBase, "matrixKeepBase");
var TIER_IDX = { "\uD0C0\uC774\uD2B8": 0, "\uC911\uB2E8\uAE30": 1, "\uC5EC\uC720": 2, "\uC2A4\uC719": 3, "ATR": 4 };
function relaxG1For(bot) {
  if (!bot || bot.bankrupt) return false;
  const cfg = bot.cfg || {};
  const strat = bot.strat || "";
  const isRange = strat === "range";
  if (!NARROW_RSI[strat] && !isRange) return false;
  if (isRange ? cfg.strategyMode !== "range" : !(cfg.strategyMode === "trend" || cfg.strategyMode === "auto")) return false;
  const comparison = !!(bot.keepBase || bot.tier === "\uC911\uB2E8\uAE30" || bot.filt === "\uAC70\uB798\uB7C9");
  if (comparison) return false;
  let ch = false;
  const set = /* @__PURE__ */ __name((k, v) => {
    if (cfg[k] !== v) {
      cfg[k] = v;
      ch = true;
    }
  }, "set");
  if (isRange) {
    set("rangeRsiLo", 38);
    set("rangeRsiHi", 62);
    set("bbTolPct", 0.5);
    set("volMin", 0.3);
    return ch;
  }
  for (const k of Object.keys(WIDE_RSI)) set(k, WIDE_RSI[k]);
  set("volMin", 0.3);
  const nr = g1NoRsi(strat, TIER_IDX[bot.tier] != null ? TIER_IDX[bot.tier] : -1);
  if (!!cfg.noRsi !== nr) {
    cfg.noRsi = nr;
    ch = true;
  }
  return ch;
}
__name(relaxG1For, "relaxG1For");
function relaxDayStopFor(bot) {
  if (!bot || bot.bankrupt) return false;
  if (!bot.cfg || typeof bot.cfg !== "object") bot.cfg = { ...DEF_CFG };
  let ch = false;
  if (Number(bot.cfg.dayStopPct) !== 100) {
    bot.cfg.dayStopPct = 100;
    ch = true;
  }
  if (bot.dayStop) {
    bot.dayStop = false;
    ch = true;
    log(bot, "risk", "\u{1F513} \uC77C\uC77C \uC190\uC2E4 \uD55C\uB3C4 \uC815\uC9C0 \uD574\uC81C \xB7 dayStopPct 100%(\uC0AC\uC2E4\uC0C1 \uBB34\uC81C\uD55C) \u2192 \uC2E0\uADDC \uC9C4\uC785 \uC7AC\uAC1C (-10% \uD30C\uC0B0 \uD1F4\uCD9C\uB3C4 \uD3D0\uC9C0)");
  }
  return ch;
}
__name(relaxDayStopFor, "relaxDayStopFor");
function restoreWipedBot(bot, price2) {
  if (!bot || !bot.bankrupt) return false;
  const eq = equityOf(bot, price2);
  if (!(eq > BANKRUPT_EQ)) return false;
  bot.bankrupt = false;
  bot.bankruptAt = 0;
  bot.enabled = true;
  bot.deathLogged = true;
  log(bot, "risk", `\u267B\uFE0F \uD1F4\uCD9C \uD574\uC81C \xB7 \uCD1D \uC790\uC0B0 ${fmt(eq)}\uC6D0 > 1,500\uB9CC \uC6D0 \uAE30\uC900 \xB7 \uAC00\uB3D9 \uC7AC\uAC1C`);
  return true;
}
__name(restoreWipedBot, "restoreWipedBot");
function boostSizingFor(bot) {
  if (!bot || !bot.cfg || typeof bot.cfg !== "object" || bot.bankrupt) return false;
  if (isHighLev(bot)) return false;
  const c = bot.cfg;
  let ch = false;
  const h = bot.tag === "highlev" || (bot.id || "").startsWith("HL") ? HIGHLEV.find((x) => x.id === bot.id) : null;
  if (h) {
    if (Number(c.marginPct) !== h.marginPct) {
      c.marginPct = h.marginPct;
      ch = true;
    }
    if (Number(c.lev) !== h.lev) {
      c.lev = h.lev;
      ch = true;
    }
    return ch;
  }
  let hv = 7;
  const sid = String(bot.id || "x");
  for (let i = 0; i < sid.length; i++) hv = (hv * 31 + sid.charCodeAt(i)) % 997;
  const mp = Number(c.marginPct) || 0;
  if (mp < SZ_MARGIN_MIN) {
    c.marginPct = SZ_MARGIN_MIN + hv % 4 * 5;
    ch = true;
  }
  const lev = Number(c.lev) || 0;
  if (lev < SZ_LEV_MIN) {
    c.lev = SZ_LEV_MIN + hv % (SZ_LEV_MAX - SZ_LEV_MIN + 1);
    ch = true;
  }
  return ch;
}
__name(boostSizingFor, "boostSizingFor");
var HIGHLEV = [
  { id: "HL020", lev: 20, label: "\uC2A4\uCE98\uD551", marginPct: 20, sl: 0.45, tp1: 0.7, tp2: 1.3, trail: 0.35, ema: [5, 20], sweep: false, adx: 0, spike: false, fund: false },
  { id: "HL025", lev: 25, label: "\uC2A4\uC715", marginPct: 19, sl: 0.42, tp1: 0.65, tp2: 1.25, trail: 0.32, ema: [5, 20], sweep: true, adx: 20, spike: false, fund: false },
  { id: "HL030", lev: 30, label: "ADX", marginPct: 18, sl: 0.4, tp1: 0.6, tp2: 1.2, trail: 0.3, ema: [5, 20], sweep: false, adx: 25, spike: true, fund: false },
  { id: "HL040", lev: 40, label: "\uC2A4\uCE98\uD551", marginPct: 17, sl: 0.38, tp1: 0.58, tp2: 1.15, trail: 0.3, ema: [5, 20], sweep: false, adx: 20, spike: false, fund: false },
  { id: "HL050", lev: 50, label: "\uC2A4\uC715", marginPct: 15, sl: 0.35, tp1: 0.55, tp2: 1.1, trail: 0.28, ema: [5, 20], sweep: true, adx: 0, spike: true, fund: true },
  { id: "HL060", lev: 60, label: "ADX", marginPct: 14, sl: 0.33, tp1: 0.52, tp2: 1.05, trail: 0.26, ema: [5, 20], sweep: false, adx: 22, spike: false, fund: false },
  { id: "HL075", lev: 75, label: "\uCD08\uB2E8\uD0C0", marginPct: 12, sl: 0.3, tp1: 0.48, tp2: 1, trail: 0.24, ema: [5, 20], sweep: false, adx: 20, spike: false, fund: true },
  { id: "HL080", lev: 80, label: "\uC2A4\uC715", marginPct: 11, sl: 0.29, tp1: 0.46, tp2: 0.95, trail: 0.23, ema: [5, 20], sweep: true, adx: 20, spike: false, fund: true },
  { id: "HL090", lev: 90, label: "ADX", marginPct: 11, sl: 0.27, tp1: 0.44, tp2: 0.9, trail: 0.22, ema: [5, 20], sweep: false, adx: 25, spike: true, fund: true },
  { id: "HL100", lev: 100, label: "\uCD08\uB2E8\uD0C0", marginPct: 10, sl: 0.25, tp1: 0.4, tp2: 0.8, trail: 0.2, ema: [5, 20], sweep: false, adx: 20, spike: true, fund: true }
];
function highlevCfg(h) {
  return {
    lev: h.lev,
    marginPct: h.marginPct,
    sl: h.sl,
    tp1: h.tp1,
    tp2: h.tp2,
    trailPct: h.trail,
    strategyMode: "trend",
    emaFast: h.ema[0],
    emaSlow: h.ema[1],
    cooldownMin: 0,
    volMin: 0.4,
    dayStopPct: 100,
    sweepMode: !!h.sweep,
    adxMin: h.adx || 0,
    spikeGuard: !!h.spike,
    fundingFilter: !!h.fund,
    rsiLongMin: 45,
    rsiLongMax: 72,
    rsiShortMin: 28,
    rsiShortMax: 55,
    atrMode: false,
    htfFilter: false,
    feePct: 0.05,
    autoEvolve: true
  };
}
__name(highlevCfg, "highlevCfg");
var HL_SETUP_TAG = { sweep: "\uC2A4\uC715", pullback: "\uB20C\uB9BC", adx: "ADX", rsi: "RSI", nonrsi: "\uB3CC\uD30C" };
var HL_SETUP_RSI = {
  sweep: { rsiLongMin: 32, rsiLongMax: 72, rsiShortMin: 28, rsiShortMax: 68 },
  // 유동성 스윕 반전
  pullback: { rsiLongMin: 40, rsiLongMax: 68, rsiShortMin: 32, rsiShortMax: 60 },
  // 5m 눌림
  adx: { rsiLongMin: 35, rsiLongMax: 75, rsiShortMin: 25, rsiShortMax: 65 },
  // ADX 추세
  rsi: { rsiLongMin: 25, rsiLongMax: 40, rsiShortMin: 60, rsiShortMax: 78 },
  // RSI 극단 역추세
  nonrsi: { rsiLongMin: 25, rsiLongMax: 75, rsiShortMin: 25, rsiShortMax: 75 }
  // Non-RSI 순수돌파
};
function hlGroupMargin(group, lev) {
  const L = Math.max(1, Number(lev) || 1);
  if (group === "B") return Math.max(20, Math.min(98, Math.round(HL_B_RISK / L)));
  if (group === "C") return Math.max(15, Math.min(70, Math.round(HL_C_RISK / L)));
  return HL_A_MARGIN;
}
__name(hlGroupMargin, "hlGroupMargin");
function hlGroupOf(x) {
  if (!x) return "A";
  if (x.hlGroup === "S" || x.hg === "S" || isSq(x)) return "S";
  if (HL_GROUPS.includes(x.hlGroup)) return x.hlGroup;
  const c = x.cfg || x;
  if (Number(c && c.slAtrMult) > 0) return "C";
  if (Number(c && c.marginPct) > 0 && Number(c.marginPct) < 90) return "B";
  return "A";
}
__name(hlGroupOf, "hlGroupOf");
function highlev75Cfg(lev, setup, v, group) {
  const n2 = Math.abs(Math.floor(Number(v) || 0));
  const pick = /* @__PURE__ */ __name((arr) => arr[n2 % arr.length], "pick");
  const g = HL_GROUPS.includes(group) ? group : "A";
  const tp1 = pick([0.3, 0.35, 0.4, 0.45, 0.5, 0.6]);
  const tp2 = Math.round((tp1 + pick([0.5, 0.7, 0.9])) * 100) / 100;
  const sl = pick([0.25, 0.3, 0.35, 0.4, 0.45]);
  const frac = HL_TP1_FULL;
  const rsi = HL_SETUP_RSI[setup] || HL_SETUP_RSI.pullback;
  const c = {
    ...DEF_CFG,
    lev: Math.max(20, Math.min(70, Number(lev) || 30)),
    marginPct: hlGroupMargin(g, lev),
    tp1,
    tp2,
    sl,
    tp1Frac: frac,
    trailPct: 0,
    slAtrMult: 0,
    strategyMode: "trend",
    emaFast: setup === "pullback" ? 5 : 20,
    emaSlow: setup === "pullback" ? 20 : 60,
    cooldownMin: 0,
    volMin: 0,
    spikeGuard: false,
    htfFilter: false,
    dayStopPct: 100,
    feePct: 0.05,
    autoEvolve: true,
    atrMode: false,
    atrSlMult: 1.2,
    fundingFilter: false,
    sweepMode: setup === "sweep",
    adxMin: setup === "adx" ? 22 : 0,
    noRsi: setup === "nonrsi",
    rangeRsiLo: 35,
    rangeRsiHi: 65,
    bbTolPct: 0.1,
    ...rsi
  };
  if (g === "C") {
    c.slAtrMult = HL_C_ATR_MULT;
    c.sl = 0.7;
  }
  return c;
}
__name(highlev75Cfg, "highlev75Cfg");
function hl75Profile(i, group) {
  const k = (Math.floor(Number(i) || 0) % 30 + 30) % 30;
  const lev = HL_LEVS[k % HL_LEVS.length];
  const setup = HL_SETUPS[Math.floor(k / HL_LEVS.length) % HL_SETUPS.length];
  const g = HL_GROUPS.includes(group) ? group : "A";
  return { i: k, lev, setup, label: HL_SETUP_TAG[setup], group: g, cfg: highlev75Cfg(lev, setup, k, g), name: `[\uACE0\uBC30${lev}x\xB7${HL_SETUP_TAG[setup]}]` };
}
__name(hl75Profile, "hl75Profile");
function hlSetupOf(cfg) {
  const c = cfg || {};
  if (c.noRsi) return "nonrsi";
  if (c.sweepMode) return "sweep";
  if (Number(c.adxMin) > 0) return "adx";
  if (Number(c.rsiLongMax) <= 45) return "rsi";
  return "pullback";
}
__name(hlSetupOf, "hlSetupOf");
function isSq(x) {
  if (!x) return false;
  if (Number(x.sq) > 0) return true;
  if (x.cfg && x.cfg.sqSetup) return true;
  if (x.qs) return true;
  return String(x.name || x.n || "").startsWith(SQ_NAME_PREFIX);
}
__name(isSq, "isSq");
function isProtectedHl(x) {
  return isWrongTest(x) || isSq(x) || isBeast(x);
}
__name(isProtectedHl, "isProtectedHl");
function sqDef(i) {
  const n2 = ((Math.floor(Number(i) || 1) - 1) % SQ_N + SQ_N) % SQ_N;
  return SQ_DEFS[n2];
}
__name(sqDef, "sqDef");
function sqName(i) {
  const d = sqDef(i);
  return `[S\uC870${d.i}\xB7${d.label}${d.lev}x]`;
}
__name(sqName, "sqName");
function sqCfg(i) {
  const d = sqDef(i);
  const c = {
    ...DEF_CFG,
    lev: d.lev,
    marginPct: FULL_SEED_PCT,
    riskPct: d.risk,
    feePct: 0.05,
    makerFeePct: SQ_MAKER_FEE,
    tp1: 0.8,
    tp2: 1.8,
    sl: 0.5,
    tp1Frac: 0.6,
    trailPct: 0,
    trailAtrMult: 0.5,
    slAtrMult: 0,
    atrMode: false,
    strategyMode: "trend",
    emaFast: 20,
    emaSlow: 60,
    cooldownMin: 5,
    dayStopPct: 3,
    autoEvolve: false,
    volMin: 1,
    spikeGuard: true,
    fundingFilter: true,
    htfFilter: true,
    adxMin: 20,
    sweepMode: false,
    noRsi: false,
    rsiLongMin: 40,
    rsiLongMax: 55,
    rsiShortMin: 45,
    rsiShortMax: 60,
    rangeRsiLo: 32,
    rangeRsiHi: 68,
    bbTolPct: 0.05,
    sqSetup: d.key,
    sqIdx: d.i,
    sqVer: SQ_VER,
    sqTp1R: 1,
    sqTp2R: 2.2,
    beBuf: SQ_BE_BUF
  };
  if (d.key === "sweep") {
    c.tp1Frac = 0.7;
    c.adxMin = 0;
    c.volMin = 1.2;
  }
  if (d.key === "meanrev") {
    c.tp1Frac = 1;
    c.htfFilter = false;
    c.adxMin = 0;
    c.volMin = 0.8;
    c.trailAtrMult = 0;
    c.strategyMode = "range";
  }
  return c;
}
__name(sqCfg, "sqCfg");
function sqConforms(cfg) {
  const c = cfg || {};
  const d = SQ_DEFS.find((x) => x.i === Number(c.sqIdx));
  return !!d && c.sqSetup === d.key && Number(c.sqVer) === SQ_VER && Number(c.lev) === d.lev && Number(c.riskPct) === d.risk;
}
__name(sqConforms, "sqConforms");
function sqSignal(cfg, ind, trend, price2) {
  const s = cfg.sqSetup, r = Number(ind.rsi) || 0, ema20 = Number(ind.ema20) || 0;
  if (s === "trendpb") {
    if (!(ema20 > 0 && price2 > 0)) return null;
    if (trend === "up" && r >= cfg.rsiLongMin && r <= cfg.rsiLongMax && price2 <= ema20 * 1.0015) return "long";
    if (trend === "down" && r >= cfg.rsiShortMin && r <= cfg.rsiShortMax && price2 >= ema20 * 0.9985) return "short";
    return null;
  }
  if (s === "sweep") return ind.sweep || null;
  if (s === "meanrev") {
    const adx = ind.adx == null ? null : Number(ind.adx);
    if (adx == null || adx >= 18) return null;
    const bw = Number(ind.bbWidthPct) || 0;
    if (!(bw > 0 && bw <= 1.2)) return null;
    const tol = (Number(cfg.bbTolPct) || 0.05) / 100;
    if (ind.bbLower && price2 <= ind.bbLower * (1 + tol) && r <= Number(cfg.rangeRsiLo)) return "long";
    if (ind.bbUpper && price2 >= ind.bbUpper * (1 - tol) && r >= Number(cfg.rangeRsiHi)) return "short";
    return null;
  }
  return null;
}
__name(sqSignal, "sqSignal");
function sqGate(bot, ind, want, now) {
  const cfg = bot.cfg || {};
  if (Number(ind.volRatio) < Number(cfg.volMin || 0)) return `\uAC70\uB798\uB7C9 ${Number(ind.volRatio).toFixed(2)}x < ${cfg.volMin}x`;
  const ex = ind.exchange;
  if (ex && !ex.stale && ex.rank != null) {
    const rk = Number(ex.rank);
    if (want === "long" && rk >= SQ_CROWD_HI) return `\uAC70\uB798\uC18C \uB871 \uC3E0\uB9BC \uC0C1\uC704 ${Math.round(100 - rk)}% (rank ${rk})`;
    if (want === "short" && rk <= SQ_CROWD_LO) return `\uAC70\uB798\uC18C \uC20F \uC3E0\uB9BC \uC0C1\uC704 ${Math.round(rk)}% (rank ${rk})`;
  }
  const tr = Array.isArray(bot.trades) ? bot.trades : [];
  if (tr.length >= SQ_LOSS_STREAK) {
    const tail = tr.slice(-SQ_LOSS_STREAK);
    const lastExit = Number(tail[tail.length - 1].exitTs) || 0;
    if (tail.every((t) => Number(t.pnl) <= 0) && now - lastExit < SQ_PAUSE_MS) {
      return `${SQ_LOSS_STREAK}\uC5F0\uD328 \uD734\uC2DD (${Math.ceil((SQ_PAUSE_MS - (now - lastExit)) / 6e4)}\uBD84 \uB0A8\uC74C)`;
    }
  }
  return null;
}
__name(sqGate, "sqGate");
function sqTPSL(cfg, ind, price2, side) {
  const cl = /* @__PURE__ */ __name((v, lo, hi) => Math.round(Math.min(hi, Math.max(lo, Number(v) || 0)) * 100) / 100, "cl");
  const atr = Number(ind.atrPct) || 0;
  let sl;
  if (cfg.sqSetup === "sweep" && price2 > 0) {
    const ext = side === "long" ? Number(ind.lastL) : Number(ind.lastH);
    sl = ext > 0 ? cl(Math.abs(price2 - ext) / price2 * 100 + 0.05, 0.3, 1) : cl(atr, 0.35, 0.8);
  } else if (cfg.sqSetup === "meanrev") {
    sl = cl((Number(ind.bbWidthPct) || 0) * 0.6, 0.3, 0.8);
  } else sl = cl(atr, 0.35, 0.8);
  let tp1, tp2;
  if (cfg.sqSetup === "meanrev" && Number(ind.bbMid) > 0 && price2 > 0) {
    tp1 = cl(Math.abs(Number(ind.bbMid) - price2) / price2 * 100, SQ_MR_TP1_MIN, 1.2);
    tp2 = Math.round((tp1 + 0.4) * 100) / 100;
  } else {
    tp1 = Math.max(SQ_TP1_MIN, Math.round(sl * (Number(cfg.sqTp1R) || 1) * 100) / 100);
    tp2 = Math.max(Math.round((tp1 + 0.3) * 100) / 100, Math.round(sl * (Number(cfg.sqTp2R) || 2.2) * 100) / 100);
  }
  return { tp1, tp2, sl, atr: true };
}
__name(sqTPSL, "sqTPSL");
var BEAST_VER = 1;
var BEAST_N = 25;
var BEAST_EVICT_EQ = 1e7;
var BEAST_MAX_STAGES = 4;
var BEAST_SETUPS = [
  { key: "squeeze", label: "\uC2A4\uD034\uC988\uB3CC\uD30C" },
  { key: "oisweep", label: "OI\uC2A4\uC715\uBC18\uC804" },
  { key: "flowfade", label: "\uC218\uAE09\uC5ED\uD589" },
  { key: "volbreak", label: "\uAC70\uB798\uB7C9\uD3ED\uBC1C" },
  { key: "fundrev", label: "\uD380\uB529\uBC18\uC804" }
];
var BEAST_LEV_SET = [15, 20, 25, 30, 18];
var BEAST_STAGE_SET = [
  [1.2, 2.5, 4.5],
  [1, 2, 3.5, 5.5],
  [1.4, 3, 5],
  [1.1, 2.2, 4],
  [1.5, 3.2, 5.5, 8]
];
var BEAST_PYR_SET = [0.7, 0.65, 0.75, 0.8, 0.6];
var BEAST_ACT_SET = [1.5, 1.8, 2.2, 1.4, 2];
var BEAST_TRAIL_SET = [0.9, 1.2, 1.5, 1, 1.8];
var BEAST_ATR_SET = [0, 0, 1.2, 0, 1.5];
var BEAST_MARGIN_SET = [30, 25, 35, 40, 20];
var BEAST_SL_ATR = { squeeze: 1.6, oisweep: 1.1, flowfade: 1.3, volbreak: 1.5, fundrev: 1.2 };
var BEAST_SETUP_LABEL = { squeeze: "\uC2A4\uD034\uC988\uB3CC\uD30C", oisweep: "OI\uC2A4\uC715\uBC18\uC804", flowfade: "\uC218\uAE09\uC5ED\uD589", volbreak: "\uAC70\uB798\uB7C9\uD3ED\uBC1C", fundrev: "\uD380\uB529\uBC18\uC804" };
var BEAST_R1_ON = true;
var BEAST_R1_FRAC = 0.3;
var BEAST_R1_R = 1;
var BEAST_TRAIL_AFTER_R1 = 0.4;
var BEAST_GIVE_AFTER_R1 = 0.8;
var BEAST_GATE_ON = true;
var BEAST_VOL_MAX = 2.2;
var BEAST_RSI_MID_LO = 47;
var BEAST_RSI_MID_HI = 53;
var BEAST_SIDE_CAP = 3;
var BEAST_AB_NUMS = [3, 4, 14, 19];
var BEAST_OI_ALIGN = 1;
var BEAST_OI_POS_LOW = 0.45;
var BEAST_OI_POS_HIGH = 0.55;
var BEAST_OI_STRUCT = 1;
var BEAST_STRUCT_SL_BUF = 0.25;
var BEAST_STRUCT_SL_MIN = 0.6;
var BEAST_STRUCT_SL_MAX = 1.4;
var BEAST_OI_RISK_PCT = 2.4;
var BEAST_OI_SYNC_CAP = 1;
function beastAB(cfg) {
  return Number(cfg && cfg.beastNoR1) > 0;
}
__name(beastAB, "beastAB");
function beastDef(i) {
  const n2 = (Math.floor(Number(i) || 1) - 1) % BEAST_N + BEAST_N;
  const k = (n2 % BEAST_N + BEAST_N) % BEAST_N;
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
__name(beastDef, "beastDef");
function isBeast(x) {
  if (!x) return false;
  if (x.cfg && x.cfg.beastSetup) return true;
  if (x.bf === 1) return true;
  return false;
}
__name(isBeast, "isBeast");
function beastName(i) {
  const d = beastDef(i);
  return `[\uC57C\uC218${d.i}\xB7${d.label}${d.lev}x]`;
}
__name(beastName, "beastName");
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
__name(beastCfg, "beastCfg");
function beastConforms(cfg) {
  const c = cfg || {};
  if (!c.beastSetup || Number(c.beastVer) !== BEAST_VER) return false;
  const d = beastDef(c.beastIdx);
  return c.beastSetup === d.key && Number(c.lev) === d.lev && Number(c.beastIdx) === d.i;
}
__name(beastConforms, "beastConforms");
function beastSignal(cfg, ind, trend, price2) {
  if (!(Number(price2) > 0)) return null;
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
    if (!(bw > 0 && bw <= 1.6) || vol < 1.2) return null;
    if (trend === "up" && r >= 45) return "long";
    if (trend === "down" && r <= 55) return "short";
    return null;
  }
  if (s === "oisweep") {
    if (ind.sweep) return ind.sweep;
    if (BEAST_OI_ALIGN) {
      if (oi1 != null && oi1 <= -0.6) {
        const o = Number(ind.lastO), h = Number(ind.lastH), l = Number(ind.lastL);
        if (o > 0 && h > l) {
          const pos = (price2 - l) / (h - l);
          const t1 = ind.htfTrend && ind.htfTrend.trend;
          const htfOk = /* @__PURE__ */ __name((dir) => !t1 || t1 === "flat" || t1 !== (dir === "long" ? "down" : "up"), "htfOk");
          if (trend === "up" && pos <= BEAST_OI_POS_LOW && vol >= 1.1 && htfOk("long")) return "long";
          if (trend === "down" && pos >= BEAST_OI_POS_HIGH && vol >= 1.1 && htfOk("short")) return "short";
        }
      }
      return null;
    }
    if (oi1 != null && oi1 <= -0.6) {
      const o = Number(ind.lastO), h = Number(ind.lastH), l = Number(ind.lastL);
      if (o > 0 && h > l) {
        const pos = (price2 - l) / (h - l);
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
__name(beastSignal, "beastSignal");
function beastGate(bot, ind, want, now, opt) {
  const price2 = Number(ind.price) || 0;
  if (!(price2 > 0)) return "\uAC00\uACA9 \uC5C6\uC74C";
  if (!want) return "\uBC29\uD5A5 \uC5C6\uC74C";
  const cfg = bot && bot.cfg || {};
  if (beastAB(cfg)) return null;
  if (!BEAST_GATE_ON) return null;
  const setup = cfg.beastSetup || "";
  const vol = Number(ind.volRatio) || 0;
  const r = Number(ind.rsi) || 0;
  const vGate = Number(cfg.beastVolGate) || 0;
  if (vGate > 0 && vol < vGate) return `\uC800\uAC70\uB798\uB7C9 ${vol.toFixed(2)}x < ${vGate}x (\uC624\uB2F5 \uB178\uD2B8)`;
  if (vol >= BEAST_VOL_MAX) return `\uACFC\uC5F4 \uAC70\uB798\uB7C9 ${vol.toFixed(2)}x \u2265 ${BEAST_VOL_MAX}x`;
  const fade = setup === "oisweep" || setup === "flowfade" || setup === "fundrev";
  if (!fade && r > BEAST_RSI_MID_LO && r < BEAST_RSI_MID_HI) return `\uC911\uB9BD RSI ${r.toFixed(1)} (${BEAST_SETUP_LABEL[setup] || setup})`;
  const htf = ind.htfTrend && ind.htfTrend.trend;
  const htfOn = !fade || Number(cfg.beastHtfGate) > 0;
  if (htfOn && htf && htf !== "flat" && (want === "long" && htf === "down" || want === "short" && htf === "up")) return `1h \uC5ED\uD589(${htf})`;
  const bo = opt && opt.beastOpen ? opt.beastOpen : null;
  if (bo && Number(bo[want] || 0) >= BEAST_SIDE_CAP) return `\uAC19\uC740 \uBC29\uD5A5 \uD3EC\uC9C0\uC158 ${Number(bo[want]) || 0}\uAC1C (\uC0C1\uD55C ${BEAST_SIDE_CAP})`;
  return null;
}
__name(beastGate, "beastGate");
function beastTPSL(cfg, ind, price2, side) {
  const atr = Number(ind.atrPct) || 0;
  const mult = Number(cfg.beastSlAtr) || 1.3;
  const raw = atr > 0 ? atr * mult : 1.2;
  let sl = Math.round(Math.min(1.8, Math.max(0.6, raw)) * 100) / 100;
  if (BEAST_OI_STRUCT && cfg && cfg.beastSetup === "oisweep") {
    const px = Number(price2) || 0;
    const h = Number(ind.lastH), l = Number(ind.lastL);
    if (px > 0 && h > l) {
      const bufPct = (atr > 0 ? atr : 0.3) * BEAST_STRUCT_SL_BUF;
      const d = side === "long" ? (px - l * (1 - bufPct / 100)) / px * 100 : (h * (1 + bufPct / 100) - px) / px * 100;
      const struct = Math.max(Number(d) || 0, raw);
      sl = Math.round(Math.min(BEAST_STRUCT_SL_MAX, Math.max(BEAST_STRUCT_SL_MIN, struct)) * 100) / 100;
    }
  }
  return { tp1: 999, tp2: 999, sl, atr: true };
}
__name(beastTPSL, "beastTPSL");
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
  p.r1Done = 0;
  p.peakPx = p.entryPx;
  p.firstPx = p.entryPx;
  return p;
}
__name(beastPosInit, "beastPosInit");
function beastAdd(bot, price2, amt, now) {
  const p = bot.pos;
  if (!p || !(price2 > 0)) return 0;
  price2 = slipPx(price2, p.side, true);
  const feePct = Number(bot.cfg.feePct) || 0.05;
  const margin = capMargin(bot.cash, amt, p.lev, feePct);
  const fee = margin * p.lev * feePct / 100;
  if (!(margin >= 1e4) || margin + fee > bot.cash + 1e-6) return 0;
  const addQty = margin * p.lev / price2;
  const qty = p.qty + addQty;
  p.entryPx = qty > 0 ? (p.entryPx * p.qty + price2 * addQty) / qty : price2;
  p.qty = qty;
  p.margin += margin;
  p.initMargin += margin;
  p.entryFee += fee;
  bot.cash -= margin + fee;
  p.legs = (Number(p.legs) || 1) + 1;
  syncPosPrices(p);
  return margin;
}
__name(beastAdd, "beastAdd");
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
  const price2 = Number(p.markPx) || 0;
  if (price2 > 0) next = dir > 0 ? Math.min(next, price2 * 0.9995) : Math.max(next, price2 * 1.0005);
  p.slPx = Math.round(next * 100) / 100;
  p.tp1Done = 1;
  return p.slPx;
}
__name(beastLockSl, "beastLockSl");
function beastManage(bot, now, ind, evs) {
  const p = bot.pos, cfg = bot.cfg || {};
  if (!p) return null;
  const ev = evs || [];
  const price2 = Number(ind.price) || 0;
  if (!(price2 > 0)) return null;
  const dir = p.side === "long" ? 1 : -1;
  if (!(Number(p.firstPx) > 0)) p.firstPx = p.entryPx;
  if (!(Number(p.peakPx) > 0)) p.peakPx = p.entryPx;
  const m1 = ind.m1 || null;
  const hi = m1 && Number(m1.hi) > 0 ? Math.max(price2, Number(m1.hi)) : price2;
  const lo = m1 && Number(m1.lo) > 0 ? Math.min(price2, Number(m1.lo)) : price2;
  const fav = dir > 0 ? hi : lo;
  const adv = dir > 0 ? lo : hi;
  p.markPx = price2;
  p.peakPx = dir > 0 ? Math.max(Number(p.peakPx) || fav, fav) : Math.min(Number(p.peakPx) || fav, fav);
  const firstPct = /* @__PURE__ */ __name((x) => (Number(x) - p.firstPx) / p.firstPx * 100 * dir, "firstPct");
  const entryPct = /* @__PURE__ */ __name((x) => (Number(x) - p.entryPx) / p.entryPx * 100 * dir, "entryPct");
  p.peakPct = Math.round(entryPct(p.peakPx) * 100) / 100;
  const stages = Array.isArray(cfg.beastStage) ? cfg.beastStage : [];
  const maxSt = Math.min(BEAST_MAX_STAGES, stages.length);
  let guard = 0;
  while ((Number(p.pyrStage) || 0) < maxSt && guard++ < BEAST_MAX_STAGES) {
    const nextStage = (Number(p.pyrStage) || 0) + 1;
    if (firstPct(price2) < Number(stages[nextStage - 1])) break;
    const upnl = p.qty * (price2 - p.entryPx) * dir;
    const amt = Math.max(0, upnl) * (Number(p.pyrFrac) || 0.7);
    const added = amt > 0 ? beastAdd(bot, price2, amt, now) : 0;
    if (!(added > 0)) break;
    p.pyrStage = nextStage;
    beastLockSl(bot);
    p.peakPct = Math.round(entryPct(p.peakPx) * 100) / 100;
    log(bot, "entry", `\u{1F525} ${nextStage}\uB2E8 \uBD88\uD0C0\uAE30 @ ${fmt(price2)} \xB7 \uBBF8\uC2E4\uD604 ${fmt(Math.max(0, upnl))}\uC6D0\uC758 ${Math.round((Number(p.pyrFrac) || 0.7) * 100)}% ${fmt(added)}\uC6D0 \uC7AC\uD22C\uC785 \xB7 \uC99D\uAC70\uAE08 ${fmt(p.margin)}\uC6D0 \xB7 \uD3C9\uB2E8 ${fmt(p.entryPx)} \xB7 SL ${Math.round(p.slPx * 100) / 100}`);
    ev.push({ ts: now, id: bot.id, n: bot.name, type: "entry", side: p.side, px: Math.round(price2 * 100) / 100, lev: p.lev, leg: p.legs, stage: nextStage, msg: `\u{1F525} ${nextStage}\uB2E8 \uBD88\uD0C0\uAE30 \xB7 \uC7AC\uD22C\uC785 ${fmt(added)}\uC6D0` });
  }
  const slPx = Number(p.slPx) || 0;
  const slHit = slPx > 0 && (dir > 0 ? adv <= slPx : adv >= slPx);
  const peakPx = Number(p.peakPx) || price2;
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
    log(bot, "risk", `\u{1FA78} ${reason === "BE" ? "\uC7A0\uAE08 \uC190\uC808(\uBCF8\uC808 \uC704)" : "\uC190\uC808"} @ ${fmt(slPx)} \xB7 \uBD88\uD0C0\uAE30 ${Number(p.pyrStage) || 0}\uB2E8 \xB7 \uACE0\uC810 ${firstPct(peakPx).toFixed(2)}%`, { reason });
    return reason;
  }
  const useR1 = BEAST_R1_ON && !beastAB(cfg);
  const slD = Number(p.s0) > 0 ? Number(p.s0) : Number(cfg.sl) || 0.6;
  if (useR1 && !p.r1Done && bot.pos && Number(p.qty) > 0) {
    const r1Px = p.firstPx * (1 + dir * (slD * BEAST_R1_R) / 100);
    if (dir > 0 ? fav >= r1Px : fav <= r1Px) {
      const fillPx = dir > 0 ? Math.max(price2, r1Px) : Math.min(price2, r1Px);
      const got = closePortion(bot, fillPx, BEAST_R1_FRAC);
      p.r1Done = 1;
      p.tp1Done = 1;
      const be = p.side === "long" ? p.entryPx * 1.0005 : p.entryPx * 0.9995;
      p.slPx = p.side === "long" ? Math.max(Number(p.slPx) || 0, be) : Math.min(Number(p.slPx) || 1e12, be);
      log(bot, "exit", `\u{1FA79} 1R \uC775\uC808 \xB7 ${Math.round(BEAST_R1_FRAC * 100)}% @ ${fmt(fillPx)} (${firstPct(fillPx).toFixed(2)}% = ${(firstPct(fillPx) / slD).toFixed(2)}R \xB7 ${got ? fmt(got.pnl) + "\uC6D0" : "-"}) \xB7 \uB0A8\uC740 \uBB3C\uB7C9 SL \uBCF8\uC808 ${Math.round(p.slPx * 100) / 100}`);
      ev.push({ ts: now, id: bot.id, n: bot.name, type: "tp1", side: p.side, px: Math.round(fillPx * 100) / 100, ret: Math.round((got ? got.pnl / Math.max(1, got.margin) : 0) * 1e4) / 100, msg: `\u{1FA79} 1R \uC775\uC808 ${Math.round(BEAST_R1_FRAC * 100)}%` });
    }
  }
  const r1Done = useR1 && !!p.r1Done;
  const actPct = r1Done ? slD * BEAST_TRAIL_AFTER_R1 : Number(p.trailAct);
  const givePct = r1Done ? Math.max(0.2, slD * BEAST_GIVE_AFTER_R1) : Number(p.trailPct) || 0;
  const trailOn = actPct > 0 && firstPct(peakPx) >= actPct;
  p.trailOn = trailOn ? 1 : 0;
  const trailHit = trailOn && drop >= givePct;
  if (trailHit && bot.pos) {
    finishTrade(bot, now, price2, "TRAIL", ev);
    log(bot, "risk", `\u{1F3AF} \uD2B8\uB808\uC77C\uB9C1 \uCCAD\uC0B0 \xB7 \uACE0\uC810 $${fmt(peakPx)} (${firstPct(peakPx).toFixed(2)}%) \u2192 \uB418\uB3CC\uB9BC ${drop.toFixed(2)}% \u2265 ${givePct}% \xB7 \uBD88\uD0C0\uAE30 ${Number(p.pyrStage) || 0}\uB2E8${r1Done ? " \xB7 1R \uC775\uC808 \uD6C4 \uC9E7\uC740 \uD2B8\uB808\uC77C" : ""}`, { reason: "TRAIL" });
    return "TRAIL";
  }
  return null;
}
__name(beastManage, "beastManage");
function newBeastBot(id, i, now, gen, parent, notes) {
  const d = beastDef(i);
  const cfg = beastCfg(d.i);
  const pName = parent && (parent.name || parent.n) ? String(parent.name || parent.n) : "";
  if (parent && parent.cfg && parent.cfg.beastSetup) {
    const pc = parent.cfg;
    if (Array.isArray(pc.beastStage) && pc.beastStage.length) cfg.beastStage = pc.beastStage.slice(0, BEAST_MAX_STAGES);
    if (Number(pc.beastPyr) > 0) cfg.beastPyr = Number(pc.beastPyr);
    if (Number(pc.beastTrailAct) > 0) cfg.beastTrailAct = Number(pc.beastTrailAct);
    if (Number(pc.beastTrail) > 0) cfg.beastTrail = Number(pc.beastTrail);
    if (Number(pc.lev) >= 15 && Number(pc.lev) <= 30) cfg.lev = Number(pc.lev);
  } else if (parent) {
    const pf = Number(parent.pf) || 0;
    const ret = Number(parent.retPct) || 0;
    if (pf >= 1.2 && ret > 0) cfg.beastSlAtr = Math.round(Math.max(0.9, Number(cfg.beastSlAtr) - 0.15) * 10) / 10;
    else if (pf < 1) cfg.beastPyr = Math.min(0.85, Math.round((Number(cfg.beastPyr) + 0.05) * 100) / 100);
  }
  let nx = "";
  if (notes) {
    const top = deathTop(notes, 3).map((t) => t.key);
    if (top.includes("lowVolChop")) {
      cfg.beastVolGate = Math.max(1.2, Number(cfg.beastVolGate) || 0);
      nx += ` \xB7 \uC800\uAC70\uB798\uB7C9 \uBB38\uD131 ${cfg.beastVolGate}x`;
    }
    if (top.includes("counterTrend")) {
      cfg.beastHtfGate = 1;
      nx += " \xB7 1h \uC815\uB82C \uC694\uAD6C";
    }
    if (top.includes("highLevLoss")) {
      cfg.beastSlAtr = Math.min(2, Math.round(((Number(cfg.beastSlAtr) || 1.3) + 0.2) * 10) / 10);
      nx += ` \xB7 SL ${cfg.beastSlAtr}\xD7ATR`;
    }
  }
  const bot = newBot(id, beastName(d.i).slice(0, 24), "APEX \uC57C\uC218", now, {
    cfg,
    seed: DEF_SEED,
    gen: gen || 1,
    mx: null,
    highlev: true,
    hlGroup: "",
    strat: "beast",
    tier: "\uC57C\uC218",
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
  log(bot, "config", `\u{1F981} \uC57C\uC218 ${d.i} \uD22C\uC785 \xB7 ${d.label} \xB7 ${cfg.lev}x \xB7 \uBD88\uD0C0\uAE30 ${stages.join("/")}% \xD7\uCD5C\uB300 ${stages.length}\uB2E8 (\uBBF8\uC2E4\uD604 ${Math.round((Number(cfg.beastPyr) || 0.7) * 100)}% \uC7AC\uD22C\uC785) \xB7 TP \uCC9C\uC7A5 OFF \xB7 \uD2B8\uB808\uC77C ${cfg.beastTrailAct}% \uD65C\uC131/${Number(cfg.beastAtrTrail) > 0 ? cfg.beastAtrTrail + "\xD7ATR" : cfg.beastTrail + "%"} \xB7 1,000\uB9CC \uC6D0 \uC774\uD558\uB9CC \uD1F4\uCD9C${pName ? ` \xB7 \uBD80\uBAA8 ${pName}` : ""}${nx ? ` \xB7 \u{1F9EC} \uC624\uB2F5 \uB178\uD2B8 \uC2B9\uACC4:${nx}` : ""}`);
  return bot;
}
__name(newBeastBot, "newBeastBot");
function pickBeastParent(idx, excludeId) {
  let best = null, bestScore = -1e12;
  for (const id of idx && idx.order || []) {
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
__name(pickBeastParent, "pickBeastParent");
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
__name(beastSlotId, "beastSlotId");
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
  if (all.length < 12) return { ...out, ok: false, error: `\uBD07\uC744 \uCDA9\uBD84\uD788 \uC77D\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4(${all.length}\uBA85) \u2014 \uC800\uC7A5\uC18C \uC0C1\uD0DC\uB97C \uD655\uC778\uD558\uC138\uC694` };
  const byIdx = /* @__PURE__ */ new Map();
  for (const x of all.filter((x2) => isBeast(x2.b) && !isBankkul(x2.b) && !isUserBot(x2.b))) {
    const k = Number(x.b.beast) || Number(x.b.cfg && x.b.cfg.beastIdx || 0);
    if (!(k >= 1 && k <= BEAST_N)) continue;
    const cur = byIdx.get(k);
    if (!cur || String(cur.b.name) !== beastName(k) && String(x.b.name) === beastName(k)) byIdx.set(k, x);
  }
  const fresh = /* @__PURE__ */ __name((x, d) => !!x && !!x.b && !x.b.bankrupt && beastConforms(x.b.cfg) && x.b.name === beastName(d.i), "fresh");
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
__name(leagueBeast25, "leagueBeast25");
var DEFAULT_RESTORE_CFG = {
  lev: 5,
  marginPct: 98,
  tp1: 1.2,
  tp2: 2.5,
  sl: 0.8,
  tp1Frac: 0.5,
  emaFast: 20,
  emaSlow: 60,
  volMin: 1.2,
  rsiLongMin: 35,
  rsiLongMax: 48,
  rsiShortMin: 52,
  rsiShortMax: 65,
  strategyMode: "auto",
  autoEvolve: true,
  cooldownMin: 0,
  dayStopPct: 100,
  feePct: 0.05
};
var DEFAULT_BEAST_KEYS = ["beastSetup", "beastIdx", "beastVer", "beastStage", "beastPyr", "beastTrailAct", "beastTrail", "beastAtrTrail", "beastSlAtr", "beastNoR1", "beastVolGate", "beastHtfGate"];
async function leagueBeastAB(idx, now) {
  const out = { ok: true, nums: BEAST_AB_NUMS.slice(), ids: [], names: [] };
  const datas = {};
  for (let i = 0; i < SHARDS; i++) datas[i] = await readShard(i);
  const dirty = {};
  for (let i = 0; i < SHARDS; i++) {
    for (const id of Object.keys(datas[i].bots || {})) {
      const b = datas[i].bots[id];
      if (!b || !isBeast(b) || isBankkul(b) || isUserBot(b)) continue;
      const n2 = Number(b.cfg && b.cfg.beastIdx) || Number(b.beast) || 0;
      if (!BEAST_AB_NUMS.includes(n2)) continue;
      out.ids.push(id);
      if (Number(b.cfg.beastNoR1) > 0) {
        out.names.push(`${b.name} (\uC720\uC9C0)`);
        continue;
      }
      b.cfg.beastNoR1 = 1;
      log(b, "config", `\u{1F9EA} A/B \uB300\uC870\uAD70 \u2014 v8.4 \uADDC\uCE59 \uADF8\uB300\uB85C \uC720\uC9C0(P1 1R \uC775\uC808\xB7P2 \uC9C4\uC785 \uAC8C\uC774\uD2B8 \uC81C\uC678) \xB7 \uAC19\uC740 \uC2E0\uD638\uC5D0\uC11C \uD328\uCE58 \uD6A8\uACFC\uB97C \uBD84\uB9AC \uCE21\uC815`);
      idxSync(idx, b, i);
      dirty[i] = 1;
      out.names.push(b.name);
    }
  }
  for (const k of Object.keys(dirty)) await saveShard(Number(k), datas[k]);
  if (Object.keys(dirty).length) await writeIndex(idx);
  return out;
}
__name(leagueBeastAB, "leagueBeastAB");
async function leagueBeastABJoin(idx, now) {
  const out = { ok: true, changed: 0, ids: [], names: [], nums: BEAST_AB_NUMS.slice() };
  const datas = {};
  for (let i = 0; i < SHARDS; i++) datas[i] = await readShard(i);
  const dirty = {};
  for (let i = 0; i < SHARDS; i++) {
    for (const id of Object.keys(datas[i].bots || {})) {
      const b = datas[i].bots[id];
      if (!b || !b.cfg || !(Number(b.cfg.beastNoR1) > 0)) continue;
      delete b.cfg.beastNoR1;
      log(b, "config", "\u{1F9EA} A/B \uB300\uC870\uAD70 \uC885\uB8CC \u2192 v8.5 \uADDC\uCE59 \uD569\uB958 \xB7 1R 30% \uBD80\uBD84\uC775\uC808 + \uBCF8\uC808 \uC7A0\uAE08 + \uC9E7\uC740 \uD2B8\uB808\uC77C \xB7 \uC9C4\uC785 \uAC8C\uC774\uD2B8(\uACFC\uC5F4\uAC70\uB798\uB7C9\xB7\uC911\uB9BD RSI\xB71h \uC5ED\uD589\xB7\uAC19\uC740 \uBC29\uD5A5 3\uBD07) \uC801\uC6A9");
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
__name(leagueBeastABJoin, "leagueBeastABJoin");
async function restoreDefaultBot(idx, now) {
  const data = await readShard(0);
  const bot = data.bots && data.bots["default"];
  if (!bot) return { ok: false, error: "default \uBD07 \uC5C6\uC74C" };
  const cfg = bot.cfg || {};
  if (!cfg.beastSetup && !(Number(bot.beast) > 0)) return { ok: true, changed: 0, note: "\uC774\uBBF8 \uC815\uC0C1" };
  const before = { lev: cfg.lev, marginPct: cfg.marginPct, tp1: cfg.tp1, sl: cfg.sl, beastSetup: cfg.beastSetup };
  for (const k of DEFAULT_BEAST_KEYS) delete cfg[k];
  Object.assign(cfg, DEFAULT_RESTORE_CFG);
  bot.cfg = cfg;
  bot.beast = 0;
  delete bot.beastVer;
  log(bot, "config", `\u{1F6E0} \uC124\uC815 \uBCF5\uAD6C \u2014 \uC57C\uC218${before.beastSetup ? "8" : ""} \uC124\uC815( ${before.lev}x \xB7 \uBE44\uC911 ${before.marginPct}% \xB7 TP ${before.tp1} \xB7 SL ${before.sl}% \xB7 ${before.beastSetup} )\uC744 \uC9C0\uC6B0\uACE0 \uC6D0\uB798 5\uBD84\uBD09 \uC804\uB7B5\uC73C\uB85C \uBCF5\uADC0 \xB7 ${cfg.lev}x \xB7 TP ${cfg.tp1}/${cfg.tp2}% \xB7 SL ${cfg.sl}% \xB7 RSI ${cfg.rsiLongMin}~${cfg.rsiLongMax}/${cfg.rsiShortMin}~${cfg.rsiShortMax} \xB7 volMin ${cfg.volMin}x \xB7 \uC790\uB3D9 \uBAA8\uB4DC`);
  data.bots["default"] = bot;
  await saveShard(0, data);
  idxSync(idx, bot, 0);
  await writeIndex(idx);
  return { ok: true, changed: 1, id: "default", name: bot.name, before, after: { lev: cfg.lev, marginPct: cfg.marginPct, tp1: cfg.tp1, tp2: cfg.tp2, sl: cfg.sl, rsi: [cfg.rsiLongMin, cfg.rsiLongMax, cfg.rsiShortMin, cfg.rsiShortMax], volMin: cfg.volMin } };
}
__name(restoreDefaultBot, "restoreDefaultBot");
var BANK_VER = 1;
var BANK_SRC = 8;
var BANK_NAME = "\uBC18\uAFC0";
var BANK_MARGIN_PCT = 30;
function isBankkul(x) {
  if (!x) return false;
  if (Number(x.bankkul) > 0) return true;
  if (x.cfg && Number(x.cfg.bankkul) > 0) return true;
  return String(x.name || x.n || "") === BANK_NAME;
}
__name(isBankkul, "isBankkul");
function bankkulCfg() {
  const d = beastDef(BANK_SRC);
  const cfg = beastCfg(BANK_SRC);
  cfg.marginPct = BANK_MARGIN_PCT;
  cfg.invertSignal = 1;
  cfg.bankkul = 1;
  cfg.bankkulSrc = d.i;
  return cfg;
}
__name(bankkulCfg, "bankkulCfg");
function newBankkulBot(id, now, gen) {
  const cfg = bankkulCfg();
  const bot = newBot(id, BANK_NAME, "APEX \uC57C\uC218", now, {
    cfg,
    seed: DEF_SEED,
    gen: gen || 1,
    mx: null,
    highlev: true,
    hlGroup: "",
    strat: "beast",
    tier: "\uC57C\uC218",
    filt: "oisweep",
    grp: "highlev",
    tag: "highlev",
    filters: DEF_FILTERS(),
    allocMode: null
  });
  bot.beast = BANK_SRC;
  bot.beastVer = BEAST_VER;
  bot.bankkul = 1;
  bot.hlGroup = "";
  bot.enabled = true;
  log(bot, "config", `\u{1F36F} \uBC18\uAFC0 \uD22C\uC785 \xB7 [\uC57C\uC218${BANK_SRC}\xB7${BEAST_SETUP_LABEL.oisweep}25x] \uC815\uBC18\uB300 \xB7 1\uC5B5 \uC6D0 \xB7 ${cfg.lev}x \xB7 \uC2E0\uD638 \uBC18\uC804(\uB871\u2194\uC20F) \xB7 \uBD88\uD0C0\uAE30 ${(cfg.beastStage || []).join("/")}% \xD7\uCD5C\uB300 ${(cfg.beastStage || []).length}\uB2E8 (\uBBF8\uC2E4\uD604 ${Math.round(Number(cfg.beastPyr) * 100)}% \uC7AC\uD22C\uC785) \xB7 TP \uCC9C\uC7A5 OFF \xB7 \uD2B8\uB808\uC77C ${cfg.beastTrailAct}% \uD65C\uC131/${Number(cfg.beastAtrTrail) > 0 ? cfg.beastAtrTrail + "\xD7ATR" : cfg.beastTrail + "%"} \xB7 1,000\uB9CC \uC6D0 \uC774\uD558\uB9CC \uD1F4\uCD9C`);
  return bot;
}
__name(newBankkulBot, "newBankkulBot");
async function leagueBankkul(idx, now, server) {
  const out = { ok: true, ver: BANK_VER, created: 0, kept: 0, id: null, name: BANK_NAME, src: BANK_SRC, lev: 25, seed: DEF_SEED, total: 0 };
  const datas = {};
  for (let i = 0; i < SHARDS; i++) datas[i] = await readShard(i);
  const all = [];
  for (let i = 0; i < SHARDS; i++) {
    for (const id2 of Object.keys(datas[i].bots || {})) {
      const b = datas[i].bots[id2];
      if (!b) continue;
      if (!b.id) b.id = id2;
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
  if (out.total >= BOT_CAP) return { ...out, ok: false, error: `\uC2AC\uB86F \uC0C1\uD55C ${out.total}/${BOT_CAP} \u2014 \uBC18\uAFC0\uC744 \uB123\uC744 \uC790\uB9AC\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4` };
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
__name(leagueBankkul, "leagueBankkul");
function isWrongTest(x) {
  if (!x) return false;
  if (Number(x.wt) > 0) return true;
  if (x.cfg && x.cfg.wtSetup) return true;
  return String(x.name || x.n || "").startsWith(WT_NAME_PREFIX);
}
__name(isWrongTest, "isWrongTest");
function wtDef(i) {
  const n2 = ((Math.floor(Number(i) || 1) - 1) % WT_N + WT_N) % WT_N;
  return WT_DEFS[n2];
}
__name(wtDef, "wtDef");
function wrongtestCfg(i) {
  const d = wtDef(i);
  const tp1 = wtTP1Of(d.i), sl = wtSLOF(d.i);
  return {
    ...DEF_CFG,
    lev: d.lev,
    marginPct: FULL_SEED_PCT,
    tp1,
    tp2: Math.round((tp1 + 0.6) * 100) / 100,
    sl,
    tp1Frac: 1,
    trailPct: 0,
    slAtrMult: 0,
    strategyMode: "trend",
    emaFast: 20,
    emaSlow: 60,
    cooldownMin: 0,
    volMin: d.volMin == null ? WT_VOL_MIN : d.volMin,
    spikeGuard: true,
    htfFilter: d.htf === false ? false : true,
    dayStopPct: 100,
    feePct: 0.05,
    autoEvolve: true,
    atrMode: false,
    atrSlMult: 1.2,
    fundingFilter: false,
    sweepMode: d.key === "sweep",
    adxMin: 0,
    noRsi: false,
    rsiLongMin: WT_RSI_COLD,
    rsiLongMax: WT_RSI_HOT,
    rsiShortMin: WT_RSI_COLD,
    rsiShortMax: WT_RSI_HOT,
    rangeRsiLo: 38,
    rangeRsiHi: 62,
    bbTolPct: 0.15,
    wtCut: true,
    wtSetup: d.key,
    wtIdx: d.i,
    wtVer: WT_VER
  };
}
__name(wrongtestCfg, "wrongtestCfg");
function wtConforms(cfg) {
  const c = cfg || {};
  const d = WT_DEFS.find((x) => x.key === c.wtSetup);
  if (!d || !c.wtCut) return false;
  const volNeed = d.volMin == null ? WT_VOL_MIN : d.volMin;
  const htfNeed = d.htf === false ? false : true;
  return Number(c.volMin) === volNeed && !!c.htfFilter === htfNeed && !!c.spikeGuard && Number(c.tp1Frac) === 1 && Number(c.marginPct) === FULL_SEED_PCT && Number(c.rsiLongMax) === WT_RSI_HOT && Number(c.rsiShortMin) === WT_RSI_COLD && Number(c.tp1) === wtTP1Of(d.i) && Number(c.sl) === wtSLOF(d.i) && Number(c.lev) === d.lev;
}
__name(wtConforms, "wtConforms");
function wtName(i) {
  const d = wtDef(i);
  return `[\uC624\uB2F5\uD14C\uC2A4\uD2B8${d.i}\xB7${d.label}]`;
}
__name(wtName, "wtName");
function wtSignal(cfg, ind, trend, price2, rlx) {
  const s = cfg && cfg.wtSetup ? cfg.wtSetup : "base";
  const r = Number(ind.rsi) || 0;
  const v = Number(ind.volRatio) || 0;
  const volSig = rlx ? Math.max(IDLE_VOL_FLOOR, Math.min(WT_VOLX_MIN, Number(rlx.volMin) || WT_VOLX_MIN)) : WT_VOLX_MIN;
  const rsiLo = rlx ? Math.max(5, WT_RSI_EXIT_LO - 3) : WT_RSI_EXIT_LO;
  const rsiHi = rlx ? Math.min(95, WT_RSI_EXIT_HI + 3) : WT_RSI_EXIT_HI;
  const devNeed = rlx ? Math.max(0.2, Math.round((WT_EMA_DEV - 0.1) * 100) / 100) : WT_EMA_DEV;
  const vrevNeed = rlx ? Math.max(0.15, Math.round((WT_VREV_MOVE - 0.08) * 100) / 100) : WT_VREV_MOVE;
  const fHot = rlx ? WT_FUND_HOT / 2 : WT_FUND_HOT, fCold = rlx ? WT_FUND_COLD / 2 : WT_FUND_COLD;
  const htf = ind.htfTrend && ind.htfTrend.trend && ind.htfTrend.trend !== "flat" ? ind.htfTrend.trend : null;
  const adx = ind.adx == null ? null : Number(ind.adx);
  const fdr = ind.fundingRate == null ? 0 : Number(ind.fundingRate);
  const o = Number(ind.lastO), c = Number(ind.lastClose), po = Number(ind.prevO), pc = Number(ind.prevC);
  const barUp = o > 0 && c > 0 ? c > o : false, barDown = o > 0 && c > 0 ? c < o : false;
  if (s === "pullback1h") {
    if (!htf) return null;
    if (r < 40 || r > 60) return null;
    if (htf === "up" && price2 <= Number(ind.ema20)) return "long";
    if (htf === "down" && price2 >= Number(ind.ema20)) return "short";
    return null;
  }
  if (s === "bb") {
    const tol = (cfg.bbTolPct == null ? 0.15 : Number(cfg.bbTolPct)) / 100;
    if (ind.bbLower && price2 <= ind.bbLower * (1 + tol) && r <= 40) return "long";
    if (ind.bbUpper && price2 >= ind.bbUpper * (1 - tol) && r >= 60) return "short";
    return null;
  }
  if (s === "sweep") return ind.sweep || null;
  if (s === "volx") {
    if (v < volSig) return null;
    if (trend === "up" && barUp && (!(Number(price2) > 0) || Number(price2) >= Number(ind.ema20))) return "long";
    if (trend === "down" && barDown && (!(Number(price2) > 0) || Number(price2) <= Number(ind.ema20))) return "short";
    return null;
  }
  if (s === "adx") {
    if (adx == null || adx < 25) return null;
    return trend === "up" ? "long" : trend === "down" ? "short" : null;
  }
  if (s === "vrev") {
    if (!(o > 0 && c > 0 && po > 0 && pc > 0)) return null;
    const bodyNow = (c - o) / o * 100;
    const gapPrev = (o - pc) / pc * 100;
    const barPrev = (pc - po) / po * 100;
    const drop = Math.min(gapPrev, barPrev);
    const rise = Math.max(gapPrev, barPrev);
    if (drop <= -vrevNeed && bodyNow > 0 && v >= volSig) return "long";
    if (rise >= vrevNeed && bodyNow < 0 && v >= volSig) return "short";
    return null;
  }
  if (s === "emad") {
    const ema20 = Number(ind.ema20) || 0;
    const px = Number(price2) > 0 ? Number(price2) : c;
    if (!(ema20 > 0 && px > 0)) return null;
    const dev = (px - ema20) / ema20 * 100;
    if (dev >= devNeed && barDown) return "short";
    if (dev <= -devNeed && barUp) return "long";
    return null;
  }
  if (s === "cross") {
    if (trend === "up" && price2 >= Number(ind.ema20)) return "long";
    if (trend === "down" && price2 <= Number(ind.ema20)) return "short";
    return null;
  }
  if (s === "funding") {
    if (fdr >= fHot) return "short";
    if (fdr <= fCold) return "long";
    return null;
  }
  if (s === "retrace") {
    const mv = Number(ind.move15Pct) || 0;
    if (mv < 0.5) return null;
    if (ind.move15Dir === "down" && ind.low15) {
      const back = (price2 - ind.low15) / ind.low15 * 100;
      if (back >= 0.1 && back <= 0.3) return "long";
    }
    if (ind.move15Dir === "up" && ind.high15) {
      const back = (ind.high15 - price2) / ind.high15 * 100;
      if (back >= 0.1 && back <= 0.3) return "short";
    }
    return null;
  }
  if (s === "rsiexit") {
    const rp = ind.rsiPrev == null ? null : Number(ind.rsiPrev);
    if (rp == null) return null;
    if (rp <= rsiLo && r > rsiLo) return "long";
    if (rp >= rsiHi && r < rsiHi) return "short";
    return null;
  }
  if (trend === "up" && r >= WT_RSI_COLD && r <= WT_RSI_HOT) return "long";
  if (trend === "down" && r >= WT_RSI_COLD && r <= WT_RSI_HOT) return "short";
  return null;
}
__name(wtSignal, "wtSignal");
function hlConforms(cfg, group) {
  const c = cfg || {};
  if (c.wtSetup) return wtConforms(c);
  if (c.sqSetup) return sqConforms(c);
  const lev = Number(c.lev) || 0, tp1 = Number(c.tp1), fr = Number(c.tp1Frac);
  const base = lev >= 20 && lev <= 70 && Number(c.volMin) === 0 && !c.spikeGuard && Number(c.cooldownMin) === 0 && !c.htfFilter && tp1 >= HL_TP1_MIN - 1e-9 && tp1 <= HL_TP1_MAX + 1e-9 && Math.abs(fr - HL_TP1_FULL) < 1e-9;
  if (!base) return false;
  if (group == null) return true;
  const g = HL_GROUPS.includes(group) ? group : "A";
  if (Number(c.marginPct) !== hlGroupMargin(g, lev)) return false;
  if (g === "C" ? !(Number(c.slAtrMult) > 0) : Number(c.slAtrMult) !== 0) return false;
  return true;
}
__name(hlConforms, "hlConforms");
function highlevMutate(srcCfg, rnd, group) {
  const r = typeof rnd === "function" ? rnd : Math.random;
  if (srcCfg && srcCfg.wtSetup) return wrongtestCfg(Number(srcCfg.wtIdx) || 1);
  if (srcCfg && srcCfg.sqSetup) return sqCfg(Number(srcCfg.sqIdx) || 1);
  const c = JSON.parse(JSON.stringify(srcCfg || {}));
  const g = HL_GROUPS.includes(group) ? group : hlGroupOf({ cfg: c });
  const cur = Number(c.lev) || 30;
  const at = HL_LEVS.reduce((best, L, i) => Math.abs(L - cur) < Math.abs(HL_LEVS[best] - cur) ? i : best, 0);
  const nx = Math.max(0, Math.min(HL_LEVS.length - 1, at + (r() < 0.5 ? -1 : 1)));
  c.lev = HL_LEVS[nx];
  const jit = /* @__PURE__ */ __name((v, d, lo, hi) => Math.round(Math.min(hi, Math.max(lo, v + (r() * 2 - 1) * d)) * 100) / 100, "jit");
  c.tp1 = jit(Number(c.tp1) || 0.4, 0.05, HL_TP1_MIN, HL_TP1_MAX);
  c.tp2 = Math.max(Math.round((c.tp1 + 0.3) * 100) / 100, jit(Number(c.tp2) || c.tp1 + 0.6, 0.1, 0.5, 2));
  c.tp1Frac = HL_TP1_FULL;
  if (g === "C") {
    c.slAtrMult = jit(Number(c.slAtrMult) || HL_C_ATR_MULT, 0.1, 1, 1.4);
    c.sl = 0.7;
  } else {
    c.slAtrMult = 0;
    c.sl = jit(Number(c.sl) || 0.35, 0.05, HL_SL_MIN, HL_SL_MAX);
  }
  const r3 = /* @__PURE__ */ __name(() => Math.round((r() * 2 - 1) * 3), "r3");
  c.rsiLongMin = Math.min(70, Math.max(0, Math.round((Number(c.rsiLongMin) || 35) + r3())));
  c.rsiLongMax = Math.min(99, Math.max(c.rsiLongMin + 1, Math.round((Number(c.rsiLongMax) || 60) + r3())));
  c.rsiShortMin = Math.min(80, Math.max(0, Math.round((Number(c.rsiShortMin) || 32) + r3())));
  c.rsiShortMax = Math.min(100, Math.max(c.rsiShortMin + 1, Math.round((Number(c.rsiShortMax) || 60) + r3())));
  c.marginPct = hlGroupMargin(g, c.lev);
  c.volMin = 0;
  c.spikeGuard = false;
  c.cooldownMin = 0;
  c.htfFilter = false;
  c.trailPct = 0;
  c.dayStopPct = 100;
  return c;
}
__name(highlevMutate, "highlevMutate");
function pickHighLevParent(cands, deadId, price2) {
  const list = (cands || []).filter((x) => x && x.e && isHighLev(x.e) && !isProtectedHl(x.e));
  if (!list.length) return null;
  const eqOf = /* @__PURE__ */ __name((e) => Number(price2) > 0 ? idxEquityOf(e, price2) : (Number(e.ca) || 0) + (Number(e.pm) || 0), "eqOf");
  const strict = list.filter((x) => (Number(x.e.wr) || 0) >= HL_PARENT_WIN && (Number(x.e.pf) || 0) >= HL_PARENT_PF && eqOf(x.e) >= HL_PARENT_EQ);
  strict.sort((a, b) => (b.score || 0) - (a.score || 0) || eqOf(b.e) - eqOf(a.e));
  if (strict.length) return strict[hashOf(deadId) % strict.length].e;
  const top = list.slice().sort((a, b) => (Number(b.e.pf) || 0) - (Number(a.e.pf) || 0) || eqOf(b.e) - eqOf(a.e)).slice(0, 3);
  return top[hashOf(deadId) % top.length].e;
}
__name(pickHighLevParent, "pickHighLevParent");
async function leagueSeedHighLev(idx, now) {
  const hlNow = idx.order.filter((id) => isHighLev(idx.sum[id])).length;
  if (idx.order.length >= BOT_CAP || hlNow >= HIGHLY_N) {
    return { ok: false, error: `v7.5\uB294 \uC815\uC608 ${ELITE_N} + \uACE0\uBC30 ${HIGHLY_N} = ${BOT_CAP}\uBA85 \uCCB4\uC81C\uC785\uB2C8\uB2E4 \u2014 POST /league/reorg75 \uB85C \uC7AC\uD3B8\uD558\uC138\uC694`, created: [], existing: [], total: idx.order.length, highlev: hlNow };
  }
  const created = [], existing = [];
  for (const h of HIGHLEV) {
    const id = h.id;
    const name = `[\uACE0\uBC30${h.lev}x\xB7${h.label}]`;
    const sh = shardOfId(idx, id);
    if (sh != null) {
      const data2 = await readShard(sh);
      const bot2 = data2.bots[id];
      if (bot2) {
        if (!hlConforms(bot2.cfg)) bot2.cfg = { ...DEF_CFG, ...highlevCfg(h) };
        if (bot2.bankrupt || Number(bot2.cash) + (bot2.pos ? Number(bot2.pos.margin) : 0) <= BANKRUPT_EQ) {
          bot2.seed = DEF_SEED;
          bot2.cash = DEF_SEED;
          bot2.pos = null;
          bot2.trades = [];
          delete bot2.acc;
          cxReset(bot2);
          bot2.dayPnl = 0;
          bot2.dayStop = false;
          bot2.dayKey = kstDayKey(now);
          bot2.dayStartEquity = DEF_SEED;
          bot2.lastExit = { long: 0, short: 0 };
          log(bot2, "config", `\u267B\uFE0F \uD30C\uC0B0 \uACE0\uBC30 \uBD07 \uC7AC\uD22C\uC785 \xB7 \uC2DC\uB4DC\uB97C 1\uC5B5 \uC6D0\uC73C\uB85C \uC7AC\uC9C1\uB9BD(\uAC70\uB798 \uAE30\uB85D \uCD08\uAE30\uD654)`);
        }
        bot2.enabled = true;
        bot2.bankrupt = false;
        bot2.bankruptAt = 0;
        bot2.highlev = true;
        bot2.allocMode = "allin";
        bot2.cfg.marginPct = FULL_SEED_PCT;
        log(bot2, "config", `\u26A1 \uACE0\uBC30 \uB2E8\uD0C0 \uC7AC\uD22C\uC785 \xB7 ${h.lev}x \xB7 \uBE44\uC911 ${h.marginPct}% \xB7 SL ${h.sl}% \xB7 TP ${h.tp1}/${h.tp2}% \xB7 \uD2B8\uB808\uC77C ${h.trail}%`);
        idxSync(idx, bot2, sh);
        await saveShard(sh, data2);
        existing.push(id);
        continue;
      }
    }
    if (idx.order.length >= MAX_BOTS) return { ok: false, error: `\uC2AC\uB86F \uAC00\uB4DD \uCC38 (${MAX_BOTS})`, created, existing };
    let target = 0;
    for (let i = 1; i < SHARDS; i++) if (idx.shards[i].length < idx.shards[target].length) target = i;
    const data = await readShard(target);
    const bot = newBot(id, name, "APEX \uACE0\uBC30", now, {
      cfg: highlev75Cfg(Math.min(70, h.lev), { "\uC2A4\uC715": "sweep", "ADX": "adx", "\uC2A4\uCE98\uD551": "pullback", "\uCD08\uB2E8\uD0C0": "nonrsi" }[h.label] || "pullback", h.lev),
      grp: "highlev",
      tag: "highlev",
      highlev: true,
      gen: 1,
      mx: null,
      strat: "highlev",
      tier: h.label,
      filt: `\uACE0\uBC30${h.lev}x`,
      allocMode: "allin"
      // v7.3 — 고배는 원샷 98%
    });
    bot.enabled = true;
    log(bot, "info", `\u26A1 \uACE0\uBC30 \uB2E8\uD0C0 \uD22C\uC785 \xB7 ${h.lev}x \xB7 \uBE44\uC911 ${h.marginPct}% \xB7 SL ${h.sl}% \xB7 TP1 ${h.tp1}% / TP2 ${h.tp2}% \xB7 \uD2B8\uB808\uC77C ${h.trail}%${h.sweep ? " \xB7 \uAF2C\uB9AC\uC2A4\uC715" : ""}${h.adx ? ` \xB7 ADX\u2265${h.adx}` : ""}${h.spike ? " \xB7 \uAE09\uBCC0\uCEF7" : ""}${h.fund ? " \xB7 \uD380\uB529\uD544\uD130" : ""} \xB7 20x\u2191 \uAC15\uC81C\uCCAD\uC0B0 \uAC10\uC2DC`);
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
__name(leagueSeedHighLev, "leagueSeedHighLev");
function surviveScore(bot) {
  const st = statsAll(bot);
  const seed = Number(bot.seed) > 0 ? Number(bot.seed) : DEF_SEED;
  const wr = Math.max(0, Math.min(100, Number(st.winRate) || 0)) / 100;
  const pf = Math.max(0, Math.min(4, Number(st.pf) || 0));
  const avgW = Math.max(0, Number(st.avgWin) || 0);
  const avgL = Math.max(0, Number(st.avgLoss) || 0);
  const rr = avgL > 0 ? Math.min(8, avgW / avgL) : avgW > 0 ? 8 : 1;
  const expR = wr * rr - (1 - wr);
  const totalPct = (Number(st.pnl) || 0) / seed * 100;
  const mddDef = 100 - Math.min(Math.max(Number(st.mddPct) || 0, 0), 50);
  let score = mddDef * (0.4 + 0.6 * pf) * (1 + 0.5 * Math.max(-1, Math.min(3, expR))) * (1 + Math.max(-30, Math.min(100, totalPct)) / 200);
  if (st.pnl > 0 && pf >= 1.5) score *= 1.05;
  const lowSample = st.trades < MIN_TRADES;
  return {
    st,
    score: Math.round(score * 10) / 10,
    lowSample,
    weighted: 0,
    pf: Math.round(pf * 100) / 100,
    rr: Math.round(rr * 100) / 100,
    expR: Math.round(expR * 100) / 100,
    mddDef,
    totalPct: Math.round(totalPct * 100) / 100
  };
}
__name(surviveScore, "surviveScore");
function mutateCfg(src, rnd) {
  const r = typeof rnd === "function" ? rnd : Math.random;
  const c = JSON.parse(JSON.stringify(src.cfg || {}));
  const jit = /* @__PURE__ */ __name((v, d, min, max) => Math.round(Math.min(max, Math.max(min, v + (r() * 2 - 1) * d)) * 100) / 100, "jit");
  c.sl = jit(Number(c.sl) || 0.8, 0.2, 0.2, 10);
  c.tp1 = jit(Number(c.tp1) || 1.2, 0.2, 0.2, 20);
  c.tp2 = jit(Math.max(Number(c.tp2) || 2.5, (Number(c.tp1) || 1) + 0.2), 0.2, 0.3, 40);
  c.tp2 = Math.max(c.tp2, Math.round((c.tp1 + 0.2) * 100) / 100);
  c.lev = Math.min(20, Math.max(1, Math.round((Number(c.lev) || 5) + (r() < 0.5 ? -1 : 1))));
  const r3 = /* @__PURE__ */ __name(() => Math.round((r() * 2 - 1) * 3), "r3");
  c.rsiLongMin = Math.min(97, Math.max(0, Math.round((Number(c.rsiLongMin) || 35) + r3())));
  c.rsiLongMax = Math.min(99, Math.max(c.rsiLongMin + 1, Math.round((Number(c.rsiLongMax) || 48) + r3())));
  c.rsiShortMin = Math.min(97, Math.max(0, Math.round((Number(c.rsiShortMin) || 52) + r3())));
  c.rsiShortMax = Math.min(100, Math.max(c.rsiShortMin + 1, Math.round((Number(c.rsiShortMax) || 65) + r3())));
  if (c.atrMode) c.atrSlMult = jit(Number(c.atrSlMult) || 1.2, 0.2, 0.6, 2.5);
  return c;
}
__name(mutateCfg, "mutateCfg");
async function leagueEvolve(idx, now, opts) {
  const o = opts || {};
  const ids = idx.order.filter((id) => idx.sum[id] && idx.sum[id].t === "league");
  if (!ids.length) return { ok: false, error: "\uC9C4\uD654\uD560 \uB9AC\uADF8 \uBD07\uC774 \uC5C6\uC2B5\uB2C8\uB2E4" };
  const byShard = {};
  for (const id of ids) {
    const s = shardOfId(idx, id);
    if (s != null) (byShard[s] || (byShard[s] = [])).push(id);
  }
  const data = {};
  await Promise.all(Object.keys(byShard).map(async (k) => {
    data[k] = await readShard(Number(k));
  }));
  const entries = [];
  for (const k of Object.keys(byShard)) for (const id of byShard[k]) {
    const bot = data[k].bots[id];
    if (bot) entries.push({ bot, sh: Number(k), sc: surviveScore(bot) });
  }
  if (!entries.length) return { ok: false, error: "\uB9AC\uADF8 \uBD07 \uC0C1\uD0DC\uB97C \uC77D\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4" };
  entries.forEach((x) => {
    x.w = x.sc.lowSample ? x.sc.score * Math.min(1, (x.sc.st.trades || 0) / MIN_TRADES) : x.sc.score;
  });
  const cmp = /* @__PURE__ */ __name((a, b) => {
    if (a.sc.lowSample !== b.sc.lowSample) return a.sc.lowSample ? 1 : -1;
    const d = b.w - a.w;
    return d !== 0 ? d : (b.sc.st.pnl || 0) - (a.sc.st.pnl || 0);
  }, "cmp");
  const base = entries.filter((x) => x.bot.keepBase).slice(0, 10);
  const pool = entries.filter((x) => !base.includes(x)).sort(cmp);
  const nTop = Math.min(20, pool.length);
  const nBottom = Math.min(Math.round(entries.length * 0.4), Math.max(0, pool.length - nTop));
  const byRank = new Set(pool.slice(Math.max(0, pool.length - nBottom)).map((x) => x.bot.id));
  const earlyCull = pool.filter((x) => (x.sc.st.trades || 0) >= EARLY_CULL_TRADES && (x.sc.st.winRate || 0) < EARLY_CULL_WIN);
  const earlyCullIds = new Set(earlyCull.map((x) => x.bot.id));
  const losers = pool.filter((x) => byRank.has(x.bot.id) || earlyCullIds.has(x.bot.id));
  const survivors = pool.filter((x) => !byRank.has(x.bot.id) && !earlyCullIds.has(x.bot.id));
  const parents = survivors.slice(0, nTop);
  const retained = survivors.slice(nTop);
  const earlyCulled = [...byRank].filter((id) => earlyCullIds.has(id)).length;
  const gen = entries.reduce((m, x) => Math.max(m, x.bot.gen || 1), 1) + (losers.length ? 1 : 0);
  for (const x of parents) x.bot.crown = gen;
  for (const x of base) x.bot.crown = 0;
  for (const x of retained) x.bot.crown = 0;
  const tagOf = /* @__PURE__ */ __name((k, def) => {
    const s = MX_STRATS.find((z) => z.k === k);
    return s ? s.s : k || def;
  }, "tagOf");
  const notes = mergeDeathNotes(o.notes || emptyDeathNotes(), losers.map((x) => classifyDeath(x.bot, "evolve")));
  const gate = remediesReady(notes);
  const allFixes = [];
  let remediesLine = "";
  const stage = Math.min(3, Math.max(1, gen - 1));
  const children = [];
  losers.forEach((x, n2) => {
    const p = parents.length ? parents[n2 % parents.length].bot : x.bot;
    const cfg = mutateCfg(p);
    const rem = applyRemedies(cfg, p.filters, notes, { stage });
    for (const fx of rem.fixes) if (!allFixes.includes(fx)) allFixes.push(fx);
    if (rem.line) remediesLine = rem.line;
    const nm = `[${tagOf(p.strat, "\uB9AC\uADF8")}\xB7${p.tier || "\uBCC0\uC8FC"}\xB7${p.filt || "\uAE30\uBCF8"}]G${gen}`;
    const bot = newBot(x.bot.id, nm.slice(0, 24), x.bot.author || "APEX \uB9AC\uADF8", now, {
      cfg,
      seed: x.bot.seed,
      gen,
      mx: x.bot.mx,
      strat: p.strat,
      tier: p.tier,
      filt: p.filt,
      grp: p.grp || x.bot.grp,
      parent: p.id,
      tag: "league",
      filters: rem.filters,
      allocMode: p.allocMode || x.bot.allocMode || null,
      seedPct: Number(cfg.marginPct) || FULL_SEED_PCT
    });
    bot.enabled = true;
    log(bot, "info", `\u{1F9EC} G${gen} \uC2E0\uC778 \xB7 ${p.name} \uBCC0\uC8FC \u2192 ${cfg.lev}x \xB7 SL ${cfg.sl}% \xB7 TP ${cfg.tp1}/${cfg.tp2}% \xB7 RSI ${cfg.rsiLongMin}~${cfg.rsiLongMax}/${cfg.rsiShortMin}~${cfg.rsiShortMax}${cfg.atrMode ? " \xB7 ATR\uC790\uB3D9" : ""}`);
    if (rem.fixes.length) log(bot, "week", `\u{1F9FE} \uC624\uB2F5 \uB178\uD2B8 \uBCF4\uC644 \uC801\uC6A9 \xB7 ${rem.fixes.join(" \xB7 ")}`);
    data[x.sh].bots[x.bot.id] = bot;
    idxSync(idx, bot, x.sh);
    children.push({ id: bot.id, name: bot.name, from: p.id, fromName: p.name });
  });
  for (const x of [...parents, ...retained]) idxSync(idx, x.bot, x.sh);
  const summary = {
    gen,
    at: now,
    atKst: kstStr(now),
    total: entries.length,
    survived: parents.length,
    baseProtected: base.length,
    retained: retained.length,
    replaced: losers.length,
    earlyCull: earlyCull.length,
    earlyCullExtra: earlyCulled,
    excludedLowSample: entries.filter((x) => x.sc.lowSample).length,
    minTrades: MIN_TRADES,
    cycleMs: WEEK_MS,
    mode: "subtract",
    top: parents.slice(0, 5).map((x) => ({ id: x.bot.id, n: x.bot.name, score: x.sc.score, wr: x.sc.st.winRate, pf: x.sc.st.pf })),
    notes: {
      trades: notes.trades || 0,
      bots: notes.bots || 0,
      needTrades: DEATH_MIN_TRADES,
      needBots: DEATH_MIN_BOTS,
      applied: gate.ready,
      stage,
      ladder: REMEDY_LADDER,
      top: deathTop(notes, 2),
      worst: deathWorst(notes, DEATH_BUCKET_MIN),
      fixes: allFixes,
      line: remediesLine || (gate.ready ? `\uC8FC\uC694 \uD0C8\uB77D \uC6D0\uC778 ${deathTop(notes, 2).map((t) => `${t.label} ${t.count}`).join(" \xB7 ") || "-"} \u2192 G+1 \uC790\uB3D9 \uBCF4\uC644: ${allFixes.join(" \xB7 ") || "\uC5C6\uC74C"}` : `\uC624\uB2F5 \uB370\uC774\uD130 \uCD95\uC801 \uC911 (${notes.trades || 0}/${DEATH_MIN_TRADES}\uAC74 \xB7 \uD45C\uBCF8 \uBD80\uC871\uC73C\uB85C \uBCF4\uC644 \uBCF4\uB958)`)
    }
  };
  await Promise.all(Object.keys(data).map((k) => saveShard(Number(k), data[k])));
  await writeIndex(idx);
  return { ok: true, summary, children: children.slice(0, 6), notes };
}
__name(leagueEvolve, "leagueEvolve");
function idxScore(e) {
  const seed = Number(e.s) > 0 ? Number(e.s) : DEF_SEED;
  const wr = Math.max(0, Math.min(100, Number(e.wr) || 0)) / 100;
  const pf = Math.max(0, Math.min(4, Number(e.pf) || 0));
  const mddDef = 100 - Math.min(Math.max(Number(e.mdd) || 0, 0), 50);
  const totalPct = (Number(e.pl) || 0) / seed * 100;
  const expR = wr * Math.min(3, Math.max(1, pf)) - (1 - wr);
  let score = mddDef * (0.4 + 0.6 * pf) * (1 + 0.5 * Math.max(-1, Math.min(3, expR))) * (1 + Math.max(-30, Math.min(100, totalPct)) / 200);
  if (Number(e.pl) > 0 && pf >= 1.5) score *= 1.05;
  return Math.round(score * 10) / 10;
}
__name(idxScore, "idxScore");
function cfgFromIdx(e) {
  return {
    ...DEF_CFG,
    lev: e.lv,
    marginPct: e.mp,
    tp1: e.t1,
    tp2: e.t2,
    sl: e.sl,
    feePct: e.fee,
    dayStopPct: e.dsp == null ? 100 : Number(e.dsp),
    cooldownMin: Number(e.cd) || 0,
    tp1Frac: e.tf == null ? 0.5 : Number(e.tf),
    emaFast: e.ef,
    emaSlow: e.es,
    volMin: e.vm,
    rsiLongMin: e.rl1,
    rsiLongMax: e.rl2,
    rsiShortMin: e.rs1,
    rsiShortMax: e.rs2,
    strategyMode: e.md || "auto",
    autoEvolve: e.ae !== false,
    htfFilter: !!e.ht,
    atrMode: !!e.am,
    atrSlMult: e.asm,
    spikeGuard: !!e.sg,
    adxMin: Number(e.ad) || 0,
    sweepMode: !!e.sw,
    trailPct: Number(e.tp) || 0,
    fundingFilter: !!e.fu,
    noRsi: !!e.nr,
    rangeRsiLo: e.rrl == null ? 35 : Number(e.rrl),
    rangeRsiHi: e.rrh == null ? 65 : Number(e.rrh),
    bbTolPct: e.bbt == null ? 0.1 : Number(e.bbt)
  };
}
__name(cfgFromIdx, "cfgFromIdx");
function botFromIdxEntry(e, base, now) {
  const b = normalizeBot(base && typeof base === "object" ? base : {});
  b.id = e.id || b.id;
  b.name = b.name || e.n || `\uBCF5\uAD6C\uBD07 ${b.id}`;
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
  b.cash = Number.isFinite(ca) && ca > 0 ? ca : Number(b.cash) > 0 ? Number(b.cash) : b.seed;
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
    const curM = Number(e.pm) > 0 ? Number(e.pm) : m;
    b.pos = {
      id: "r" + (Number(p.o) || now),
      side: p.s,
      entryPx: ep,
      qty: Number(p.q),
      margin: curM,
      initMargin: m,
      lev: lv,
      openedTs: Number(p.o) || now,
      tp1Done: !!p.d,
      entryFee: m * lv * feePct / 100,
      pnlSoFar: 0,
      peakPct: Number(p.pk) || 0,
      tp1Px: ep * (1 + dir * (Number(p.t1) || b.cfg.tp1) / 100),
      tp2Px: ep * (1 + dir * (Number(p.t2) || b.cfg.tp2) / 100),
      slPx: Number(p.p) || ep * (1 - dir * b.cfg.sl / 100),
      t1: Number(p.t1) || b.cfg.tp1,
      t2: Number(p.t2) || b.cfg.tp2,
      s0: b.cfg.sl,
      atrMode: false,
      rsiAtEntry: null,
      volRatio: null,
      emaTrend: null,
      hourKst: kstHour(now),
      mode: p.md || "trend",
      regAtEntry: null,
      sesAtEntry: null,
      allocMode: b.allocMode,
      legs: Number(p.lg) || 1,
      baseEq: b.cash + curM,
      firstPx: ep,
      legPlan: [],
      legWaitMin: 0,
      tp1Frac: b.cfg.tp1Frac
    };
  } else b.pos = null;
  const tr = Number(e.tr) || 0, wn = Number(e.wn) || 0, pl = Number(e.pl) || 0, pf = Number(e.pf) || 0, mdd = Number(e.mdd) || 0;
  if (tr > 0 || pl !== 0) {
    const gp = pf > 1 ? pl * pf / Math.max(1e-9, pf - 1) : Math.max(0, pl);
    const gl = Math.max(0, gp - pl);
    const a = emptyAcc();
    a.n = tr;
    a.w = wn;
    a.pnl = pl;
    a.cum = pl;
    a.gp = Math.max(0, gp);
    a.gl = gl;
    a.mdd = mdd;
    if (Array.isArray(e.rg) && e.rg.length === 3) a.reg = e.rg.map((r) => [Number(r[0]) || 0, Number(r[1]) || 0, Number(r[2]) || 0, Number(r[3]) || 0]);
    if (Array.isArray(e.sn) && e.sn.length === 3) a.ses = e.sn.map((r) => [Number(r[0]) || 0, Number(r[1]) || 0]);
    if (Array.isArray(e.sd) && e.sd.length === 2) {
      a.side = {
        long: [Number(e.sd[0][0]) || 0, Number(e.sd[0][1]) || 0, 0, 0, 0],
        short: [Number(e.sd[1][0]) || 0, Number(e.sd[1][1]) || 0, 0, 0, 0]
      };
    }
    b.acc = a;
    b.trades = [];
  }
  return b;
}
__name(botFromIdxEntry, "botFromIdxEntry");
function evictionRec(deadBot, now, rep) {
  const st = (() => {
    try {
      return statsAll(deadBot) || {};
    } catch (_) {
      return deadBot.stats || {};
    }
  })();
  return {
    ts: deadBot.bankruptAt || now,
    id: deadBot.id,
    name: deadBot.name,
    gen: deadBot.generation || 1,
    lev: deadBot.cfg && deadBot.cfg.lev || 1,
    strategy: deadBot.cfg && deadBot.cfg.strategyMode || "",
    alloc: deadBot.allocMode || "allin",
    eq: Math.round(deadBot.lastEquity || deadBot.equity || deadBot.cash || 0),
    wins: Number(st.wins) || 0,
    losses: Number(st.losses) || 0,
    reason: deadBot.evictReason || deadBot.death && deadBot.death.primary || "bankrupt",
    replacedBy: rep ? rep.name : null
  };
}
__name(evictionRec, "evictionRec");
function trimEvictions(list, now) {
  const cut = now - EVICT_KEEP_MS;
  return (Array.isArray(list) ? list : []).filter((e) => e && Number(e.ts) >= cut).sort((a, b) => (Number(b.ts) || 0) - (Number(a.ts) || 0)).slice(0, EVICT_MAX);
}
__name(trimEvictions, "trimEvictions");
function pushEviction(server, rec, now) {
  if (!server || !rec || !rec.id) return null;
  const list = Array.isArray(server.evictions) ? server.evictions : [];
  const q = Array.isArray(server.evQueue) ? server.evQueue : server.evQueue = [];
  const dup = [...list, ...q].some((e) => e && e.id === rec.id && Math.abs((Number(e.ts) || 0) - Number(rec.ts)) < 6e4);
  if (dup) return null;
  q.push(rec);
  return rec;
}
__name(pushEviction, "pushEviction");
async function flushEvictions(server, now) {
  const q = Array.isArray(server.evQueue) ? server.evQueue : [];
  if (!q.length) return 0;
  let list = [];
  try {
    list = await readJSON(URL_EVICT) || [];
  } catch (_) {
    list = [];
  }
  if (!Array.isArray(list)) list = [];
  let added = 0;
  for (const rec of q) {
    const dup = list.some((e) => e && e.id === rec.id && Math.abs((Number(e.ts) || 0) - Number(rec.ts)) < 6e4);
    if (!dup) {
      list.push(rec);
      added += 1;
    }
  }
  list = trimEvictions(list, now);
  try {
    await writeJSON(URL_EVICT, list);
  } catch (_) {
  }
  server.evict7d = list.filter((e) => e && Number(e.ts) >= now - 7 * 864e5).length;
  delete server.evQueue;
  return added;
}
__name(flushEvictions, "flushEvictions");
function addEviction(server, deadBot, now, rep) {
  if (!server || !deadBot || !deadBot.id) return null;
  return pushEviction(server, evictionRec(deadBot, now, rep), now);
}
__name(addEviction, "addEviction");
function backfillEvictions(server, now) {
  const evs = Array.isArray(server && server.events) ? server.events : [];
  let added = 0;
  for (const ev of evs) {
    if (!ev || ev.type !== "bankrupt" || !ev.id) continue;
    const rec = {
      ts: Number(ev.ts) || now,
      id: ev.id,
      name: ev.n || ev.id,
      gen: 1,
      lev: 1,
      strategy: "",
      alloc: "allin",
      eq: Math.round(Number(ev.eq) || 0),
      wins: 0,
      losses: 0,
      reason: "bankrupt",
      replacedBy: null,
      est: true
    };
    if (Number(rec.ts) < now - EVICT_KEEP_MS) continue;
    if (pushEviction(server, rec, now)) added += 1;
  }
  return added;
}
__name(backfillEvictions, "backfillEvictions");
function refillSlot(idx, shardBots, shId, deadBot, now, server, deaths) {
  if (!deadBot || !shardBots) return null;
  const isHl = isHighLev(deadBot);
  const price2 = Number(server && server.ind && server.ind.price) || 0;
  const cands = [];
  for (const id of idx.order) {
    const e = idx.sum[id];
    if (!e || e.id === deadBot.id || e.bk || !e.e) continue;
    if (isHighLev(e) !== isHl) continue;
    cands.push({ e, score: idxScore(e) });
  }
  const gen = idx.order.reduce((m, id) => Math.max(m, Number((idx.sum[id] || {}).gn) || 1), 1) + 1;
  const leaked = [];
  if (deadBot.death && !deadBot.deathLogged) {
    deadBot.deathLogged = true;
    leaked.push(deadBot.death);
  }
  const notes = mergeDeathNotes(server.deathNotes || emptyDeathNotes(), leaked);
  if (deaths) for (const d of leaked) deaths.push(d);
  if (isHl) {
    if (isBeast(deadBot)) {
      if (isBankkul(deadBot)) {
        const bot4 = newBankkulBot(deadBot.id, now, gen);
        addEviction(server, deadBot, now, bot4);
        shardBots[deadBot.id] = bot4;
        idx.shards[shId] = idx.shards[shId] || [];
        if (!idx.order.includes(bot4.id)) idx.order.push(bot4.id);
        idx.sum[bot4.id] = idxEntry(bot4);
        delete idx.pos[bot4.id];
        server.gen = Math.max(Number(server.gen) || 1, gen);
        server.deathNotes = notes;
        return { id: bot4.id, name: bot4.name, from: deadBot.id, fromName: deadBot.name, allocMode: null, gen, highlev: true, beast: BANK_SRC, bankkul: 1 };
      }
      const bi = Number(deadBot.beast) || Number(deadBot.cfg && deadBot.cfg.beastIdx || 1);
      const parent2 = pickBeastParent(idx, deadBot.id);
      const bot3 = newBeastBot(deadBot.id, bi, now, gen, parent2, notes);
      if (deadBot.cfg && Number(deadBot.cfg.beastNoR1) > 0) bot3.cfg.beastNoR1 = 1;
      addEviction(server, deadBot, now, bot3);
      shardBots[deadBot.id] = bot3;
      idx.shards[shId] = idx.shards[shId] || [];
      if (!idx.order.includes(bot3.id)) idx.order.push(bot3.id);
      idx.sum[bot3.id] = idxEntry(bot3);
      delete idx.pos[bot3.id];
      server.gen = Math.max(Number(server.gen) || 1, gen);
      server.deathNotes = notes;
      return { id: bot3.id, name: bot3.name, from: parent2 ? parent2.id : deadBot.id, fromName: parent2 ? parent2.n : deadBot.name, allocMode: null, gen, highlev: true, beast: bi };
    }
    if (isSq(deadBot)) {
      const qi = Number(deadBot.sq) || Number(deadBot.cfg && deadBot.cfg.sqIdx || 1);
      const bot3 = newSqBot(deadBot.id, qi, now, gen);
      addEviction(server, deadBot, now, bot3);
      shardBots[deadBot.id] = bot3;
      idx.shards[shId] = idx.shards[shId] || [];
      if (!idx.order.includes(bot3.id)) idx.order.push(bot3.id);
      idx.sum[bot3.id] = idxEntry(bot3);
      delete idx.pos[bot3.id];
      server.gen = Math.max(Number(server.gen) || 1, gen);
      server.deathNotes = notes;
      return { id: bot3.id, name: bot3.name, from: deadBot.id, fromName: deadBot.name, allocMode: null, gen, highlev: true, sq: sqDef(qi).i };
    }
    if (isWrongTest(deadBot)) {
      const wi = Number(deadBot.wt) || Number(deadBot.cfg && deadBot.cfg.wtIdx || 1);
      const cfg3 = wrongtestCfg(wi);
      const bot3 = newBot(deadBot.id, wtName(wi).slice(0, 24), deadBot.author || "APEX \uC624\uB2F5\uD14C\uC2A4\uD2B8", now, {
        cfg: cfg3,
        seed: DEF_SEED,
        gen,
        mx: null,
        seedPct: FULL_SEED_PCT,
        highlev: true,
        hlGroup: HL_GROUPS.includes(deadBot.hlGroup) ? deadBot.hlGroup : "A",
        strat: "highlev",
        tier: "\uC624\uB2F5\uD14C\uC2A4\uD2B8",
        filt: `\uC624\uB2F5${wtDef(wi).i}`,
        grp: "highlev",
        tag: "highlev",
        filters: DEF_FILTERS(),
        allocMode: "allin"
      });
      bot3.wt = wtDef(wi).i;
      bot3.wtVer = WT_VER;
      bot3.enabled = true;
      addEviction(server, deadBot, now, bot3);
      log(bot3, "info", `\u{1F9EA} \uC624\uB2F5\uD14C\uC2A4\uD2B8 ${wtDef(wi).i} \uC7AC\uD22C\uC785(v${WT_VER}) \xB7 ${wtDef(wi).label} \xB7 ${cfg3.lev}x \xB7 TP1 ${cfg3.tp1}% / SL ${cfg3.sl}% \xB7 \uC624\uB2F5 \uCEF7 \uC720\uC9C0`);
      shardBots[deadBot.id] = bot3;
      idx.shards[shId] = idx.shards[shId] || [];
      if (!idx.order.includes(bot3.id)) idx.order.push(bot3.id);
      idx.sum[bot3.id] = idxEntry(bot3);
      delete idx.pos[bot3.id];
      server.gen = Math.max(Number(server.gen) || 1, gen);
      server.deathNotes = notes;
      return { id: bot3.id, name: bot3.name, from: deadBot.id, fromName: deadBot.name, allocMode: "allin", gen, highlev: true, wrongtest: wtDef(wi).i };
    }
    const parent = pickHighLevParent(cands, deadBot.id, price2);
    const grp = parent ? HL_GROUPS.includes(parent.hg) ? parent.hg : Number(parent.sm) > 0 ? "C" : Number(parent.mp) < 90 ? "B" : "A" : HL_GROUPS[hashOf(deadBot.id) % HL_GROUPS.length];
    const prof = hl75Profile(hashOf(deadBot.id) % 30, grp);
    const baseCfg2 = parent ? cfgFromIdx(parent) : prof.cfg;
    const cfg2 = highlevMutate(baseCfg2, null, grp);
    const setup = hlSetupOf(cfg2);
    const nm2 = `[\uACE0\uBC30${cfg2.lev}x\xB7${HL_SETUP_TAG[setup]}]`;
    const bot2 = newBot(deadBot.id, nm2.slice(0, 24), deadBot.author || "APEX \uACE0\uBC30", now, {
      cfg: cfg2,
      seed: DEF_SEED,
      gen,
      mx: null,
      seedPct: Number(cfg2.marginPct) || FULL_SEED_PCT,
      highlev: true,
      hlGroup: grp,
      strat: "highlev",
      tier: HL_SETUP_TAG[setup],
      filt: `\uACE0\uBC30${cfg2.lev}x`,
      grp: "highlev",
      tag: "highlev",
      filters: DEF_FILTERS(),
      allocMode: "allin",
      parent: parent ? parent.id : ""
    });
    bot2.enabled = true;
    bot2.parentName = parent ? parent.n : "v7.5 75\uBA85 \uD504\uB85C\uD30C\uC77C";
    addEviction(server, deadBot, now, bot2);
    log(bot2, "info", `\u{1F9EC} \uACE0\uBC30 \uC2E0\uC778 \uC989\uC2DC \uD22C\uC785 \xB7 \uBD80\uBAA8 ${parent ? parent.n : "(75\uBA85 \uD504\uB85C\uD30C\uC77C)"} \xB7 ${grp}\uC870 \u2192 ${cfg2.lev}x \xB7 ${HL_SETUP_TAG[setup]} \xB7 \uBE44\uC911 ${cfg2.marginPct}% \xB7 TP1 ${cfg2.tp1}%(${Math.round(cfg2.tp1Frac * 100)}% \uC804\uB7C9 \uC775\uC808) / TP2 ${cfg2.tp2}% \xB7 SL ${cfg2.slAtrMult ? `${cfg2.slAtrMult}\xD7ATR(0.5~1.0%)` : cfg2.sl + "%"} \xB7 volMin 0\xB7\uAE09\uBCC0\uCEF7 off\xB7\uCFE8\uD0C0\uC784 0`);
    shardBots[deadBot.id] = bot2;
    idx.shards[shId] = idx.shards[shId] || [];
    if (!idx.order.includes(bot2.id)) idx.order.push(bot2.id);
    idx.sum[bot2.id] = idxEntry(bot2);
    delete idx.pos[bot2.id];
    server.gen = Math.max(Number(server.gen) || 1, gen);
    server.deathNotes = notes;
    return { id: bot2.id, name: bot2.name, from: parent ? parent.id : null, fromName: parent ? parent.n : null, allocMode: "allin", gen, highlev: true, hlGroup: grp };
  }
  if (!cands.length) return null;
  cands.sort((a, b) => b.score - a.score);
  const top = cands.slice(0, 5);
  const donor = top[hashOf(deadBot.id) % top.length].e;
  const cfg = mutateCfg({ cfg: cfgFromIdx(donor) }, () => 0.5 + Math.random() * 0.5);
  const baseCfg = cfg;
  const donorsAlloc = donor.ac >= 0 && ALLOC_BY_CODE[donor.ac] ? ALLOC_BY_CODE[donor.ac] : allocForBot({ cfg }, hashOf(deadBot.id));
  const am = ALLOC[donorsAlloc].kind === "avg" && guardSL(Math.max(Number(baseCfg.sl) || 0.8, AVG_LEG_SL_MIN), baseCfg.lev) < AVG_LEG_SL_MIN - 0.01 ? "allin" : donorsAlloc;
  const stage = Math.min(3, Math.max(1, gen - 1));
  const rem = applyRemedies(baseCfg, DEF_FILTERS(), notes, { stage });
  const nm = `[${donor.st || "\uB9AC\uADF8"}\xB7${donor.ti || "\uBCC0\uC8FC"}\xB7${donor.fi || "\uAE30\uBCF8"}]G${gen}`;
  const bot = newBot(deadBot.id, nm.slice(0, 24), deadBot.author || "APEX \uB9AC\uADF8", now, {
    cfg: rem.cfg,
    seed: DEF_SEED,
    gen,
    mx: null,
    seedPct: Number(rem.cfg.marginPct) || FULL_SEED_PCT,
    highlev: false,
    strat: donor.st,
    tier: donor.ti,
    filt: donor.fi,
    grp: donor.g || deadBot.grp,
    tag: deadBot.tag || "league",
    filters: rem.filters,
    allocMode: am,
    parent: donor.id
  });
  bot.enabled = true;
  bot.parentName = donor.n;
  addEviction(server, deadBot, now, bot);
  log(bot, "info", `\u{1F9EC} \uC2E0\uC778 \uC989\uC2DC \uD22C\uC785 \xB7 ${donor.n} \uBF08\uB300(${ALLOC[am].label}) \u2192 ${rem.cfg.lev}x \xB7 SL ${rem.cfg.sl}% \xB7 TP ${rem.cfg.tp1}/${rem.cfg.tp2}%${rem.fixes.length ? ` \xB7 \uC624\uB2F5 \uB178\uD2B8 ${rem.fixes.join("\xB7")}` : ""}`);
  shardBots[deadBot.id] = bot;
  idx.shards[shId] = idx.shards[shId] || [];
  if (!idx.order.includes(bot.id)) idx.order.push(bot.id);
  idx.sum[bot.id] = idxEntry(bot);
  delete idx.pos[bot.id];
  server.gen = Math.max(Number(server.gen) || 1, gen);
  server.deathNotes = notes;
  return { id: bot.id, name: bot.name, from: donor.id, fromName: donor.n, allocMode: am, gen };
}
__name(refillSlot, "refillSlot");
async function fullSeedAll(idx, now, server) {
  const price2 = Number(server && server.ind && server.ind.price) || 0;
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
      const eq = price2 > 0 ? equityOf(bot, price2) : null;
      const dead = bot.bankrupt || bot.seed === DEF_SEED && eq != null && eq <= BANKRUPT_EQ;
      if (dead) {
        if (!bot.bankrupt) {
          if (bot.pos) finishTrade(bot, now, price2, "BANKRUPT", []);
          bot.bankrupt = true;
          bot.bankruptAt = now;
          bot.enabled = false;
          bot.death = classifyDeath(bot, "bankrupt");
          bot.deathLogged = false;
          log(bot, "risk", `\u{1F480} 1,500\uB9CC \uC6D0 \uBBF8\uB9CC \uD1F4\uCD9C \xB7 \uCD1D \uC790\uC0B0 ${fmt(eq)}\uC6D0 \xB7 \uD3EC\uC9C0\uC158 \uCCAD\uC0B0 \uD6C4 \uC2E0\uC778 \uAD50\uCCB4`);
        }
        const rep = refillSlot(idx, data.bots, i, bot, now, server, deaths);
        if (rep) {
          out.culled += 1;
          out.refilled += 1;
          ch = true;
          continue;
        }
      }
      const seq = idx.order.indexOf(id);
      if (isHighLev(bot) && !hlConforms(bot.cfg, bot.hlGroup)) {
        const lev = Math.max(20, Math.min(70, Number(bot.cfg.lev) || 30));
        const setup = hlSetupOf(bot.cfg);
        const g0 = HL_GROUPS.includes(bot.hlGroup) ? bot.hlGroup : hlGroupOf(bot);
        bot.hlGroup = g0;
        bot.cfg = highlev75Cfg(lev, setup, hashOf(bot.id) % 30, g0);
        bot.cfg.marginPct = FULL_SEED_PCT;
        bot.allocMode = "allin";
        bot.highlev = true;
        bot.tag = "highlev";
        bot.grp = "highlev";
        bot.strat = "highlev";
        bot.tier = HL_SETUP_TAG[setup];
        bot.filt = `\uACE0\uBC30${lev}x`;
        bot.name = `[\uACE0\uBC30${lev}x\xB7${HL_SETUP_TAG[setup]}]`;
        log(bot, "config", `\u267B\uFE0F \uACE0\uBC30 \uC2AC\uB86F \uBCF4\uC815 \xB7 ${lev}x \xB7 ${HL_SETUP_TAG[setup]} \xB7 \uC6D0\uC0F7 98%`);
        idxSync(idx, bot, i);
        ch = true;
        out.repaired = (out.repaired || 0) + 1;
        data.bots[id] = bot;
        const m2 = allocOf(bot);
        if (m2) out.byMode[m2] = (out.byMode[m2] || 0) + 1;
        continue;
      }
      if (assignAllocFor(bot, seq < 0 ? out.scanned : seq)) {
        ch = true;
        out.changed += 1;
        log(bot, "config", `\u{1F4B0} \uC2DC\uB4DC 98% \uD480 \uD65C\uC6A9 \xB7 ${ALLOC[bot.allocMode].label} \xB7 1\uD68C \uBE44\uC911 \uAE30\uC900 ${bot.cfg.marginPct}%`);
        idxSync(idx, bot, i);
      }
      const m = allocOf(bot);
      if (m) out.byMode[m] = (out.byMode[m] || 0) + 1;
      idxSync(idx, bot, i);
      data.bots[id] = bot;
    }
    if (ch) await saveShard(i, data);
  }
  out.deaths = deaths.length;
  await writeIndex(idx);
  return out;
}
__name(fullSeedAll, "fullSeedAll");
function placeByType(list) {
  const byShard = Array.from({ length: SHARDS }, () => ({}));
  const el = [], hl = [];
  for (const b of list) (isHighLev(b) ? hl : el).push(b);
  const hlN = SHARDS - 1;
  el.forEach((b, k) => {
    const s = k < SHARD_CAP ? ELITE_SHARD : 1 + (k - SHARD_CAP) % hlN;
    byShard[s][b.id] = b;
  });
  hl.forEach((b, k) => {
    byShard[1 + k % hlN][b.id] = b;
  });
  return byShard;
}
__name(placeByType, "placeByType");
function shardOfArr(byShard, id) {
  for (let i = 0; i < SHARDS; i++) if (byShard[i] && byShard[i][id]) return i;
  return null;
}
__name(shardOfArr, "shardOfArr");
async function dietPass76() {
  let folded = 0, bots = 0, shards = 0;
  for (let i = 0; i < SHARDS; i++) {
    const data = await readShard(i);
    let ch = false;
    for (const id of Object.keys(data.bots)) {
      const b = data.bots[id];
      accOf(b);
      while (b.trades.length > maxTradesOf(b)) {
        accFold(b, b.trades.shift());
        folded += 1;
        ch = true;
      }
      const before = b.logs.length;
      trimLogs(b);
      if (b.logs.length !== before) ch = true;
      bots += 1;
    }
    if (ch) {
      await saveShard(i, data);
      shards += 1;
    }
  }
  return { folded, bots, shards };
}
__name(dietPass76, "dietPass76");
async function leagueLayout(idx, now) {
  const datas = [];
  for (let i = 0; i < SHARDS; i++) datas[i] = await readShard(i);
  const all = [];
  for (let i = 0; i < SHARDS; i++) {
    const bots = datas[i] && datas[i].bots || {};
    for (const id of Object.keys(bots)) {
      const b = bots[id];
      if (!b) continue;
      if (!b.id) b.id = id;
      all.push(b);
    }
  }
  if (!all.length) return { ok: false, error: "\uBD07\uC774 \uC5C6\uC2B5\uB2C8\uB2E4" };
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
  idx.order = [];
  idx.pos = {};
  idx.sum = {};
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
__name(leagueLayout, "leagueLayout");
async function leagueReorg75(idx, now, server, opts) {
  const o = opts || {};
  const price2 = Number(server && server.ind && server.ind.price) || 0;
  const out = {
    ok: true,
    elite: 0,
    highlev: 0,
    botsTotal: 0,
    keptNormal: 0,
    keptHighlev: 0,
    created: 0,
    removed: 0,
    changed: 0,
    userKept: [],
    preserved: [],
    removedIds: [],
    shards: [0, 0, 0, 0],
    unchanged: false,
    levs: {},
    setups: {}
  };
  const data = {};
  for (let i = 0; i < SHARDS; i++) data[i] = await readShard(i);
  const all = [];
  for (let i = 0; i < SHARDS; i++) {
    const bots = data[i] && data[i].bots || {};
    for (const id of Object.keys(bots)) {
      const b = normalizeBot(bots[id]);
      if (!b || typeof b !== "object") continue;
      if (!b.id) b.id = id;
      all.push({ b, sh: i });
    }
  }
  if (!all.length) return { ...out, ok: false, error: "\uBD07\uC774 \uC5C6\uC2B5\uB2C8\uB2E4", botsTotal: 0 };
  const userBots = all.filter((x) => !isHighLev(x.b) && x.b.tag !== "league");
  const normal = all.filter((x) => !isHighLev(x.b) && x.b.tag === "league");
  const sc = /* @__PURE__ */ __name((x) => {
    const s = surviveScore(x.b);
    return s.score * (s.lowSample ? Math.min(1, (Number(s.trades) || 0) / MIN_TRADES) : 1);
  }, "sc");
  normal.forEach((x) => {
    x.sc = sc(x);
  });
  normal.sort((a, b) => b.sc - a.sc || (Number(b.b.lastEquity || b.b.equity) || 0) - (Number(a.b.lastEquity || a.b.equity) || 0));
  const userKeep = userBots.slice(0, ELITE_N);
  const keepNormal = [...userKeep, ...normal.slice(0, Math.max(0, ELITE_N - userKeep.length))];
  const wtBots = all.filter((x) => isHighLev(x.b) && isProtectedHl(x.b));
  const hlBots = all.filter((x) => isHighLev(x.b) && !isProtectedHl(x.b));
  hlBots.forEach((x) => {
    x.sc = sc(x);
  });
  hlBots.sort((a, b) => b.sc - a.sc);
  const hlQuota = Math.max(0, HIGHLY_N - wtBots.length);
  const keepHl = hlBots.slice(0, hlQuota);
  const fillTo = all.length >= BOT_CAP ? hlQuota : keepHl.length;
  const need = Math.max(0, fillTo - keepHl.length);
  out.elite = keepNormal.length;
  out.highlev = keepHl.length + need + wtBots.length;
  out.keptNormal = keepNormal.length;
  out.keptHighlev = keepHl.length + wtBots.length;
  const shardLens = (idx.shards || []).map((a) => a.length);
  const conform = all.length === BOT_CAP && keepNormal.length === ELITE_N && hlBots.length + wtBots.length === HIGHLY_N && shardLens.length === SHARDS && shardLens.every((n2) => n2 === SHARD_SOFT) && keepHl.every((x) => x.b.tag === "highlev" && x.b.grp === "highlev" && hlConforms(x.b.cfg, x.b.hlGroup)) && wtBots.every((x) => isSq(x.b) ? sqConforms(x.b.cfg) : wtConforms(x.b.cfg)) && (wtBots.length ? true : HL_GROUPS.every((g) => hlBots.filter((x) => hlGroupOf(x.b) === g).length === HL_GROUP_N));
  if (conform) {
    out.unchanged = true;
    out.botsTotal = all.length;
    out.created = 0;
    out.removed = 0;
    out.changed = 0;
    return out;
  }
  keepNormal.forEach((x) => {
    x.b.highlev = false;
    if (x.b.tag === "highlev") x.b.tag = "league";
    if (x.b.grp === "highlev") x.b.grp = "";
  });
  keepHl.forEach((x, k) => {
    const b = x.b;
    const oldLev = Number(b.cfg && b.cfg.lev) || 30;
    const lev = HL_LEVS.reduce((best, L) => Math.abs(L - oldLev) < Math.abs(best - oldLev) ? L : best, HL_LEVS[0]);
    const setup = hlSetupOf(b.cfg);
    const g = HL_GROUPS[k % HL_GROUPS.length];
    b.cfg = highlev75Cfg(lev, setup, k + (Number(b.gen) || 1), g);
    b.allocMode = "allin";
    b.hlGroup = g;
    b.highlev = true;
    b.tag = "highlev";
    b.grp = "highlev";
    b.strat = "highlev";
    b.tier = HL_SETUP_TAG[setup];
    b.filt = `\uACE0\uBC30${lev}x`;
    b.name = `[\uACE0\uBC30${lev}x\xB7${HL_SETUP_TAG[setup]}]`.slice(0, 24);
    log(b, "config", `\u26A1 v7.5 \uACE0\uBC30 75 \uADDC\uACA9 \uC801\uC6A9 \xB7 ${g}\uC870 \xB7 ${lev}x \xB7 ${HL_SETUP_TAG[setup]} \xB7 \uBE44\uC911 ${b.cfg.marginPct}% \xB7 TP1 ${b.cfg.tp1}%(${Math.round(b.cfg.tp1Frac * 100)}% \uC804\uB7C9 \uC775\uC808) \xB7 SL ${b.cfg.slAtrMult ? `${b.cfg.slAtrMult}\xD7ATR(0.5~1.0%)` : b.cfg.sl + "%"} \xB7 volMin 0 \xB7 \uAE09\uBCC0\uCEF7 off \xB7 \uCFE8\uD0C0\uC784 0 \xB7 1h\uC5ED\uD589 \uD574\uC81C`);
    out.preserved.push({ id: b.id, name: b.name, lev, setup, group: g, seed: b.seed, trades: statsAll(b).trades || 0 });
  });
  const usedIds = new Set(all.map((x) => x.b.id));
  const fresh = [];
  let seq = 0;
  for (let k = 0; k < need; k++) {
    const g = HL_GROUPS[(keepHl.length + k) % HL_GROUPS.length];
    const prof = hl75Profile(keepHl.length + k, g);
    let id = "";
    do {
      id = "H7" + String(++seq).padStart(3, "0");
    } while (usedIds.has(id));
    usedIds.add(id);
    const bot = newBot(id, prof.name.slice(0, 24), "APEX \uACE0\uBC30", now, {
      cfg: prof.cfg,
      seed: DEF_SEED,
      gen: 1,
      mx: null,
      seedPct: Number(prof.cfg.marginPct) || FULL_SEED_PCT,
      highlev: true,
      hlGroup: g,
      strat: "highlev",
      tier: prof.label,
      filt: `\uACE0\uBC30${prof.lev}x`,
      grp: "highlev",
      tag: "highlev",
      allocMode: "allin"
    });
    bot.enabled = true;
    log(bot, "info", `\u26A1 \uACE0\uBC30 75 \uC2E0\uC778 \uD22C\uC785 \xB7 ${g}\uC870 \xB7 ${prof.lev}x \xB7 ${prof.label} \xB7 \uBE44\uC911 ${prof.cfg.marginPct}% \xB7 TP1 ${prof.cfg.tp1}%(${Math.round(prof.cfg.tp1Frac * 100)}% \uC804\uB7C9 \uC775\uC808) / TP2 ${prof.cfg.tp2}% \xB7 SL ${prof.cfg.slAtrMult ? `${prof.cfg.slAtrMult}\xD7ATR` : prof.cfg.sl + "%"} \xB7 \uC9C4\uC785 \uC81C\uC57D \uC644\uC804 \uD574\uC81C`);
    fresh.push({ b: bot, isNew: true });
  }
  const keepHlAll = [...keepHl, ...fresh];
  const finalList = [...keepNormal.map((x) => x.b), ...keepHlAll.map((x) => x.b), ...wtBots.map((x) => x.b)];
  const finalIds = new Set(finalList.map((b) => b.id));
  for (const x of all) if (!finalIds.has(x.b.id)) out.removedIds.push(x.b.id);
  out.removed = out.removedIds.length;
  out.created = fresh.length;
  out.botsTotal = finalList.length;
  out.changed = out.created + out.removed;
  const byShard = placeByType(finalList);
  for (let i = 0; i < SHARDS; i++) {
    await saveShard(i, { bots: byShard[i] });
    out.shards[i] = Object.keys(byShard[i]).length;
  }
  idx.shards = byShard.map((m) => Object.keys(m));
  idx.order = finalList.map((b) => b.id);
  idx.sum = {};
  idx.pos = {};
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
__name(leagueReorg75, "leagueReorg75");
async function leagueMix75(idx, now, server, opts) {
  const out = { ok: true, scanned: 0, highlev: 0, changed: 0, groups: { A: 0, B: 0, C: 0 }, unchanged: false, shards: [], kept: [] };
  const data = {};
  for (let i = 0; i < SHARDS; i++) data[i] = await readShard(i);
  const bots = [];
  for (let i = 0; i < SHARDS; i++) {
    for (const id of Object.keys(data[i] && data[i].bots || {})) {
      const b = normalizeBot(data[i].bots[id]);
      if (!b || !isHighLev(b)) continue;
      b.id = b.id || id;
      if (isProtectedHl(b)) continue;
      bots.push({ b, sh: i });
    }
  }
  if (!bots.length) return { ...out, ok: false, error: "\uACE0\uBC30 \uBD07\uC774 \uC5C6\uC2B5\uB2C8\uB2E4" };
  out.scanned = bots.length;
  out.highlev = bots.length;
  bots.forEach((x) => {
    const s = surviveScore(x.b);
    x.sc = s.score * (s.lowSample ? Math.min(1, (Number(s.trades) || 0) / MIN_TRADES) : 1);
  });
  bots.sort((a, b) => b.sc - a.sc || (String(a.b.id) < String(b.b.id) ? -1 : 1));
  bots.forEach((x, k) => {
    x.g = HL_GROUPS[k % HL_GROUPS.length];
  });
  const same = bots.every((x) => hlGroupOf(x.b) === x.g && hlConforms(x.b.cfg, x.g) && (!x.b.hlGroup || x.b.hlGroup === x.g));
  if (same) {
    out.unchanged = true;
    bots.forEach((x) => {
      out.groups[x.g] += 1;
    });
    out.kept = bots.map((x) => ({ id: x.b.id, group: x.g }));
    return out;
  }
  const dirty = {};
  bots.forEach((x, k) => {
    const b = x.b;
    const oldLev = Number(b.cfg && b.cfg.lev) || 30;
    const lev = HL_LEVS.reduce((best, L) => Math.abs(L - oldLev) < Math.abs(best - oldLev) ? L : best, HL_LEVS[0]);
    const setup = hlSetupOf(b.cfg);
    b.cfg = highlev75Cfg(lev, setup, k + (Number(b.gen) || 1), x.g);
    b.hlGroup = x.g;
    b.highlev = true;
    b.tag = "highlev";
    b.grp = "highlev";
    b.strat = "highlev";
    b.tier = HL_SETUP_TAG[setup];
    b.filt = `\uACE0\uBC30${lev}x`;
    b.name = `[\uACE0\uBC30${lev}x\xB7${HL_SETUP_TAG[setup]}]`.slice(0, 24);
    b.allocMode = "allin";
    log(b, "config", `\u{1F3B2} A/B/C \uD63C\uD569 \uBC30\uC815 \xB7 ${x.g}\uC870 \xB7 ${lev}x \xB7 ${HL_SETUP_TAG[setup]} \xB7 \uBE44\uC911 ${b.cfg.marginPct}% \xB7 SL ${b.cfg.slAtrMult ? `${b.cfg.slAtrMult}\xD7ATR(0.5~1.0%)` : b.cfg.sl + "%"} \xB7 TP1 ${b.cfg.tp1}%(${Math.round(b.cfg.tp1Frac * 100)}% \uC804\uB7C9 \uC775\uC808)`);
    data[x.sh].bots[b.id] = b;
    idxSync(idx, b, x.sh);
    dirty[x.sh] = true;
    out.changed += 1;
    out.groups[x.g] += 1;
    out.kept.push({ id: b.id, group: x.g, lev, setup, marginPct: b.cfg.marginPct, sl: b.cfg.slAtrMult ? `1.2\xD7ATR` : b.cfg.sl, trades: statsAll(b).trades || 0 });
  });
  for (const k of Object.keys(dirty)) await saveShard(Number(k), data[k]);
  await writeIndex(idx);
  if (server) {
    server.lastMix = { at: now, atKst: kstStr(now), groups: out.groups, changed: out.changed };
    server.split = { ...server.split || {}, elite: (idx.order || []).filter((id) => idx.sum[id] && !isHighLev(idx.sum[id])).length, highlev: bots.length, total: (idx.order || []).length, at: now, atKst: kstStr(now), mix: out.groups };
  }
  return out;
}
__name(leagueMix75, "leagueMix75");
function newSqBot(id, i, now, gen) {
  const d = sqDef(i);
  const cfg = sqCfg(d.i);
  const bot = newBot(id, sqName(d.i).slice(0, 24), "APEX S\uC870", now, {
    cfg,
    seed: DEF_SEED,
    gen: gen || 1,
    mx: null,
    highlev: true,
    hlGroup: "S",
    strat: "highlev",
    tier: "S\uC870",
    filt: `S${d.i}`,
    grp: "highlev",
    tag: "highlev",
    filters: DEF_FILTERS(),
    allocMode: null
  });
  bot.allocMode = null;
  bot.sq = d.i;
  bot.sqVer = SQ_VER;
  bot.enabled = true;
  log(bot, "config", `\u{1F6E1} S\uC870 ${d.i} \uD22C\uC785 \xB7 ${d.label} \xB7 ${d.lev}x \xB7 1\uD68C \uC190\uC2E4 ${d.risk}% \uACE0\uC815 \xB7 TP1 \u2265${d.key === "meanrev" ? SQ_MR_TP1_MIN : SQ_TP1_MIN}%\uC5D0\uC11C ${Math.round(cfg.tp1Frac * 100)}% \uC775\uC808 \u2192 \uBCF8\uC808+${SQ_BE_BUF}%${cfg.trailAtrMult ? ` \xB7 \uB0A8\uC740 \uBB3C\uB7C9 ${cfg.trailAtrMult}\xD7ATR \uD2B8\uB808\uC77C` : ""} \xB7 \uBA54\uC774\uCEE4 \uC9C4\uC785 ${SQ_MAKER_FEE}% \xB7 \uC3E0\uB9BC \uD68C\uD53C \xB7 3\uC5F0\uD328 1\uC2DC\uAC04 \uD734\uC2DD \xB7 \uD558\uB8E8 -3% \uC815\uC9C0`);
  return bot;
}
__name(newSqBot, "newSqBot");
async function leagueSq12(idx, now, server) {
  const out = { ok: true, ver: SQ_VER, created: 0, kept: 0, missing: [], bots: [] };
  const datas = {};
  for (let i = 0; i < SHARDS; i++) datas[i] = await readShard(i);
  const all = [];
  for (let i = 0; i < SHARDS; i++) for (const id of Object.keys(datas[i].bots || {})) {
    const b = datas[i].bots[id];
    if (!b) continue;
    if (!b.id) b.id = id;
    all.push({ b, sh: i });
  }
  if (all.length < 50) return { ...out, ok: false, error: `\uBD07\uC744 \uCDA9\uBD84\uD788 \uC77D\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4(${all.length}\uBA85) \u2014 \uC800\uC7A5\uC18C \uC0C1\uD0DC\uB97C \uD655\uC778\uD558\uC138\uC694` };
  const byIdx = /* @__PURE__ */ new Map();
  for (const x of all.filter((x2) => isSq(x2.b))) {
    const k = Number(x.b.sq) || Number(x.b.cfg && x.b.cfg.sqIdx || 0);
    if (k >= 1 && k <= SQ_N && !byIdx.has(k)) byIdx.set(k, x);
  }
  const victims = all.filter((x) => isHighLev(x.b) && !isProtectedHl(x.b) && !x.b.pos);
  const sc = /* @__PURE__ */ __name((x) => {
    const s2 = surviveScore(x.b);
    return s2.score * (s2.lowSample ? Math.min(1, (Number(s2.st.trades) || 0) / MIN_TRADES) : 1);
  }, "sc");
  victims.forEach((x) => {
    x.sc = sc(x);
  });
  victims.sort((a, b) => a.sc - b.sc || (String(a.b.id) < String(b.b.id) ? -1 : 1));
  const dirty = {};
  for (const d of SQ_DEFS) {
    const have = byIdx.get(d.i);
    if (have && sqConforms(have.b.cfg)) {
      out.kept += 1;
      out.bots.push({ id: have.b.id, name: have.b.name, sq: d.i });
      continue;
    }
    const slot = have || victims.shift() || null;
    if (!slot) {
      out.missing.push(d.i);
      continue;
    }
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
__name(leagueSq12, "leagueSq12");
var PRUNE_MIN_TRADES = 5;
async function leagueTrim(idx, now, server, opts) {
  const o = opts || {};
  const target = Math.max(TRIM_MIN_KEEP, Math.floor(Number(o.target) || LEAGUE_TARGET));
  const price2 = Number(server && server.ind && server.ind.price) || 0;
  const out = { ok: true, apply: !!o.apply, target, before: 0, after: 0, bots: [], suggest: [], removed: [], missing: [], shortfall: 0 };
  if (!(price2 > 0)) return { ...out, ok: false, error: "\uD604\uC7AC\uAC00\uAC00 \uC5C6\uC5B4 \uD3C9\uAC00\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4" };
  const datas = {};
  for (let i = 0; i < SHARDS; i++) datas[i] = await readShard(i);
  const all = [];
  for (let i = 0; i < SHARDS; i++) for (const id of Object.keys(datas[i].bots || {})) {
    const b = datas[i].bots[id];
    if (b) {
      if (!b.id) b.id = id;
      all.push({ b, sh: i });
    }
  }
  out.before = all.length;
  if (all.length < TRIM_MIN_KEEP) return { ...out, ok: false, error: `\uBD07\uC744 \uCDA9\uBD84\uD788 \uC77D\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4(${all.length}\uBA85) \u2014 \uC911\uB2E8` };
  const groupOf = /* @__PURE__ */ __name((b) => isBankkul(b) ? "\uBC18\uAFC0" : isBeast(b) ? "\uC57C\uC218" : isSq(b) ? "S\uC870" : isWrongTest(b) ? "\uC624\uB2F5\uD14C\uC2A4\uD2B8" : isHighLev(b) ? (hlGroupOf(b) || "A") + "\uC870" : isUserBot(b) ? "\uC0AC\uC6A9\uC790" : "\uC815\uC608", "groupOf");
  const rows = all.map(({ b, sh }) => {
    const st = statsAll(b);
    const eq = equityOf(b, price2);
    const ret = b.seed > 0 ? (eq - b.seed) / b.seed * 100 : 0;
    const tr = Number(st.trades) || 0, pf = Number(st.pf) || 0;
    const bad = ret < 0 || tr >= PRUNE_MIN_TRADES && pf < 1;
    return {
      id: b.id,
      sh,
      name: b.name,
      group: groupOf(b),
      highlev: isHighLev(b),
      protected: isProtectedHl(b),
      lev: Number(b.cfg && b.cfg.lev) || 0,
      retPct: Math.round(ret * 100) / 100,
      trades: tr,
      winRate: st.winRate,
      pf: st.pf,
      pos: !!b.pos,
      bad,
      score: surviveScore(b).score
    };
  });
  rows.sort((a, b) => (a.highlev === b.highlev ? 0 : a.highlev ? -1 : 1) || a.retPct - b.retPct);
  out.bots = rows;
  const need = Math.max(0, all.length - target);
  const byScore = /* @__PURE__ */ __name((a, b) => a.score - b.score || a.retPct - b.retPct, "byScore");
  const t1 = rows.filter((r) => r.highlev && !r.protected && r.bad).sort(byScore);
  const t2 = rows.filter((r) => r.highlev && !r.protected && !r.bad).sort(byScore);
  const t3 = rows.filter((r) => r.highlev && r.protected && r.bad).sort(byScore);
  out.suggest = [...t1.map((r) => ({ ...r, why: "\uACE0\uBC30 \uC131\uC801 \uBBF8\uB2EC" })), ...t2.map((r) => ({ ...r, why: "\uACE0\uBC30 \uD558\uC704 \uC810\uC218" })), ...t3.map((r) => ({ ...r, why: "\uC2E4\uD5D8\uAD70 \uC131\uC801 \uBBF8\uB2EC" }))].slice(0, need);
  out.shortfall = Math.max(0, need - out.suggest.length);
  out.after = all.length;
  if (!o.apply) return out;
  const ids = Array.isArray(o.ids) ? Array.from(new Set(o.ids.map(String))) : [];
  if (!ids.length) return { ...out, ok: false, error: "\uC9C0\uC6B8 \uBD07 id \uBAA9\uB85D(ids)\uC774 \uD544\uC694\uD569\uB2C8\uB2E4 \u2014 \uB4DC\uB77C\uC774\uB7F0 \uACB0\uACFC\uC5D0\uC11C \uACE8\uB77C \uBCF4\uB0B4\uC138\uC694" };
  const at = new Map(all.map((x) => [String(x.b.id), x]));
  out.missing = ids.filter((id) => !at.has(id));
  if (out.missing.length) return { ...out, ok: false, error: `\uC5C6\uB294 \uBD07 id: ${out.missing.join(", ")}` };
  if (all.length - ids.length < TRIM_MIN_KEEP) return { ...out, ok: false, error: `\uC815\uB9AC \uD6C4 ${all.length - ids.length}\uBA85 \u2014 \uC548\uC804\uC120 ${TRIM_MIN_KEEP}\uBA85 \uBBF8\uB9CC\uC774\uB77C \uC911\uB2E8` };
  const dirty = {};
  for (const id of ids) {
    const { b, sh } = at.get(id);
    if (b.pos) finishTrade(b, now, price2, "TRIM", []);
    b.bankruptAt = now;
    b.lastEquity = equityOf(b, price2);
    b.evictReason = "trim";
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
    server.split = { ...server.split || {}, total: idx.order.length };
  }
  return out;
}
__name(leagueTrim, "leagueTrim");
async function leaguePruneHl(idx, now, server, opts) {
  const o = opts || {};
  const price2 = Number(server && server.ind && server.ind.price) || 0;
  const out = { ok: true, apply: !!o.apply, scanned: 0, removed: [], kept: [], before: 0, after: 0 };
  if (!(price2 > 0)) return { ...out, ok: false, error: "\uD604\uC7AC\uAC00\uAC00 \uC5C6\uC5B4 \uD3C9\uAC00\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4" };
  const datas = {};
  for (let i = 0; i < SHARDS; i++) datas[i] = await readShard(i);
  let total = 0;
  for (let i = 0; i < SHARDS; i++) total += Object.keys(datas[i].bots || {}).length;
  out.before = total;
  if (total < 30) return { ...out, ok: false, error: `\uBD07\uC744 \uCDA9\uBD84\uD788 \uC77D\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4(${total}\uBA85) \u2014 \uC911\uB2E8` };
  const dirty = {};
  for (let i = 0; i < SHARDS; i++) {
    for (const id of Object.keys(datas[i].bots || {})) {
      const b = datas[i].bots[id];
      if (!b || !isHighLev(b) || isProtectedHl(b)) continue;
      out.scanned += 1;
      const st = statsAll(b);
      const eq = equityOf(b, price2);
      const ret = b.seed > 0 ? (eq - b.seed) / b.seed * 100 : 0;
      const bad = ret < 0 || (Number(st.trades) || 0) >= PRUNE_MIN_TRADES && (Number(st.pf) || 0) < 1;
      const rec = { id, name: b.name, retPct: Math.round(ret * 100) / 100, trades: st.trades, pf: st.pf, pos: !!b.pos };
      if (!bad) {
        out.kept.push(rec);
        continue;
      }
      out.removed.push(rec);
      if (!o.apply) continue;
      if (b.pos) finishTrade(b, now, price2, "PRUNE", []);
      b.bankruptAt = now;
      b.lastEquity = equityOf(b, price2);
      b.evictReason = "prune";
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
      server.split = { ...server.split || {}, total: idx.order.length, pruned: out.removed.length };
    }
  }
  return out;
}
__name(leaguePruneHl, "leaguePruneHl");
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
  if (!all.length) return { ...out, ok: false, error: "\uBD07\uC774 \uC5C6\uC2B5\uB2C8\uB2E4" };
  const alive = all.filter((x) => isHighLev(x.b) && !x.b.bankrupt);
  const byIdx = /* @__PURE__ */ new Map();
  let dupes = 0;
  for (const x of all.filter((x2) => isWrongTest(x2.b))) {
    const k = Number(x.b.wt) || Number(x.b.cfg && x.b.cfg.wtIdx || 0);
    if (!(k >= 1 && k <= WT_N)) continue;
    if (byIdx.has(k)) {
      dupes += 1;
      continue;
    }
    byIdx.set(k, x);
  }
  out.dupes = dupes;
  out.wrongtest = byIdx.size;
  const fresh = /* @__PURE__ */ __name((x, d) => {
    const b = x.b, c = b.cfg || {};
    return Number(b.wtVer) === WT_VER && !b.bankrupt && b.id && b.name === wtName(d.i) && !!c.wtCut && Number(c.wtIdx) === d.i && wtConforms(c);
  }, "fresh");
  const ready = byIdx.size === WT_N && WT_DEFS.every((d) => fresh(byIdx.get(d.i), d)) && !dupes;
  const list = /* @__PURE__ */ __name(() => [...byIdx.values()].sort((a, b) => (Number(a.b.wt) || 0) - (Number(b.b.wt) || 0)).map((x) => ({ id: x.b.id, name: x.b.name, wt: Number(x.b.wt) || Number(x.b.cfg.wtIdx) || 0, lev: x.b.cfg.lev, sl: x.b.cfg.sl, tp1: x.b.cfg.tp1, createdAt: x.b.createdAt })), "list");
  if (ready) {
    out.unchanged = true;
    out.bots = list();
    out.total = idx.order.length;
    out.highlev = alive.length;
    return out;
  }
  const victims = alive.filter((x) => !isProtectedHl(x.b));
  const sc = /* @__PURE__ */ __name((x) => {
    const s = surviveScore(x.b);
    return s.score * (s.lowSample ? Math.min(1, (Number(s.trades) || 0) / MIN_TRADES) : 1);
  }, "sc");
  victims.forEach((x) => {
    x.sc = sc(x);
  });
  victims.sort((a, b) => a.sc - b.sc || (String(a.b.id) < String(b.b.id) ? -1 : 1));
  const dirty = {};
  for (const d of WT_DEFS) {
    let slot = byIdx.get(d.i) || null;
    let reused = !!slot;
    if (!slot) {
      slot = victims.shift() || null;
      reused = false;
    }
    if (!slot) {
      out.missing.push(d.i);
      continue;
    }
    const cfg = wrongtestCfg(d.i);
    const bot = newBot(slot.b.id, wtName(d.i).slice(0, 24), "APEX \uC624\uB2F5\uD14C\uC2A4\uD2B8", now, {
      cfg,
      seed: DEF_SEED,
      gen: 1,
      mx: null,
      seedPct: FULL_SEED_PCT,
      highlev: true,
      hlGroup: HL_GROUPS.includes(slot.b.hlGroup) ? slot.b.hlGroup : "A",
      strat: "highlev",
      tier: "\uC624\uB2F5\uD14C\uC2A4\uD2B8",
      filt: `\uC624\uB2F5${d.i}`,
      grp: "highlev",
      tag: "highlev",
      filters: DEF_FILTERS(),
      allocMode: "allin"
    });
    bot.wt = d.i;
    bot.wtVer = WT_VER;
    bot.enabled = true;
    const volTxt = cfg.volMin > WT_VOL_MIN ? `${WT_VOL_MIN}\u2192${cfg.volMin}x` : `${WT_VOL_MIN}x`;
    log(bot, "config", `\u{1F9EA} \uC624\uB2F5\uD14C\uC2A4\uD2B8 ${d.i} v${WT_VER} \uD22C\uC785 \xB7 ${d.label} \xB7 ${cfg.lev}x \xB7 \uBE44\uC911 ${cfg.marginPct}% \xB7 TP1 ${cfg.tp1}%(100% \uC804\uB7C9) / SL ${cfg.sl}%(\uC190\uC775\uBE44 ${(cfg.tp1 / cfg.sl).toFixed(2)}) \xB7 \uC624\uB2F5 \uCEF7(1h\uC5ED\uD589 ${cfg.htfFilter ? "ON" : "\uD574\uC81C"}\xB7RSI ${WT_RSI_HOT}/${WT_RSI_COLD}\xB7\uAC70\uB798\uB7C9 ${volTxt}\xB7\uAE09\uBCC0) \xB7 2\uC2DC\uAC04 \uBB34\uAC70\uB798 \uC2DC \uC644\uD654`);
    datas[slot.sh].bots[slot.b.id] = bot;
    idxSync(idx, bot, slot.sh);
    dirty[slot.sh] = 1;
    if (reused) out.reset += 1;
    else out.created += 1;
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
    server.split = { ...server.split || {}, wrongtest: out.wrongtest };
  }
  return out;
}
__name(leagueWrongTest10, "leagueWrongTest10");
var REPAIR_DEV = 5e6;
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
      if (!o.apply || only && !only.has(id)) continue;
      if (bot.pos) {
        bot.pos = null;
      }
      bot.cash = bot.seed;
      bot.trades = [];
      delete bot.acc;
      cxReset(bot);
      bot.dayPnl = 0;
      bot.dayStop = false;
      bot.dayKey = kstDayKey(now);
      bot.dayStartEquity = bot.seed;
      bot.lastExit = { long: 0, short: 0 };
      bot.weekIndex = 1;
      bot.weekStartTs = now;
      bot.weeks = [{ i: 1, startTs: now, endTs: null, closed: false }];
      bot.bankrupt = false;
      bot.bankruptAt = 0;
      bot.enabled = true;
      log(bot, "config", `\u{1F6E0} \uACC4\uC88C \uBCF5\uAD6C \xB7 \uC800\uC7A5 \uCC28\uBD84 \uBC84\uADF8\uB85C \uC911\uBCF5 \uCCAD\uC0B0\uB41C \uD604\uAE08(\uD3B8\uCC28 ${fmt(dev)}\uC6D0)\uC744 \uC815\uB9AC\uD558\uACE0 1\uC5B5 \uC6D0\uC5D0\uC11C \uB2E4\uC2DC \uCD9C\uBC1C(\uC124\uC815\xB7\uC138\uB300 \uC720\uC9C0)`);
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
__name(leagueRepairAccounts, "leagueRepairAccounts");
async function removeLeagueBots(idx) {
  const ids = idx.order.filter((id) => idx.sum[id] && idx.sum[id].t === "league");
  const byShard = {};
  for (const id of ids) {
    const s = shardOfId(idx, id);
    if (s != null) (byShard[s] || (byShard[s] = [])).push(id);
  }
  await Promise.all(Object.keys(byShard).map(async (k) => {
    const i = Number(k);
    const data = await readShard(i);
    for (const id of byShard[k]) {
      delete data.bots[id];
      idxRemove(idx, id);
    }
    await saveShard(i, data);
  }));
  return ids.length;
}
__name(removeLeagueBots, "removeLeagueBots");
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
  const per2 = [];
  let left = add;
  for (let i = 0; i < SHARDS && left > 0; i++) {
    const n2 = Math.max(0, Math.min(caps[i], left));
    per2[i] = n2;
    left -= n2;
  }
  const loaded = {};
  await Promise.all(per2.map(async (n2, i) => {
    if (n2 > 0) loaded[i] = await readShard(i);
  }));
  const used = /* @__PURE__ */ new Set();
  if (!o.matrix) for (const id of existing) {
    const e = idx.sum[id];
    if (e && e.mx != null) used.add(e.mx);
  }
  const nextMx = /* @__PURE__ */ __name(() => {
    let i = 0;
    while (used.has(i)) i++;
    used.add(i);
    return i;
  }, "nextMx");
  let created = 0;
  let leagueN = existing.filter((id) => idx.sum[id].t === "league").length;
  const byGroup = { trend: 0, scalp: 0, range: 0, hybrid: 0 };
  for (let i = 0; i < SHARDS; i++) {
    const n2 = per2[i] || 0;
    for (let c = 0; c < n2; c++) {
      const mxi = nextMx();
      const prof = matrixProfile(mxi);
      const id = "L" + String(leagueN + 1).padStart(3, "0") + Math.random().toString(36).slice(2, 5);
      const bot = newBot(id, prof.name, "APEX \uB9AC\uADF8", now, {
        cfg: prof.cfg,
        grp: prof.grp,
        gen: 1,
        keepBase: matrixKeepBase(mxi),
        mx: mxi,
        strat: prof.strat,
        tier: prof.tier,
        filt: prof.filt,
        tag: "league",
        allocMode: allocForBot({ cfg: prof.cfg }, mxi)
        // v7.3 — 4방식을 고르게(25×4) 배정
      });
      bot.enabled = true;
      log(bot, "info", `\u{1F9EC} 5\xD75\xD74 \uB9E4\uD2B8\uB9AD\uC2A4 \xB7 ${prof.detail}`);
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
__name(leagueSeed, "leagueSeed");
async function runAll(trigger, opts) {
  const o = opts || {};
  const now = Date.now();
  let server = await readServer() || { cronCount: 0 };
  let serverRaw = null;
  try {
    serverRaw = JSON.parse(JSON.stringify(server));
  } catch (_) {
    serverRaw = null;
  }
  if (!(Number(server.idleBaseAt) > 0)) {
    server.idleBaseAt = now;
    server.idleBaseAtKst = kstStr(now);
  }
  setIdleBase(Number(server.idleBaseAt));
  let ind;
  try {
    const k = await fetchKlines();
    ind = computeInd(k.rows, now);
    ind.source = k.source;
    ind.symbol = k.symbol;
    const spot = await fetchSpot();
    if (spot) {
      ind.price = spot;
      ind.spot = true;
    }
    try {
      const m1 = await fetchM1();
      const rows = (m1 && Array.isArray(m1.rows) ? m1.rows : []).filter((r) => r && r[0] + 6e4 <= now + 2e3);
      const a = rows[rows.length - 1], b = rows[rows.length - 2];
      if (a) {
        const hi = Math.max(Number(a[2]) || 0, b ? Number(b[2]) || 0 : 0);
        const lo = Math.min(Number(a[3]) || 1e12, b ? Number(b[3]) || 1e12 : 1e12);
        ind.m1 = { hi: hi > 0 ? Math.round(hi * 100) / 100 : 0, lo: lo < 1e12 ? Math.round(lo * 100) / 100 : 0, t: Number(a[0]) || 0, src: m1.src || null, stale: !!m1.stale };
      } else ind.m1 = null;
    } catch (_) {
      ind.m1 = null;
    }
  } catch (e) {
    server.lastCronTs = now;
    server.lastTrigger = trigger;
    server.error = String(e && e.message || e);
    await saveServer(server);
    return { ok: false, error: server.error };
  }
  const prevHtf = server.ind && server.ind.htfTrend ? server.ind.htfTrend : null;
  let htf = prevHtf && prevHtf.trend ? prevHtf : null;
  if (!htf || !htf.at || now - htf.at >= HTF_CACHE_MS) {
    try {
      const h = await fetchHTF();
      htf = { ...htfInd(h.rows, now), at: now, source: h.source };
    } catch (e) {
      htf = htf ? { ...htf, stale: true } : { trend: "flat", ema20: null, ema60: null, at: 0, error: "1h \uC2DC\uC138 \uC2E4\uD328" };
    }
  }
  ind.htfTrend = htf;
  const prevF = server.ind && server.ind.funding ? server.ind.funding : null;
  let funding = prevF;
  if (!funding || !funding.at || now - funding.at >= FUNDING_CACHE_MS) {
    try {
      const f = await fetchFunding();
      funding = { ...f, stale: false };
    } catch (e) {
      funding = prevF ? { ...prevF, stale: true } : { rate: 0, pct: 0, at: 0, source: null, stale: true, error: "\uD380\uB529\uBE44 \uC870\uD68C \uC2E4\uD328" };
    }
  }
  ind.funding = funding;
  ind.fundingRate = Number(funding.pct) || 0;
  const prevEx = server.ind && server.ind.exchange ? server.ind.exchange : null;
  let exq = prevEx;
  if (!exq || !exq.at || now - Number(exq.at) >= EXSQ_CACHE_MS) {
    try {
      exq = { ...await fetchExLs(), at: now, stale: false, err: null };
    } catch (e) {
      const msg = String(e && e.message || e).slice(0, 160);
      exq = prevEx ? { ...prevEx, stale: true, err: msg } : { at: now, stale: true, err: msg, src: null };
    }
  }
  ind.exchange = exq;
  ind.mktRegime = marketRegimeOf(ind);
  const prevUntil = server.ind && Number(server.ind.spikeUntil) || 0;
  const spikeNew = !!ind.spike && prevUntil < now;
  ind.spikeUntil = spikeNew ? now + SPIKE_WINDOW_MS : prevUntil > now ? prevUntil : 0;
  ind.spikeAt = spikeNew ? now : server.ind && Number(server.ind.spikeAt) || 0;
  ind.spikeActive = ind.spikeUntil > now;
  const rotE = Number.isFinite(Number(server.rotElite)) ? (Number(server.rotElite) % ELITE_ROT + ELITE_ROT) % ELITE_ROT : 0;
  const eliteDue = !!o.allShards || rotE === 0;
  let idx = null, idxSnap = null;
  const loadIdx = /* @__PURE__ */ __name(async () => {
    if (idx) return idx;
    idx = await ensureIndex();
    idxSnap = { sum: {}, meta: {} };
    try {
      for (const id of Object.keys(idx.sum)) if (idx.sum[id]) idxSnap.sum[id] = idxPack(idx.sum[id]);
      idxSnap.meta = { v: idx.v, shards: JSON.parse(JSON.stringify(idx.shards || [])), order: (idx.order || []).slice(), updatedAt: idx.updatedAt || 0 };
    } catch (_) {
      idxSnap.meta = {};
    }
    return idx;
  }, "loadIdx");
  if (eliteDue) await loadIdx();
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
    } catch (e) {
      server.lastEvolveError = String(e && e.message || e);
    }
  }
  const price2 = ind.price;
  if (!(server.mig && server.mig.reorg75)) {
    try {
      const rr = await leagueReorg75(await loadIdx(), now, server);
      if (rr && rr.ok) server.mig = { ...server.mig || {}, reorg75: true, reorg75At: now, reorg75Created: rr.created, reorg75Removed: rr.removed };
    } catch (e) {
      server.migError = String(e && e.message || e);
    }
  }
  if (!(server.mig && server.mig.layout1m)) {
    try {
      const lr = await leagueLayout(await loadIdx(), now);
      if (lr && lr.ok) server.mig = { ...server.mig || {}, layout1m: true, layout1mAt: now, layout1mMoved: lr.moved, layout1mShards: lr.shards };
    } catch (e) {
      server.migError = String(e && e.message || e);
    }
  }
  if (!(server.mig && server.mig.sq12) && server.mig && server.mig.reorg75) {
    try {
      const sr = await leagueSq12(await loadIdx(), now, server);
      if (sr && sr.ok) server.mig = { ...server.mig || {}, sq12: true, sq12At: now, sq12Created: sr.created };
      else server.migError = sr && sr.error || "sq12 failed";
    } catch (e) {
      server.migError = String(e && e.message || e);
    }
  }
  if (!(server.mig && server.mig.beast25) && server.mig && server.mig.sq12) {
    const inLg = idx ? idx.order.length : Number(server.botsTotal) || 0;
    if (inLg + BEAST_N > BOT_CAP) {
      server.mig = { ...server.mig || {}, beast25: "skip", beast25At: now, beast25Reason: `\uC2AC\uB86F ${inLg}/${BOT_CAP} \u2014 ${BEAST_N}\uBA85 \uD22C\uC785 \uC2DC \uC0C1\uD55C \uCD08\uACFC` };
    } else {
      try {
        const br = await leagueBeast25(await loadIdx(), now, server);
        if (br && br.ok) server.mig = { ...server.mig || {}, beast25: true, beast25At: now, beast25Created: br.created, beast25Kept: br.kept };
        else {
          const tries = (Number(server.mig && server.mig.beast25Try) || 0) + 1;
          server.mig = { ...server.mig || {}, beast25Try: tries, beast25Err: br && br.error || "beast25 failed" };
          server.migError = br && br.error || "beast25 failed";
          if (tries >= 5) server.mig.beast25 = "error";
        }
      } catch (e) {
        const tries = (Number(server.mig && server.mig.beast25Try) || 0) + 1;
        server.mig = { ...server.mig || {}, beast25Try: tries };
        server.migError = String(e && e.message || e);
        if (tries >= 5) server.mig.beast25 = "error";
      }
    }
  }
  if (!(server.mig && server.mig.bankkul) && server.mig && server.mig.beast25) {
    const inLg2 = idx ? idx.order.length : Number(server.botsTotal) || 0;
    if (inLg2 >= BOT_CAP) {
      server.mig = { ...server.mig || {}, bankkul: "skip", bankkulAt: now, bankkulReason: `\uC2AC\uB86F ${inLg2}/${BOT_CAP} \u2014 \uBC18\uAFC0 1\uBA85 \uD22C\uC785 \uC2DC \uC0C1\uD55C \uCD08\uACFC` };
    } else {
      try {
        const kr2 = await leagueBankkul(await loadIdx(), now, server);
        if (kr2 && kr2.ok) server.mig = { ...server.mig || {}, bankkul: true, bankkulAt: now, bankkulCreated: kr2.created, bankkulKept: kr2.kept, bankkulId: kr2.id };
        else {
          const tries = (Number(server.mig && server.mig.bankkulTry) || 0) + 1;
          server.mig = { ...server.mig || {}, bankkulTry: tries, bankkulErr: kr2 && kr2.error || "bankkul failed" };
          server.migError = kr2 && kr2.error || "bankkul failed";
          if (tries >= 5) server.mig.bankkul = "error";
        }
      } catch (e) {
        const tries = (Number(server.mig && server.mig.bankkulTry) || 0) + 1;
        server.mig = { ...server.mig || {}, bankkulTry: tries };
        server.migError = String(e && e.message || e);
        if (tries >= 5) server.mig.bankkul = "error";
      }
    }
  }
  if (!(server.mig && server.mig.beastAB) && server.mig && server.mig.beast25) {
    try {
      const ab = await leagueBeastAB(await loadIdx(), now);
      if (ab && ab.ok) server.mig = { ...server.mig || {}, beastAB: true, beastABAt: now, beastABIds: ab.ids, beastABNames: ab.names };
      else server.migError = ab && ab.error || "beastAB failed";
    } catch (e) {
      server.migError = String(e && e.message || e);
    }
  }
  if (!(server.mig && server.mig.beastABJoin)) {
    try {
      const abj = await leagueBeastABJoin(await loadIdx(), now);
      if (abj && abj.ok) server.mig = { ...server.mig || {}, beastABJoin: true, beastABJoinAt: now, beastABJoinIds: abj.ids, beastABJoinNames: abj.names, beastABJoinChanged: abj.changed };
      else server.migError = abj && abj.error || "beastABJoin failed";
    } catch (e) {
      server.migError = String(e && e.message || e);
    }
  }
  if (!(server.mig && server.mig.defaultRestore)) {
    try {
      const dr = await restoreDefaultBot(await loadIdx(), now);
      if (dr && dr.ok) server.mig = { ...server.mig || {}, defaultRestore: true, defaultRestoreAt: now, defaultRestoreChanged: dr.changed, defaultRestoreBefore: dr.before || null, defaultRestoreAfter: dr.after || null, defaultRestoreNote: dr.note || null };
      else server.migError = dr && dr.error || "defaultRestore failed";
    } catch (e) {
      server.migError = String(e && e.message || e);
    }
  }
  if (!(server.mig && server.mig.prune1) && server.mig && server.mig.sq12) {
    try {
      const pr = await leaguePruneHl(await loadIdx(), now, { ...server, ind: { ...server.ind || {}, price: ind.price } }, { apply: true });
      if (pr && pr.ok) {
        server.mig = { ...server.mig || {}, prune1: true, prune1At: now, prune1Removed: pr.removed.length, prune1After: pr.after };
        server.botsTotal = pr.after;
        server.lastPrune = { at: now, atKst: kstStr(now), removed: pr.removed.length, kept: pr.kept.length, total: pr.after };
      } else server.migError = pr && pr.error || "prune failed";
    } catch (e) {
      server.migError = String(e && e.message || e);
    }
  }
  if (!(server.mig && server.mig.diet76)) {
    try {
      const dd = await dietPass76();
      server.mig = { ...server.mig || {}, diet76: true, diet76At: now, diet76Folded: dd.folded, diet76Bots: dd.bots };
    } catch (e) {
      server.migError = String(e && e.message || e);
    }
  }
  if (!(server.mig && server.mig.pack76)) {
    try {
      let n2 = 0;
      for (let i = 0; i < SHARDS; i++) {
        const d = await readShard(i);
        await saveShard(i, d);
        n2 += Object.keys(d.bots || {}).length;
      }
      server.mig = { ...server.mig || {}, pack76: true, pack76At: now, pack76Bots: n2 };
    } catch (e) {
      server.migError = String(e && e.message || e);
    }
  }
  const evalShards = eliteDue ? [ELITE_SHARD, ...HL_SHARDS] : HL_SHARDS.slice();
  const usePatch = PATCH_WRITES && !(server && server.patchOff);
  const evalSet = new Set(evalShards);
  const evalShard = eliteDue ? ELITE_SHARD : HL_SHARDS[HL_SHARDS.length - 1];
  const closeMap = {};
  for (const id of idx ? idx.order : []) {
    const e = idx.sum[id];
    if (!e || !e.ps || !e.e) continue;
    const act = posActionOf(e, price2);
    if (!act) continue;
    const sh = shardOfId(idx, id);
    if (sh == null || evalSet.has(sh)) continue;
    (closeMap[sh] || (closeMap[sh] = /* @__PURE__ */ new Set())).add(id);
  }
  const SOLO_TOTAL = 12;
  const loadList = evalShards.slice();
  const solo = {};
  const soloIds = [];
  let soloCount = 0;
  for (const sh of Object.keys(closeMap)) {
    const ids = Array.from(closeMap[sh]);
    if (soloCount + ids.length > SOLO_TOTAL) {
      loadList.push(Number(sh));
      continue;
    }
    soloCount += ids.length;
    for (const id of ids) soloIds.push({ id, sh: Number(sh) });
  }
  const datas = {};
  await Promise.all(loadList.map(async (i) => {
    datas[i] = await readShard(i);
  }));
  await Promise.all(soloIds.map(async (x) => {
    const b = await readBotOnly(x.sh, x.id);
    if (b) solo[x.id] = { bot: b, sh: x.sh };
  }));
  const evs = [];
  const freshDeaths = [];
  const refilled = [];
  const beastOpen = { long: 0, short: 0 };
  if (idx) {
    for (const id of idx.order) {
      const e = idx.sum[id];
      if (e && e.bf && e.ps) beastOpen[e.ps.s === "short" ? "short" : "long"] += 1;
    }
  } else if (server.beast) {
    beastOpen.long = Number(server.beast.dirL) || 0;
    beastOpen.short = Number(server.beast.dirS) || 0;
  }
  if (spikeNew) evs.push({ ts: now, id: "market", n: "\uAE09\uBCC0\uC7A5 \uAC10\uC9C0", type: "spike", msg: `15\uBD84 \uBCC0\uB3D9\uD3ED ATR\xD73 \uCD08\uACFC(${ind.spikeRatio}x) \u2192 1\uC2DC\uAC04 \uC2E0\uADDC \uC9C4\uC785 \uC815\uC9C0` });
  if (autoEvolved) evs.push({ ts: now, id: "league", n: `\u{1F9EC} \uC138\uB300 \uC9C4\uD654 G${autoEvolved.gen}`, type: "evolve", msg: `\uC0DD\uC874 ${autoEvolved.survived} \xB7 \uAE30\uBCF8 ${autoEvolved.baseProtected} \xB7 \uAD50\uCCB4 ${autoEvolved.replaced}` });
  const results = [];
  const sig = /* @__PURE__ */ __name((b) => `${b.trades.length}|${b.logs.length}|${Math.round(b.cash)}|${b.pos ? `1:${b.pos.tp1Done ? 1 : 0}:${Math.round((Number(b.pos.peakPct) || 0) * 100)}:${Number(b.pos.pyrStage) || 0}:${Math.round(Number(b.pos.slPx) || 0)}` : 0}|${Math.round(b.dayPnl)}|${b.dayStop ? 1 : 0}|${b.weekIndex}|${b.lastCandleTs}|${b.idleRelax ? 1 : 0}`, "sig");
  const dirty = {};
  const touched = /* @__PURE__ */ new Set();
  let tp1Fixed = 0, evalHl = 0, evalEl = 0, badN = 0, idleEv = 0;
  for (const i of evalShards) {
    for (const id of Object.keys(datas[i] && datas[i].bots || {})) {
      const bot = datas[i] && datas[i].bots ? datas[i].bots[id] : null;
      if (!bot) {
        if (idx) {
          delete idx.sum[id];
          delete idx.pos[id];
        }
        continue;
      }
      if (isHighLev(bot)) evalHl += 1;
      else evalEl += 1;
      if (!bot.name || !(Number(bot.cash) > 0)) badN += 1;
      if (bot.bankrupt) {
        try {
          const rep = refillSlot(await loadIdx(), datas[i].bots, i, bot, now, server, freshDeaths);
          if (rep) {
            dirty[i] = true;
            touched.add(id);
            results.push({ id, ok: true, decision: `\uC2E0\uC778 \uC989\uC2DC \uCDA9\uC6D0 \xB7 ${rep.fromName}` });
            continue;
          }
        } catch (e) {
          results.push({ id, ok: false, error: String(e && e.message || e) });
          continue;
        }
      }
      if (isHighLev(bot) && !isSq(bot) && !isBeast(bot)) {
        if (!bot.cfg) bot.cfg = { ...DEF_CFG };
        if (Number(bot.cfg.tp1Frac) !== HL_TP1_FULL) {
          bot.cfg.tp1Frac = HL_TP1_FULL;
          dirty[i] = true;
          tp1Fixed += 1;
        }
        if (bot.pos && Number(bot.pos.tp1Frac) !== HL_TP1_FULL) {
          bot.pos.tp1Frac = HL_TP1_FULL;
          dirty[i] = true;
        }
      }
      bot.enabled = bot.enabled !== false;
      if (!bot.enabled) {
        bot.lastRunTs = bot.lastRunTs || 0;
        results.push({ id, ok: true, skipped: "off" });
        continue;
      }
      const before = sig(bot);
      try {
        const r = runBot(bot, now, ind, { beastOpen }, evs);
        if (sig(bot) !== before) dirty[i] = true;
        touched.add(id);
        if (r && r.idleEvicted) {
          idleEv += 1;
          try {
            const rep = refillSlot(await loadIdx(), datas[i].bots, i, bot, now, server, freshDeaths);
            if (rep) {
              dirty[i] = true;
              results.push({ id, ok: true, decision: `\u{1F4A4} \uBB34\uAC70\uB798 \uAD50\uCCB4 \xB7 ${rep.fromName}` });
              continue;
            }
          } catch (e) {
            results.push({ id, ok: false, error: String(e && e.message || e) });
            continue;
          }
        }
        results.push({ id, ok: true, decision: r.decision });
      } catch (e) {
        results.push({ id, ok: false, error: String(e && e.message || e) });
      }
    }
  }
  for (const shIdx of loadList) {
    if (evalSet.has(shIdx)) continue;
    const db = datas[shIdx] && datas[shIdx].bots ? datas[shIdx].bots : {};
    for (const id of closeMap[shIdx] || []) {
      const bot = db[id];
      if (!bot) {
        if (idx) {
          delete idx.sum[id];
          delete idx.pos[id];
        }
        continue;
      }
      bot.enabled = bot.enabled !== false;
      const before = sig(bot);
      try {
        runBot(bot, now, ind, { posOnly: true }, evs);
        if (sig(bot) !== before) dirty[shIdx] = true;
        touched.add(id);
        if (bot.bankrupt) {
          const rep = refillSlot(idx, db, shIdx, bot, now, server, freshDeaths);
          if (rep) {
            dirty[shIdx] = true;
            touched.add(id);
            refilled.push(rep);
          }
        }
      } catch (e) {
        results.push({ id, ok: false, error: String(e && e.message || e) });
      }
    }
  }
  for (const id of Object.keys(solo)) {
    const rec = solo[id];
    const bot = rec.bot;
    if (bot.bankrupt) {
      const box = { [id]: bot };
      const rep = refillSlot(idx, box, rec.sh, bot, now, server, freshDeaths);
      if (rep) {
        await saveBotOnly(rec.sh, id, box[id]);
        touched.add(id);
        rec.bot = box[id];
        refilled.push(rep);
        continue;
      }
    }
    bot.enabled = bot.enabled !== false;
    const before = sig(bot);
    try {
      runBot(bot, now, ind, { posOnly: true }, evs);
      touched.add(id);
      if (sig(bot) !== before) {
        await saveBotOnly(rec.sh, id, bot);
        rec.saved = true;
      }
    } catch (e) {
      results.push({ id, ok: false, error: String(e && e.message || e) });
    }
  }
  await Promise.all(Object.keys(dirty).map((i) => usePatch ? writeShardPatch(Number(i), datas[i] && datas[i].raw || {}, datas[i] && datas[i].bots, server) : saveShard(Number(i), datas[i])));
  if (!(server.mig && server.mig.cooldown0)) {
    try {
      for (let i = 0; i < SHARDS; i++) {
        const d0 = datas[i] || (datas[i] = await readShard(i));
        let ch = false;
        for (const id of Object.keys(d0.bots || {})) {
          const b = d0.bots[id];
          if (b && b.cfg && Number(b.cfg.cooldownMin) !== 0) {
            b.cfg.cooldownMin = 0;
            ch = true;
            idxSync(idx, b, i);
          }
        }
        if (ch) {
          await saveShard(i, d0);
          dirty[i] = true;
        }
      }
      server.mig = { ...server.mig || {}, cooldown0: true, cooldown0At: now };
    } catch (e) {
      server.migError = String(e && e.message || e);
    }
  }
  if (!(server.mig && server.mig.g1)) {
    try {
      let rChanged = 0, rNoRsi = 0;
      for (let i = 0; i < SHARDS; i++) {
        const d0 = datas[i] || (datas[i] = await readShard(i));
        let ch = false;
        for (const id of Object.keys(d0.bots || {})) {
          const b = d0.bots[id];
          if (b && relaxG1For(b)) {
            ch = true;
            rChanged += 1;
            if (b.cfg.noRsi) rNoRsi += 1;
            idxSync(idx, b, i);
          }
        }
        if (ch) {
          await saveShard(i, d0);
          dirty[i] = true;
        }
      }
      server.mig = { ...server.mig || {}, g1: true, g1At: now, g1Changed: rChanged, g1NoRsi: rNoRsi };
    } catch (e) {
      server.migError = String(e && e.message || e);
    }
  }
  if (!(server.mig && server.mig.limits)) {
    try {
      let dsChanged = 0, restored = 0;
      for (let i = 0; i < SHARDS; i++) {
        const d0 = datas[i] || (datas[i] = await readShard(i));
        let ch = false;
        for (const id of Object.keys(d0.bots || {})) {
          const b = d0.bots[id];
          if (!b) continue;
          if (relaxDayStopFor(b)) {
            ch = true;
            dsChanged += 1;
            idxSync(idx, b, i);
          }
          if (restoreWipedBot(b, price2)) {
            ch = true;
            restored += 1;
            idxSync(idx, b, i);
          }
        }
        if (ch) {
          await saveShard(i, d0);
          dirty[i] = true;
        }
      }
      server.mig = { ...server.mig || {}, limits: true, limitsAt: now, dayStopChanged: dsChanged, restored };
    } catch (e) {
      server.migError = String(e && e.message || e);
    }
  }
  if (!(server.mig && server.mig.sizing)) {
    try {
      let sized = 0;
      for (let i = 0; i < SHARDS; i++) {
        const d0 = datas[i] || (datas[i] = await readShard(i));
        let ch = false;
        for (const id of Object.keys(d0.bots || {})) {
          const b = d0.bots[id];
          if (b && boostSizingFor(b)) {
            ch = true;
            sized += 1;
            idxSync(idx, b, i);
          }
        }
        if (ch) {
          await saveShard(i, d0);
          dirty[i] = true;
        }
      }
      server.mig = { ...server.mig || {}, sizing: true, sizingAt: now, sizingChanged: sized };
    } catch (e) {
      server.migError = String(e && e.message || e);
    }
  }
  if (!(server.mig && server.mig.fullseed)) {
    try {
      const fs = await fullSeedAll(idx, now, server);
      server.mig = { ...server.mig || {}, fullseed: true, fullseedAt: now, fullseedChanged: fs.changed, fullseedCulled: fs.culled, fullseedByMode: fs.byMode };
    } catch (e) {
      server.migError = String(e && e.message || e);
    }
  }
  for (const i of loadList) {
    const db = datas[i] && datas[i].bots ? datas[i].bots : {};
    for (const id of Object.keys(db)) {
      const b = db[id];
      if (b && b.death && !b.deathLogged) {
        freshDeaths.push(b.death);
        b.deathLogged = true;
        dirty[i] = true;
      }
    }
  }
  for (const id of Object.keys(solo)) {
    const b = solo[id].bot;
    if (b && b.death && !b.deathLogged) {
      freshDeaths.push(b.death);
      b.deathLogged = true;
      await saveBotOnly(solo[id].sh, id, b);
    }
  }
  if (freshDeaths.length) {
    server.deathNotes = mergeDeathNotes(server.deathNotes, freshDeaths);
    await Promise.all(Object.keys(dirty).map((i) => usePatch ? writeShardPatch(Number(i), datas[i] && datas[i].raw || {}, datas[i] && datas[i].bots, server) : saveShard(Number(i), datas[i])));
  }
  const curRegime = ind.mktRegime || marketRegimeOf(ind);
  const fundDue = !server.check || server.check.bucket !== Math.floor(now / FUND_INTERVAL_MS);
  if (!idx && fundDue) await loadIdx();
  let on = 0, posN = 0, total = 0;
  for (const id of idx ? idx.order : []) {
    const sh = shardOfId(idx, id);
    const bot = touched.has(id) ? datas[sh] && datas[sh].bots && datas[sh].bots[id] || solo[id] && solo[id].bot : null;
    if (bot) idxSync(idx, bot, sh);
    const e = idx.sum[id];
    if (!e) continue;
    total += 1;
    if (e.e) on += 1;
    if (e.ps) posN += 1;
  }
  if (idx) {
    try {
      server.allstar = computeAllstar(idx, curRegime, now);
      server.champions = {};
      for (const k of REG_KEYS) server.champions[k] = championOf(idx, k);
      server.allstarError = null;
    } catch (e) {
      server.allstarError = String(e && e.message || e);
    }
    try {
      server.allstarFund = updateAllstarFund(server, idx, curRegime, price2, now);
      server.allstarFundError = null;
    } catch (e) {
      server.allstarFundError = String(e && e.message || e);
    }
    const fundBucket = Math.floor(now / FUND_INTERVAL_MS);
    if (!server.check || server.check.bucket !== fundBucket) {
      try {
        server.deathNotes = server.deathNotes || emptyDeathNotes();
        server.fund = computeFund(idx, price2, now, server.fund);
        server.check = computeCheck(idx, now, server);
        server.fundError = null;
      } catch (e) {
        server.fundError = String(e && e.message || e);
      }
    }
    server.botsOn = on;
    server.botsTotal = total;
    server.posCount = posN;
    let relaxN = 0;
    for (const id of idx.order) {
      const e = idx.sum[id];
      if (e && e.ix) relaxN += 1;
    }
    const idleTotal = (Number(server.idleEvictN) || 0) + idleEv;
    server.idleEvictN = idleTotal;
    server.idle = { base: Number(server.idleBaseAt) || 0, relax: relaxN, added: idleEv, total: idleTotal, at: now };
    let bN = 0, bPos = 0, bStageSum = 0, bTrail = 0, bMaxStage = 0, bDirL = 0, bDirS = 0, bAB = 0;
    for (const id of idx.order) {
      const e = idx.sum[id];
      if (!e || !e.bf) continue;
      bN += 1;
      if (e.ab) bAB += 1;
      if (e.ps) {
        bPos += 1;
        if (e.ps.s === "short") bDirS += 1;
        else bDirL += 1;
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
  if (!idx) {
    if (!(Number(server.botsTotal) > 0)) server.botsTotal = Number(server.botsTotal) || 0;
    if (!(Number(server.botsOn) > 0)) server.botsOn = Number(server.botsOn) || 0;
    if (!(Number(server.posCount) >= 0)) server.posCount = 0;
  }
  server.rotElite = (rotE + 1) % ELITE_ROT;
  if (tp1Fixed && !(server.mig && server.mig.hlTp1Full)) server.mig = { ...server.mig || {}, hlTp1Full: true, hlTp1FullAt: now, hlTp1FullChanged: tp1Fixed };
  server.rot = rotE;
  server.lastShard = evalShard;
  server.evalShards = evalShards;
  server.eliteDue = eliteDue;
  server.evalN = { n: results.length, hl: evalHl, el: evalEl, at: now };
  server.audit = { bad: badN, at: now, patch: usePatch ? 1 : 0 };
  if (evs.length) server.events = [...evs, ...Array.isArray(server.events) ? server.events : []].slice(0, MAX_EVENTS);
  try {
    await flushEvictions(server, now);
  } catch (e) {
    server.evictLogError = String(e && e.message || e);
  }
  if (!(server.mig && server.mig.evictFile)) {
    try {
      const oldList = Array.isArray(server.evictions) ? server.evictions : [];
      let list = [];
      try {
        list = await readJSON(URL_EVICT) || [];
      } catch (_) {
      }
      if (!Array.isArray(list)) list = [];
      const merged = trimEvictions([...list, ...oldList], now);
      await writeJSON(URL_EVICT, merged);
      server.evict7d = merged.filter((e) => e && Number(e.ts) >= now - 7 * 864e5).length;
      delete server.evictions;
      server.mig = { ...server.mig || {}, evictFile: true, evictFileAt: now, evictFileN: merged.length };
    } catch (e) {
      server.evictLogError = String(e && e.message || e);
    }
  }
  if (!(server.mig && server.mig.evictLog)) {
    try {
      const added = backfillEvictions(server, now);
      server.mig = { ...server.mig || {}, evictLog: true, evictLogAt: now, evictLogBackfill: added };
      server.evictLogError = null;
    } catch (e) {
      server.evictLogError = String(e && e.message || e);
    }
  }
  server.error = null;
  if (idx) {
    try {
      if (usePatch) await writeIndexPatch(idx, idxSnap);
      else await writeIndex(idx);
    } catch (e) {
      server.writePatchError = String(e && e.message || e);
      await writeIndex(idx);
    }
  }
  try {
    if (usePatch) await saveServerDiff(server, serverRaw);
    else await saveServer(server);
  } catch (e) {
    server.writePatchError = String(e && e.message || e);
    await saveServer(server);
  }
  return { ok: true, results, server, evalShard };
}
__name(runAll, "runAll");
function idxEquityOf(e, price2) {
  const p = e.ps;
  const upnl = p && price2 ? p.q * (price2 - p.e) * (p.s === "long" ? 1 : -1) - p.q * price2 * (e.fee / 100) : 0;
  const pm = p ? e.pm != null ? Number(e.pm) : Number(p.m) || 0 : 0;
  return (Number(e.ca) || 0) + pm + upnl;
}
__name(idxEquityOf, "idxEquityOf");
function computeFund(idx, price2, now, prev) {
  const list = [];
  for (const id of idx.order) {
    const e = idx.sum[id];
    if (!e || e.bk) continue;
    const eq2 = idxEquityOf(e, price2);
    list.push({ id: e.id, n: e.n, eq: eq2, retPct: e.s > 0 ? (eq2 - e.s) / e.s * 100 : 0 });
  }
  list.sort((a, b) => b.retPct - a.retPct);
  const top = list.slice(0, FUND_TOP);
  const avg = top.length ? top.reduce((a, t) => a + t.retPct, 0) / top.length : 0;
  const eq = FUND_SEED * (1 + avg / 100);
  const hist = prev && Array.isArray(prev.hist) ? prev.hist.slice(-(FUND_HIST_MAX - 1)) : [];
  hist.push([now, Math.round(eq)]);
  return {
    seed: FUND_SEED,
    eq: Math.round(eq),
    retPct: Math.round(avg * 100) / 100,
    at: now,
    atKst: kstStr(now),
    since: prev && prev.since || now,
    n: top.length,
    intervalMin: FUND_INTERVAL_MS / 6e4,
    top: top.map((t) => ({ id: t.id, n: t.n, retPct: Math.round(t.retPct * 100) / 100, eq: Math.round(t.eq) })),
    hist
  };
}
__name(computeFund, "computeFund");
function allstarFundInit(now) {
  const t = now || Date.now();
  return {
    seed: AF_SEED,
    cash: AF_SEED,
    pos: null,
    trades: 0,
    wins: 0,
    pnl: 0,
    realized: 0,
    activeRegime: null,
    activeBotId: null,
    activeBotName: null,
    activeSide: null,
    hist: [],
    since: t,
    at: t,
    atKst: kstStr(t),
    eq: AF_SEED,
    retPct: 0,
    winRate: 0,
    lev: AF_LEV,
    marginPct: AF_MARGIN_PCT,
    fee: AF_FEE
  };
}
__name(allstarFundInit, "allstarFundInit");
function afEquity(f, price2) {
  if (!f) return 0;
  const cash = Number(f.cash) || 0;
  const p = f.pos;
  if (!p) return cash;
  const px = Number(price2) || Number(p.entryPx) || 0;
  const qty = Number(p.qty) || 0;
  const upnl = qty * (px - Number(p.entryPx)) * dirOf(p.side) - qty * px * ((Number(f.fee) || AF_FEE) / 100);
  return cash + (Number(p.margin) || 0) + upnl;
}
__name(afEquity, "afEquity");
function afClose(f, price2, frac, reason, now) {
  const p = f.pos;
  if (!p) return null;
  const qty = Number(p.qty) * frac, margin = Number(p.margin) * frac;
  const gross = qty * (price2 - Number(p.entryPx)) * dirOf(p.side);
  const exitFee = qty * price2 * ((Number(f.fee) || AF_FEE) / 100);
  const pnl = gross - exitFee;
  f.cash = (Number(f.cash) || 0) + margin + pnl;
  p.qty -= qty;
  p.margin -= margin;
  p.pnlSoFar = (Number(p.pnlSoFar) || 0) + pnl;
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
__name(afClose, "afClose");
function allstarChampion(idx, regime, server) {
  const c = server && server.champions ? server.champions[regime] : null;
  if (c && c.id && idx.sum[c.id]) return c;
  let best = null;
  for (const id of idx.order) {
    const e = idx.sum[id];
    if (!e || e.bk || !e.e || !e.tr) continue;
    const cand = { id: e.id, name: e.n, n: e.n, trades: e.tr, winRate: e.wr || 0, pf: e.pf || 0, pnl: e.pl || 0, fallback: true };
    if (!best || cand.winRate > best.winRate || cand.winRate === best.winRate && cand.pf > best.pf) best = cand;
  }
  return best;
}
__name(allstarChampion, "allstarChampion");
function updateAllstarFund(server, idx, regime, price2, now) {
  let f = server.allstarFund;
  if (!f || typeof f !== "object" || Array.isArray(f) || !(Number(f.seed) > 0)) f = allstarFundInit(now);
  f.seed = AF_SEED;
  f.lev = AF_LEV;
  f.marginPct = AF_MARGIN_PCT;
  f.fee = AF_FEE;
  f.cash = Number(f.cash);
  if (!isFinite(f.cash)) f.cash = AF_SEED;
  f.trades = Number(f.trades) || 0;
  f.wins = Number(f.wins) || 0;
  f.realized = Number(f.realized) || 0;
  if (!Array.isArray(f.hist)) f.hist = [];
  const champ = allstarChampion(idx, regime, server);
  const champId = champ && champ.id ? champ.id : null;
  const champName = champ ? champ.name || champ.n || null : null;
  const ce = champId ? idx.sum[champId] : null;
  const cps = ce && ce.ps ? ce.ps : null;
  const px = Number(price2) || 0;
  if (f.pos && px > 0) {
    const p = f.pos;
    const movePct = (px - p.entryPx) / p.entryPx * 100 * dirOf(p.side);
    p.peakPct = Math.max(Number(p.peakPct) || 0, movePct);
    const t1 = Number(p.t1) || 0, t2 = Number(p.t2) || 0;
    if (!p.tp1Done && movePct >= t1) {
      afClose(f, px, 0.5, "TP1", now);
      p.tp1Done = true;
      p.slPx = p.entryPx;
    }
    if (f.pos) {
      const trailPct = Number(p.trailPct) || 0;
      const trailAct = Math.min(1, t1);
      const trailHit = trailPct > 0 && p.peakPct >= trailAct && p.peakPct - movePct >= trailPct;
      if (movePct >= t2) afClose(f, px, 1, "TP2", now);
      else if (trailHit) afClose(f, px, 1, "TRAIL", now);
      else {
        const slHit = dirOf(p.side) > 0 ? px <= p.slPx : px >= p.slPx;
        if (slHit) afClose(f, px, 1, p.tp1Done ? "BE" : "SL", now);
      }
    }
  }
  if (f.pos && px > 0 && regime !== f.pos.regime && champId && champId !== f.pos.botId && cps && cps.s !== f.pos.side) {
    afClose(f, px, 1, "SWITCH", now);
  }
  if (!f.pos && cps && px > 0) {
    const eq2 = afEquity(f, px);
    const margin = Math.min(Number(f.cash) || 0, eq2 * AF_MARGIN_PCT / 100);
    const entryFee = margin * AF_LEV * AF_FEE / 100;
    if (margin >= 1e3 && f.cash >= margin + entryFee) {
      const ePx = Number(cps.e) || px;
      const slPx = Number(cps.p) || 0;
      const slPct = slPx > 0 && ePx > 0 ? Math.abs((slPx - ePx) / ePx) * 100 : Number(ce.sl) || 0.8;
      const qty = margin * AF_LEV / px;
      f.cash -= margin + entryFee;
      f.pos = {
        side: cps.s,
        entryPx: px,
        qty,
        margin,
        initMargin: margin,
        lev: AF_LEV,
        openedTs: now,
        tp1Done: false,
        entryFee,
        pnlSoFar: 0,
        peakPct: 0,
        t1: Number(cps.t1) || Number(ce.t1) || 1.2,
        t2: Number(cps.t2) || Number(ce.t2) || 2.5,
        slPct: Math.round(slPct * 100) / 100,
        slPx: cps.s === "long" ? px * (1 - slPct / 100) : px * (1 + slPct / 100),
        trailPct: Number(ce.tp) || 0,
        botId: champId,
        botName: champName,
        regime
      };
    }
  }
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
  const eq = px > 0 ? afEquity(f, px) : Number(f.eq) || AF_SEED;
  f.eq = Math.round(eq);
  f.retPct = Math.round((eq - AF_SEED) / AF_SEED * 1e4) / 100;
  f.pnl = Math.round(eq - AF_SEED);
  f.winRate = f.trades ? Math.round(f.wins / f.trades * 1e3) / 10 : 0;
  f.at = now;
  f.atKst = kstStr(now);
  f.posInfo = f.pos ? {
    side: f.pos.side,
    entryPx: Math.round(f.pos.entryPx * 100) / 100,
    qty: f.pos.qty,
    margin: Math.round(f.pos.margin),
    t1: f.pos.t1,
    t2: f.pos.t2,
    slPx: Math.round(f.pos.slPx * 100) / 100,
    slPct: f.pos.slPct,
    tp1Done: !!f.pos.tp1Done,
    peakPct: Math.round((Number(f.pos.peakPct) || 0) * 100) / 100,
    openedKst: kstStr(f.pos.openedTs).slice(5, 16),
    botName: f.pos.botName
  } : null;
  const last = f.hist.length ? f.hist[f.hist.length - 1] : null;
  if (!last || now - Number(last[0]) >= 55e3) {
    f.hist.push([now, Math.round(eq)]);
    while (f.hist.length > AF_HIST_MAX) f.hist.shift();
  } else {
    f.hist[f.hist.length - 1] = [now, Math.round(eq)];
  }
  return f;
}
__name(updateAllstarFund, "updateAllstarFund");
function aggPerf(list) {
  let bots = 0, trades = 0, wins = 0, pfW = 0;
  for (const e of list) {
    const t = Number(e.tr) || 0;
    if (!t) continue;
    bots += 1;
    trades += t;
    wins += Math.round(t * (Number(e.wr) || 0) / 100);
    pfW += (Number(e.pf) || 0) * t;
  }
  return {
    bots,
    trades,
    winRate: trades ? Math.round(wins / trades * 1e3) / 10 : 0,
    pf: trades ? Math.round(pfW / trades * 100) / 100 : 0
  };
}
__name(aggPerf, "aggPerf");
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
    bucket: Math.floor(now / FUND_INTERVAL_MS),
    at: now,
    atKst: kstStr(now),
    learn: { on: aggPerf(learned), off: aggPerf(raw) },
    zombies: zombies.length,
    zombieNames: zombies.slice(0, 4).map((e) => e.n),
    bankrupt: entries.filter((e) => e.bk).length,
    cronOk: !server.error,
    cronError: server.error || null,
    totals: { bots: entries.length, on: entries.filter((e) => e.e).length, pos: entries.filter((e) => e.ps).length }
  };
}
__name(computeCheck, "computeCheck");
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
  const ranked = /* @__PURE__ */ __name((list) => list.slice().sort((a, b) => b.winRate - a.winRate || b.pf - a.pf || b.trades - a.trades || b.pnl - a.pnl), "ranked");
  const sample = pool.filter((p) => p.trades >= ALLSTAR_MIN);
  const pick = ranked(sample)[0] || ranked(pool)[0] || null;
  if (!pick) return null;
  return {
    regime,
    regimeLabel: REG_LABEL[regime] || regime,
    id: pick.id,
    name: pick.n,
    n: pick.n,
    trades: pick.trades,
    wins: pick.wins,
    winRate: pick.winRate,
    pf: pick.pf,
    pnl: pick.pnl,
    sample: sample.length ? "\uD45C\uBCF8 3\uAC74\u2191" : "\uD45C\uBCF8 \uBD80\uC871",
    pool: pool.length,
    minSample: ALLSTAR_MIN
  };
}
__name(championOf, "championOf");
function computeAllstar(idx, regime, now) {
  const c = championOf(idx, regime);
  if (c) {
    return {
      ...c,
      reason: c.sample === "\uD45C\uBCF8 3\uAC74\u2191" ? `${REG_LABEL[regime] || regime} \uD45C\uBCF8 ${ALLSTAR_MIN}\uAC74\u2191 \uCD5C\uACE0 \uC2B9\uB960` : `${REG_LABEL[regime] || regime} \uD45C\uBCF8 \uBD80\uC871 \u2014 \uD604\uC7AC \uC7A5\uC138 \uCD5C\uACE0 \uBD07`,
      at: now,
      atKst: kstStr(now)
    };
  }
  let best = null;
  for (const id of idx.order) {
    const e = idx.sum[id];
    if (!e || e.bk || !e.e || !e.tr) continue;
    const cand = { id: e.id, n: e.n, trades: e.tr, wins: Math.round(e.tr * (e.wr || 0) / 100), winRate: e.wr || 0, pf: e.pf || 0, pnl: e.pl || 0 };
    if (!best || cand.winRate > best.winRate || cand.winRate === best.winRate && cand.pf > best.pf) best = cand;
  }
  if (!best) return { regime, regimeLabel: REG_LABEL[regime] || regime, id: null, name: null, n: null, reason: "\uD45C\uBCF8 \uC5C6\uC74C", sample: "\uD45C\uBCF8 \uC5C6\uC74C", pool: 0, at: now, atKst: kstStr(now) };
  return { regime, regimeLabel: REG_LABEL[regime] || regime, ...best, name: best.n, sample: "\uD45C\uBCF8 \uC5C6\uC74C", reason: "\uD574\uB2F9 \uC7A5\uC138 \uD45C\uBCF8 \uC5C6\uC74C \u2014 \uC804\uCCB4 \uCD5C\uACE0 \uBD07", pool: 0, at: now, atKst: kstStr(now) };
}
__name(computeAllstar, "computeAllstar");
function posActionOf(e, price2) {
  const p = e.ps;
  if (!p || !price2 || !(p.e > 0)) return null;
  const dir = p.s === "long" ? 1 : -1;
  const move = (price2 - p.e) / p.e * 100 * dir;
  if (p.b) {
    const slB = Number(p.p) || 0;
    if (slB > 0 && (dir > 0 ? price2 <= slB : price2 >= slB)) return p.d ? "BE" : "SL";
    const fp = Number(p.fp) || Number(p.e) || 0;
    const pk = dir > 0 ? Math.max(Number(p.pp) || price2, price2) : Math.min(Number(p.pp) || price2, price2);
    const firstPct = fp > 0 ? (pk - fp) / fp * 100 * dir : 0;
    const drop = pk > 0 ? Math.abs(pk - price2) / pk * 100 : 0;
    if (Number(p.ta) > 0 && firstPct >= Number(p.ta) && Number(p.tc) > 0 && drop >= Number(p.tc)) return "TRAIL";
    return null;
  }
  const t1 = p.t1 != null ? p.t1 : e.t1;
  const t2 = p.t2 != null ? p.t2 : e.t2;
  if (!p.d && move >= t1) return "TP1";
  if (move >= t2) return "TP2";
  const curM = Number(e.pm) > 0 ? Number(e.pm) : p.m * (p.d ? 0.5 : 1);
  if ((p.l || 0) >= LIQ_LEV && p.q > 0 && curM > 0) {
    const lq = p.s === "long" ? p.e - curM / p.q : p.e + curM / p.q;
    if (p.s === "long" ? price2 <= lq : price2 >= lq) return "LIQ";
  }
  const trail = Number(e.tp) || 0;
  const peak = Math.max(Number(p.pk) || 0, move);
  if (trail > 0 && peak >= Math.min(1, t1) && peak - move >= trail) return "TRAIL";
  if (p.p && (dir > 0 ? price2 <= p.p : price2 >= p.p)) return p.d ? "BE" : "SL";
  return null;
}
__name(posActionOf, "posActionOf");
function idxSync(idx, bot, shardIdx) {
  const id = bot.id;
  if (!idx.order.includes(id)) idx.order.push(id);
  if (!idx.shards[shardIdx].includes(id)) {
    for (const a of idx.shards) {
      const k = a.indexOf(id);
      if (k >= 0) a.splice(k, 1);
    }
    idx.shards[shardIdx].push(id);
  }
  idx.sum[id] = idxEntry(bot);
  if (bot.pos) idx.pos[id] = shardIdx;
  else delete idx.pos[id];
}
__name(idxSync, "idxSync");
function idxRemove(idx, id) {
  for (const a of idx.shards) {
    const k = a.indexOf(id);
    if (k >= 0) a.splice(k, 1);
  }
  const k2 = idx.order.indexOf(id);
  if (k2 >= 0) idx.order.splice(k2, 1);
  delete idx.sum[id];
  delete idx.pos[id];
}
__name(idxRemove, "idxRemove");
async function readServer() {
  try {
    return await readJSON(URL_SERVER) || null;
  } catch (_) {
    return null;
  }
}
__name(readServer, "readServer");
async function saveServer(s) {
  try {
    await writeJSON(URL_SERVER, s);
  } catch (_) {
  }
}
__name(saveServer, "saveServer");
var RESP_CACHE = /* @__PURE__ */ new Map();
var RESP_CACHE_MS = 3e4;
var RESP_CACHE_MAX = 60;
function respCacheGet(key) {
  const h = RESP_CACHE.get(key);
  if (!h) return null;
  if (Date.now() - h.at > RESP_CACHE_MS) {
    RESP_CACHE.delete(key);
    return null;
  }
  return new Response(h.body, { status: h.status, headers: { ...CORS, "Content-Type": "application/json; charset=utf-8", "X-Autobot-Cache": "hit" } });
}
__name(respCacheGet, "respCacheGet");
async function respCachePut(key, res) {
  if (!res || res.status !== 200) return res;
  const body = await res.text();
  if (RESP_CACHE.size >= RESP_CACHE_MAX) {
    const k0 = RESP_CACHE.keys().next().value;
    RESP_CACHE.delete(k0);
  }
  RESP_CACHE.set(key, { at: Date.now(), body, status: res.status });
  return new Response(body, { status: res.status, headers: { ...CORS, "Content-Type": "application/json; charset=utf-8", "X-Autobot-Cache": "miss" } });
}
__name(respCachePut, "respCachePut");
async function handle(req, env) {
  const url = new URL(req.url);
  const path = url.pathname.replace(/\/+$/, "") || "/";
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (req.method === "POST" && path.startsWith("/league/")) {
    const want = env && env.ADMIN_KEY ? String(env.ADMIN_KEY) : "";
    const given = String(req.headers.get("X-Admin-Key") || "");
    if (!want) return json({ ok: false, needAdmin: true, error: "\uAD00\uB9AC\uC790 \uBE44\uBC00\uBC88\uD638(ADMIN_KEY)\uAC00 \uC544\uC9C1 \uC124\uC815\uB418\uC9C0 \uC54A\uC544 \uB9AC\uADF8 \uAD00\uB9AC \uAE30\uB2A5\uC774 \uC7A0\uACA8 \uC788\uC2B5\uB2C8\uB2E4" }, 403);
    if (given !== want) return json({ ok: false, needAdmin: true, error: "\uAD00\uB9AC\uC790 \uBE44\uBC00\uBC88\uD638\uAC00 \uB9DE\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4" }, 401);
  }
  if (req.method === "POST" && (path === "/league/btc1000" || path === "/league/btc50000" || path === "/league/vipgrad")) {
    const b = await milRead(path.split("/").pop()), cmd = await req.json();
    if (!b || b.bankrupt || typeof cmd.enabled !== "boolean") return json({ ok: false }, 400);
    b.enabled = cmd.enabled;
    b.note = b.enabled ? "\uC9C4\uC785 \uB300\uAE30" : "\uC2E0\uADDC \uC9C4\uC785 \uC911\uC9C0";
    if (!b.pos) b.nextHour = (Math.floor(Date.now() / MIL_H) + 1) * MIL_H;
    await writeJSON(milURL(b.id), b);
    RESP_CACHE.clear();
    return json({ ok: true, enabled: b.enabled });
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
__name(handle, "handle");
async function handleGet(req, url, path) {
  if (req.method === "GET") {
    if (path === "/" || path === "/ping") {
      return json({ ok: true, service: "arena-autobot", v: VERSION, rev: REV, multi: true, league: MAX_BOTS, ts: Date.now() });
    }
    if (path === "/server") {
      return json({ ok: true, ...serverView(await readServer()) });
    }
    if (path === "/bots" || path === "/overview") {
      const server2 = await readServer();
      const idx2 = await ensureIndex();
      const price2 = server2 && server2.ind ? server2.ind.price : 0;
      const sides = (() => {
        const acc = [[0, 0], [0, 0]];
        idx2.order.forEach((id) => {
          const e = idx2.sum[id];
          if (!e || !Array.isArray(e.sd)) return;
          for (const i of [0, 1]) {
            const r = e.sd[i];
            if (!r) continue;
            acc[i][0] += Number(r[0]) || 0;
            acc[i][1] += Number(r[1]) || 0;
          }
        });
        const one = /* @__PURE__ */ __name((r) => {
          const tr = r[0], w = r[1];
          return { trades: tr, wins: w, losses: Math.max(0, tr - w), winRate: tr ? Math.round(w / tr * 1e3) / 10 : 0 };
        }, "one");
        return { long: one(acc[0]), short: one(acc[1]) };
      })();
      const list = [];
      idx2.order.forEach((id, i) => {
        const e = idx2.sum[id];
        if (e) list.push(idxToApi(e, price2, i + 1));
      });
      const papers = await Promise.all([MIL_ID, V3_ID, VIP_ID].map((id) => milRead(id).catch(() => null)));
      for (const paper of papers.filter(Boolean)) {
        const item = idxToApi(idxEntry(paper, Date.now()), price2, list.length + 1);
        list.push({ ...item, league: true, name: paper.name, note: paper.note });
        for (const key of ["long", "short"]) {
          const stats = summaryOf(paper, price2).bySide[key], side = sides[key];
          side.trades += stats.trades || 0;
          side.wins += stats.wins || 0;
          side.losses = side.trades - side.wins;
          side.winRate = side.trades ? Math.round(side.wins * 1e3 / side.trades) / 10 : 0;
        }
      }
      list.sort((a, b) => b.account.retPct - a.account.retPct);
      return json({
        ok: true,
        server: serverView(server2),
        bots: list,
        count: list.length,
        league: {
          total: list.length,
          on: list.filter((b) => b.enabled).length,
          pos: list.filter((b) => b.hasPos).length,
          cap: MAX_BOTS,
          sides,
          elite: list.filter((b) => !b.highlev).length,
          highlev: list.filter((b) => b.highlev).length,
          beast: list.filter((b) => !!b.beast).length
        }
      });
    }
    if (path === "/evictions") {
      const now = Date.now();
      const raw = url.searchParams.get("days");
      const days = raw == null || raw === "" ? 7 : num(raw, 7, 1, EVICT_KEEP_DAYS);
      const server2 = await readServer();
      let evAll = null;
      try {
        evAll = await readJSON(URL_EVICT);
      } catch (_) {
      }
      if (!Array.isArray(evAll)) evAll = server2 && Array.isArray(server2.evictions) ? server2.evictions : [];
      const since = now - days * 864e5;
      const items = evAll.filter((e) => e && Number(e.ts) >= since).sort((a, b) => (Number(b.ts) || 0) - (Number(a.ts) || 0)).map((e) => ({ ...e, tsKst: kstStr(Number(e.ts) || now), ageMin: Math.max(0, Math.round((now - (Number(e.ts) || now)) / 6e4)) }));
      return json({
        ok: true,
        days,
        count: items.length,
        items,
        kept: evAll.length,
        keepDays: EVICT_KEEP_DAYS,
        nowKst: kstStr(now)
      });
    }
    if (path === "/status") {
      const id = url.searchParams.get("botId") || "default";
      const server2 = await readServer();
      if (id === MIL_ID || id === V3_ID || id === VIP_ID) {
        const b = await milRead(id);
        if (!b) return json({ ok: false, error: "initializing" }, 404);
        return json({ ok: true, server: serverView(server2), bot: { ...detailOf(b, server2), league: true, note: b.note, feedError: b.error || "", nextHour: b.nextHour, score: b.vipScore, scoreTime: b.vipTime, signalSource: b.source, feedTs: b.feedTs } });
      }
      const idx2 = await ensureIndex();
      const sh = shardOfId(idx2, id);
      if (sh == null) return json({ ok: false, error: "bot not found: " + id, ids: idx2.order.slice(0, 120) }, 404);
      const data2 = await readShard(sh);
      const bot2 = data2.bots[id];
      if (!bot2) return json({ ok: false, error: "bot not found: " + id }, 404);
      return json({ ok: true, server: serverView(server2), bot: detailOf(bot2, server2), shard: sh });
    }
    return json({ ok: false, error: "unknown endpoint" }, 404);
  }
  if (req.method !== "POST") return json({ ok: false, error: "method not allowed" }, 405);
  const body = await readBody(req);
  const server = await readServer() || {};
  const idx = await ensureIndex();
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
    const now = Date.now();
    const r = await leagueWrongTest10(idx, now, server);
    await saveServer(server);
    return json({ ok: true, ...r, cap: MAX_BOTS });
  }
  if (path === "/league/beast25") {
    const now = Date.now();
    const r = await leagueBeast25(idx, now, server);
    if (r.ok) server.mig = { ...server.mig || {}, beast25: true, beast25At: now, beast25Created: r.created, beast25Kept: r.kept };
    await saveServer(server);
    return json({ ...r, cap: MAX_BOTS, ver: BEAST_VER, rules: { evictEq: BEAST_EVICT_EQ, maxStage: BEAST_MAX_STAGES, tp: "OFF(\uD2B8\uB808\uC77C\uB9C1 \uC804\uC6A9)", sets: BEAST_SETUPS.map((x) => x.label) } }, r.ok ? 200 : 400);
  }
  if (path === "/league/bankkul") {
    const now = Date.now();
    const r = await leagueBankkul(idx, now, server);
    if (r.ok) server.mig = { ...server.mig || {}, bankkul: true, bankkulAt: now, bankkulCreated: r.created, bankkulKept: r.kept, bankkulId: r.id };
    await saveServer(server);
    return json({ ...r, cap: MAX_BOTS, rules: { invertSignal: 1, src: `[\uC57C\uC218${BANK_SRC}\xB7OI\uC2A4\uC715\uBC18\uC80425x]`, lev: 25, marginPct: BANK_MARGIN_PCT, tp: "OFF(\uD2B8\uB808\uC77C\uB9C1 \uC804\uC6A9)", evictEq: BEAST_EVICT_EQ } }, r.ok ? 200 : 400);
  }
  if (path === "/league/sq12") {
    const now = Date.now();
    const r = await leagueSq12(idx, now, server);
    if (r.ok) server.mig = { ...server.mig || {}, sq12: true, sq12At: now, sq12Created: r.created };
    await saveServer(server);
    return json({ ...r, cap: MAX_BOTS }, r.ok ? 200 : 400);
  }
  if (path === "/league/trim") {
    const now = Date.now();
    const r = await leagueTrim(idx, now, server, { apply: body.apply === true || body.apply === "true", ids: body.ids, target: body.target });
    if (r.ok && r.apply) await saveServer(server);
    return json(r, r.ok ? 200 : 400);
  }
  if (path === "/league/prune-hl") {
    const now = Date.now();
    const r = await leaguePruneHl(idx, now, server, { apply: body.apply === true || body.apply === "true" });
    if (r.ok && r.apply) {
      server.mig = { ...server.mig || {}, prune1: true, prune1At: now, prune1Removed: r.removed.length };
      await saveServer(server);
    }
    return json(r, r.ok ? 200 : 400);
  }
  if (path === "/league/sync-counts") {
    const on = idx.order.filter((id) => idx.sum[id] && idx.sum[id].e).length;
    const posN = idx.order.filter((id) => idx.sum[id] && idx.sum[id].ps).length;
    server.botsOn = on;
    server.botsTotal = idx.order.length;
    server.posCount = posN;
    await saveServer(server);
    return json({ ok: true, botsOn: on, botsTotal: idx.order.length, posCount: posN });
  }
  if (path === "/league/repair-accounts") {
    const now = Date.now();
    const r = await leagueRepairAccounts(idx, now, server, { apply: !!(body.apply === true || body.apply === "true"), ids: Array.isArray(body.ids) ? body.ids : null });
    await saveServer(server);
    return json({ ok: true, ...r });
  }
  if (path === "/league/beast-ab") {
    const now = Date.now();
    const r = await leagueBeastAB(idx, now);
    if (r.ok) server.mig = { ...server.mig || {}, beastAB: true, beastABAt: now, beastABIds: r.ids, beastABNames: r.names };
    await saveServer(server);
    return json(r, r.ok ? 200 : 400);
  }
  if (path === "/league/beast-ab-join") {
    const now = Date.now();
    const r = await leagueBeastABJoin(idx, now);
    if (r.ok) server.mig = { ...server.mig || {}, beastABJoin: true, beastABJoinAt: now, beastABJoinIds: r.ids, beastABJoinNames: r.names, beastABJoinChanged: r.changed };
    await saveServer(server);
    return json(r, r.ok ? 200 : 400);
  }
  if (path === "/league/restore-default") {
    const now = Date.now();
    const r = await restoreDefaultBot(idx, now);
    if (r.ok) server.mig = { ...server.mig || {}, defaultRestore: true, defaultRestoreAt: now, defaultRestoreChanged: r.changed, defaultRestoreAfter: r.after || null };
    await saveServer(server);
    return json(r, r.ok ? 200 : 400);
  }
  if (path === "/league/cooldown-zero") {
    const now = Date.now();
    let changed = 0;
    for (let i = 0; i < SHARDS; i++) {
      const data2 = await readShard(i);
      let ch = false;
      for (const id of Object.keys(data2.bots || {})) {
        const bot2 = data2.bots[id];
        if (bot2 && bot2.cfg && Number(bot2.cfg.cooldownMin) !== 0) {
          bot2.cfg.cooldownMin = 0;
          ch = true;
          changed += 1;
          idxSync(idx, bot2, i);
        }
      }
      if (ch) await saveShard(i, data2);
    }
    await writeIndex(idx);
    server.mig = { ...server.mig || {}, cooldown0: true, cooldown0At: now };
    await saveServer(server);
    return json({ ok: true, changed, cooldownMin: 0, total: idx.order.length });
  }
  if (path === "/league/relax-g1" || path === "/league/relax-rsi") {
    const now = Date.now();
    let changed = 0, noRsi = 0, scanned = 0, comparison = 0;
    for (let i = 0; i < SHARDS; i++) {
      const data2 = await readShard(i);
      let ch = false;
      for (const id of Object.keys(data2.bots || {})) {
        const bot2 = data2.bots[id];
        scanned += 1;
        if (bot2 && relaxG1For(bot2)) {
          ch = true;
          changed += 1;
          if (bot2.cfg.noRsi) noRsi += 1;
          idxSync(idx, bot2, i);
        } else if (bot2 && (bot2.keepBase || bot2.tier === "\uC911\uB2E8\uAE30" || bot2.filt === "\uAC70\uB798\uB7C9")) comparison += 1;
      }
      if (ch) await saveShard(i, data2);
    }
    await writeIndex(idx);
    server.mig = { ...server.mig || {}, g1: true, g1At: now, g1Changed: changed, g1NoRsi: noRsi };
    await saveServer(server);
    return json({ ok: true, changed, noRsi, scanned, comparison, wide: WIDE_RSI, volMin: 0.3, range: { rsiLo: 38, rsiHi: 62, bbTolPct: 0.5 }, total: idx.order.length });
  }
  if (path === "/league/relax-daystop") {
    const now = Date.now();
    let changed = 0, scanned = 0;
    for (let i = 0; i < SHARDS; i++) {
      const data2 = await readShard(i);
      let ch = false;
      for (const id of Object.keys(data2.bots || {})) {
        const bot2 = data2.bots[id];
        scanned += 1;
        if (bot2 && relaxDayStopFor(bot2)) {
          ch = true;
          changed += 1;
          idxSync(idx, bot2, i);
        }
      }
      if (ch) await saveShard(i, data2);
    }
    await writeIndex(idx);
    server.mig = { ...server.mig || {}, limits: true, limitsAt: now, dayStopChanged: changed };
    await saveServer(server);
    return json({ ok: true, changed, scanned, dayStopPct: 100, total: idx.order.length });
  }
  if (path === "/league/restore-wiped") {
    const now = Date.now();
    const price2 = server && server.ind && server.ind.price ? Number(server.ind.price) : 0;
    let restored = 0, scanned = 0;
    const restoredIds = [];
    for (let i = 0; i < SHARDS; i++) {
      const data2 = await readShard(i);
      let ch = false;
      for (const id of Object.keys(data2.bots || {})) {
        const bot2 = data2.bots[id];
        scanned += 1;
        if (bot2 && restoreWipedBot(bot2, price2)) {
          ch = true;
          restored += 1;
          restoredIds.push(id);
          idxSync(idx, bot2, i);
        }
      }
      if (ch) await saveShard(i, data2);
    }
    await writeIndex(idx);
    await saveServer(server);
    return json({ ok: true, restored, scanned, restoredIds, bankruptEq: BANKRUPT_EQ, price: price2, total: idx.order.length });
  }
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
        const bot2 = normalizeBot(src[k]);
        if (!bot2.id) bot2.id = k;
        scanned += 1;
        const t0 = (bot2.trades || []).length, l0 = (bot2.logs || []).length;
        while (bot2.trades.length > MAX_TRADES) {
          accFold(bot2, bot2.trades.shift());
          folded += 1;
        }
        if (t0 > MAX_TRADES) trimmedTrades += 1;
        for (const l of bot2.logs || []) {
          if (l && l.type === "candle") {
            const m2 = shortCandleMsg(l.msg);
            if (m2 !== l.msg) {
              l.msg = m2;
              shortened += 1;
            }
          }
        }
        trimLogs(bot2);
        if (l0 > (bot2.logs || []).length) trimmedLogs += 1;
        bots[k] = bot2;
        idxSync(idx, bot2, i);
      }
      const payload = { v: VERSION, bots: (() => {
        const m = {};
        for (const k of Object.keys(bots)) m[k] = storeBot(bots[k]);
        return m;
      })() };
      await writeJSON(urlShard(i), payload);
      after.shards.push(jsonBytes(payload));
    }
    await writeIndex(idx);
    const rawIdx2 = await readJSONSized(URL_INDEX);
    after.index = rawIdx2.bytes;
    before.total = before.shards.reduce((a, b) => a + b, 0) + before.index;
    after.total = after.shards.reduce((a, b) => a + b, 0) + after.index;
    return json({
      ok: true,
      scanned,
      foldedTrades: folded,
      botsTrimmedTrades: trimmedTrades,
      botsTrimmedLogs: trimmedLogs,
      shortenedCandleLogs: shortened,
      maxTrades: MAX_TRADES,
      maxLogs: MAX_LOGS,
      before,
      after,
      savedPct: before.total ? Math.round((1 - after.total / before.total) * 1e3) / 10 : 0,
      ratio: before.total ? Math.round(after.total / before.total * 1e3) / 1e3 : 0
    });
  }
  if (path === "/league/expand") {
    let bots = 0;
    for (let i = 0; i < SHARDS; i++) {
      const d = await readShard(i);
      bots += Object.keys(d.bots || {}).length;
      await saveShardFull(i, d);
    }
    idx.updatedAt = Date.now();
    await writeJSON(URL_INDEX, idx);
    return json({ ok: true, bots, note: "\uC61B \uC6CC\uCEE4(v6.3 \uC774\uD558)\uAC00 \uC77D\uB294 \uC804\uCCB4 \uD544\uB4DC \uD615\uC2DD\uC73C\uB85C \uB418\uB3CC\uB838\uC2B5\uB2C8\uB2E4 \u2014 \uACE7 \uB864\uBC31\uD55C\uB2E4\uBA74 \uADF8\uB300\uB85C \uC5C5\uB85C\uB4DC\uD558\uC138\uC694" });
  }
  if (path === "/league/boost-sizing") {
    const now = Date.now();
    let changed = 0, scanned = 0, highlev = 0;
    const changedIds = [];
    for (let i = 0; i < SHARDS; i++) {
      const data2 = await readShard(i);
      let ch = false;
      for (const id of Object.keys(data2.bots || {})) {
        const bot2 = data2.bots[id];
        scanned += 1;
        if (bot2 && boostSizingFor(bot2)) {
          ch = true;
          changed += 1;
          changedIds.push(id);
          if (bot2.tag === "highlev") highlev += 1;
          log(bot2, "config", `\u{1F525} \uBC30\uD305 \uBE44\uC911 \uC0C1\uD5A5 \xB7 \uBE44\uC911 ${bot2.cfg.marginPct}% \xB7 ${bot2.cfg.lev}x`);
          idxSync(idx, bot2, i);
        }
      }
      if (ch) await saveShard(i, data2);
    }
    await writeIndex(idx);
    server.mig = { ...server.mig || {}, sizing: true, sizingAt: now, sizingChanged: changed };
    await saveServer(server);
    return json({ ok: true, changed, scanned, highlev, changedIds: changedIds.slice(0, 20), band: { marginPct: [SZ_MARGIN_MIN, SZ_MARGIN_MAX], lev: [SZ_LEV_MIN, SZ_LEV_MAX] }, total: idx.order.length });
  }
  if (path === "/league/fullseed") {
    const now = Date.now();
    const price2 = server.ind && server.ind.price ? Number(server.ind.price) : 0;
    let fs;
    try {
      fs = await fullSeedAll(idx, now, server);
    } catch (e) {
      return json({ ok: false, error: String(e && e.message || e) }, 500);
    }
    server.mig = { ...server.mig || {}, fullseed: true, fullseedAt: now, fullseedChanged: fs.changed, fullseedCulled: fs.culled, fullseedByMode: fs.byMode };
    await saveServer(server);
    return json({
      ok: true,
      ...fs,
      price: price2,
      total: idx.order.length,
      bankruptEq: BANKRUPT_EQ,
      modes: Object.keys(ALLOC).map((k) => ({ key: k, label: ALLOC[k].label, legs: ALLOC[k].legs }))
    });
  }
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
      const data2 = await readShard(i);
      let ch = false;
      for (const id of Object.keys(data2.bots || {})) {
        const bot2 = data2.bots[id];
        const e = idx2.sum[id];
        scanned += 1;
        if (!e) continue;
        const broken = !bot2.name || !(Number(bot2.cash) > 0) || !!bot2.highlev !== !!e.hl;
        if (!broken && body.force !== true) continue;
        data2.bots[id] = botFromIdxEntry(e, bot2, now);
        idxSync(idx2, data2.bots[id], i);
        ch = true;
        fixed += 1;
      }
      if (ch) {
        await saveShard(i, data2);
        shards += 1;
      }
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
      return json({ ok: false, error: String(e && e.message || e) }, 500);
    }
    if (!rr.ok) return json(rr, 400);
    let mix = null;
    if (body.force === true || body.force === "true" || body.force === 1 || body.mix === true || body.mix === "true") {
      try {
        mix = await leagueMix75(idx, now, server);
      } catch (e) {
        mix = { ok: false, error: String(e && e.message || e) };
      }
    }
    server.mig = { ...server.mig || {}, reorg75: true, reorg75At: now, reorg75Created: rr.created, reorg75Removed: rr.removed, ...mix && mix.ok ? { mix75: true, mix75At: now, mix75Groups: mix.groups } : {} };
    await saveServer(server);
    if (mix) rr.mix = mix;
    return json({
      ok: true,
      ...rr,
      cap: BOT_CAP,
      eliteN: ELITE_N,
      highlevN: HIGHLY_N,
      levs: HL_LEVS,
      setups: HL_SETUPS.map((k) => ({ key: k, label: HL_SETUP_TAG[k] }))
    });
  }
  if (path === "/league/mix75") {
    const now = Date.now();
    let mx;
    try {
      mx = await leagueMix75(idx, now, server);
    } catch (e) {
      return json({ ok: false, error: String(e && e.message || e) }, 500);
    }
    if (!mx.ok) return json(mx, 400);
    server.mig = { ...server.mig || {}, mix75: true, mix75At: now, mix75Groups: mx.groups };
    await saveServer(server);
    return json({
      ...mx,
      ok: true,
      cap: BOT_CAP,
      highlevN: HIGHLY_N,
      rules: {
        A: { marginPct: "98 (\uACE0\uC815)", sl: "\uD0C0\uC774\uD2B8 0.2~0.45%", tp1: "0.3~0.6% \xB7 100% \uC804\uB7C9 \uC775\uC808" },
        B: { marginPct: "clamp(round(1400/lev), 20, 98)", sl: "\uD0C0\uC774\uD2B8 0.2~0.45%", tp1: "0.3~0.6% \xB7 100% \uC804\uB7C9 \uC775\uC808" },
        C: { marginPct: "clamp(round(1100/lev), 15, 70)", sl: "1.2\xD7ATR (0.5~1.0% \uD074\uB7A8\uD504 \xB7 guardSL \uCCAD\uC0B0 \uBCF4\uD638)", tp1: "0.3~0.6% \xB7 100% \uC804\uB7C9 \uC775\uC808" }
      }
    });
  }
  if (path === "/league/toggle-all") {
    const want = body.enabled === void 0 ? true : !(body.enabled === false || body.enabled === "false" || body.enabled === 0);
    const scopeLeague = body.onlyLeague === true || body.onlyLeague === "true";
    const ids = idx.order.filter((id) => idx.sum[id] && (!scopeLeague || idx.sum[id].t === "league"));
    const byShard = {};
    for (const id of ids) {
      const sh = shardOfId(idx, id);
      if (sh != null) (byShard[sh] || (byShard[sh] = [])).push(id);
    }
    let n2 = 0;
    await Promise.all(Object.keys(byShard).map(async (k) => {
      const i = Number(k);
      const data2 = await readShard(i);
      for (const id of byShard[k]) {
        const bot2 = data2.bots[id];
        if (!bot2) continue;
        bot2.enabled = want;
        log(bot2, "config", want ? "\uB9AC\uADF8 \uC77C\uAD04 ON \xB7 \uC11C\uBC84 \uAC00\uB3D9 \uC7AC\uAC1C" : "\uB9AC\uADF8 \uC77C\uAD04 OFF \xB7 \uC2E0\uADDC \uC9C4\uC785 \uC815\uC9C0(\uBCF4\uC720 \uD3EC\uC9C0\uC158\uC740 \uACC4\uC18D \uC810\uAC80)");
        idxSync(idx, bot2, i);
        n2 += 1;
      }
      await saveShard(i, data2);
    }));
    await writeIndex(idx);
    return json({ ok: true, enabled: want, changed: n2, league: { total: idx.order.length } });
  }
  if (path === "/league/clear-league") {
    const ids = idx.order.filter((id) => idx.sum[id] && idx.sum[id].t === "league");
    const byShard = {};
    for (const id of ids) {
      const sh = shardOfId(idx, id);
      if (sh != null) (byShard[sh] || (byShard[sh] = [])).push(id);
    }
    await Promise.all(Object.keys(byShard).map(async (k) => {
      const i = Number(k);
      const data2 = await readShard(i);
      for (const id of byShard[k]) {
        delete data2.bots[id];
        idxRemove(idx, id);
      }
      await saveShard(i, data2);
    }));
    await writeIndex(idx);
    return json({ ok: true, deleted: ids.length, remain: idx.order.length });
  }
  if (path === "/bot/create") {
    if (idx.order.length >= LEAGUE_TARGET) return json({ ok: false, error: `\uB9AC\uADF8\uB294 ${LEAGUE_TARGET}\uBA85 \uCCB4\uC81C\uC785\uB2C8\uB2E4(Firebase \uBB34\uB8CC \uD55C\uB3C4 \uBCF4\uD638) \u2014 \uBD07\uC744 \uBE7C\uACE0 \uB9CC\uB4DC\uC138\uC694` }, 429);
    const now = Date.now();
    let shard = 0;
    for (let i = 1; i < SHARDS; i++) if (idx.shards[i].length < idx.shards[shard].length) shard = i;
    const data2 = await readShard(shard);
    const id = "b" + now.toString(36) + Math.random().toString(36).slice(2, 6);
    const over = {
      seed: num(body.seed, DEF_SEED, 1e5, 1e12),
      cfg: {
        lev: num(body.lev, 7, 1, LEV_MAX),
        marginPct: num(body.marginPct, 25, 1, 100),
        tp1: num(body.tp1, 1.2, 0.1, 20),
        tp2: num(body.tp2, 2.5, 0.1, 40),
        sl: num(body.sl, 0.8, 0.1, 20),
        tp1Frac: num(body.tp1Frac, 0.5, 0.1, 1),
        dayStopPct: num(body.dayStopPct, 100, 0.5, 100),
        cooldownMin: num(body.cooldownMin, 0, 0, 240),
        emaFast: num(body.emaFast, 20, 3, 120),
        emaSlow: num(body.emaSlow, 60, 10, 200),
        volMin: num(body.volMin, 1.2, 0, 10),
        rsiLongMin: num(body.rsiLongMin, 35, 0, 100),
        rsiLongMax: num(body.rsiLongMax, 48, 0, 100),
        rsiShortMin: num(body.rsiShortMin, 52, 0, 100),
        rsiShortMax: num(body.rsiShortMax, 65, 0, 100),
        strategyMode: ["auto", "trend", "range"].includes(body.strategyMode) ? body.strategyMode : "auto",
        autoEvolve: body.autoEvolve === void 0 ? true : !(body.autoEvolve === false || body.autoEvolve === "false" || body.autoEvolve === 0),
        htfFilter: body.htfFilter === true || body.htfFilter === "true",
        atrMode: body.atrMode === true || body.atrMode === "true",
        spikeGuard: body.spikeGuard === true || body.spikeGuard === "true",
        atrSlMult: num(body.atrSlMult, 1.2, 0.2, 5),
        adxMin: num(body.adxMin, 0, 0, 60),
        sweepMode: body.sweepMode === true || body.sweepMode === "true",
        trailPct: num(body.trailPct, 0, 0, 10),
        fundingFilter: body.fundingFilter === true || body.fundingFilter === "true",
        noRsi: body.noRsi === true || body.noRsi === "true"
      }
    };
    const bot2 = newBot(id, safeName(body.name, "\uBB34\uC81C \uC804\uB7B5 " + id.slice(-3), 24), safeName(body.author, "\uC775\uBA85", 16), now, over);
    bot2.enabled = body.enabled === void 0 ? true : !!body.enabled;
    if (body.filters && typeof body.filters === "object") {
      const f = body.filters;
      if (Array.isArray(f.hours)) bot2.filters.hours = [0, 1, 2, 3].map((i) => !!f.hours[i]);
      if (Array.isArray(f.rsi)) bot2.filters.rsi = [0, 1, 2, 3, 4, 5, 6].map((i) => !!f.rsi[i]);
      if (f.side && typeof f.side === "object") bot2.filters.side = { long: !!f.side.long, short: !!f.side.short };
    }
    const pin = String(body.pin || "").trim();
    if (/^\d{4}$/.test(pin)) bot2.pin = await pinHash(id, pin);
    log(bot2, "info", `\uC804\uB7B5 \uC2AC\uB86F \uC0DD\uC131 \xB7 ${bot2.name} (${bot2.cfg.lev}x \xB7 TP ${bot2.cfg.tp1}/${bot2.cfg.tp2}% \xB7 SL ${bot2.cfg.sl}%)`);
    data2.bots[id] = bot2;
    await saveShard(shard, data2);
    idxSync(idx, bot2, shard);
    await writeIndex(idx);
    const srv = await readServer();
    return json({ ok: true, botId: id, shard, bot: detailOf(bot2, srv) });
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
  const persist = /* @__PURE__ */ __name(async () => {
    idxSync(idx, bot, shardIdx);
    await Promise.all([saveShard(shardIdx, data), writeIndex(idx)]);
  }, "persist");
  if (path === "/config") {
    if (body.name !== void 0) bot.name = safeName(body.name, bot.name, 24);
    if (body.author !== void 0) bot.author = safeName(body.author, bot.author, 16);
    if (body.enabled !== void 0) bot.enabled = !(body.enabled === false || body.enabled === "false" || body.enabled === 0);
    const c = bot.cfg;
    const touchCfg = [
      "lev",
      "marginPct",
      "tp1",
      "tp2",
      "sl",
      "tp1Frac",
      "dayStopPct",
      "cooldownMin",
      "emaFast",
      "emaSlow",
      "volMin",
      "rsiLongMin",
      "rsiLongMax",
      "rsiShortMin",
      "rsiShortMax",
      "strategyMode",
      "htfFilter",
      "atrMode",
      "spikeGuard",
      "atrSlMult",
      "adxMin",
      "sweepMode",
      "trailPct",
      "fundingFilter",
      "noRsi"
    ].some((k) => body[k] !== void 0);
    if ((touchCfg || body.enabled !== void 0) && !await checkPin(bot, req, body)) return json({ ok: false, error: "PIN\uC774 \uD544\uC694\uD569\uB2C8\uB2E4", needPin: true }, 403);
    if (body.strategyMode !== void 0) {
      const m = String(body.strategyMode);
      if (["auto", "trend", "range"].includes(m)) c.strategyMode = m;
    }
    if (body.autoEvolve !== void 0) c.autoEvolve = !(body.autoEvolve === false || body.autoEvolve === "false" || body.autoEvolve === 0);
    if (body.lev !== void 0) c.lev = num(body.lev, c.lev, 1, LEV_MAX);
    if (body.marginPct !== void 0) c.marginPct = num(body.marginPct, c.marginPct, 1, 100);
    if (body.tp1 !== void 0) c.tp1 = num(body.tp1, c.tp1, 0.1, 20);
    if (body.tp2 !== void 0) c.tp2 = num(body.tp2, c.tp2, 0.1, 40);
    if (body.sl !== void 0) c.sl = num(body.sl, c.sl, 0.1, 20);
    if (body.tp1Frac !== void 0) c.tp1Frac = num(body.tp1Frac, c.tp1Frac == null ? 0.5 : c.tp1Frac, 0.1, 1);
    if (body.dayStopPct !== void 0) c.dayStopPct = num(body.dayStopPct, c.dayStopPct, 0.5, 100);
    if (body.cooldownMin !== void 0) c.cooldownMin = num(body.cooldownMin, c.cooldownMin, 0, 240);
    if (body.emaFast !== void 0) c.emaFast = num(body.emaFast, c.emaFast, 3, 120);
    if (body.emaSlow !== void 0) c.emaSlow = num(body.emaSlow, c.emaSlow, 10, 200);
    if (body.volMin !== void 0) c.volMin = num(body.volMin, c.volMin, 0, 10);
    if (body.rsiLongMin !== void 0) c.rsiLongMin = num(body.rsiLongMin, c.rsiLongMin, 0, 100);
    if (body.rsiLongMax !== void 0) c.rsiLongMax = num(body.rsiLongMax, c.rsiLongMax, 0, 100);
    if (body.rsiShortMin !== void 0) c.rsiShortMin = num(body.rsiShortMin, c.rsiShortMin, 0, 100);
    if (body.rsiShortMax !== void 0) c.rsiShortMax = num(body.rsiShortMax, c.rsiShortMax, 0, 100);
    if (body.htfFilter !== void 0) c.htfFilter = !(body.htfFilter === false || body.htfFilter === "false" || body.htfFilter === 0);
    if (body.atrMode !== void 0) c.atrMode = !(body.atrMode === false || body.atrMode === "false" || body.atrMode === 0);
    if (body.spikeGuard !== void 0) c.spikeGuard = !(body.spikeGuard === false || body.spikeGuard === "false" || body.spikeGuard === 0);
    if (body.atrSlMult !== void 0) c.atrSlMult = num(body.atrSlMult, c.atrSlMult, 0.2, 5);
    if (body.adxMin !== void 0) c.adxMin = num(body.adxMin, c.adxMin, 0, 60);
    if (body.sweepMode !== void 0) c.sweepMode = !(body.sweepMode === false || body.sweepMode === "false" || body.sweepMode === 0);
    if (body.trailPct !== void 0) c.trailPct = num(body.trailPct, c.trailPct || 0, 0, 10);
    if (body.fundingFilter !== void 0) c.fundingFilter = !(body.fundingFilter === false || body.fundingFilter === "false" || body.fundingFilter === 0);
    if (body.noRsi !== void 0) c.noRsi = !(body.noRsi === false || body.noRsi === "false" || body.noRsi === 0);
    if (body.filters && typeof body.filters === "object") {
      const f = body.filters;
      if (Array.isArray(f.hours)) bot.filters.hours = [0, 1, 2, 3].map((i) => !!f.hours[i]);
      if (Array.isArray(f.rsi)) bot.filters.rsi = [0, 1, 2, 3, 4, 5, 6].map((i) => !!f.rsi[i]);
      if (f.side && typeof f.side === "object") bot.filters.side = { long: !!f.side.long, short: !!f.side.short };
    }
    if (body.pin !== void 0) {
      const np = String(body.pin || "").trim();
      bot.pin = /^\d{4}$/.test(np) ? await pinHash(bot.id, np) : "";
    }
    log(bot, "config", `\uC124\uC815 \uBCC0\uACBD \xB7 ${bot.enabled ? "\uBD07 ON" : "\uBD07 OFF"} \xB7 ${c.lev}x \xB7 \uBE44\uC911 ${c.marginPct}% \xB7 TP1 ${c.tp1}% / TP2 ${c.tp2}% / SL ${c.sl}% \xB7 ${MODE_LABEL[c.strategyMode] || "\uC790\uB3D9 \uC804\uD658"}${c.htfFilter ? " \xB7 1h\uD544\uD130" : ""}${c.atrMode ? " \xB7 ATR" : ""}${c.spikeGuard ? " \xB7 \uAE09\uBCC0\uCEF7" : ""}${c.adxMin ? " \xB7 ADX\u2265" + c.adxMin : ""}${c.sweepMode ? " \xB7 \uAF2C\uB9AC\uC2A4\uC715" : ""}${c.trailPct ? " \xB7 \uD2B8\uB808\uC77C " + c.trailPct + "%" : ""}${c.fundingFilter ? " \xB7 \uD380\uB529\uD544\uD130" : ""}${c.noRsi ? " \xB7 \u{1F513}\uC21C\uC218\uB3CC\uD30C" : ""}`);
    await persist();
    return json({ ok: true, bot: detailOf(bot, server) });
  }
  if (path === "/config/apply") {
    const srcId = body.fromBotId;
    const srcSh = shardOfId(idx, srcId);
    if (srcSh == null) return json({ ok: false, error: "source bot not found" }, 404);
    let src = srcId === botId ? bot : null;
    if (!src) {
      const sd = await readShard(srcSh);
      src = sd.bots[srcId] || null;
    }
    if (!src) return json({ ok: false, error: "source bot not found" }, 404);
    if (!await checkPin(bot, req, body)) return json({ ok: false, error: "PIN\uC774 \uD544\uC694\uD569\uB2C8\uB2E4", needPin: true }, 403);
    bot.cfg = { ...src.cfg };
    bot.filters = JSON.parse(JSON.stringify(src.filters || DEF_FILTERS()));
    if (body.withSeed) {
      bot.seed = src.seed;
    }
    log(bot, "config", `\uC804\uB7B5 \uC124\uC815 \uBCF5\uC0AC \u2190 ${src.name} (${src.author}) \xB7 ${bot.cfg.lev}x \xB7 TP ${bot.cfg.tp1}/${bot.cfg.tp2}% \xB7 SL ${bot.cfg.sl}%`);
    await persist();
    return json({ ok: true, bot: detailOf(bot, server) });
  }
  if (path === "/run-once") {
    setIdleBase(Number(server.idleBaseAt) || 0);
    const k = await fetchKlines();
    const ind = computeInd(k.rows, Date.now());
    ind.source = k.source;
    ind.symbol = k.symbol;
    const spot = await fetchSpot();
    if (spot) {
      ind.price = spot;
      ind.spot = true;
    }
    ind.htfTrend = server.ind && server.ind.htfTrend || null;
    ind.funding = server.ind && server.ind.funding || { rate: 0, pct: 0, at: 0, stale: true };
    ind.fundingRate = Number(ind.funding.pct) || 0;
    ind.spikeActive = !!(server.ind && server.ind.spikeUntil && server.ind.spikeUntil > Date.now());
    ind.spikeUntil = server.ind && server.ind.spikeUntil || 0;
    const evs = [];
    const r = runBot(bot, Date.now(), ind, {}, evs);
    await persist();
    if (evs.length) {
      server.events = [...evs, ...Array.isArray(server.events) ? server.events : []].slice(0, MAX_EVENTS);
      server.lastCronTs = Date.now();
      server.lastTrigger = "manual:" + botId;
      await saveServer(server);
    }
    const d = detailOf(bot, server);
    d.decision = r.decision;
    return json({ ok: true, bot: d });
  }
  if (path === "/close-all") {
    if (!await checkPin(bot, req, body)) return json({ ok: false, error: "PIN\uC774 \uD544\uC694\uD569\uB2C8\uB2E4", needPin: true }, 403);
    const k = await fetchKlines();
    const ind = computeInd(k.rows, Date.now());
    if (bot.pos) finishTrade(bot, Date.now(), ind.price, "MANUAL");
    else log(bot, "info", "\uC218\uB3D9 \uCCAD\uC0B0 \uC694\uCCAD \xB7 \uBCF4\uC720 \uD3EC\uC9C0\uC158 \uC5C6\uC74C");
    await persist();
    return json({ ok: true, bot: detailOf(bot, server) });
  }
  if (path === "/reset-seed") {
    if (!await checkPin(bot, req, body)) return json({ ok: false, error: "PIN\uC774 \uD544\uC694\uD569\uB2C8\uB2E4", needPin: true }, 403);
    const amount = num(body.amount || body.seed, DEF_SEED, 1e5, 1e12);
    bot.seed = amount;
    bot.cash = amount;
    bot.pos = null;
    bot.trades = [];
    delete bot.acc;
    cxReset(bot);
    bot.dayPnl = 0;
    bot.dayStop = false;
    bot.dayKey = kstDayKey(Date.now());
    bot.dayStartEquity = amount;
    bot.lastExit = { long: 0, short: 0 };
    bot.weeks = [{ i: bot.weekIndex, startTs: Date.now(), endTs: null, closed: false }];
    bot.weekStartTs = Date.now();
    log(bot, "config", `\uC2DC\uB4DC \uB9AC\uC14B \u2192 ${fmt(amount)}\uC6D0 \xB7 \uAC70\uB798 \uAE30\uB85D \uCD08\uAE30\uD654 \xB7 W${bot.weekIndex} \uC7AC\uC2DC\uC791`);
    await persist();
    return json({ ok: true, bot: detailOf(bot, server) });
  }
  if (path === "/new-week") {
    if (!await checkPin(bot, req, body)) return json({ ok: false, error: "PIN\uC774 \uD544\uC694\uD569\uB2C8\uB2E4", needPin: true }, 403);
    const now = Date.now();
    const r = closeWeek(bot, now);
    log(bot, "week", `\uC218\uB3D9 \uC8FC\uCC28 \uB9C8\uAC10 \u2192 W${bot.weekIndex} \uC2DC\uC791 (${kstDayKey(now)})`);
    await persist();
    const d = detailOf(bot, server);
    d.evolved = r.applied;
    d.reviewed = r.reviewed;
    return json({ ok: true, bot: d });
  }
  if (path === "/bot/delete") {
    if (!await checkPin(bot, req, body)) return json({ ok: false, error: "PIN\uC774 \uD544\uC694\uD569\uB2C8\uB2E4", needPin: true }, 403);
    if (botId === "default") return json({ ok: false, error: "\uAE30\uBCF8 \uC2AC\uB86F\uC740 \uC0AD\uC81C\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4" }, 400);
    delete data.bots[botId];
    await saveShard(shardIdx, data);
    idxRemove(idx, botId);
    await writeIndex(idx);
    return json({ ok: true, deleted: botId });
  }
  return json({ ok: false, error: "unknown endpoint " + path }, 404);
}
__name(handleGet, "handleGet");
var League = /* @__PURE__ */ (() => {
  const seed = 1e7, minute = 6e4, rate = 4e-4, origin = "https://quant-lounge-kr.github.io";
  const encode = /* @__PURE__ */ __name((s) => new TextEncoder().encode(s), "encode"), decode = /* @__PURE__ */ __name((b) => new TextDecoder().decode(b), "decode");
  function b642(arr) {
    let str = "", a = new Uint8Array(arr);
    for (let i = 0; i < a.length; i += 8192) str += String.fromCharCode(...a.subarray(i, i + 8192));
    return btoa(str).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
  }
  __name(b642, "b64");
  function bytes(s) {
    return Uint8Array.from(atob(s.replaceAll("-", "+").replaceAll("_", "/")), (c) => c.charCodeAt(0));
  }
  __name(bytes, "bytes");
  function join(...arr) {
    let b = new Uint8Array(arr.reduce((n2, a) => n2 + a.length, 0)), i = 0;
    for (let a of arr) {
      b.set(a, i);
      i += a.length;
    }
    return b;
  }
  __name(join, "join");
  const hash = /* @__PURE__ */ __name((s) => crypto.subtle.digest("SHA-256", encode(s)), "hash");
  const month = /* @__PURE__ */ __name((t) => new Date(t + 324e5).toISOString().slice(0, 7), "month");
  const day = /* @__PURE__ */ __name((t) => new Date(t + 324e5).toISOString().slice(0, 10), "day");
  const check = /* @__PURE__ */ __name((ok, msg) => {
    if (!ok) throw new Error("L:" + msg);
  }, "check");
  function equity(u, px) {
    return u.cash + (u.pos ? u.pos.margin + u.pos.side * (px - u.pos.entry) * u.pos.qty : 0);
  }
  __name(equity, "equity");
  function standings(db) {
    return Object.values(db.players).map((u) => {
      const value = Math.round(equity(u, db.px)), ret = +(100 * (value / seed - 1)).toFixed(3);
      const tier = ret >= 50 ? "\uCC4C\uB9B0\uC800" : ret >= 25 ? "\uB2E4\uC774\uC544" : ret >= 10 ? "\uACE8\uB4DC" : ret >= 3 ? "\uC2E4\uBC84" : "\uBE0C\uB860\uC988";
      return { id: u.id, nick: u.nick, value, ret, tier, count: u.count, live: u.live ? u.pos || null : null, visible: !!u.live };
    }).sort((a, b) => b.value - a.value || a.id.localeCompare(b.id));
  }
  __name(standings, "standings");
  function log2(db, u, ts, kind, amount, price2) {
    let e = { ts, kind, amount: Math.round(amount), price: price2, nick: u.nick };
    u.last = e;
    if (kind === "\uC9C4\uC785" || kind === "\uBAA9\uD45C\uAC00" || kind === "\uCCAD\uC0B0 \uC784\uBC15") return;
    u.count++;
    if (!db.best || e.amount > db.best.amount) db.best = e;
    if (!db.worst || e.amount < db.worst.amount) db.worst = e;
    if (kind === "\uAC15\uC81C\uCCAD\uC0B0") db.liquidated += Math.abs(e.amount);
  }
  __name(log2, "log");
  function close(db, u, t, px, why) {
    const p = u.pos;
    let cashBack = Math.max(0, p.margin + (px - p.entry) * p.side * p.qty - p.qty * px * rate);
    if (why === "\uAC15\uC81C\uCCAD\uC0B0") cashBack = 0;
    u.cash += cashBack;
    u.pos = null;
    log2(db, u, t, why, cashBack - p.margin - p.fee, px);
  }
  __name(close, "close");
  function open(db, u, t, o, px) {
    const margin = Math.floor(u.cash * o.pct / 100), qty = margin * o.lev / px, fee = qty * px * rate;
    if (margin < 1e3 || margin + fee > u.cash) return;
    u.cash -= margin + fee;
    u.pos = {
      entry: px,
      qty,
      margin,
      fee,
      side: o.side,
      lev: o.lev,
      ts: t,
      liq: px * (1 - o.side * (1 / o.lev - 2e-3)),
      tp: o.tp || 0,
      sl: o.sl || 0
    };
    log2(db, u, t, "\uC9C4\uC785", 0, px);
  }
  __name(open, "open");
  function risk(db, u, t, b, fresh) {
    let p = u.pos;
    if (!p) return;
    let [_, o, h, l, c] = b, s = p.side;
    let adv = /* @__PURE__ */ __name((x) => x > 0 && (s === 1 ? l <= x : h >= x), "adv"), fav = /* @__PURE__ */ __name((x) => x > 0 && (s === 1 ? h >= x : l <= x), "fav");
    if (adv(p.liq) && (!p.sl || s * (p.sl - p.liq) <= 0 || s * (o - p.liq) <= 0)) return close(db, u, t, p.liq, "\uAC15\uC81C\uCCAD\uC0B0");
    if (adv(p.sl)) return close(db, u, t, s === 1 ? Math.min(o, p.sl) : Math.max(o, p.sl), "\uC190\uC808");
    if (fav(p.tp) && (!fresh || s * (c - p.tp) >= 0)) return close(db, u, t, p.tp, "\uC775\uC808");
    if (!p.warn && Math.abs(c - p.liq) / c < 0.03) {
      p.warn = true;
      log2(db, u, t, "\uCCAD\uC0B0 \uC784\uBC15", 0, c);
    }
  }
  __name(risk, "risk");
  function settle(db, b) {
    let [t, o, h, l, c] = b;
    if (t <= db.cursor || ![t, o, h, l, c].every((v) => Number.isFinite(v) && v > 0) || h < Math.max(o, c) || l > Math.min(o, c)) return;
    if (month(t) !== db.month) {
      let rows = standings(db).filter((r) => r.count || db.players[r.id].pos);
      if (rows.length) db.hall.unshift({ month: db.month, top: rows.slice(0, 3).map(({ nick, ret }) => ({ nick, ret })), best: db.best || null });
      db.month = month(t);
      db.best = db.worst = null;
      for (let u of Object.values(db.players)) Object.assign(u, { cash: seed, order: null, pos: null, copy: null, count: 0, last: null });
    }
    if (day(t) !== db.day) {
      db.day = day(t);
      db.liquidated = 0;
    }
    let players = Object.values(db.players);
    let signals = new Map(players.map((u) => [u.id, u.live && !u.copy && u.pos ? { ...u.pos } : null]));
    for (let u of players) {
      if (u.alert && u.alert.at <= t && (u.alert.above ? h >= u.alert.px : l <= u.alert.px)) {
        log2(db, u, t, "\uBAA9\uD45C\uAC00", 0, u.alert.px);
        u.alert = null;
      }
      if (u.copy && u.copy.at <= t) {
        let src = signals.get(u.copy.id);
        if (u.pos && (!src || u.copy.seen !== src.ts)) close(db, u, t, o, "\uBCF5\uC0AC \uC885\uB8CC");
        if (src && u.copy.seen !== src.ts && !u.pos) {
          u.copy.seen = src.ts;
          open(db, u, t, { pct: u.copy.pct, lev: Math.min(src.lev, 5), side: src.side }, o);
        }
      }
      let a = u.order, limitFill = false;
      if (a && a.at <= t) {
        if (a.exit) {
          if (u.pos) close(db, u, t, o, "\uC218\uB3D9 \uC885\uB8CC");
          u.order = null;
        } else if (!u.pos && (!a.price || (a.side === 1 ? l <= a.price : h >= a.price))) {
          let px = a.price || o;
          limitFill = !!a.price && a.side * (o - a.price) > 0;
          if (a.price && !limitFill) px = o;
          if (a.sl && a.side * (px - a.sl) <= 0 || a.tp && a.side * (px - a.tp) >= 0) {
            u.last = { ts: t, kind: "\uAC00\uACA9 \uAC2D\uC73C\uB85C \uCDE8\uC18C", price: px };
          } else open(db, u, t, a, px);
          u.order = null;
        }
      }
      risk(db, u, t, b, limitFill);
    }
    db.cursor = t;
    db.px = c;
  }
  __name(settle, "settle");
  function action(db, id, a, now) {
    let u = db.players[id], at = (Math.floor(now / minute) + 1) * minute;
    if (a.cmd === "join" && !u) {
      check(Object.keys(db.players).length < 100, "\uB9AC\uADF8 \uC815\uC6D0 100\uBA85");
      let nick = String(a.nick || "").trim().slice(0, 12);
      check(nick && !/[<>&]/.test(nick), "\uB2C9\uB124\uC784 \uD655\uC778");
      db.players[id] = { nick, id, cash: seed, count: 0 };
      return;
    }
    check(u, "\uBA3C\uC800 \uB9AC\uADF8\uC5D0 \uCC38\uAC00\uD558\uC138\uC694");
    if (a.cmd === "join") return;
    if (a.cmd === "live") {
      u.live = a.on === true;
      return;
    }
    if (a.cmd === "stop") {
      u.copy = null;
      return;
    }
    if (a.cmd === "cancel") {
      u.order = null;
      return;
    }
    if (a.cmd === "push") {
      u.push = a.sub || null;
      return;
    }
    if (a.cmd === "alert") {
      check(Number.isFinite(a.price) && a.price >= 0, "\uBAA9\uD45C \uAC00\uACA9 \uD655\uC778");
      u.alert = a.price ? { px: a.price, above: a.price > db.px, at } : null;
      return;
    }
    check(!u.order, "\uB300\uAE30 \uC8FC\uBB38\uBD80\uD130 \uCDE8\uC18C\uD558\uC138\uC694");
    if (a.cmd === "exit") {
      check(u.pos, "\uBCF4\uC720 \uD3EC\uC9C0\uC158 \uC5C6\uC74C");
      u.copy = null;
      u.order = { exit: true, at };
      return;
    }
    check(!u.pos && !u.copy, "\uAE30\uC874 \uD3EC\uC9C0\uC158\uC774\uB098 \uBCF5\uC0AC \uC124\uC815\uC744 \uD655\uC778\uD558\uC138\uC694");
    check([5, 10, 25, 50].includes(a.pct) && u.cash * a.pct / 100 >= 1e3, "\uC8FC\uBB38 \uBE44\uC911 \uB610\uB294 \uC794\uC561 \uD655\uC778");
    if (a.cmd === "copy") {
      check(a.id !== id && db.players[a.id]?.live && !db.players[a.id].copy, "\uACF5\uAC1C \uC911\uC778 \uC9C1\uC811 \uB9E4\uB9E4 \uCC38\uAC00\uC790\uB9CC \uC120\uD0DD\uD558\uC138\uC694");
      u.copy = { id: a.id, pct: Math.min(a.pct, 25), at };
      return;
    }
    check(a.cmd === "order" && [1, -1].includes(a.side) && [1, 3, 5, 10, 20].includes(a.lev), "\uC8FC\uBB38 \uD655\uC778");
    let { side, lev, pct, price: price2, sl, tp } = a, ref = price2 || db.px;
    check([price2, sl, tp].every((n2) => Number.isFinite(n2) && n2 >= 0 && n2 <= 1e9), "\uAC00\uACA9 \uD655\uC778");
    check(!price2 || side * (db.px - price2) > 0, "\uD604\uC7AC \uAC00\uACA9\uBCF4\uB2E4 \uC720\uB9AC\uD55C \uC9C0\uC815\uAC00\uB97C \uC785\uB825\uD558\uC138\uC694");
    check((!sl || side * (ref - sl) > 0) && (!tp || side * (tp - ref) > 0), "\uC190\uC808\xB7\uC775\uC808 \uBC29\uD5A5 \uD655\uC778");
    u.order = { at, side, lev, pct, price: price2, sl, tp };
  }
  __name(action, "action");
  const curve = { name: "ECDH", namedCurve: "P-256" }, sig = { name: "ECDSA", namedCurve: "P-256" };
  function pushUrl(sub) {
    let url = new URL(sub.endpoint);
    check(url.protocol === "https:" && !url.username && !url.password && !url.port && ["web.push.apple.com", "fcm.googleapis.com", "updates.push.services.mozilla.com"].includes(url.hostname) && url.pathname.length > 10, "\uC9C0\uC6D0\uB418\uC9C0 \uC54A\uB294 \uD478\uC2DC \uC8FC\uC18C");
    check(bytes(sub.keys.p256dh).length === 65 && bytes(sub.keys.auth).length === 16, "\uAD6C\uB3C5 \uD0A4 \uD655\uC778");
    return url;
  }
  __name(pushUrl, "pushUrl");
  async function derive(raw, salt, info, n2) {
    let key = await crypto.subtle.importKey("raw", raw, "HKDF", false, ["deriveBits"]);
    return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, key, n2 * 8));
  }
  __name(derive, "derive");
  async function notify(sub, v, event) {
    let url = pushUrl(sub), pair = await crypto.subtle.generateKey(curve, true, ["deriveBits"]);
    let target = bytes(sub.keys.p256dh), pub = new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey));
    let remote = await crypto.subtle.importKey("raw", target, curve, false, []);
    let shared = await crypto.subtle.deriveBits({ name: "ECDH", public: remote }, pair.privateKey, 256);
    let ikm = await derive(shared, bytes(sub.keys.auth), join(encode("WebPush: info\0"), target, pub), 32), salt = crypto.getRandomValues(new Uint8Array(16));
    let key = await derive(ikm, salt, encode("Content-Encoding: aes128gcm\0"), 16), iv = await derive(ikm, salt, encode("Content-Encoding: nonce\0"), 12);
    let aes = await crypto.subtle.importKey("raw", key, "AES-GCM", false, ["encrypt"]);
    let cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, aes, join(encode("BTC " + event.kind + " \xB7 $" + event.price.toFixed(2)), new Uint8Array([2])));
    let body = join(salt, new Uint8Array([0, 0, 16, 0, 65]), pub, new Uint8Array(cipher));
    let token = b642(encode('{"typ":"JWT","alg":"ES256"}')) + "." + b642(encode(JSON.stringify({ aud: url.origin, exp: Math.floor(Date.now() / 1e3) + 3600, sub: origin + "/arena.html" })));
    let priv = await crypto.subtle.importKey("jwk", v.priv, sig, false, ["sign"]);
    token += "." + b642(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, priv, encode(token)));
    return fetch(url, { method: "POST", redirect: "error", headers: { TTL: "300", "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", Authorization: "vapid t=" + token + ", k=" + v.pub }, body });
  }
  __name(notify, "notify");
  async function ledger(env, req) {
    let keyMaterial = env.ARENA_SECRET || env.ADMIN_KEY;
    check(keyMaterial, "\uC11C\uBC84 \uB9AC\uADF8 \uBCF4\uC548 \uD0A4 \uC124\uC815 \uB300\uAE30");
    let key = await crypto.subtle.importKey("raw", await hash("arena-v3/book:" + keyMaterial), "AES-GCM", false, ["encrypt", "decrypt"]);
    let url = FB + "/posts/_arena_btc_v3.json";
    let a = req ? await req.json() : { cmd: "tick" }, id = "";
    if (req) {
      check(req.method === "POST" && a.cmd !== "tick", "\uC798\uBABB\uB41C \uC694\uCCAD");
      if (a.token || a.cmd !== "read") {
        check(typeof a.token === "string" && a.token.length < 4096, "\uB85C\uADF8\uC778\uC774 \uD544\uC694\uD569\uB2C8\uB2E4");
        check(typeof a.web === "string" && b642(await hash(a.web)) === "QCISH10XGYJS6EhyK4OgErD5D70csX6ZFRK-vsrOFBU", "\uC571 \uBC84\uC804 \uD655\uC778");
        let r = await fetch("https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" + encodeURIComponent(a.web), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken: a.token }) });
        let uid = (await r.json()).users?.[0]?.localId;
        check(r.ok && uid, "\uB2E4\uC2DC \uB85C\uADF8\uC778\uD558\uC138\uC694");
        id = b642(await hash("league-user:" + uid)).slice(0, 24);
      }
    }
    let read = await fetch(url, { headers: { "X-Firebase-ETag": "true" } });
    check(read.ok, "\uC6D0\uC7A5 \uC5F0\uACB0 \uB300\uAE30");
    let raw = await read.json(), tag = read.headers.get("ETag"), db;
    if (raw) {
      const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes(raw.iv) }, key, bytes(raw.data));
      db = JSON.parse(decode(plain));
    } else {
      if (!req) return;
      db = { month: month(Date.now()), day: day(Date.now()), players: {}, hall: [], liquidated: 0, cursor: 0, px: 0 };
    }
    let before = db.cursor, last = new Map(Object.values(db.players).map((u2) => [u2.id, u2.last]));
    if (!req || !before || Date.now() - before > 13e4) {
      let quote = await fetchM1(), now = Date.now();
      let rows = (quote.rows || []).filter((b) => b[0] > before && b[0] + minute <= now).sort((a2, b) => a2[0] - b[0]);
      if (!before) rows = rows.slice(-1);
      for (let b of rows) {
        if (db.cursor && b[0] > db.cursor + minute) db.gap = b[0];
        settle(db, b);
      }
    }
    if (req && a.cmd !== "read") {
      if (["copy", "order", "join", "alert"].includes(a.cmd)) check(db.px && Date.now() - db.cursor < 19e4, "\uC2DC\uC138 \uAC31\uC2E0 \uD6C4 \uB2E4\uC2DC \uC2DC\uB3C4\uD558\uC138\uC694");
      if (a.cmd === "push" && a.sub) {
        check(JSON.stringify(a.sub).length < 2500, "\uAD6C\uB3C5 \uD06C\uAE30 \uCD08\uACFC");
        pushUrl(a.sub);
      }
      action(db, id, a, Date.now());
      if (!db.vapid) {
        const pair = await crypto.subtle.generateKey(sig, true, ["sign", "verify"]);
        db.vapid = { pub: b642(await crypto.subtle.exportKey("raw", pair.publicKey)), priv: await crypto.subtle.exportKey("jwk", pair.privateKey) };
      }
    }
    if (a.cmd !== "read" && (req || before !== db.cursor) || before && before !== db.cursor) {
      let iv = crypto.getRandomValues(new Uint8Array(12));
      let data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, encode(JSON.stringify(db)));
      check(tag, "\uC800\uC7A5\uC18C \uBC84\uC804 \uD655\uC778 \uC2E4\uD328");
      let res = await fetch(url, { method: "PUT", headers: { "If-Match": tag, "Content-Type": "application/json" }, body: JSON.stringify({ iv: b642(iv), data: b642(data) }) });
      check(res.ok, "\uB3D9\uC2DC \uBCC0\uACBD \uAC10\uC9C0 \xB7 \uC0C8\uB85C\uACE0\uCE68 \uD6C4 \uC7AC\uC2DC\uB3C4");
      await res.body?.cancel();
      let alerts = Object.values(db.players).filter((u2) => u2.push && u2.last && u2.last !== last.get(u2.id));
      for (let i = 0; i < alerts.length; i += 4) await Promise.allSettled(alerts.slice(i, i + 4).map((u2) => notify(u2.push, db.vapid, u2.last)));
    }
    if (!req) return;
    let u = db.players[id];
    return json({
      ok: true,
      version: 3,
      px: db.px,
      time: db.cursor,
      gap: db.gap || 0,
      month: db.month,
      top: standings(db),
      hall: db.hall,
      liquidated: db.liquidated,
      best: db.best,
      worst: db.worst,
      pub: db.vapid?.pub,
      me: u ? { ...u, push: !!u.push } : null
    });
  }
  __name(ledger, "ledger");
  return { async handle(req, env) {
    if (req.method === "OPTIONS") return json({ ok: true });
    if (req.method === "GET") return json({ version: 3, ready: !!(env.ARENA_SECRET || env.ADMIN_KEY) });
    try {
      check(req.headers.get("origin") === origin, "\uC544\uB808\uB098\uC5D0\uC11C \uC811\uC18D\uD558\uC138\uC694");
      return await ledger(env, req);
    } catch (e) {
      return json({ ok: false, error: e.message?.startsWith("L:") ? e.message.slice(2) : "\uC11C\uBC84 \uB9AC\uADF8 \uC5F0\uACB0\uC744 \uD655\uC778\uD558\uC138\uC694" }, 400);
    }
  }, tick: /* @__PURE__ */ __name((env) => ledger(env, null), "tick") };
})();
var MIL_ID = "btc1000";
var MIL_URL = FB + ROOT + "/btc1000.json";
var MIL_H = 36e5;
var V3_ID = "btc50000";
var VIP_ID = "vipgrad";
var VIP_LIMIT = 6.760751142188946;
var VIP_WEIGHTS = [0.6125974469251184, 0.5760022665205735, -2.0277452115149566, 0.39837363633803685, 2.7451166392931774, -1.2081978327927294, -0.7723141138459481, 0.8943107495315411, 0.3269380493279693, -1.1413649634084089, -0.04830082451057106, -0.32208534503128466, 0.8109759293867589, 0.4144651609982599, 2.106804033740263, -0.017663755321403046, 1.867276691515414, -0.059493765920422596];
function vipSignal(t, rows) {
  const j = t - MIL_H, [, , h, l, c] = rows.get(j);
  const v = [1, 2, 4, 8, 12, 24, 48, 72, 120, 168, 240, 336, 504, 720].map((k) => Math.max(-3, Math.min(3, Math.log(c / rows.get(j - k * MIL_H)[4]) * 300 / Math.sqrt(k))));
  const phase = kstHour(t) * Math.PI / 12;
  v.push((2 * c - h - l) / Math.max(0.01, h - l), Math.sin(phase), Math.cos(phase), 1);
  const score = v.reduce((s, x, i) => s + x * VIP_WEIGHTS[i], 0);
  if (!Number.isFinite(score)) throw Error("invalid VIP signal");
  return score;
}
__name(vipSignal, "vipSignal");
var milURL = /* @__PURE__ */ __name((id) => id === VIP_ID ? FB + ROOT + "/vipgrad.json" : id === V3_ID ? FB + ROOT + "/btc50000.json" : MIL_URL, "milURL");
var milWindow = /* @__PURE__ */ __name((id, t) => id === VIP_ID ? true : id === V3_ID ? kstHour(t) < 4 : kstHour(t) >= 16 && kstHour(t) <= 19, "milWindow");
function milNew(t, id = MIL_ID) {
  const b = newBot(id, id === VIP_ID ? "vip\uC878\uC5C5 \uD14C\uC2A4\uD2B8" : id === V3_ID ? "50000%" : "1000%\uBD07", "APEX LAB", t, { strat: "BTC 1h", cfg: {
    lev: 5,
    marginPct: 100,
    tp1: 2,
    tp2: 2,
    tp1Frac: 1,
    sl: 6,
    feePct: 0.05,
    autoEvolve: false,
    strategyMode: "trend",
    noRsi: true,
    volMin: 0,
    trailPct: 0,
    atrMode: false,
    htfFilter: false,
    spikeGuard: false,
    interval: "1h",
    maxHours: 336,
    entryHoursKST: [16, 17, 18, 19],
    trendHours: 120,
    pullbackHours: 4,
    pullbackPct: 0.5,
    edgePct: 30
  } });
  if (id === V3_ID) Object.assign(b.cfg, {
    lev: 10,
    tp1: 2.75,
    tp2: 2.75,
    sl: 8,
    entryHoursKST: [0, 1, 2, 3],
    trendHours: 336,
    pullbackHours: 1,
    pullbackPct: null,
    maxDirectionalPct: 1,
    edgePct: 40,
    notionalCapUSDT: 15e6,
    maintenancePct: 2.5
  });
  if (id === VIP_ID) {
    b.strat = "V4 B \xB7 1h";
    Object.assign(b.cfg, {
      lev: 10,
      tp1: 2.25,
      tp2: 2.25,
      sl: 6,
      entryHoursKST: Array.from({ length: 24 }, (_, i) => i),
      trendHours: 720,
      maxHours: 168,
      pullbackHours: null,
      pullbackPct: null,
      edgePct: null,
      threshold: VIP_LIMIT,
      notionalCapUSDT: 35e6,
      maintenancePct: 2.5
    });
  }
  b.nextHour = (Math.floor(t / MIL_H) + 1) * MIL_H;
  log(b, "info", id === VIP_ID ? "vip\uC878\uC5C5 \uD14C\uC2A4\uD2B8 ON \xB7 BTC \uBAA8\uC758\uD22C\uC790 \xB7 \uB9E4\uC2DC\uAC04 \uD655\uC815\uBD09 \uD3C9\uAC00" : id === V3_ID ? "50000% ON \xB7 BTC \uBAA8\uC758\uD22C\uC790 \xB7 00~03\uC2DC \uC815\uAC01 \uC9C4\uC785 \uD3C9\uAC00" : "1000%\uBD07 ON \xB7 BTC \uBAA8\uC758\uD22C\uC790 \xB7 16~19\uC2DC \uC815\uAC01 \uC9C4\uC785 \uD3C9\uAC00");
  return b;
}
__name(milNew, "milNew");
async function milRead(id = MIL_ID) {
  const b = await readJSON(milURL(id));
  if (!b) return null;
  if (b.id !== id || !b.nextHour || !b.cfg) throw Error("invalid paper state");
  for (const k of ["logs", "trades", "weeks"]) b[k] = toArr(b[k]);
  return b;
}
__name(milRead, "milRead");
function milEntry(b, t, rows) {
  if (b.pos || !b.enabled || !milWindow(b.id, t)) return;
  const v3 = b.id === V3_ID, { lev, tp1, sl } = b.cfg;
  const [_, o, h, l, c] = rows.get(t - MIL_H);
  let d;
  if (b.id === VIP_ID) {
    const score = vipSignal(t, rows);
    b.vipScore = score;
    b.vipTime = t;
    if (Math.abs(score) < VIP_LIMIT) return;
    d = score > 0 ? 1 : -1;
  } else {
    d = c > rows.get(t - (b.cfg.trendHours + 1) * MIL_H)[4] ? 1 : -1;
    if (v3) {
      if (d * (c / rows.get(t - 2 * MIL_H)[4] - 1) > 0.01 || (d === 1 ? c - l : h - c) * 100 < 60 * (h - l)) return;
    } else if (d * (c / rows.get(t - 5 * MIL_H)[4] - 1) > -5e-3 || (d === 1 ? c - l : h - c) * 100 > 30 * (h - l)) return;
  }
  const side = d === 1 ? "long" : "short", x = slipPx(rows.get(t)[1], side, true);
  const scale = b.seed / 1e4, qty = Math.floor(Math.min(b.cash * lev / scale, b.cfg.notionalCapUSDT || Infinity) / x * 1e3) / 1e3 * scale;
  if (!qty) return;
  const margin = qty * x / lev, entryFee = qty * x * 5e-4;
  b.cash -= margin + entryFee;
  b.pos = {
    id: "p" + t,
    side,
    entryPx: x,
    qty,
    margin,
    initMargin: margin,
    lev,
    openedTs: t,
    tp1Done: false,
    entryFee,
    pnlSoFar: 0,
    peakPct: 0,
    tp1Px: x * (1 + d * tp1 / 100),
    tp2Px: x * (1 + d * tp1 / 100),
    slPx: x * (1 - d * sl / 100),
    t1: tp1,
    t2: tp1,
    s0: sl,
    tp1Frac: 1,
    hourKst: kstHour(t),
    mode: "trend",
    sesAtEntry: sessionOf(t)
  };
  log(b, "entry", side + " \xB7 " + lev + "x @ " + fmt(x));
}
__name(milEntry, "milEntry");
function milExit(b, t, row, mark, funding) {
  const p = b.pos;
  if (!p) return;
  const d = dirOf(p.side), [, o, h, l, c] = row, m = d === 1 ? mark[3] : mark[2];
  if (t > p.openedTs) {
    const fee = d * p.qty * funding;
    b.cash -= fee;
    p.pnlSoFar -= fee;
  }
  let px, why;
  if (b.cash + p.margin + d * p.qty * (m - p.entryPx) <= (b.cfg.maintenancePct || 1) / 100 * m * p.qty) {
    why = "LIQ";
    px = m;
  } else if (d === 1 ? l <= p.slPx : h >= p.slPx) {
    why = "SL";
    px = d === 1 ? Math.min(o, p.slPx) : Math.max(o, p.slPx);
  } else if (d === 1 ? h >= p.tp1Px : l <= p.tp1Px) {
    why = "TP1";
    px = slipPx(p.tp1Px, p.side, false);
  } else if (t + MIL_H - p.openedTs >= b.cfg.maxHours * MIL_H) {
    why = "TIME";
    px = c;
  }
  if (!why) return;
  if (why === "LIQ") {
    const adjustment = b.cash + p.margin + p.qty * (d * (slipPx(px, p.side, false) - p.entryPx) - 5e-4 * slipPx(px, p.side, false));
    p.pnlSoFar -= adjustment;
    b.cash -= adjustment;
  }
  finishTrade(b, t + MIL_H, px, why);
  if (why === "LIQ" || b.cash <= 0) {
    b.cash = 0;
    b.enabled = false;
    b.bankrupt = true;
  }
}
__name(milExit, "milExit");
async function milMarket(kind, args) {
  const r = await fetch("https://fapi.binance.com/fapi/v1/" + kind + "?symbol=BTCUSDT&" + args, { headers: UA, signal: AbortSignal.timeout(9e3) });
  if (!r.ok) throw Error(kind + " " + r.status);
  const a = await r.json();
  if (!Array.isArray(a)) throw Error("invalid " + kind);
  return a;
}
__name(milMarket, "milMarket");
async function milOKX(path, params) {
  const res = await fetch("https://www.okx.com/api/v5/" + path + "?instId=BTC-USDT-SWAP&" + params, { headers: UA, signal: AbortSignal.timeout(9e3) });
  if (!res.ok) throw Error("OKX " + res.status);
  const j = await res.json();
  if (j.code !== "0" || !Array.isArray(j.data) || !j.data.length) throw Error("OKX data unavailable");
  return j.data;
}
__name(milOKX, "milOKX");
async function milBitget(kind, limit = 180) {
  const r = await fetch("https://api.bitget.com/api/v2/mix/market/" + kind + "?symbol=BTCUSDT&productType=USDT-FUTURES&granularity=1H&limit=" + limit, { headers: UA, signal: AbortSignal.timeout(9e3) });
  if (!r.ok) throw Error("Bitget " + r.status);
  const j = await r.json();
  if (j.code !== "00000" || !Array.isArray(j.data) || !j.data.length) throw Error("Bitget data unavailable");
  return j.data;
}
__name(milBitget, "milBitget");
async function milKraken(kind) {
  const path = kind === "fund" ? "derivatives/api/v4/historicalfundingrates?symbol=PF_XBTUSD" : "api/charts/v1/" + kind + "/PF_XBTUSD/1h";
  const r = await fetch("https://futures.kraken.com/" + path, { headers: UA, signal: AbortSignal.timeout(12e3) });
  if (!r.ok) throw Error("Kraken " + r.status);
  const j = await r.json();
  if (kind === "fund") return j.rates;
  return j.candles.map((c) => [c.time, c.open, c.high, c.low, c.close]);
}
__name(milKraken, "milKraken");
async function vipOkx(b, end) {
  const old = new Map((b.okxHistory || []).map((r) => [r[0], r]));
  const get = /* @__PURE__ */ __name(async (before) => {
    const page = await milOKX("market/candles", "bar=1H&limit=300&after=" + before);
    for (const raw of page) {
      const r = raw.slice(0, 5).map(Number);
      if (r[0] < end && raw[8] === "1") old.set(r[0], r);
    }
    b.okxHistory = Array.from(old.values()).sort((a, z) => a[0] - z[0]).slice(-750);
    return page;
  }, "get");
  const latest = await get(end + MIL_H);
  for (let j = 0; j < 3; j++) {
    let missing = end - MIL_H;
    while (missing >= end - 721 * MIL_H && old.has(missing)) missing -= MIL_H;
    if (missing < end - 721 * MIL_H) break;
    await get(missing + MIL_H);
  }
  return [...b.okxHistory, ...latest];
}
__name(vipOkx, "vipOkx");
async function milTick(id = MIL_ID) {
  const now = Date.now(), hour = Math.floor(now / MIL_H) * MIL_H;
  const saved = await milRead(id), b = saved || milNew(now, id);
  if (saved && (b.source || b.error) && (!b.enabled && !b.pos || !b.error && b.nextHour > hour || !b.error && b.checkedHour === hour)) return;
  if (!saved && kstHour(hour) < 16) b.note = "\uC9C4\uC785 \uC2DC\uAC04 \uB300\uAE30";
  try {
    const start = b.nextHour, end = Math.min(hour, start + 96 * MIL_H);
    let source = b.pos ? b.source : "Binance";
    if (!saved || !b.source || b.error || b.pos || start <= end && milWindow(id, end) && now - end < 3e5) {
      const lookback = b.cfg.trendHours + 1;
      const bars = /* @__PURE__ */ __name(async (kind) => {
        let a;
        if (source === "Binance") try {
          a = await milMarket(kind, "interval=1h&limit=1000&startTime=" + (start - (lookback + 1) * MIL_H) + "&endTime=" + end);
        } catch (err) {
          if (b.pos) throw err;
          source = "OKX";
        }
        if (source === "OKX") try {
          a = id === VIP_ID && kind === "klines" ? await vipOkx(b, end) : await milOKX(kind === "klines" ? "market/candles" : "market/mark-price-candles", "bar=1H&limit=300&after=" + (end + MIL_H));
          if (id === V3_ID && kind === "klines" && a.length) {
            const oldest = Math.min(...a.map((r) => +r[0]));
            a = a.concat(await milOKX("market/candles", "bar=1H&limit=200&after=" + oldest));
          }
        } catch (err) {
          if (b.pos) throw err;
          source = "Bitget";
        }
        if (source === "Bitget") try {
          a = await milBitget(kind === "klines" ? "candles" : "history-mark-candles", kind === "klines" && id === VIP_ID ? 1e3 : kind === "klines" && id === V3_ID ? 500 : 180);
        } catch (err) {
          if (b.pos) throw err;
          source = "Kraken";
        }
        if (source === "Kraken") a = await milKraken(kind === "klines" ? "trade" : "mark");
        const m = new Map(a.map((r) => [+r[0], r.slice(0, 5).map(Number)]));
        for (let t = id === VIP_ID && kind === "klines" ? end - lookback * MIL_H : b.pos ? start : start - lookback * MIL_H; t <= end - (kind === "klines" ? 0 : MIL_H); t += MIL_H) {
          const r = m.get(t);
          if (!r || r.length !== 5 || r.slice(1).some((x) => !(x > 0 && Number.isFinite(x))) || r[2] < Math.max(r[1], r[4]) || r[3] > Math.min(r[1], r[4])) throw Error("missing " + kind);
        }
        return m;
      }, "bars");
      let rows;
      try {
        rows = await bars("klines");
      } catch (err) {
        if (id !== V3_ID && id !== VIP_ID || b.pos || source === "Kraken") throw err;
        source = "Kraken";
        rows = await bars("klines");
      }
      b.source = source;
      b.feedTs = now;
      if (id === VIP_ID && !b.pos) {
        b.vipScore = vipSignal(end, rows);
        b.vipTime = end;
      }
      if (b.pos) {
        const marks = await bars("markPriceKlines"), funds = /* @__PURE__ */ new Map();
        const first = Math.ceil(start / (8 * MIL_H)) * 8 * MIL_H;
        if (source === "Kraken") {
          for (const f of await milKraken("fund")) funds.set(Date.parse(f.timestamp), Number(f.fundingRate));
          for (let t = start; t < end; t += MIL_H) if (!Number.isFinite(funds.get(t))) throw Error("funding pending");
        } else if (first < end) {
          if (source === "Bitget") {
            for (const f of await milBitget("history-fund-rate")) {
              const t = Number(f.fundingTime);
              if (t >= start && t < end && marks.has(t)) funds.set(t, Number(f.fundingRate) * marks.get(t)[1]);
            }
          } else if (source === "OKX") {
            for (const f of await milOKX("public/funding-rate-history", "limit=100")) {
              const t = Number(f.fundingTime);
              if (t >= start && t < end && marks.has(t)) funds.set(t, Number(f.realizedRate || f.fundingRate) * marks.get(t)[1]);
            }
          } else for (const f of await milMarket("fundingRate", "startTime=" + start + "&endTime=" + (end - 1)))
            funds.set(Math.floor(f.fundingTime / MIL_H) * MIL_H, Number(f.fundingRate) * Number(f.markPrice));
          for (let t = first; t < end; t += 8 * MIL_H) if (t > b.pos.openedTs && !Number.isFinite(funds.get(t))) throw Error("funding pending");
        }
        for (let t = start; t < end && b.pos; t += MIL_H) milExit(b, t, rows.get(t), marks.get(t), funds.get(t) || 0);
      }
      if (saved && start <= end && now - end < 3e5) milEntry(b, end, rows);
    }
    b.nextHour = b.pos ? end : end + MIL_H;
    b.checkedHour = hour;
    b.note = b.pos ? "\uBCF4\uC720 \uC911 \xB7 \uC2DC\uAC04\uBD09 \uB9C8\uAC10 \uC2DC \uC815\uC0B0" : !b.enabled ? "\uC911\uC9C0" : milWindow(id, hour) ? "\uC870\uAC74 \uB300\uAE30" : "\uC9C4\uC785 \uC2DC\uAC04 \uB300\uAE30";
    b.error = "";
    if (b.source) b.note += " \xB7 " + b.source + (b.source === "Kraken" ? " BTC/USD \uBB34\uAE30\uD55C" : " BTCUSDT");
  } catch (e) {
    b.error = String(e.message).slice(0, 90);
    b.note = "\uC2DC\uC138 \uD655\uC778 \uC9C0\uC5F0 \xB7 \uC9C4\uC785 \uBCF4\uB958";
  }
  b.updatedAt = b.lastRunTs = now;
  await writeJSON(milURL(b.id), b);
}
__name(milTick, "milTick");
var worker_default = {
  async fetch(request, env) {
    if (new URL(request.url).pathname === "/arena-v3") return League.handle(request, env);
    try {
      return await handle(request, env);
    } catch (e) {
      return json({ ok: false, error: String(e && e.message || e) }, 500);
    }
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(milTick(VIP_ID).catch(() => console.warn("VIP hourly paper tick deferred")));
    ctx.waitUntil(milTick(V3_ID).catch(() => console.warn("BTC 50000 paper tick deferred")));
    ctx.waitUntil(milTick().catch(() => console.warn("BTC hourly paper tick deferred")));
    if (env?.ARENA_SECRET || env?.ADMIN_KEY) ctx.waitUntil(League.tick(env).catch(() => console.warn("Arena league update deferred")));
    try {
      await runAll("cron");
    } catch (e) {
      try {
        const s = await readServer() || {};
        s.lastCronTs = Date.now();
        s.error = String(e && e.message || e);
        await saveServer(s);
      } catch (_) {
      }
    }
  }
};

// coin.js
import { DurableObject } from "cloudflare:workers";
var N = Number;
var per = /* @__PURE__ */ __name((a, b, c, d, e) => ({ "1d": a, "1w": b, "1m": c, "3m": d, "1y": e }), "per");
var split = /* @__PURE__ */ __name((s, quotes) => {
  const q = quotes.find((x) => s.endsWith(x) && s.length > x.length);
  return q ? [s.slice(0, -q.length), q] : null;
}, "split");
var joined = /* @__PURE__ */ __name((quotes, list, f) => list.flatMap((r) => {
  const [sym, ...v] = f(r);
  const s = split(sym.toUpperCase(), quotes);
  return s ? [[...s, ...v]] : [];
}), "joined");
var U = ["USDT", "USDC"];
var n = per(96, 168, 180, 90, 52);
var kr = /* @__PURE__ */ __name((d) => d.map((t) => {
  const [q, b] = t.market.split("-");
  return [b, q, t.trade_price, t.prev_closing_price, t.high_price, t.low_price, t.acc_trade_price_24h];
}), "kr");
var krBars = /* @__PURE__ */ __name((d) => d.map((k) => [Date.parse(k.candle_date_time_utc + "Z"), k.opening_price, k.high_price, k.low_price, k.trade_price]), "krBars");
var krPath = per("minutes/10?count=144", "minutes/60?count=168", "minutes/240?count=180", "days?count=90", "weeks?count=52");
var bybit = /* @__PURE__ */ __name((cat2) => ({
  host: "https://api.bybit.com",
  quotes: cat2 === "spot" ? U : ["USDT"],
  tickers: `/v5/market/tickers?category=${cat2}`,
  parse: /* @__PURE__ */ __name((d) => joined(cat2 === "spot" ? U : ["USDT"], d.result.list, (r) => [r.symbol, N(r.lastPrice), N(r.prevPrice24h), N(r.highPrice24h), N(r.lowPrice24h), N(r.turnover24h)]), "parse"),
  candles: /* @__PURE__ */ __name((b, q, p) => `/v5/market/kline?category=${cat2}&symbol=${b}${q}&interval=${per("15", "60", "240", "D", "W")[p]}&limit=${n[p]}`, "candles"),
  bars: /* @__PURE__ */ __name((d) => d.result.list.map((k) => [N(k[0]), N(k[1]), N(k[2]), N(k[3]), N(k[4])]), "bars")
}), "bybit");
var okx = /* @__PURE__ */ __name((swap) => ({
  host: "https://www.okx.com",
  quotes: swap ? ["USDT"] : U,
  tickers: `/api/v5/market/tickers?instType=${swap ? "SWAP" : "SPOT"}`,
  // 선물의 volCcy24h 는 코인 수량이라 가격을 곱해 거래대금으로 바꾼다
  parse: /* @__PURE__ */ __name((d) => d.data.flatMap((r) => {
    const [b, q, x] = r.instId.split("-");
    if (!!x !== swap) return [];
    return [[b, q, N(r.last), N(r.open24h), N(r.high24h), N(r.low24h), N(r.volCcy24h) * (swap ? N(r.last) : 1)]];
  }), "parse"),
  candles: /* @__PURE__ */ __name((b, q, p) => `/api/v5/market/candles?instId=${b}-${q}${swap ? "-SWAP" : ""}&bar=${per("15m", "1H", "4H", "1D", "1W")[p]}&limit=${n[p]}`, "candles"),
  bars: /* @__PURE__ */ __name((d) => d.data.map((k) => [N(k[0]), N(k[1]), N(k[2]), N(k[3]), N(k[4])]), "bars")
}), "okx");
var hp = per("15min", "60min", "4hour", "1day", "1week");
var htxBars = /* @__PURE__ */ __name((d) => d.data.map((k) => [k.id * 1e3, k.open, k.high, k.low, k.close]), "htxBars");
var FEEDS = {
  upbit: { host: "https://api.upbit.com", quotes: ["KRW"], tickers: "/v1/ticker/all?quote_currencies=KRW", parse: kr, candles: /* @__PURE__ */ __name((b, q, p) => `/v1/candles/${krPath[p]}&market=${q}-${b}`, "candles"), bars: krBars },
  // 빗썸은 목록 전체를 한 번에 주는 주소가 없어 tickers 뒤에 markets 를 붙여 부른다
  bithumb: { host: "https://api.bithumb.com", quotes: ["KRW"], tickers: "/v1/ticker?markets=", parse: kr, candles: /* @__PURE__ */ __name((b, q, p) => `/v1/candles/${krPath[p]}&market=${q}-${b}`, "candles"), bars: krBars },
  binance: {
    host: "https://data-api.binance.vision",
    quotes: ["USDT", "USDC", "BTC"],
    tickers: "/api/v3/ticker/24hr?type=MINI",
    parse: /* @__PURE__ */ __name((d) => joined(["USDT", "USDC", "BTC"], d.filter((r) => r.count > 0), (r) => [r.symbol, N(r.lastPrice), N(r.openPrice), N(r.highPrice), N(r.lowPrice), N(r.quoteVolume)]), "parse"),
    candles: /* @__PURE__ */ __name((b, q, p) => `/api/v3/klines?symbol=${encodeURIComponent(b + q)}&interval=${per("15m", "1h", "4h", "1d", "1w")[p]}&limit=${n[p]}`, "candles"),
    bars: /* @__PURE__ */ __name((d) => d.map((k) => [k[0], N(k[1]), N(k[2]), N(k[3]), N(k[4])]), "bars")
  },
  bybit: bybit("spot"),
  bybitf: bybit("linear"),
  bitfinex: {
    host: "https://api-pub.bitfinex.com",
    quotes: ["USD"],
    proxy: true,
    tickers: "/v2/tickers?symbols=ALL",
    parse: /* @__PURE__ */ __name((d) => d.flatMap((r) => {
      if (r[0][0] !== "t" || r[0].startsWith("tTEST") || !r[0].endsWith("USD")) return [];
      const b = r[0].slice(1, -3).replace(/:$/, "");
      return [[{ UST: "USDT", UDC: "USDC" }[b] ?? b, "USD", r[7], r[7] - r[5], r[9], r[10], r[8] * r[7]]];
    }), "parse"),
    candles: /* @__PURE__ */ __name((b, _q, p) => {
      const s = { USDT: "UST", USDC: "UDC" }[b] ?? b;
      return `/v2/candles/trade:${per("15m", "1h", "6h", "1D", "1W")[p]}:t${s}${s.length > 3 ? ":" : ""}USD/hist?limit=${per(96, 168, 120, 90, 52)[p]}`;
    }, "candles"),
    bars: /* @__PURE__ */ __name((d) => d.map((k) => [k[0], k[1], k[3], k[4], k[2]]), "bars")
  },
  coinbase: {
    host: "https://api.exchange.coinbase.com",
    quotes: ["USD"],
    tickers: "/products/stats",
    parse: /* @__PURE__ */ __name((d) => Object.entries(d).flatMap(([id, v]) => {
      const s = v.stats_24hour;
      return id.endsWith("-USD") && s ? [[id.slice(0, -4), "USD", N(s.last), N(s.open), N(s.high), N(s.low), N(s.volume) * N(s.last)]] : [];
    }), "parse"),
    candles: /* @__PURE__ */ __name(() => "", "candles"),
    // 한 번에 300개까지라 market.ts 에서 나눠 받는다
    bars: /* @__PURE__ */ __name((d) => d.map((k) => [k[0] * 1e3, k[3], k[2], k[1], k[4]]), "bars")
  },
  coinone: {
    host: "https://api.coinone.co.kr",
    quotes: ["KRW"],
    proxy: true,
    tickers: "/public/v2/ticker_new/KRW",
    parse: /* @__PURE__ */ __name((d) => d.tickers.map((r) => [r.target_currency.toUpperCase(), "KRW", N(r.last), N(r.first), N(r.high), N(r.low), N(r.quote_volume)]), "parse"),
    candles: /* @__PURE__ */ __name((b, q, p) => `/public/v2/chart/${q}/${b}?interval=${per("15m", "1h", "4h", "1d", "1w")[p]}&size=${n[p]}`, "candles"),
    bars: /* @__PURE__ */ __name((d) => d.chart.map((k) => [k.timestamp, N(k.open), N(k.high), N(k.low), N(k.close)]), "bars")
  },
  digitalx: {
    host: "https://api.korbit.co.kr",
    quotes: ["KRW"],
    proxy: true,
    tickers: "/v2/tickers",
    parse: /* @__PURE__ */ __name((d) => d.data.filter((r) => r.symbol.endsWith("_krw")).map((r) => [r.symbol.slice(0, -4).toUpperCase(), "KRW", N(r.close), N(r.prevClose), N(r.high), N(r.low), N(r.quoteVolume)]), "parse"),
    candles: /* @__PURE__ */ __name((b, q, p) => `/v2/candles?symbol=${b.toLowerCase()}_${q.toLowerCase()}&interval=${per("15", "60", "240", "1D", "1W")[p]}&limit=${n[p]}`, "candles"),
    bars: /* @__PURE__ */ __name((d) => d.data.map((k) => [k.timestamp, N(k.open), N(k.high), N(k.low), N(k.close)]), "bars")
  },
  htx: {
    host: "https://api.htx.com",
    quotes: U,
    tickers: "/market/tickers",
    parse: /* @__PURE__ */ __name((d) => joined(U, d.data, (r) => [r.symbol, r.close, r.open, r.high, r.low, r.vol]), "parse"),
    candles: /* @__PURE__ */ __name((b, q, p) => `/market/history/kline?period=${hp[p]}&size=${n[p]}&symbol=${(b + q).toLowerCase()}`, "candles"),
    bars: htxBars
  },
  htxf: {
    host: "https://api.hbdm.com",
    quotes: ["USDT"],
    tickers: "/linear-swap-ex/market/detail/batch_merged?business_type=swap",
    parse: /* @__PURE__ */ __name((d) => d.ticks.flatMap((r) => {
      const [b, q] = r.contract_code.split("-");
      return [[b, q, N(r.close), N(r.open), N(r.high), N(r.low), N(r.trade_turnover)]];
    }), "parse"),
    candles: /* @__PURE__ */ __name((b, q, p) => `/linear-swap-ex/market/history/kline?contract_code=${b}-${q}&period=${hp[p]}&size=${n[p]}`, "candles"),
    bars: htxBars
  },
  okx: okx(false),
  okxf: okx(true),
  kucoin: {
    host: "https://api.kucoin.com",
    quotes: U,
    proxy: true,
    tickers: "/api/v1/market/allTickers",
    parse: /* @__PURE__ */ __name((d) => d.data.ticker.map((r) => {
      const [b, q] = r.symbol.split("-");
      return [b, q, N(r.last), N(r.last) - N(r.changePrice), N(r.high), N(r.low), N(r.volValue)];
    }), "parse"),
    candles: /* @__PURE__ */ __name((b, q, p) => {
      const now = Math.floor(Date.now() / 3e5) * 300, sec = per(900, 3600, 14400, 86400, 604800)[p] * n[p];
      return `/api/v1/market/candles?type=${per("15min", "1hour", "4hour", "1day", "1week")[p]}&symbol=${b}-${q}&startAt=${now - sec}&endAt=${now + 300}`;
    }, "candles"),
    bars: /* @__PURE__ */ __name((d) => d.data.map((k) => [N(k[0]) * 1e3, N(k[1]), N(k[3]), N(k[4]), N(k[2])]), "bars")
  },
  gate: {
    host: "https://api.gateio.ws",
    quotes: U,
    tickers: "/api/v4/spot/tickers",
    parse: /* @__PURE__ */ __name((d) => d.map((r) => {
      const i = r.currency_pair.lastIndexOf("_"), c = N(r.last);
      return [r.currency_pair.slice(0, i), r.currency_pair.slice(i + 1), c, c / (1 + N(r.change_percentage) / 100), N(r.high_24h), N(r.low_24h), N(r.quote_volume)];
    }), "parse"),
    candles: /* @__PURE__ */ __name((b, q, p) => `/api/v4/spot/candlesticks?currency_pair=${b}_${q}&interval=${per("15m", "1h", "4h", "1d", "7d")[p]}&limit=${n[p]}`, "candles"),
    bars: /* @__PURE__ */ __name((d) => d.map((k) => [N(k[0]) * 1e3, N(k[5]), N(k[3]), N(k[4]), N(k[2])]), "bars")
  },
  mexc: {
    host: "https://api.mexc.com",
    quotes: U,
    proxy: true,
    tickers: "/api/v3/ticker/24hr",
    parse: /* @__PURE__ */ __name((d) => joined(U, d, (r) => [r.symbol, N(r.lastPrice), N(r.openPrice), N(r.highPrice), N(r.lowPrice), N(r.quoteVolume)]), "parse"),
    candles: /* @__PURE__ */ __name((b, q, p) => `/api/v3/klines?symbol=${b}${q}&interval=${per("15m", "60m", "4h", "1d", "1W")[p]}&limit=${n[p]}`, "candles"),
    bars: /* @__PURE__ */ __name((d) => d.map((k) => [k[0], N(k[1]), N(k[2]), N(k[3]), N(k[4])]), "bars")
  },
  bitget: {
    host: "https://api.bitget.com",
    quotes: U,
    tickers: "/api/v2/spot/market/tickers",
    // 주식 토큰(RNVDA 등)은 실제 주식시장 거래대금이 섞여 온다. 비트코인의 10%를 넘는 R… 종목의 거래대금은 쓰지 않는다
    parse: /* @__PURE__ */ __name((d) => {
      const btc = N(d.data.find((r) => r.symbol === "BTCUSDT")?.usdtVolume) || Infinity;
      return joined(U, d.data, (r) => [r.symbol, N(r.lastPr), N(r.open), N(r.high24h), N(r.low24h), r.symbol[0] === "R" && N(r.usdtVolume) > btc / 10 ? 0 : N(r.usdtVolume)]);
    }, "parse"),
    candles: /* @__PURE__ */ __name((b, q, p) => `/api/v2/spot/market/candles?symbol=${b}${q}&granularity=${per("15min", "1h", "4h", "1day", "1week")[p]}&limit=${n[p]}`, "candles"),
    bars: /* @__PURE__ */ __name((d) => d.data.map((k) => [N(k[0]), N(k[1]), N(k[2]), N(k[3]), N(k[4])]), "bars")
  }
};
var nf = /* @__PURE__ */ __name((min, max) => new Intl.NumberFormat("ko-KR", { minimumFractionDigits: min, maximumFractionDigits: max }), "nf");
var F = Array.from({ length: 13 }, (_, i) => nf(0, i));
var F2 = nf(2, 2);
function price(p, quote) {
  const a = Math.abs(p);
  if (!a) return "0";
  if (quote === "KRW") return F[a >= 1e3 ? 0 : a >= 100 ? 1 : a >= 1 ? 2 : a >= 0.01 ? 4 : 8].format(p);
  if (quote === "BTC") return F[8].format(p);
  if (a >= 1e3) return F2.format(p);
  if (a >= 1) return F[4].format(p);
  return F[Math.min(12, 4 - Math.floor(Math.log10(a)))].format(p);
}
__name(price, "price");
var enc = new TextEncoder();
var b64 = /* @__PURE__ */ __name((b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""), "b64");
var unb64 = /* @__PURE__ */ __name((s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)), "unb64");
var cat = /* @__PURE__ */ __name((...a) => {
  const o = new Uint8Array(a.reduce((n2, x) => n2 + x.length, 0));
  let i = 0;
  for (const x of a) o.set(x, i), i += x.length;
  return o;
}, "cat");
async function hkdf(salt, ikm, info, len) {
  const k = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, k, len * 8));
}
__name(hkdf, "hkdf");
var EC = { name: "ECDH", namedCurve: "P-256" };
async function encrypt(text, p256dh, auth, fixed) {
  const ua = unb64(p256dh);
  const keys = fixed?.keys ?? await crypto.subtle.generateKey(EC, true, ["deriveBits"]);
  const salt = fixed?.salt ?? crypto.getRandomValues(new Uint8Array(16));
  const me = new Uint8Array(await crypto.subtle.exportKey("raw", keys.publicKey));
  const peer = await crypto.subtle.importKey("raw", ua, EC, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: peer }, keys.privateKey, 256));
  const ikm = await hkdf(unb64(auth), shared, cat(enc.encode("WebPush: info\0"), ua, me), 32);
  const cek = await hkdf(salt, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, enc.encode("Content-Encoding: nonce\0"), 12);
  const key = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const body = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, key, cat(enc.encode(text), new Uint8Array([2]))));
  return cat(salt, new Uint8Array([0, 0, 16, 0, me.length]), me, body);
}
__name(encrypt, "encrypt");
async function newVapid() {
  const k = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  return { pub: b64(await crypto.subtle.exportKey("raw", k.publicKey)), jwk: await crypto.subtle.exportKey("jwk", k.privateKey) };
}
__name(newVapid, "newVapid");
async function vapidHeader(v, endpoint, sub) {
  const part = /* @__PURE__ */ __name((o) => b64(enc.encode(JSON.stringify(o))), "part");
  const head = part({ typ: "JWT", alg: "ES256" }) + "." + part({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1e3) + 12 * 3600, sub });
  const key = await crypto.subtle.importKey("jwk", v.jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  return `vapid t=${head}.${b64(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(head)))}, k=${v.pub}`;
}
__name(vapidHeader, "vapidHeader");
function goodEndpoint(s) {
  if (typeof s !== "string" || s.length > 1e3) return false;
  try {
    const u = new URL(s);
    return u.protocol === "https:" && !u.port && (["web.push.apple.com", "fcm.googleapis.com", "updates.push.services.mozilla.com"].includes(u.hostname) || /\.(push\.apple\.com|notify\.windows\.com)$/.test(u.hostname));
  } catch {
    return false;
  }
}
__name(goodEndpoint, "goodEndpoint");
var SITE = "https://quant-lounge-kr.github.io";
var EVERY = 2e4;
var MAX = { alerts: 50, devices: 2e3 };
var EX = {
  upbit: "\uC5C5\uBE44\uD2B8",
  bithumb: "\uBE57\uC378",
  binance: "\uBC14\uC774\uB0B8\uC2A4",
  bybit: "\uBC14\uC774\uBE44\uD2B8",
  bybitf: "\uBC14\uC774\uBE44\uD2B8 \uC120\uBB3C",
  bitfinex: "\uBE44\uD2B8\uD30C\uC774\uB125\uC2A4",
  coinbase: "\uCF54\uC778\uBCA0\uC774\uC2A4",
  coinone: "\uCF54\uC778\uC6D0",
  digitalx: "\uB514\uC9C0\uD138\uC5D1\uC2A4",
  htx: "HTX",
  htxf: "HTX \uC120\uBB3C",
  okx: "OKX",
  okxf: "OKX \uC120\uBB3C",
  kucoin: "\uCFE0\uCF54\uC778",
  gate: "Gate",
  mexc: "MEXC",
  bitget: "\uBE44\uD2B8\uAC9F"
};
var UA2 = { "User-Agent": "Mozilla/5.0 (compatible; coin-prices)", Accept: "application/json" };
async function getText(url) {
  const r = await fetch(url, { headers: UA2, signal: AbortSignal.timeout(9e3) });
  if (!r.ok) throw new Error(`HTTP ${r.status} ${(await r.text()).replace(/<[^>]*>|\s+/g, " ").trim().slice(0, 80)}`);
  return r.text();
}
__name(getText, "getText");
var ALT = { binance: ["https://api.binance.com", "https://api-gcp.binance.com"], bybit: ["https://api.bytick.com"], bybitf: ["https://api.bytick.com"] };
async function getFrom(ex, path) {
  let err;
  for (const h of [FEEDS[ex].host, ...ALT[ex] ?? []]) {
    try {
      return await getText(h + path);
    } catch (e) {
      err ??= e;
    }
  }
  throw err;
}
__name(getFrom, "getFrom");
var relayed = /* @__PURE__ */ __name((ex) => !!FEEDS[ex]?.proxy || ex === "bybit" || ex === "bybitf", "relayed");
var mem = /* @__PURE__ */ new Map();
function relay(ex, path, load) {
  const live = path === FEEDS[ex].tickers, id = ex + path, hit = mem.get(id);
  if (hit && Date.now() - hit.at < (live ? 8e3 : 6e4)) return hit.body;
  const body = load(ex, path);
  mem.set(id, { at: Date.now(), body });
  body.catch(() => mem.delete(id));
  if (mem.size > 200) {
    for (const [k, v] of mem) if (Date.now() - v.at > 6e4) mem.delete(k);
  }
  return body;
}
__name(relay, "relay");
async function survey() {
  const out = {};
  await Promise.all(Object.keys(FEEDS).map(async (ex) => {
    try {
      const f = FEEDS[ex], n2 = f.parse(JSON.parse(await getFrom(ex, f.tickers + (ex === "bithumb" ? "KRW-BTC" : "")))).length;
      out[ex] = "ok " + n2;
    } catch (e) {
      out[ex] = String(e).slice(0, 120);
    }
  }));
  return out;
}
__name(survey, "survey");
var seen = null;
var worker_default2 = {
  async fetch(req, env) {
    const origin = req.headers.get("Origin") ?? "";
    const cors = {
      "Access-Control-Allow-Origin": origin === SITE || /^http:\/\/localhost(:\d+)?$/.test(origin) ? origin : SITE,
      "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Max-Age": "86400",
      Vary: "Origin",
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff"
    };
    const out = /* @__PURE__ */ __name((d, status = 200) => new Response(typeof d === "string" ? d : JSON.stringify(d), { status, headers: cors }), "out");
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    const u = new URL(req.url), [, a, b] = u.pathname.replace(/^\/coin/, "").split("/");
    const watch = env.WATCH.get(env.WATCH.idFromName("all"), { locationHint: "apac" });
    const load = /* @__PURE__ */ __name((ex, path) => watch.relay(ex, path), "load");
    try {
      if (req.method === "GET" && a === "t" && relayed(b)) return out(await relay(b, FEEDS[b].tickers, load));
      if (req.method === "GET" && a === "c" && relayed(b)) {
        const base = u.searchParams.get("b") ?? "", quote = u.searchParams.get("q") ?? "", p = u.searchParams.get("p") ?? "";
        if (!/^[A-Z0-9._]{1,20}$/i.test(base) || !FEEDS[b].quotes.includes(quote) || !["1d", "1w", "1m", "3m", "1y"].includes(p)) return out({ error: "bad request" }, 400);
        return out(await relay(b, FEEDS[b].candles(base, quote, p), load));
      }
      if (req.method === "GET" && a === "check") {
        if (!seen || Date.now() - seen.at > 1e4) seen = { at: Date.now(), body: Promise.all([watch.survey(), survey()]).then(([asia, edge]) => ({ colo: req.cf?.colo, asia, edge })) };
        return out(await seen.body);
      }
      if (req.method === "GET" && a === "key") return out({ key: await watch.publicKey() });
      if (req.method === "GET" && !a) return out({ ok: true, ...await watch.health() });
      if (req.method === "POST" && ["sync", "off", "test"].includes(a)) {
        if (origin && cors["Access-Control-Allow-Origin"] !== origin) return out({ error: "origin" }, 403);
        const text = await req.text();
        if (text.length > 32e3) return out({ error: "too large" }, 413);
        let d;
        try {
          d = JSON.parse(text);
        } catch {
          return out({ error: "bad request" }, 400);
        }
        if (!goodEndpoint(d?.sub?.endpoint)) return out({ error: "endpoint" }, 400);
        const r = a === "sync" ? await watch.sync(d) : a === "off" ? await watch.off(d.sub.endpoint) : await watch.test(d.sub.endpoint);
        return out(r, "error" in r ? 400 : 200);
      }
      return out({ error: "not found" }, 404);
    } catch (e) {
      console.warn(a, b, String(e));
      return out({ error: "upstream" }, 502);
    }
  },
  // 알람이 어떤 이유로든 끊겼을 때 되살리는 안전줄
  async scheduled(_, env) {
    await env.WATCH.get(env.WATCH.idFromName("all"), { locationHint: "apac" }).wake();
  }
};
var Watch = class extends DurableObject {
  static {
    __name(this, "Watch");
  }
  sql = this.ctx.storage.sql;
  hist = [];
  good = /* @__PURE__ */ new Map();
  bithumb = { at: 0, codes: /* @__PURE__ */ new Set() };
  constructor(ctx, env) {
    super(ctx, env);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v TEXT);
      CREATE TABLE IF NOT EXISTS dev(endpoint TEXT PRIMARY KEY, p256dh TEXT, auth TEXT, surge INTEGER, seen INTEGER);
      CREATE TABLE IF NOT EXISTS al(id TEXT, endpoint TEXT, key TEXT, dir TEXT, price REAL, every INTEGER, active INTEGER, last INTEGER, rev INTEGER, PRIMARY KEY(endpoint, id));
      CREATE INDEX IF NOT EXISTS al_active ON al(active);
      CREATE TABLE IF NOT EXISTS told(endpoint TEXT, key TEXT, at INTEGER, PRIMARY KEY(endpoint, key));`);
  }
  async survey() {
    const where = await getText("https://www.cloudflare.com/cdn-cgi/trace").then((t) => /colo=(\w+)/.exec(t)?.[1] ?? "").catch(() => "");
    return { where, ...await survey() };
  }
  /** 원본 목록은 1MB 안팎이라 필요한 값만 추려서 돌려준다 */
  async relay(ex, path) {
    const f = FEEDS[ex], again = /* @__PURE__ */ __name(() => new Promise((r) => setTimeout(r, 900)).then(() => getFrom(ex, path)), "again");
    try {
      const d = JSON.parse(await getFrom(ex, path).catch(again).catch(again));
      const text = JSON.stringify(path === f.tickers ? f.parse(d).filter((r) => f.quotes.includes(r[1]) && r[2] > 0) : f.bars(d));
      this.good.set(ex + path, { at: Date.now(), text });
      if (this.good.size > 150) this.good.delete(this.good.keys().next().value);
      return text;
    } catch (e) {
      const old = this.good.get(ex + path);
      if (old && Date.now() - old.at < (path === f.tickers ? 6e4 : 6e5)) return old.text;
      throw e;
    }
  }
  /** 서명 열쇠는 처음 한 번 여기서 만들고 밖으로 내보내지 않는다 */
  async vapid() {
    const get = /* @__PURE__ */ __name(() => this.sql.exec("SELECT v FROM meta WHERE k='vapid'").toArray()[0]?.v, "get");
    if (!get()) {
      const v = JSON.stringify(await newVapid());
      this.sql.exec("INSERT OR IGNORE INTO meta VALUES('vapid', ?)", v);
    }
    return JSON.parse(get());
  }
  async publicKey() {
    return (await this.vapid()).pub;
  }
  health() {
    const last = this.sql.exec("SELECT v FROM meta WHERE k='last'").toArray()[0]?.v;
    return { last: last ? JSON.parse(last) : null };
  }
  async sync(d) {
    const { endpoint, keys } = d.sub;
    if (!/^[\w-]{80,100}$/.test(keys?.p256dh ?? "") || !/^[\w-]{16,32}$/.test(keys?.auth ?? "")) return { error: "keys" };
    const known = this.sql.exec("SELECT 1 FROM dev WHERE endpoint=?", endpoint).toArray().length;
    if (!known && this.sql.exec("SELECT count(*) n FROM dev").one().n >= MAX.devices) return { error: "full" };
    const list = (Array.isArray(d.alerts) ? d.alerts : []).filter((a) => {
      const [ex, base, quote] = String(a?.key).split("|");
      return typeof a?.id === "string" && a.id.length <= 40 && FEEDS[ex]?.quotes.includes(quote) && base.length > 0 && base.length <= 30 && Number.isFinite(a.price) && a.price > 0 && (a.dir === "up" || a.dir === "down");
    }).slice(0, MAX.alerts);
    const old = new Map(this.sql.exec("SELECT * FROM al WHERE endpoint=?", endpoint).toArray().map((r) => [r.id, r]));
    this.ctx.storage.transactionSync(() => {
      this.sql.exec("INSERT OR REPLACE INTO dev VALUES(?,?,?,?,?)", endpoint, keys.p256dh, keys.auth, [3, 5, 10].includes(d.surge) ? d.surge : 0, Date.now());
      this.sql.exec("DELETE FROM al WHERE endpoint=?", endpoint);
      for (const a of list) {
        const o = old.get(a.id), rev = Number(a.rev) || 0, last = Number(a.lastAt) || 0;
        const same = o && o.rev === rev;
        this.sql.exec(
          "INSERT OR REPLACE INTO al VALUES(?,?,?,?,?,?,?,?,?)",
          a.id,
          endpoint,
          a.key,
          a.dir,
          a.price,
          [0, 1, 5, 60].includes(a.every) ? a.every : 0,
          a.on && (!same || o.active) ? 1 : 0,
          same ? Math.max(o.last, last) : last,
          rev
        );
      }
    });
    await this.wake();
    return { alerts: this.sql.exec("SELECT * FROM al WHERE endpoint=?", endpoint).toArray().map((r) => ({ id: r.id, on: !!r.active, lastAt: r.last, rev: r.rev })) };
  }
  off(endpoint) {
    for (const t of ["dev", "al", "told"]) this.sql.exec(`DELETE FROM ${t} WHERE endpoint=?`, endpoint);
    return { ok: true };
  }
  async test(endpoint) {
    const dev = this.sql.exec("SELECT * FROM dev WHERE endpoint=?", endpoint).toArray()[0];
    if (!dev) return { error: "unknown" };
    const at = this.sql.exec("SELECT at FROM told WHERE endpoint=? AND key='test'", endpoint).toArray()[0]?.at ?? 0;
    if (Date.now() - at < 1e4) return { error: "wait" };
    this.sql.exec("INSERT OR REPLACE INTO told VALUES(?, 'test', ?)", endpoint, Date.now());
    return await this.send(dev, "\uC54C\uB9BC\uC774 \uC900\uBE44\uB410\uC5B4\uC694", "\uC774\uC81C \uD3F0\uC744 \uC7A0\uAC00\uB3C4 \uC774\uB807\uAC8C \uC54C\uB824 \uB4DC\uB824\uC694.", "test") === "ok" ? { ok: true } : { error: "push" };
  }
  busy() {
    return this.sql.exec("SELECT 1 FROM al WHERE active=1 LIMIT 1").toArray().length > 0 || this.sql.exec("SELECT 1 FROM dev WHERE surge>0 LIMIT 1").toArray().length > 0;
  }
  async wake() {
    if (!this.busy()) return;
    const at = await this.ctx.storage.getAlarm();
    if (at == null || at < Date.now() - 6e4) await this.ctx.storage.setAlarm(Date.now() + 500);
  }
  async alarm() {
    if (this.busy()) await this.ctx.storage.setAlarm(Date.now() + EVERY);
    await this.check();
  }
  async load(ex, keys) {
    const f = FEEDS[ex];
    let path = f.tickers;
    if (ex === "bithumb") {
      if (Date.now() - this.bithumb.at > 36e5) {
        const m = JSON.parse(await getText(f.host + "/v1/market/all"));
        this.bithumb = { at: Date.now(), codes: new Set(m.map((x) => x.market)) };
      }
      const want = [...new Set(keys.map((k) => "KRW-" + k.split("|")[1]))].filter((c) => this.bithumb.codes.has(c)).slice(0, 100);
      if (!want.length) return [];
      path += want.join(",");
    }
    return f.parse(JSON.parse(await getFrom(ex, path)));
  }
  async check() {
    const alerts = this.sql.exec("SELECT * FROM al WHERE active=1").toArray();
    const surge = this.sql.exec("SELECT * FROM dev WHERE surge>0").toArray();
    const need = new Set(alerts.map((a) => a.key.split("|")[0]));
    if (surge.length) need.add("upbit");
    const px = /* @__PURE__ */ new Map(), bad = [];
    await Promise.all([...need].map(async (ex) => {
      try {
        for (const r of await this.load(ex, alerts.filter((a) => a.key.startsWith(ex + "|")).map((a) => a.key))) if (r[2] > 0) px.set(`${ex}|${r[0]}|${r[1]}`, r[2]);
      } catch (e) {
        bad.push(`${ex}: ${String(e).slice(0, 60)}`);
      }
    }));
    const now = Date.now();
    this.sql.exec("INSERT OR REPLACE INTO meta VALUES('last', ?)", JSON.stringify({ at: now, exchanges: [...need], failed: bad }));
    const jobs = [];
    for (const a of alerts) {
      const p = px.get(a.key);
      if (!p || !(a.dir === "up" ? p >= a.price : p <= a.price) || a.last && now - a.last < a.every * 6e4) continue;
      const [ex, base, quote] = a.key.split("|");
      jobs.push({
        endpoint: a.endpoint,
        tag: a.id,
        title: `${base} ${price(p, quote)} ${quote}`,
        body: `${EX[ex]} \xB7 ${price(a.price, quote)} ${a.dir === "up" ? "\uC774\uC0C1" : "\uC774\uD558"} \uB3C4\uB2EC`,
        done: /* @__PURE__ */ __name(() => this.sql.exec("UPDATE al SET last=?, active=? WHERE endpoint=? AND id=? AND rev=?", now, a.every > 0 ? 1 : 0, a.endpoint, a.id, a.rev), "done")
      });
    }
    if (surge.length) jobs.push(...this.surge(surge, px, now));
    await Promise.all(jobs.slice(0, 25).map(async (j) => {
      const dev = this.sql.exec("SELECT * FROM dev WHERE endpoint=?", j.endpoint).toArray()[0];
      if (!dev) return;
      const r = await this.send(dev, j.title, j.body, j.tag);
      if (r === "gone") this.off(j.endpoint);
      else if (r === "ok") j.done();
    }));
  }
  /** 업비트 급등: 최근 5분 최저가보다 몇 % 올랐는지, 같은 코인은 30분에 한 번 */
  surge(devs, px, now) {
    const cur = new Map([...px].filter(([k]) => k.startsWith("upbit|")));
    if (!cur.size) return [];
    this.hist = [...this.hist.filter((h) => now - h.at < 5.2 * 6e4), { at: now, p: cur }];
    const rise = [...cur].map(([k, p]) => ({ k, r: (p / Math.min(...this.hist.map((h) => h.p.get(k) ?? Infinity)) - 1) * 100 })).filter((x) => x.r >= 3).sort((a, b) => b.r - a.r);
    this.sql.exec("DELETE FROM told WHERE at < ?", now - 30 * 6e4);
    return devs.flatMap((d) => {
      const told = new Set(this.sql.exec("SELECT key FROM told WHERE endpoint=?", d.endpoint).toArray().map((x) => x.key));
      const up = rise.filter((x) => x.r >= d.surge && !told.has(x.k));
      if (!up.length) return [];
      return [{
        endpoint: d.endpoint,
        tag: "surge",
        title: "\uC5C5\uBE44\uD2B8 \uAE09\uB4F1",
        body: up.slice(0, 4).map((x) => `${x.k.split("|")[1]} +${x.r.toFixed(1)}%`).join(", ") + " \xB7 \uCD5C\uADFC 5\uBD84",
        done: /* @__PURE__ */ __name(() => up.forEach((x) => this.sql.exec("INSERT OR REPLACE INTO told VALUES(?,?,?)", d.endpoint, x.k, now)), "done")
      }];
    });
  }
  async send(d, title, body, tag) {
    try {
      const r = await fetch(d.endpoint, {
        method: "POST",
        signal: AbortSignal.timeout(9e3),
        headers: { TTL: "600", Urgency: "high", "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", Authorization: await vapidHeader(await this.vapid(), d.endpoint, SITE + "/coin/") },
        body: await encrypt(JSON.stringify({ title, body, tag }), d.p256dh, d.auth)
      });
      if (r.ok) return "ok";
      console.warn("push", r.status, (await r.text()).slice(0, 120));
      return r.status === 404 || r.status === 410 ? "gone" : "fail";
    } catch (e) {
      console.warn("push", String(e));
      return "fail";
    }
  }
};

// entry.js
var COIN = true;
var entry_default = {
  fetch(request, env, ctx) {
    if (COIN && new URL(request.url).pathname.startsWith("/coin/")) return worker_default2.fetch(request, env);
    return worker_default.fetch(request, env, ctx);
  },
  async scheduled(event, env, ctx) {
    if (COIN && new Date(event.scheduledTime).getUTCMinutes() % 5 === 0) ctx.waitUntil(worker_default2.scheduled(event, env).catch((e) => console.warn("coin", String(e))));
    return worker_default.scheduled(event, env, ctx);
  }
};
export {
  Watch,
  entry_default as default
};
//# sourceMappingURL=entry.js.map
