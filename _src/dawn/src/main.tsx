import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import * as G from "./engine";
import * as C from "./company";
import { Drive } from "./drive";
import { type Duel, Firm, Raid } from "./firm";
import { josa, pct, price, won } from "./fmt";
import { Intro, Title } from "./intro";
import { Actors, HOMES, img, loadGfx, type Play, Scene, seasonOf } from "./scene";
import { beep, setBgm, setSnd, sfx, snd, tempo } from "./sound";
import { CAST, MEMOS, NEWS } from "./story";
import { Btn, Chips, Count, cx, Icon, Series, Sheet, Spark, spring, Up } from "./ui";
import { ASSETS, ESTATES, estateFrom, estatePrice, type Group, LAST, monthOf, RIDES, yearOf } from "./world";

type S = G.State; type Tab = "home" | "invest" | "firm" | "own" | "note";
const KEY = "dawn.save.v1", HALL = "dawn.hall.v1";
interface Rec { title: string; worth: number; saved: number }
const load = <T,>(k: string): T | null => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } };
const store = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 저장 공간이 없으면 이번 판만 */ } };
const ACT: Record<G.Act, [string, string]> = { work: ["배송", "돈"], study: ["공부", "지식"], body: ["운동", "체력"], people: ["사람", "인맥"], home: ["본가", "가족"], rest: ["쉬기", "피로↓"] };
const when = (t: number) => `${yearOf(t)}.${String(monthOf(t)).padStart(2, "0")}`;
interface Px { s: S; act: (f: (s: S) => void) => void; toast: (t: string) => void }

