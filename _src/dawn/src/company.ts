/** 내 배송 회사: 기사를 뽑아 구역에 보내고, 라이벌에게서 구역을 빼앗는다 */
import type { State } from "./engine";
import { costOf, wageOf, ym } from "./world";
import { won } from "./fmt";

export type Trait = "fast" | "kind" | "road" | "sell" | "dawn" | "power";
export const TRAITS: Record<Trait, [string, string]> = { fast: ["빠른 발", "힘 +15%"], kind: ["친절왕", "구역을 덜 뺏겨요"], road: ["길눈", "새 구역에서 힘 +30%"], sell: ["장사꾼", "그 구역 수입 +20%"], dawn: ["새벽형", "2015년부터 힘 +35%"], power: ["장사", "대결 승률 +10%"] };
export interface Staff { id: number; name: string; look: string; star: number; lv: number; xp: number; trait: Trait; at: string | null }
export interface Fight { zone: string; until: number }
export interface Co { name: string; since: number; staff: Staff[]; cand: Staff[]; zone: Record<string, number>; up: Record<string, number>; fight: Fight | null; next: number; uid: number; goal: number; profit: number; won: number; fresh: number; ipo?: boolean; raid: number }
export interface Zone { id: string; name: string; what: string; vol: number; r: number; from: number; rival: number }
const Z = (id: string, name: string, what: string, vol: number, r: number, rival: number, from = "9801"): Zone => ({ id, name, what, vol: vol * 1e4, r, rival, from: ym(from) });
export const RIVALS: [string, string][] = [["번쩍택배", "#4b82e8"], ["황소물류", "#8a63d8"], ["로켓너구리", "#2fb98a"]];
export const ZONES: Zone[] = [
  Z("home", "우리 동네", "반지하 골목과 402호 할머니", 520, 2.2, 0), Z("hill", "언덕 동네", "계단이 많지만 정이 많다", 750, 5, 1), Z("market", "시장 골목", "새벽 두 시부터 시끌벅적", 1100, 9, 0), Z("campus", "대학가", "늦잠 자는 고객이 절반", 1600, 15, 1),
  Z("newtown", "신도시", "아파트 숲, 엘리베이터 천국", 2300, 25, 0), Z("gangnam", "강남", "빌딩마다 경비실이 세 개", 3300, 40, 1), Z("factory", "공장 단지", "상자가 사람보다 크다", 4800, 62, 1, "0301"), Z("busan", "부산 바닷가", "오르막과 갈매기", 7000, 92, 0, "0601"),
  Z("dawn", "전국 새벽길", "밤 11시 주문, 아침 7시 도착", 11000, 135, 2, "1501"), Z("world", "해외 직구", "바다 건너온 상자들", 17000, 190, 2, "1801"),
];
export const zoneOf = (id: string) => ZONES.find((z) => z.id === id)!;
export interface Up { id: string; name: string; what: string; base: number; max: number; from: number }
export const UPS: Up[] = [
  { id: "hub", name: "물류센터", what: "직원 자리 +2, 좋은 지원자가 와요", base: 150e4, max: 6, from: 0 }, { id: "car", name: "회사 트럭", what: "모든 직원 힘 +18%", base: 250e4, max: 8, from: 0 },
  { id: "app", name: "배송 앱", what: "모든 구역 수입 +12%", base: 3000e4, max: 5, from: ym("0901") }, { id: "robot", name: "분류 로봇", what: "월급이 9%씩 줄고 힘 +10%", base: 2e8, max: 5, from: ym("1601") },
];
export const upCost = (s: State, u: Up) => u.base * 2.1 ** (s.co!.up[u.id] || 0) * costOf(s.t);
export const seats = (c: Co) => 3 + (c.up.hub || 0) * 2;
export const START = 80e4;
const NAMES = "민재 소라 덕수 하늘 영호 미란 태식 보람 준기 은주 상철 나래 광수 혜진 동훈 순이 기범 다솜 창민 유리 병철 가람 진수 옥자 성우 해란 만복 슬기 철민 정아".split(" "), LOOKS = ["young", "tenant", "gi", "bro", "granny", "boss"], T = Object.keys(TRAITS) as Trait[];
const R = Math.random;
const roll = (c: Co, luck = 0): Staff => { const h = (c.up.hub || 0) + luck, x = R() * 100, star = x < .6 + h * .9 ? 5 : x < 4 + h * 2.6 ? 4 : x < 20 + h * 5 ? 3 : x < 55 + h * 4 ? 2 : 1; return { id: c.uid++, name: NAMES[Math.floor(R() * NAMES.length)], look: LOOKS[Math.floor(R() * LOOKS.length)], star, lv: 1, xp: 0, trait: T[Math.floor(R() * T.length)], at: null }; };
const three = (c: Co, luck = 0) => { const a = [roll(c, luck), roll(c, luck), roll(c, luck)], l = [...LOOKS].sort(() => R() - .5), n = [...NAMES].sort(() => R() - .5); a.forEach((x, i) => { x.look = l[i]; x.name = n[i]; }); return a; };
export const newCo = (s: State, name: string): Co => { const c: Co = { name, since: s.t, staff: [], cand: [], zone: { home: 12 }, up: {}, fight: null, next: s.t + 7, uid: 1, goal: 0, profit: 0, won: 0, fresh: s.t, raid: 0 }; c.cand = three(c); c.cand[0].star = 2; return c; };
export function found(s: State, name: string): string | null { if (s.co) return null; if (s.cash < START) return "돈이 모자라요"; s.cash -= START; s.co = newCo(s, name.trim().slice(0, 8) || "새벽택배"); return null; }

