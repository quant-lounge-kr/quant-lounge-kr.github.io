// 이 기기에만 저장되는 상태 (관심코인, 알림, 자산, 설정)
import { useSyncExternalStore } from "react";
import { FEEDS, type ExId } from "./feeds";
import { goodRule, KINDS, type Kind } from "./rule";

export type AlertDir = "up" | "down";
export interface Alert {
  id: string;
  /** 시세 키 (예: upbit|BTC|KRW) */
  key: string;
  kind: Kind;
  dir: AlertDir;
  /** 목표값: 가격이거나, 등락률·프리미엄이면 % */
  price: number;
  /** 0 = 한 번만, 그 외 = 분 간격 반복 */
  every: number;
  on: boolean;
  lastAt?: number;
  /** 사용자가 마지막으로 고친 때 (서버와 맞출 때 쓴다) */
  rev?: number;
}
export interface Holding {
  id: string;
  key: string;
  qty: number;
  /** 평균 매수가 (해당 시장의 통화) */
  avg: number;
}
/** 판 기록 */
export interface Sale {
  id: string;
  key: string;
  qty: number;
  /** 팔 때의 평균 매수가 */
  avg: number;
  price: number;
  /** 팔 때 그 통화 1이 몇 원이었는지 */
  won: number;
  at: number;
}
/** 울린 알림. key 와 price 는 누르면 열 코인과 울릴 때 가격 */
export interface Log { at: number; tag: string; title: string; body: string; key?: string; price?: number }
/** 하루 자산: 날짜, 평가 금액, 산 금액, 그때까지 팔아서 번 돈 (원) */
export interface Day { d: string; v: number; c: number; r: number }
export interface Settings {
  theme: "system" | "dark" | "light";
  awake: boolean;
  krw: boolean;
  color: "kr" | "global";
  chart: "line" | "candle";
  home: "fav" | "ex" | "prem" | "cap";
  sound: "chime" | "bell" | "pulse" | "off";
  /** 알림을 말로 읽어 주기 */
  voice: boolean;
  notify: boolean;
  /** 폰을 잠가도 오는 알림 */
  push: boolean;
  hideAmount: boolean;
  /** 급등·급락 알림: 0 = 끔, 그 외 = 5분 동안 움직인 폭(%) */
  surge: number;
  jumpUp: boolean;
  jumpDown: boolean;
  jumpUpbit: boolean;
  jumpBithumb: boolean;
  /** 브리핑 */
  brief: boolean;
  /** 브리핑 시각: 한국 시간 자정부터 지난 분 */
  briefAt: number;
  /** 차트의 이동평균선 */
  ma: boolean;
}
export interface State {
  v: 1;
  favs: string[];
  alerts: Alert[];
  holdings: Holding[];
  sales: Sale[];
  days: Day[];
  /** 알림함 (오래된 것부터) */
  log: Log[];
  /** 서버에서 어디까지 받아 왔는지 */
  logN: number;
  /** 어디까지 읽었는지 (시각) */
  logSeen: number;
  settings: Settings;
  lastEx: ExId;
}

const KEY = "coin-lounge-v1";
export const DEFAULTS: State = {
  v: 1,
  favs: ["upbit|BTC|KRW", "binance|BTC|USDT", "upbit|ETH|KRW", "coinbase|USDT|USD"],
  alerts: [],
  holdings: [],
  sales: [],
  days: [],
  log: [],
  logN: 0,
  logSeen: 0,
  settings: {
    theme: "system", awake: false, krw: true, color: "kr", chart: "line", home: "fav",
    sound: "chime", voice: true, notify: false, push: false, hideAmount: false, surge: 0,
    jumpUp: true, jumpDown: false, jumpUpbit: true, jumpBithumb: false, brief: false, briefAt: 480, ma: true,
  },
  lastEx: "upbit",
};

export const isKey = (k: unknown): k is string => typeof k === "string" && /^[a-z]+\|[^|]{1,30}\|[A-Z]{2,6}$/.test(k) && Object.keys(FEEDS).includes(k.split("|")[0]);
const pos = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n) && n > 0;

