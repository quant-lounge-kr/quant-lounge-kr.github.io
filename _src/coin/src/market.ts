// 거래소 공개 시세: 웹소켓이 있으면 실시간, 없으면 주기적으로 다시 받기
import { useEffect, useSyncExternalStore, useState } from "react";
import names from "./names.json";
import upbitCodes from "./upbit.json";

export type ExId = "upbit" | "bithumb" | "binance" | "bybit" | "bybitf" | "coinbase";
export interface Ticker {
  key: string;
  ex: ExId;
  base: string;
  quote: string;
  price: number;
  /** 등락률 (0.01 = 1%) */
  rate: number;
  change: number;
  /** 24시간 거래대금 (quote 통화) */
  vol: number;
  high: number;
  low: number;
}
export interface Exchange {
  id: ExId;
  name: string;
  note: string;
  icon: string;
  /** 등락률 기준 */
  basis: string;
  quotes: string[];
}
export const EXCHANGES: Exchange[] = [
  { id: "upbit", name: "업비트", note: "Upbit", icon: "upbit", basis: "전일 종가 대비", quotes: ["KRW"] },
  { id: "bithumb", name: "빗썸", note: "Bithumb", icon: "bithumb", basis: "전일 종가 대비", quotes: ["KRW"] },
  { id: "binance", name: "바이낸스", note: "Binance", icon: "binance", basis: "24시간 전 대비", quotes: ["USDT", "USDC", "BTC"] },
  { id: "bybit", name: "바이비트", note: "Bybit 현물", icon: "bybit", basis: "24시간 전 대비", quotes: ["USDT", "USDC"] },
  { id: "bybitf", name: "바이비트 선물", note: "Bybit 무기한", icon: "bybit", basis: "24시간 전 대비", quotes: ["USDT"] },
  { id: "coinbase", name: "코인베이스", note: "Coinbase", icon: "coinbase", basis: "24시간 전 대비", quotes: ["USD"] },
];
export const exOf = (id: string) => EXCHANGES.find((e) => e.id === id) ?? EXCHANGES[0];
export const mk = (ex: ExId, base: string, quote: string) => `${ex}|${base}|${quote}`;
export const parseKey = (key: string) => {
  const [ex, base, quote] = key.split("|");
  return { ex: ex as ExId, base, quote };
};
const NAMES = names as Record<string, string>;
export const koName = (base: string) => NAMES[base] ?? "";

/* ---------- 시세 저장소 ---------- */
const all = new Map<string, Ticker>();
const byEx = new Map<ExId, Map<string, Ticker>>();
const subs = new Set<() => void>();
const tickSubs = new Set<() => void>();
let ver = 0;
let timer = 0;
function bump() {
  ver++;
  if (timer) return;
  timer = window.setTimeout(() => {
    timer = 0;
    subs.forEach((f) => f());
    tickSubs.forEach((f) => f());
  }, 300);
}
function put(ex: ExId, base: string, quote: string, t: Omit<Ticker, "key" | "ex" | "base" | "quote">) {
  if (!(t.price > 0)) return false;
  const key = mk(ex, base, quote);
  const old = all.get(key);
  lastAt.set(ex, Date.now());
  if (old && old.price === t.price && old.vol === t.vol && old.rate === t.rate) return true;
  const next = { key, ex, base, quote, ...t };
  all.set(key, next);
  let m = byEx.get(ex);
  if (!m) byEx.set(ex, (m = new Map()));
  m.set(key, next);
  bump();
  return true;
}
export const getTicker = (key: string) => all.get(key);
export const tickersOf = (ex: ExId) => [...(byEx.get(ex)?.values() ?? [])];
export const allTickers = () => all.values();
/** 시세가 바뀔 때마다 (최대 0.3초에 한 번) */
export const onTick = (f: () => void) => (tickSubs.add(f), () => void tickSubs.delete(f));