/** 특별한 직원: 지킨 사람이 찾아온다 */
export const joinable = (s: State): Omit<Staff, "id" | "lv" | "xp" | "at">[] => {
  const c = s.co; if (!c) return []; const has = (n: string) => c.staff.some((x) => x.name === n) || s.flag["join_" + n];
  return ([[s.reg.bro === "saved", { name: "동생 지훈", look: "bro", star: 4, trait: "sell" }], [s.reg.gi === "saved", { name: "기철이 형", look: "gi", star: 5, trait: "road" }], [!!s.flag.kid, { name: "그때 그 후배", look: "young", star: 4, trait: "fast" }]] as [boolean, { name: string; look: string; star: number; trait: Trait }][]).filter(([ok, x]) => ok && !has(x.name)).map(([, x]) => x);
};
export const hireCost = (s: State, x: { star: number }) => 15e4 * 2.6 ** (x.star - 1) * wageOf(s.t);
export const salary = (s: State, x: Staff) => 62e4 * 1.42 ** (x.star - 1) * (1 + x.lv * .05) * wageOf(s.t) * .91 ** (s.co!.up.robot || 0);
export function hire(s: State, id: number): string | null { const c = s.co!, x = c.cand.find((y) => y.id === id); if (!x) return null; if (c.staff.length >= seats(c)) return "자리가 없어요. 물류센터를 키워요"; const p = hireCost(s, x); if (s.cash < p) return "돈이 모자라요"; s.cash -= p; c.cand = c.cand.filter((y) => y !== x); c.staff.push(x); place(s, x); return null; }
export function join(s: State, name: string): string | null { const c = s.co!, x = joinable(s).find((y) => y.name === name); if (!x) return null; if (c.staff.length >= seats(c)) return "자리가 없어요. 물류센터를 키워요"; const y: Staff = { ...x, id: c.uid++, lv: 3, xp: 0, at: null }; s.flag["join_" + name] = 1; c.staff.push(y); place(s, y); return null; }
export function fire(s: State, id: number) { s.co!.staff = s.co!.staff.filter((x) => x.id !== id); }
export const adCost = (s: State) => 10e4 * (1 + (s.co!.up.hub || 0)) * wageOf(s.t);
export function advertise(s: State): string | null { const c = s.co!, p = adCost(s); if (s.cash < p) return "돈이 모자라요"; s.cash -= p; c.cand = three(c, 1); return null; }
export const trainCost = (s: State, x: Staff) => 12e4 * x.star * 1.28 ** (x.lv - 1) * wageOf(s.t);
export function train(s: State, id: number): string | null { const x = s.co!.staff.find((y) => y.id === id); if (!x) return null; if (x.lv >= 20) return "더 배울 게 없어요"; const p = trainCost(s, x); if (s.cash < p) return "돈이 모자라요"; s.cash -= p; x.lv++; return null; }
export function upgrade(s: State, id: string): string | null { const u = UPS.find((x) => x.id === id)!, c = s.co!, n = c.up[id] || 0; if (n >= u.max) return "가장 큰 단계예요"; const p = upCost(s, u); if (s.cash < p) return "돈이 모자라요"; s.cash -= p; c.up[id] = n + 1; return null; }

