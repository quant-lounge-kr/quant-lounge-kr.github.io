import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import * as C from "./company";
import type { State } from "./engine";
import { won } from "./fmt";
import { img } from "./scene";
import { beep, sfx } from "./sound";
import { Btn, Chips, Count, cx, Icon, Sheet, spring, Up } from "./ui";

export interface Duel { zone: string; attack: boolean }
interface Px { s: State; act: (f: (s: State) => void) => void; toast: (t: string) => void; duel: (d: Duel) => void }
export const Stars = ({ n }: { n: number }) => <span className={cx("stars", "s" + n)} role="img" aria-label={`별 ${n}개`}>{"★".repeat(n)}</span>;
const Share = ({ v, z }: { v: number; z: C.Zone }) => <span className="share" role="img" aria-label={`내 몫 ${Math.round(v)}%`} style={{ background: C.RIVALS[z.rival][1] }}><motion.i animate={{ width: `${v}%` }} initial={false} transition={spring} /></span>;

function Found({ s, act, toast }: Px) {
  const [name, setName] = useState("새벽택배"), ok = s.cash >= C.START;
  return <section className="card found"><div className="faces">{["bro", "me", "young"].map((x) => <img key={x} src={img(x)} alt="" />)}</div><h2>내 배송 회사를 차려요</h2>
    <p>기사를 뽑아 구역에 보내면 매달 돈이 들어와요. 라이벌에게서 구역을 빼앗고, 전국 1등 택배가 되어 보세요.</p>
    <label>회사 이름<input value={name} maxLength={8} onChange={(e) => setName(e.target.value)} /></label>
    <Btn kind="sun" className="wide" off={!ok} onClick={() => act((x) => { const e = C.found(x, name); if (e) toast(e); else { sfx("good"); toast("오늘부터 사장님이에요!"); } })}>{won(C.START)}원으로 시작하기</Btn>
    {!ok && <><div className="bar2"><i style={{ width: `${Math.max(2, s.cash / C.START * 100)}%` }} /></div><p className="tiny mut">지금 현금 {won(s.cash)}원. {won(C.START - s.cash)}원만 더 모으면 돼요.</p></>}</section>;
}

