// 알림에 붙는 '지금 상황' 한 줄. 까닭을 짐작하지 않고 숫자로 확인되는 것만 적는다 (앱과 서버가 같이 쓴다)
import type { Bar } from "./feeds";
import { canPrem, signed } from "./rule";

const HOUR = 3600_000;
/** 최근 1시간의 등락(%)과, 그동안 거래량이 앞선 하루 평균의 몇 배인지 */
export function hour(bars: Bar[], price: number, now = Date.now()): { r: number; vol?: number } | null {
  const all = [...bars].sort((a, b) => a[0] - b[0]), i = all.findIndex((b) => b[0] > now - HOUR);
  if (i < 1 || !(price > 0) || !(all[i][1] > 0)) return null;
  const from = all[i][0], sum = (l: Bar[]) => l.reduce((s, b) => s + (b[5] ?? 0), 0);
  // 막 시작한 봉 하나만 있으면 1시간이라 부를 수 없고, 비교할 앞 시간이 반나절은 있어야 한다
  if (now - from < HOUR * 0.6) return null;
  const old = sum(all.slice(0, i)) / ((from - all[0][0]) / HOUR), cur = sum(all.slice(i)) / ((now - from) / HOUR);
  return { r: (price / all[i][1] - 1) * 100, vol: from - all[0][0] >= 12 * HOUR && old > 0 && cur > 0 ? cur / old : undefined };
}
export type Hour = ReturnType<typeof hour>;

/** 견줄 시장: 프리미엄은 해외 같은 코인, 나머지는 같은 거래소의 비트코인 */
export function rival(key: string, prem: boolean): string | null {
  const [ex, base, quote] = key.split("|");
  if (prem) return canPrem(key) ? `binance|${base}|USDT` : null;
  return base === "BTC" ? null : `${ex}|BTC|${quote === "BTC" ? "USDT" : quote}`;
}
/** 같은 거래소 코인이 한쪽으로 쏠렸는지 (rates: 0.01 = 1%) */
export function crowd(rates: number[], ex: string): string {
  if (rates.length < 30) return "";
  const up = rates.filter((r) => r > 0).length / rates.length, down = rates.filter((r) => r < 0).length / rates.length;
  const side = Math.max(up, down);
  return side < 0.7 ? "" : `하루 기준 ${ex} 코인 ${Math.round(side * 100)}%가 ${up > down ? "상승" : "하락"}`;
}
export function whyText(prem: boolean, me: Hour, other: Hour, many = ""): string {
  if (prem) return me && other ? `1시간 새 국내 ${signed(me.r)}, 해외 ${signed(other.r)}` : "";
  const out: string[] = [];
  if (me) {
    out.push(`1시간 새 ${signed(me.r)}`);
    if (me.vol && me.vol >= 1.5) out.push(`거래량 하루 평균의 ${me.vol >= 10 ? Math.round(me.vol) : me.vol.toFixed(1)}배`);
    else if (me.vol && me.vol <= 0.5) out.push("거래량은 평소보다 적음");
  }
  if (other) out.push(`비트코인${me && me.r * other.r > 0 && Math.abs(other.r) >= 0.5 ? "도" : "은"} ${me ? "" : "1시간 새 "}${signed(other.r)}`);
  if (many) out.push(many);
  return out.slice(0, 3).join(" · ");
}