export const open = (s: State, z: Zone) => { const i = ZONES.indexOf(z); return s.t >= z.from && (i === 0 || (s.co!.zone[ZONES[i - 1].id] || 0) >= 40 || !!s.co!.zone[z.id]); };
export const power = (s: State, x: Staff, z?: Zone) => { const c = s.co!; let p = 1.62 ** (x.star - 1) * (1 + (x.lv - 1) * .14) * (1 + (c.up.car || 0) * .18) * (1 + (c.up.robot || 0) * .1); if (x.trait === "fast") p *= 1.15; if (x.trait === "dawn" && s.t >= ym("1501")) p *= 1.35; if (x.trait === "road" && z && (c.zone[z.id] || 0) < 40) p *= 1.3; return p; };
export const zonePower = (s: State, z: Zone) => s.co!.staff.filter((x) => x.at === z.id).reduce((a, x) => a + power(s, x, z), 0);
export const rivalPower = (s: State, z: Zone) => z.r * (.8 + Math.max(0, s.t - z.from) / 520);
const goalShare = (s: State, z: Zone) => { const p = zonePower(s, z); return p ? 100 * Math.min(1, 1.22 * p / (p + rivalPower(s, z))) : 0; };
/** 지금 이대로면 이 구역은 어디까지 갈까 */
export const forecast = goalShare;
export const zoneIncome = (s: State, z: Zone, share = s.co!.zone[z.id] || 0) => z.vol * wageOf(s.t) * share / 100 * (1 + (s.co!.up.app || 0) * .12) * (s.co!.staff.some((x) => x.at === z.id && x.trait === "sell") ? 1.2 : 1) * (1 + (share >= 80 ? .25 : 0));
export const profitOf = (s: State) => (s.co ? ZONES.reduce((a, z) => a + zoneIncome(s, z), 0) * .72 - s.co.staff.reduce((a, x) => a + salary(s, x), 0) : 0);
/** 회사 값: 요즘 평균 한 달 이익의 40배와 시설 값 */
export const valueOf = (s: State) => (s.co ? Math.max(0, s.co.profit) * 40 * (s.co.ipo ? 1.6 : 1) + UPS.reduce((a, u) => { let v = 0; for (let i = 0; i < (s.co!.up[u.id] || 0); i++) v += u.base * 2.1 ** i; return a + v * .3; }, 0) : 0);
/** 새로 온 사람은 이익이 가장 많이 늘 구역으로 */
function place(s: State, x: Staff) { let best: string | null = null, top = -1e18; for (const z of ZONES) if (open(s, z)) { const a = zoneIncome(s, z, goalShare(s, z)); x.at = z.id; const v = zoneIncome(s, z, goalShare(s, z)) - a; x.at = null; if (v > top) { top = v; best = z.id; } } x.at = best; }
export function autoPlace(s: State) { const c = s.co!; c.staff.forEach((x) => { x.at = null; }); [...c.staff].sort((a, b) => power(s, b) - power(s, a)).forEach((x) => place(s, x)); }

