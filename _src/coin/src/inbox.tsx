// 알림함: 울린 알림을 모아 두고, 누르면 그 코인 차트에서 울린 자리를 보여 준다
import { useEffect } from "react";
import * as F from "./fmt";
import { getTicker, hold, isNow, parseKey, useSlowTick } from "./market";
import { Empty, label } from "./market-view";
import { getState, isKey, update, useStore, type Log } from "./store";
import { Coin, Icon, nav, Rate, Sheet, toast } from "./ui";

const KEEP = 100;
/** 앱과 서버가 같은 알림을 함께 남기면 하나로 본다 */
const same = (a: Log, b: Log) => a.tag === b.tag && Math.abs(a.at - b.at) < 45_000;
export function addLog(list: Log[], n?: number) {
  const now = getState().log, fresh = list.filter((x) => !now.some((y) => same(x, y)));
  if (!fresh.length && !n) return;
  update((s) => ({ log: [...s.log, ...fresh].sort((a, b) => a.at - b.at).slice(-KEEP), logN: Math.max(s.logN, n ?? 0) }));
}
/** 남긴 알림에 상황 한 줄을 덧붙인다 */
export const amendLog = (tag: string, at: number, line: string) =>
  update((s) => ({ log: s.log.map((x) => (x.tag === tag && x.at === at ? { ...x, body: x.body + "\n" + line } : x)) }));
export const unread = (s: { log: Log[]; logSeen: number }) => s.log.filter((x) => x.at > s.logSeen).length;

/** 알림을 눌렀을 때: 코인을 알면 그 차트, 여러 코인이면 알림함 */
export function openAlert(d: { key?: unknown; at?: unknown; price?: unknown; tag?: unknown }) {
  if (isKey(d.key)) {
    const at = Number(d.at), price = Number(d.price);
    nav.open({ t: "detail", key: d.key, mark: at > 0 && price > 0 ? { at, price } : undefined });
  } else if (typeof d.tag === "string" && d.tag.startsWith("jump-")) nav.open({ t: "inbox" });
}
/** 닫혀 있던 앱을 알림으로 열었는지 (주소 끝 #a=...). 한 번만 쓰고 주소에서 지운다 */
export function startInbox(): boolean {
  navigator.serviceWorker?.addEventListener("message", (e) => e.data?.t === "open" && openAlert(e.data));
  const m = /^#a=(.+)$/.exec(location.hash);
  if (!m) return false;
  history.replaceState(null, "", location.pathname + location.search);
  try {
    openAlert(JSON.parse(decodeURIComponent(m[1])));
    return true;
  } catch {
    return false;
  }
}

const day = (at: number) => {
  const d = new Date(at), t = new Date(), gap = Math.round((+new Date(t.getFullYear(), t.getMonth(), t.getDate()) - +new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
  return gap === 0 ? "오늘" : gap === 1 ? "어제" : `${d.getMonth() + 1}월 ${d.getDate()}일`;
};
const time = (at: number) => F.clock(new Date(at).getHours() * 60 + new Date(at).getMinutes());

function Row({ x }: { x: Log }) {
  const t = x.key ? getTicker(x.key) : undefined;
  const inner = <>
    {x.key ? <Coin base={parseKey(x.key).base} /> : <span className="coin mono log-i"><Icon n={x.tag === "brief" ? "market" : "bell"} size={18} /></span>}
    <div><b>{x.title}</b><small>{x.body}</small></div>
    <span className="log-r"><small className="num">{time(x.at)}</small>{t && x.price && isNow(t.key) ? <small>그 뒤 <Rate r={t.price / x.price - 1} /></small> : null}</span>
  </>;
  return x.key ? <button className="log" aria-label={`${label(x.key)} 차트 열기: ${x.title}`} onClick={() => openAlert(x)}>{inner}</button> : <div className="log">{inner}</div>;
}
/** 보이는 코인의 지금 가격을 받아 온다 */
function usePrices(list: Log[]) {
  const exs = [...new Set(list.flatMap((x) => (x.key && x.price ? [parseKey(x.key).ex] : [])))].sort().join();
  useEffect(() => {
    const offs = exs ? exs.split(",").map((e) => hold(e as Parameters<typeof hold>[0])) : [];
    return () => offs.forEach((f) => f());
  }, [exs]);
  useSlowTick(2000);
}
/** 알림 화면을 보고 있으면 읽은 것으로 친다 */
const useSeen = (log: Log[]) => useEffect(() => {
  const at = log[log.length - 1]?.at ?? 0;
  if (at > getState().logSeen) update(() => ({ logSeen: at }));
}, [log]);

export function InboxCard() {
  const log = useStore((s) => s.log), last = log.slice(-3).reverse();
  usePrices(last);
  useSeen(log);
  if (!last.length) return null;
  return (
    <section className="card logs">
      <h3>울린 알림{log.length > 3 && <button className="link" onClick={() => nav.open({ t: "inbox" })}>모두 보기</button>}</h3>
      {last.map((x) => <Row key={x.tag + x.at} x={x} />)}
    </section>
  );
}
export function Inbox() {
  const log = useStore((s) => s.log), list = [...log].reverse();
  usePrices(list);
  useSeen(log);
  const wipe = () => {
    const before = getState().log;
    update(() => ({ log: [] }));
    toast("알림함을 비웠어요", undefined, () => addLog(before));
  };
  return (
    <Sheet full title="알림함" right={list.length ? <button className="link" onClick={wipe}>비우기</button> : undefined}>
      {!list.length && <Empty title="울린 알림이 없어요" body="알림이 울리면 여기에 남아서, 놓쳐도 다시 볼 수 있어요." />}
      {list.map((x, i) => (
        <div key={x.tag + x.at}>
          {(!i || day(x.at) !== day(list[i - 1].at)) && <h3>{day(x.at)}</h3>}
          <Row x={x} />
        </div>
      ))}
      {list.length > 0 && <p className="note">최근 {KEEP}개까지 이 기기에 남아요. 누르면 그 코인 차트가 열려요.</p>}
    </Sheet>
  );
}
