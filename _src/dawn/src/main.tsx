import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import * as G from "./engine";
import { Drive } from "./drive";
import { josa, pct, price, won } from "./fmt";
import { Intro, Title } from "./intro";
import { Scene } from "./scene";
import { beep, setSnd, snd } from "./sound";
import { MEMOS, NEWS } from "./story";
import { Btn, Chips, Count, cx, Icon, Series, Sheet, Spark, spring, Up } from "./ui";
import { ASSETS, ESTATES, estateFrom, estatePrice, type Group, LAST, monthOf, RIDES, yearOf } from "./world";

type S = G.State; type Tab = "home" | "invest" | "own" | "note";
const KEY = "dawn.save.v1", HALL = "dawn.hall.v1";
interface Rec { title: string; worth: number; saved: number }
const load = <T,>(k: string): T | null => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } };
const store = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 저장 공간이 없으면 이번 판만 */ } };
const ACT: Record<G.Act, [string, string]> = { work: ["배송", "돈을 번다"], study: ["공부", "지식"], body: ["운동", "체력"], people: ["사람", "인맥"], home: ["본가", "가족 · 피로 회복"], rest: ["쉬기", "피로 크게 회복"] };
const when = (t: number) => `${yearOf(t)}.${String(monthOf(t)).padStart(2, "0")}`;
interface Px { s: S; act: (f: (s: S) => void) => void; toast: (t: string) => void }

function Meter({ n, v, warn, hint }: { n: string; v: number; warn?: boolean; hint: string }) {
  return <div className={cx("meter", warn && "warn")} title={hint}><span>{n}</span><b className="num">{Math.round(v)}</b><i role="progressbar" aria-label={n} aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100}><motion.em animate={{ width: `${v}%` }} transition={spring} /></i></div>;
}

function Home({ s, act, toast, drive, go }: Px & { drive: () => void; go: (t: Tab) => void }) {
  const n = G.slots(s), plan = s.plan.slice(0, n), news = s.last?.news ?? NEWS.findIndex((x) => x[0] === "9801"), item = s.t === 0 ? NEWS[0] : news >= 0 ? NEWS[news] : null;
  const tier = s.live === "semi" ? 0 : s.live === "room" ? 1 : ESTATES.find((e) => e.id === s.live)!.tier, played = s.played === s.t;
  const next = plan.reduce((a, p) => a + G.tireOf(s, p), 0) - G.restOf(s), todo = G.TODO.find((x) => !s.todo.includes(x.id));
  const put = (a: G.Act) => { beep(330, .05); act((x) => { const p = x.plan.slice(0, n); if (p.length >= n) p.pop(); p.push(a); x.plan = p; }); };
  return <>
    <div className="scene"><Scene year={yearOf(s.t)} month={monthOf(s.t)} ride={s.ride} tier={tier} />
      <AnimatePresence mode="wait">{item && <motion.article key={item[1]} className="news" initial={{ y: 30, opacity: 0, rotate: -1.5 }} animate={{ y: 0, opacity: 1, rotate: 0 }} exit={{ opacity: 0 }} transition={spring}><h2>{item[1]}</h2><p>{item[2]}</p></motion.article>}</AnimatePresence></div>
    {s.last && s.last.notes.length > 0 && <ul className="notes">{s.last.notes.map((x) => <li key={x}>{x}</li>)}</ul>}
    {todo && <button type="button" className="todo" onClick={() => (todo.id === "drive" ? drive() : go(todo.id === "memo" ? "note" : todo.id === "stock" ? "invest" : "own"))}><span>할 일 {s.todo.length + 1}/{G.TODO.length}</span><b>{todo.t}</b><small>{todo.how}</small></button>}
    <section className="card"><div className="meters"><Meter n="지식" v={s.know} hint="높으면 해외 주식, 코인을 살 수 있고 기억 조각이 생겨요" /><Meter n="체력" v={s.body} hint="40, 80이 되면 한 달에 할 일이 하나씩 늘어요" /><Meter n="인맥" v={s.net} hint="배송 수입이 늘고 선택지가 열려요" /><Meter n="신용" v={s.trust} hint="대출 한도가 늘고 이자가 싸져요" /><Meter n="가족" v={s.fam} hint="소중한 순간에 필요해요" /><Meter n="피로" v={s.tired} warn={s.tired >= 70} hint="70이 넘으면 수입이 줄고 100이면 쓰러져요" /></div></section>
    <section className="card"><header className="row"><h2>이번 달 계획</h2><span className={cx("mut", s.tired + next >= 70 && "red")}>{s.sick ? "이번 달은 누워 있어요" : !plan.includes("work") ? "배송이 없으면 돈이 안 들어와요" : `피로 ${next >= 0 ? "+" : ""}${Math.round(next)}`}</span></header>
      <div className="slots" style={{ gridTemplateColumns: `repeat(${n}, 1fr)` }}>{Array.from({ length: n }, (_, i) => <motion.button layout key={i} type="button" className={cx("slot", plan[i] && "in")} whileTap={{ scale: .94 }} aria-label={plan[i] ? `${ACT[plan[i]][0]} 빼기` : "빈 칸"} onClick={() => plan[i] && act((x) => { x.plan = plan.filter((_, j) => j !== i); })}>{plan[i] ? <><Icon n={plan[i]} s={20} /><span>{ACT[plan[i]][0]}</span></> : <span className="mut">비었음</span>}</motion.button>)}</div>
      <div className="acts">{(Object.keys(ACT) as G.Act[]).map((a) => <motion.button key={a} type="button" className="act" whileTap={{ scale: .94 }} transition={spring} onClick={() => put(a)}><Icon n={a} /><b>{ACT[a][0]}</b><small>{a === "work" ? `${won(G.workPay(s, 1))}원` : ACT[a][1]}</small></motion.button>)}</div>
      <Btn className="wide" off={played || !!s.sick} onClick={drive}><Icon n="truck" s={20} />{played ? `직접 배송 완료 +${won(s.bonus)}원` : "직접 배송 (30초, 이번 달 한 번)"}</Btn>
    </section>
    {s.last && <details className="card slip"><summary><span>지난 정산</span><b className="num"><Up x={s.last.after - s.last.before}>{won(Math.abs(s.last.after - s.last.before))}원</Up></b></summary><dl>{s.last.lines.map(([k, v]) => <div key={k}><dt>{k}</dt><dd className="num">{v > 0 ? "+" : ""}{won(v)}</dd></div>)}</dl></details>}
  </>;
}

