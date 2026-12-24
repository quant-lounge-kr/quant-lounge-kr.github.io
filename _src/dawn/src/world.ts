// 시세와 시대. 주식·코인·금·환율은 실제 월별 기록(prices.ts), 집값·금리·임금은 큰 흐름을 본뜬 값.
import { PX } from "./prices";
import { COIN, KR, SAFE, US } from "./stocks";
export const T0 = 1998;
export const LAST = 347; // 2026년 12월
export const ym = (s: string | number) => {
  const v = String(s).padStart(4, "0");
  const y = Number(v.slice(0, 2));
  return ((y > 90 ? 1900 : 2000) + y - T0) * 12 + Number(v.slice(2)) - 1;
};
export const yearOf = (t: number) => T0 + Math.floor(t / 12);
export const monthOf = (t: number) => (t % 12) + 1;

type Key = [number, number];
const keys = (s: string): Key[] => s.split(",").map((p) => { const [a, b] = p.trim().split(" "); return [ym(a), Number(b)]; });
const at = (k: Key[], t: number, log = true) => {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (t <= k[i][0]) {
    const [a, x] = k[i - 1], [b, y] = k[i], f = (t - a) / (b - a);
    return log ? Math.exp(Math.log(x) + (Math.log(y) - Math.log(x)) * f) : x + (y - x) * f;
  }
  return k[k.length - 1][1];
};

export type Group = "kr" | "us" | "safe" | "coin";
export interface Asset { id: string; name: string; what: string; group: Group; cap: [number, number]; frac?: boolean }
const CAP: Record<string, [number, number]> = { a: [100e8, 9e12], b: [20e8, 1.5e12], c: [5e8, 2e11], d: [2e8, 3e10] };
const list = (raw: string, group: Group): Asset[] => raw.split("\n").map((l) => { const [id, name, what, size] = l.split("|"); return { id, name, what, group, cap: group === "coin" ? [2e8, size === "a" ? 5e12 : 8e11] : CAP[size], frac: group === "coin" || id === "GOLD" || id === "USD" || id === "KOSPI" }; });
export const ASSETS: Asset[] = [...list(KR, "kr"), ...list(SAFE, "safe"), ...list(US, "us"), ...list(COIN, "coin")];

export function rng(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(r() || 1e-9)) * Math.cos(6.283185307 * r());
const HORIZON = LAST + 1 + 240;

export interface Market { from: Record<string, number>; end: Record<string, number>; p: Record<string, Float64Array> }
const REAL = new Map(ASSETS.map((a) => { const [from, raw] = PX[a.id], v = raw.split(" ").map(Number), d = v.slice(-60).map((x, i, l) => (i ? Math.log(x / l[i - 1]) : 0)); return [a.id, { from, v, vol: Math.min(.16, Math.max(.015, Math.sqrt(d.reduce((q, x) => q + x * x, 0) / d.length))) }] as const; }));
/** 2026년 12월까지는 실제 값 그대로. 그 뒤는 아무도 모르니 판마다 다르게 */
export function makeMarket(seed: number): Market {
  const m: Market = { from: {}, end: {}, p: {} };
  ASSETS.forEach((a, n) => {
    const { from, v, vol } = REAL.get(a.id)!, r = rng(seed + n * 7919), p = new Float64Array(HORIZON).fill(v[0]); p.set(v, from);
    m.from[a.id] = from; m.end[a.id] = from + v.length <= LAST ? from + v.length : 1e9;
    for (let t = from + v.length; t < HORIZON; t++) p[t] = p[t - 1] * Math.exp(.004 - vol * vol / 2 + vol * gauss(r));
    m.p[a.id] = p;
  });
  return m;
}

export interface Estate { id: string; name: string; what: string; k: string; yield: number; max: number; rest: number; tier: number }
export const ESTATES: Estate[] = [
  { id: "villa", name: "언덕 위 빌라", what: "방 두 칸, 엘리베이터 없음", yield: .055, max: 5, rest: 18, tier: 2, k: "9801 45000000,9811 39000000,0101 50000000,0612 90000000,1301 120000000,2001 170000000,2201 240000000,2612 225000000" },
  { id: "newtown", name: "신도시 아파트", what: "25평, 지하철 10분", yield: .035, max: 5, rest: 22, tier: 3, k: "9801 90000000,9811 72000000,0112 140000000,0612 390000000,1306 300000000,1712 400000000,2110 880000000,2301 620000000,2612 800000000" },
  { id: "gangnam", name: "강남 재건축 아파트", what: "낡았지만 땅이 비싸다", yield: .015, max: 3, rest: 25, tier: 4, k: "9801 170000000,9811 132000000,0112 320000000,0612 1100000000,1212 780000000,1712 1450000000,2110 2600000000,2301 2050000000,2612 3800000000" },
  { id: "shop", name: "사거리 상가건물", what: "1층은 편의점", yield: .05, max: 3, rest: 0, tier: 0, k: "9801 400000000,9811 290000000,0612 1000000000,1212 1400000000,2112 4500000000,2301 3800000000,2612 4300000000" },
  { id: "depot", name: "고속도로 옆 물류창고", what: "택배가 모이는 곳", yield: .068, max: 3, rest: 0, tier: 0, k: "0501 600000000,1312 1200000000,2112 4000000000,2312 2900000000,2612 3400000000" },
];
const EK = ESTATES.map((e) => keys(e.k));
export const estateFrom = (id: string) => EK[ESTATES.findIndex((e) => e.id === id)][0][0];
export const estatePrice = (id: string, t: number) => {
  const i = ESTATES.findIndex((e) => e.id === id), over = Math.max(0, t - LAST);
  return Math.round(at(EK[i], t) * (1 + Math.sin(over / 9) * .12 * Math.min(1, over / 12)) / 1e5) * 1e5;
};
const RATE = keys("9801 17,9902 10,0106 7.5,0406 5.8,0809 7.4,0906 5,1506 3.1,2006 2.6,2212 5.8,2406 4.7,2612 4.2");
export const rateOf = (t: number) => at(RATE, t, false) + 1;
const WAGE = keys("9801 1,0301 1.35,0801 1.7,1301 2.05,1801 2.55,2101 3.1,2612 3.6");
export const wageOf = (t: number) => at(WAGE, t, false);
const COST = keys("9801 1,0301 1.25,0801 1.5,1301 1.8,1801 2.05,2201 2.4,2612 2.9");
export const costOf = (t: number) => at(COST, t, false);

export interface Ride { id: string; name: string; what: string; price: number; from: number; mul: number; ease: number }
export const RIDES: Ride[] = [
  { id: "bike", name: "중고 오토바이", what: "비 오는 날엔 비를 맞는다", price: 0, from: 0, mul: 1, ease: 0 },
  { id: "van", name: "작은 승합차", what: "박스가 젖지 않는다", price: 3_800_000, from: 0, mul: 1.35, ease: 1 },
  { id: "truck", name: "1톤 트럭", what: "하루 200개를 싣는다", price: 11_000_000, from: 0, mul: 1.75, ease: 2 },
  { id: "cold", name: "냉장 탑차", what: "새벽배송 시대의 차", price: 27_000_000, from: ym("1101"), mul: 2.25, ease: 3 },
  { id: "ev", name: "전기 탑차", what: "조용하고, 기름값이 없다", price: 45_000_000, from: ym("2006"), mul: 2.8, ease: 4.5 },
];