const sub = (f: () => void) => (subs.add(f), () => void subs.delete(f));
export function useTicker(key: string) {
  useEffect(() => hold(parseKey(key).ex), [key]);
  return useSyncExternalStore(sub, () => all.get(key));
}
/** 목록 정렬용: ms 마다만 다시 그린다 */
export function useSlowTick(ms: number) {
  const [v, set] = useState(0);
  useEffect(() => {
    let last = -1;
    const id = setInterval(() => {
      if (ver !== last) {
        last = ver;
        set(ver);
      }
    }, ms);
    const first = sub(() => {
      if (last === -1) {
        last = ver;
        set(ver);
      }
    });
    return () => (clearInterval(id), first());
  }, [ms]);
  return v;
}

/* ---------- 연결 상태 ---------- */
const users = new Map<ExId, number>();
const idleAt = new Map<ExId, number>();
const lastAt = new Map<ExId, number>();
const wake: (() => void)[] = [];
/** 쓰는 곳이 없어도 20초는 붙여 둔다 (화면을 오갈 때 끊겼다 붙지 않게) */
const inUse = (ex: ExId) => (users.get(ex) ?? 0) > 0 || Date.now() - (idleAt.get(ex) ?? 0) < 20_000;
// 화면으로 막 돌아온 순간을 '멈춤'으로 오해하지 않게 시계를 다시 맞춘다
document.addEventListener("visibilitychange", () => !document.hidden && lastAt.forEach((_, ex) => lastAt.set(ex, Date.now())));
export type Status = "idle" | "loading" | "live" | "error";
const status = new Map<ExId, Status>();
function setStatus(ex: ExId, s: Status) {
  if (status.get(ex) === s) return;
  status.set(ex, s);
  bump();
}
export const useStatus = (ex: ExId) => useSyncExternalStore(sub, () => status.get(ex) ?? "idle");

/* ---------- 네트워크 ---------- */
async function json<T>(url: string, ms = 12_000): Promise<T> {
  const c = new AbortController();
  const id = setTimeout(() => c.abort(), ms);
  try {
    const r = await fetch(url, { signal: c.signal, cache: "no-store" });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return (await r.json()) as T;
  } finally {
    clearTimeout(id);
  }
}
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** 업비트 REST는 브라우저에서 부르면 10초에 한 번만 받아 준다 → 줄을 세운다 */
let upNext = 0;
let upChain: Promise<unknown> = Promise.resolve();
export const upbitWait = () => Math.max(0, upNext - Date.now());
function upbit<T>(path: string, alive: () => boolean = () => true): Promise<T> {
  const run = upChain.then(async () => {
    for (let i = 0; ; i++) {
      await wait(upbitWait());
      // 기다리는 사이 다른 기간을 눌렀으면 차례를 쓰지 않고 비켜 준다
      if (!alive()) throw new Error("skipped");
      upNext = Date.now() + 10_300;
      try {
        return await json<T>("https://api.upbit.com" + path);
      } catch (e) {
        if (i >= 1) throw e;
      }
    }
  });
  upChain = run.catch(() => {});
  return run;
}
const bithumb = <T,>(path: string) => json<T>("https://api.bithumb.com" + path);

interface KrTicker {
  market?: string;
  code?: string;
  trade_price: number;
  signed_change_rate: number;
  signed_change_price: number;
  acc_trade_price_24h: number;
  high_price: number;
  low_price: number;
}
function putKr(ex: ExId, t: KrTicker) {
  const [quote, base] = (t.market ?? t.code ?? "").split("-");
  if (!base) return false;
  return put(ex, base, quote, {
    price: t.trade_price, rate: t.signed_change_rate, change: t.signed_change_price,
    vol: t.acc_trade_price_24h, high: t.high_price, low: t.low_price,
  });
}