function AssetSheet({ s, act, toast, id, close }: Px & { id: string | null; close: () => void }) {
  const [r, setR] = useState<"12" | "60" | "all">("60"), keep = useRef(id); if (id) keep.current = id; const k = keep.current;
  const from = k ? G.market(s).from[k] : 0, start = Math.max(from, r === "all" ? from : s.t - Number(r));
  const data = useMemo(() => (k ? Array.from(G.market(s).p[k].slice(start, s.t + 1)) : [0]), [k, start, s.t, s.seed]);
  if (!k) return null;
  const a = G.asset(k), p = G.priceOf(s, k), h = s.hold[k], v = G.holdVal(s, k), no = G.canBuy(s, k), room = G.capOf(s, k) - v;
  const doBuy = (f: number) => act((x) => { const c = x.cash, e = G.buy(x, k, x.cash * f); if (e) { toast(e); beep(160, .1, "square", .05); } else { toast(`${josa(a.name, "을", "를")} ${won(c - x.cash)}원어치 샀어요`); beep(660, .1); } });
  const doSell = (f: number) => act((x) => { const g = G.sell(x, k, f); toast(`팔아서 ${won(g)}원이 들어왔어요`); beep(880, .12, "triangle", .1, 1200); });
  return <Sheet open={!!id} close={close} title={a.name}>
    <header className="row"><div><h2>{a.name}</h2><p className="mut">{a.what}</p></div><button type="button" className="x" aria-label="닫기" onClick={close}><Icon n="x" /></button></header>
    <p className="price num">{price(p)} <Up x={p / data[0] - 1}>{pct(Math.abs(p / data[0] - 1)).replace("+", "")}</Up></p>
    <Chips label="기간" list={[["12", "1년"], ["60", "5년"], ["all", "전체"]]} v={r} set={setR} />
    <Series key={k + r + s.t} data={data} from={start} fmt={price} name={a.name} />
    {h && <dl className="kv"><div><dt>내가 가진 값</dt><dd className="num">{won(v, false)}원</dd></div><div><dt>수익</dt><dd className="num"><Up x={v - h.cost}>{won(Math.abs(v - h.cost))}원 ({pct(Math.abs(v / h.cost - 1)).replace("+", "")})</Up></dd></div></dl>}
    {no ? <p className="lock"><Icon n="key" s={18} />{no}. 공부를 하면 올라요.</p> : <><h3>사기 <span className="mut num">현금 {won(s.cash)}원</span></h3><div className="four">{([[.1, "10%"], [.25, "25%"], [.5, "절반"], [1, "전부"]] as const).map(([f, t]) => <Btn key={t} kind="ink" onClick={() => doBuy(f)}>{t}</Btn>)}</div></>}
    {h && <><h3>팔기</h3><div className="four">{([[.1, "10%"], [.25, "25%"], [.5, "절반"], [1, "전부"]] as const).map(([f, t]) => <Btn key={t} onClick={() => doSell(f)}>{t}</Btn>)}</div></>}
    <p className="tiny mut">{room < s.cash ? `시장이 작아서 지금은 ${won(Math.max(0, room))}원까지만 더 살 수 있어요. ` : ""}사고팔 때 0.3%가 수수료로 나가요.</p>
  </Sheet>;
}

