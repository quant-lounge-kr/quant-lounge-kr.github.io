import NumberFlow from "@number-flow/react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { StrictMode, type ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { PieCenter } from "@/charts/pie-center";
import { PieChart } from "@/charts/pie-chart";
import { PieSlice } from "@/charts/pie-slice";
import { COVERS, GOLD, GREEN, PartyBg, RED, SILVER, TreeMascot } from "./art";
import {
  CATS,
  type CatId,
  delSav,
  delTx,
  loadSav,
  loadTx,
  newId,
  parseLines,
  putSav,
  putTx,
  SAV_TYPES,
  type Sav,
  type SavType,
  seedIfEmpty,
  type Tx,
  ymd,
} from "./store";

const SPRING = { type: "spring", stiffness: 420, damping: 34 } as const;
const won = (n: number) => `${Math.round(n).toLocaleString("ko-KR")}원`;
const CAT_COLOR: Record<CatId, string> = {
  food: RED,
  cafe: "#8a5a3c",
  shop: GOLD,
  move: "#3b6fb6",
  phone: "#6c7ae0",
  insure: "#3a8fa8",
  sub: "#b0304a",
  save: GREEN,
  home: "#a0703f",
  etc: SILVER,
};
const SAV_COLOR: Record<SavType, string> = { card: RED, coupon: GOLD, point: GREEN };
const WEEK = ["일", "월", "화", "수", "목", "금", "토"];

function dateLabel(d: string) {
  const [y, m, dd] = d.split("-").map(Number);
  const dt = new Date(y, m - 1, dd);
  const today = ymd(new Date());
  const yest = ymd(new Date(Date.now() - 86_400_000));
  const tag = d === today ? " · 오늘" : d === yest ? " · 어제" : "";
  return `${m}월 ${dd}일 (${WEEK[dt.getDay()]})${tag}`;
}

/* ------------------------------------------------------------------ */
/* 배경 · 눈                                                           */
/* ------------------------------------------------------------------ */

