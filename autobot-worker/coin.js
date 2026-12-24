// worker.ts
import { DurableObject } from "cloudflare:workers";

// ../coin/src/feeds.ts
var N = Number;
var per = (a, b, c, d, e) => ({ "1d": a, "1w": b, "1m": c, "3m": d, "1y": e });
var split = (s, quotes) => {
  const q = quotes.find((x) => s.endsWith(x) && s.length > x.length);
  return q ? [s.slice(0, -q.length), q] : null;
};
var joined = (quotes, list, f) => list.flatMap((r) => {
  const [sym, ...v] = f(r);
  const s = split(sym.toUpperCase(), quotes);
  return s ? [[...s, ...v]] : [];
});
var U = ["USDT", "USDC"];
var n = per(96, 168, 180, 90, 52);
var kr = (d) => d.map((t) => {
  const [q, b] = t.market.split("-");
  return [b, q, t.trade_price, t.prev_closing_price, t.high_price, t.low_price, t.acc_trade_price_24h];
});
var krBars = (d) => d.map((k) => [Date.parse(k.candle_date_time_utc + "Z"), k.opening_price, k.high_price, k.low_price, k.trade_price]);
var krPath = per("minutes/10?count=144", "minutes/60?count=168", "minutes/240?count=180", "days?count=90", "weeks?count=52");
var bybit = (cat2) => ({
  host: "https://api.bybit.com",
  quotes: cat2 === "spot" ? U : ["USDT"],
  tickers: `/v5/market/tickers?category=${cat2}`,
  parse: (d) => joined(cat2 === "spot" ? U : ["USDT"], d.result.list, (r) => [r.symbol, N(r.lastPrice), N(r.prevPrice24h), N(r.highPrice24h), N(r.lowPrice24h), N(r.turnover24h)]),
  candles: (b, q, p) => `/v5/market/kline?category=${cat2}&symbol=${b}${q}&interval=${per("15", "60", "240", "D", "W")[p]}&limit=${n[p]}`,
  bars: (d) => d.result.list.map((k) => [N(k[0]), N(k[1]), N(k[2]), N(k[3]), N(k[4])])
});
var okx = (swap) => ({
  host: "https://www.okx.com",
  quotes: swap ? ["USDT"] : U,
  tickers: `/api/v5/market/tickers?instType=${swap ? "SWAP" : "SPOT"}`,
  // 선물의 volCcy24h 는 코인 수량이라 가격을 곱해 거래대금으로 바꾼다
  parse: (d) => d.data.flatMap((r) => {
    const [b, q, x] = r.instId.split("-");
    if (!!x !== swap) return [];
    return [[b, q, N(r.last), N(r.open24h), N(r.high24h), N(r.low24h), N(r.volCcy24h) * (swap ? N(r.last) : 1)]];
  }),
  candles: (b, q, p) => `/api/v5/market/candles?instId=${b}-${q}${swap ? "-SWAP" : ""}&bar=${per("15m", "1H", "4H", "1D", "1W")[p]}&limit=${n[p]}`,
  bars: (d) => d.data.map((k) => [N(k[0]), N(k[1]), N(k[2]), N(k[3]), N(k[4])])
});
var hp = per("15min", "60min", "4hour", "1day", "1week");
var htxBars = (d) => d.data.map((k) => [k.id * 1e3, k.open, k.high, k.low, k.close]);
var FEEDS = {
  upbit: { host: "https://api.upbit.com", quotes: ["KRW"], tickers: "/v1/ticker/all?quote_currencies=KRW", parse: kr, candles: (b, q, p) => `/v1/candles/${krPath[p]}&market=${q}-${b}`, bars: krBars },
  // 빗썸은 목록 전체를 한 번에 주는 주소가 없어 tickers 뒤에 markets 를 붙여 부른다
  bithumb: { host: "https://api.bithumb.com", quotes: ["KRW"], tickers: "/v1/ticker?markets=", parse: kr, candles: (b, q, p) => `/v1/candles/${krPath[p]}&market=${q}-${b}`, bars: krBars },
  binance: {
    host: "https://data-api.binance.vision",
    quotes: ["USDT", "USDC", "BTC"],
    tickers: "/api/v3/ticker/24hr?type=MINI",
    parse: (d) => joined(["USDT", "USDC", "BTC"], d.filter((r) => r.count > 0), (r) => [r.symbol, N(r.lastPrice), N(r.openPrice), N(r.highPrice), N(r.lowPrice), N(r.quoteVolume)]),
    candles: (b, q, p) => `/api/v3/klines?symbol=${encodeURIComponent(b + q)}&interval=${per("15m", "1h", "4h", "1d", "1w")[p]}&limit=${n[p]}`,
    bars: (d) => d.map((k) => [k[0], N(k[1]), N(k[2]), N(k[3]), N(k[4])])
  },
  bybit: bybit("spot"),
  bybitf: bybit("linear"),
  bitfinex: {
    host: "https://api-pub.bitfinex.com",
    quotes: ["USD"],
    proxy: true,
    tickers: "/v2/tickers?symbols=ALL",
    parse: (d) => d.flatMap((r) => {
      if (r[0][0] !== "t" || r[0].startsWith("tTEST") || !r[0].endsWith("USD")) return [];
      const b = r[0].slice(1, -3).replace(/:$/, "");
      return [[{ UST: "USDT", UDC: "USDC" }[b] ?? b, "USD", r[7], r[7] - r[5], r[9], r[10], r[8] * r[7]]];
    }),
    candles: (b, _q, p) => {
      const s = { USDT: "UST", USDC: "UDC" }[b] ?? b;
      return `/v2/candles/trade:${per("15m", "1h", "6h", "1D", "1W")[p]}:t${s}${s.length > 3 ? ":" : ""}USD/hist?limit=${per(96, 168, 120, 90, 52)[p]}`;
    },
    bars: (d) => d.map((k) => [k[0], k[1], k[3], k[4], k[2]])
  },
  coinbase: {
    host: "https://api.exchange.coinbase.com",
    quotes: ["USD"],
    tickers: "/products/stats",
    parse: (d) => Object.entries(d).flatMap(([id, v]) => {
      const s = v.stats_24hour;
      return id.endsWith("-USD") && s ? [[id.slice(0, -4), "USD", N(s.last), N(s.open), N(s.high), N(s.low), N(s.volume) * N(s.last)]] : [];
    }),
    candles: () => "",
    // 한 번에 300개까지라 market.ts 에서 나눠 받는다
    bars: (d) => d.map((k) => [k[0] * 1e3, k[3], k[2], k[1], k[4]])
  },
  coinone: {
    host: "https://api.coinone.co.kr",
    quotes: ["KRW"],
    proxy: true,
    tickers: "/public/v2/ticker_new/KRW",
    parse: (d) => d.tickers.map((r) => [r.target_currency.toUpperCase(), "KRW", N(r.last), N(r.first), N(r.high), N(r.low), N(r.quote_volume)]),
    candles: (b, q, p) => `/public/v2/chart/${q}/${b}?interval=${per("15m", "1h", "4h", "1d", "1w")[p]}&size=${n[p]}`,
    bars: (d) => d.chart.map((k) => [k.timestamp, N(k.open), N(k.high), N(k.low), N(k.close)])
  },
  digitalx: {
    host: "https://api.korbit.co.kr",
    quotes: ["KRW"],
    proxy: true,
    tickers: "/v2/tickers",
    parse: (d) => d.data.filter((r) => r.symbol.endsWith("_krw")).map((r) => [r.symbol.slice(0, -4).toUpperCase(), "KRW", N(r.close), N(r.prevClose), N(r.high), N(r.low), N(r.quoteVolume)]),
    candles: (b, q, p) => `/v2/candles?symbol=${b.toLowerCase()}_${q.toLowerCase()}&interval=${per("15", "60", "240", "1D", "1W")[p]}&limit=${n[p]}`,
    bars: (d) => d.data.map((k) => [k.timestamp, N(k.open), N(k.high), N(k.low), N(k.close)])
  },
  htx: {
    host: "https://api.htx.com",
    quotes: U,
    tickers: "/market/tickers",
    parse: (d) => joined(U, d.data, (r) => [r.symbol, r.close, r.open, r.high, r.low, r.vol]),
    candles: (b, q, p) => `/market/history/kline?period=${hp[p]}&size=${n[p]}&symbol=${(b + q).toLowerCase()}`,
    bars: htxBars
  },
  htxf: {
    host: "https://api.hbdm.com",
    quotes: ["USDT"],
    tickers: "/linear-swap-ex/market/detail/batch_merged?business_type=swap",
    parse: (d) => d.ticks.flatMap((r) => {
      const [b, q] = r.contract_code.split("-");
      return [[b, q, N(r.close), N(r.open), N(r.high), N(r.low), N(r.trade_turnover)]];
    }),
    candles: (b, q, p) => `/linear-swap-ex/market/history/kline?contract_code=${b}-${q}&period=${hp[p]}&size=${n[p]}`,
    bars: htxBars
  },
  okx: okx(false),
  okxf: okx(true),
  kucoin: {
    host: "https://api.kucoin.com",
    quotes: U,
    proxy: true,
    tickers: "/api/v1/market/allTickers",
    parse: (d) => d.data.ticker.map((r) => {
      const [b, q] = r.symbol.split("-");
      return [b, q, N(r.last), N(r.last) - N(r.changePrice), N(r.high), N(r.low), N(r.volValue)];
    }),
    candles: (b, q, p) => {
      const now = Math.floor(Date.now() / 3e5) * 300, sec = per(900, 3600, 14400, 86400, 604800)[p] * n[p];
      return `/api/v1/market/candles?type=${per("15min", "1hour", "4hour", "1day", "1week")[p]}&symbol=${b}-${q}&startAt=${now - sec}&endAt=${now + 300}`;
    },
    bars: (d) => d.data.map((k) => [N(k[0]) * 1e3, N(k[1]), N(k[3]), N(k[4]), N(k[2])])
  },
  gate: {
    host: "https://api.gateio.ws",
    quotes: U,
    tickers: "/api/v4/spot/tickers",
    parse: (d) => d.map((r) => {
      const i = r.currency_pair.lastIndexOf("_"), c = N(r.last);
      return [r.currency_pair.slice(0, i), r.currency_pair.slice(i + 1), c, c / (1 + N(r.change_percentage) / 100), N(r.high_24h), N(r.low_24h), N(r.quote_volume)];
    }),
    candles: (b, q, p) => `/api/v4/spot/candlesticks?currency_pair=${b}_${q}&interval=${per("15m", "1h", "4h", "1d", "7d")[p]}&limit=${n[p]}`,
    bars: (d) => d.map((k) => [N(k[0]) * 1e3, N(k[5]), N(k[3]), N(k[4]), N(k[2])])
  },
  mexc: {
    host: "https://api.mexc.com",
    quotes: U,
    proxy: true,
    tickers: "/api/v3/ticker/24hr",
    parse: (d) => joined(U, d, (r) => [r.symbol, N(r.lastPrice), N(r.openPrice), N(r.highPrice), N(r.lowPrice), N(r.quoteVolume)]),
    candles: (b, q, p) => `/api/v3/klines?symbol=${b}${q}&interval=${per("15m", "60m", "4h", "1d", "1W")[p]}&limit=${n[p]}`,
    bars: (d) => d.map((k) => [k[0], N(k[1]), N(k[2]), N(k[3]), N(k[4])])
  },
  bitget: {
    host: "https://api.bitget.com",
    quotes: U,
    tickers: "/api/v2/spot/market/tickers",
    // 주식 토큰(RNVDA 등)은 실제 주식시장 거래대금이 섞여 온다. 비트코인의 10%를 넘는 R… 종목의 거래대금은 쓰지 않는다
    parse: (d) => {
      const btc = N(d.data.find((r) => r.symbol === "BTCUSDT")?.usdtVolume) || Infinity;
      return joined(U, d.data, (r) => [r.symbol, N(r.lastPr), N(r.open), N(r.high24h), N(r.low24h), r.symbol[0] === "R" && N(r.usdtVolume) > btc / 10 ? 0 : N(r.usdtVolume)]);
    },
    candles: (b, q, p) => `/api/v2/spot/market/candles?symbol=${b}${q}&granularity=${per("15min", "1h", "4h", "1day", "1week")[p]}&limit=${n[p]}`,
    bars: (d) => d.data.map((k) => [N(k[0]), N(k[1]), N(k[2]), N(k[3]), N(k[4])])
  }
};