/** 끊기면 간격을 늘려 가며 다시 잇는 웹소켓 */
function socket(ex: ExId, url: string, hello: () => string | null, onMsg: (d: any) => unknown, onUp: (up: boolean) => void) {
  let ws: WebSocket | null = null;
  let tries = 0;
  let last = 0;
  let retry = 0;
  const dec = new TextDecoder();
  const open = () => {
    clearTimeout(retry);
    if (!inUse(ex) || (ws && ws.readyState <= 1)) return;
    let s: WebSocket;
    try {
      s = ws = new WebSocket(url);
    } catch {
      return;
    }
    s.binaryType = "arraybuffer";
    s.onopen = () => {
      last = Date.now();
      const h = hello();
      if (h) s.send(h);
    };
    s.onmessage = (e) => {
      last = Date.now();
      tries = 0;
      try {
        // 시세가 실제로 들어올 때만 '연결됨'으로 본다
        if (onMsg(JSON.parse(typeof e.data === "string" ? e.data : dec.decode(e.data)))) onUp(true);
      } catch {
        /* 알 수 없는 메시지는 넘긴다 */
      }
    };
    s.onclose = () => {
      if (ws !== s) return;
      ws = null;
      onUp(false);
      retry = window.setTimeout(open, Math.min(30_000, 1500 * 2 ** tries++));
    };
  };
  open();
  wake.push(() => ((tries = 0), open()));
  // 열려 있는데 소식이 없는 연결(폰이 잠들었다 깬 경우)은 끊고 다시 잇는다
  const check = () => {
    if (ws && !inUse(ex)) return ws.close();
    if (document.hidden) return;
    if (ws && ws.readyState === 1 && Date.now() - last > 25_000) ws.close();
  };
  setInterval(check, 10_000);
  // 화면으로 돌아오면 기다리지 않고 바로 잇는다
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) return;
    tries = 0;
    if (ws) check();
    else open();
  });
}

/** 웹소켓이 붙어 있지 않을 때만 REST로 받는다 */
function poll(ex: ExId, ms: number, load: () => Promise<void>, wsUp: () => boolean = () => false) {
  let busy = false;
  const run = async () => {
    if (busy || !inUse(ex) || (document.hidden && status.get(ex) === "live")) return;
    busy = true;
    try {
      await load();
      setStatus(ex, "live");
    } catch {
      if (!wsUp()) setStatus(ex, "error");
    }
    busy = false;
  };
  void run();
  wake.push(() => !wsUp() && void run());
  setInterval(() => !wsUp() && void run(), ms);
  document.addEventListener("visibilitychange", () => !document.hidden && !wsUp() && void run());
}

const BIN_QUOTES = ["USDT", "USDC", "BTC"];
function putBin(sym: string, o: number, c: number, h: number, l: number, q: number) {
  const quote = BIN_QUOTES.find((x) => sym.endsWith(x) && sym.length > x.length);
  if (!quote || !(q > 0)) return;
  put("binance", sym.slice(0, -quote.length), quote, { price: c, rate: o ? c / o - 1 : 0, change: c - o, vol: q, high: h, low: l });
}