function Invest(p: Px) {
  const { s } = p, [f, setF] = useState<"all" | "mine" | Group>("all"), [id, setId] = useState<string | null>(null);
  const v = G.stockVal(s), cost = Object.values(s.hold).reduce((a, h) => a + h.cost, 0);
  const list = ASSETS.filter((a) => G.live(s, a.id) && (f === "all" || (f === "mine" ? s.hold[a.id] : a.group === f))).sort((a, b) => G.holdVal(s, b.id) - G.holdVal(s, a.id));
  return <>
    <section className="card two"><div><span>투자한 돈</span><b className="num"><Count v={v} />원</b>{v > 0 && <small className="num"><Up x={v - cost}>{won(Math.abs(v - cost))} ({pct(Math.abs(v / cost - 1)).replace("+", "")})</Up></small>}</div><div><span>남은 현금</span><b className="num"><Count v={s.cash} />원</b></div></section>
    <Chips label="종류" list={[["all", "전체"], ["mine", "내 것"], ["kr", "국내"], ["safe", "안전"], ["us", "해외"], ["coin", "코인"]]} v={f} set={setF} />
    <ul className="list card">{list.map((a) => { const x = G.priceOf(s, a.id), y = G.priceOf(s, a.id, Math.max(G.market(s).from[a.id], s.t - 1)), c = x / y - 1, d = Array.from(G.market(s).p[a.id].slice(Math.max(G.market(s).from[a.id], s.t - 24), s.t + 1)), h = G.holdVal(s, a.id);
      return <li key={a.id}><motion.button type="button" whileTap={{ scale: .985 }} onClick={() => setId(a.id)}><span className="nm"><b>{a.name}</b><small>{h ? `보유 ${won(h)}원` : a.what}</small></span>{d.length > 2 ? <Spark d={d} up={d[d.length - 1] >= d[0]} /> : G.market(s).from[a.id] > 0 ? <em className="new">새로 나옴</em> : <i />}<span className="pr num"><b>{price(x)}</b><Up x={c}>{pct(Math.abs(c)).replace("+", "")}</Up></span></motion.button></li>; })}
      {!list.length && <li className="empty mut">{f === "coin" ? "아직 세상에 없어요. 2011년에 나와요" : f === "us" ? "아직 없어요" : "아직 가진 게 없어요"}</li>}</ul>
    <AssetSheet {...p} id={id} close={() => setId(null)} />
  </>;
}