// ../coin/src/fmt.ts
var nf = (min, max) => new Intl.NumberFormat("ko-KR", { minimumFractionDigits: min, maximumFractionDigits: max });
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

// ../coin/src/rule.ts
var KINDS = ["price", "pct", "prem"];
var signed = (n2) => (n2 > 0 ? "+" : "") + Number(n2.toFixed(2)) + "%";
var canPrem = (key) => /^(upbit|bithumb)\|.+\|KRW$/.test(key) && !/\|USD[TC]\|/.test(key);
function goodRule(a) {
  if (!Number.isFinite(a?.price) || a.dir !== "up" && a.dir !== "down") return false;
  if (a.kind === "pct") return a.price !== 0 && Math.abs(a.price) <= 1e3;
  if (a.kind === "prem") return canPrem(String(a.key)) && Math.abs(a.price) <= 50;
  return a.price > 0;
}
function valueOf(a, now, abroad, usdKrw) {
  if (!now) return null;
  if (a.kind === "price") return now.price;
  if (a.kind === "pct") return now.rate * 100;
  if (!abroad || !usdKrw) return null;
  const p = (now.price / (abroad * usdKrw) - 1) * 100;
  return Math.abs(p) > 50 ? null : p;
}
var met = (a, v) => v != null && (a.dir === "up" ? v >= a.price : v <= a.price);
function ruleText(a) {
  const end = a.dir === "up" ? "이상" : "이하", quote = a.key.split("|")[2];
  return a.kind === "price" ? `${price(a.price, quote)} ${quote} ${end}` : `${a.kind === "pct" ? "등락률" : "프리미엄"} ${signed(a.price)} ${end}`;
}
function ringText(a, v, now, ex) {
  const [, base, quote] = a.key.split("|");
  return {
    title: a.kind === "prem" ? `${base} 프리미엄 ${signed(v)}` : a.kind === "pct" ? `${base} ${signed(v)}` : `${base} ${price(now, quote)} ${quote}`,
    body: `${ex} · ${a.kind === "price" ? "" : `지금 ${price(now, quote)} ${quote} · `}${ruleText(a)} 도달`
  };
}

