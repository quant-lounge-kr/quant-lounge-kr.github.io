const nf = (min: number, max: number) => new Intl.NumberFormat("ko-KR", { minimumFractionDigits: min, maximumFractionDigits: max });
const F = Array.from({ length: 13 }, (_, i) => nf(0, i));
const F2 = nf(2, 2);

/** 가격: 크기에 맞게 자릿수를 고른다 */
export function price(p: number, quote: string): string {
  const a = Math.abs(p);
  if (!a) return "0";
  if (quote === "KRW") return F[a >= 1000 ? 0 : a >= 100 ? 1 : a >= 1 ? 2 : a >= 0.01 ? 4 : 8].format(p);
  if (quote === "BTC") return F[8].format(p);
  if (a >= 1000) return F2.format(p);
  if (a >= 1) return F[4].format(p);
  return F[Math.min(12, 4 - Math.floor(Math.log10(a)))].format(p);
}
export const krw = (n: number) => F[Math.abs(n) >= 100 ? 0 : Math.abs(n) >= 1 ? 2 : 5].format(n);
export const pct = (r: number, sign = true) => (sign && r > 0.00005 ? "+" : "") + F2.format(Math.abs(r) < 0.00005 ? 0 : r * 100) + "%";
/** 1,234억 · 1.2조 */
export function big(n: number): string {
  const a = Math.abs(n);
  if (a >= 1e12) return `${F[a >= 1e14 ? 0 : 1].format(n / 1e12)}조`;
  if (a >= 1e8) return `${F[a >= 1e10 ? 0 : 1].format(n / 1e8)}억`;
  if (a >= 1e4) return `${F[0].format(n / 1e4)}만`;
  return F[0].format(n);
}
export const qty = (n: number) => F[8].format(n);
/** 입력칸용: 콤마를 넣되 쓰고 있는 소수점은 그대로 둔다 */
export function typed(s: string): string {
  const t = s.replace(/[^\d.]/g, "");
  const i = t.indexOf(".");
  const int = (i < 0 ? t : t.slice(0, i)).replace(/^0+(?=\d)/, "");
  const dec = i < 0 ? "" : "." + t.slice(i + 1).replace(/\./g, "").slice(0, 12);
  return (int || (dec ? "0" : "")).replace(/\B(?=(\d{3})+$)/g, ",") + dec;
}
export const num = (s: string) => Number(s.replace(/,/g, "")) || 0;
export const plain = (n: number) => typed(n.toFixed(12).replace(/0+$/, "").replace(/\.$/, ""));
export const when = (d: Date, time: boolean) =>
  d.toLocaleString("ko-KR", time ? { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false } : { year: "2-digit", month: "numeric", day: "numeric" });
/** 차트 세로축용 짧은 가격 */
export const axis = (v: number, quote: string) =>
  quote === "KRW" && v >= 1e6 ? F[1].format(v / 1e4) + "만" : v >= 1000 ? F[0].format(v) : v >= 10 ? F[2].format(v) : price(v, quote);
/** 원화 차이: 100원보다 작으면 소수 둘째 자리까지 */
export const diff = (n: number) => {
  const s = F[Math.abs(n) >= 100 ? 0 : 2].format(n);
  return s === "-0" ? "0" : n > 0 && s !== "0" ? "+" + s : s;
};
/** 거래량: 큰 수는 만·억으로, 작은 수는 네 자리만 */
export const amount = (n: number) => (n >= 1e4 ? big(n) : F[8].format(Number(n.toPrecision(4))));
/** 자정부터 지난 분 → 08:00 */
export const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
