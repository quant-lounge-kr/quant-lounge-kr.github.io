// 바이낸스 현물 BTCUSDT 일봉 (UTC 00:00 = 한국 시간 오전 9시 기준)

export interface Day {
  /** 캔들 시작 시각 (ms, UTC 00:00) */
  t: number;
  /** 화면용 날짜: UTC 날짜를 로컬 자정으로 만든 값 */
  date: Date;
  /** 0 = 일요일 … 6 = 토요일 */
  dow: number;
  open: number;
  high: number;
  low: number;
  close: number;
  /** (종가 / 시가 - 1) × 100 */
  ret: number;
  /** 하루가 다 끝난 캔들인지 */
  done: boolean;
}

const HOSTS = ["https://data-api.binance.vision", "https://api.binance.com"];
const FIRST_DAY = Date.UTC(2017, 7, 17); // 바이낸스 BTCUSDT 상장일
const DAY_MS = 86_400_000;
const CACHE_KEY = "btcw-klines-v1";
const CACHE_MS = 5 * 60_000;

type Kline = [number, string, string, string, string, ...unknown[]];

async function getJson(path: string): Promise<Kline[]> {
  let lastError: unknown;
  for (const host of HOSTS) {
    try {
      const res = await fetch(host + path, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()) as Kline[];
    } catch (e) {
      lastError = e;
    }
  }
  throw lastError;
}

async function fetchAll(): Promise<Kline[]> {
  // 1000일씩 나눠 한 번에 요청한다 (순서대로 받으면 느림)
  const pages = Math.ceil((Date.now() - FIRST_DAY) / DAY_MS / 1000) + 1;
  const parts = await Promise.all(
    Array.from({ length: pages }, (_, i) =>
      getJson(
        `/api/v3/klines?symbol=BTCUSDT&interval=1d&startTime=${FIRST_DAY + i * 1000 * DAY_MS}&limit=1000`
      )
    )
  );
  const seen = new Set<number>();
  return parts
    .flat()
    .filter((k) => !seen.has(k[0]) && seen.add(k[0]))
    .sort((a, b) => a[0] - b[0]);
}

function toDays(rows: Kline[], now: number): Day[] {
  return rows.map((k) => {
    const t = k[0];
    const u = new Date(t);
    const open = Number(k[1]);
    const high = Number(k[2]);
    const low = Number(k[3]);
    const close = Number(k[4]);
    return {
      t,
      date: new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate()),
      dow: u.getUTCDay(),
      open,
      high,
      low,
      close,
      ret: (close / open - 1) * 100,
      done: t + DAY_MS <= now,
    };
  });
}

export async function loadDays(force = false): Promise<Day[]> {
  const now = Date.now();
  if (!force) {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (raw) {
        const c = JSON.parse(raw) as { at: number; rows: Kline[] };
        if (now - c.at < CACHE_MS && c.rows.length > 0) return toDays(c.rows, now);
      }
    } catch {
      /* 캐시 무시 */
    }
  }
  const rows = await fetchAll();
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ at: now, rows }));
  } catch {
    /* 저장 공간 부족 등은 무시 */
  }
  return toDays(rows, now);
}

export interface DowStat {
  dow: number;
  label: string;
  n: number;
  up: number;
  winRate: number;
  mean: number;
  median: number;
  best: Day | null;
  worst: Day | null;
  /** 평균 |시가→종가| (%) */
  absMove: number;
  /** 평균 (고가−저가)/시가 (%) */
  range: number;
}

/** 화면 순서: 월 → 일 */
export const DOW_ORDER = [1, 2, 3, 4, 5, 6, 0];
export const DOW_LABEL = ["일", "월", "화", "수", "목", "금", "토"];