// push.ts
var enc = new TextEncoder();
var b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
var unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
var cat = (...a) => {
  const o = new Uint8Array(a.reduce((n2, x) => n2 + x.length, 0));
  let i = 0;
  for (const x of a) o.set(x, i), i += x.length;
  return o;
};
async function hkdf(salt, ikm, info, len) {
  const k = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, k, len * 8));
}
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
async function newVapid() {
  const k = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  return { pub: b64(await crypto.subtle.exportKey("raw", k.publicKey)), jwk: await crypto.subtle.exportKey("jwk", k.privateKey) };
}
async function vapidHeader(v, endpoint, sub) {
  const part = (o) => b64(enc.encode(JSON.stringify(o)));
  const head = part({ typ: "JWT", alg: "ES256" }) + "." + part({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1e3) + 12 * 3600, sub });
  const key = await crypto.subtle.importKey("jwk", v.jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  return `vapid t=${head}.${b64(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(head)))}, k=${v.pub}`;
}
function goodEndpoint(s) {
  if (typeof s !== "string" || s.length > 1e3) return false;
  try {
    const u = new URL(s);
    return u.protocol === "https:" && !u.port && (["web.push.apple.com", "fcm.googleapis.com", "updates.push.services.mozilla.com"].includes(u.hostname) || /\.(push\.apple\.com|notify\.windows\.com)$/.test(u.hostname));
  } catch {
    return false;
  }
}

