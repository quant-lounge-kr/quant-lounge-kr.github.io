import { useIsPresent, AnimatePresence, motion, useDragControls, MotionConfig } from "motion/react";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import icons from "./icons.json";
import { exOf, type ExId, type Ticker } from "./market";
import * as F from "./fmt";

export { AnimatePresence, motion, MotionConfig };
export const spring = { type: "spring", stiffness: 420, damping: 38 } as const;

/* ---------- 아이콘 ---------- */
const P: Record<string, ReactNode> = {
  market: <path d="M4 20V11M9.3 20V4M14.7 20v-8M20 20V7" />,
  bell: <path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15zM10 21.2h4" />,
  wallet: <path d="M4 7.5A2.5 2.5 0 0 1 6.500 5H17v3M4 7.500V17a2.500 2.500 0 0 0 2.500 2.500H20V8H4.500M16 13.700h.01" />,
  gear: <path d="M10.52 5.57L10.59 3.11L13.41 3.11L13.48 5.57L15.50 6.40L17.29 4.72L19.28 6.71L17.60 8.50L18.43 10.52L20.89 10.59L20.89 13.41L18.43 13.48L17.60 15.50L19.28 17.29L17.29 19.28L15.50 17.60L13.48 18.43L13.41 20.89L10.59 20.89L10.52 18.43L8.50 17.60L6.71 19.28L4.72 17.29L6.40 15.50L5.57 13.48L3.11 13.41L3.11 10.59L5.57 10.52L6.40 8.50L4.72 6.71L6.71 4.72L8.50 6.40zM12 14.8a2.8 2.8 0 1 0 0-5.6 2.8 2.8 0 0 0 0 5.6z" />,
  search: <path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4" />,
  plus: <path d="M12 5v14M5 12h14" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  back: <path d="M15 5l-7 7 7 7" />,
  next: <path d="M9 5l7 7-7 7" />,
  star: <path d="M12 4l2.500 5.100 5.600.8-4.050 3.950.95 5.550L12 16.770 7 19.400l.95-5.550L3.900 9.900l5.600-.8z" />,
  trash: <path d="M5 7h14M10 7V4.500h4V7M7 7l.8 12.500h8.400L17 7" />,
  grip: <path d="M5 9h14M5 15h14" />,
  eye: <path d="M3 12s3.300-6 9-6 9 6 9 6-3.300 6-9 6-9-6-9-6zM12 14.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z" />,
  eyeoff: <path d="M3 12s3.300-6 9-6 9 6 9 6-3.300 6-9 6-9-6-9-6zM5 19L19 5" />,
  check: <path d="M5 12.500l4.500 4.500L19 7.500" />,
};
export function Icon({ n, size = 22, fill }: { n: string; size?: number; fill?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill ? "currentColor" : "none"} stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {P[n]}
    </svg>
  );
}
const HAVE = new Set(icons as string[]);
export function Coin({ base, size = 34 }: { base: string; size?: number }) {
  // 1000PEPE 같은 선물 표기는 원래 코인 그림을 쓴다
  const b = HAVE.has(base) ? base : base.replace(/^1000+/, "");
  return HAVE.has(b) ? (
    <img className="coin" src={`./icons/${b}.svg`} width={size} height={size} alt="" loading="lazy" decoding="async" />
  ) : (
    <span className="coin mono" style={{ width: size, height: size, fontSize: size * 0.38 }} aria-hidden="true">{[...b].slice(0, 2).join("")}</span>
  );
}
export const ExIcon = ({ ex, size = 18 }: { ex: ExId; size?: number }) => (
  <img className="exicon" src={`./icons/ex-${exOf(ex).icon}.svg`} width={size} height={size} alt="" />
);

/* ---------- 기본 부품 ---------- */
export function Seg<T extends string>({ items, value, onChange, id, label, small }: { items: { id: T; label: string }[]; value: T; onChange: (v: T) => void; id: string; label: string; small?: boolean }) {
  return (
    <div className={"seg" + (small ? " small" : "")} role="radiogroup" aria-label={label}>
      {items.map((i) => (
        <button key={i.id} role="radio" aria-checked={i.id === value} onClick={() => onChange(i.id)}>
          {i.id === value && <motion.span layoutId={id} className="seg-bg" transition={spring} />}
          <span>{i.label}</span>
        </button>
      ))}
    </div>
  );
}
export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button className="toggle" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}>
      <motion.i animate={{ x: on ? 20 : 0 }} initial={false} transition={spring} />
    </button>
  );
}
export const tone = (r: number) => (r > 0.00005 ? "up" : r < -0.00005 ? "down" : "flat");
export const Rate = ({ r }: { r: number }) => <span className={"num " + tone(r)}>{F.pct(r)}</span>;

