import { AnimatePresence, motion } from "motion/react";
import { memo, useMemo } from "react";
import { rng } from "./world";

export const img = (n: string) => `img/${n}.webp`;
export const seasonOf = (m: number) => (m <= 2 || m === 12 ? "winter" : m <= 5 ? "spring" : m <= 8 ? "summer" : "fall");
export const HOMES = ["semi", "room", "villa", "newtown", "gangnam"];
const Pic = ({ n, k, d = 0 }: { n: string; k: string; d?: number }) => <motion.img key={k} src={img(n)} alt="" className="layer" initial={{ opacity: 0, x: d }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: .45, ease: "easeOut" }} />;

/** 입체로 그린 동네: 하늘(CSS) → 집과 도시 → 차 → 나. 같은 카메라로 그려서 겹치면 딱 맞는다 */
export const Scene = memo(function Scene({ month, home, ride, tired }: { month: number; home: string; ride: string; tired?: boolean }) {
  const s = seasonOf(month), bits = useMemo(() => { const r = rng(5); return Array.from({ length: 22 }, () => ({ left: `${r() * 104}%`, d: 5 + r() * 6, o: -r() * 11, z: .5 + r() * .8 })); }, []);
  return <div className={`world ${s}`} aria-hidden="true">
    <i className="cloud c1" /><i className="cloud c2" />
    <AnimatePresence initial={false}><Pic k={home + s} n={`bg-${home}-${s}`} /></AnimatePresence>
    <div className="bob"><AnimatePresence initial={false}><Pic k={ride} n={`sp-${ride}`} d={-160} /></AnimatePresence></div>
    <div className="breathe"><AnimatePresence initial={false}><Pic k={tired ? "t" : "m"} n={tired ? "sp-me_tired" : "sp-me"} /></AnimatePresence></div>
    {(s === "winter" || s === "spring" || s === "fall") && bits.map((b, i) => <i key={i} className={`bit ${s}`} style={{ left: b.left, animationDuration: `${b.d}s`, animationDelay: `${b.o}s`, scale: String(b.z) }} />)}
  </div>;
});
