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
export interface Settings {
  theme: "system" | "dark" | "light";
  awake: boolean;
  krw: boolean;
  color: "kr" | "global";
  chart: "line" | "candle";
  home: "fav" | "ex" | "prem" | "cap";
  sound: "chime" | "bell" | "pulse" | "off";
  notify: boolean;
  /** 폰을 잠가도 오는 알림 */
  push: boolean;
  hideAmount: boolean;
  /** 업비트 급등 알림: 0 = 끔, 그 외 = 5분 상승률(%) */
  surge: number;
}
export interface State {
  v: 1;
  favs: string[];
  alerts: Alert[];
  holdings: Holding[];
  settings: Settings;
  lastEx: ExId;
}

const KEY = "coin-lounge-v1";
export const DEFAULTS: State = {
  v: 1,
  favs: ["upbit|BTC|KRW", "binance|BTC|USDT", "upbit|ETH|KRW", "coinbase|USDT|USD"],
  alerts: [],
  holdings: [],
  settings: {
    theme: "system", awake: false, krw: true, color: "kr", chart: "line", home: "fav",
    sound: "chime", notify: false, push: false, hideAmount: false, surge: 0,
  },
  lastEx: "upbit",
};

const isKey = (k: unknown): k is string => typeof k === "string" && /^[a-z]+\|[^|]{1,30}\|[A-Z]{2,6}$/.test(k) && Object.keys(FEEDS).includes(k.split("|")[0]);
const pos = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n) && n > 0;

/** 저장본·백업 파일을 믿지 않고 모양이 맞는 것만 받는다 */
export function clean(raw: unknown): State {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<State>;
  const s = { ...DEFAULTS.settings } as Record<string, unknown>;
  const allowed: Record<string, unknown[]> = {
    theme: ["system", "dark", "light"], color: ["kr", "global"], chart: ["line", "candle"],
    home: ["fav", "ex", "prem", "cap"], sound: ["chime", "bell", "pulse", "off"],
    awake: [true, false], krw: [true, false], notify: [true, false], push: [true, false], hideAmount: [true, false], surge: [0, 3, 5, 10],
  };
  for (const [k, ok] of Object.entries(allowed)) {
    const v = (r.settings as unknown as Record<string, unknown> | undefined)?.[k];
    if (ok.includes(v)) s[k] = v;
  }
  return {
    v: 1,
    favs: Array.isArray(r.favs) ? [...new Set(r.favs.filter(isKey))] : DEFAULTS.favs,
    alerts: (Array.isArray(r.alerts) ? r.alerts : [])
      .filter((a) => a && isKey(a.key) && goodRule(a))
      .map((a) => ({ id: String(a.id || uid()), key: a.key, kind: KINDS.includes(a.kind) ? a.kind : "price", dir: a.dir, price: a.price, every: [0, 1, 5, 60].includes(a.every) ? a.every : 0, on: !!a.on, lastAt: pos(a.lastAt) ? a.lastAt : undefined, rev: pos(a.rev) ? a.rev : undefined })),
    holdings: (Array.isArray(r.holdings) ? r.holdings : [])
      .filter((h) => h && isKey(h.key) && pos(h.qty) && pos(h.avg))
      .map((h) => ({ id: String(h.id || uid()), key: h.key, qty: h.qty, avg: h.avg })),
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