export function Firm(p: Px) {
  const { s, act, toast, duel } = p, c = s.co, [tab, setTab] = useState<"zone" | "staff" | "up">("zone"), [zid, setZid] = useState<string | null>(null), [pid, setPid] = useState<number | null>(null), [sure, setSure] = useState(false);
  const kz = useRef(zid), kp = useRef(pid); if (zid) kz.current = zid; if (pid) kp.current = pid;
  if (!c) return <Found {...p} />;
  const run = (f: (x: State) => string | null, ok: string, big = false) => act((x) => { const e = f(x); if (e) { toast(e); beep(160, .1, "square", .05); } else { if (ok) toast(ok); if (big) sfx("good"); else beep(660, .12, "triangle", .1, 990); } });
  const profit = C.profitOf(s), first = C.ZONES.filter((z) => (c.zone[z.id] || 0) >= 60).length, goal = C.GOALS[c.goal], hit = goal?.ok(s, c), join = C.joinable(s), used = c.raid === s.t;
  const free = c.staff.filter((x) => !x.at).length, z = kz.current ? C.zoneOf(kz.current) : null, m = c.staff.find((x) => x.id === kp.current);
  return <>
    <section className="card firm"><header className="row"><h2>{c.name}</h2><span className="piece">1등 구역 {first}/{C.ZONES.length}</span></header>
      <div className="two"><div><span>한 달 이익</span><b><Count v={profit} />원</b></div><div><span>회사 값</span><b><Count v={C.valueOf(s)} />원</b></div></div>
      {goal ? <motion.button type="button" className={cx("goal", hit && "hit")} disabled={!hit} whileTap={{ scale: .97 }} animate={hit ? { scale: [1, 1.03, 1] } : { scale: 1 }} transition={hit ? { repeat: Infinity, duration: 1.1 } : spring} onClick={() => act((x) => { const g = C.claim(x); if (g) { sfx("good"); toast(`선물 도착! ${g}`); } })}><span><small>목표 {c.goal + 1}/{C.GOALS.length}</small><b>{goal.t}</b></span><em>{hit ? "선물 받기" : goal.get}</em></motion.button> : <p className="goal done"><b>모든 목표를 이뤘어요!</b></p>}</section>
    <Chips label="회사 메뉴" list={[["zone", "구역"], ["staff", `직원 ${c.staff.length}/${C.seats(c)}`], ["up", "키우기"]]} v={tab} set={setTab} />
    {tab === "zone" && <ul className="card zones">{C.ZONES.map((o, i) => { const v = c.zone[o.id] || 0, yes = C.open(s, o), at = c.staff.filter((x) => x.at === o.id), g = C.forecast(s, o);
      return <li key={o.id} className={cx(!yes && "shut")}><motion.button type="button" disabled={!yes} whileTap={{ scale: .985 }} onClick={() => setZid(o.id)}><span className="zt"><b>{o.name}{v >= 60 && <i>1등</i>}</b><small>{yes ? <>{Math.round(v)}% · 월 {won(C.zoneIncome(s, o) * .72)}원</> : s.t < o.from ? `${1998 + Math.floor(o.from / 12)}년에 열려요` : `${C.ZONES[i - 1].name} 40%면 열려요`}</small></span>
        {yes && <><Share v={v} z={o} /><span className="zs">{at.length ? at.slice(0, 5).map((x) => <img key={x.id} src={img(x.look)} alt={x.name} />) : <small>기사가 없어요</small>}<small className="fc">{g > v + 1 ? <Up x={1}>{Math.round(g)}%까지</Up> : g < v - 1 ? <Up x={-1}>{Math.round(g)}%까지</Up> : "그대로"}</small></span></>}</motion.button></li>; })}</ul>}
    {tab === "staff" && <>
      {join.map((x) => <section key={x.name} className="card joiner"><span className="face"><img src={img(x.look)} alt="" /></span><div className="grow"><b>{x.name}</b> <Stars n={x.star} /><small>“같이 일하자. 그때 나를 도와줬잖아.”</small></div><Btn kind="sun" onClick={() => run((y) => C.join(y, x.name), `${x.name}, 우리 회사에 왔어요!`, true)}>함께하기</Btn></section>)}
      <section className="card"><header className="row"><h2>이력서 세 장</h2><Btn off={s.cash < C.adCost(s)} onClick={() => run(C.advertise, "")}>다시 모으기 {won(C.adCost(s))}원</Btn></header><p className="mut tiny">두 달마다 새로 와요. 별이 많을수록 힘이 세요.</p>
        <div className="cands">{c.cand.map((x, i) => <motion.div key={x.id} className={cx("cand", "s" + x.star)} initial={{ rotateY: 90, opacity: 0 }} animate={{ rotateY: 0, opacity: 1 }} transition={{ delay: i * .12, duration: .28 }}><img src={img(x.look)} alt="" /><Stars n={x.star} /><b>{x.name}</b><small>{C.TRAITS[x.trait][0]}</small><small className="mut">{C.TRAITS[x.trait][1]}</small><Btn kind="ink" off={s.cash < C.hireCost(s, x)} onClick={() => run((y) => C.hire(y, x.id), `${x.name} 기사를 뽑았어요`, x.star >= 4)}>{won(C.hireCost(s, x))}원</Btn></motion.div>)}
          {!c.cand.length && <p className="mut">모두 뽑았어요. 곧 새 이력서가 와요.</p>}</div></section>
      <section className="card"><header className="row"><h2>우리 직원</h2>{c.staff.length > 0 && <Btn onClick={() => act((x) => { C.autoPlace(x); toast("돈을 가장 많이 버는 자리로 보냈어요"); })}>알아서 배치</Btn>}</header>{free > 0 && <p className="red tiny">쉬고 있는 직원 {free}명</p>}
        <ul className="crewl">{[...c.staff].sort((a, b) => C.power(s, b) - C.power(s, a)).map((x) => <li key={x.id}><button type="button" onClick={() => { setSure(false); setPid(x.id); }}><span className="face"><img src={img(x.look)} alt="" /></span><span className="grow"><b>{x.name}</b> <Stars n={x.star} /><small>{x.lv}단계 · {C.TRAITS[x.trait][0]}</small></span><em>{x.at ? C.zoneOf(x.at).name : "쉬는 중"}</em></button></li>)}</ul>{!c.staff.length && <p className="empty mut">아직 혼자예요. 위에서 첫 직원을 뽑아요</p>}</section></>}
    {tab === "up" && <section className="card"><h2>회사 키우기</h2><ul className="ups">{C.UPS.map((u) => { const n = c.up[u.id] || 0, yet = s.t < u.from, cost = C.upCost(s, u); return <li key={u.id}><div className="grow"><b>{u.name}</b><small>{yet ? `${1998 + Math.floor(u.from / 12)}년에 나와요` : u.what}</small><span className="pips" role="img" aria-label={`${u.max}단계 중 ${n}`}>{Array.from({ length: u.max }, (_, i) => <i key={i} className={cx(i < n && "on")} />)}</span></div>{n >= u.max ? <em>최고</em> : <Btn kind="ink" off={yet || s.cash < cost} onClick={() => run((x) => C.upgrade(x, u.id), `${u.name}, 한 단계 커졌어요!`, true)}>{won(cost)}원</Btn>}</li>; })}</ul>
      <div className="ipo"><h3>주식시장에 올리기</h3><p className="mut">{c.ipo ? `${c.name} 주식이 시장에서 거래되고 있어요. 회사 값이 더 높게 매겨져요.` : "한 달 이익이 3억원을 넘으면 회사를 시장에 올려 큰돈을 받을 수 있어요."}</p>{!c.ipo && <><div className="bar2"><i style={{ width: `${Math.max(2, Math.min(100, profit / 3e8 * 100))}%` }} /></div><Btn kind="sun" className="wide" off={!C.ipoOk(s)} onClick={() => act((x) => { const v = C.ipo(x); sfx("good"); toast(`종이 울렸어요! ${won(v)}원이 들어왔어요`); })}>종 치러 가기</Btn></>}</div></section>}
    <Sheet open={!!zid} close={() => setZid(null)} title={z?.name || "구역"}>{z && <><header className="row"><div className="grow"><h2>{z.name}</h2><p className="mut">{z.what}</p></div><button type="button" className="x" aria-label="닫기" onClick={() => setZid(null)}><Icon n="x" /></button></header>
      <div className="vs"><span><b>{Math.round(c.zone[z.id] || 0)}%</b>{c.name}</span><span className="r"><b>{Math.round(100 - (c.zone[z.id] || 0))}%</b>{C.RIVALS[z.rival][0]}</span></div><Share v={c.zone[z.id] || 0} z={z} />
      <p className="tip2">우리 힘 <b>{C.zonePower(s, z).toFixed(1)}</b> · {C.RIVALS[z.rival][0]} 힘 <b>{C.rivalPower(s, z).toFixed(1)}</b><br />이대로면 <b>{Math.round(C.forecast(s, z))}%</b>까지 가요. 80%를 넘으면 수입이 1.25배!</p>
      <Btn kind="sun" className="wide" off={used} onClick={() => { setZid(null); duel({ zone: z.id, attack: true }); }}>{used ? "대결은 한 달에 한 번이에요" : `배송 대결! 이기면 +22%`}</Btn>
      <h3>여기로 보낼 직원</h3><ul className="crewl">{c.staff.map((x) => <li key={x.id} className={cx(x.at === z.id && "on")}><button type="button" aria-pressed={x.at === z.id} onClick={() => act((y) => { const w = y.co!.staff.find((q) => q.id === x.id)!; w.at = w.at === z.id ? null : z.id; beep(520, .06); })}><span className="face"><img src={img(x.look)} alt="" /></span><span className="grow"><b>{x.name}</b> <Stars n={x.star} /><small>힘 {C.power(s, x, z).toFixed(1)} · {C.TRAITS[x.trait][1]}</small></span><em>{x.at === z.id ? "여기" : x.at ? C.zoneOf(x.at).name : "쉬는 중"}</em></button></li>)}</ul>{!c.staff.length && <p className="empty mut">직원을 먼저 뽑아요</p>}</>}</Sheet>
    <Sheet open={!!pid && !!m} close={() => setPid(null)} title={m?.name || "직원"}>{m && <><header className="row"><span className="face"><img src={img(m.look)} alt="" /></span><div className="grow"><h2>{m.name}</h2><Stars n={m.star} /></div><button type="button" className="x" aria-label="닫기" onClick={() => setPid(null)}><Icon n="x" /></button></header>
      <dl className="kv"><div><dt>단계</dt><dd>{m.lv} / 20</dd></div><div><dt>힘</dt><dd>{C.power(s, m).toFixed(1)}</dd></div><div><dt>{C.TRAITS[m.trait][0]}</dt><dd>{C.TRAITS[m.trait][1]}</dd></div><div><dt>월급</dt><dd>{won(C.salary(s, m))}원</dd></div></dl>
      <Btn kind="sun" className="wide" off={m.lv >= 20 || s.cash < C.trainCost(s, m)} onClick={() => run((x) => C.train(x, m.id), `${m.name}, ${m.lv + 1}단계!`)}>{m.lv >= 20 ? "더 배울 게 없어요" : `가르치기 ${won(C.trainCost(s, m))}원`}</Btn>
      <Btn className="wide" onClick={() => { if (!sure) { setSure(true); return; } setPid(null); act((x) => C.fire(x, m.id)); toast("고마웠다고 인사하고 헤어졌어요"); }}>{sure ? "정말 내보낼까요? 한 번 더 누르기" : "내보내기"}</Btn></>}</Sheet>
  </>;
}