const starters: Record<ExId, () => void> = {
  upbit() {
    // 시세는 웹소켓으로만 받고, 10초에 한 번뿐인 REST는 차트 몫으로 남긴다.
    // 목록에 없는 새 상장 코인은 1분 뒤 REST로 한 번 받아 다음 연결부터 넣는다.
    let up = false;
    const load = async () => (await upbit<KrTicker[]>("/v1/ticker/all?quote_currencies=KRW")).forEach((t) => putKr("upbit", t));
    socket(
      "upbit",
      "wss://api.upbit.com/websocket/v1",
      () => JSON.stringify([
        { ticket: "coin-lounge" },
        { type: "ticker", codes: [...new Set([...(upbitCodes as string[]), ...tickersOf("upbit").map((t) => t.base)])].map((c) => "KRW-" + c) },
        { format: "DEFAULT" },
      ]),
      (d) => d.type === "ticker" && putKr("upbit", d),
      (u) => {
        up = u;
        if (u) setStatus("upbit", "live");
      }
    );
    setTimeout(() => {
      if (!up) poll("upbit", 15_000, load, () => up);
      else setTimeout(() => void load().catch(() => {}), 55_000);
    }, 5000);
  },
  bithumb() {
    let up = false;
    let sockOn = false;
    let codes: string[] = [];
    poll("bithumb", 10_000, async () => {
      if (!codes.length)
        codes = (await bithumb<{ market: string }[]>("/v1/market/all")).map((m) => m.market).filter((m) => m.startsWith("KRW-"));
      const parts = [];
      for (let i = 0; i < codes.length; i += 100) parts.push(codes.slice(i, i + 100));
      (await Promise.all(parts.map((p) => bithumb<KrTicker[]>("/v1/ticker?markets=" + p.join(","))))).flat().forEach((t) => putKr("bithumb", t));
      if (!sockOn) {
        sockOn = true;
        socket(
          "bithumb",
          "wss://ws-api.bithumb.com/websocket/v1",
          () => JSON.stringify([{ ticket: "coin-lounge" }, { type: "ticker", codes }, { format: "DEFAULT" }]),
          (d) => d.type === "ticker" && putKr("bithumb", d),
          (u) => (up = u)
        );
      }
    }, () => up);
  },
  binance() {
    let up = false;
    poll("binance", 15_000, async () => {
      const rows = await json<{ symbol: string; openPrice: string; highPrice: string; lowPrice: string; lastPrice: string; quoteVolume: string; count: number }[]>(
        "https://data-api.binance.vision/api/v3/ticker/24hr?type=MINI", 25_000);
      for (const r of rows) if (r.count > 0) putBin(r.symbol, +r.openPrice, +r.lastPrice, +r.highPrice, +r.lowPrice, +r.quoteVolume);
    }, () => up);
    socket("binance", "wss://data-stream.binance.vision/ws/!miniTicker@arr", () => null, (d) => {
      if (!Array.isArray(d)) return false;
      for (const r of d) putBin(r.s, +r.o, +r.c, +r.h, +r.l, +r.q);
      return true;
    }, (u) => (up = u));
  },
  bybit: () => bybit("bybit", "spot"),
  bybitf: () => bybit("bybitf", "linear"),
  coinbase() {
    poll("coinbase", 10_000, async () => {
      const d = await json<Record<string, { stats_24hour: { open: string; high: string; low: string; last: string; volume: string } }>>(
        "https://api.exchange.coinbase.com/products/stats");
      for (const [id, v] of Object.entries(d)) {
        const i = id.lastIndexOf("-");
        const s = v.stats_24hour;
        if (id.slice(i + 1) !== "USD" || !s) continue;
        const o = +s.open, c = +s.last;
        put("coinbase", id.slice(0, i), "USD", { price: c, rate: o ? c / o - 1 : 0, change: c - o, vol: +s.volume * c, high: +s.high, low: +s.low });
      }
    });
  },
};
function bybit(ex: ExId, category: string) {
  poll(ex, 8_000, async () => {
    const d = await json<{ retCode: number; result: { list: Record<string, string>[] } }>(`https://api.bybit.com/v5/market/tickers?category=${category}`);
    if (d.retCode !== 0) throw new Error("bybit");
    for (const r of d.result.list) {
      const quote = exOf(ex).quotes.find((q) => r.symbol.endsWith(q));
      if (!quote) continue;
      const c = +r.lastPrice, o = +r.prevPrice24h;
      put(ex, r.symbol.slice(0, -quote.length), quote, { price: c, rate: +r.price24hPcnt, change: c - o, vol: +r.turnover24h, high: +r.highPrice24h, low: +r.lowPrice24h });
    }
  });
}
const started = new Set<ExId>();
/** 화면이나 알림이 쓰는 동안만 연결해 두고, 돌려받은 함수로 놓는다 (데이터·배터리 절약) */
export function hold(ex: ExId): () => void {
  const was = inUse(ex);
  users.set(ex, (users.get(ex) ?? 0) + 1);
  if (starters[ex]) {
    if (!started.has(ex)) {
      started.add(ex);
      setStatus(ex, "loading");
      starters[ex]();
    } else if (!was) {
      if (lastAt.has(ex)) lastAt.set(ex, Date.now());
      wake.forEach((f) => f());
    }
  }
  idleAt.delete(ex);
  let done = false;
  return () => {
    if (done) return;
    done = true;
    const n = (users.get(ex) ?? 1) - 1;
    users.set(ex, n);
    if (!n) idleAt.set(ex, Date.now());
  };
}