function Meter({ n, i, v, warn, hint, tap }: { n: string; i: string; v: number; warn?: boolean; hint: string; tap: (t: string) => void }) {
  const was = useRef(v), [d, setD] = useState<{ id: number; x: number } | null>(null);
  useEffect(() => { const x = Math.round(v) - Math.round(was.current); was.current = v; if (!x) return; setD({ id: Date.now(), x }); const h = setTimeout(() => setD(null), 1700); return () => clearTimeout(h); }, [v]);
  return <motion.button type="button" className={cx("meter", i, warn && "warn")} whileTap={{ scale: .92 }} onClick={() => tap(`${n} ${Math.round(v)} · ${hint}`)} aria-label={`${n} ${Math.round(v)}. ${hint}`}>
    <span className="dial"><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx={22} cy={22} r={19} /><motion.circle cx={22} cy={22} r={19} className="arc" pathLength={100} strokeDasharray="100 100" animate={{ strokeDashoffset: 100 - v }} transition={spring} /></svg><b>{Math.round(v)}</b>
      <AnimatePresence>{d && <motion.em key={d.id} className={(n === "피로" ? d.x < 0 : d.x > 0) ? "plus" : "minus"} aria-hidden="true" initial={{ y: 8, scale: .4, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} exit={{ y: -8, opacity: 0 }} transition={spring}>{d.x > 0 ? "+" : ""}{d.x}</motion.em>}</AnimatePresence></span><small>{n}</small></motion.button>;
}

function Home({ s, act, toast, drive, go, play, played: done }: Px & { drive: () => void; go: (t: Tab) => void; play: Play | null; played: () => void }) {
  const n = G.slots(s), plan = s.plan.slice(0, n), news = s.last?.news ?? NEWS.findIndex((x) => x[0] === "9801"), item = s.t === 0 ? NEWS[0] : news >= 0 ? NEWS[news] : null;
  const tier = s.live === "semi" ? 0 : s.live === "room" ? 1 : ESTATES.find((e) => e.id === s.live)!.tier, played = s.played === s.t;
  const next = plan.reduce((a, p) => a + G.tireOf(s, p), 0) - G.restOf(s), todo = G.TODO.find((x) => !s.todo.includes(x.id));
  const put = (a: G.Act) => { beep(330, .05); act((x) => { const p = x.plan.slice(0, n); if (p.length >= n) p.pop(); p.push(a); x.plan = p; }); };
  const home = HOMES[tier];
  return <div className="home">
    <div className="stage"><Scene month={monthOf(s.t)} year={yearOf(s.t)} home={home} ride={s.ride} tired={s.tired >= 70 || !!s.sick} play={play} done={done} />
      {!play && <>{todo && <motion.button type="button" className="todo" whileTap={{ scale: .95 }} onClick={() => (todo.id === "drive" ? drive() : go(todo.id === "memo" ? "note" : todo.id === "stock" ? "invest" : "own"))}><small>할 일 {s.todo.length + 1}/{G.TODO.length}</small><b>{todo.t}</b></motion.button>}
      <motion.button type="button" className={cx("drive-b", played && "done")} disabled={played || !!s.sick} whileTap={{ scale: .93 }} onClick={drive}><Icon n="work" s={24} /><span>{played ? <>+{won(s.bonus)}원<small>다음 달에 받아요</small></> : <>직접 배송<small>30초 게임</small></>}</span></motion.button></>}
      <AnimatePresence mode="wait">{item && !play && <motion.article key={item[1]} className="news" initial={{ y: 26, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} transition={spring}><h2>{item[1]}</h2><p>{item[2]}</p></motion.article>}</AnimatePresence></div>
    <div className="desk-b">
      {s.last && s.last.notes.length > 0 && <ul className="notes">{s.last.notes.map((x) => <li key={x}>{x}</li>)}</ul>}
      <div className="meters"><Meter tap={toast} n="지식" i="study" v={s.know} hint="20부터 해외, 30부터 코인" /><Meter tap={toast} n="체력" i="body" v={s.body} hint="40, 80이면 할 일 한 칸 더" /><Meter tap={toast} n="인맥" i="people" v={s.net} hint="배송 수입이 늘어요" /><Meter tap={toast} n="신용" i="work" v={s.trust} hint="대출이 쉬워져요" /><Meter tap={toast} n="가족" i="home" v={s.fam} hint="소중한 순간에 필요해요" /><Meter tap={toast} n="피로" i="rest" v={s.tired} warn={s.tired >= 70} hint="100이면 쓰러져요" /></div>
      <header className="row"><h2>이번 달 계획</h2><span className={cx("mut", (s.tired + next >= 70 || !plan.includes("work")) && "red")}>{s.sick ? "이번 달은 누워 있어요" : !plan.includes("work") ? "배송이 없으면 돈이 안 들어와요" : `피로 ${next >= 0 ? "+" : ""}${Math.round(next)}`}</span></header>
      <div className="slots" style={{ gridTemplateColumns: `repeat(${n}, 1fr)` }}>{Array.from({ length: n }, (_, i) => <motion.button key={i + (plan[i] || "")} type="button" className={cx("slot", plan[i])} initial={{ scale: .8 }} animate={{ scale: 1 }} transition={spring} whileTap={{ scale: .93 }} aria-label={plan[i] ? `${ACT[plan[i]][0]} 빼기` : "빈 칸"} onClick={() => plan[i] && act((x) => { x.plan = plan.filter((_, j) => j !== i); })}>{plan[i] ? <><Icon n={plan[i]} s={20} />{ACT[plan[i]][0]}</> : "비었음"}</motion.button>)}</div>
      <div className="acts">{(Object.keys(ACT) as G.Act[]).map((a) => <motion.button key={a} type="button" className="act" whileTap={{ scale: .92 }} transition={spring} onClick={() => put(a)}><img src={img(`a-${a}`)} alt="" /><b>{ACT[a][0]}</b><small>{a === "work" ? `+${won(G.workPay(s, 1))}` : ACT[a][1]}</small></motion.button>)}</div>
      {s.last && <details className="card slip"><summary><span>지난 정산</span><b><Up x={s.last.after - s.last.before}>{won(Math.abs(s.last.after - s.last.before))}원</Up></b></summary><dl>{s.last.lines.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v > 0 ? "+" : ""}{won(v)}</dd></div>)}</dl></details>}
    </div>
  </div>;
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
    <header className="row"><Badge id={k} /><div className="grow"><h2>{a.name}</h2><p className="mut">{a.what}</p></div><button type="button" className="x" aria-label="닫기" onClick={close}><Icon n="x" /></button></header>
    <p className="price">{price(p)} <Up x={p / data[0] - 1}>{pct(Math.abs(p / data[0] - 1)).replace("+", "")}</Up></p>
    <Chips label="기간" list={[["12", "1년"], ["60", "5년"], ["all", "전체"]]} v={r} set={setR} />
    <Series key={k + r + s.t} data={data} from={start} fmt={price} name={a.name} />
    {h && <dl className="kv"><div><dt>내가 가진 값</dt><dd >{won(v, false)}원</dd></div><div><dt>수익</dt><dd ><Up x={v - h.cost}>{won(Math.abs(v - h.cost))}원 ({pct(Math.abs(v / h.cost - 1)).replace("+", "")})</Up></dd></div></dl>}
    {no ? <p className="lock"><Icon n="key" s={18} />{no}. 공부를 하면 올라요.</p> : <><h3>사기 <span className="mut">현금 {won(s.cash)}원</span></h3><div className="four">{([[.1, "10%"], [.25, "25%"], [.5, "절반"], [1, "전부"]] as const).map(([f, t]) => <Btn key={t} kind="ink" onClick={() => doBuy(f)}>{t}</Btn>)}</div></>}
    {h && <><h3>팔기</h3><div className="four">{([[.1, "10%"], [.25, "25%"], [.5, "절반"], [1, "전부"]] as const).map(([f, t]) => <Btn key={t} onClick={() => doSell(f)}>{t}</Btn>)}</div></>}
    <p className="tiny mut">{room < s.cash ? `시장이 작아서 지금은 ${won(Math.max(0, room))}원까지만 더 살 수 있어요. ` : ""}{s.t <= LAST ? `그달의 실제 마지막 값이에요. 주식을 쪼갠 건 지금 기준으로 맞췄어요.${a.group === "us" || a.group === "coin" ? " 그때 환율로 바꾼 원화예요." : ""} ` : "2027년부터는 아무도 모르는 값이에요. "}사고팔 때 0.3%가 수수료로 나가요.</p>
  </Sheet>;
}

