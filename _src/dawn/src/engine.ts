import { ASSETS, costOf, ESTATES, estateFrom, estatePrice, LAST, makeMarket, type Market, rateOf, RIDES, wageOf } from "./world";
import { type Ev, EVENTS, MEMOS, NEWS } from "./story";
import { ym } from "./world";
import { josa, won } from "./fmt";
import { type Co, monthCo, valueOf } from "./company";

export type Act = "work" | "study" | "body" | "people" | "home" | "rest";
export type Reg = "open" | "saved" | "lost";
export interface State {
  v: 2; co: Co | null; love?: number; seen: string[]; calm: number; seed: number; t: number; cash: number; debt: number;
  know: number; body: number; net: number; trust: number; fam: number; tired: number;
  piece: number; memo: string[]; plan: Act[]; ride: string; live: "semi" | "room" | string;
  hold: Record<string, { n: number; cost: number }>; est: Record<string, number>; estCost: Record<string, number>;
  reg: { bro: Reg; mom: Reg; gi: Reg }; flag: Record<string, number>; done: string[]; ev: string | null;
  bonus: number; played: number; best: number; drops: number; hist: number[]; worth: number;
  last: Report | null; sick: number; todo: string[]; over: boolean; free: boolean; runs: number; know4: number;
  at?: number; past?: number[]; // 저장한 때, 이 판을 시작하며 지운 판들 (기기끼리 맞출 때 씀)
}
export interface Report { t: number; lines: [string, number][]; notes: string[]; news: number; before: number; after: number; bad: boolean }

let mk: Market | null = null, mkSeed = -1;
export const market = (s: State) => { if (!mk || mkSeed !== s.seed) { mk = makeMarket(s.seed); mkSeed = s.seed; } return mk; };
export const asset = (id: string) => ASSETS.find((a) => a.id === id)!;
export const live = (s: State, id: string, t = s.t) => { const m = market(s); return t >= m.from[id] && t < m.end[id]; };
export const priceOf = (s: State, id: string, t = s.t) => market(s).p[id][Math.max(0, Math.min(t, market(s).p[id].length - 1))];
export const holdVal = (s: State, id: string) => (s.hold[id]?.n || 0) * (live(s, id) ? priceOf(s, id) : 0);
export const stockVal = (s: State) => Object.keys(s.hold).reduce((a, id) => a + holdVal(s, id), 0);
export const estVal = (s: State) => Object.keys(s.est).reduce((a, id) => a + s.est[id] * estatePrice(id, s.t), 0);
export const worthOf = (s: State) => s.cash + stockVal(s) + estVal(s) + valueOf(s) - s.debt;

const clamp = (x: number, a = 0, b = 100) => Math.max(a, Math.min(b, x));
export const gain = (s: State, k: "know" | "body" | "net", n: number) => {
  s[k] = clamp(s[k] + n);
  while (k === "know" && s.know4 < 4 && s.know >= (s.know4 + 1) * 20) { s.know4++; s.piece++; }
};
export const tire = (s: State, n: number) => { s.tired = clamp(s.tired + n); };
export const earn = (s: State, n: number) => { s.cash += n; };
export const pay = (s: State, n: number) => { s.cash -= n; };

