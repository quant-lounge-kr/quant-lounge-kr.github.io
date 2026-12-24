// 거래소 공개 시세: 웹소켓이 있으면 실시간, 없으면 주기적으로 다시 받기
import { useEffect, useSyncExternalStore, useState } from "react";
import { FEEDS, type Bar, type ExId, type Period, type Row } from "./feeds";
import names from "./names.json";
import coinoneCodes from "./coinone.json";
import upbitCodes from "./upbit.json";

export type { ExId, Period };
/** 알림 서버 겸 시세 중계 (_src/coin-worker) */
export const SERVER = "https://arena-autobot.dlwhdghks0118.workers.dev/coin";
/** 브라우저도 서버도 시세를 받을 수 없는 거래소: 목록에서 뺀다 (서버 주소/check 로 확인) */
const SHUT: ExId[] = ["digitalx"];
/** 폰은 되지만 서버는 막힌 거래소: 알림은 앱이 열려 있을 때만 울린다 */
export const localOnly = (key: string) => /^(bitget|coinone)\|/.test(key);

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
export const EXCHANGES: Exchange[] = ([
  ["upbit", "업비트", "Upbit", "전일 종가 대비"],
  ["bithumb", "빗썸", "Bithumb", "전일 종가 대비"],
  ["binance", "바이낸스", "Binance", "24시간 전 대비"],
  ["bybit", "바이비트", "Bybit 현물", "24시간 전 대비"],
  ["bybitf", "바이비트 선물", "Bybit 무기한", "24시간 전 대비"],
  ["coinbase", "코인베이스", "Coinbase", "24시간 전 대비"],
  ["coinone", "코인원", "Coinone", "24시간 전 대비"],
  ["digitalx", "디지털엑스", "Digital X (코빗)", "24시간 전 대비"],
  ["bitfinex", "비트파이넥스", "Bitfinex", "24시간 전 대비"],
  ["okx", "OKX", "OKX 현물", "24시간 전 대비"],
  ["okxf", "OKX 선물", "OKX 무기한", "24시간 전 대비"],
  ["htx", "HTX", "HTX 현물", "당일 시가 대비"],
  ["htxf", "HTX 선물", "HTX 무기한", "당일 시가 대비"],
  ["kucoin", "쿠코인", "KuCoin", "24시간 전 대비"],
  ["gate", "Gate", "Gate", "24시간 전 대비"],
  ["mexc", "MEXC", "MEXC", "24시간 전 대비"],
  ["bitget", "비트겟", "Bitget", "24시간 전 대비"],
] as [ExId, string, string, string][]).map(([id, name, note, basis]) => ({ id, name, note, basis, icon: id.replace(/^(bybit|okx|htx)f$/, "$1"), quotes: FEEDS[id].quotes })).filter((x) => !SHUT.includes(x.id));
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
const GAP = 60_000;
const gotAt = new Map<ExId, number>(), since = new Map<ExId, number>(), seenAt = new Map<string, number>();
/** 지금 믿을 수 있는 값인지. 앱을 오래 뒤에 뒀다가 열면 옛 가격이 잠깐 남아 있다 */
export const isNow = (key: string) => {
  const { ex } = parseKey(key);
  return Date.now() - (gotAt.get(ex) ?? 0) < GAP && (seenAt.get(key) ?? 0) >= (since.get(ex) ?? 0);
};
function put(ex: ExId, base: string, quote: string, t: Omit<Ticker, "key" | "ex" | "base" | "quote">) {
  if (!(t.price > 0)) return false;
  const key = mk(ex, base, quote);
  const old = all.get(key);
  const now = Date.now();
  lastAt.set(ex, now);
  // 1분 넘게 소식이 끊겼다가 다시 오면, 그 전에 받아 둔 값은 모두 옛것으로 친다
  if (now - (gotAt.get(ex) ?? 0) > GAP) since.set(ex, now);
  gotAt.set(ex, now);
  seenAt.set(key, now);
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
/** quiet: 이미 받아 둔 값만 보고 연결은 붙들지 않는다 */
export function useTicker(key: string, quiet?: boolean) {
  useEffect(() => (quiet ? undefined : hold(parseKey(key).ex)), [key, quiet]);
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
function socket(ex: ExId, url: string, hello: () => string | string[] | null, onMsg: (d: any) => unknown, onUp: (up: boolean) => void) {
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
      if (h) [h].flat().forEach((x) => s.send(x));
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
    if (busy || !((users.get(ex) ?? 0) > 0) || (document.hidden && status.get(ex) === "live")) return;
    busy = true;
    try {
      await load();
      setStatus(ex, "live");
    } catch {
      if (!wsUp()) setStatus(ex, "error");
      // 아직 한 번도 못 받았으면 다음 차례까지 기다리지 않는다
      if (!lastAt.has(ex)) setTimeout(run, 3000);
    }
    busy = false;
  };
  void run();
  wake.push(() => !wsUp() && void run());
  setInterval(() => !wsUp() && void run(), ms);
  document.addEventListener("visibilitychange", () => !document.hidden && !wsUp() && void run());
  return run;
}

const BIN_QUOTES = ["USDT", "USDC", "BTC"];
function putBin(sym: string, o: number, c: number, h: number, l: number, q: number) {
  const quote = BIN_QUOTES.find((x) => sym.endsWith(x) && sym.length > x.length);
  if (!quote || !(q > 0)) return;
  put("binance", sym.slice(0, -quote.length), quote, { price: c, rate: o ? c / o - 1 : 0, change: c - o, vol: q, high: h, low: l });
}

const starters: Partial<Record<ExId, () => void>> = {
  coinone() {
    // 코인원은 목록 조회를 다른 사이트에 열어 두지 않아 공개 실시간 통로만 쓴다
    socket("coinone", "wss://stream.coinone.co.kr",
      () => (coinoneCodes as string[]).map((c) => JSON.stringify({ request_type: "SUBSCRIBE", channel: "TICKER", topic: { quote_currency: "KRW", target_currency: c }, format: "DEFAULT" })),
      (d) => {
        if (d.response_type !== "DATA") return false;
        const r = d.data;
        putRows("coinone", [[r.target_currency.toUpperCase(), "KRW", +r.last, +r.first, +r.high, +r.low, +r.quote_volume]]);
        return true;
      },
      (u) => setStatus("coinone", u ? "live" : "error"));
  },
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
    const again = poll("binance", 15_000, async () => {
      const rows = await json<{ symbol: string; openPrice: string; highPrice: string; lowPrice: string; lastPrice: string; quoteVolume: string; count: number }[]>(
        "https://data-api.binance.vision/api/v3/ticker/24hr?type=MINI", 25_000);
      for (const r of rows) if (r.count > 0) putBin(r.symbol, +r.openPrice, +r.lastPrice, +r.highPrice, +r.lowPrice, +r.quoteVolume);
    }, () => up);
    socket("binance", "wss://data-stream.binance.vision/ws/!miniTicker@arr", () => null, (d) => {
      if (!Array.isArray(d)) return false;
      for (const r of d) putBin(r.s, +r.o, +r.c, +r.h, +r.l, +r.q);
      return true;
    }, (u) => {
      const was = up;
      up = u;
      // 다시 이어지면 그사이 바뀐 것만 오므로, 끊긴 순간 전체를 한 번 받아 둔다
      if (was && !u) void again();
    });
  },
};
function putRows(ex: ExId, rows: Row[]) {
  for (const [base, quote, p, open, high, low, vol] of rows)
    if (FEEDS[ex].quotes.includes(quote)) put(ex, base, quote, { price: p, rate: open > 0 ? p / open - 1 : 0, change: p - open, vol, high, low });
}
/** 웹소켓 없이 주기적으로 받는 거래소들 */
const pollFeed = (ex: ExId) => poll(ex, FEEDS[ex].proxy ? 20_000 : 10_000, async () => {
  const f = FEEDS[ex];
  const relay = () => json<Row[]>(`${SERVER}/t/${ex}`, 20_000);
  const direct = async () => f.parse(await json(f.host + f.tickers, 20_000));
  putRows(ex, f.proxy ? await relay() : ex.startsWith("bybit") ? await direct().catch(relay) : await direct());
});
const started = new Set<ExId>();
/** 화면이나 알림이 쓰는 동안만 연결해 두고, 돌려받은 함수로 놓는다 (데이터·배터리 절약) */
export function hold(ex: ExId): () => void {
  const was = inUse(ex);
  users.set(ex, (users.get(ex) ?? 0) + 1);
  if (FEEDS[ex]) {
    if (!started.has(ex)) {
      started.add(ex);
      setStatus(ex, "loading");
      (starters[ex] ?? (() => pollFeed(ex)))();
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

/** 여러 거래소를 한 번씩만 받아 온다 (전체 찾기, 가격 비교) */
export function peek(list: ExId[]) {
  for (const ex of list) if (Date.now() - (lastAt.get(ex) ?? 0) > 20_000) hold(ex)();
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
  /** 거래량 (코인 수) */
  vol?: number;
}
export const PERIODS: { id: Period; label: string }[] = [
  { id: "1d", label: "1일" }, { id: "1w", label: "1주" }, { id: "1m", label: "1달" }, { id: "3m", label: "3달" }, { id: "1y", label: "1년" },
];
const cache = new Map<string, { at: number; rows: Candle[] }>();
const toCandle = ([t, open, high, low, close, vol]: Bar): Candle => ({ date: new Date(t), open, high, low, close, vol: vol && vol > 0 ? vol : undefined });

/** 차트를 빌려 올 곳. 코인원은 차트를 열어 두지 않아 업비트나 빗썸 것을 쓴다 */
export function chartKey(key: string): string {
  const { ex, base, quote } = parseKey(key);
  return ex === "coinone" ? mk((upbitCodes as string[]).includes(base) ? "upbit" : "bithumb", base, quote) : key;
}

export async function loadCandles(key: string, p: Period, alive?: () => boolean): Promise<Candle[]> {
  const id = key + p;
  const hit = cache.get(id);
  if (hit && Date.now() - hit.at < 60_000) return hit.rows;
  const { ex, base, quote } = parseKey(chartKey(key));
  const f = FEEDS[ex];
  let bars: Bar[];
  if (ex === "coinbase") {
    const [g, days] = { "1d": [900, 1], "1w": [3600, 7], "1m": [21600, 30], "3m": [86400, 90], "1y": [86400, 364] }[p];
    // 한 번에 300개까지만 주므로 긴 기간은 나눠 받는다
    const end = Date.now(), parts: Promise<number[][]>[] = [];
    for (let to = end; to > end - days * 864e5; to -= 290 * g * 1000) {
      const from = Math.max(to - 290 * g * 1000, end - days * 864e5);
      parts.push(json(`${f.host}/products/${encodeURIComponent(`${base}-${quote}`)}/candles?granularity=${g}&start=${new Date(from).toISOString()}&end=${new Date(to).toISOString()}`));
    }
    bars = f.bars((await Promise.all(parts)).flat());
  } else {
    const relay = () => json<Bar[]>(`${SERVER}/c/${ex}?b=${encodeURIComponent(base)}&q=${quote}&p=${p}`);
    const direct = async () => f.bars(ex === "upbit" ? await upbit(f.candles(base, quote, p), alive) : await json(f.host + f.candles(base, quote, p)));
    bars = f.proxy ? await relay() : ex.startsWith("bybit") ? await direct().catch(relay) : await direct();
  }
  let rows = [...new Map(bars.map((b) => [b[0], b])).values()].sort((a, b) => a[0] - b[0]).map(toCandle);
  if (ex === "coinbase" && p === "1y") rows = weekly(rows);
  if (!rows.length) throw new Error("empty");
  cache.set(id, { at: Date.now(), rows });
  return rows;
}
function weekly(rows: Candle[]): Candle[] {
  const out: Candle[] = [];
  for (let i = 0; i < rows.length; i += 7) {
    const g = rows.slice(i, i + 7);
    out.push({ date: g[0].date, open: g[0].open, close: g[g.length - 1].close, high: Math.max(...g.map((x) => x.high)), low: Math.min(...g.map((x) => x.low)), vol: g.reduce((a, x) => a + (x.vol ?? 0), 0) || undefined });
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