function Own({ s, act, toast }: Px) {
  const cap = G.loanCap(s), run = (f: (x: S) => string | null, ok: string) => act((x) => { const e = f(x); if (e) { toast(e); beep(160, .1, "square", .05); } else { toast(ok); beep(660, .14, "triangle", .12, 990); } });
  const home = s.live === "semi" ? "반지하 월세방" : s.live === "room" ? "햇빛 드는 원룸" : ESTATES.find((e) => e.id === s.live)!.name;
  return <>
    <section className="card"><h2>사는 곳</h2><p className="big2">{home}</p><p className="mut">매달 피로가 {G.restOf(s)} 풀려요 · 집세와 관리비 {won(G.rentOf(s))}원</p>
      {s.live === "semi" && <Btn onClick={() => act((x) => { x.live = "room"; toast("원룸으로 이사했어요"); })}>원룸으로 이사 (월 {won(G.rentOf({ ...s, live: "room" }))}원, 피로가 6 더 풀림)</Btn>}</section>
    <section className="card"><h2>내 차</h2><ul className="buy">{RIDES.map((r, i) => { const now = r.id === s.ride, old = RIDES.findIndex((x) => x.id === s.ride) > i, yet = s.t < r.from; return <li key={r.id} className={cx(now && "now", old && "old")}><div><b>{r.name}</b><small>{yet ? `${yearOf(r.from)}년에 나와요` : `${r.what} · 수입 ${r.mul}배`}</small></div>{now ? <em>타는 중</em> : old ? <em className="mut">지난 차</em> : <Btn off={yet || s.cash < G.ridePrice(s, r.id)} onClick={() => run((x) => G.buyRide(x, r.id), `${r.name}, 오늘부터 내 차!`)}>{won(G.ridePrice(s, r.id))}원</Btn>}</li>; })}</ul></section>
    <section className="card"><h2>집과 건물</h2><ul className="buy tall">{ESTATES.map((e) => { const yet = s.t < estateFrom(e.id), p = estatePrice(e.id, s.t), y = p / estatePrice(e.id, Math.max(estateFrom(e.id), s.t - 12)) - 1, n = s.est[e.id] || 0; return <li key={e.id}><div><b>{e.name}{n > 0 && <i> {n}채</i>}</b><small>{e.what}</small>{yet ? <small>{yearOf(estateFrom(e.id))}년에 나와요</small> : <p className="num">{won(p, false)}원 <Up x={y}>{pct(Math.abs(y)).replace("+", "")}</Up> <small>1년 전보다 · 월세 {won(p * e.yield / 12)}원</small></p>}</div>
      {!yet && <div className="three"><Btn kind="ink" off={s.cash < p * 1.03} onClick={() => run((x) => G.buyEstate(x, e.id, false), `${josa(e.name, "을", "를")} 샀어요`)}>현금으로</Btn><Btn off={s.cash < p * .43} onClick={() => run((x) => G.buyEstate(x, e.id, true), `대출을 끼고 ${josa(e.name, "을", "를")} 샀어요`)}>대출 끼고 ({won(p * .43)}~)</Btn>{n > 0 && <Btn onClick={() => act((x) => { const g = G.sellEstate(x, e.id); toast(`팔아서 ${won(g)}원이 들어왔어요`); })}>팔기</Btn>}</div>}</li>; })}</ul></section>
    <section className="card"><h2>대출</h2><dl className="kv"><div><dt>갚을 돈</dt><dd className="num">{won(s.debt, false)}원</dd></div><div><dt>빌릴 수 있는 한도</dt><dd className="num">{won(cap, false)}원</dd></div><div><dt>이자 (1년)</dt><dd className="num">{G.loanRate(s).toFixed(1)}%</dd></div></dl>
      <div className="four"><Btn off={cap - s.debt < 1e4} onClick={() => act((x) => { toast(`${won(G.borrow(x, (cap - s.debt) / 2))}원을 빌렸어요`); })}>절반 빌리기</Btn><Btn off={cap - s.debt < 1e4} onClick={() => act((x) => { toast(`${won(G.borrow(x, cap))}원을 빌렸어요`); })}>끝까지</Btn><Btn kind="ink" off={!s.debt || s.cash < 1} onClick={() => act((x) => { toast(`${won(G.repay(x, s.debt / 2))}원을 갚았어요`); })}>절반 갚기</Btn><Btn kind="ink" off={!s.debt || s.cash < 1} onClick={() => act((x) => { toast(`${won(G.repay(x, s.debt))}원을 갚았어요`); })}>다 갚기</Btn></div><p className="tiny mut">집값이 떨어져 빚이 한도를 많이 넘으면 가진 걸 강제로 팔게 돼요.</p></section>
  </>;
}

