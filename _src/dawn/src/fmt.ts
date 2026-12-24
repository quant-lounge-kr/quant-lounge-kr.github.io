// 큰돈을 한국식으로 짧게
export function won(n: number, short = true): string {
  const s = n < 0 ? "-" : "", v = Math.abs(Math.round(n));
  const cut = (x: number) => (x >= 100 ? Math.floor(x).toLocaleString("ko-KR") : (Math.floor(x * 10) / 10).toString());
  if (v >= 1e12) { const j = Math.floor(v / 1e12), e = Math.floor((v % 1e12) / 1e8); return s + (short || !e ? cut(v / 1e12) + "조" : `${j.toLocaleString("ko-KR")}조 ${e.toLocaleString("ko-KR")}억`); }
  if (v >= 1e8) { const j = Math.floor(v / 1e8), m = Math.floor((v % 1e8) / 1e4); return s + (short || !m ? cut(v / 1e8) + "억" : `${j.toLocaleString("ko-KR")}억 ${m.toLocaleString("ko-KR")}만`); }
  if (v >= 1e4) return s + Math.floor(v / 1e4).toLocaleString("ko-KR") + "만";
  return s + v.toLocaleString("ko-KR");
}
export const pct = (x: number, d = 1) => (x > 0 ? "+" : "") + (Math.abs(x) >= 10 ? Math.round(x * 100).toLocaleString("ko-KR") : (x * 100).toFixed(d)) + "%";
export const price = (n: number) => (n >= 1e6 ? won(n, false) : n < 100 ? n.toFixed(0) : Math.round(n).toLocaleString("ko-KR")) + "원";
/** 받침에 맞춰 조사 고르기 */
export const josa = (w: string, a: string, b: string) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); };