export const slots = (s: State) => 3 + (s.body >= 40 ? 1 : 0) + (s.body >= 80 ? 1 : 0);
export const ride = (s: State) => RIDES.find((r) => r.id === s.ride)!;
const step1 = (v: number) => 2.6 * (1 - v / 118);
export const workPay = (s: State, n = 1) => {
  const base = 330_000 * wageOf(s.t) * ride(s).mul * (1 + s.net / 220) * (s.flag.rate ? 1.05 : 1) * (s.flag.cut ? .95 : 1) * (s.tired >= 70 ? .7 : 1);
  let sum = 0; for (let i = 0; i < n; i++) sum += base * [1, .85, .55, .35, .25][Math.min(i, 4)];
  return sum;
};
const soft = (s: State) => 1 - s.body / 260;
export const tireOf = (s: State, a: Act) => ({ work: (12 - ride(s).ease) * soft(s), study: 6 * soft(s), body: 5 * soft(s), people: 4 * soft(s), home: -8, rest: -26 })[a];
export const restOf = (s: State) => (s.live === "semi" ? 9 : s.live === "room" ? 15 : ESTATES.find((e) => e.id === s.live)!.rest) + (s.flag.dog ? 3 : 0) + (s.flag.wed ? 3 : 0) + (s.flag.meal ? 2 : 0);
export const rentOf = (s: State) => (s.live === "semi" ? 130_000 : s.live === "room" ? 300_000 : 60_000) * costOf(s.t);
export const costLive = (s: State) => 330_000 * costOf(s.t) * (1 + Math.min(1.5, Math.max(0, Math.log10(Math.max(1, s.worth / 1e8))) * .35));
export const rentIn = (s: State) => ESTATES.reduce((a, e) => a + Math.max(0, (s.est[e.id] || 0) - (s.live === e.id ? 1 : 0)) * estatePrice(e.id, s.t) * e.yield / 12, 0);
const DIV: Record<string, number> = { KOSPI: .018, "069500": .018, SPY: .015, SCHD: .034, QQQ: .006, "133690": .006, SOXX: .008, KO: .03, "033780": .045, "017670": .04, TSLA: 0, AMZN: 0, "207940": 0, "BRK-B": 0 };
/** 배당: 한 해치를 열둘로 나눠 매달 */
export const dividend = (s: State) => Object.keys(s.hold).reduce((a, id) => a + holdVal(s, id) * (DIV[id] ?? ({ kr: .015, safe: 0, us: .008, coin: 0 })[asset(id).group]) / 12, 0);
export const holdTax = (s: State) => estVal(s) * (estVal(s) > 12e8 ? .008 : .003) / 12;
export const loanRate = (s: State) => rateOf(s.t) - s.trust / 100;
export const loanCap = (s: State) => Math.floor((workPay({ ...s, tired: 0 }, 2) * 10 * (s.trust / 50) + estVal(s) * .6) / 1e5) * 1e5;
export const canBuy = (s: State, id: string): string | null => {
  const g = asset(id).group;
  if (g === "us" && s.know < 20) return "지식 20부터 살 수 있어요";
  if (g === "coin" && s.know < 30) return "지식 30부터 살 수 있어요";
  return null;
};
export const capOf = (s: State, id: string) => {
  const a = asset(id), f = market(s).from[id], x = clamp((s.t - f) / (LAST - f), 0, 1);
  return a.cap[0] * (a.cap[1] * .18 / a.cap[0]) ** x;
};
export const FEE = .003;