const REG: [keyof S["reg"], string, string][] = [["bro", "동생 지훈", "2003년, 카드 빚"], ["mom", "엄마", "2009년 봄"], ["gi", "기철이 형", "2013년 겨울"]];
function Note({ s, act, toast, reset }: Px & { reset: () => void }) {
  const [on, setOn] = useState(snd.on), [ask, setAsk] = useState(false);
  const memos = MEMOS.filter((m) => s.t >= m.from - 12 && (s.t <= m.until || s.memo.includes(m.id))).sort((a, b) => Number(s.t > a.until) - Number(s.t > b.until) || a.until - b.until);
  const years = s.hist.map((v, i) => [i, v] as const).filter(([i]) => i % 12 === 11 || i === s.hist.length - 1).reverse();
  return <>
    <section className="card"><h2>놓치고 싶지 않은 사람</h2><ul className="regs">{REG.map(([k, n, d]) => <li key={k} className={s.reg[k]}><b>{n}</b><small>{d}</small><em>{s.reg[k] === "saved" ? "지켰다" : s.reg[k] === "lost" ? "놓쳤다" : "아직"}</em></li>)}</ul></section>
    <section className="card"><header className="row"><h2>기억 수첩</h2><span className="piece num">기억 조각 {s.piece}</span></header><p className="mut">조각을 쓰면 흐릿한 기억이 또렷해져요. 지식을 20 올릴 때마다 하나 생겨요.</p>
      <ul className="memos">{memos.map((m) => { const open = s.memo.includes(m.id), past = s.t > m.until; return <li key={m.id} className={cx(open && "open", past && "past")}><AnimatePresence mode="wait" initial={false}>{open ? <motion.div key="o" initial={{ filter: "blur(9px)", opacity: .3 }} animate={{ filter: "blur(0px)", opacity: 1 }} transition={{ duration: .7 }}><b>{m.dim}</b><p>{m.clear(s)}</p></motion.div> : <motion.div key="c" className="dim" exit={{ opacity: 0 }}><b>{m.dim}</b><p aria-hidden="true">기억이 날 듯 말 듯 하다. 무언가 크게 오르고 내렸던 것 같은데</p><Btn kind="sun" off={s.piece < m.cost} onClick={() => act((x) => { const e = G.openMemo(x, m.id); if (e) toast(e); else beep(700, .5, "sine", .12, 1400); })}>조각 {m.cost}개로 펼치기</Btn></motion.div>}</AnimatePresence></li>; })}</ul></section>
    <section className="card"><h2>내 순자산</h2><Series key={s.t} data={s.hist} from={0} fmt={(v) => won(v) + "원"} name="순자산" /><details><summary>해마다 표로 보기</summary><table><thead><tr><th>때</th><th>순자산</th></tr></thead><tbody>{years.map(([i, v]) => <tr key={i}><td className="num">{when(i)}</td><td className="num">{won(v)}원</td></tr>)}</tbody></table></details></section>
    <section className="card row wrap"><Btn onClick={() => { setSnd(!on); setOn(!on); }}>소리 {on ? "끄기" : "켜기"}</Btn><Btn onClick={() => setAsk(true)}>제목 화면으로</Btn></section>
    <Sheet open={ask} close={() => setAsk(false)} title="제목 화면으로"><h2>제목 화면으로 갈까요?</h2><p className="mut">지금까지 한 건 저장돼 있어요. ‘이어서 하기’로 돌아올 수 있어요.</p><div className="two-b"><Btn onClick={() => setAsk(false)}>계속하기</Btn><Btn kind="ink" onClick={reset}>나가기</Btn></div></Sheet>
  </>;
}

function EventSheet({ s, act }: { s: S; act: Px["act"] }) {
  const [res, setRes] = useState<{ e: string; t: string } | null>(null), id = res?.e ?? s.ev, keep = useRef(id); if (id) keep.current = id;
  const e = keep.current ? G.evOf(keep.current) : null; if (!e) return null;
  return <Sheet open={!!id} close={res ? () => setRes(null) : undefined} title={e.title}>
    <div className="ev"><span className={cx("tag", e.tag.startsWith("후회") && "hot")}>{e.tag}</span><h2>{e.title}</h2><AnimatePresence mode="wait">{res ? <motion.div key="r" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}><p className="story">{res.t}</p><Btn kind="ink" className="wide" onClick={() => setRes(null)}>새벽으로 돌아가기</Btn></motion.div>
      : <motion.div key="q" exit={{ opacity: 0 }} transition={{ duration: .12 }}><p className="story">{e.text}</p><div className="opts">{e.opts.map((o, i) => { const ok = !o.ok || o.ok(s); return <motion.button key={o.t} type="button" disabled={!ok} whileTap={ok ? { scale: .98 } : undefined} onClick={() => { beep(500, .08); let t = ""; act((x) => { t = G.choose(x, i); }); setRes({ e: e.id, t }); }}><b>{o.t}</b>{(o.sub || !ok) && <small>{ok ? o.sub : `${o.sub ? o.sub + " · " : ""}${o.no}`}</small>}</motion.button>; })}</div></motion.div>}</AnimatePresence></div>
  </Sheet>;
}