const TINT = ["#ff6b4a", "#4b82e8", "#2fb98a", "#8a63d8", "#e39a1c", "#e2558a", "#2d9fc4"];
const Badge = ({ id }: { id: string }) => <i className="badge" style={{ background: TINT[ASSETS.findIndex((a) => a.id === id) % TINT.length] }} aria-hidden="true">{G.asset(id).name[0]}</i>;
function Invest(p: Px) {
  const { s } = p, [f, setF] = useState<"all" | "mine" | Group>("all"), [id, setId] = useState<string | null>(null);
  const v = G.stockVal(s), cost = Object.values(s.hold).reduce((a, h) => a + h.cost, 0);
  const [q, setQ] = useState(""), [by, setBy] = useState<"hot" | "up" | "dn">("hot"), [more, setMore] = useState(30), find = q.trim().toLowerCase().replace(/\s/g, "");
  const chg = (id: string) => { const a = Math.max(G.market(s).from[id], s.t - 12); return G.priceOf(s, id) / G.priceOf(s, id, a) - 1; };
  const all = ASSETS.filter((a) => G.live(s, a.id) && (!find || (a.name + a.what + a.id).toLowerCase().replace(/\s/g, "").includes(find)) && (f === "all" || (f === "mine" ? s.hold[a.id] : a.group === f))).sort((a, b) => (by === "hot" ? G.holdVal(s, b.id) - G.holdVal(s, a.id) : (chg(b.id) - chg(a.id)) * (by === "up" ? 1 : -1))), list = all.slice(0, more);
  return <>
    <section className="card two"><div><span>투자한 돈</span><b ><Count v={v} />원</b>{v > 0 && <small ><Up x={v - cost}>{won(Math.abs(v - cost))} ({pct(Math.abs(v / cost - 1)).replace("+", "")})</Up></small>}</div><div><span>남은 현금</span><b ><Count v={s.cash} />원</b></div></section>
    <Chips label="종류" list={[["all", "전체"], ["mine", "내 것"], ["kr", "국내"], ["safe", "묶음·금"], ["us", "해외"], ["coin", "코인"]]} v={f} set={(x) => { setF(x); setMore(30); }} />
    <div className="find"><input type="search" value={q} placeholder="회사 이름 찾기" aria-label="회사 이름 찾기" onChange={(e) => { setQ(e.target.value); setMore(30); }} /><button type="button" className="chip" onClick={() => setBy(by === "hot" ? "up" : by === "up" ? "dn" : "hot")} aria-label="순서 바꾸기">{by === "hot" ? "인기순" : by === "up" ? "1년 많이 오른" : "1년 많이 내린"}</button></div>
    <ul className="list card">{list.map((a) => { const x = G.priceOf(s, a.id), y = G.priceOf(s, a.id, Math.max(G.market(s).from[a.id], s.t - 1)), c = by === "hot" ? x / y - 1 : chg(a.id), d = Array.from(G.market(s).p[a.id].slice(Math.max(G.market(s).from[a.id], s.t - 24), s.t + 1)), h = G.holdVal(s, a.id);
      return <li key={a.id}><motion.button type="button" whileTap={{ scale: .985 }} onClick={() => setId(a.id)}><Badge id={a.id} /><span className="nm"><b>{a.name}</b><small>{h ? `보유 ${won(h)}원` : a.what}</small></span>{d.length > 2 ? <Spark d={d} up={d[d.length - 1] >= d[0]} /> : G.market(s).from[a.id] > 0 ? <em className="new">새로 나옴</em> : <i />}<span className="pr"><b>{price(x)}</b><Up x={c}>{pct(Math.abs(c)).replace("+", "")}</Up></span></motion.button></li>; })}
      {!list.length && <li className="empty mut">{find ? "그런 이름은 지금 없어요. 아직 생기지 않은 회사일 수도 있어요" : f === "coin" ? "아직 세상에 없어요. 2011년에 나와요" : f === "us" ? "아직 없어요" : "아직 가진 게 없어요"}</li>}</ul>
    {all.length > more && <Btn className="wide" onClick={() => setMore(more + 40)}>더 보기 ({all.length - more}개 남음)</Btn>}
    <AssetSheet {...p} id={id} close={() => setId(null)} />
  </>;
}