export function buy(s: State, id: string, amount: number): string | null {
  if (!live(s, id)) return "지금은 살 수 없어요";
  const no = canBuy(s, id); if (no) return no;
  const room = capOf(s, id) - holdVal(s, id), p = priceOf(s, id);
  if (room <= 0) return "이 종목은 더 살 수 없어요. 시장이 작아요";
  let use = Math.min(amount, s.cash, room), n = use / (1 + FEE) / p;
  if (!asset(id).frac) n = Math.floor(n);
  if (n <= 0 || use < 1) return "돈이 모자라요";
  use = n * p * (1 + FEE);
  const h = s.hold[id] || { n: 0, cost: 0 };
  s.cash -= use; s.hold[id] = { n: h.n + n, cost: h.cost + use }; s.worth = worthOf(s); todo(s, "stock");
  return null;
}
export function sell(s: State, id: string, part: number): number {
  const h = s.hold[id]; if (!h || !live(s, id)) return 0;
  let n = part >= 1 ? h.n : h.n * part; if (part < 1 && !asset(id).frac) n = Math.max(1, Math.floor(n));
  const got = n * priceOf(s, id) * (1 - FEE), f = n / h.n;
  s.cash += got;
  if (n >= h.n - 1e-9) delete s.hold[id]; else s.hold[id] = { n: h.n - n, cost: h.cost * (1 - f) };
  s.worth = worthOf(s); return got;
}
export function buyEstate(s: State, id: string, loan: boolean): string | null {
  const e = ESTATES.find((x) => x.id === id)!, p = estatePrice(id, s.t);
  if (s.t < estateFrom(id)) return "아직 없는 건물이에요";
  if ((s.est[id] || 0) >= e.max) return `${e.max}채까지만 살 수 있어요`;
  const l = loan ? Math.min(p * .6, Math.max(0, loanCap(s) + p * .6 - s.debt)) : 0, need = p * 1.03 - l;
  if (s.cash < need) return "돈이 모자라요";
  s.cash -= need; s.debt += l; s.est[id] = (s.est[id] || 0) + 1; s.estCost[id] = (s.estCost[id] || 0) + p;
  if (e.rest && (s.live === "semi" || s.live === "room" || ESTATES.find((x) => x.id === s.live)!.rest < e.rest)) s.live = id;
  s.worth = worthOf(s); todo(s, "home"); return null;
}
export function sellEstate(s: State, id: string, cut = 1): number {
  if (!s.est[id]) return 0;
  const got = estatePrice(id, s.t) * .96 * cut; s.cash += got; s.estCost[id] *= 1 - 1 / s.est[id]; s.est[id]--;
  if (!s.est[id]) { delete s.est[id]; delete s.estCost[id]; if (s.live === id) { const o = ESTATES.filter((e) => s.est[e.id] && e.rest).sort((a, b) => b.rest - a.rest)[0]; s.live = o ? o.id : "room"; } }
  const over = Math.max(0, s.debt - loanCap(s)); if (over) { const x = Math.min(over, s.cash); s.cash -= x; s.debt -= x; }
  s.worth = worthOf(s); return got;
}
export function buyRide(s: State, id: string): string | null {
  const r = RIDES.find((x) => x.id === id)!; const p = ridePrice(s, id);
  if (s.t < r.from) return "아직 안 나온 차예요"; if (s.cash < p) return "돈이 모자라요";
  s.cash -= p; s.ride = id; s.worth = worthOf(s); todo(s, "ride"); return null;
}
export const ridePrice = (s: State, id: string) => Math.max(0, RIDES.find((x) => x.id === id)!.price - ride(s).price * .4);
export function borrow(s: State, n: number) { const x = Math.min(n, Math.max(0, loanCap(s) - s.debt)); s.debt += x; s.cash += x; return x; }
export function repay(s: State, n: number) { const x = Math.min(n, s.debt, Math.max(0, s.cash)); s.debt -= x; s.cash -= x; return x; }
export function openMemo(s: State, id: string): string | null {
  const m = MEMOS.find((x) => x.id === id)!; if (s.memo.includes(id)) return null;
  if (s.piece < m.cost) return "기억 조각이 모자라요"; s.piece -= m.cost; s.memo.push(id); todo(s, "memo"); return null;
}

export const TODO: { id: string; t: string; how: string }[] = [
  { id: "drive", t: "직접 배송 한 번 하기", how: "홈에서 ‘직접 배송’을 눌러요" },
  { id: "memo", t: "흐릿한 기억 하나 펼치기", how: "수첩에서 기억 조각을 써요" },
  { id: "stock", t: "첫 주식 사기", how: "투자에서 회사를 골라요" },
  { id: "ride", t: "더 좋은 차로 바꾸기", how: "집·차에서 바꿔요" },
  { id: "home", t: "첫 집 사기", how: "집·차에서 사요. 대출도 돼요" },
];
export function todo(s: State, id: string) { if (!s.todo.includes(id)) { s.todo.push(id); if (s.todo.length === TODO.length) s.piece++; } }

export function newGame(seed: number, runs = 0, seen: string[] = []): State {
  const s: State = {
    v: 2, co: null, love: 0, seen, calm: 0, seed, t: 0, cash: 300_000, debt: 0, know: 8, body: 14, net: 6, trust: 20, fam: 22, tired: 10,
    piece: 2 + Math.min(4, runs), memo: ["imf", "mom"], plan: ["work", "work", "study"], ride: "bike", live: "semi",
    hold: {}, est: {}, estCost: {}, reg: { bro: "open", mom: "open", gi: "open" }, flag: {}, done: [], ev: null,
    bonus: 0, played: -1, best: 0, drops: 0, hist: [300_000], worth: 300_000, last: null, sick: 0, todo: [], over: false, free: false, runs, know4: 0,
  };
  return s;
}
const evOk = (s: State, e: Ev) => (e.again || !s.done.includes(e.id)) && (!e.if || e.if(s)) && e.opts.some((o) => !o.ok || o.ok(s));
export const evOf = (id: string) => EVENTS.find((e) => e.id === id)!;
export function choose(s: State, i: number): string {
  const e = evOf(s.ev!), r = e.opts[i].go(s); if (!s.done.includes(e.id)) s.done.push(e.id); if (!s.seen.includes(e.id)) s.seen.push(e.id); s.ev = null; settle(s, []); s.worth = worthOf(s); return r;
}
/** 돈이 마이너스면 대출 → 주식 → 집 순서로 메운다 */
function settle(s: State, notes: string[]) {
  if (s.cash < 0) { const b = borrow(s, -s.cash); if (b) notes.push(`모자란 ${won(b)}원을 대출로 메웠어요`); }
  const over = () => s.debt > loanCap(s) * 1.12 + 3e5;
  let guard = 0;
  while ((s.cash < 0 || over()) && guard++ < 40) {
    const need = s.cash < 0 ? -s.cash : s.debt - loanCap(s);
    if (s.cash > 0 && s.debt > 0) { repay(s, need); if (!over()) break; }
    const top = Object.keys(s.hold).filter((id) => holdVal(s, id) > 0).sort((a, b) => holdVal(s, b) - holdVal(s, a))[0];
    if (top) { const v = holdVal(s, top); sell(s, top, Math.min(1, Math.max(.05, need * 1.05 / v))); notes.push(`빚 때문에 ${josa(asset(top).name, "을", "를")} 강제로 팔았어요`); continue; }
    const h = Object.keys(s.est)[0]; if (h) { sellEstate(s, h, .92); notes.push("빚 때문에 집을 급하게 팔았어요"); continue; }
    if (s.cash < 0) { s.debt -= s.cash; s.cash = 0; s.trust = clamp(s.trust - 6); notes.push("돈을 못 갚아 신용이 떨어졌어요"); } break;
  }
}
const R = () => Math.random();