function Ending({ s, more, again }: { s: S; more: () => void; again: () => void }) {
  const e = G.ending(s), [msg, setMsg] = useState("");
  const share = async () => { const text = `두 번째 새벽 — ${e.title}\n순자산 ${won(e.worth)}원 · 지킨 사람 ${e.saved}/3\nhttps://quant-lounge-kr.github.io/dawn/`; try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); setMsg("복사했어요. 붙여 넣으면 돼요"); } } catch (x) { if ((x as Error).name !== "AbortError") setMsg("이 기기에서는 보낼 수 없어요"); } };
  return <main className="ending"><motion.div className="label" initial={{ y: 60, rotate: -3, opacity: 0 }} animate={{ y: 0, rotate: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 160, damping: 20 }}>
    <p className="mut num">1998.01 → 2026.12</p><h1>{e.title}</h1><p>{e.sub}</p><p className="price num"><Count v={e.worth} />원</p><Series data={s.hist.slice(0, LAST + 1)} from={0} fmt={(v) => won(v) + "원"} name="순자산" />
    <ul className="regs">{REG.map(([k, n, d]) => <li key={k} className={s.reg[k]}><b>{n}</b><small>{d}</small><em>{s.reg[k] === "saved" ? "지켰다" : "놓쳤다"}</em></li>)}</ul><p className="story">{e.heart}</p>
    <dl className="kv"><div><dt>직접 나른 상자</dt><dd className="num">{s.drops.toLocaleString()}개</dd></div><div><dt>한 번에 가장 많이</dt><dd className="num">{s.best}개</dd></div></dl><div className="bars" aria-hidden="true" /></motion.div>
    <div className="end-b"><Btn kind="sun" className="wide" onClick={more}>모르는 미래로 계속 살기</Btn><p className="tiny">2027년부터는 기억이 없어요. 진짜 실력으로 살아요.</p><Btn className="wide ghost" onClick={again}>다시 회귀하기 (기억 조각 +1)</Btn><Btn className="wide ghost" onClick={share}>결과 보내기</Btn><p role="status">{msg}</p></div></main>;
}