/* ---------- 멈춘 시세 알아채기 ---------- */
/** 붙들고 있는 거래소 중 30초 넘게 소식이 없는 곳 */
export function staleList(): ExId[] {
  const now = Date.now();
  return [...started].filter((ex) => (users.get(ex) ?? 0) > 0 && lastAt.has(ex) && now - lastAt.get(ex)! > 30_000);
}

addEventListener("online", () => wake.forEach((f) => f()));

/* ---------- 환율 ---------- */
let fx: { rate: number; at: number } | null = null;
try {
  fx = JSON.parse(localStorage.getItem("coin-lounge-fx") || "null");
} catch {
  /* 무시 */
}
export async function loadFx() {
  if (fx && Date.now() - fx.at < 3 * 3600_000) return;
  try {
    const d = await json<{ rates: { KRW: number } }>("https://open.er-api.com/v6/latest/USD");
    if (d.rates.KRW > 500) {
      fx = { rate: d.rates.KRW, at: Date.now() };
      localStorage.setItem("coin-lounge-fx", JSON.stringify(fx));
      bump();
    }
  } catch {
    /* 저장해 둔 환율이나 테더 가격으로 대신한다 */
  }
}
/** 1달러 = ? 원. 환율을 못 받으면 업비트 테더 가격으로 대신한다 */
export function usdKrw(): { rate: number; src: "fx" | "usdt" } | null {
  if (fx) return { rate: fx.rate, src: "fx" };
  const t = all.get("upbit|USDT|KRW");
  return t ? { rate: t.price, src: "usdt" } : null;
}
export const useUsdKrw = () => useSyncExternalStore(sub, () => usdKrw()?.rate ?? 0);
/** 시장 통화 1단위가 몇 원인지 (모르면 0) */
export function krwPer(quote: string): number {
  if (quote === "KRW") return 1;
  const usd = usdKrw()?.rate ?? 0;
  if (quote === "BTC") return (all.get("binance|BTC|USDT")?.price ?? 0) * usd;
  return usd;
}

/* ---------- 차트 ---------- */
export interface Candle extends Record<string, unknown> {
  date: Date;
  open: number;
  high: number;
  low: number;
  close: number;
}
export type Period = "1d" | "1w" | "1m" | "3m" | "1y";
export const PERIODS: { id: Period; label: string }[] = [
  { id: "1d", label: "1일" }, { id: "1w", label: "1주" }, { id: "1m", label: "1달" }, { id: "3m", label: "3달" }, { id: "1y", label: "1년" },
];
const cache = new Map<string, { at: number; rows: Candle[] }>();
const c5 = (t: number, o: unknown, h: unknown, l: unknown, c: unknown): Candle => ({ date: new Date(t), open: +o!, high: +h!, low: +l!, close: +c! });

