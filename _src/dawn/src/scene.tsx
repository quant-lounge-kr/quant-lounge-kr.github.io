import { AnimatePresence, motion } from "motion/react";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import type { ActId, Gfx } from "./gfx";
import { sfx } from "./sound";
import { cx } from "./ui";
import { rng } from "./world";

export const img = (n: string) => `img/${n}.webp`;
export const seasonOf = (m: number) => (m <= 2 || m === 12 ? "winter" : m <= 5 ? "spring" : m <= 8 ? "summer" : "fall");
export const HOMES = ["semi", "room", "villa", "newtown", "gangnam"];
const Pic = ({ n, k, d = 0 }: { n: string; k: string; d?: number }) => <motion.img key={k} src={img(n)} alt="" className="layer" initial={{ opacity: 0, x: d }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: .45, ease: "easeOut" }} />;


declare const VER: string;
/** 3D는 따로 받는다. 못 받거나 기기가 못 그리면 그림(img)으로 보여 준다 */
let gfx: Gfx | null = null, wait: Promise<Gfx | null> | null = null;
export const loadGfx = () => (wait ??= import(/* @vite-ignore */ new URL(`gfx.js?v=${VER}`, document.baseURI).href).then((m) => m.boot(new URL(".", document.baseURI).href, VER)).then((g: Gfx) => (gfx = g)).catch((e) => { console.warn("3D 없이 진행해요", e); return null; }));
export function useGfx() { const [g, set] = useState(gfx); useEffect(() => { let on = true; if (!g) loadGfx().then((x) => on && set(x)); return () => { on = false; }; }, []); return g; }
export interface Play { id: number; plan: ActId[]; many: boolean; caps: Partial<Record<ActId, string>> }
let seen = 0;

export const Scene = memo(function Scene({ month, year, home, ride, tired, play, done }: { month: number; year: number; home: string; ride: string; tired: boolean; play?: Play | null; done?: () => void }) {
  const s = seasonOf(month), g = useGfx(), host = useRef<HTMLDivElement>(null), [cap, setCap] = useState<{ k: string; a: ActId } | null>(null), bits = useMemo(() => { const r = rng(5); return Array.from({ length: 22 }, () => ({ left: `${r() * 104}%`, d: 5 + r() * 6, o: -r() * 11, z: .5 + r() * .8 })); }, []);
  useEffect(() => { const h = host.current; if (!g || !h) return; g.mount(h, "stage"); return () => g.unmount(h); }, [g]);
  useEffect(() => { g?.stage.set({ month, year, home, ride, tired }); }, [g, month, year, home, ride, tired]);
  useEffect(() => { if (g && !play && g.stage.run) g.stage.stop(); }, [g, play]);  // 느린 기기에서 시간이 넘으면 장면도 함께 끝낸다
  useEffect(() => {
    if (!play || play.id <= seen) return; seen = play.id; if (!g || g.calm || !play.plan.length) { done?.(); return; }
    const acts = [...new Set(play.plan)]; g.stage.play(play.plan, play.many, (i) => { setCap(i < 0 ? null : { k: `${play.id}-${i}`, a: acts[i] }); if (i >= 0) { if (i) sfx("whoosh"); sfx(acts[i]); } }, () => { setCap(null); done?.(); });
  }, [g, play]);
  return <div className={cx("world", s, g && "g3")} aria-hidden="true" onClick={() => g?.stage.run && g.stage.stop()}>
    {!g && <><i className="cloud c1" /><i className="cloud c2" /><Pic k={home + s} n={`bg-${home}-${s}`} /><Pic k={ride} n={`sp-${ride}`} /><Pic k="me" n={tired ? "sp-me_tired" : "sp-me"} /></>}
    <div ref={host} className="gl" />
    {!g && s !== "summer" && (!cap || cap.a === "work") && bits.map((b, i) => <i key={i} className={`bit ${s}`} style={{ left: b.left, animationDuration: `${b.d}s`, animationDelay: `${b.o}s`, scale: String(b.z) }} />)}
    <AnimatePresence>{cap && play && <motion.div key={cap.k} className={cx("cap", cap.a)} initial={{ y: 30, scale: .6, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} exit={{ y: -24, opacity: 0, transition: { duration: .15 } }} transition={{ type: "spring", stiffness: 480, damping: 22 }}>{play.caps[cap.a]}</motion.div>}</AnimatePresence>
  </div>;
});

/** 사건과 엔딩의 인물. 3D가 없으면 그림 */
export function Actors({ who, crew, react }: { who: string[]; crew?: boolean; react?: "good" | "bad" | null }) {
  const g = useGfx(), host = useRef<HTMLDivElement>(null), key = who.join();
  useEffect(() => { const h = host.current; if (!g || !h) return; g.mount(h, "talk"); g.talk!.show(who, crew); g.redraw(); return () => g.unmount(h); }, [g, key, crew]);
  useEffect(() => { if (g && react) { g.talk?.react(react === "good"); g.redraw(); } }, [g, react]);
  return <div className={cx("actors", g && "g3")} aria-hidden="true">{!g && who.map((k) => <img key={k} src={img(k)} alt="" />)}<div ref={host} className="gl" /></div>;
}
export function TitleArt() {
  const g = useGfx(), host = useRef<HTMLDivElement>(null);
  useEffect(() => { const h = host.current; if (!g || !h) return; g.mount(h, "title"); return () => g.unmount(h); }, [g]);
  return <>{!g && <><i className="cloud c1" /><i className="cloud c2" /><img className="t-art" src={img("title")} alt="" /></>}<div ref={host} className="gl" aria-hidden="true" /></>;
}
