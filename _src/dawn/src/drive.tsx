import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { beep, buzz, sfx } from "./sound";
import { Btn, cx, Icon } from "./ui";
import { won } from "./fmt";
import { useGfx } from "./scene";

const TIME = 30, FLOORS = [5, 4, 3, 2, 1], UNITS = [1, 2, 3];
const DOORS = FLOORS.flatMap((f) => UNITS.map((u) => `${f}0${u}`));
const pick = (not?: string) => { let d = ""; do d = DOORS[Math.floor(Math.random() * DOORS.length)]; while (d === not); return d; };
interface Box { id: number; to: string; rush: boolean }
let uid = 1;
const mk = (not?: string): Box => ({ id: uid++, to: pick(not), rush: Math.random() < .14 });
/** 30초 직접 배송: 송장의 호수를 보고 문을 누른다. 부재중이면 경비실로 */
export function Drive({ done, quit, worth, duel }: { duel?: { need: number; rival: string; color: string; zone: string; attack: boolean }; done: (boxes: number, score: number) => void; quit: () => void; worth: (score: number) => number }) {
  const [phase, setPhase] = useState<"ready" | "go" | "end">("ready"), [left, setLeft] = useState(TIME);
  const [q, setQ] = useState<Box[]>(() => { const a = mk(), b = mk(a.to), c = mk(b.to); return [a, b, c]; });
  const [away, setAway] = useState<string[]>([]), [lit, setLit] = useState<Record<string, number>>({}), [bad, setBad] = useState<string | null>(null), [pop, setPop] = useState<{ id: number; t: string } | null>(null);
  const g = useRef({ combo: 0, max: 0, boxes: 0, score: 0, lock: 0 }), [, draw] = useState(0);
  useEffect(() => {
    if (phase !== "go") return; const end = performance.now() + TIME * 1000;
    const iv = setInterval(() => { const l = (end - performance.now()) / 1000; if (l <= 0) { clearInterval(iv); setLeft(0); setPhase("end"); beep(523, .3, "triangle", .15, 1046); } else setLeft(l); }, 100);
    return () => clearInterval(iv);
  }, [phase]);
  const hit = useCallback((d: string) => {
    if (phase !== "go" || performance.now() < g.current.lock) return;
    const b = q[0], right = away.includes(b.to) ? "desk" : b.to, s = g.current;
    if (d !== right) { s.combo = 0; g3?.porch?.miss(); buzz([30, 40, 30]); s.lock = performance.now() + 450; setBad(d); setTimeout(() => setBad(null), 420); beep(150, .18, "sawtooth", .07); draw((x) => x + 1); return; }
    s.combo++; s.max = Math.max(s.max, s.combo); s.boxes++; const p = (b.rush ? 2 : 1) * (1 + Math.min(1, s.combo * .06)); s.score += p;
    setPop({ id: b.id, t: s.combo > 2 ? `${s.combo}연속` : b.rush ? "급송!" : "딩동" }); if (d !== "desk") setLit((l) => ({ ...l, [d]: (l[d] || 0) + 1 }));
    g3?.porch?.hit(d, s.combo); buzz(12); if (d !== "desk") sfx("bell"); if (s.combo % 10 === 0) sfx("good"); beep(520 + Math.min(12, s.combo) * 45, .09);
    const nq = [q[1], q[2], mk(q[2].to)]; setQ(nq);
    setAway((a) => { const n = a.filter((x) => x !== b.to); return s.boxes > 3 && n.length < 4 && Math.random() < .3 ? [...n, pick(nq[0].to)] : n; });
  }, [phase, q, away]);
  const g3 = useGfx(), root = useRef<HTMLDivElement>(null), host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = host.current, r = root.current; if (!g3 || !h || !r) return; g3.mount(h, "porch");
    const lay = () => { const o = r.getBoundingClientRect(); g3.porch!.lay(o.width, o.height, [...r.querySelectorAll<HTMLElement>("[data-d]")].map((e) => [e.dataset.d!, e.getBoundingClientRect()]), r.querySelector(".belt")!.getBoundingClientRect(), o.left, o.top); };
    lay(); const ro = new ResizeObserver(lay); ro.observe(r); return () => { ro.disconnect(); g3.unmount(h); };
  }, [g3]);
  const k = 1 - left / TIME, s = g.current, foe = duel ? Math.min(duel.need, Math.floor(duel.need * (phase === "ready" ? 0 : k))) : 0, win = !!duel && s.boxes >= duel.need;
  return <motion.div ref={root} className={cx("drive", g3 && "g3")} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true" aria-label="직접 배송" style={{ background: `linear-gradient(color-mix(in oklab, #2b2466, #7d6fe0 ${Math.round(k * 100)}%), color-mix(in oklab, #51408f, #ffb08a ${Math.round(k * 100)}%))` }}>
    <div ref={host} className="gl" aria-hidden="true" /><div className="drive-top"><div className="big">{Math.ceil(left)}<small>초</small></div><div className="bar"><i style={{ width: `${(left / TIME) * 100}%` }} /></div><div>{s.boxes}개</div><button type="button" className="x" aria-label="그만하기" onClick={() => (duel && phase === "go" ? done(0, 0) : quit())}><Icon n="x" /></button></div>
    {duel && <div className="race" role="img" aria-label={`나 ${s.boxes}개, ${duel.rival} ${foe}개`}><div><b>나</b><span><i style={{ width: `${Math.min(100, s.boxes / duel.need * 88)}%` }} /></span><em>{s.boxes}</em></div><div><b>{duel.rival}</b><span><i style={{ width: `${foe / duel.need * 88}%`, background: duel.color }} /></span><em>{foe}</em></div></div>}
    <div className="apt">{FLOORS.map((f) => <div className="floor" key={f}>{UNITS.map((u) => { const d = `${f}0${u}`, off = away.includes(d); return <motion.button key={d} data-d={d} type="button" aria-label={`${d}호${off ? " 부재중" : ""}`} className={cx("door", !!lit[d] && "lit", off && "away", bad === d && "bad")} onPointerDown={(e) => { e.preventDefault(); hit(d); }} onClick={(e) => { if (e.detail === 0) hit(d); }} whileTap={{ scale: .93 }} animate={bad === d ? { x: [0, -6, 6, -4, 0] } : { x: 0 }} transition={{ duration: .3 }}><b>{d}</b>{off ? <em>부재중</em> : <i aria-hidden="true" />}</motion.button>; })}</div>)}
      <motion.button type="button" className={cx("desk", bad === "desk" && "bad")} whileTap={{ scale: .97 }} onPointerDown={(e) => { e.preventDefault(); hit("desk"); }} onClick={(e) => { if (e.detail === 0) hit("desk"); }}>경비실 <small>부재중이면 여기로</small></motion.button></div>
    <div className="belt"><AnimatePresence mode="popLayout" initial={false}>{q.map((b, i) => <motion.div layout key={b.id} className={cx("parcel", i === 0 && "now", i === 2 && "later", b.rush && "rush")} initial={{ x: 90, opacity: 0 }} animate={{ x: 0, opacity: i ? .55 : 1 }} exit={{ y: -130, scale: .4, opacity: 0 }} transition={{ type: "spring", stiffness: 520, damping: 36 }}><span>{b.rush ? "급송" : "받는 곳"}</span><b>{b.to}</b></motion.div>)}</AnimatePresence>
      <AnimatePresence>{pop && phase === "go" && <motion.em key={pop.id} className="pop" initial={{ y: 0, opacity: 1 }} animate={{ y: -46, opacity: 0 }} transition={{ duration: .7 }}>{pop.t}</motion.em>}</AnimatePresence></div>
    <AnimatePresence>{phase !== "go" && <motion.div className="drive-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
      {phase === "ready" ? <><h2>{duel ? `${duel.rival}와 대결!` : "직접 배송"}</h2>{duel && <p>{duel.zone}을 걸고, 30초 안에 <b>{duel.need}개</b>보다 적으면 져요.</p>}<p>상자에 적힌 <b>호수</b>를 보고 그 문을 눌러요.</p><p><b>부재중</b> 문이면 <b>경비실</b>을 눌러요.</p><p>연속으로 맞히면 돈이 더 붙어요. 30초!</p><Btn kind="sun" onClick={() => { setPhase("go"); beep(440, .12); }}>출발</Btn><Btn className="ghost" onClick={quit}>{duel ? "물러나기" : "다음에"}</Btn></>
        : <><h2>{duel ? (win ? "이겼다!" : "아깝게 졌다…") : s.boxes >= 28 ? "번개 같은 손" : s.boxes >= 18 ? "깔끔한 새벽" : "수고했어요"}</h2><div className="res"><div><b>{s.boxes}</b>배송한 상자</div><div><b>{s.max}</b>최고 연속</div></div>{duel ? <p className="get">{win ? (duel.attack ? "구역 +22%" : "구역 +12%") : duel.attack ? "구역 -4%" : "구역 -18%"}</p> : <><p className="get">+{won(worth(s.score))}원</p><p className="mut">다음 달로 넘어갈 때 들어와요</p></>}<Btn kind="sun" onClick={() => done(s.boxes, s.score)}>{duel ? "돌아가기" : "받기"}</Btn></>}
    </motion.div>}</AnimatePresence>
  </motion.div>;
}