function median(xs: number[]): number {
  if (xs.length === 0) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export function summarize(days: Day[]) {
  const n = days.length;
  const up = days.filter((d) => d.ret > 0).length;
  const mean = n ? days.reduce((a, d) => a + d.ret, 0) / n : 0;
  return { n, up, winRate: n ? (up / n) * 100 : 0, mean, median: median(days.map((d) => d.ret)) };
}

export function statsByDow(days: Day[]): DowStat[] {
  return DOW_ORDER.map((dow) => {
    const list = days.filter((d) => d.dow === dow);
    const s = summarize(list);
    let best: Day | null = null;
    let worst: Day | null = null;
    for (const d of list) {
      if (!best || d.ret > best.ret) best = d;
      if (!worst || d.ret < worst.ret) worst = d;
    }
    const n = list.length || 1;
    const absMove = list.reduce((a, d) => a + Math.abs(d.ret), 0) / n;
    const range = list.reduce((a, d) => a + ((d.high - d.low) / d.open) * 100, 0) / n;
    return { dow, label: DOW_LABEL[dow], ...s, best, worst, absMove, range };
  });
}

/* ------------------------------------------------------------------ */
/* 1시간 봉 (시간대 × 요일)                                            */
/* ------------------------------------------------------------------ */

export interface Hour {
  /** 한국 시간 기준 요일 0 = 일 */
  dow: number;
  /** 한국 시간 0~23시 */
  hour: number;
  ret: number;
  t: number;
}

const HOUR_MS = 3_600_000;
const KST = 9 * HOUR_MS;
const HCACHE_KEY = "btcw-1h-v1";
const HCACHE_MS = 30 * 60_000;
export const HOUR_DAYS = 365;

function toHours(rows: [number, number][]): Hour[] {
  return rows.map(([t, r]) => {
    const k = new Date(t + KST);
    return { t, ret: r, dow: k.getUTCDay(), hour: k.getUTCHours() };
  });
}

/** 최근 1년치 1시간 봉. 다 끝난 시간만 쓴다. */
export async function loadHours(): Promise<Hour[]> {
  const now = Date.now();
  try {
    const raw = localStorage.getItem(HCACHE_KEY);
    if (raw) {
      const c = JSON.parse(raw) as { at: number; rows: [number, number][] };
      if (now - c.at < HCACHE_MS && c.rows.length > 0) return toHours(c.rows);
    }
  } catch {
    /* 무시 */
  }
  const end = Math.floor(now / HOUR_MS) * HOUR_MS; // 지금 진행 중인 시간의 시작
  const start = end - HOUR_DAYS * 24 * HOUR_MS;
  const pages = Math.ceil((HOUR_DAYS * 24) / 1000);
  const parts = await Promise.all(
    Array.from({ length: pages }, (_, i) =>
      getJson(
        `/api/v3/klines?symbol=BTCUSDT&interval=1h&startTime=${start + i * 1000 * HOUR_MS}&limit=1000`
      )
    )
  );
  const seen = new Set<number>();
  const rows: [number, number][] = parts
    .flat()
    .filter((k) => k[0] >= start && k[0] < end && !seen.has(k[0]) && seen.add(k[0]))
    .sort((a, b) => a[0] - b[0])
    .map((k) => [k[0], Math.round((Number(k[4]) / Number(k[1]) - 1) * 1e6) / 1e4]);
  try {
    localStorage.setItem(HCACHE_KEY, JSON.stringify({ at: now, rows }));
  } catch {
    /* 저장 공간 부족 등은 무시 */
  }
  return toHours(rows);
}

export interface HourCell {
  dow: number;
  hour: number;
  n: number;
  winRate: number;
  mean: number;
  absMove: number;
}

/** 요일(월→일) × 시간(0~23) 통계 */
export function hourGrid(hours: Hour[]): HourCell[][] {
  const acc = DOW_ORDER.map(() =>
    Array.from({ length: 24 }, () => ({ n: 0, up: 0, sum: 0, abs: 0 }))
  );
  const rowOf = new Map(DOW_ORDER.map((d, i) => [d, i]));
  for (const h of hours) {
    const c = acc[rowOf.get(h.dow) ?? 0][h.hour];
    c.n++;
    if (h.ret > 0) c.up++;
    c.sum += h.ret;
    c.abs += Math.abs(h.ret);
  }
  return acc.map((row, i) =>
    row.map((c, hour) => ({
      dow: DOW_ORDER[i],
      hour,
      n: c.n,
      winRate: c.n ? (c.up / c.n) * 100 : 0,
      mean: c.n ? c.sum / c.n : 0,
      absMove: c.n ? c.abs / c.n : 0,
    }))
  );
}

let hoursPromise: Promise<Hour[]> | null = null;
/** 여러 화면이 같이 써도 한 번만 받는다 */
export function getHours(): Promise<Hour[]> {
  if (!hoursPromise) {
    hoursPromise = loadHours().catch((e) => {
      hoursPromise = null;
      throw e;
    });
  }
  return hoursPromise;
}