/** 저장본·백업 파일을 믿지 않고 모양이 맞는 것만 받는다 */
export function clean(raw: unknown): State {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<State>;
  const s = { ...DEFAULTS.settings } as Record<string, unknown>;
  const allowed: Record<string, unknown[]> = {
    theme: ["system", "dark", "light"], color: ["kr", "global"], chart: ["line", "candle"],
    home: ["fav", "ex", "prem", "cap"], sound: ["chime", "bell", "pulse", "off"],
    awake: [true, false], krw: [true, false], notify: [true, false], voice: [true, false], push: [true, false], hideAmount: [true, false], surge: [0, 3, 5, 10],
    jumpUp: [true, false], jumpDown: [true, false], jumpUpbit: [true, false], jumpBithumb: [true, false], brief: [true, false], ma: [true, false],
  };
  for (const [k, ok] of Object.entries(allowed)) {
    const v = (r.settings as unknown as Record<string, unknown> | undefined)?.[k];
    if (ok.includes(v)) s[k] = v;
  }
  const at = (r.settings as Settings | undefined)?.briefAt;
  if (Number.isInteger(at) && at! >= 0 && at! < 1440) s.briefAt = at;
  const fin = (...n: unknown[]) => n.every((x) => typeof x === "number" && Number.isFinite(x));
  return {
    v: 1,
    favs: Array.isArray(r.favs) ? [...new Set(r.favs.filter(isKey))] : DEFAULTS.favs,
    alerts: (Array.isArray(r.alerts) ? r.alerts : [])
      .filter((a) => a && isKey(a.key) && goodRule(a))
      .map((a) => ({ id: String(a.id || uid()), key: a.key, kind: KINDS.includes(a.kind) ? a.kind : "price", dir: a.dir, price: a.price, every: [0, 1, 5, 60].includes(a.every) ? a.every : 0, on: !!a.on, lastAt: pos(a.lastAt) ? a.lastAt : undefined, rev: pos(a.rev) ? a.rev : undefined })),
    holdings: (Array.isArray(r.holdings) ? r.holdings : [])
      .filter((h) => h && isKey(h.key) && pos(h.qty) && pos(h.avg))
      .map((h) => ({ id: String(h.id || uid()), key: h.key, qty: h.qty, avg: h.avg })),
    sales: (Array.isArray(r.sales) ? r.sales : [])
      .filter((x) => x && isKey(x.key) && pos(x.qty) && pos(x.avg) && pos(x.price) && pos(x.won) && pos(x.at)).slice(-2000)
      .map((x) => ({ id: String(x.id || uid()), key: x.key, qty: x.qty, avg: x.avg, price: x.price, won: x.won, at: x.at })),
    days: (Array.isArray(r.days) ? r.days : [])
      .filter((x) => x && /^20\d\d-\d\d-\d\d$/.test(x.d) && fin(x.v, x.c, x.r) && x.v >= 0).slice(-1500)
      .map((x) => ({ d: x.d, v: x.v, c: x.c, r: x.r })),
    log: (Array.isArray(r.log) ? r.log : [])
      .filter((x) => x && pos(x.at) && [x.tag, x.title, x.body].every((t) => typeof t === "string" && t.length < 500)).slice(-100)
      .map((x) => ({ at: x.at, tag: x.tag, title: x.title, body: x.body, key: isKey(x.key) ? x.key : undefined, price: pos(x.price) ? x.price : undefined })),
    logN: pos(r.logN) ? r.logN : 0,
    logSeen: pos(r.logSeen) ? r.logSeen : 0,
    settings: s as unknown as Settings,
    lastEx: r.lastEx && Object.keys(FEEDS).includes(r.lastEx) ? (r.lastEx as ExId) : "upbit",
  };
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

function read(): State {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? clean(JSON.parse(raw)) : DEFAULTS;
  } catch {
    return DEFAULTS;
  }
}
let state = read();
const subs = new Set<() => void>();
export const getState = () => state;
/** 저장에 실패하면 false (저장 공간 부족, 비공개 모드 등) */
export function update(fn: (s: State) => Partial<State>): boolean {
  state = { ...state, ...fn(state) };
  let ok = true;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    ok = false;
  }
  subs.forEach((f) => f());
  return ok;
}
export const setSetting = <K extends keyof Settings>(k: K, v: Settings[K]) =>
  update((s) => ({ settings: { ...s.settings, [k]: v } }));
const sub = (f: () => void) => (subs.add(f), () => void subs.delete(f));
export const subscribe = sub;
export function useStore<T>(pick: (s: State) => T): T {
  return useSyncExternalStore(sub, () => pick(state));
}
// 다른 탭에서 바꾼 내용 반영
addEventListener("storage", (e) => {
  if (e.key === KEY) {
    state = read();
    subs.forEach((f) => f());
  }
});
export const toggleFav = (key: string) =>
  update((s) => ({ favs: s.favs.includes(key) ? s.favs.filter((k) => k !== key) : [...s.favs, key] }));