function Own({ s, act, toast }: Px) {
  const cap = G.loanCap(s), run = (f: (x: S) => string | null, ok: string) => act((x) => { const e = f(x); if (e) { toast(e); beep(160, .1, "square", .05); } else { toast(ok); beep(660, .14, "triangle", .12, 990); } });
  const tier = s.live === "semi" ? 0 : s.live === "room" ? 1 : ESTATES.find((e) => e.id === s.live)!.tier;
  const home = s.live === "semi" ? "반지하 월세방" : s.live === "room" ? "햇빛 드는 원룸" : ESTATES.find((e) => e.id === s.live)!.name;
  return <>
    <section className="card live"><img src={img(`bg-${HOMES[tier]}-${seasonOf(monthOf(s.t))}`)} alt="" /><h2>{home}</h2><p className="mut">매달 피로가 {G.restOf(s)} 풀려요 · 집세와 관리비 {won(G.rentOf(s))}원</p>
      {s.live === "semi" && <Btn onClick={() => act((x) => { x.live = "room"; toast("원룸으로 이사했어요"); })}>원룸으로 이사 (월 {won(G.rentOf({ ...s, live: "room" }))}원, 피로가 6 더 풀림)</Btn>}</section>
    <section className="card"><h2>내 차</h2><ul className="buy">{RIDES.map((r, i) => { const now = r.id === s.ride, old = RIDES.findIndex((x) => x.id === s.ride) > i, yet = s.t < r.from; return <li key={r.id} className={cx(now && "now", old && "old")}><img src={img(`th-${r.id}`)} alt="" loading="lazy" /><div className="grow"><b>{r.name}</b><small>{yet ? `${yearOf(r.from)}년에 나와요` : `${r.what} · 수입 ${r.mul}배`}</small></div>{now ? <em>타는 중</em> : old ? <em className="mut">지난 차</em> : <Btn off={yet || s.cash < G.ridePrice(s, r.id)} onClick={() => run((x) => G.buyRide(x, r.id), `${r.name}, 오늘부터 내 차!`)}>{won(G.ridePrice(s, r.id))}원</Btn>}</li>; })}</ul></section>
    <section className="card"><h2>집과 건물</h2><ul className="buy tall">{ESTATES.map((e) => { const yet = s.t < estateFrom(e.id), p = estatePrice(e.id, s.t), y = p / estatePrice(e.id, Math.max(estateFrom(e.id), s.t - 12)) - 1, n = s.est[e.id] || 0; return <li key={e.id}><div className="est"><img src={img(`th-${e.id}`)} alt="" loading="lazy" /><div className="grow"><b>{e.name}{n > 0 && <i> {n}채</i>}</b><small>{e.what}</small>{yet ? <small>{yearOf(estateFrom(e.id))}년에 나와요</small> : <p >{won(p, false)}원 <Up x={y}>{pct(Math.abs(y)).replace("+", "")}</Up> <small>1년 전보다 · 월세 {won(p * e.yield / 12)}원</small></p>}</div></div>
      {!yet && <div className="three"><Btn kind="ink" off={s.cash < p * 1.03} onClick={() => run((x) => G.buyEstate(x, e.id, false), `${josa(e.name, "을", "를")} 샀어요`)}>현금으로</Btn><Btn off={s.cash < p * .43} onClick={() => run((x) => G.buyEstate(x, e.id, true), `대출을 끼고 ${josa(e.name, "을", "를")} 샀어요`)}>대출 끼고 ({won(p * .43)}~)</Btn>{n > 0 && <Btn onClick={() => act((x) => { const g = G.sellEstate(x, e.id); toast(`팔아서 ${won(g)}원이 들어왔어요`); })}>팔기</Btn>}</div>}</li>; })}</ul></section>
    <section className="card"><h2>대출</h2><dl className="kv"><div><dt>갚을 돈</dt><dd >{won(s.debt, false)}원</dd></div><div><dt>빌릴 수 있는 한도</dt><dd >{won(cap, false)}원</dd></div><div><dt>이자 (1년)</dt><dd >{G.loanRate(s).toFixed(1)}%</dd></div></dl>
      <div className="four"><Btn off={cap - s.debt < 1e4} onClick={() => act((x) => { toast(`${won(G.borrow(x, (cap - s.debt) / 2))}원을 빌렸어요`); })}>절반 빌리기</Btn><Btn off={cap - s.debt < 1e4} onClick={() => act((x) => { toast(`${won(G.borrow(x, cap))}원을 빌렸어요`); })}>끝까지</Btn><Btn kind="ink" off={!s.debt || s.cash < 1} onClick={() => act((x) => { toast(`${won(G.repay(x, s.debt / 2))}원을 갚았어요`); })}>절반 갚기</Btn><Btn kind="ink" off={!s.debt || s.cash < 1} onClick={() => act((x) => { toast(`${won(G.repay(x, s.debt))}원을 갚았어요`); })}>다 갚기</Btn></div><p className="tiny mut">집값이 떨어져 빚이 한도를 많이 넘으면 가진 걸 강제로 팔게 돼요.</p></section>
  </>;
}