function Game({ first, leave, again }: { first: S; leave: () => void; again: (s: S) => void }) {
  const [s, setS] = useState(first), cur = useRef(first), [tab, setTab] = useState<Tab>("home"), [drive, setDrive] = useState(false), [msg, setMsg] = useState<{ id: number; t: string } | null>(null), body = useRef<HTMLDivElement>(null);
  const act = useCallback((f: (s: S) => void) => { const n = structuredClone(cur.current); f(n); n.worth = G.worthOf(n); cur.current = n; setS(n); store(KEY, n); }, []);
  const tm = useRef(0), toast = useCallback((t: string) => { setMsg({ id: Date.now(), t }); clearTimeout(tm.current); tm.current = window.setTimeout(() => setMsg(null), 2400); }, []);
  const go = useCallback((t: Tab) => { setTab(t); body.current?.scrollTo(0, 0); }, []);
  const next = (many: boolean) => { if (cur.current.ev) return; let k = 1; act((x) => { if (many) k = G.skip(x, 6); else G.nextMonth(x); }); const x = cur.current; beep(x.last!.after >= x.last!.before ? 440 : 260, .12); if (x.last!.bad) toast(x.last!.notes[0] || "몸이 무거워요"); else if (many) toast(`${k}달이 지났어요`); if (tab !== "home") go("home"); else body.current?.scrollTo({ top: 0, behavior: "smooth" }); };
  const worthMini = (score: number) => G.workPay(s, 1) * Math.min(1.6, score / 26);
  if (s.over && !s.free) return <Ending s={s} more={() => act((x) => { x.free = true; x.over = false; })} again={() => again(s)} />;
  const p = { s, act, toast };
  return <div className="app"><header className="head"><div className="date"><b className="num">{when(s.t)}</b><span>{20 + Math.floor(s.t / 12)}살 · {s.free ? "모르는 미래" : `그날까지 ${Math.floor((LAST - s.t) / 12)}년 ${(LAST - s.t) % 12}달`}</span></div><div className="money"><span>순자산</span><b className="num"><Count v={s.worth} />원</b><small className="num">현금 {won(s.cash)}{s.debt > 0 && ` · 빚 ${won(s.debt)}`}</small></div></header>
    <div className="body" ref={body}><AnimatePresence mode="wait" initial={false}><motion.div key={tab} className="page" initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} transition={{ duration: .15 }}>{tab === "home" ? <Home {...p} drive={() => (s.played === s.t || s.sick ? toast("이번 달은 이미 했어요") : setDrive(true))} go={go} /> : tab === "invest" ? <Invest {...p} /> : tab === "own" ? <Own {...p} /> : <Note {...p} reset={leave} />}</motion.div></AnimatePresence></div>
    <footer className="foot"><div className="go"><Btn kind="sun" onClick={() => next(false)}>다음 달 <Icon n="play" s={16} /></Btn><Btn kind="ink" onClick={() => next(true)} label="최대 6달 빨리 넘기기"><Icon n="ff" s={18} />6달</Btn></div>
      <nav aria-label="메뉴">{([["home", "work", "홈"], ["invest", "chart", "투자"], ["own", "truck", "집·차"], ["note", "note", "수첩"]] as [Tab, string, string][]).map(([k, i, t]) => <button key={k} type="button" aria-current={tab === k ? "page" : undefined} onClick={() => go(k)}>{tab === k && <motion.i layoutId="tab" transition={spring} />}<Icon n={i} /><span>{t}{k === "note" && s.piece > 0 && <em className="num" aria-label={`기억 조각 ${s.piece}개`}>{s.piece}</em>}</span></button>)}</nav></footer>
    <EventSheet s={s} act={act} />
    <AnimatePresence>{drive && <Drive key="d" worth={worthMini} quit={() => setDrive(false)} done={(b, sc) => { act((x) => { x.played = x.t; x.bonus = Math.round(worthMini(sc)); x.drops += b; x.best = Math.max(x.best, b); G.tire(x, 3); x.trust = Math.min(100, x.trust + (b >= 18 ? .6 : .2)); G.todo(x, "drive"); }); setDrive(false); }} />}</AnimatePresence>
    <div role="status" className="toast-w"><AnimatePresence>{msg && <motion.div key={msg.id} className="toast" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }}>{msg.t}</motion.div>}</AnimatePresence></div>
  </div>;
}

function App() {
  const [view, setView] = useState<"title" | "intro" | "game">("title"), [game, setGame] = useState<S | null>(() => { const s = load<S>(KEY); return s && s.v === 1 && Number.isFinite(s.cash) && s.hist ? s : null; }), [hall, setHall] = useState<Rec[]>(() => load<Rec[]>(HALL) || []), [ask, setAsk] = useState(false);
  const fresh = (runs: number) => { const s = G.newGame(Math.floor(Math.random() * 2 ** 31), runs); store(KEY, s); setGame(s); return s; };
  const again = (s: S) => { const e = G.ending(s), h = [...hall, { title: e.title, worth: e.worth, saved: e.saved }].sort((a, b) => b.worth - a.worth).slice(0, 10); setHall(h); store(HALL, h); fresh(s.runs + 1); setView("intro"); };
  const start = () => { fresh(hall.length); setAsk(false); setView("intro"); };
  return <MotionConfig reducedMotion="user">
    {view === "title" ? <><Title hall={hall} go={() => (game && game.t > 0 ? setAsk(true) : start())} cont={game && game.t > 0 ? { label: when(game.t), on: () => setView("game") } : undefined} /><Sheet open={ask} close={() => setAsk(false)} title="처음부터 새로"><h2>처음부터 새로 할까요?</h2><p className="mut">하던 판({game ? when(game.t) : ""}, {game ? won(game.worth) : ""}원)은 사라져요.</p><div className="two-b"><Btn onClick={() => setAsk(false)}>아니요</Btn><Btn kind="ink" onClick={start}>새로 시작</Btn></div></Sheet></>
      : view === "intro" ? <Intro done={() => setView("game")} /> : game && <Game key={game.seed} first={game} leave={() => { setGame(load<S>(KEY)); setView("title"); }} again={again} />}
  </MotionConfig>;
}
createRoot(document.getElementById("root")!).render(<App />);
