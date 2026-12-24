import { animate as mAnimate, AnimatePresence, motion, useDragControls, useReducedMotion } from "motion/react";
import { type ReactNode, useEffect, useMemo, useRef } from "react";
import { Area, AreaChart } from "@/charts/area-chart";
import { Grid } from "@/charts/grid";
import { ChartTooltip } from "@/charts/tooltip/chart-tooltip";
import { won } from "./fmt";
import { monthOf, yearOf } from "./world";

export const spring = { type: "spring", stiffness: 420, damping: 34 } as const;
export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(" ");
const P: Record<string, string> = {
  work: "M3 8l9-5 9 5v9l-9 5-9-5zM3 8l9 5 9-5M12 13v9M7.5 5.5l9 5", study: "M4 5c3-1.5 5.5-1 8 1 2.5-2 5-2.5 8-1v14c-3-1.5-5.5-1-8 1-2.5-2-5-2.5-8-1zM12 6v14",
  body: "M4 9v6M7 7v10M17 7v10M20 9v6M7 12h10", people: "M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM3 20c0-4 2.7-6 6-6s6 2 6 6M16 11a3 3 0 100-6M17 14c2.6.3 4 2.3 4 5",
  home: "M4 11l8-7 8 7M6 10v10h12V10M10 20v-6h4v6", rest: "M20 14.5A8 8 0 119.5 4a6.5 6.5 0 0010.5 10.5z",
  truck: "M2 6h12v11H2zM14 10h4l4 4v3h-8zM6 20a2 2 0 100-4 2 2 0 000 4zM18 20a2 2 0 100-4 2 2 0 000 4z", chart: "M3 20h18M4 16l5-6 4 3 7-9M20 4h-4M20 4v4", note: "M6 3h12v18H6zM9 8h6M9 12h6M9 16h3", x: "M5 5l14 14M19 5L5 19",
  key: "M8 15a4 4 0 100-8 4 4 0 000 8zM12 11h9v4M17 11v3", play: "M7 4l13 8-13 8z", ff: "M4 5l8 7-8 7zM13 5l8 7-8 7z",
};
export const Icon = ({ n, s = 22 }: { n: string; s?: number }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[n]} /></svg>;

export function Btn({ children, onClick, kind = "line", off, className, label }: { children: ReactNode; onClick?: () => void; kind?: "ink" | "sun" | "line"; off?: boolean; className?: string; label?: string }) {
  return <motion.button type="button" aria-label={label} disabled={off} onClick={onClick} whileTap={off ? undefined : { scale: .96 }} transition={spring}
    className={cx("btn", kind === "ink" && "btn-ink", kind === "sun" && "btn-sun", kind === "line" && "btn-line", className)}>{children}</motion.button>;
}
export function Chips<T extends string>({ list, v, set, label }: { list: [T, string][]; v: T; set: (v: T) => void; label: string }) {
  return <div className="chips" role="group" aria-label={label}>{list.map(([k, t]) => <motion.button key={k} type="button" aria-pressed={v === k} onClick={() => set(k)} whileTap={{ scale: .95 }} className={cx("chip", v === k && "on")}>{t}</motion.button>)}</div>;
}
export const Up = ({ x, children }: { x: number; children: ReactNode }) => <span className={x > 0 ? "up" : x < 0 ? "dn" : "mut"}>{x > 0 ? "▲" : x < 0 ? "▼" : ""}{children}</span>;