const REG: [keyof S["reg"], string, string][] = [["bro", "동생 지훈", "2003년, 카드 빚"], ["mom", "엄마", "2009년 봄"], ["gi", "기철이 형", "2013년 겨울"]];
function Note({ s, act, toast, reset }: Px & { reset: () => void }) {
  const [on, setOn] = useState(snd.on), [bgm, setMus] = useState(snd.bgm), [ask, setAsk] = useState(false);
  const memos = MEMOS.filter((m) => s.t >= m.from - 12 && (s.t <= m.until || s.memo.includes(m.id))).sort((a, b) => Number(s.t > a.until) - Number(s.t > b.until) || a.until - b.until);
  const years = s.hist.map((v, i) => [i, v] as const).filter(([i]) => i % 12 === 11 || i === s.hist.length - 1).reverse();
  return <>
    <section className="card"><h2>놓치고 싶지 않은 사람</h2><ul className="regs">{REG.map(([k, n, d]) => <li key={k} className={s.reg[k]}><span className="face"><img src={img(k)} alt="" /></span><div className="grow"><b>{n}</b><small>{d}</small></div><em>{s.reg[k] === "saved" ? "지켰다" : s.reg[k] === "lost" ? "놓쳤다" : "아직"}</em></li>)}</ul></section>
    <section className="card"><header className="row"><h2>기억 수첩</h2><span className="piece">기억 조각 {s.piece}</span></header><p className="mut">조각을 쓰면 흐릿한 기억이 또렷해져요. 지식을 20 올릴 때마다 하나 생겨요.</p>
      <ul className="memos">{memos.map((m) => { const open = s.memo.includes(m.id), past = s.t > m.until; return <li key={m.id} className={cx(open && "open", past && "past")}><AnimatePresence mode="wait" initial={false}>{open ? <motion.div key="o" initial={{ filter: "blur(9px)", opacity: .3 }} animate={{ filter: "blur(0px)", opacity: 1 }} transition={{ duration: .7 }}><b>{m.dim}</b><p>{m.clear(s)}</p></motion.div> : <motion.div key="c" className="dim" exit={{ opacity: 0 }}><b>{m.dim}</b><p aria-hidden="true">기억이 날 듯 말 듯 하다. 무언가 크게 오르고 내렸던 것 같은데</p><Btn kind="sun" off={s.piece < m.cost} onClick={() => act((x) => { const e = G.openMemo(x, m.id); if (e) toast(e); else beep(700, .5, "sine", .12, 1400); })}>조각 {m.cost}개로 펼치기</Btn></motion.div>}</AnimatePresence></li>; })}</ul></section>
    <section className="card"><h2>내 순자산</h2><Series key={s.t} data={s.hist} from={0} fmt={(v) => won(v) + "원"} name="순자산" /><details><summary>해마다 표로 보기</summary><table><thead><tr><th>때</th><th>순자산</th></tr></thead><tbody>{years.map(([i, v]) => <tr key={i}><td >{when(i)}</td><td >{won(v)}원</td></tr>)}</tbody></table></details></section>
    <section className="card row wrap"><Btn onClick={() => { setSnd(!on); setOn(!on); }}>효과음 {on ? "끄기" : "켜기"}</Btn><Btn onClick={() => { setBgm(!bgm); setMus(!bgm); }}>음악 {bgm ? "끄기" : "켜기"}</Btn><Btn onClick={() => setAsk(true)}>제목 화면으로</Btn></section>
    <Sheet open={ask} close={() => setAsk(false)} title="제목 화면으로"><h2>제목 화면으로 갈까요?</h2><p className="mut">지금까지 한 건 저장돼 있어요. ‘이어서 하기’로 돌아올 수 있어요.</p><div className="two-b"><Btn onClick={() => setAsk(false)}>계속하기</Btn><Btn kind="ink" onClick={reset}>나가기</Btn></div></Sheet>
  </>;
}