export async function loadCandles(key: string, p: Period, alive?: () => boolean): Promise<Candle[]> {
  const id = key + p;
  const hit = cache.get(id);
  if (hit && Date.now() - hit.at < 60_000) return hit.rows;
  const { ex, base, quote } = parseKey(key);
  let rows: Candle[];
  if (ex === "upbit" || ex === "bithumb") {
    const path = { "1d": "minutes/10?count=144", "1w": "minutes/60?count=168", "1m": "minutes/240?count=180", "3m": "days?count=90", "1y": "weeks?count=52" }[p];
    const d = await (ex === "upbit" ? upbit<any[]>(`/v1/candles/${path}&market=${quote}-${base}`, alive) : bithumb<any[]>(`/v1/candles/${path}&market=${quote}-${base}`));
    rows = d.map((k) => c5(Date.parse(k.candle_date_time_utc + "Z"), k.opening_price, k.high_price, k.low_price, k.trade_price)).reverse();
  } else if (ex === "binance") {
    const [i, n] = { "1d": ["15m", 96], "1w": ["1h", 168], "1m": ["4h", 180], "3m": ["1d", 90], "1y": ["1w", 52] }[p];
    const d = await json<any[][]>(`https://data-api.binance.vision/api/v3/klines?symbol=${encodeURIComponent(base + quote)}&interval=${i}&limit=${n}`);
    rows = d.map((k) => c5(k[0], k[1], k[2], k[3], k[4]));
  } else if (ex === "coinbase") {
    const [g, days] = { "1d": [900, 1], "1w": [3600, 7], "1m": [21600, 30], "3m": [86400, 90], "1y": [86400, 364] }[p];
    // 한 번에 300개까지만 주므로 긴 기간은 나눠 받는다
    const end = Date.now(), parts: Promise<number[][]>[] = [];
    for (let to = end; to > end - days * 864e5; to -= 290 * g * 1000) {
      const from = Math.max(to - 290 * g * 1000, end - days * 864e5);
      parts.push(json(`https://api.exchange.coinbase.com/products/${encodeURIComponent(`${base}-${quote}`)}/candles?granularity=${g}&start=${new Date(from).toISOString()}&end=${new Date(to).toISOString()}`));
    }
    const seen = new Set<number>();
    rows = (await Promise.all(parts)).flat().filter((k) => !seen.has(k[0]) && seen.add(k[0])).sort((a, b) => a[0] - b[0])
      .map((k) => c5(k[0] * 1000, k[3], k[2], k[1], k[4]));
    if (p === "1y") rows = weekly(rows);
  } else {
    const [i, n] = { "1d": ["15", 96], "1w": ["60", 168], "1m": ["240", 180], "3m": ["D", 90], "1y": ["W", 52] }[p];
    const d = await json<{ result: { list: string[][] } }>(`https://api.bybit.com/v5/market/kline?category=${ex === "bybit" ? "spot" : "linear"}&symbol=${base + quote}&interval=${i}&limit=${n}`);
    rows = d.result.list.map((k) => c5(+k[0], k[1], k[2], k[3], k[4])).reverse();
  }
  if (!rows.length) throw new Error("empty");
  cache.set(id, { at: Date.now(), rows });
  return rows;
}
function weekly(rows: Candle[]): Candle[] {
  const out: Candle[] = [];
  for (let i = 0; i < rows.length; i += 7) {
    const g = rows.slice(i, i + 7);
    out.push({ date: g[0].date, open: g[0].open, close: g[g.length - 1].close, high: Math.max(...g.map((x) => x.high)), low: Math.min(...g.map((x) => x.low)) });
  }
  return out;
}

/* ---------- 시가총액 ---------- */
export interface Cap {
  id: string;
  symbol: string;
  name: string;
  market_cap_rank: number;
  current_price: number;
  market_cap: number;
  price_change_percentage_24h: number | null;
}
let caps: { at: number; rows: Cap[] } | null = null;
export async function loadCaps(): Promise<Cap[]> {
  if (caps && Date.now() - caps.at < 120_000) return caps.rows;
  const rows = await json<Cap[]>("https://api.coingecko.com/api/v3/coins/markets?vs_currency=krw&order=market_cap_desc&per_page=100&page=1");
  caps = { at: Date.now(), rows };
  return rows;
}