/** 아래에서 올라오는 종이. 손잡이를 끌어내리면 닫힌다 */
export function Sheet({ open, close, title, children }: { open: boolean; close?: () => void; title: string; children: ReactNode }) {
  const drag = useDragControls(), box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return; const was = document.activeElement as HTMLElement | null; box.current?.focus({ preventScroll: true });
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") close?.(); }; addEventListener("keydown", k);
    return () => { removeEventListener("keydown", k); was?.focus?.({ preventScroll: true }); };
  }, [open]);
  return <AnimatePresence>{open && <motion.div key="s" className="veil" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: .18 }} onClick={close}>
    <motion.div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className="sheet" initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%", transition: { duration: .2, ease: "easeIn" } }} transition={{ type: "spring", stiffness: 340, damping: 36 }}
      drag={close ? "y" : false} dragControls={drag} dragListener={false} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: .8 }} onDragEnd={(_, i) => { if (i.offset.y > 110 || i.velocity.y > 600) close?.(); }} onClick={(e) => e.stopPropagation()}>
      {close && <div className="grab" onPointerDown={(e) => drag.start(e)}><i /></div>}
      <div className="sheet-in">{children}</div>
    </motion.div></motion.div>}</AnimatePresence>;
}

export function Count({ v, className }: { v: number; className?: string }) {
  const el = useRef<HTMLSpanElement>(null), last = useRef(v), calm = useReducedMotion();
  useEffect(() => {
    if (calm) { if (el.current) el.current.textContent = won(v); last.current = v; return; }
    const c = mAnimate(last.current, v, { duration: .55, ease: "easeOut", onUpdate: (x) => { last.current = x; if (el.current) el.current.textContent = won(x); } }); return () => c.stop();
  }, [v, calm]);
  return <span ref={el} className={className}>{won(last.current)}</span>;
}

export const Spark = ({ d, up }: { d: number[]; up: boolean }) => {
  const lo = Math.min(...d), hi = Math.max(...d), k = hi - lo || 1;
  return <svg viewBox="0 0 64 26" width={64} height={26} aria-hidden="true"><polyline points={d.map((v, i) => `${(i / Math.max(1, d.length - 1)) * 62 + 1},${24 - ((v - lo) / k) * 22}`).join(" ")} fill="none" stroke={up ? "var(--up)" : "var(--dn)"} strokeWidth={1.8} strokeLinejoin="round" /></svg>;
};

/** 시세·순자산 그래프 (Bklit UI) */
export function Series({ data, from, fmt, name }: { data: number[]; from: number; fmt: (v: number) => string; name: string }) {
  const rows = useMemo(() => {
    const n = data.length, step = Math.max(1, Math.ceil(n / 110)), out: { date: Date; v: number }[] = [];
    for (let i = (n - 1) % step; i < n; i += step) out.push({ date: new Date(yearOf(from + i), monthOf(from + i) - 1, 1), v: data[i] });
    return out;
  }, [data, from]);
  const first = rows[0].date, last = rows[rows.length - 1].date, hi = Math.max(...data), lo = Math.min(...data), calm = useReducedMotion();
  if (rows.length < 3) return <p className="mut empty">두 달만 더 지나면 그래프가 나와요</p>;
  return <figure className="chart" aria-label={`${name} 그래프. 가장 높을 때 ${fmt(hi)}, 가장 낮을 때 ${fmt(lo)}`}>
    <div className="chart-top"><span>최고 {fmt(hi)}</span><span>최저 {fmt(lo)}</span></div>
    <AreaChart data={rows} margin={{ top: 10, right: 6, bottom: 8, left: 6 }} aspectRatio="2.3 / 1" animationDuration={calm ? 0 : 500} style={{ touchAction: "pan-y" }}>
      <Grid horizontal numTicksRows={3} />
      <Area dataKey="v" stroke="var(--chart-1)" fill="var(--chart-1)" fillOpacity={.18} strokeWidth={2} animate={!calm} />
      <ChartTooltip showDatePill={false} content={({ point }) => <div className="tip"><b>{fmt(Number(point.v))}</b><span>{(point.date as Date).getFullYear()}년 {(point.date as Date).getMonth() + 1}월</span></div>} />
    </AreaChart>
    <div className="chart-x"><span>{first.getFullYear()}.{first.getMonth() + 1}</span><span>{last.getFullYear()}.{last.getMonth() + 1}</span></div>
  </figure>;
}