function EventSheet({ s, act, hold, busy }: { s: S; act: Px["act"]; hold: boolean; busy: (on: boolean) => void }) {
  const [res, setRes] = useState<{ e: string; t: string; good: boolean } | null>(null), id = res?.e ?? (hold ? null : s.ev), keep = useRef(id), box = useRef<HTMLDivElement>(null); if (id) keep.current = id;
  useEffect(() => { if (id) box.current?.focus({ preventScroll: true }); }, [id, res]); useEffect(() => { if (id && !res) sfx("event"); }, [id]);
  const e = keep.current ? G.evOf(keep.current) : null; if (!e) return null; const [who, name] = CAST[e.id];
  return <AnimatePresence>{id && <motion.div key={e.id} className={cx("vn", e.tag.startsWith("후회") && "hot")} role="dialog" aria-modal="true" aria-label={e.title} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: .25 }}>
    <h2 className="vn-t"><small>{e.tag}</small>{e.title}</h2>
    <div className="vn-p"><Actors who={[who]} react={res ? (res.good ? "good" : "bad") : null} /></div>
    <div className="vn-b" ref={box} tabIndex={-1}><span className="plate">{name}</span><AnimatePresence mode="wait" initial={false}>{res ? <motion.div key="r" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}><p className="story">{res.t}</p><Btn kind="sun" className="wide" onClick={() => { setRes(null); busy(false); }}>새벽으로 돌아가기</Btn></motion.div>
      : <motion.div key="q" exit={{ opacity: 0 }} transition={{ duration: .12 }}><p className="story">{e.text}</p><div className="opts">{e.opts.map((o, i) => { const ok = !o.ok || o.ok(s); return <motion.button key={o.t} type="button" disabled={!ok} whileTap={ok ? { scale: .97 } : undefined} onClick={() => { beep(500, .08); busy(true); let t = "", good = true; const was = Object.values(s.reg).filter((r) => r === "saved").length; act((x) => { const v = (y: S) => Math.log(Math.max(1e5, G.worthOf(y))) * 6 + (y.fam + y.trust + y.net + y.know + y.body) / 10 - y.tired / 20 + REG.reduce((a, [k]) => a + (y.reg[k] === "saved" ? 9 : y.reg[k] === "lost" ? -9 : 0), 0), a = v(x); t = G.choose(x, i); good = e.tag.startsWith("후회") ? Object.values(x.reg).filter((r) => r === "saved").length > was : v(x) >= a - .02; }); sfx(good ? "good" : "bad"); setRes({ e: e.id, t, good }); }}><b>{o.t}</b>{(() => { const u = typeof o.sub === "function" ? o.sub(s) : o.sub; return (u || !ok) && <small>{ok ? u : typeof o.sub === "function" ? o.no : `${u ? u + " · " : ""}${o.no}`}</small>; })()}</motion.button>; })}</div></motion.div>}</AnimatePresence></div>
  </motion.div>}</AnimatePresence>;
}

function Ending({ s, more, again }: { s: S; more: () => void; again: () => void }) {
  const e = G.ending(s), [msg, setMsg] = useState("");
  const share = async () => { const text = `두 번째 새벽 — ${e.title}\n순자산 ${won(e.worth)}원 · 지킨 사람 ${e.saved}/3\nhttps://quant-lounge-kr.github.io/dawn/`; try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); setMsg("복사했어요. 붙여 넣으면 돼요"); } } catch (x) { if ((x as Error).name !== "AbortError") setMsg("이 기기에서는 보낼 수 없어요"); } };
  useEffect(() => { sfx("party"); }, []);
  const crew = ["me", ...REG.map(([k]) => k).filter((k) => s.reg[k] === "saved")];
  return <main className="ending"><div className="crew"><Actors who={crew} crew /></div><motion.div className="label" initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 160, damping: 20 }}>
    <p className="mut">1998.01 → 2026.12</p><h1>{e.title}</h1><p>{e.sub}</p><p className="price"><Count v={e.worth} />원</p><Series data={s.hist.slice(0, LAST + 1)} from={0} fmt={(v) => won(v) + "원"} name="순자산" />
    <ul className="regs">{REG.map(([k, n, d]) => <li key={k} className={s.reg[k]}><span className="face"><img src={img(k)} alt="" /></span><div className="grow"><b>{n}</b><small>{d}</small></div><em>{s.reg[k] === "saved" ? "지켰다" : "놓쳤다"}</em></li>)}</ul><p className="story">{e.heart}</p>
    <dl className="kv"><div><dt>직접 나른 상자</dt><dd >{s.drops.toLocaleString()}개</dd></div><div><dt>한 번에 가장 많이</dt><dd >{s.best}개</dd></div>{s.co && <><div><dt>{s.co.name}</dt><dd>{won(C.valueOf(s))}원짜리 회사</dd></div><div><dt>1등 구역</dt><dd>{C.ZONES.filter((z) => (s.co!.zone[z.id] || 0) >= 60).length}곳 / {C.ZONES.length}곳</dd></div></>}</dl></motion.div>
    <div className="end-b"><Btn kind="sun" className="wide" onClick={more}>모르는 미래로 계속 살기</Btn><p className="tiny">2027년부터는 기억이 없어요. 진짜 실력으로 살아요.</p><Btn className="wide ghost" onClick={again}>다시 회귀하기 (기억 조각 +1)</Btn><Btn className="wide ghost" onClick={share}>결과 보내기</Btn><p role="status">{msg}</p></div></main>;
}