export const GOALS: { t: string; ok: (s: State, c: Co) => boolean; get: string; give: (s: State) => void }[] = (() => {
  const own = (n: number) => (_: State, c: Co) => Object.values(c.zone).filter((x) => x >= 60).length >= n, cash = (n: number): [string, (s: State) => void] => [`${won(n)}원`, (s) => { s.cash += n * wageOf(s.t); }], p: [string, (s: State) => void] = ["기억 조각 1개", (s) => { s.piece++; }];
  const g = (t: string, ok: (s: State, c: Co) => boolean, [get, give]: [string, (s: State) => void]) => ({ t, ok, get, give });
  return [g("첫 직원 뽑기", (_, c) => c.staff.length >= 1, cash(50e4)), g("우리 동네 60% 차지", (_, c) => (c.zone.home || 0) >= 60, p), g("직원 3명", (_, c) => c.staff.length >= 3, cash(100e4)), g("라이벌과 대결에서 1번 이기기", (_, c) => c.won >= 1, cash(200e4)), g("구역 2곳에서 60%", own(2), p), g("물류센터 한 번 키우기", (_, c) => (c.up.hub || 0) >= 1, cash(300e4)), g("별 4개 직원 데려오기", (_, c) => c.staff.some((x) => x.star >= 4), cash(500e4)), g("한 달 이익 1,000만원", (s) => profitOf(s) >= 1e7, p), g("구역 4곳에서 60%", own(4), p), g("직원 8명", (_, c) => c.staff.length >= 8, cash(2000e4)), g("대결 10번 이기기", (_, c) => c.won >= 10, cash(3000e4)), g("한 달 이익 1억원", (s) => profitOf(s) >= 1e8, p), g("구역 6곳에서 60%", own(6), p), g("별 5개 직원 데려오기", (_, c) => c.staff.some((x) => x.star >= 5), cash(1e8)), g("구역 8곳에서 60%", own(8), p), g("한 달 이익 10억원", (s) => profitOf(s) >= 1e9, cash(5e8)), g("전국 새벽길 60% 차지", (_, c) => (c.zone.dawn || 0) >= 60, p), g("모든 구역에서 60%", own(10), cash(2e9))];
})();
export function claim(s: State): string | null { const c = s.co!, g = GOALS[c.goal]; if (!g || !g.ok(s, c)) return null; g.give(s); c.goal++; return g.get; }
export const ipoOk = (s: State) => !!s.co && !s.co.ipo && profitOf(s) >= 3e8;
export function ipo(s: State) { const v = valueOf(s) * .3; s.co!.ipo = true; s.cash += v; return v; }

/** 대결 */
export const need = (s: State, z: Zone) => 13 + Math.min(12, ZONES.indexOf(z) * 1.3 | 0);
export const odds = (s: State, z: Zone) => { const p = zonePower(s, z); return Math.max(.12, Math.min(.93, .22 + .75 * p / (p + rivalPower(s, z)) + (s.co!.staff.some((x) => x.at === z.id && x.trait === "power") ? .1 : 0))); };
export const bribe = (s: State, z: Zone) => Math.max(40e4 * wageOf(s.t), z.vol * wageOf(s.t) * .22);
export function settleFight(s: State, zone: string, win: boolean, attack: boolean) { const c = s.co!, old = c.zone[zone] || 0; c.zone[zone] = Math.max(0, Math.min(100, old + (win ? (attack ? 22 : 12) : attack ? -4 : -18))); if (win) c.won++; if (!attack) c.fight = null; c.raid = s.t; const d = c.zone[zone] - old; c.staff.forEach((x) => { if (x.at === zone) x.xp += win ? 3 : 1; }); return d; }

/** 한 달. 이익을 돌려준다 */
export function monthCo(s: State, notes: string[]): number {
  const c = s.co!; if (c.fight) { const f = c.fight.zone; settleFight(s, f, R() < odds(s, zoneOf(f)), false); }
  for (const z of ZONES) { const o = c.zone[z.id] || 0; if (!open(s, z) && !o) continue; const g = goalShare(s, z), kind = c.staff.some((x) => x.at === z.id && x.trait === "kind"), v = o + (g - o) * (g < o ? (kind ? .05 : .1) : .13); if (v > .5 || o) c.zone[z.id] = v; if (o < 60 && v >= 60) notes.push(`${z.name}의 1등 택배가 됐어요!`); if (o >= 60 && v < 60) notes.push(`${z.name}에서 1등을 내줬어요`); }
  for (const x of c.staff) if (x.at) { x.xp++; if (x.xp >= 5 + x.lv * 3 && x.lv < 20) { x.xp = 0; x.lv++; if (x.lv % 5 === 0) notes.push(`${x.name} 기사가 ${x.lv}단계가 됐어요`); } }
  if (s.t % 2 === 0 || c.cand.length < 1) { c.cand = three(c); c.fresh = s.t; const b = c.cand.find((x) => x.star >= 4); if (b) notes.push(`별 ${b.star}개 지원자가 왔어요!`); }
  if (!c.fight && s.t >= c.next && !s.over) { const own = ZONES.filter((z) => (c.zone[z.id] || 0) >= 25); if (own.length) { c.fight = { zone: own[Math.floor(R() * own.length)].id, until: s.t }; } c.next = s.t + 9 + Math.floor(R() * 7); }
  const p = profitOf(s); c.profit += (p - c.profit) * .15; return p;
}