export function nextMonth(s: State): Report {
  const before = s.worth, lines: [string, number][] = [], notes: string[] = [];
  const plan = s.sick ? (["rest", "rest"] as Act[]) : s.plan.slice(0, slots(s));
  const n = plan.filter((a) => a === "work").length;
  if (n) { const p = workPay(s, n); lines.push(["배송", p]); s.cash += p; if (s.bonus && s.played === s.t) { lines.push(["직접 배송 보너스", s.bonus]); s.cash += s.bonus; } s.trust = clamp(s.trust + .35); }
  else if (s.bonus && s.played === s.t) { lines.push(["직접 배송", s.bonus]); s.cash += s.bonus; }
  for (const a of plan) {
    tire(s, tireOf(s, a));
    if (a === "study") gain(s, "know", step1(s.know)); if (a === "body") gain(s, "body", step1(s.body)); if (a === "people") gain(s, "net", step1(s.net));
    if (a === "home") s.fam = clamp(s.fam + 7);
  }
  if (s.sick) s.sick--;
  if (s.co) { const p = monthCo(s, notes); lines.push([`${s.co.name} 이익`, p]); s.cash += p; }
  s.fam = clamp(s.fam - (s.flag.wed ? .3 : .45)); tire(s, -restOf(s)); s.bonus = 0;
  const live0 = costLive(s) + rentOf(s); lines.push(["생활비·집세", -live0]); s.cash -= live0;
  const ri = rentIn(s); if (ri) { lines.push(["받은 월세", ri]); s.cash += ri; }
  const dd = dividend(s); if (dd >= 1) { lines.push(["배당", dd]); s.cash += dd; }
  const tax = holdTax(s); if (tax > 1) { lines.push(["집 세금", -tax]); s.cash -= tax; }
  if (s.debt > 0) { const i = s.debt * loanRate(s) / 1200; lines.push(["대출 이자", -i]); s.cash -= i; s.trust = clamp(s.trust + .25); }
  const v0 = stockVal(s), e0 = estVal(s);
  s.t++;
  for (const id of Object.keys(s.hold)) if (s.t >= market(s).end[id]) { notes.push(`${asset(id).name} 주식이 사라졌어요 (상장폐지)`); delete s.hold[id]; }
  const dv = stockVal(s) - v0, de = estVal(s) - e0;
  if (Math.abs(dv) > 1) lines.push(["투자 오르내림", dv]); if (Math.abs(de) > 1) lines.push(["집값 오르내림", de]);
  for (const id of Object.keys(s.hold)) { const c = priceOf(s, id) / priceOf(s, id, s.t - 1) - 1; if (Math.abs(c) >= .3) notes.push(`${asset(id).name} 한 달 만에 ${c > 0 ? "+" : ""}${Math.round(c * 100)}%`); }
  if (s.tired >= 100) { const c = 700_000 * costOf(s.t); s.cash -= c; s.sick = 1; s.tired = 45; notes.push("너무 지쳐 쓰러졌어요. 다음 달은 쉬어야 해요"); lines.push(["병원비", -c]); }
  settle(s, notes);
  if (s.debt > 1.5e7 * wageOf(s.t) && !Object.keys(s.hold).length && !Object.keys(s.est).length && s.debt > loanCap(s) * 1.3) { s.debt = Math.round(s.debt * .3); s.trust = 5; notes.push("빚을 감당할 수 없어 법원에서 빚을 줄여 줬어요. 신용은 바닥이에요"); }
  if (s.plan.length > slots(s)) s.plan.length = slots(s);
  // 사건
  const timed = EVENTS.find((e) => e.at === s.t && evOk(s, e));
  if (timed) s.ev = timed.id;
  else if (!s.co?.fight && R() < s.calm * .034) { // 조용할수록 일이 생긴다. 지난 생에 못 본 이야기가 먼저
    const p = EVENTS.filter((e) => e.win && s.t >= e.win[0] && (s.t <= e.win[1] || (s.free && e.win[1] >= LAST - 1)) && evOk(s, e)), n = p.filter((e) => !s.seen.includes(e.id)), q = n.length && R() < .9 ? n : R() < .5 ? p : [], wait = q.filter((e) => e.win![1] - s.t < 24), own = p.filter((e) => e.id !== "bye" && /^(love|wed|baby|kid_|bro_|mom_|gi_)/.test(e.id)), l = own.length && R() < .4 ? own : wait.length && R() < .5 ? wait : q; // 시작한 인연은 이어진다
    if (l.length) s.ev = l[Math.floor(R() * l.length)].id; }
  s.calm = s.ev ? 0 : s.calm + 1;
  s.worth = worthOf(s); s.hist.push(Math.round(s.worth));
  if (s.t === LAST && !s.free) s.over = true;
  const news = NEWS.findIndex((x) => ym(x[0]) === s.t);
  return (s.last = { t: s.t, lines, notes, news, before, after: s.worth, bad: s.sick > 0 || notes.some((x) => x.includes("강제") || x.includes("쓰러") || x.includes("급하게")) });
}
/** 빨리 넘기기: 멈춰야 할 일이 생기면 거기서 멈춘다 */
export function skip(s: State, max = 6) {
  const before = s.worth; let k = 0; const sum = new Map<string, number>(), notes: string[] = []; let r!: Report;
  while (k < max) { r = nextMonth(s); k++; r.lines.forEach(([a, b]) => sum.set(a, (sum.get(a) || 0) + b)); notes.push(...r.notes); if (s.ev || s.co?.fight || s.over || r.bad || s.tired >= 82 || (r.news >= 0 && NEWS[r.news][3])) break; }
  s.last = { ...r, lines: [...sum], notes: [...new Set(notes)], before }; return k;
}

