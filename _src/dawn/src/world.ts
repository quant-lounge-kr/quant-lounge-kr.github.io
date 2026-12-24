// 시세와 시대. 실제 역사의 큰 흐름을 본떠 새로 지은 가상 시세다. 회사 이름은 모두 지어낸 것.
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
export interface Asset { id: string; name: string; what: string; group: Group; k: string; vol: number; cap: [number, number]; end?: string; frac?: boolean; unit?: string }
const E8 = 1e8;
export const ASSETS: Asset[] = [
  { id: "hanbit", name: "한빛전자", what: "반도체·휴대폰", group: "kr", vol: .045, cap: [100 * E8, 9e12], k: "9801 1000,9806 650,9912 4500,0009 2700,0112 4200,0604 13000,0711 10500,0810 8200,1101 19000,1301 30000,1508 22000,1711 56000,1901 38000,2101 88000,2209 53000,2407 86000,2411 53000,2512 118000,2612 150000" },
  { id: "nuri", name: "누리반도체", what: "메모리 반도체", group: "kr", vol: .07, cap: [50 * E8, 5e12], k: "9801 4000,9912 24000,0112 5200,0303 2400,0606 32000,0812 6500,1407 48000,1605 26000,1805 92000,1901 60000,2102 140000,2209 80000,2407 230000,2512 600000,2612 720000" },
  { id: "taebaek", name: "태백자동차", what: "승용차·트럭", group: "kr", vol: .055, cap: [50 * E8, 2e12], k: "9801 9000,9809 5500,9912 21000,0012 11000,0512 90000,0811 36000,1204 265000,1811 95000,2003 72000,2101 255000,2209 170000,2406 280000,2612 310000" },
  { id: "baekdu", name: "백두제철", what: "철강", group: "kr", vol: .05, cap: [50 * E8, 1e12], k: "9801 38000,9806 44000,0012 78000,0303 100000,0710 700000,0811 280000,1001 600000,1601 165000,1802 380000,2003 150000,2307 640000,2412 255000,2612 340000" },
  { id: "donghae", name: "동해조선", what: "배 만드는 회사", group: "kr", vol: .07, cap: [20 * E8, 8e11], k: "9801 9000,9809 5000,0303 9500,0710 480000,0811 130000,1104 510000,1601 85000,2011 90000,2212 115000,2406 190000,2508 480000,2612 560000" },
  { id: "gaon", name: "가온은행", what: "은행", group: "kr", vol: .05, cap: [30 * E8, 8e11], k: "9801 7000,9806 3500,9907 21000,0010 11000,0212 32000,0710 78000,0902 24000,1101 60000,2003 30000,2201 60000,2401 54000,2508 115000,2612 135000" },
  { id: "bungae", name: "번개통신", what: "무료 인터넷 전화", group: "kr", vol: .13, cap: [2 * E8, 15 * E8], k: "9801 420,9809 380,9906 2600,9911 15000,0003 32000,0012 2400,0112 1100,0312 120", end: "0406" },
  { id: "parang", name: "파란창", what: "검색·쇼핑 포털", group: "kr", vol: .065, cap: [15 * E8, 2e12], k: "0210 2600,0401 9500,0408 6200,0711 60000,0810 21000,1101 42000,1403 160000,1801 180000,1811 115000,2107 440000,2210 165000,2408 165000,2506 270000,2612 240000" },
  { id: "daltokki", name: "달토끼게임즈", what: "온라인 게임", group: "kr", vol: .08, cap: [10 * E8, 6e11], k: "0007 14000,0112 26000,0312 68000,0812 48000,1110 350000,1411 135000,1712 450000,2102 1000000,2210 340000,2412 185000,2612 230000" },
  { id: "goun", name: "고운결화장품", what: "화장품", group: "kr", vol: .06, cap: [10 * E8, 4e11], k: "0606 26000,0812 58000,1301 110000,1507 420000,1610 380000,1712 300000,1911 180000,2106 280000,2210 95000,2405 190000,2612 150000" },
  { id: "hangeoreum", name: "한걸음택배", what: "우리가 나르는 바로 그 택배", group: "kr", vol: .055, cap: [10 * E8, 3e11], k: "0101 6500,0711 82000,0811 38000,1101 78000,1507 205000,1903 160000,2003 115000,2010 185000,2210 85000,2401 135000,2412 82000,2612 105000" },
  { id: "byeolmuri", name: "별무리엔터", what: "가수·공연", group: "kr", vol: .085, cap: [5 * E8, 2e11], k: "0208 3500,0810 900,1010 17000,1208 65000,1701 23000,1910 32000,2111 80000,2305 135000,2408 62000,2506 145000,2612 125000" },
  { id: "chamdeul", name: "참들식품", what: "라면·간식", group: "kr", vol: .06, cap: [5 * E8, 4e11], k: "9801 6000,9806 3200,0312 9000,0710 24000,1212 28000,1506 26000,1612 42000,1812 70000,2212 125000,2401 210000,2406 660000,2509 1450000,2612 1250000" },
  { id: "bolt", name: "볼트소재", what: "배터리 재료", group: "kr", vol: .1, cap: [5 * E8, 6e11], k: "1503 11000,1712 34000,2003 14000,2111 110000,2212 95000,2307 880000,2408 160000,2504 95000,2612 150000" },
  { id: "haneul", name: "하늘소테크", what: "로봇 부품 (작은 회사)", group: "kr", vol: .11, cap: [3 * E8, 800 * E8], k: "", },
  { id: "morae", name: "모래시계소프트", what: "작은 소프트웨어 회사", group: "kr", vol: .11, cap: [3 * E8, 800 * E8], k: "" },
  { id: "dure", name: "두레바이오", what: "작은 신약 회사", group: "kr", vol: .11, cap: [3 * E8, 800 * E8], k: "" },
  { id: "fund", name: "한국 전체 펀드", what: "큰 회사 200곳에 골고루", group: "safe", vol: .035, cap: [500 * E8, 9e13], frac: true, unit: "좌", k: "9801 5200,9806 3400,9912 13500,0109 6300,0204 11800,0303 7100,0710 26500,0810 13500,1104 29500,1601 25500,1801 33500,2003 23500,2106 44000,2209 28500,2407 38500,2412 32000,2512 58000,2612 66000" },
  { id: "gold", name: "금 1돈", what: "나라가 흔들릴 때 오른다", group: "safe", vol: .025, cap: [100 * E8, 5e12], frac: true, unit: "돈", k: "9801 52000,9803 58000,9908 41000,0201 46000,0801 125000,0902 190000,1109 245000,1512 165000,1908 235000,2008 305000,2210 300000,2404 430000,2510 800000,2612 850000" },
  { id: "orchard", name: "오차드", what: "미국 · 휴대폰과 컴퓨터", group: "us", vol: .05, cap: [100 * E8, 2e13], k: "9801 130,0003 1150,0210 270,0412 1000,0712 5400,0901 3300,1209 23500,1306 14500,1507 32000,1605 26500,1809 60000,2001 88000,2112 210000,2212 170000,2412 360000,2612 390000" },
  { id: "graphicone", name: "그래픽원", what: "미국 · 게임용 그래픽 칩", group: "us", vol: .08, cap: [30 * E8, 1e13], k: "9901 40,0112 700,0210 90,0710 900,0811 190,1506 560,1809 7800,1812 3800,2111 38000,2210 17000,2306 56000,2406 172000,2504 150000,2510 285000,2612 270000" },
  { id: "river", name: "리버닷컴", what: "미국 · 인터넷 서점", group: "us", vol: .065, cap: [50 * E8, 1e13], k: "9801 420,9912 6000,0109 380,0710 4400,0811 2700,1409 17000,1809 112000,1812 80000,2107 215000,2212 107000,2412 320000,2612 330000" },
  { id: "electra", name: "일렉트라", what: "미국 · 전기차", group: "us", vol: .095, cap: [20 * E8, 6e12], k: "1007 1500,1303 2700,1408 19500,1906 15500,2001 45000,2111 470000,2301 145000,2307 370000,2404 210000,2412 630000,2504 380000,2612 560000" },
  { id: "bitcoin", name: "비트코인", what: "인터넷 돈", group: "coin", vol: .13, cap: [2 * E8, 5e12], frac: true, unit: "개", k: "1107 15000,1111 3200,1304 150000,1311 1250000,1501 250000,1701 1200000,1712 19000000,1812 4200000,1907 13000000,2003 7600000,2104 76000000,2107 38000000,2111 78000000,2211 22500000,2403 98000000,2510 168000000,2612 130000000" },
];
export const FATES = ["star", "meh", "bust"] as const;
export type Fate = (typeof FATES)[number];
const FATE_K: Record<Fate, string> = {
  star: "0903 1200,1212 2600,1601 9000,1901 34000,2107 210000,2210 130000,2612 420000",
  meh: "0903 1200,1212 1900,1601 1500,1901 2400,2107 4200,2210 2300,2612 3100",
  bust: "0903 1200,1103 5200,1306 9800,1508 14500,1609 2200,1709 150",
};
export const SMALL = ["haneul", "morae", "dure"];