/** 오늘 저가와 고가 사이에서 지금 가격이 어디쯤인지 */
export function Range({ t }: { t: Ticker }) {
  const span = t.high - t.low;
  const at = span > 0 ? Math.min(1, Math.max(0, (t.price - t.low) / span)) : 0.5;
  return (
    <span className={"range " + tone(t.rate)} role="img" aria-label={`저가와 고가 사이 ${Math.round(at * 100)}% 위치`}>
      <i style={{ left: `${at * 100}%` }} />
    </span>
  );
}
/** 값이 바뀌면 잠깐 색이 스친다 */
export function Flash({ v, children, className = "" }: { v: number; children: ReactNode; className?: string }) {
  const prev = useRef(v);
  const [f, set] = useState({ n: 0, c: "" });
  useEffect(() => {
    if (prev.current && prev.current !== v) set((x) => ({ n: x.n + 1, c: v > prev.current ? "up" : "down" }));
    prev.current = v;
  }, [v]);
  return <span key={f.n} className={`num ${className} ${f.c && "flash-" + f.c}`}>{children}</span>;
}

/* ---------- 겹쳐 뜨는 화면 (뒤로가기로 닫힘) ---------- */
/** 차트에 찍을 알림 자리 */
export interface Mark { at: number; price: number }
export type View =
  | { t: "detail"; key: string; mark?: Mark }
  | { t: "inbox" }
  | { t: "install" }
  | { t: "move" }
  | { t: "sell"; key: string; id: string }
  | { t: "sales" }
  | { t: "pick"; title: string; then: "detail" | "fav" | "alert" | "asset" }
  | { t: "alert"; key: string; id?: string }
  | { t: "asset"; key: string; id?: string };
type Item = { n: number; v: View };
let stack: Item[] = [];
let n = 0;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
export const nav = {
  open(v: View) {
    stack = [...stack, { n: ++n, v }];
    history.pushState({ depth: stack.length }, "");
    emit();
  },
  replace(v: View) {
    stack = [...stack.slice(0, -1), { n: ++n, v }];
    emit();
  },
  close: () => stack.length && history.back(),
};
if (history.state?.depth) history.replaceState(null, "");
addEventListener("popstate", (e) => {
  const d = Math.min(stack.length, (e.state?.depth as number) || 0);
  if (d === stack.length) return;
  stack = stack.slice(0, d);
  emit();
});
addEventListener("keydown", (e) => e.key === "Escape" && nav.close());
export const useStack = () => useSyncExternalStore((f) => (subs.add(f), () => void subs.delete(f)), () => stack);

export function Sheet({ title, children, full, right }: { title: ReactNode; children: ReactNode; full?: boolean; right?: ReactNode }) {
  const drag = useDragControls();
  // 닫히는 중인 창은 눌리지 않게 한다 (빠르게 두 번 눌러 두 번 저장되는 일 막기)
  const here = useIsPresent();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    ref.current?.focus({ preventScroll: true });
    return () => before?.focus?.({ preventScroll: true });
  }, []);
  return (
    <div className="sheet-wrap" style={here ? undefined : { pointerEvents: "none" }}>
      <motion.div className="scrim" onClick={nav.close} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} />
      <motion.div
        ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={typeof title === "string" ? title : undefined}
        className={"sheet" + (full ? " full" : "")}
        initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 380, damping: 40 }}
        drag="y" dragControls={drag} dragListener={false} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.7 }}
        onDragEnd={(_, i) => (i.offset.y > 120 || i.velocity.y > 600) && nav.close()}
      >
        <header onPointerDown={(e) => !(e.target as HTMLElement).closest("button") && drag.start(e)}>
          <button className="ib" onClick={nav.close} aria-label="닫기"><Icon n="close" /></button>
          <h2>{title}</h2>
          <div className="right">{right}</div>
        </header>
        <div className="sheet-body">{children}</div>
      </motion.div>
    </div>
  );
}

/* ---------- 잠깐 뜨는 알림 ---------- */
type T = { id: number; title: string; body?: string; undo?: () => void; act?: string };
let toasts: T[] = [];
const tsubs = new Set<() => void>();
const drop = (id: number) => {
  toasts = toasts.filter((x) => x.id !== id);
  tsubs.forEach((f) => f());
};
export function toast(title: string, body?: string, undo?: () => void, act = "되돌리기") {
  const id = ++n;
  toasts = [...toasts.slice(-2), { id, title, body, undo, act }];
  tsubs.forEach((f) => f());
  setTimeout(() => drop(id), undo || body ? 6000 : 2600);
}
export function Toasts() {
  const list = useSyncExternalStore((f) => (tsubs.add(f), () => void tsubs.delete(f)), () => toasts);
  return (
    <div className="toasts" role="status" aria-live="polite">
      <AnimatePresence>
        {list.map((t) => (
          <motion.div key={t.id} layout className="toast" initial={{ opacity: 0, y: -24, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -16 }} transition={spring}>
            <div><b>{t.title}</b>{t.body && <p>{t.body}</p>}</div>
            {t.undo && <button onClick={() => (t.undo!(), drop(t.id))}>{t.act}</button>}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
/** 여러 개를 함께 고르는 단추 */
export function Chips({ items, label }: { items: { label: string; on: boolean; set: (v: boolean) => void }[]; label: string }) {
  return <div className="picks" role="group" aria-label={label}>{items.map((i) => <motion.button key={i.label} whileTap={{ scale: 0.95 }} aria-pressed={i.on} onClick={() => i.set(!i.on)}>{i.label}</motion.button>)}</div>;
}
