// 내 자산 기록: 하루에 한 줄씩 이 기기에만 남긴다
import { getTicker, hold, isNow, krwPer, parseKey } from "./market";
import { getState, subscribe, update, type Day, type State } from "./store";

export const dayOf = (t = new Date()) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
/** 팔아서 실제로 번 돈 (원) */
export const realized = (s: State["sales"]) => s.reduce((a, x) => a + x.qty * (x.price - x.avg) * x.won, 0);

/** 하나라도 시세가 없으면 틀린 합계를 남기지 않도록 null */
export function snapshot(): Day | null {
  const { holdings, sales } = getState();
  let v = 0, c = 0;
  for (const h of holdings) {
    const t = getTicker(h.key), k = krwPer(parseKey(h.key).quote);
    if (!t || !k || !isNow(h.key)) return null;
    v += h.qty * t.price * k;
    c += h.qty * h.avg * k;
  }
  return { d: dayOf(), v: Math.round(v), c: Math.round(c), r: Math.round(realized(sales)) };
}
export function startHistory() {
  let offs: (() => void)[] = [], timer = 0, sig = "";
  const release = () => (offs.forEach((f) => f()), (offs = []));
  const look = () => {
    clearTimeout(timer);
    const { holdings, sales } = getState();
    if (document.hidden || (!holdings.length && !sales.length)) return release();
    if (!offs.length) offs = [...new Set(holdings.map((h) => parseKey(h.key).ex))].map(hold);
    const now = snapshot();
    // 시세가 다 모일 때까지는 자주 보고, 남긴 뒤에는 5분마다 고쳐 쓴다
    timer = window.setTimeout(look, now ? 300_000 : 3000);
    if (!now) return;
    release();
    const days = getState().days;
    update(() => ({ days: [...days.filter((x) => x.d !== now.d), now].sort((a, b) => (a.d < b.d ? -1 : 1)) }));
  };
  const watch = () => {
    const s = getState(), next = JSON.stringify([s.holdings, s.sales]);
    if (next === sig) return;
    sig = next;
    release();
    clearTimeout(timer);
    timer = window.setTimeout(look, 1500);
  };
  subscribe(watch);
  watch();
  document.addEventListener("visibilitychange", look);
}