function Snow() {
  const flakes = useMemo(
    () =>
      Array.from({ length: 36 }, (_, i) => ({
        left: (i * 97) % 100,
        size: 4 + ((i * 7) % 6),
        dur: 7 + ((i * 13) % 9),
        delay: -((i * 11) % 15),
        drift: ((i % 5) - 2) * 18,
        op: 0.55 + ((i * 3) % 5) * 0.09,
      })),
    []
  );
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[1] overflow-hidden">
      {flakes.map((f, i) => (
        <span
          className="flake"
          // biome-ignore lint/suspicious/noArrayIndexKey: 고정 목록
          key={i}
          style={
            {
              left: `${f.left}%`,
              width: f.size,
              height: f.size,
              opacity: f.op,
              animationDuration: `${f.dur}s`,
              animationDelay: `${f.delay}s`,
              "--drift": `${f.drift}px`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 공통 부품                                                           */
/* ------------------------------------------------------------------ */

function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-3xl border border-white/70 bg-white/85 p-4 shadow-[0_10px_30px_-18px_rgba(20,60,40,0.55)] backdrop-blur-md ${className}`}>
      {children}
    </div>
  );
}

function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          animate={{ opacity: 1 }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#0b2a1d]/55"
          exit={{ opacity: 0 }}
          initial={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            animate={{ y: 0 }}
            className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-[28px] border-t-4 border-[#d7263d] bg-[#fffdf8] p-5 pb-[max(20px,env(safe-area-inset-bottom))]"
            exit={{ y: "100%" }}
            initial={{ y: "100%" }}
            onClick={(e) => e.stopPropagation()}
            transition={{ type: "spring", stiffness: 380, damping: 38 }}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-extrabold text-[18px] text-[#14563a]">{title}</h2>
              <button aria-label="닫기" className="grid size-8 place-items-center rounded-full bg-black/5 text-[18px] text-black/50" onClick={onClose} type="button">
                ×
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Input({ label, value, onChange, type = "text", inputMode, placeholder }: { label: string; value: string; onChange: (v: string) => void; type?: string; inputMode?: "numeric" | "text"; placeholder?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block font-semibold text-[12.5px] text-[#14563a]/70">{label}</span>
      <input
        className="h-11 w-full rounded-xl border border-[#1f7a4d]/20 bg-white px-3 text-[15px] text-[#1b1b1b] outline-none focus:border-[#d7263d]"
        inputMode={inputMode}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        type={type}
        value={value}
      />
    </label>
  );
}

function Btn({ children, onClick, kind = "ghost", className = "", disabled, type = "button" }: { children: ReactNode; onClick?: () => void; kind?: "red" | "green" | "ghost" | "danger"; className?: string; disabled?: boolean; type?: "button" | "submit" }) {
  const look = {
    red: "bg-[#d7263d] text-white shadow-[0_6px_16px_-8px_#d7263d]",
    green: "bg-[#1f7a4d] text-white",
    ghost: "bg-[#14563a]/8 text-[#14563a]",
    danger: "bg-[#d7263d]/10 text-[#d7263d]",
  }[kind];
  return (
    <motion.button className={`rounded-xl px-4 py-2.5 font-bold text-[14px] disabled:opacity-40 ${look} ${className}`} disabled={disabled} onClick={onClick} type={type} whileTap={{ scale: 0.95 }}>
      {children}
    </motion.button>
  );
}

function Chips<T extends string>({ items, value, onChange, color }: { items: readonly { id: T; label: string }[]; value: T; onChange: (v: T) => void; color: (id: T) => string }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((it) => {
        const on = it.id === value;
        return (
          <button
            className="rounded-full border px-3 py-1.5 font-semibold text-[13px] transition-colors"
            key={it.id}
            onClick={() => onChange(it.id)}
            style={on ? { background: color(it.id), borderColor: color(it.id), color: "#fff" } : { borderColor: "#1f7a4d33", color: "#14563a" }}
            type="button"
          >
            {it.label}
          </button>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 입력 모달                                                           */
/* ------------------------------------------------------------------ */

type Draft = { kind: "tx"; v: Tx | null } | { kind: "sav"; v: Sav | null } | { kind: "paste" };

function EntryForm({ draft, month, onDone, onClose }: { draft: Exclude<Draft, { kind: "paste" }>; month: string; onDone: () => void; onClose: () => void }) {
  const defDate = ymd(new Date()).startsWith(month) ? ymd(new Date()) : `${month}-01`;
  const isTx = draft.kind === "tx";
  const v = draft.v;
  const [date, setDate] = useState(v?.date ?? defDate);
  const [cat, setCat] = useState<CatId>(isTx && draft.v ? draft.v.cat : "food");
  const [type, setType] = useState<SavType>(!isTx && draft.v ? draft.v.type : "card");
  const [title, setTitle] = useState(v?.title ?? "");
  const [amount, setAmount] = useState(v ? String(v.amount) : "");
  const [memo, setMemo] = useState(v?.memo ?? "");
  const [ask, setAsk] = useState(false);
  const amt = Number(amount.replace(/[^\d]/g, ""));
  const ok = amt > 0 && /^\d{4}-\d{2}-\d{2}$/.test(date);

  return (
    <form
      className="space-y-3.5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!ok) return;
        const base = { id: v?.id ?? newId(), date, title: title.trim() || (isTx ? CATS.find((c) => c.id === cat)?.label : SAV_TYPES.find((s) => s.id === type)?.label) || "", amount: amt, memo, createdAt: v?.createdAt ?? Date.now() };
        if (isTx) putTx({ ...base, cat });
        else putSav({ ...base, type });
        onDone();
      }}
    >
      {isTx ? (
        <Chips color={(id) => CAT_COLOR[id]} items={CATS} onChange={setCat} value={cat} />
      ) : (
        <Chips color={(id) => SAV_COLOR[id]} items={SAV_TYPES} onChange={setType} value={type} />
      )}
      <Input label="날짜" onChange={setDate} type="date" value={date} />
      <Input label={isTx ? "내용" : "어디서 아꼈나요"} onChange={setTitle} placeholder={isTx ? "예: 점심 김밥" : "예: 마트 카드 청구할인"} value={title} />
      <Input
        inputMode="numeric"
        label={isTx ? "금액" : "아낀 금액"}
        onChange={(s) => setAmount(s.replace(/[^\d]/g, "") ? Number(s.replace(/[^\d]/g, "")).toLocaleString("ko-KR") : "")}
        placeholder="0"
        value={amount}
      />
      <Input label="메모 (선택)" onChange={setMemo} value={memo} />
      <div className="flex gap-2 pt-1">
        {v &&
          (ask ? (
            <Btn
              kind="danger"
              onClick={() => {
                if (isTx) delTx(v.id);
                else delSav(v.id);
                onDone();
              }}
            >
              정말 삭제
            </Btn>
          ) : (
            <Btn kind="danger" onClick={() => setAsk(true)}>
              삭제
            </Btn>
          ))}
        <Btn className="ml-auto" onClick={onClose}>
          취소
        </Btn>
        <Btn disabled={!ok} kind={isTx ? "red" : "green"} type="submit">
          저장
        </Btn>
      </div>
    </form>
  );
}

function PasteForm({ onDone }: { onDone: (n: number) => void }) {
  const [text, setText] = useState("");
  const parsed = useMemo(() => parseLines(text, new Date()), [text]);
  return (
    <div className="space-y-3">
      <p className="text-[13px] text-[#14563a]/75 leading-relaxed">
        한 줄에 한 건씩 <b>[날짜] 종류 내용 금액</b>. 종류는 카테고리(식비·카페…) 또는 카드할인·쿠폰·포인트예요. 날짜를 빼면 오늘로 들어가요.
      </p>
      <textarea
        className="h-36 w-full rounded-xl border border-[#1f7a4d]/20 bg-white p-3 text-[14px] text-[#1b1b1b] outline-none focus:border-[#d7263d]"
        onChange={(e) => setText(e.target.value)}
        placeholder={"12/20 카페 스타벅스 5800\n12/20 포인트 네이버페이 적립 300\n교통 택시 1.2만"}
        value={text}
      />
      {text.trim() && (
        <div className="text-[12.5px] text-[#14563a]/70">
          알아들은 것 <b className="text-[#1f7a4d]">{parsed.items.length}건</b>
          {parsed.bad.length > 0 && (
            <span className="text-[#d7263d]">
              {" "}
              · 모르는 줄 {parsed.bad.length}개: {parsed.bad.slice(0, 2).join(" / ")}
            </span>
          )}
        </div>
      )}
      <Btn
        className="w-full"
        disabled={!parsed.items.length}
        kind="red"
        onClick={() => {
          for (const it of parsed.items) {
            if (it.kind === "tx") putTx(it.v);
            else putSav(it.v);
          }
          onDone(parsed.items.length);
        }}
      >
        {parsed.items.length}건 추가
      </Btn>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 1p 지출 한눈에                                                      */
/* ------------------------------------------------------------------ */

function Stat({ label, children, accent }: { label: string; children: ReactNode; accent?: string }) {
  return (
    <div className="min-w-0 rounded-2xl bg-[#f6f1e7] px-2.5 py-2.5">
      <div className="text-[11.5px] text-[#14563a]/65">{label}</div>
      <div className="mt-0.5 whitespace-nowrap font-extrabold text-[clamp(12px,3.6vw,16px)] tabular-nums" style={{ color: accent ?? "#1b1b1b" }}>
        {children}
      </div>
    </div>
  );
}

function Summary({ tx, sav }: { tx: Tx[]; sav: Sav[] }) {
  const total = tx.reduce((a, t) => a + t.amount, 0);
  const saved = sav.reduce((a, s) => a + s.amount, 0);
  const byCat = CATS.map((c) => ({ c, v: tx.filter((t) => t.cat === c.id).reduce((a, t) => a + t.amount, 0) })).sort((a, b) => b.v - a.v);
  const top = byCat[0]?.v ? byCat[0] : null;
  return (
    <Card>
      <div className="flex items-end justify-between gap-2">
        <div>
          <div className="font-semibold text-[12.5px] text-[#14563a]/70">이번 달 총지출</div>
          <div className="font-black text-[30px] text-[#d7263d] tabular-nums leading-tight">
            <NumberFlow suffix="원" value={total} />
          </div>
        </div>
        <div className="rounded-2xl bg-[#1f7a4d] px-3 py-2 text-right text-white">
          <div className="text-[11px] opacity-85">오늘도 아꼈다!</div>
          <div className="font-extrabold text-[16px] tabular-nums">
            <NumberFlow prefix="+" suffix="원" value={saved} />
          </div>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        <Stat label="건수">
          <NumberFlow suffix="건" value={tx.length} />
        </Stat>
        <Stat accent={top ? CAT_COLOR[top.c.id] : undefined} label="최대 지출">
          {top ? top.c.label : "—"}
        </Stat>
        <Stat accent="#14563a" label="실부담금">
          <NumberFlow suffix="원" value={Math.max(0, total - saved)} />
        </Stat>
      </div>
      <p className="mt-2 text-[11px] text-[#14563a]/50">실부담금 = 총지출 − 아낀 금액(할인·쿠폰·적립)</p>
    </Card>
  );
}

function CatDonut({ tx }: { tx: Tx[] }) {
  const data = CATS.map((c) => ({ label: c.label, value: tx.filter((t) => t.cat === c.id).reduce((a, t) => a + t.amount, 0), color: CAT_COLOR[c.id] })).filter((d) => d.value > 0);
  if (!data.length) return null;
  return (
    <Card className="flex items-center gap-3">
      <div className="size-[132px] shrink-0">
        <PieChart cornerRadius={4} data={data} hoverOffset={6} innerRadius={42} padAngle={0.03} size={132}>
          {data.map((d, i) => (
            <PieSlice hoverEffect="translate" index={i} key={d.label} />
          ))}
          <PieCenter defaultLabel="합계" formatOptions={{ notation: "compact" }} labelClassName="!text-[#14563a]/60" valueClassName="!text-[#1b1b1b] !font-extrabold" />
        </PieChart>
      </div>
      <div className="grid flex-1 grid-cols-2 gap-x-2 gap-y-1 text-[12px]">
        {data
          .slice()
          .sort((a, b) => b.value - a.value)
          .slice(0, 8)
          .map((d) => (
            <div className="flex items-center gap-1.5 truncate text-[#1b1b1b]/80" key={d.label}>
              <span className="size-2 shrink-0 rounded-full" style={{ background: d.color }} />
              {d.label}
            </div>
          ))}
      </div>
    </Card>
  );
}

function CatTiles({ tx, sel, onSel }: { tx: Tx[]; sel: CatId | null; onSel: (c: CatId | null) => void }) {
  const total = tx.reduce((a, t) => a + t.amount, 0) || 1;
  return (
    <div className="grid grid-cols-2 gap-2.5">
      {CATS.map((c, i) => {
        const list = tx.filter((t) => t.cat === c.id);
        const sum = list.reduce((a, t) => a + t.amount, 0);
        const top = list.slice().sort((a, b) => b.amount - a.amount)[0];
        const Cover = COVERS[c.cover];
        const on = sel === c.id;
        return (
          <motion.button
            animate={{ opacity: 1, y: 0 }}
            className="overflow-hidden rounded-2xl border-2 bg-white/90 text-left shadow-[0_8px_20px_-14px_rgba(20,60,40,0.6)]"
            initial={{ opacity: 0, y: 10 }}
            key={c.id}
            onClick={() => onSel(on ? null : c.id)}
            style={{ borderColor: on ? RED : "rgba(255,255,255,0.8)" }}
            transition={{ ...SPRING, delay: i * 0.03 }}
            type="button"
            whileTap={{ scale: 0.97 }}
          >
            <div className="relative h-[74px]">
              <Cover />
              <span className="absolute top-1.5 left-1.5 rounded-full bg-white/90 px-2 py-0.5 font-extrabold text-[12px]" style={{ color: CAT_COLOR[c.id] === SILVER ? "#59616b" : CAT_COLOR[c.id] }}>
                {c.label}
              </span>
              {on && <span className="absolute top-1.5 right-1.5 rounded-full bg-[#d7263d] px-2 py-0.5 font-bold text-[10.5px] text-white">보는 중</span>}
            </div>
            <div className="px-3 pt-2 pb-2.5">
              <div className="flex items-baseline justify-between gap-1">
                <span className="truncate font-extrabold text-[15px] text-[#1b1b1b] tabular-nums">{won(sum)}</span>
                <span className="shrink-0 text-[11px] text-[#14563a]/60">{list.length}건</span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#14563a]/10">
                <motion.div animate={{ width: `${(sum / total) * 100}%` }} className="h-full rounded-full" initial={{ width: 0 }} style={{ background: CAT_COLOR[c.id] }} transition={SPRING} />
              </div>
              <div className="mt-1 flex justify-between gap-1 text-[11px] text-[#1b1b1b]/55">
                <span className="truncate">{top ? top.title : "내역 없음"}</span>
                <span className="shrink-0 tabular-nums">{Math.round((sum / total) * 100)}%</span>
              </div>
            </div>
          </motion.button>
        );
      })}
    </div>
  );
}

function Search({ q, setQ }: { q: string; setQ: (v: string) => void }) {
  return (
    <div className="flex items-center gap-2 rounded-2xl border border-white/80 bg-white/90 px-3">
      <span className="text-[#14563a]/50">⌕</span>
      <input className="h-10 min-w-0 flex-1 bg-transparent text-[14.5px] text-[#1b1b1b] outline-none placeholder:text-[#14563a]/40" onChange={(e) => setQ(e.target.value)} placeholder="내역 검색" type="search" value={q} />
    </div>
  );
}

function Grouped<T extends { id: string; date: string; createdAt: number }>({ list, row, empty }: { list: T[]; row: (t: T) => ReactNode; empty: string }) {
  const groups = useMemo(() => {
    const m = new Map<string, T[]>();
    for (const t of list.slice().sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)) {
      const g = m.get(t.date) ?? [];
      g.push(t);
      m.set(t.date, g);
    }
    return [...m.entries()];
  }, [list]);
  if (!groups.length) return <div className="py-8 text-center text-[13.5px] text-[#14563a]/55">{empty}</div>;
  return (
    <div className="space-y-3">
      {groups.map(([d, items]) => (
        <div key={d}>
          <div className="mb-1.5 px-1 font-bold text-[12.5px] text-[#14563a]/70">{dateLabel(d)}</div>
          <div className="divide-y divide-[#14563a]/8 overflow-hidden rounded-2xl bg-white/90">
            <AnimatePresence initial={false}>
              {items.map((t) => (
                <motion.div animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} initial={{ opacity: 0, height: 0 }} key={t.id}>
                  {row(t)}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 앱                                                                  */
/* ------------------------------------------------------------------ */

const TABS = [
  { id: 0, label: "지출 한눈에" },
  { id: 1, label: "오늘도 아꼈다!" },
] as const;

function App() {
  const [rev, setRev] = useState(0);
  const reload = useCallback(() => setRev((r) => r + 1), []);
  const [month, setMonth] = useState(() => ymd(new Date()).slice(0, 7));
  const [page, setPage] = useState(0);
  const [dir, setDir] = useState(0);
  const [sel, setSel] = useState<CatId | null>(null);
  const [q, setQ] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // 다른 탭에서 바뀌거나 다시 볼 때 새로 읽기
  useEffect(() => {
    const on = () => reload();
    window.addEventListener("storage", on);
    document.addEventListener("visibilitychange", on);
    return () => {
      window.removeEventListener("storage", on);
      document.removeEventListener("visibilitychange", on);
    };
  }, [reload]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: rev 로 다시 읽기
  const allTx = useMemo(() => loadTx(), [rev]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: rev 로 다시 읽기
  const allSav = useMemo(() => loadSav(), [rev]);
  const tx = allTx.filter((t) => t.date.startsWith(month));
  const sav = allSav.filter((s) => s.date.startsWith(month));
  const ql = q.trim().toLowerCase();
  const txShown = tx.filter((t) => (!sel || t.cat === sel) && (!ql || `${t.title} ${t.memo} ${CATS.find((c) => c.id === t.cat)?.label}`.toLowerCase().includes(ql)));
  const savShown = sav.filter((s) => !ql || `${s.title} ${s.memo} ${SAV_TYPES.find((x) => x.id === s.type)?.label}`.toLowerCase().includes(ql));

  const [y, m] = month.split("-").map(Number);
  const moveMonth = (d: number) => {
    const dt = new Date(y, m - 1 + d, 1);
    setMonth(ymd(dt).slice(0, 7));
    setSel(null);
  };
  const goPage = (p: number) => {
    if (p === page || p < 0 || p > 1) return;
    setDir(p > page ? 1 : -1);
    setPage(p);
  };
  const say = (t: string) => {
    setToast(t);
    setTimeout(() => setToast(null), 2000);
  };
  const done = (t: string) => {
    setDraft(null);
    reload();
    say(t);
  };

  const savTotal = sav.reduce((a, s) => a + s.amount, 0);

  return (
    <>
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 opacity-[0.24]">
        <PartyBg />
      </div>
      <Snow />
      <div className="relative z-[2] mx-auto min-h-dvh max-w-md px-4 pt-[max(14px,env(safe-area-inset-top))] pb-24">
        {/* 상단 */}
        <header className="flex items-center gap-2">
          <motion.div animate={{ rotate: [0, -4, 4, 0] }} transition={{ duration: 3, repeat: Number.POSITIVE_INFINITY, ease: "easeInOut" }}>
            <TreeMascot size={50} />
          </motion.div>
          <div className="flex flex-1 items-center justify-center gap-1 rounded-full bg-white/85 px-1 py-1 shadow-sm">
            <button aria-label="이전 달" className="grid size-8 place-items-center rounded-full font-bold text-[#d7263d] active:bg-black/5" onClick={() => moveMonth(-1)} type="button">
              ◀
            </button>
            <span className="min-w-[78px] text-center font-extrabold text-[16px] text-[#14563a] tabular-nums">
              {y}.{String(m).padStart(2, "0")}
            </span>
            <button aria-label="다음 달" className="grid size-8 place-items-center rounded-full font-bold text-[#d7263d] active:bg-black/5" onClick={() => moveMonth(1)} type="button">
              ▶
            </button>
          </div>
          <Btn className="!px-3 shrink-0" kind="red" onClick={() => setDraft(page === 0 ? { kind: "tx", v: null } : { kind: "sav", v: null })}>
            ＋ 기록
          </Btn>
        </header>

        {/* 알약 탭 */}
        <LayoutGroup id="tabs">
          <div className="mt-3 grid grid-cols-2 rounded-full bg-white/80 p-1 shadow-sm">
            {TABS.map((t) => (
              <button className="relative rounded-full py-2 font-extrabold text-[13.5px]" key={t.id} onClick={() => goPage(t.id)} type="button">
                {page === t.id && <motion.span className="absolute inset-0 rounded-full" layoutId="tab-pill" style={{ background: t.id === 0 ? RED : GREEN }} transition={SPRING} />}
                <span className={`relative ${page === t.id ? "text-white" : "text-[#14563a]/70"}`}>
                  {t.id + 1}p {t.label}
                </span>
              </button>
            ))}
          </div>
        </LayoutGroup>

        {/* 스와이프 페이지 */}
        <div className="relative mt-3 overflow-x-hidden">
          <AnimatePresence custom={dir} initial={false} mode="popLayout">
            <motion.div
              animate={{ x: 0, opacity: 1 }}
              custom={dir}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragDirectionLock
              dragElastic={0.18}
              exit={(d: number) => ({ x: d > 0 ? "-100%" : "100%", opacity: 0 })}
              initial={(d: number) => ({ x: d > 0 ? "100%" : "-100%", opacity: 0 })}
              key={page}
              onDragEnd={(_, info) => {
                if (info.offset.x < -70 || info.velocity.x < -500) goPage(page + 1);
                else if (info.offset.x > 70 || info.velocity.x > 500) goPage(page - 1);
              }}
              transition={SPRING}
            >
              {page === 0 ? (
                <div className="space-y-3">
                  <Summary sav={sav} tx={tx} />
                  <CatDonut tx={tx} />
                  <CatTiles onSel={setSel} sel={sel} tx={tx} />
                  <div className="flex items-center justify-between px-1 pt-2">
                    <h2 className="font-extrabold text-[16px] text-[#14563a]">
                      {sel ? `${CATS.find((c) => c.id === sel)?.label} 내역` : "지출 내역"}
                    </h2>
                    {sel && (
                      <button className="rounded-full bg-white/85 px-3 py-1 font-bold text-[12px] text-[#d7263d]" onClick={() => setSel(null)} type="button">
                        전체 보기 ×
                      </button>
                    )}
                  </div>
                  <Search q={q} setQ={setQ} />
                  <Grouped
                    empty={tx.length ? "찾는 내역이 없어요" : "이번 달 기록이 없어요. ＋ 기록을 눌러보세요"}
                    list={txShown}
                    row={(t) => (
                      <button className="flex w-full items-center gap-3 px-3.5 py-3 text-left active:bg-black/[0.03]" onClick={() => setDraft({ kind: "tx", v: t })} type="button">
                        <span className="size-2.5 shrink-0 rounded-full" style={{ background: CAT_COLOR[t.cat] }} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold text-[14.5px] text-[#1b1b1b]">{t.title}</span>
                          <span className="text-[11.5px] text-[#14563a]/55">
                            {CATS.find((c) => c.id === t.cat)?.label}
                            {t.memo && ` · ${t.memo}`}
                          </span>
                        </span>
                        <span className="font-extrabold text-[14.5px] text-[#d7263d] tabular-nums">−{won(t.amount)}</span>
                      </button>
                    )}
                  />
                </div>
              ) : (
                <div className="space-y-3">
                  <Card>
                    <div className="flex items-center gap-3">
                      <div className="size-[120px] shrink-0">
                        {savTotal > 0 ? (
                          <PieChart cornerRadius={4} data={SAV_TYPES.map((s) => ({ label: s.label, value: sav.filter((x) => x.type === s.id).reduce((a, x) => a + x.amount, 0), color: SAV_COLOR[s.id] })).filter((d) => d.value > 0)} hoverOffset={6} innerRadius={38} padAngle={0.04} size={120}>
                            {SAV_TYPES.filter((s) => sav.some((x) => x.type === s.id)).map((s, i) => (
                              <PieSlice hoverEffect="translate" index={i} key={s.id} />
                            ))}
                            <PieCenter defaultLabel="아낀 돈" formatOptions={{ notation: "compact" }} labelClassName="!text-[#14563a]/60" valueClassName="!text-[#1f7a4d] !font-extrabold" />
                          </PieChart>
                        ) : (
                          <div className="grid h-full place-items-center text-[40px]">🎁</div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-[12.5px] text-[#14563a]/70">이번 달 아낀 금액</div>
                        <div className="font-black text-[26px] text-[#1f7a4d] tabular-nums leading-tight">
                          <NumberFlow suffix="원" value={savTotal} />
                        </div>
                        <div className="mt-2 space-y-1">
                          {SAV_TYPES.map((s) => {
                            const v = sav.filter((x) => x.type === s.id).reduce((a, x) => a + x.amount, 0);
                            return (
                              <div className="flex items-center gap-2 text-[12.5px]" key={s.id}>
                                <span>{s.emoji}</span>
                                <span className="flex-1 text-[#1b1b1b]/70">{s.label}</span>
                                <b className="tabular-nums" style={{ color: SAV_COLOR[s.id] }}>
                                  {won(v)}
                                </b>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                    {tx.length > 0 && (
                      <p className="mt-3 rounded-xl bg-[#e8b64c]/15 px-3 py-2 text-[12.5px] text-[#7a5410]">
                        총지출의 <b>{((savTotal / Math.max(1, tx.reduce((a, t) => a + t.amount, 0))) * 100).toFixed(1)}%</b>를 아꼈어요 ✨
                      </p>
                    )}
                  </Card>
                  <div className="flex items-center justify-between px-1 pt-2">
                    <h2 className="font-extrabold text-[16px] text-[#14563a]">아낀 기록</h2>
                    <Btn className="!px-3 !py-1.5 !text-[12.5px]" kind="green" onClick={() => setDraft({ kind: "sav", v: null })}>
                      ＋ 아낀 금액
                    </Btn>
                  </div>
                  <Search q={q} setQ={setQ} />
                  <Grouped
                    empty={sav.length ? "찾는 기록이 없어요" : "카드할인·쿠폰·포인트로 아낀 금액을 기록해보세요"}
                    list={savShown}
                    row={(s) => (
                      <button className="flex w-full items-center gap-3 px-3.5 py-3 text-left active:bg-black/[0.03]" onClick={() => setDraft({ kind: "sav", v: s })} type="button">
                        <span className="text-[18px]">{SAV_TYPES.find((x) => x.id === s.type)?.emoji}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold text-[14.5px] text-[#1b1b1b]">{s.title}</span>
                          <span className="text-[11.5px] text-[#14563a]/55">
                            {SAV_TYPES.find((x) => x.id === s.type)?.label}
                            {s.memo && ` · ${s.memo}`}
                          </span>
                        </span>
                        <span className="font-extrabold text-[14.5px] text-[#1f7a4d] tabular-nums">+{won(s.amount)}</span>
                      </button>
                    )}
                  />
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <button className="mx-auto mt-6 block rounded-full bg-white/80 px-4 py-2 font-bold text-[12.5px] text-[#14563a]" onClick={() => setDraft({ kind: "paste" })} type="button">
          📋 여러 줄 붙여넣기로 추가
        </button>
      </div>

      <Modal onClose={() => setDraft(null)} open={!!draft && draft.kind !== "paste"} title={draft?.kind === "sav" ? (draft.v ? "아낀 기록 수정" : "아낀 금액 기록") : draft?.kind === "tx" && draft.v ? "지출 수정" : "지출 기록"}>
        {draft && draft.kind !== "paste" && <EntryForm draft={draft} key={draft.v?.id ?? draft.kind} month={month} onClose={() => setDraft(null)} onDone={() => done("저장했어요 🎄")} />}
      </Modal>
      <Modal onClose={() => setDraft(null)} open={draft?.kind === "paste"} title="여러 줄 붙여넣기">
        {draft?.kind === "paste" && <PasteForm onDone={(n) => done(`${n}건 추가했어요 🎁`)} />}
      </Modal>

      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] flex justify-center pb-[max(24px,env(safe-area-inset-bottom))]">
        <AnimatePresence>
          {toast && (
            <motion.div animate={{ opacity: 1, y: 0 }} className="rounded-full bg-[#14563a] px-4 py-2 font-bold text-[13.5px] text-white shadow-lg" exit={{ opacity: 0, y: 12 }} initial={{ opacity: 0, y: 12 }}>
              {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}

seedIfEmpty();
const root = document.getElementById("app");
if (root)
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