function Game({ first, leave, again }: { first: S; leave: () => void; again: (s: S) => void }) {
  const [s, setS] = useState(first), cur = useRef(first), [tab, setTab] = useState<Tab>("home"), [drive, setDrive] = useState(false), [duel, setDuel] = useState<Duel | null>(null), [reading, setReading] = useState(false), [msg, setMsg] = useState<{ id: number; t: string } | null>(null), body = useRef<HTMLDivElement>(null);
  const act = useCallback((f: (s: S) => void) => { const n = structuredClone(cur.current); f(n); n.worth = G.worthOf(n); n.at = Date.now(); cur.current = n; setS(n); store(KEY, n); }, []);
  const [play, setPlay] = useState<Play | null>(null), over = useRef(0), ended = useCallback(() => { clearTimeout(over.current); setPlay(null); }, []);
  const tm = useRef(0), toast = useCallback((t: string) => { setMsg({ id: Date.now(), t }); clearTimeout(tm.current); tm.current = window.setTimeout(() => setMsg(null), 2400); }, []);
  const go = useCallback((t: Tab) => { setTab(t); body.current?.scrollTo(0, 0); }, []);
  const next = (many: boolean) => { if (cur.current.ev || cur.current.co?.fight || (cur.current.over && !cur.current.free)) { ended(); return; } let k = 1; const o = cur.current, plan = o.sick ? ["rest" as const] : o.plan.slice(0, G.slots(o)); act((x) => { if (many) k = G.skip(x, 6); else G.nextMonth(x); }); const x = cur.current; beep(x.last!.after >= x.last!.before ? 440 : 260, .12); if (x.last!.bad) toast(x.last!.notes[0] || "몸이 무거워요"); else if (many) toast(`${k}달이 지났어요`); { const pay = x.last!.lines.filter(([n]) => n.includes("배송")).reduce((a, [, v]) => a + v, 0), id = Date.now(); setPlay({ id, plan, many, caps: { work: pay > 0 ? `+${won(pay)}원` : "배송 출발!", study: "지식이 늘었어요", body: "힘이 세졌어요", people: "더 친해졌어요", home: "집밥이 최고!", rest: "푹 쉬었어요" } }); clearTimeout(over.current); over.current = window.setTimeout(ended, 5000); } if (tab !== "home") go("home"); else body.current?.scrollTo({ top: 0, behavior: "smooth" }); };
  useEffect(() => { tempo.bpm = drive || duel ? 104 : 76; }, [drive, duel]);
  const worthMini = (score: number) => G.workPay(s, 1) * Math.min(1.6, score / 26);
  if (s.over && !s.free && !play) return <Ending s={s} more={() => act((x) => { x.free = true; x.over = false; })} again={() => again(s)} />;
  const p = { s, act, toast };
  return <div className={cx("app", tab === "home" && "at-home")}><header className="head"><div className="date"><b >{when(s.t)}</b><span>{20 + Math.floor(s.t / 12)}살 · {s.free ? "모르는 미래" : `그날까지 ${Math.floor((LAST - s.t) / 12)}년 ${(LAST - s.t) % 12}달`}</span></div><div className="money"><span className="lab">순자산</span><b ><Count v={s.worth} />원</b><small >현금 {won(s.cash)}{s.debt > 0 && ` · 빚 ${won(s.debt)}`}</small></div></header>
    <div className="body" ref={body}><AnimatePresence mode="wait" initial={false}><motion.div key={tab} className="page" initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} transition={{ duration: .15 }}>{tab === "home" ? <Home {...p} drive={() => (s.played === s.t || s.sick ? toast("이번 달은 이미 했어요") : setDrive(true))} go={go} play={play} played={ended} /> : tab === "invest" ? <Invest {...p} /> : tab === "firm" ? <Firm {...p} duel={setDuel} /> : tab === "own" ? <Own {...p} /> : <Note {...p} reset={leave} />}</motion.div></AnimatePresence></div>
    <footer className="foot"><div className="go"><Btn kind="sun" onClick={() => next(false)}>다음 달 <Icon n="play" s={16} /></Btn><Btn kind="ink" onClick={() => next(true)} label="최대 6달 빨리 넘기기"><Icon n="ff" s={18} />6달</Btn></div>
      <nav aria-label="메뉴">{([["home", "work", "홈"], ["invest", "chart", "투자"], ["firm", "truck", "회사"], ["own", "home", "집·차"], ["note", "note", "수첩"]] as [Tab, string, string][]).map(([k, i, t]) => <button key={k} type="button" aria-current={tab === k ? "page" : undefined} onClick={() => go(k)}>{tab === k && <motion.i layoutId="tab" transition={spring} />}<Icon n={i} /><span>{t}{k === "firm" && s.co && C.GOALS[s.co.goal]?.ok(s, s.co) && <em aria-label="받을 선물이 있어요">!</em>}{k === "note" && s.piece > 0 && <em  aria-label={`기억 조각 ${s.piece}개`}>{s.piece}</em>}</span></button>)}</nav></footer>
    <EventSheet s={s} act={act} hold={!!play} busy={setReading} /><Raid s={s} act={act} toast={toast} duel={setDuel} hold={!!play || !!duel || reading} />
    <AnimatePresence>{duel && s.co && (() => { const z = C.zoneOf(duel.zone), need = C.need(s, z), [rival, color] = C.RIVALS[z.rival]; return <Drive key="v" worth={worthMini} duel={{ need, rival, color, zone: z.name, attack: duel.attack }} quit={() => setDuel(null)} done={(b) => { act((x) => { C.settleFight(x, z.id, b >= need, duel.attack); x.drops += b; x.best = Math.max(x.best, b); G.tire(x, 3); }); sfx(b >= need ? "good" : "bad"); setDuel(null); }} />; })()}</AnimatePresence>
    <AnimatePresence>{drive && <Drive key="d" worth={worthMini} quit={() => setDrive(false)} done={(b, sc) => { act((x) => { x.played = x.t; x.bonus = Math.round(worthMini(sc)); x.drops += b; x.best = Math.max(x.best, b); G.tire(x, 3); x.trust = Math.min(100, x.trust + (b >= 18 ? .6 : .2)); G.todo(x, "drive"); }); setDrive(false); }} />}</AnimatePresence>
    <div role="status" className="toast-w"><AnimatePresence>{msg && <motion.div key={msg.id} className="toast" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }}>{msg.t}</motion.div>}</AnimatePresence></div>
  </div>;
}