export const GRADES: [number, string, string][] = [
  [1e13, "새벽을 사 버린 사람", "이 도시의 새벽은 이제 당신의 것이다."],
  [1e12, "조 단위의 새벽", "뉴스에서 당신을 ‘은둔의 큰손’이라고 부른다."],
  [1e11, "천억 기사님", "아직도 새벽 4시에 눈이 떠진다. 이번엔 커피를 마시려고."],
  [1e10, "백억의 아침", "상자를 나르던 손으로 계약서에 이름을 쓴다."],
  [1e9, "내 집, 내 차, 내 시간", "알람을 끄고 다시 잔다. 가장 큰 사치다."],
  [1e8, "숨 쉴 만한 새벽", "빚 없이 맞는 겨울. 회귀 전엔 없던 일이다."],
  [-Infinity, "오늘도 새벽", "다시 살아도 새벽은 어두웠다. 그래도 문 앞의 불빛은 켜졌다."],
];
export function ending(s: State) {
  const w = s.hist[LAST] ?? s.worth, g = GRADES.find((x) => w >= x[0])!, r = Object.values(s.reg).filter((x) => x === "saved").length;
  const heart = ["그런데 돌아보니, 뒷자리가 비어 있다.", "한 사람의 자리는 지켰다.", "두 사람이 당신의 새벽을 기다린다.", "세 사람 모두 살아서 웃고 있다. 그러려고 돌아온 거였다."][r];
  const line = Math.max(0, Math.min(7, Math.floor(Math.log10(Math.max(1e7, w)) - 7)));
  return { worth: w, title: g[1], sub: g[2], saved: r, heart, score: line * 100 + r * 250 };
}
