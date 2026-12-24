// 알림 조건 계산과 문구 (앱과 서버가 같이 쓴다)
import { price } from "./fmt";
/** price: 가격, pct: 거래소 등락률(%), prem: 바이낸스 대비 김치 프리미엄(%) */
export type Kind = "price" | "pct" | "prem";
export const KINDS: Kind[] = ["price", "pct", "prem"];
export interface Rule { key: string; kind: Kind; dir: "up" | "down"; price: number }

export const signed = (n: number) => (n > 0 ? "+" : "") + Number(n.toFixed(2)) + "%";
export const canPrem = (key: string) => /^(upbit|bithumb)\|.+\|KRW$/.test(key) && !/\|USD[TC]\|/.test(key);
export function goodRule(a: any): boolean {
  if (!Number.isFinite(a?.price) || (a.dir !== "up" && a.dir !== "down")) return false;
  if (a.kind === "pct") return a.price !== 0 && Math.abs(a.price) <= 1000;
  if (a.kind === "prem") return canPrem(String(a.key)) && Math.abs(a.price) <= 50;
  return a.price > 0;
}
/** 지금 값. 필요한 시세가 없으면 null */
export function valueOf(a: Rule, now: { price: number; rate: number } | undefined, abroad: number | undefined, usdKrw: number | undefined): number | null {
  if (!now) return null;
  if (a.kind === "price") return now.price;
  if (a.kind === "pct") return now.rate * 100;
  if (!abroad || !usdKrw) return null;
  const p = (now.price / (abroad * usdKrw) - 1) * 100;
  return Math.abs(p) > 50 ? null : p; // 이름만 같은 다른 코인
}
export const met = (a: Rule, v: number | null) => v != null && (a.dir === "up" ? v >= a.price : v <= a.price);
export function ruleText(a: Rule): string {
  const end = a.dir === "up" ? "이상" : "이하", quote = a.key.split("|")[2];
  return a.kind === "price" ? `${price(a.price, quote)} ${quote} ${end}` : `${a.kind === "pct" ? "등락률" : "프리미엄"} ${signed(a.price)} ${end}`;
}
export function ringText(a: Rule, v: number, now: number, ex: string): { title: string; body: string } {
  const [, base, quote] = a.key.split("|");
  return {
    title: a.kind === "prem" ? `${base} 프리미엄 ${signed(v)}` : a.kind === "pct" ? `${base} ${signed(v)}` : `${base} ${price(now, quote)} ${quote}`,
    body: `${ex} · ${a.kind === "price" ? "" : `지금 ${price(now, quote)} ${quote} · `}${ruleText(a)} 도달`,
  };
}

/** 알림 글이 오른 소식인지 내린 소식인지 */
export const dirOf = (text: string): "up" | "down" | undefined => (/이상 도달|급등/.test(text) ? "up" : /이하 도달|급락/.test(text) ? "down" : undefined);

/* ---------- 급등·급락 ---------- */
/** 어느 쪽 움직임을 어느 거래소에서 볼지. (기준 surge 가 0이면 모두 쉰다) */
export interface Jump { up: boolean; down: boolean; upbit: boolean; bithumb: boolean }
export interface Move { key: string; r: number }
/** 최근 5분의 가장 낮은 값과 높은 값에서 몇 % 움직였는지 */
export function moves(past: Map<string, number>[], now: Map<string, number>, limit: number, dir: "up" | "down"): Move[] {
  const out: Move[] = [];
  for (const [key, p] of now) {
    let edge = p;
    for (const h of past) edge = dir === "up" ? Math.min(edge, h.get(key) ?? edge) : Math.max(edge, h.get(key) ?? edge);
    const r = (p / edge - 1) * 100;
    if (Math.abs(r) >= limit) out.push({ key, r });
  }
  return out.sort((a, b) => Math.abs(b.r) - Math.abs(a.r));
}
export const moveText = (ex: string, dir: "up" | "down", list: Move[]) => ({
  title: `${ex} ${dir === "up" ? "급등" : "급락"}`,
  body: list.slice(0, 4).map((x) => `${x.key.split("|")[1]} ${x.r > 0 ? "+" : ""}${x.r.toFixed(1)}%`).join(", ") + (list.length > 4 ? ` 외 ${list.length - 4}개` : "") + " · 최근 5분",
});
