// 바이낸스 현물 BTCUSDT 일봉 (UTC 00:00 = 한국 시간 오전 9시 기준)

export interface Day {
  /** 캔들 시작 시각 (ms, UTC 00:00) */
  t: number;
  /** 화면용 날짜: UTC 날짜를 로컬 자정으로 만든 값 */
  date: Date;
  /** 0 = 일요일 … 6 = 토요일 */
  dow: number;
  open: number;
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
  const all: Kline[] = [];
  let start = FIRST_DAY;
  for (let guard = 0; guard < 20; guard++) {
    const rows = await getJson(
      `/api/v3/klines?symbol=BTCUSDT&interval=1d&startTime=${start}&limit=1000`
    );
    all.push(...rows);
    if (rows.length < 1000) break;
    start = (rows.at(-1)?.[0] ?? start) + DAY_MS;
  }
  return all;
}

function toDays(rows: Kline[], now: number): Day[] {
  return rows.map((k) => {
    const t = k[0];
    const u = new Date(t);
    const open = Number(k[1]);
    const close = Number(k[4]);
    return {
      t,
      date: new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate()),
      dow: u.getUTCDay(),
      open,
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
    return { dow, label: DOW_LABEL[dow], ...s, best, worst };
  });
}