// worker.ts
var SITE = "https://quant-lounge-kr.github.io";
var EVERY = 2e4;
var MAX = { alerts: 50, devices: 2e3 };
var EX = {
  upbit: "업비트",
  bithumb: "빗썸",
  binance: "바이낸스",
  bybit: "바이비트",
  bybitf: "바이비트 선물",
  bitfinex: "비트파이넥스",
  coinbase: "코인베이스",
  coinone: "코인원",
  digitalx: "디지털엑스",
  htx: "HTX",
  htxf: "HTX 선물",
  okx: "OKX",
  okxf: "OKX 선물",
  kucoin: "쿠코인",
  gate: "Gate",
  mexc: "MEXC",
  bitget: "비트겟"
};
var UA = { "User-Agent": "Mozilla/5.0 (compatible; coin-prices)", Accept: "application/json" };
async function getText(url) {
  const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(9e3) });
  if (!r.ok) throw new Error(`HTTP ${r.status} ${(await r.text()).replace(/<[^>]*>|\s+/g, " ").trim().slice(0, 80)}`);
  return r.text();
}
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
async function patient(ex, path) {
  for (let i = 0; ; i++) {
    try {
      return await getFrom(ex, path);
    } catch (e) {
      if (i >= 3) throw e;
      await new Promise((r) => setTimeout(r, 700 + i * 700 + Math.random() * 400));
    }
  }
}
var relayed = (ex) => !!FEEDS[ex]?.proxy || ex === "bybit" || ex === "bybitf";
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
var seen = null;
var worker_default = {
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
    const out = (d, status = 200) => new Response(typeof d === "string" ? d : JSON.stringify(d), { status, headers: cors });
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    const u = new URL(req.url), [, a, b] = u.pathname.replace(/^\/coin/, "").split("/");
    const watch = env.WATCH.get(env.WATCH.idFromName("all"), { locationHint: "apac" });
    const load = (ex, path) => watch.relay(ex, path);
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
      if (req.method === "POST" && ["sync", "off", "test", "put", "take"].includes(a)) {
        if (origin && cors["Access-Control-Allow-Origin"] !== origin) return out({ error: "origin" }, 403);
        const text = await req.text();
        if (text.length > (a === "put" ? 12e4 : 32e3)) return out({ error: "too large" }, 413);
        let d;
        try {
          d = JSON.parse(text);
        } catch {
          return out({ error: "bad request" }, 400);
        }
        if (a === "put" || a === "take") {
          if (!/^[0-9a-f]{32}$/.test(d?.id ?? "") || a === "put" && !/^[\w+/=]{16}\.[\w+/=]{20,110000}$/.test(d.data ?? "")) return out({ error: "bad request" }, 400);
          const data = a === "put" ? await watch.put(d.id, d.data) : await watch.take(d.id);
          return data ? out(a === "put" ? { ok: true } : { data }) : out({ error: "none" }, a === "put" ? 503 : 404);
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
  // 5분마다: 끊긴 알람을 되살리고 OKX 가 얼마나 자주 막히는지 잰다
  async scheduled(_, env) {
    await env.WATCH.get(env.WATCH.idFromName("all"), { locationHint: "apac" }).tick();
  }
};
var Watch = class extends DurableObject {
  sql = this.ctx.storage.sql;
  hist = [];
  good = /* @__PURE__ */ new Map();
  /** 거래소별 마지막 성공·확인 시각과 아직 저장하지 않은 횟수 */
  feed = /* @__PURE__ */ new Map();
  last = null;
  saved = Date.now();
  fx = { at: 0, rate: 0 };
  bithumb = { at: 0, codes: /* @__PURE__ */ new Set() };
  constructor(ctx, env) {
    super(ctx, env);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v TEXT);
      CREATE TABLE IF NOT EXISTS dev(endpoint TEXT PRIMARY KEY, p256dh TEXT, auth TEXT, surge INTEGER, seen INTEGER);
      CREATE TABLE IF NOT EXISTS al(id TEXT, endpoint TEXT, key TEXT, dir TEXT, price REAL, every INTEGER, active INTEGER, last INTEGER, rev INTEGER, PRIMARY KEY(endpoint, id));
      CREATE INDEX IF NOT EXISTS al_active ON al(active);
      CREATE TABLE IF NOT EXISTS stat(day TEXT, ex TEXT, n INTEGER, fail INTEGER, gap INTEGER, PRIMARY KEY(day, ex));
      CREATE TABLE IF NOT EXISTS move(id TEXT PRIMARY KEY, data TEXT, until INTEGER);
      CREATE TABLE IF NOT EXISTS told(endpoint TEXT, key TEXT, at INTEGER, PRIMARY KEY(endpoint, key));`);
    if (!this.sql.exec("SELECT 1 FROM pragma_table_info('al') WHERE name='kind'").toArray().length) this.sql.exec("ALTER TABLE al ADD COLUMN kind TEXT NOT NULL DEFAULT 'price'");
    for (const t of ["dev", "al", "told"]) this.sql.exec(`DELETE FROM ${t} WHERE endpoint LIKE 'https://web.push.apple.com/test-%'`);
  }
  async survey() {
    const where = await getText("https://www.cloudflare.com/cdn-cgi/trace").then((t) => /colo=(\w+)/.exec(t)?.[1] ?? "").catch(() => "");
    return { where, ...await survey() };
  }
  /** 원본 목록은 1MB 안팎이라 필요한 값만 추려서 돌려준다 */
  async relay(ex, path) {
    const f = FEEDS[ex];
    try {
      const d = JSON.parse(await patient(ex, path));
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
    const get = () => this.sql.exec("SELECT v FROM meta WHERE k='vapid'").toArray()[0]?.v;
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
    const last = this.last ?? JSON.parse(this.sql.exec("SELECT v FROM meta WHERE k='last'").toArray()[0]?.v ?? "null");
    this.flush();
    return { last, stat: this.sql.exec("SELECT * FROM stat ORDER BY day DESC, ex LIMIT 40").toArray() };
  }
  /** 쓰기 횟수를 아끼려고 기록은 모아서 저장한다 */
  flush() {
    this.saved = Date.now();
    if (this.last) this.sql.exec("INSERT OR REPLACE INTO meta VALUES('last', ?)", JSON.stringify(this.last));
    const day = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
    for (const [ex, f] of this.feed) {
      if (!f.n) continue;
      this.sql.exec("INSERT INTO stat VALUES(?,?,?,?,?) ON CONFLICT(day, ex) DO UPDATE SET n=n+excluded.n, fail=fail+excluded.fail, gap=max(gap, excluded.gap)", day, ex, f.n, f.fail, Math.round(f.gap / 1e3));
      f.n = f.fail = f.gap = 0;
    }
    this.sql.exec("DELETE FROM stat WHERE day < ?", new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10));
  }
  note(ex, ok) {
    const now = Date.now(), f = this.feed.get(ex) ?? { ok: now, seen: now, n: 0, fail: 0, gap: 0 };
    if (now - f.seen > 9e4) f.ok = now;
    f.n++;
    if (!ok) f.fail++;
    f.gap = Math.max(f.gap, now - f.ok);
    if (ok) f.ok = now;
    f.seen = now;
    this.feed.set(ex, f);
  }
  async tick() {
    if (Date.now() - (this.feed.get("okx")?.seen ?? 0) > 24e4) await this.load("okx", []).then(() => this.note("okx", true), () => this.note("okx", false));
    if (Date.now() - this.saved > 24e4) this.flush();
    await this.wake();
  }
  /** 1달러 = ? 원. 앱과 같은 곳에서 3시간마다 받는다 */
  async usdKrw() {
    if (Date.now() - this.fx.at > 3 * 36e5) {
      try {
        const rate = JSON.parse(await getText("https://open.er-api.com/v6/latest/USD")).rates.KRW;
        if (rate > 500) this.fx = { at: Date.now(), rate };
      } catch {
        this.fx.at = Date.now() - 3 * 36e5 + 6e5;
      }
    }
    return this.fx.rate || void 0;
  }
  async sync(d) {
    const { endpoint, keys } = d.sub;
    if (!/^[\w-]{80,100}$/.test(keys?.p256dh ?? "") || !/^[\w-]{16,32}$/.test(keys?.auth ?? "")) return { error: "keys" };
    const known = this.sql.exec("SELECT 1 FROM dev WHERE endpoint=?", endpoint).toArray().length;
    if (!known && this.sql.exec("SELECT count(*) n FROM dev").one().n >= MAX.devices) return { error: "full" };
    const list = (Array.isArray(d.alerts) ? d.alerts : []).filter((a) => {
      const [ex, base, quote] = String(a?.key).split("|");
      if (a && !KINDS.includes(a.kind)) a.kind = "price";
      return typeof a?.id === "string" && a.id.length <= 40 && FEEDS[ex]?.quotes.includes(quote) && base.length > 0 && base.length <= 30 && goodRule(a);
    }).slice(0, MAX.alerts);
    const old = new Map(this.sql.exec("SELECT * FROM al WHERE endpoint=?", endpoint).toArray().map((r) => [r.id, r]));
    this.ctx.storage.transactionSync(() => {
      this.sql.exec("INSERT OR REPLACE INTO dev VALUES(?,?,?,?,?)", endpoint, keys.p256dh, keys.auth, [3, 5, 10].includes(d.surge) ? d.surge : 0, Date.now());
      this.sql.exec("DELETE FROM al WHERE endpoint=?", endpoint);
      for (const a of list) {
        const o = old.get(a.id), rev = Number(a.rev) || 0, last = Number(a.lastAt) || 0;
        const same = o && o.rev === rev;
        this.sql.exec(
          "INSERT OR REPLACE INTO al(id, endpoint, key, dir, price, every, active, last, rev, kind) VALUES(?,?,?,?,?,?,?,?,?,?)",
          a.id,
          endpoint,
          a.key,
          a.dir,
          a.price,
          [0, 1, 5, 60].includes(a.every) ? a.every : 0,
          a.on && (!same || o.active) ? 1 : 0,
          same ? Math.max(o.last, last) : last,
          rev,
          a.kind
        );
      }
    });
    await this.wake();
    return { alerts: this.sql.exec("SELECT * FROM al WHERE endpoint=?", endpoint).toArray().map((r) => ({ id: r.id, on: !!r.active, lastAt: r.last, rev: r.rev })) };
  }
  /** 폰 옮기기: 앱이 잠근 내용을 10분만 맡아 두고, 한 번 꺼내 가면 지운다 */
  put(id, data) {
    this.sql.exec("DELETE FROM move WHERE until < ?", Date.now());
    if (this.sql.exec("SELECT count(*) n FROM move").one().n >= 300) return false;
    this.sql.exec("INSERT OR REPLACE INTO move VALUES(?,?,?)", id, data, Date.now() + 6e5);
    return true;
  }
  take(id) {
    const r = this.sql.exec("SELECT data, until FROM move WHERE id=?", id).toArray()[0];
    this.sql.exec("DELETE FROM move WHERE id=? OR until < ?", id, Date.now());
    return r && r.until > Date.now() ? r.data : null;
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
    return await this.send(dev, "알림이 준비됐어요", "이제 폰을 잠가도 이렇게 알려 드려요.", "test") === "ok" ? { ok: true } : { error: "push" };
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
    return f.parse(JSON.parse(await patient(ex, path)));
  }
  async check() {
    const alerts = this.sql.exec("SELECT * FROM al WHERE active=1").toArray();
    const surge = this.sql.exec("SELECT * FROM dev WHERE surge>0").toArray();
    const need = new Set(alerts.map((a) => a.key.split("|")[0]));
    if (surge.length) need.add("upbit");
    const prem = alerts.some((a) => a.kind === "prem");
    if (prem) need.add("binance");
    const px = /* @__PURE__ */ new Map(), rate = /* @__PURE__ */ new Map(), bad = [];
    await Promise.all([...need].map(async (ex) => {
      try {
        for (const r of await this.load(ex, alerts.filter((a) => a.key.startsWith(ex + "|")).map((a) => a.key))) {
          if (!(r[2] > 0)) continue;
          px.set(`${ex}|${r[0]}|${r[1]}`, r[2]);
          rate.set(`${ex}|${r[0]}|${r[1]}`, r[3] > 0 ? r[2] / r[3] - 1 : 0);
        }
        this.note(ex, true);
      } catch (e) {
        this.note(ex, false);
        bad.push(`${ex}: ${String(e).slice(0, 60)}`);
      }
    }));
    const now = Date.now();
    this.last = { at: now, exchanges: [...need], failed: bad };
    if (now - this.saved > 3e5) this.flush();
    const won = prem ? await this.usdKrw() ?? px.get("upbit|USDT|KRW") : void 0;
    const jobs = [];
    for (const a of alerts) {
      if (a.last && now - a.last < a.every * 6e4) continue;
      const p = px.get(a.key), [ex, base] = a.key.split("|");
      const v = valueOf(a, p ? { price: p, rate: rate.get(a.key) } : void 0, px.get(`binance|${base}|USDT`), won);
      if (!p || v == null || !met(a, v)) continue;
      jobs.push({
        endpoint: a.endpoint,
        tag: a.id,
        ...ringText(a, v, p, EX[ex]),
        done: () => this.sql.exec("UPDATE al SET last=?, active=? WHERE endpoint=? AND id=? AND rev=?", now, a.every > 0 ? 1 : 0, a.endpoint, a.id, a.rev)
      });
    }
    if (surge.length) jobs.push(...this.surge(surge, px, now));
    jobs.push(...this.outage(alerts, surge, need, now));
    await Promise.all(jobs.slice(0, 25).map(async (j) => {
      const dev = this.sql.exec("SELECT * FROM dev WHERE endpoint=?", j.endpoint).toArray()[0];
      if (!dev) return;
      const r = await this.send(dev, j.title, j.body, j.tag);
      if (r === "gone") this.off(j.endpoint);
      else if (r === "ok") j.done();
    }));
  }
  /** 10분 넘게 가격을 못 받는 거래소는 멈췄다고 한 번 알리고, 풀리면 다시 알린다 */
  outage(alerts, surge, need, now) {
    const jobs = [];
    const told = this.sql.exec("SELECT endpoint, key FROM told WHERE key LIKE 'down:%'").toArray();
    for (const ex of /* @__PURE__ */ new Set([...need, ...told.map((t) => t.key.slice(5))])) {
      const uses = new Set(alerts.filter((a) => a.key.startsWith(ex + "|") || ex === "binance" && a.kind === "prem").map((a) => a.endpoint));
      if (ex === "upbit") surge.forEach((d) => uses.add(d.endpoint));
      const knows = new Set(told.filter((t) => t.key === "down:" + ex).map((t) => t.endpoint)), f = this.feed.get(ex);
      const forget = (e) => this.sql.exec("DELETE FROM told WHERE endpoint=? AND key=?", e, "down:" + ex);
      const down = !!f && now - f.ok > Number(this.env.DOWN_MS ?? 6e5), up = !!f && f.ok === f.seen;
      for (const e of uses) {
        if (down && !knows.has(e)) jobs.push({ endpoint: e, tag: "down-" + ex, title: `${EX[ex]} 알림이 잠시 멈췄어요`, body: "거래소에서 가격을 못 받고 있어요. 다시 되면 알려 드릴게요.", done: () => this.sql.exec("INSERT OR REPLACE INTO told VALUES(?,?,?)", e, "down:" + ex, now) });
        if (up && need.has(ex) && knows.has(e)) jobs.push({ endpoint: e, tag: "down-" + ex, title: `${EX[ex]} 알림이 다시 돼요`, body: "가격을 다시 확인하고 있어요.", done: () => forget(e) });
      }
      for (const e of knows) if (!uses.has(e)) forget(e);
    }
    return jobs;
  }
  /** 업비트 급등: 최근 5분 최저가보다 몇 % 올랐는지, 같은 코인은 30분에 한 번 */
  surge(devs, px, now) {
    const cur = new Map([...px].filter(([k]) => k.startsWith("upbit|")));
    if (!cur.size) return [];
    this.hist = [...this.hist.filter((h) => now - h.at < 5.2 * 6e4), { at: now, p: cur }];
    const rise = [...cur].map(([k, p]) => ({ k, r: (p / Math.min(...this.hist.map((h) => h.p.get(k) ?? Infinity)) - 1) * 100 })).filter((x) => x.r >= 3).sort((a, b) => b.r - a.r);
    this.sql.exec("DELETE FROM told WHERE key LIKE 'upbit|%' AND at < ?", now - 30 * 6e4);
    return devs.flatMap((d) => {
      const told = new Set(this.sql.exec("SELECT key FROM told WHERE endpoint=?", d.endpoint).toArray().map((x) => x.key));
      const up = rise.filter((x) => x.r >= d.surge && !told.has(x.k));
      if (!up.length) return [];
      return [{
        endpoint: d.endpoint,
        tag: "surge",
        title: "업비트 급등",
        body: up.slice(0, 4).map((x) => `${x.k.split("|")[1]} +${x.r.toFixed(1)}%`).join(", ") + " · 최근 5분",
        done: () => up.forEach((x) => this.sql.exec("INSERT OR REPLACE INTO told VALUES(?,?,?)", d.endpoint, x.k, now))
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
export {
  Watch,
  worker_default as default
};