/** 라이벌이 쳐들어왔다 */
export function Raid({ s, act, toast, duel, hold }: Px & { hold: boolean }) {
  const f = s.co?.fight, on = !!f && !hold && !s.ev, z = f ? C.zoneOf(f.zone) : null, [n, col] = C.RIVALS[z?.rival ?? 0], cost = z ? C.bribe(s, z) : 0;
  useEffect(() => { if (on) sfx("event"); }, [on]);
  return <AnimatePresence>{on && z && <motion.div className="raid" role="dialog" aria-modal="true" aria-label={`${n}의 도전`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ background: `linear-gradient(#2a2350, ${col})` }}>
    <motion.img className="raid-i" src={img(["suit", "boss", "gi"][z.rival])} alt="" initial={{ x: 160, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={spring} />
    <motion.div className="raid-c" initial={{ y: 60, scale: .9 }} animate={{ y: 0, scale: 1 }} transition={spring}><small>라이벌의 도전</small><h2>{n}, {z.name}에 쳐들어왔다!</h2><p>“이 동네, 오늘부터 우리가 배송합니다.” 지면 우리 몫이 18% 줄어요.</p><Share v={s.co!.zone[z.id] || 0} z={z} />
      <Btn kind="sun" className="wide" onClick={() => duel({ zone: z.id, attack: false })}>내가 직접 나선다 (30초 대결)</Btn>
      <Btn kind="ink" className="wide" onClick={() => act((x) => { const w = Math.random() < C.odds(x, z), d = C.settleFight(x, z.id, w, false); sfx(w ? "good" : "bad"); toast(w ? `직원들이 지켜 냈어요! +${Math.round(d)}%` : `아쉽게 졌어요. ${Math.round(d)}%`); })}>직원들을 믿는다 (이길 확률 {Math.round(C.odds(s, z) * 100)}%)</Btn>
      <Btn className="wide" off={s.cash < cost} onClick={() => act((x) => { x.cash -= cost; const d = C.settleFight(x, z.id, true, false); sfx("good"); toast(`할인 행사 대성공! +${Math.round(d)}%`); })}>할인 행사로 막는다 ({won(cost)}원)</Btn></motion.div></motion.div>}</AnimatePresence>;
}