export function rng(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(r() || 1e-9)) * Math.cos(6.283185307 * r());
const HORIZON = LAST + 1 + 240;

export interface Market { from: Record<string, number>; end: Record<string, number>; p: Record<string, Float64Array>; fate: Record<string, Fate> }
export function makeMarket(seed: number): Market {
  const m: Market = { from: {}, end: {}, p: {}, fate: {} };
  const r0 = rng(seed ^ 0x51ed27);
  const f = [...FATES]; for (let i = 2; i > 0; i--) { const j = Math.floor(r0() * (i + 1)); [f[i], f[j]] = [f[j], f[i]]; }
  SMALL.forEach((id, i) => { m.fate[id] = f[i]; });
  ASSETS.forEach((a, n) => {
    const fate = m.fate[a.id], k = keys(fate ? FATE_K[fate] : a.k), r = rng(seed + n * 7919);
    m.from[a.id] = k[0][0]; m.end[a.id] = fate === "bust" ? ym("1712") : a.end ? ym(a.end) : 1e9;
    const p = new Float64Array(HORIZON); let x = 0, tail = 0;
    for (let t = 0; t < HORIZON; t++) {
      if (t > k[0][0]) x = .8 * x + a.vol * gauss(r) * .9;
      if (t > LAST) tail += .003 - a.vol * a.vol / 2 + a.vol * 1.25 * gauss(r); // 회귀자도 모르는 미래
      p[t] = at(k, t) * Math.exp(x + tail);
    }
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