function App() {
  const [view, setView] = useState<"title" | "intro" | "game">("title"), [game, setGame] = useState<S | null>(() => { const s = load<S>(KEY); return s && s.v === 2 && Number.isFinite(s.cash) && s.hist ? s : null; }), [hall, setHall] = useState<Rec[]>(() => load<Rec[]>(HALL) || []), [ask, setAsk] = useState(false);
  const fresh = (runs: number, seen: string[] = []) => { const s = G.newGame(Math.floor(Math.random() * 2 ** 31), runs, seen), old = load<S>(KEY); s.at = Date.now(); s.past = old?.seed ? [...(old.past || []), old.seed].slice(-30) : []; store(KEY, s); setGame(s); return s; };
  const again = (s: S) => { const e = G.ending(s), h = [...hall, { title: e.title, worth: e.worth, saved: e.saved }].sort((a, b) => b.worth - a.worth).slice(0, 10); setHall(h); store(HALL, h); fresh(s.runs + 1, s.seen); setView("intro"); };
  const start = () => { fresh(hall.length, game?.seen); setAsk(false); setView("intro"); };
  return <MotionConfig reducedMotion="user">
    {view === "title" ? <><Title hall={hall} go={() => (game && game.t > 0 ? setAsk(true) : start())} cont={game && game.t > 0 ? { label: when(game.t), on: () => setView("game") } : undefined} /><Sheet open={ask} close={() => setAsk(false)} title="처음부터 새로"><h2>처음부터 새로 할까요?</h2><p className="mut">하던 판({game ? when(game.t) : ""}, {game ? won(game.worth) : ""}원)은 사라져요.</p><div className="two-b"><Btn onClick={() => setAsk(false)}>아니요</Btn><Btn kind="ink" onClick={start}>새로 시작</Btn></div></Sheet></>
      : view === "intro" ? <Intro done={() => setView("game")} /> : game && <Game key={game.seed} first={game} leave={() => { setGame(load<S>(KEY)); setView("title"); }} again={again} />}
  </MotionConfig>;
}
loadGfx();
createRoot(document.getElementById("root")!).render(<App />);
