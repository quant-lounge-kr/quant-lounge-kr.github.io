import NumberFlow from "@number-flow/react";
import { AnimatePresence, LayoutGroup, motion, useInView } from "motion/react";
import {
  Fragment,
  type ReactNode,
  StrictMode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createRoot } from "react-dom/client";
import { Bar } from "@/charts/bar";
import { BarChart } from "@/charts/bar-chart";
import { BarXAxis } from "@/charts/bar-x-axis";
import { Gauge } from "@/charts/gauge";
import { Grid } from "@/charts/grid";
import { ChartTooltip } from "@/charts/tooltip/chart-tooltip";
import {
  type HeatmapColumn,
  HeatmapCells,
  HeatmapChart,
  HeatmapInteractionBoundary,
  HeatmapInteractionProvider,
  HeatmapTooltip,
  HeatmapXAxis,
  HeatmapYAxis,
} from "@/charts/heatmap";
import {
  type Day,
  DOW_LABEL,
  DOW_ORDER,
  type DowStat,
  type Hour,
  type HourCell,
  hourGrid,
  loadDays,
  getHours,
  refreshHours,
  subscribeHours,
  statsByDow,
  summarize,
} from "./data";
import type { Contribution } from "./correct";
import { type Backtest, type DailyResult, type HitBucket, type HourlyResult, type HourlySlot, type BlockResult, type Prediction, runBlocks, runDaily, runHourly } from "./forecast";
import { recordShown, type Shown, shownKey } from "./shown";
import { type RangeRow, runRange } from "./range";
import { loadSignal, type SignalResult } from "./signal";
import { Band } from "@/charts/band";
import { Line } from "@/charts/line";
import { LineChart } from "@/charts/line-chart";
import { YAxis } from "@/charts/y-axis";

const UP = "#f04452";
const DOWN = "#3182f6";
const FLAT = "#6b7280";
const EMPTY = -1e9;
const SPRING = { type: "spring", stiffness: 420, damping: 34 } as const;

const PERIODS = [
  { id: "1w", label: "1주", days: 7 },
  { id: "1m", label: "1달", days: 30 },
  { id: "3m", label: "3달", days: 91 },
  { id: "6m", label: "6달", days: 182 },
  { id: "1y", label: "1년", days: 365 },
  { id: "all", label: "전체", days: Number.POSITIVE_INFINITY },
] as const;
type PeriodId = (typeof PERIODS)[number]["id"];

const METRICS = [
  { id: "win", label: "상승 확률" },
  { id: "mean", label: "평균" },
  { id: "median", label: "중간값" },
] as const;
type MetricId = (typeof METRICS)[number]["id"];

const pct = (v: number, digits = 2) =>
  `${v > 0 ? "+" : ""}${v.toFixed(digits)}%`;
const toneOf = (v: number) => (v > 0 ? UP : v < 0 ? DOWN : FLAT);
const usd = (v: number) =>
  v.toLocaleString("en-US", { maximumFractionDigits: 2, minimumFractionDigits: 2 });
const dateKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const shortDate = (d: Date) =>
  d.toLocaleDateString("ko-KR", { year: "2-digit", month: "numeric", day: "numeric" });

/* ---------- 고른 설정 기억하기 ---------- */
const PREFS_KEY = "btcw-prefs-v1";
const prefs: Record<string, unknown> = (() => {
  try {
    return JSON.parse(localStorage.getItem(PREFS_KEY) ?? "{}") ?? {};
  } catch {
    return {};
  }
})();
let prefsTimer = 0;
function savePrefs() {
  clearTimeout(prefsTimer);
  prefsTimer = window.setTimeout(() => {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      /* 무시 */
    }
  }, 200);
}
const oneOf =
  <T,>(items: readonly { id: T }[]) =>
  (v: unknown): v is T =>
    items.some((it) => it.id === v);
const isBool = (v: unknown): v is boolean => typeof v === "boolean";

/** useState 와 같지만 고른 값을 기억했다가 다음에 열 때 되살린다 */
function usePref<T>(key: string, def: T, valid: (v: unknown) => boolean) {
  const [v, setV] = useState<T>(() => (key in prefs && valid(prefs[key]) ? (prefs[key] as T) : def));
  useEffect(() => {
    prefs[key] = v;
    savePrefs();
  }, [key, v]);
  return [v, setV] as const;
}

function useNarrow(px = 640) {
  const q = `(max-width: ${px - 1}px)`;
  const [narrow, setNarrow] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const on = () => setNarrow(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, [q]);
  return narrow;
}

/** 1시간 봉: 화면에 보일 때 받고, 새로 들어오면 자동으로 바뀐다 */
function useHours(enabled: boolean) {
  const [hours, setHours] = useState<Hour[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    const off = subscribeHours((h) => alive && setHours(h));
    getHours()
      .then((h) => alive && setHours(h))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
      off();
    };
  }, [enabled]);
  return { hours, failed };
}

/** 정각이 지날 때마다 바뀌는 값 (지금 시각의 '시' 시작) */
function useHourTick() {
  const [tick, setTick] = useState(() => Math.floor(Date.now() / 3_600_000));
  useEffect(() => {
    const id = setInterval(() => {
      const t = Math.floor(Date.now() / 3_600_000);
      setTick((old) => (old === t ? old : t));
    }, 20_000);
    return () => clearInterval(id);
  }, []);
  return tick;
}

/* ------------------------------------------------------------------ */
/* 색                                                                  */
/* ------------------------------------------------------------------ */

function hexToRgb(h: string): [number, number, number] {
  const n = Number.parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const BASE = hexToRgb("#22262f");
function mix(target: string, t: number) {
  const c = hexToRgb(target);
  const m = BASE.map((b, i) => Math.round(b + (c[i] - b) * t));
  return `rgb(${m[0]},${m[1]},${m[2]})`;
}
/** 등락률(%) → 칸 색. 4% 이상이면 가장 진하게. */
function cellColor(v: number | null | undefined) {
  if (v == null || v < -1e8) return "#1a1d24";
  if (Math.abs(v) < 0.05) return "#3a3f4b";
  const t = 0.28 + 0.72 * Math.min(Math.abs(v) / 4, 1);
  return mix(v > 0 ? UP : DOWN, t);
}

/** 강도 끄기: 오른 날은 빨강, 내린 날은 파랑 한 가지 색 */
function solidColor(v: number | null | undefined) {
  if (v == null || v < -1e8) return "#1a1d24";
  if (Math.abs(v) < 0.05) return "#3a3f4b";
  return v > 0 ? UP : DOWN;
}

/** 켜기 / 끄기 스위치 */
function OnOff({
  id,
  label,
  on,
  onChange,
}: {
  id: string;
  label: string;
  on: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="inline-flex items-center gap-2">
      <span className="text-[12.5px] text-white/55">{label}</span>
      <LayoutGroup id={`onoff-${id}`}>
        <div className="inline-flex rounded-full bg-white/[0.06] p-0.5">
          {[
            { v: true, t: "켜기" },
            { v: false, t: "끄기" },
          ].map(({ v, t }) => {
            const active = on === v;
            return (
              <motion.button
                className={`relative rounded-full px-2.5 py-1 font-medium text-[12px] transition-colors ${
                  active ? "text-white" : "text-white/50 hover:text-white/80"
                }`}
                key={t}
                onClick={() => onChange(v)}
                type="button"
                whileTap={{ scale: 0.92 }}
              >
                {active && (
                  <motion.span
                    className="absolute inset-0 rounded-full bg-white/[0.14]"
                    layoutId="onoff-pill"
                    transition={SPRING}
                  />
                )}
                <span className="relative">{t}</span>
              </motion.button>
            );
          })}
        </div>
      </LayoutGroup>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 작은 부품                                                           */
/* ------------------------------------------------------------------ */

function Segmented<T extends string>({
  id,
  items,
  value,
  onChange,
}: {
  id: string;
  items: readonly { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <LayoutGroup id={id}>
      <div className="inline-flex rounded-full bg-white/[0.06] p-1">
        {items.map((it) => {
          const active = it.id === value;
          return (
            <motion.button
              aria-pressed={active}
              className={`relative rounded-full px-3 py-1.5 font-medium text-[13px] transition-colors sm:px-3.5 sm:text-sm ${
                active ? "text-white" : "text-white/55 hover:text-white/80"
              }`}
              key={it.id}
              onClick={() => onChange(it.id)}
              type="button"
              whileTap={{ scale: 0.94 }}
            >
              {active && (
                <motion.span
                  className="absolute inset-0 rounded-full bg-white/[0.14]"
                  layoutId="pill"
                  transition={SPRING}
                />
              )}
              <span className="relative">{it.label}</span>
            </motion.button>
          );
        })}
      </div>
    </LayoutGroup>
  );
}

function Panel({
  title,
  sub,
  right,
  subRight,
  children,
  delay = 0,
  id,
}: {
  id?: string;
  title: string;
  sub?: string;
  right?: React.ReactNode;
  subRight?: React.ReactNode;
  children: React.ReactNode;
  delay?: number;
}) {
  return (
    <motion.section
      animate={{ opacity: 1, y: 0 }}
      className="scroll-mt-16 rounded-3xl border border-white/[0.07] bg-[#15181e] p-5 sm:p-6"
      id={id}
      initial={{ opacity: 0, y: 16 }}
      transition={{ ...SPRING, delay }}
    >
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-semibold text-[17px] text-white">{title}</h2>
          {(sub || subRight) && (
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1.5">
              {sub && <p className="text-[13px] text-white/45">{sub}</p>}
              {subRight}
            </div>
          )}
        </div>
        {right}
      </div>
      {children}
    </motion.section>
  );
}

/* ------------------------------------------------------------------ */
/* 요일 카드                                                           */
/* ------------------------------------------------------------------ */

/** 요일마다 이 정도는 있어야 숫자를 믿을 만하다 */
const SMALL_N = 10;
const minN = (stats: DowStat[]) => (stats.length ? Math.min(...stats.map((s) => s.n)) : 0);

function SampleNote({ n, text }: { n: number; text?: string }) {
  return (
    <AnimatePresence initial={false}>
      {n < SMALL_N && (
        <motion.div
          animate={{ opacity: 1, height: "auto" }}
          className="overflow-hidden"
          exit={{ opacity: 0, height: 0 }}
          initial={{ opacity: 0, height: 0 }}
          transition={SPRING}
        >
          <div className="mb-3 flex gap-2 rounded-xl bg-[#f7931a]/10 px-3 py-2 text-[12.5px] text-[#ffc98a] leading-relaxed">
            <span aria-hidden="true">⚠</span>
            <span>
              {text ?? `요일마다 ${n}번뿐이라`} 우연에 크게 흔들려요. <b>3달 이상</b>으로 보면 더 믿을 만해요.
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function DowCards({ stats, period }: { stats: DowStat[]; period: PeriodId }) {
  const small = minN(stats) < SMALL_N;
  const withData = stats.filter((s) => s.n > 0);
  const rank = (s: DowStat) => s.winRate * 1000 + s.mean;
  // 표본이 적으면 '가장 강함/약함'을 붙이지 않는다
  const best = small ? null : withData.reduce<DowStat | null>((a, s) => (!a || rank(s) > rank(a) ? s : a), null);
  const worst = small ? null : withData.reduce<DowStat | null>((a, s) => (!a || rank(s) < rank(a) ? s : a), null);
  const narrow = useNarrow();

  if (narrow) {
    return (
      <div className="-mx-2">
        <div className="grid grid-cols-7 gap-1">
          {stats.map((s, i) => {
            const tone = s.winRate > 50 ? UP : s.winRate < 50 ? DOWN : FLAT;
            const isBest = best?.dow === s.dow && best !== worst;
            const isWorst = worst?.dow === s.dow && best !== worst;
            return (
              <motion.div
                animate={{ opacity: 1, y: 0 }}
                className="relative rounded-xl px-0.5 pt-2 pb-2.5 text-center"
                initial={{ opacity: 0, y: 10 }}
                key={`${period}-${s.dow}`}
                style={{
                  background: isBest ? `${UP}1f` : isWorst ? `${DOWN}1f` : "transparent",
                }}
                transition={{ ...SPRING, delay: i * 0.03 }}
              >
                <div className="font-semibold text-[13px] text-white/85">{s.label}</div>
                <div
                  className={`mt-1.5 whitespace-nowrap font-bold tabular-nums leading-none ${s.winRate >= 99.5 ? "text-[14px]" : "text-[17px]"}`}
                  style={{ color: tone, opacity: small ? 0.55 : 1 }}
                >
                  <NumberFlow format={{ maximumFractionDigits: 0 }} value={s.winRate} />
                  <span className="text-[10px]">%</span>
                </div>
                <div className="mt-1.5 text-[10.5px] tabular-nums" style={{ color: toneOf(s.median) }}>
                  {pct(s.median, 1)}
                </div>
                {small && <div className="mt-1 text-[9.5px] text-white/35 tabular-nums">{s.n}번</div>}
              </motion.div>
            );
          })}
        </div>
        <div className="mt-2.5 flex justify-between border-white/[0.06] border-t px-1 pt-2.5 text-[11.5px] text-white/45">
          <span>큰 숫자 = 상승 확률 · 아래 = 중간값</span>
          {best && worst && best !== worst && (
            <span>
              <b style={{ color: UP }}>{best.label}</b> 강함 · <b style={{ color: DOWN }}>{worst.label}</b> 약함
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
      {stats.map((s, i) => {
        const tone = s.winRate > 50 ? UP : s.winRate < 50 ? DOWN : FLAT;
        const strength = Math.min(Math.abs(s.winRate - 50) / 15, 1);
        const isBest = best?.dow === s.dow && best !== worst;
        const isWorst = worst?.dow === s.dow && best !== worst;
        return (
          <motion.div
            animate={{ opacity: 1, y: 0, scale: 1 }}
            className="relative overflow-hidden rounded-2xl border border-white/[0.07] bg-[#1b1f27] p-4"
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            key={`${period}-${s.dow}`}
            transition={{ ...SPRING, delay: i * 0.035 }}
            whileHover={{ y: -3 }}
          >
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-1"
              style={{ background: tone, opacity: 0.25 + strength * 0.75 }}
            />
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[15px] text-white">{s.label}요일</span>
              {isBest && (
                <span className="rounded-full px-2 py-0.5 font-semibold text-[11px]" style={{ background: `${UP}26`, color: UP }}>
                  가장 강함
                </span>
              )}
              {isWorst && (
                <span className="rounded-full px-2 py-0.5 font-semibold text-[11px]" style={{ background: `${DOWN}26`, color: DOWN }}>
                  가장 약함
                </span>
              )}
            </div>
            <div className="mt-3 text-[12px] text-white/45">상승 확률</div>
            <div
              className="font-bold text-[28px] tabular-nums leading-tight"
              style={{ color: tone, opacity: small ? 0.55 : 1 }}
            >
              <NumberFlow format={{ maximumFractionDigits: 0 }} suffix="%" value={s.winRate} />
            </div>
            <div className="mt-0.5 text-[12px] text-white/40 tabular-nums">
              {s.up}번 오름 / {s.n}일
            </div>
            <div className="mt-3 space-y-1 border-white/[0.06] border-t pt-3 text-[12.5px] tabular-nums">
              <div className="flex justify-between">
                <span className="text-white/45">중간값</span>
                <span style={{ color: toneOf(s.median) }}>{pct(s.median)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/45">평균</span>
                <span style={{ color: toneOf(s.mean) }}>{pct(s.mean)}</span>
              </div>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 히트맵                                                              */
/* ------------------------------------------------------------------ */


function buildColumns(days: Day[]): HeatmapColumn[] {
  if (days.length === 0) return [];
  const byKey = new Map(days.map((d) => [dateKey(d.date), d.ret]));
  const first = days[0].date;
  const last = days.at(-1)?.date ?? first;
  const cursor = new Date(first);
  cursor.setDate(cursor.getDate() - cursor.getDay()); // 그 주 일요일
  const columns: HeatmapColumn[] = [];
  for (let week = 0; cursor <= last; week++) {
    const bins = Array.from({ length: 7 }, (_, i) => {
      const date = new Date(cursor);
      cursor.setDate(cursor.getDate() + 1);
      return { bin: i, count: byKey.get(dateKey(date)) ?? EMPTY, date };
    });
    columns.push({ bin: week, bins });
  }
  return columns;
}

function Heatmap({ days, intensity }: { days: Day[]; intensity: boolean }) {
  const color = intensity ? cellColor : solidColor;
  const narrow = useNarrow();
  const columns = useMemo(() => buildColumns(days), [days]);
  const fitCols = narrow ? 26 : 53;
  const scroll = columns.length > fitCols;
  const pitch = narrow ? 17 : 19;
  const gap = narrow ? 2 : 3;
  const top = 24;
  const left = scroll ? 2 : 24;
  const right = 2;
  const scroller = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = scroller.current;
    if (el) el.scrollLeft = el.scrollWidth; // 최근 날짜부터 보이게
  }, [columns.length, scroll]);

  const chart = (
    <HeatmapInteractionProvider>
      <HeatmapInteractionBoundary>
        <HeatmapChart
          className="w-full"
          colorScale={color}
          data={columns}
          gap={gap}
          key={`${columns.length}-${narrow}`}
          layout="fluid"
          margin={{ top, right, bottom: 0, left }}
          weekStartDay={1}
        >
          <HeatmapCells
            colorScale={color}
            cornerRadius={narrow ? 3 : 4}
            inactiveOpacity={0.55}
            inactiveScale={0.92}
          />
          <HeatmapXAxis />
          {!scroll && (
            <HeatmapYAxis tickFilter={narrow && columns.length > 18 ? "odd" : "all"} />
          )}
          <HeatmapTooltip
            formatLabel={(count) =>
              count < -1e8 ? "데이터 없음" : `시가 대비 ${pct(count)}`
            }
          />
        </HeatmapChart>
      </HeatmapInteractionBoundary>
    </HeatmapInteractionProvider>
  );

  return (
    <>
      {scroll ? (
        <div className="flex">
          {/* 옆으로 밀어도 요일 글자는 그대로 */}
          <div className="relative w-6 shrink-0" style={{ height: top + pitch * 7 }}>
            {["월", "화", "수", "목", "금", "토", "일"].map((l, r) => (
              <span
                className="absolute right-1.5 -translate-y-1/2 text-[11px] text-white/50"
                key={l}
                style={{ top: top + r * pitch + (pitch - gap) / 2 }}
              >
                {l}
              </span>
            ))}
          </div>
          <div className="min-w-0 flex-1 overflow-x-auto pb-2" ref={scroller}>
            <div style={{ width: columns.length * pitch + left + right }}>{chart}</div>
          </div>
        </div>
      ) : (
        <div style={{ maxWidth: columns.length * 30 + 26 }}>{chart}</div>
      )}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-[12px] text-white/45">
        <div className="flex items-center gap-1.5">
          <span>하락</span>
          {(intensity ? [-4, -2.5, -1, -0.3, 0, 0.3, 1, 2.5, 4] : [-1, 0, 1]).map((v) => (
            <span className="size-3 rounded-[3px]" key={v} style={{ background: color(v) }} />
          ))}
          <span>상승</span>
        </div>
        {scroll && <span>← 옆으로 밀면 지난 날짜가 나와요</span>}
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* 막대그래프                                                          */
/* ------------------------------------------------------------------ */

function DowBars({ stats, metric }: { stats: DowStat[]; metric: MetricId }) {
  const narrow = useNarrow();
  const data = stats.map((s) => {
    const raw = metric === "win" ? s.winRate : metric === "mean" ? s.mean : s.median;
    const value = metric === "win" ? raw - 50 : raw;
    return { label: s.label, value, raw, n: s.n, fill: toneOf(value) };
  });
  const fmt = (v: number) => (metric === "win" ? `${(v + 50).toFixed(1)}%` : pct(v));
  return (
    <div>
      <BarChart
        aspectRatio={narrow ? "5 / 4" : "16 / 6"}
        barGap={0.38}
        data={data}
        key={`${metric}-${narrow}`}
        margin={{ top: 26, right: 4, bottom: 28, left: 4 }}
        xDataKey="label"
      >
        <Grid horizontal numTicksRows={4} />
        <Bar
          colorKey="fill"
          dataKey="value"
          fill={FLAT}
          lineCap={6}
          showValue={!narrow}
          valueLabelFormatter={fmt}
        />
        <BarXAxis showAllLabels />
        <ChartTooltip
          rows={(p) => [
            {
              color: String(p.fill),
              label: METRICS.find((m) => m.id === metric)?.label ?? "",
              value: fmt(Number(p.value)),
            },
            { color: "transparent", label: "표본", value: `${p.n}일` },
          ]}
        />
      </BarChart>
      {metric === "win" && (
        <p className="mt-2 text-[12px] text-white/40">
          막대는 50%(반반)보다 얼마나 높거나 낮은지를 보여줘요.
        </p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 이번 주 / 주말 vs 평일                                              */
/* ------------------------------------------------------------------ */

function ThisWeek({ all }: { all: Day[] }) {
  const last = all.at(-1);
  if (!last) return null;
  const back = (last.dow + 6) % 7; // 월요일까지 며칠 전인지
  const week = all.slice(-(back + 1));
  const weekRet = week.length ? (last.close / week[0].open - 1) * 100 : 0;
  const slots = [1, 2, 3, 4, 5, 6, 0].map((dow) => week.find((d) => d.dow === dow) ?? null);
  return (
    <div>
      <div className="grid grid-cols-7 gap-1.5">
        {slots.map((d, i) => (
          <motion.div
            animate={{ opacity: 1, scale: 1 }}
            className="rounded-xl px-1 py-2.5 text-center"
            initial={{ opacity: 0, scale: 0.9 }}
            key={i}
            style={{ background: d ? cellColor(d.ret) : "#1a1d24" }}
            transition={{ ...SPRING, delay: i * 0.04 }}
          >
            <div className="font-semibold text-[12px] text-white/85">{DOW_LABEL[[1, 2, 3, 4, 5, 6, 0][i]]}</div>
            <div className="mt-1 font-semibold text-[12px] text-white tabular-nums">
              {d ? pct(d.ret, 1) : "–"}
            </div>
            {d && !d.done && <div className="mt-0.5 text-[10px] text-white/75">진행 중</div>}
          </motion.div>
        ))}
      </div>
      <div className="mt-3 flex justify-between text-[13px]">
        <span className="text-white/45">이번 주 누적 (월요일 시가 대비)</span>
        <span className="font-semibold tabular-nums" style={{ color: toneOf(weekRet) }}>
          {pct(weekRet)}
        </span>
      </div>
    </div>
  );
}

interface Chunk {
  label: string;
  sub?: string;
  ret: number;
  live: boolean;
}

/** 기간에 맞춰 묶는다: 1달 = 주별, 3달·6달·1년 = 월별, 전체 = 연도별 */
function chunkDays(days: Day[], period: PeriodId): Chunk[] {
  const groups = new Map<string, Day[]>();
  for (const d of days) {
    let key: string;
    if (period === "1m") {
      const mon = new Date(d.date);
      mon.setDate(mon.getDate() - ((d.dow + 6) % 7));
      key = `${mon.getFullYear()}-${String(mon.getMonth() + 1).padStart(2, "0")}-${String(mon.getDate()).padStart(2, "0")}`;
    } else if (period === "all") {
      key = String(d.date.getFullYear());
    } else {
      key = `${d.date.getFullYear()}-${String(d.date.getMonth() + 1).padStart(2, "0")}`;
    }
    const list = groups.get(key) ?? [];
    list.push(d);
    groups.set(key, list);
  }
  const multiYear =
    days.length > 0 && days[0].date.getFullYear() !== days.at(-1)?.date.getFullYear();
  return [...groups.entries()].map(([key, list]) => {
    const first = list[0];
    const lastDay = list[list.length - 1];
    const ret = (lastDay.close / first.open - 1) * 100;
    const live = list.some((d) => !d.done);
    if (period === "1m") {
      const [, m, dd] = key.split("-").map(Number);
      return { label: `${m}/${dd}`, sub: "주", ret, live };
    }
    if (period === "all") return { label: key, sub: "년", ret, live };
    const [y, m] = key.split("-").map(Number);
    return {
      label: `${m}월`,
      sub: multiYear && (m === 1 || key === [...groups.keys()][0]) ? `'${String(y).slice(2)}` : undefined,
      ret,
      live,
    };
  });
}

function PeriodFlow({ days, period }: { days: Day[]; period: PeriodId }) {
  const chunks = useMemo(() => chunkDays(days, period), [days, period]);
  const first = days[0];
  const lastDay = days.at(-1);
  const total = first && lastDay ? (lastDay.close / first.open - 1) * 100 : 0;
  const ups = chunks.filter((c) => c.ret > 0).length;
  const unit = period === "1m" ? "주" : period === "all" ? "해" : "달";
  return (
    <div>
      <div
        className="grid gap-1.5"
        style={{ gridTemplateColumns: "repeat(auto-fill, minmax(58px, 1fr))" }}
      >
        {chunks.map((c, i) => (
          <motion.div
            animate={{ opacity: 1, scale: 1 }}
            className="rounded-xl px-1 py-2.5 text-center"
            initial={{ opacity: 0, scale: 0.9 }}
            key={`${period}-${c.label}-${i}`}
            style={{ background: cellColor(c.ret) }}
            transition={{ ...SPRING, delay: Math.min(i * 0.03, 0.4) }}
          >
            <div className="font-semibold text-[12px] text-white/85">
              {c.sub && period !== "1m" && period !== "all" && (
                <span className="mr-0.5 text-[10px] text-white/60">{c.sub}</span>
              )}
              {c.label}
            </div>
            <div className="mt-1 font-semibold text-[12px] text-white tabular-nums">
              {pct(c.ret, 1)}
            </div>
            {c.live && <div className="mt-0.5 text-[10px] text-white/75">진행 중</div>}
          </motion.div>
        ))}
      </div>
      <div className="mt-3 flex justify-between text-[13px]">
        <span className="text-white/45">
          기간 누적 · {chunks.length}{unit} 중 {ups}{unit} 상승
        </span>
        <span className="font-semibold tabular-nums" style={{ color: toneOf(total) }}>
          {pct(total)}
        </span>
      </div>
      <p className="mt-2 text-[11.5px] text-white/35">
        첫 칸은 기간이 시작된 날부터, 마지막 칸은 지금까지 계산해요.
      </p>
    </div>
  );
}

function WeekendCompare({ days }: { days: Day[] }) {
  const rows = [
    { label: "평일 (월~금)", s: summarize(days.filter((d) => d.dow >= 1 && d.dow <= 5)) },
    { label: "주말 (토·일)", s: summarize(days.filter((d) => d.dow === 0 || d.dow === 6)) },
  ];
  return (
    <div className="space-y-3">
      {rows.map(({ label, s }) => (
        <div key={label}>
          <div className="mb-1.5 flex justify-between text-[13px]">
            <span className="text-white/70">{label}</span>
            <span className="tabular-nums text-white/45">
              상승 확률{" "}
              <b style={{ color: s.winRate >= 50 ? UP : DOWN }}>{s.winRate.toFixed(1)}%</b> · 중간값{" "}
              <b style={{ color: toneOf(s.median) }}>{pct(s.median)}</b>
            </span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-white/[0.06]">
            <motion.div
              animate={{ width: `${s.winRate}%` }}
              className="h-full rounded-full"
              initial={{ width: 0 }}
              style={{ background: s.winRate >= 50 ? UP : DOWN }}
              transition={SPRING}
            />
          </div>
        </div>
      ))}
      <p className="text-[12px] text-white/40">
        주말에는 거래량이 줄어 평일보다 움직임이 작은 편이에요.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 앱                                                                  */
/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ */
/* 변동성                                                              */
/* ------------------------------------------------------------------ */

const VOL_METRICS = [
  { id: "move", label: "시가→종가" },
  { id: "range", label: "하루 폭" },
] as const;
type VolMetric = (typeof VOL_METRICS)[number]["id"];
const ORANGE = "#f7931a";
const MUTED_BAR = "#4b5263";

function Volatility({ stats, metric }: { stats: DowStat[]; metric: VolMetric }) {
  const narrow = useNarrow();
  const vals = stats.map((s) => (metric === "move" ? s.absMove : s.range));
  const max = Math.max(...vals);
  const min = Math.min(...vals.filter((v, i) => stats[i].n > 0));
  const data = stats.map((s, i) => ({
    label: s.label,
    value: vals[i],
    n: s.n,
    fill: vals[i] === max ? ORANGE : vals[i] === min ? "#8a93a6" : MUTED_BAR,
  }));
  const top = stats[vals.indexOf(max)];
  const low = stats[vals.indexOf(min)];
  const fmt = (v: number) => `${v.toFixed(2)}%`;
  return (
    <div>
      {top && low && top !== low && (
        <div className="mb-2 flex flex-wrap gap-2 text-[13px]">
          <span className="rounded-full px-3 py-1" style={{ background: `${ORANGE}22`, color: ORANGE }}>
            제일 출렁임 · <b>{top.label}요일</b> {fmt(max)}
          </span>
          <span className="rounded-full bg-white/[0.06] px-3 py-1 text-white/70">
            제일 잔잔함 · <b>{low.label}요일</b> {fmt(min)}
          </span>
        </div>
      )}
      <BarChart
        aspectRatio={narrow ? "5 / 4" : "16 / 5"}
        barGap={0.38}
        data={data}
        key={`${metric}-${narrow}`}
        margin={{ top: 26, right: 4, bottom: 28, left: 4 }}
        xDataKey="label"
      >
        <Grid horizontal numTicksRows={4} />
        <Bar
          colorKey="fill"
          dataKey="value"
          fill={MUTED_BAR}
          lineCap={6}
          showValue={!narrow}
          valueLabelFormatter={fmt}
        />
        <BarXAxis showAllLabels />
        <ChartTooltip
          rows={(p) => [
            {
              color: String(p.fill),
              label: metric === "move" ? "평균 움직임" : "평균 하루 폭",
              value: fmt(Number(p.value)),
            },
            { color: "transparent", label: "표본", value: `${p.n}일` },
          ]}
        />
      </BarChart>
      <p className="mt-2 text-[12px] text-white/40">
        {metric === "move"
          ? "오르든 내리든 시가에서 종가까지 평균 몇 % 움직였는지예요."
          : "그날 가장 높았던 가격과 가장 낮았던 가격 차이가 평균 몇 %였는지예요."}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 시간대 × 요일                                                       */
/* ------------------------------------------------------------------ */

const HOUR_PERIODS = [
  { id: "1w", label: "1주", days: 7 },
  { id: "1m", label: "1달", days: 30 },
  { id: "3m", label: "3달", days: 91 },
  { id: "6m", label: "6달", days: 182 },
  { id: "1y", label: "1년", days: 365 },
] as const;
type HourPeriod = (typeof HOUR_PERIODS)[number]["id"];
const HOUR_METRICS = [
  { id: "win", label: "상승 확률" },
  { id: "mean", label: "평균" },
  { id: "vol", label: "변동성" },
] as const;
type HourMetric = (typeof HOUR_METRICS)[number]["id"];

function hourColor(c: HourCell, metric: HourMetric, volMax: number, volMid: number, intensity: boolean) {
  if (c.n === 0) return "#1a1d24";
  if (metric === "vol") {
    // 끄기: 가운데값보다 크면 주황, 작으면 회색
    if (!intensity) return c.absMove >= volMid ? ORANGE : "#3a3f4b";
    const t = 0.15 + 0.85 * Math.min(c.absMove / (volMax || 1), 1);
    return mix(ORANGE, t);
  }
  const v = metric === "win" ? c.winRate - 50 : c.mean;
  const cap = metric === "win" ? 10 : 0.12;
  if (Math.abs(v) < (metric === "win" ? 0.5 : 0.003)) return "#3a3f4b";
  if (!intensity) return v > 0 ? UP : DOWN;
  return mix(v > 0 ? UP : DOWN, 0.25 + 0.75 * Math.min(Math.abs(v) / cap, 1));
}

function hourValue(c: HourCell, metric: HourMetric) {
  if (metric === "win") return `${c.winRate.toFixed(0)}%`;
  if (metric === "mean") return pct(c.mean, 2);
  return `${c.absMove.toFixed(2)}%`;
}

function HourHeatmap() {
  const narrow = useNarrow();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "200px" });
  const { hours, failed } = useHours(inView);
  const [period, setPeriod] = usePref<HourPeriod>("hourPeriod", "1y", oneOf(HOUR_PERIODS));
  const [metric, setMetric] = usePref<HourMetric>("hourMetric", "win", oneOf(HOUR_METRICS));
  const [sel, setSel] = useState<HourCell | null>(null);
  const [intensity, setIntensity] = usePref("hourIntensity", true, isBool);

  const grid = useMemo(() => {
    if (!hours) return null;
    const span = HOUR_PERIODS.find((p) => p.id === period)?.days ?? 365;
    const from = Date.now() - span * 86_400_000;
    return hourGrid(hours.filter((h) => h.t >= from));
  }, [hours, period]);

  const flat = grid?.flat() ?? [];
  const volMax = Math.max(0, ...flat.map((c) => c.absMove));
  const volSorted = flat.map((c) => c.absMove).sort((x, y) => x - y);
  const volMid = volSorted[volSorted.length >> 1] ?? 0;
  const score = (c: HourCell) =>
    metric === "win" ? c.winRate * 1000 + c.mean : metric === "mean" ? c.mean : c.absMove;
  const best = flat.reduce<HourCell | null>((a, c) => (!a || score(c) > score(a) ? c : a), null);
  const worst = flat.reduce<HourCell | null>((a, c) => (!a || score(c) < score(a) ? c : a), null);
  const cellName = (c: HourCell) => `${DOW_LABEL[c.dow]}요일 ${c.hour}시`;
  const shown = sel ?? best;

  return (
    <Panel
      delay={0.05}
      right={
        <Segmented
          id="p-hour"
          items={HOUR_PERIODS}
          onChange={(v) => {
            setPeriod(v);
            setSel(null);
          }}
          value={period}
        />
      }
      sub="1시간 봉 · 한국 시간 기준 (예: 22시 = 밤 10시~11시)"
      subRight={<OnOff id="hour" label="색 강도" on={intensity} onChange={setIntensity} />}
      id="sec-hour"
      title="시간대 × 요일"
    >
      <div ref={ref}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <Segmented id="m-hour" items={HOUR_METRICS} onChange={setMetric} value={metric} />
          {best && worst && metric !== "vol" && (
            <span className="text-[12.5px] text-white/50">
              <b style={{ color: UP }}>{cellName(best)}</b> 가장 강함 ·{" "}
              <b style={{ color: DOWN }}>{cellName(worst)}</b> 가장 약함
            </span>
          )}
          {best && worst && metric === "vol" && (
            <span className="text-[12.5px] text-white/50">
              <b style={{ color: ORANGE }}>{cellName(best)}</b> 제일 출렁임 ·{" "}
              <b className="text-white/80">{cellName(worst)}</b> 제일 잔잔함
            </span>
          )}
        </div>

        {!grid ? (
          <div className="grid h-48 place-items-center text-[14px] text-white/45">
            {failed ? "1시간 봉을 받아오지 못했어요." : "1시간 봉을 불러오는 중이에요…"}
          </div>
        ) : narrow ? (
          /* 휴대폰: 세로 = 시간, 가로 = 요일 */
          <div className="grid gap-[3px]" style={{ gridTemplateColumns: "28px repeat(7, 1fr)" }}>
            <span />
            {DOW_ORDER.map((d) => (
              <span className="pb-1 text-center text-[11px] text-white/50" key={d}>
                {DOW_LABEL[d]}
              </span>
            ))}
            {Array.from({ length: 24 }, (_, h) => (
              <Fragment key={h}>
                <span className="pr-1 text-right text-[10.5px] text-white/45 leading-[18px]">{h}시</span>
                {grid.map((row) => {
                  const c = row[h];
                  const on = shown?.dow === c.dow && shown?.hour === c.hour;
                  return (
                    <motion.button
                      animate={{ backgroundColor: hourColor(c, metric, volMax, volMid, intensity) }}
                      className="h-[18px] rounded-[4px]"
                      key={c.dow}
                      onClick={() => setSel(c)}
                      style={{ outline: on ? "2px solid #fff" : "none", outlineOffset: -1 }}
                      transition={{ duration: 0.35 }}
                      type="button"
                      whileTap={{ scale: 0.9 }}
                    />
                  );
                })}
              </Fragment>
            ))}
          </div>
        ) : (
          /* PC: 세로 = 요일, 가로 = 시간 */
          <div className="grid gap-[3px]" style={{ gridTemplateColumns: "26px repeat(24, 1fr)" }}>
            <span />
            {Array.from({ length: 24 }, (_, h) => (
              <span className="pb-1 text-center text-[11px] text-white/45" key={h}>
                {h % 3 === 0 ? h : ""}
              </span>
            ))}
            {grid.map((row) => (
              <Fragment key={row[0].dow}>
                <span className="pr-1.5 text-right text-[12px] text-white/50 leading-[30px]">
                  {DOW_LABEL[row[0].dow]}
                </span>
                {row.map((c) => {
                  const on = shown?.dow === c.dow && shown?.hour === c.hour;
                  return (
                    <motion.button
                      animate={{ backgroundColor: hourColor(c, metric, volMax, volMid, intensity) }}
                      className="h-[30px] rounded-[5px]"
                      key={c.hour}
                      onClick={() => setSel(c)}
                      onPointerEnter={() => setSel(c)}
                      style={{ outline: on ? "2px solid #fff" : "none", outlineOffset: -1 }}
                      transition={{ duration: 0.35 }}
                      type="button"
                      whileHover={{ scale: 1.12 }}
                    />
                  );
                })}
              </Fragment>
            ))}
          </div>
        )}

        {grid && (period === "1w" || period === "1m") && (
          <p className="mt-3 rounded-xl bg-[#f7931a]/10 px-3 py-2 text-[12.5px] text-[#f7b25a]">
            {period === "1w"
              ? "1주는 칸마다 딱 1번이라, 그 시간에 오른 날인지 내린 날인지만 보여요."
              : "1달은 칸마다 4번 정도라 우연이 크게 섞여 있어요. 패턴은 3달 이상으로 보세요."}
          </p>
        )}

        {shown && grid && (
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl bg-white/[0.04] px-4 py-3 text-[13px] tabular-nums">
            <b className="text-white">{cellName(shown)}</b>
            <span className="text-white/55">
              상승 확률 <b style={{ color: shown.winRate >= 50 ? UP : DOWN }}>{shown.winRate.toFixed(1)}%</b>
            </span>
            <span className="text-white/55">
              평균 <b style={{ color: toneOf(shown.mean) }}>{pct(shown.mean, 3)}</b>
            </span>
            <span className="text-white/55">
              변동성 <b style={{ color: ORANGE }}>{shown.absMove.toFixed(2)}%</b>
            </span>
            <span className="text-white/40">{shown.n}번</span>
          </div>
        )}
        <div className="mt-3 flex items-center gap-1.5 text-[12px] text-white/45">
          {metric === "vol" ? (
            <>
              <span>잔잔</span>
              {(intensity ? [0.1, 0.3, 0.5, 0.7, 0.9] : [0.2, 0.8]).map((f) => (
                <span
                  className="size-3 rounded-[3px]"
                  key={f}
                  style={{
                    background: intensity
                      ? mix(ORANGE, 0.15 + 0.85 * f)
                      : f < 0.5
                        ? "#3a3f4b"
                        : ORANGE,
                  }}
                />
              ))}
              <span>출렁</span>
              {!intensity && <span className="ml-2 text-white/35">가운데보다 크면 주황</span>}
            </>
          ) : (
            <>
              <span>약함</span>
              {(intensity ? [-10, -6, -3, 0, 3, 6, 10] : [-10, 0, 10]).map((v) => (
                <span
                  className="size-3 rounded-[3px]"
                  key={v}
                  style={{
                    background:
                      v === 0
                        ? "#3a3f4b"
                        : intensity
                          ? mix(v > 0 ? UP : DOWN, 0.25 + 0.75 * Math.min(Math.abs(v) / 10, 1))
                          : v > 0
                            ? UP
                            : DOWN,
                  }}
                />
              ))}
              <span>강함</span>
            </>
          )}
        </div>
        <p className="mt-2 text-[12px] text-white/40">
          칸을 {narrow ? "누르면" : "가리키면"} 자세히 보여요. 한 칸은 같은 요일·같은 시간 1시간 봉을 모은 거예요
          (1년이면 약 52번).
        </p>
      </div>
    </Panel>
  );
}

/* ------------------------------------------------------------------ */
/* 두 기간 비교                                                        */
/* ------------------------------------------------------------------ */

const CMP_METRICS = [
  { id: "win", label: "상승 확률" },
  { id: "median", label: "중간값" },
  { id: "vol", label: "변동성" },
] as const;
type CmpMetric = (typeof CMP_METRICS)[number]["id"];
const A_COLOR = ORANGE;
const B_COLOR = "#8b93a7";

function cmpValue(s: DowStat, m: CmpMetric) {
  return m === "win" ? s.winRate : m === "median" ? s.median : s.absMove;
}
function cmpFmt(v: number, m: CmpMetric) {
  return m === "win" ? `${v.toFixed(1)}%` : m === "median" ? pct(v) : `${v.toFixed(2)}%`;
}

function Compare({
  a,
  b,
  aLabel,
  bLabel,
  metric,
}: {
  a: DowStat[];
  b: DowStat[];
  aLabel: string;
  bLabel: string;
  metric: CmpMetric;
}) {
  const narrow = useNarrow();
  const rows = a.map((sa, i) => {
    const sb = b[i];
    const va = cmpValue(sa, metric);
    const vb = cmpValue(sb, metric);
    const shift = metric === "win" ? 50 : 0;
    return { label: sa.label, a: va - shift, b: vb - shift, va, vb, diff: va - vb };
  });
  const biggest = rows.reduce((x, r) => (Math.abs(r.diff) > Math.abs(x.diff) ? r : x), rows[0]);
  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-4 text-[12.5px] text-white/60">
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full" style={{ background: A_COLOR }} /> A · {aLabel}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full" style={{ background: B_COLOR }} /> B · {bLabel}
        </span>
      </div>
      <BarChart
        aspectRatio={narrow ? "5 / 4" : "16 / 5"}
        barGap={0.3}
        data={rows}
        key={`${metric}-${narrow}-${aLabel}-${bLabel}`}
        margin={{ top: 20, right: 4, bottom: 28, left: 4 }}
        xDataKey="label"
      >
        <Grid horizontal numTicksRows={4} />
        <Bar dataKey="a" fill={A_COLOR} groupGap={3} lineCap={4} />
        <Bar dataKey="b" fill={B_COLOR} groupGap={3} lineCap={4} />
        <BarXAxis showAllLabels />
        <ChartTooltip
          rows={(p) => [
            { color: A_COLOR, label: `A ${aLabel}`, value: cmpFmt(Number(p.va), metric) },
            { color: B_COLOR, label: `B ${bLabel}`, value: cmpFmt(Number(p.vb), metric) },
          ]}
        />
      </BarChart>
      {metric === "win" && (
        <p className="mt-1 text-[12px] text-white/40">막대는 50%(반반)보다 얼마나 높거나 낮은지예요.</p>
      )}
      <div className="mt-4 grid grid-cols-7 gap-1 text-center text-[12px] tabular-nums">
        {rows.map((r) => {
          const up = r.diff > 0;
          const big = r === biggest && Math.abs(r.diff) > 0;
          return (
            <div
              className="rounded-xl py-2"
              key={r.label}
              style={{ background: big ? "rgba(255,255,255,.08)" : "rgba(255,255,255,.03)" }}
            >
              <div className="font-semibold text-white/80">{r.label}</div>
              <div className="mt-1 font-semibold" style={{ color: metric === "vol" ? ORANGE : toneOf(r.diff) }}>
                {up ? "▲" : r.diff < 0 ? "▼" : "–"}
                {metric === "win"
                  ? `${Math.abs(r.diff).toFixed(1)}p`
                  : `${Math.abs(r.diff).toFixed(2)}`}
              </div>
            </div>
          );
        })}
      </div>
      <p className="mt-2 text-[12px] text-white/40">
        아래 숫자는 A가 B보다 얼마나 높은지예요 ({metric === "win" ? "%p" : "%"}).{" "}
        {biggest && Math.abs(biggest.diff) > 0 && (
          <>
            가장 많이 달라진 요일은 <b className="text-white/70">{biggest.label}요일</b>이에요 (
            {cmpFmt(biggest.vb, metric)} → {cmpFmt(biggest.va, metric)}).
          </>
        )}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 패턴 예측                                                           */
/* ------------------------------------------------------------------ */

function probTone(p: number) {
  if (Math.abs(p - 0.5) < 0.015) return FLAT;
  return p > 0.5 ? UP : DOWN;
}

/** 5단계: 50%에서 얼마나 떨어졌나 */
interface Level {
  arrow: string;
  word: string;
  phrase: string;
  color: string;
}
function levelOf(p: number): Level {
  const d = p - 0.5;
  if (Math.abs(d) < 0.015) return { arrow: "–", word: "모름", phrase: "방향을 모르겠어요", color: FLAT };
  if (d >= 0.05) return { arrow: "↑↑", word: "상승", phrase: "오를 쪽", color: UP };
  if (d > 0) return { arrow: "↑", word: "약한 상승", phrase: "살짝 오를 쪽", color: UP };
  if (d <= -0.05) return { arrow: "↓↓", word: "하락", phrase: "내릴 쪽", color: DOWN };
  return { arrow: "↓", word: "약한 하락", phrase: "살짝 내릴 쪽", color: DOWN };
}

/** 과거 검증 결과 → 신뢰도 배지 */
interface Trust {
  dot: string;
  label: string;
  phrase: string;
  color: string;
}
function trustOf(bt: Backtest): Trust {
  const edge = bt.hit - Math.max(bt.alwaysUp, 0.5);
  if (bt.n >= 100 && edge >= 0.03)
    return { dot: "🟢", label: "믿을 만함", phrase: "꽤 괜찮았어요", color: "#22c55e" };
  if (bt.n >= 100 && edge >= 0.01)
    return { dot: "🟡", label: "참고만", phrase: "조금 나았어요", color: "#eab308" };
  return { dot: "⚪", label: "동전 수준", phrase: "동전 던지기 수준", color: "#9ca3af" };
}

function TrustBadge({ trust }: { trust: Trust }) {
  return (
    <span
      className="inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 font-semibold text-[12px]"
      style={{ background: `${trust.color}1f`, color: trust.color }}
    >
      <span className="text-[10px]">{trust.dot}</span>
      {trust.label}
    </span>
  );
}

/** 40%~60%로 확대한 바늘 게이지 */
const G_MIN = 0.4;
const G_MAX = 0.6;
const gaugeValue = (p: number) => Math.min(100, Math.max(0, ((p - G_MIN) / (G_MAX - G_MIN)) * 100));

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(Math.round(el.clientWidth)));
    ro.observe(el);
    setW(Math.round(el.clientWidth));
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

function ProbGauge({ p }: { p: number }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const color = levelOf(p).color;
  return (
    <div className="mx-auto w-full max-w-[220px]" ref={ref}>
      <div className="relative overflow-hidden" style={{ height: w * 0.56 }}>
        {w > 0 && (
          <div className="absolute inset-x-0 top-0">
            <Gauge
              arcStyle="none"
              endAngle={360}
              height={w}
              minWidth={0}
              needle={{ variant: "triangle", color, length: 0.92, pivot: true, width: 9 }}
              ruler={{ ticks: 20, majorEvery: 5, highlightActive: false, color: "#ffffff" }}
              startAngle={180}
              value={gaugeValue(p)}
              width={w}
              zoneDisplay="band"
              zones={[
                { from: 0, to: 42.5, color: DOWN },
                { from: 42.5, to: 57.5, color: "#4b5263" },
                { from: 57.5, to: 100, color: UP },
              ]}
            />
          </div>
        )}
      </div>
      <div className="flex justify-between text-[10.5px] text-white/35 tabular-nums">
        <span>40%</span>
        <span>50%</span>
        <span>60%</span>
      </div>
    </div>
  );
}

function Disclosure({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-2xl bg-white/[0.03]">
      <button
        aria-expanded={open}
        className="flex w-full items-center gap-2 px-4 py-3 text-left font-semibold text-[14px] text-white/80"
        onClick={() => setOpen((o) => !o)}
        type="button"
      >
        <motion.span
          animate={{ rotate: open ? 90 : 0 }}
          className="inline-block text-[11px] text-white/45"
          transition={SPRING}
        >
          ▶
        </motion.span>
        {title}
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            animate={{ height: "auto", opacity: 1 }}
            className="overflow-hidden"
            exit={{ height: 0, opacity: 0 }}
            initial={{ height: 0, opacity: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 38 }}
          >
            <div className="px-4 pb-4">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function PredCard({
  title,
  sub,
  p,
  other,
  corr,
  delay = 0,
}: {
  title: string;
  sub: string;
  p: number;
  /** 다른 쪽(기본 또는 보정) 확률 */
  other: number;
  corr: boolean;
  delay?: number;
}) {
  const lv = levelOf(p);
  return (
    <motion.div
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-white/[0.07] bg-[#1b1f27] px-4 pt-3 pb-4"
      initial={{ opacity: 0, y: 10 }}
      transition={{ ...SPRING, delay }}
    >
      <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-2">
        <span className="whitespace-nowrap font-semibold text-[15px] text-white">{title}</span>
        <span className="whitespace-nowrap text-[11.5px] text-white/40">{sub}</span>
      </div>
      <div className="mt-3">
        <ProbGauge p={p} />
      </div>
      <div className="mt-2 text-center">
        <div className="whitespace-nowrap font-bold text-[20px] leading-tight sm:text-[24px]" style={{ color: lv.color }}>
          {lv.arrow} {lv.word}
        </div>
        <div className="mt-0.5 text-[12px] text-white/40 tabular-nums">
          오를 확률{" "}
          <NumberFlow format={{ maximumFractionDigits: 1, minimumFractionDigits: 1 }} suffix="%" value={p * 100} />
        </div>
        <div className="mt-1 text-[11px] text-white/30 tabular-nums">
          {corr ? "기본" : "보정"} {(other * 100).toFixed(1)}%
          {Math.abs(p - other) >= 0.001 && (
            <span style={{ color: (corr ? p - other : other - p) > 0 ? UP : DOWN }}>
              {" "}
              ({corr ? "보정" : "보정하면"} {(corr ? p - other : other - p) > 0 ? "+" : ""}
              {((corr ? p - other : other - p) * 100).toFixed(1)}%p)
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
}

function FactorList({ title, pred }: { title: string; pred: Prediction }) {
  return (
    <div>
      <div className="mb-1.5 text-[12.5px] text-white/60">{title}</div>
      <div className="flex flex-wrap gap-1.5">
        {pred.factors.map((f) => (
          <span className="rounded-full bg-white/[0.05] px-2.5 py-1 text-[11.5px] text-white/55 tabular-nums" key={f.label}>
            {f.label} <b style={{ color: probTone(f.raw) }}>{(f.raw * 100).toFixed(1)}%</b>
            <span className="text-white/30"> · {f.n.toLocaleString()}번</span>
          </span>
        ))}
      </div>
    </div>
  );
}

function BacktestRow({ title, bt, unit }: { title: string; bt: Backtest; unit: string }) {
  const items = [
    { label: "이 방법", v: bt.hit, color: ORANGE },
    { label: "늘 '오른다'", v: bt.alwaysUp, color: "#8b93a7" },
    { label: "동전 던지기", v: 0.5, color: "#4b5263" },
  ];
  const edge = (bt.hit - Math.max(bt.alwaysUp, 0.5)) * 100;
  return (
    <div className="rounded-xl bg-white/[0.03] p-3.5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-[13.5px] text-white/85">{title}</span>
        <span className="flex items-center gap-2 text-[12px] text-white/40">
          {bt.n.toLocaleString()}
          {unit} 검증 <TrustBadge trust={trustOf(bt)} />
        </span>
      </div>
      <div className="space-y-2">
        {items.map((it) => (
          <div className="flex items-center gap-3 text-[12.5px]" key={it.label}>
            <span className="w-20 shrink-0 text-white/55">{it.label}</span>
            <div className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-white/[0.05]">
              <motion.div
                animate={{ width: `${it.v * 100}%` }}
                className="h-full rounded-full"
                initial={{ width: 0 }}
                style={{ background: it.color }}
                transition={SPRING}
              />
              <div className="absolute inset-y-0 left-1/2 w-px bg-white/30" />
            </div>
            <span className="w-12 text-right font-semibold tabular-nums text-white/85">{(it.v * 100).toFixed(1)}%</span>
          </div>
        ))}
      </div>
      <p className="mt-3 text-[12px] text-white/45 leading-relaxed">
        {Math.abs(edge) < 1
          ? "동전 던지기나 늘 '오른다'고 한 것과 거의 같아요. 이 패턴만으로는 맞히기 어렵다는 뜻이에요."
          : edge > 0
            ? `더 나은 쪽보다 ${edge.toFixed(1)}%p 높았어요. 다만 이 정도 차이는 기간이 바뀌면 사라지기도 해요.`
            : `더 나은 쪽보다 ${Math.abs(edge).toFixed(1)}%p 낮았어요. 이 패턴만 믿으면 오히려 손해였던 셈이에요.`}
        {bt.confident.n > 0 && (
          <>
            {" "}확률이 55% 이상·45% 이하로 자신 있을 때만 보면 {bt.confident.n.toLocaleString()}
            {unit} 중 {(bt.confident.hit * 100).toFixed(1)}% 맞혔어요.
          </>
        )}
      </p>
    </div>
  );
}

/** 적중 예상 색: 50% 근처면 회색, 높으면 초록, 낮으면 빨강 */
function hitTone(h: number) {
  if (h >= 0.53) return "#22c55e";
  if (h <= 0.47) return "#f04452";
  return "#9ca3af";
}

function CalibTable({ rows }: { rows: HitBucket[] }) {
  return (
    <div className="mt-3 rounded-xl bg-white/[0.03] p-3.5">
      <div className="mb-1 font-semibold text-[13.5px] text-white/85">1시간 예측 · 확신도별 실제 적중률</div>
      <p className="mb-2.5 text-[11.5px] text-white/40 leading-relaxed">
        각 칸의 "적중 예상 %"는 이 표에서 나와요. 확률이 50%에서 얼마나 떨어져 있었는지(확신도)로 과거 예측을 나누고, 그때
        실제로 몇 % 맞았는지 셌어요. 표본이 적은 칸은 50% 쪽으로 당겨서 써요.
      </p>
      <div className="space-y-1.5">
        {rows.map((r) => {
          const lo = 50 + r.from * 100;
          const label = r.to == null ? `${lo.toFixed(0)}% 이상·${(100 - lo).toFixed(0)}% 이하` : `${lo.toFixed(1).replace(".0", "")}~${(50 + r.to * 100).toFixed(1).replace(".0", "")}%`;
          return (
            <div className="flex items-center gap-2.5 text-[12px] tabular-nums" key={r.from}>
              <span className="w-[104px] shrink-0 text-white/55">{label}</span>
              <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-white/[0.05]">
                <motion.div
                  animate={{ width: `${r.hit * 100}%` }}
                  className="h-full rounded-full"
                  initial={{ width: 0 }}
                  style={{ background: hitTone(r.hit) }}
                  transition={SPRING}
                />
                <div className="absolute inset-y-0 left-1/2 w-px bg-white/30" />
              </div>
              <span className="w-12 text-right font-semibold text-white/85">{r.n ? `${(r.hit * 100).toFixed(1)}%` : "—"}</span>
              <span className="w-14 text-right text-white/35">{r.n.toLocaleString()}번</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function HourTimeline({ slots, corr }: { slots: HourlySlot[]; corr: boolean }) {
  const pOf = (s: HourlySlot) => (corr ? s.pc : s.pred.p);
  const ehOf = (s: HourlySlot) => (corr ? s.ehC : s.ehB);
  const [sel, setSel] = useState<number | null>(null);
  const picked = sel != null ? slots[sel] : null;
  return (
    <div>
      <LayoutGroup id="hour-timeline">
        <div className="relative grid grid-cols-6 rounded-2xl border border-white/[0.06] bg-[#1b1f27] p-1">
          <div className="pointer-events-none absolute inset-x-6 top-1/2 h-px bg-white/[0.06]" />
          {slots.map((s, i) => {
            const lv = levelOf(pOf(s));
            const on = sel === i;
            return (
              <button
                aria-pressed={on}
                className="relative z-[1] flex flex-col items-center rounded-xl py-2"
                key={`${s.dow}-${s.hour}`}
                onClick={() => setSel(on ? null : i)}
                type="button"
              >
                {on && (
                  <motion.span
                    className="absolute inset-0 rounded-xl bg-white/[0.08]"
                    layoutId="hour-sel"
                    transition={SPRING}
                  />
                )}
                <span className="relative text-[11.5px] text-white/55 tabular-nums">
                  {s.hour}시
                </span>
                <motion.span
                  animate={{ opacity: 1, scale: 1 }}
                  className="relative my-0.5 font-bold text-[20px] leading-tight"
                  initial={{ opacity: 0, scale: 0.6 }}
                  style={{ color: lv.color }}
                  transition={{ ...SPRING, delay: i * 0.04 }}
                >
                  {lv.arrow}
                </motion.span>
                <span className="relative text-[10px] text-white/35">{s.live ? "지금" : DOW_LABEL[s.dow]}</span>
                <span
                  className="relative mt-1 rounded-full px-1.5 py-px font-semibold text-[10px] tabular-nums"
                  style={{ background: `${hitTone(ehOf(s).hit)}22`, color: hitTone(ehOf(s).hit) }}
                >
                  적중 {Math.round(ehOf(s).hit * 100)}%
                </span>
              </button>
            );
          })}
        </div>
      </LayoutGroup>
      <AnimatePresence initial={false} mode="wait">
        {picked ? (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="mt-2 rounded-xl bg-white/[0.03] px-3.5 py-2.5 text-[12.5px] text-white/60"
            exit={{ opacity: 0, y: -4 }}
            initial={{ opacity: 0, y: -4 }}
            key={`${picked.dow}-${picked.hour}`}
            transition={{ duration: 0.15 }}
          >
            <b className="text-white/85">
              {DOW_LABEL[picked.dow]} {picked.hour}시{picked.live ? " (지금)" : ""}
            </b>{" "}
            · 오를 확률{" "}
            <b className="tabular-nums" style={{ color: levelOf(pOf(picked)).color }}>
              {(pOf(picked) * 100).toFixed(1)}%
            </b>{" "}
            · {levelOf(pOf(picked)).word}
            <span className="text-white/40 tabular-nums">
              {" "}
              ({corr ? `기본 ${(picked.pred.p * 100).toFixed(1)}%` : `보정 ${(picked.pc * 100).toFixed(1)}%`})
            </span>
            <div className="mt-1 tabular-nums">
              이 예측이 맞을 확률{" "}
              <b style={{ color: hitTone(ehOf(picked).hit) }}>{(ehOf(picked).hit * 100).toFixed(1)}%</b>
              <span className="text-white/40">
                {" "}
                · 비슷한 확신도로 말했던 과거 {ehOf(picked).n.toLocaleString()}번의 실제 적중률
              </span>
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {picked.pred.factors.map((f) => (
                <span className="rounded-full bg-white/[0.05] px-2 py-0.5 text-[11px] text-white/50 tabular-nums" key={f.label}>
                  {f.label} {(f.raw * 100).toFixed(1)}% · {f.n.toLocaleString()}번
                </span>
              ))}
            </div>
          </motion.div>
        ) : (
          <motion.p
            animate={{ opacity: 1 }}
            className="mt-2 text-center text-[11.5px] text-white/35"
            exit={{ opacity: 0 }}
            initial={{ opacity: 0 }}
            key="hint"
            transition={{ duration: 0.15 }}
          >
            칸을 누르면 자세한 확률이 나와요
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ---------- 지난 예측 vs 실제 ---------- */

const PAST_MODES = [
  { id: "hour", label: "1시간" },
  { id: "4h", label: "4시간" },
  { id: "6h", label: "6시간" },
  { id: "12h", label: "12시간" },
  { id: "day", label: "1일" },
] as const;
type PastMode = (typeof PAST_MODES)[number]["id"];
/** 한 칸이 몇 시간인지 */
const PAST_SIZE: Record<PastMode, number> = { hour: 1, "4h": 4, "6h": 6, "12h": 12, day: 24 };
const PAST_RANGE_ALL = [
  { id: "12h", label: "12시간", h: 12 },
  { id: "1d", label: "하루", h: 24 },
  { id: "3d", label: "3일", h: 72 },
  { id: "1w", label: "1주", h: 168 },
  { id: "1m", label: "한달", h: 720 },
] as const;
type PastRangeId = (typeof PAST_RANGE_ALL)[number]["id"];
/** 칸이 2개 이상 나오는 기간만 */
const pastRanges = (m: PastMode) => PAST_RANGE_ALL.filter((r) => r.h / PAST_SIZE[m] >= 2);
const PAST_SRCS = [
  { id: "calc", label: "다시 계산" },
  { id: "log", label: "내 기록" },
] as const;
const PAST_VIEWS = [
  { id: "cols", label: "칸" },
  { id: "chart", label: "그래프" },
] as const;
type BlockMap = Record<"4h" | "6h" | "12h", BlockResult>;
/** 동전을 n번 던졌을 때 적중률이 보통(95%) 들어오는 범위 (%) */
const coinRange = (n: number) => {
  const half = n ? 98 / Math.sqrt(n) : 50;
  return { lo: Math.max(0, 50 - half), hi: Math.min(100, 50 + half) };
};
const PAST_RANGE_DEFAULT: Record<PastMode, PastRangeId> = { hour: "1d", "4h": "3d", "6h": "3d", "12h": "1w", day: "1m" };

interface PastCol {
  key: string;
  /** 칸 시작 시각 (기록 찾기용) */
  t: number;
  /** '내 기록' 보기에서 그때 기록이 없는 칸 */
  nolog?: boolean;
  top: string;
  sub: string;
  detail: string;
  p: number;
  /** 기본 / 보정 확률 */
  pb: number;
  pc: number;
  ret: number | null;
  live: boolean;
  /** 그때 냈던 적중 예상 (시간 단위 보기만) */
  eh?: number;
}

const hitWith = (p: number, ret: number | null) => ret != null && ret !== 0 && p > 0.5 === ret > 0;
const isHit = (c: PastCol) => hitWith(c.p, c.ret);

/** 칸이 많을 때: 누적 적중률 선 + 동전 범위 띠 (50% 기준 위아래 %p 로 그린다) */
function PastChart({ cols }: { cols: PastCol[] }) {
  const data = useMemo(() => {
    const start = cols.length >= 60 ? 20 : 10;
    const out: { date: Date; d: number; hi: number; lo: number; k: number; label: string }[] = [];
    let hits = 0;
    cols.forEach((c, i) => {
      if (isHit(c)) hits++;
      const k = i + 1;
      if (k < start) return;
      const half = Math.min(50, 98 / Math.sqrt(k));
      out.push({ date: new Date(c.t), d: (hits / k) * 100 - 50, hi: half, lo: -half, k, label: c.detail });
    });
    return out;
  }, [cols]);

  if (data.length < 2) {
    return (
      <div className="grid h-40 place-items-center rounded-2xl border border-white/[0.06] bg-[#1b1f27] text-[13px] text-white/45">
        그래프를 그리기엔 결과가 아직 적어요
      </div>
    );
  }
  const first = data[0];
  const last = data[data.length - 1];
  return (
    <div className="rounded-2xl border border-white/[0.06] bg-[#1b1f27] px-1 pt-2 pb-1">
      <div className="h-[190px]">
        <LineChart animationDuration={700} data={data} margin={{ top: 12, right: 12, bottom: 8, left: 40 }}>
          <Band fill="#ffffff" fillOpacity={0.06} label="동전 범위" lowerKey="lo" showInTooltip={false} upperKey="hi" />
          <Line dataKey="hi" fadeEdges={false} showHighlight={false} stroke="#ffffff30" strokeDasharray="3,3" strokeWidth={1} />
          <Line dataKey="lo" fadeEdges={false} showHighlight={false} stroke="#ffffff30" strokeDasharray="3,3" strokeWidth={1} />
          <Line dataKey="d" fadeEdges={false} stroke={ORANGE} strokeWidth={2} />
          <YAxis formatValue={(v) => `${Math.round(50 + v)}%`} numTicks={5} />
          <ChartTooltip
            content={({ point }) => {
              const p = point as (typeof data)[number];
              return (
                <div className="rounded-lg bg-zinc-900/95 px-2.5 py-1.5 text-[11.5px] text-white/70 shadow-lg tabular-nums">
                  <div className="font-semibold text-white/90">{p.label}</div>
                  <div>
                    {p.k}번까지 적중 <b style={{ color: ORANGE }}>{(50 + p.d).toFixed(1)}%</b>
                  </div>
                  <div className="text-white/45">
                    동전 범위 {Math.round(50 - p.hi)}~{Math.round(50 + p.hi)}%
                  </div>
                </div>
              );
            }}
            showDatePill={false}
          />
        </LineChart>
      </div>
      <div className="flex justify-between px-2 pb-1 text-[10.5px] text-white/35">
        <span>{first.label}</span>
        <span>{last.label}</span>
      </div>
    </div>
  );
}

function PastVsActual({
  daily,
  hourly,
  blocks,
  now: nowMs,
  shown,
  today,
  hourlyFailed,
  corr,
}: {
  daily: DailyResult;
  hourly: HourlyResult | null;
  blocks: BlockMap | null;
  now: number;
  shown: Shown;
  today: Day | undefined;
  hourlyFailed: boolean;
  corr: boolean;
}) {
  const [mode, setMode] = usePref<PastMode>("pastMode", "day", oneOf(PAST_MODES));
  const [range, setRange] = usePref<Partial<Record<PastMode, string>>>(
    "pastRange2",
    {},
    (v) => !!v && typeof v === "object" && !Array.isArray(v)
  );
  const [sel, setSel] = useState<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const ranges = pastRanges(mode);
  const r =
    ranges.find((x) => x.id === range[mode]) ?? ranges.find((x) => x.id === PAST_RANGE_DEFAULT[mode]) ?? ranges[0];
  const size = PAST_SIZE[mode];
  const n = Math.round(r.h / size);
  const block = blocks && mode !== "hour" && mode !== "day" ? blocks[mode] : null;
  const hourish = mode !== "day";
  const [src, setSrc] = usePref<"calc" | "log">("pastSrc", "calc", oneOf(PAST_SRCS));
  const [viewPick, setViewPick] = useState<"cols" | "chart" | null>(null);

  const calcCols = useMemo<PastCol[]>(() => {
    if (mode === "day") {
      const past = daily.history.slice(-n).map((h) => {
        const d = h.date ?? new Date(h.t);
        return {
          key: `d${h.t}`,
          t: h.t,
          top: `${d.getMonth() + 1}/${d.getDate()}`,
          sub: DOW_LABEL[h.dow],
          detail: `${d.getMonth() + 1}월 ${d.getDate()}일 (${DOW_LABEL[h.dow]})`,
          p: corr ? h.pc : h.p,
          pb: h.p,
          pc: h.pc,
          ret: h.ret,
          live: false,
        };
      });
      if (today && !today.done) {
        past.push({
          key: `d${today.t}`,
          t: today.t,
          top: `${today.date.getMonth() + 1}/${today.date.getDate()}`,
          sub: "오늘",
          detail: `오늘 ${today.date.getMonth() + 1}월 ${today.date.getDate()}일 (${DOW_LABEL[today.dow]}) · 진행 중`,
          p: corr ? daily.corr.today : daily.today.p,
          pb: daily.today.p,
          pc: daily.corr.today,
          ret: today.ret,
          live: true,
        });
      }
      return past;
    }
    if (mode !== "hour") {
      if (!block) return [];
      const end = (hr: number) => (hr + size) % 24;
      const past: PastCol[] = block.history.slice(-n).map((h) => ({
        key: `b${size}-${h.t}`,
        t: h.t,
        top: `${h.hour}시`,
        sub: (h.hour ?? 0) < size ? DOW_LABEL[h.dow] : "",
        detail: `${DOW_LABEL[h.dow]}요일 ${h.hour}시~${end(h.hour ?? 0)}시 (${size}시간)`,
        p: corr ? h.pc : h.p,
        pb: h.p,
        pc: h.pc,
        ret: h.ret,
        live: false,
        eh: corr ? h.ehC : h.ehB,
      }));
      const lv = block.live;
      past.push({
        key: `blive${size}-${lv.dow}-${lv.hour}`,
        t: lv.t,
        top: `${lv.hour}시`,
        sub: "지금",
        detail: `${DOW_LABEL[lv.dow]}요일 ${lv.hour}시~${end(lv.hour)}시 · 진행 중 (${size}시간이 끝나야 결과가 나와요)`,
        p: corr ? lv.pc : lv.p,
        pb: lv.p,
        pc: lv.pc,
        eh: corr ? lv.ehC : lv.ehB,
        ret: lv.ret,
        live: true,
      });
      return past;
    }
    if (!hourly) return [];
    const past: PastCol[] = hourly.history.slice(-n).map((h) => ({
      key: `h${h.t}`,
      t: h.t,
      top: `${h.hour}시`,
      sub: h.hour === 0 ? DOW_LABEL[h.dow] : "",
      detail: `${DOW_LABEL[h.dow]}요일 ${h.hour}시`,
      p: corr ? h.pc : h.p,
      pb: h.p,
      pc: h.pc,
      ret: h.ret,
      live: false,
      eh: corr ? h.ehC : h.ehB,
    }));
    const now = hourly.next[0];
    const nowT = Math.floor(nowMs / 3_600_000) * 3_600_000;
    past.push({
      key: `hlive${now.dow}-${now.hour}`,
      t: nowT,
      top: `${now.hour}시`,
      sub: "지금",
      detail: `${DOW_LABEL[now.dow]}요일 ${now.hour}시 · 진행 중 (1시간이 끝나야 결과가 나와요)`,
      p: corr ? now.pc : now.pred.p,
      pb: now.pred.p,
      pc: now.pc,
      eh: (corr ? now.ehC : now.ehB).hit,
      ret: null,
      live: true,
    });
    return past;
  }, [mode, n, size, daily, hourly, block, today, corr, nowMs]);

  // '내 기록': 그때 화면에 실제로 떴던 확률로 바꾼다. 기록이 없는 칸은 비워 둔다
  const cols = useMemo<PastCol[]>(() => {
    if (src === "calc") return calcCols;
    return calcCols.map((c) => {
      const rec = shown[shownKey(mode, c.t)];
      if (!rec) return { ...c, nolog: true, eh: undefined };
      const eh = hourish ? ((corr ? rec[3] : rec[2]) ?? undefined) : undefined;
      return { ...c, p: corr ? rec[1] : rec[0], pb: rec[0], pc: rec[1], eh };
    });
  }, [src, calcCols, shown, mode, hourish, corr]);

  const done = cols.filter((c) => !c.live && !c.nolog && c.ret != null && c.ret !== 0);
  const coin = coinRange(done.length);
  const logged = cols.filter((c) => !c.nolog).length;
  const view = viewPick ?? (cols.length > 100 ? "chart" : "cols");
  const hits = done.filter(isHit).length;
  const hitPct = done.length ? (hits / done.length) * 100 : 0;
  const otherHits = done.filter((c) => hitWith(corr ? c.pb : c.pc, c.ret)).length;
  const ehDone = done.filter((c) => c.eh != null);
  const ehAvg = ehDone.length ? ehDone.reduce((a, c) => a + (c.eh ?? 0), 0) / ehDone.length : null;
  const ups = done.filter((c) => (c.ret ?? 0) > 0).length;
  const maxAbs = Math.max(0.0001, ...cols.map((c) => Math.abs(c.ret ?? 0)));
  const picked = cols.find((c) => c.key === sel) ?? null;
  const colW = cols.length > 40 ? 28 : 36;
  const labelEvery = cols.length > 200 ? 6 : cols.length > 40 ? 3 : 1;

  // 기간을 바꾸면 최신(오른쪽)이 보이게
  useLayoutEffect(() => {
    const el = scroller.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [cols.length, mode, view]);

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-[14px] text-white/85">지난 예측 vs 실제</span>
        <div className="flex flex-wrap items-center gap-1.5">
          <Segmented
            id="past-mode"
            onChange={(m) => {
              setMode(m);
              setSel(null);
              setViewPick(null);
            }}
            items={PAST_MODES}
            value={mode}
          />
          <Segmented
            id={`past-range-${mode}`}
            onChange={(v) => {
              setRange((o) => ({ ...o, [mode]: v }));
              setSel(null);
              setViewPick(null);
            }}
            items={ranges}
            value={r.id}
          />
          <Segmented
            id="past-src"
            onChange={(v) => {
              setSrc(v);
              setSel(null);
            }}
            items={PAST_SRCS}
            value={src}
          />
          {cols.length > 24 && <Segmented id="past-view" items={PAST_VIEWS} onChange={setViewPick} value={view} />}
        </div>
      </div>

      {hourish && !(mode === "hour" ? hourly : block) ? (
        <div className="grid h-24 place-items-center text-[13px] text-white/45">
          {hourlyFailed ? "1시간 봉을 받아오지 못했어요." : "1시간 봉을 불러오는 중이에요…"}
        </div>
      ) : (
        <>
          <div className="mb-2 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-[13px] text-white/60">
            <span>
              {done.length}번 중{" "}
              <b className="text-[18px] text-white tabular-nums">
                <NumberFlow value={hits} />
              </b>
              번 맞힘
              <span className="ml-1 font-semibold tabular-nums" style={{ color: ORANGE }}>
                (<NumberFlow format={{ maximumFractionDigits: 0 }} suffix="%" value={hitPct} />)
              </span>
            </span>
            {done.length > 0 && (
              <span className="text-[12px] text-white/55 tabular-nums">
                동전이어도 {Math.round(coin.lo)}~{Math.round(coin.hi)}%는 흔해요 →{" "}
                <b
                  style={{
                    color: hitPct > coin.hi ? "#4ade80" : hitPct < coin.lo ? "#f87171" : "#ffffffb0",
                  }}
                >
                  {hitPct > coin.hi ? "우연보다 잘 맞음" : hitPct < coin.lo ? "우연보다 못 맞음" : "우연 범위 안"}
                </b>
              </span>
            )}
            {ehAvg != null && (
              <span className="text-[12px] text-white/55 tabular-nums">
                예상했던 적중 평균 <b style={{ color: hitTone(ehAvg) }}>{(ehAvg * 100).toFixed(1)}%</b> → 실제{" "}
                <b style={{ color: ORANGE }}>{done.length ? ((hits / done.length) * 100).toFixed(1) : 0}%</b>
              </span>
            )}
            <span className="text-[12px] text-white/40 tabular-nums">
              {corr ? "기본" : "보정"}이었다면 {otherHits}번 · 늘 '오른다'였다면 {ups}번 · 동전이면 약{" "}
              {Math.round(done.length / 2)}번
            </span>
          </div>

          {src === "log" && (
            <div className="mb-2 rounded-xl bg-white/[0.03] px-3 py-2 text-[12px] text-white/50">
              {logged <= 1
                ? "아직 기록이 거의 없어요. 이 페이지를 열 때마다 그때 화면에 뜬 예측이 이 휴대폰에 저장되고, 결과가 나오면 여기서 비교돼요."
                : `이 기간 ${cols.length}칸 중 ${logged}칸이 기록돼 있어요 (페이지를 연 시간대만 남아요). 빈 칸(·)은 그때 안 열어봐서 기록이 없는 칸이에요.`}{" "}
              <span className="text-white/35">기록은 이 기기에만 있고, 모델을 고쳐도 바뀌지 않아요.</span>
            </div>
          )}
          {view === "chart" ? (
            <PastChart cols={done} />
          ) : (
          <div className="overflow-x-auto rounded-2xl border border-white/[0.06] bg-[#1b1f27] py-2" ref={scroller}>
            <div className="flex w-max px-1.5">
              {cols.map((c, i) => {
                const predUp = c.p > 0.5;
                const lv = levelOf(c.p);
                const unsure = lv.arrow === "–";
                const arrow = c.nolog ? "·" : unsure ? (predUp ? "↑" : "↓") : lv.arrow.slice(0, 1);
                const h = c.ret == null ? 0 : Math.max(2, (Math.abs(c.ret) / maxAbs) * 34);
                const hit = isHit(c);
                const on = sel === c.key;
                return (
                  <button
                    aria-pressed={on}
                    className={`relative flex shrink-0 flex-col items-center rounded-lg py-1 ${on ? "bg-white/[0.08]" : ""}`}
                    key={c.key}
                    onClick={() => setSel(on ? null : c.key)}
                    style={{ width: colW }}
                    type="button"
                  >
                    <span className="h-3.5 whitespace-nowrap text-[9.5px] text-white/45 tabular-nums">
                      {(cols.length - 1 - i) % labelEvery === 0 ? c.top : ""}
                    </span>
                    <span className="h-3 text-[9px] text-white/30">{c.sub}</span>
                    {/* 예측 */}
                    <span
                      className="mt-0.5 font-bold text-[15px] leading-none"
                      style={{ color: c.nolog ? "#ffffff40" : predUp ? UP : DOWN, opacity: unsure && !c.nolog ? 0.35 : 1 }}
                    >
                      {arrow}
                    </span>
                    {/* 그때 낸 오를 확률 */}
                    <span
                      className="mt-0.5 h-3 whitespace-nowrap font-semibold text-[9px] leading-3 tabular-nums"
                      style={{ color: c.nolog ? "#ffffff40" : predUp ? UP : DOWN, opacity: unsure ? 0.5 : 0.85 }}
                    >
                      {c.nolog ? "—" : `${Math.round(c.p * 100)}%`}
                    </span>
                    {/* 실제: 가운데 선 기준 위(상승)/아래(하락) 막대 */}
                    <div className="relative my-1 h-[72px] w-full">
                      <div className="absolute inset-x-1 top-1/2 h-px bg-white/15" />
                      {c.ret != null && (
                        <motion.div
                          animate={{ height: h, opacity: c.live ? 0.5 : 1 }}
                          className="absolute left-1/2 w-[55%] -translate-x-1/2 rounded-[2px]"
                          initial={{ height: 0, opacity: 0 }}
                          style={{
                            background: toneOf(c.ret),
                            ...(c.ret >= 0 ? { bottom: "50%" } : { top: "50%" }),
                          }}
                          transition={{ ...SPRING, delay: Math.min(i, 30) * 0.012 }}
                        />
                      )}
                      {c.ret == null && (
                        <span className="absolute inset-x-0 top-1/2 -translate-y-1/2 text-center text-[11px] text-white/35">?</span>
                      )}
                    </div>
                    {/* 결과 */}
                    <span
                      className="grid size-4 place-items-center rounded-full font-bold text-[9.5px]"
                      style={
                        c.live
                          ? { background: "#ffffff14", color: "#ffffff80" }
                          : c.nolog
                            ? { background: "transparent" }
                          : c.ret === 0
                            ? { background: "#ffffff0d", color: "#ffffff60" }
                            : hit
                              ? { background: "#22c55e2e", color: "#4ade80" }
                              : { background: "#ffffff0d", color: "#ffffff55" }
                      }
                    >
                      {c.live ? "…" : c.nolog ? "" : c.ret === 0 ? "=" : hit ? "✓" : "✗"}
                    </span>
                    {/* 실제 등락 · (1시간) 그때 적중 예상 */}
                    <span
                      className="mt-1 h-3 whitespace-nowrap text-[8.5px] leading-3 tabular-nums"
                      style={{ color: c.ret == null ? "#ffffff40" : toneOf(c.ret) }}
                    >
                      {c.ret == null ? "" : `${c.ret > 0 ? "+" : ""}${c.ret.toFixed(Math.abs(c.ret) >= 10 ? 0 : hourish ? 2 : 1)}`}
                    </span>
                    {c.eh != null && (
                      <span className="h-3 whitespace-nowrap text-[8.5px] leading-3 tabular-nums" style={{ color: hitTone(c.eh) }}>
                        적{Math.round(c.eh * 100)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
          )}

          {view === "chart" ? (
            <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-white/35">
              <span>
                <b style={{ color: ORANGE }}>주황 선</b> = 처음부터 그 시점까지 쌓인 적중률
              </span>
              <span>회색 띠 = 동전을 던져도 흔히 나오는 범위</span>
              <span>선이 띠 위로 벗어나야 '우연보다 낫다'고 볼 수 있어요</span>
            </div>
          ) : (
          <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-white/35">
            <span>위 화살표·% = 그때 예측한 오를 확률</span>
            <span>아래 숫자 = 실제 등락(%)</span>
            {hourish && <span>적NN = 그때 낸 적중 예상 %</span>}
            <span>막대 = 실제 (빨강 상승 · 파랑 하락)</span>
            <span>
              <b className="text-[#4ade80]">✓</b> 맞힘 · ✗ 틀림 · 흐린 화살표 = 거의 반반
            </span>
          </div>
          )}

          <AnimatePresence initial={false} mode="wait">
            {picked && (
              <motion.div
                animate={{ opacity: 1, y: 0 }}
                className="mt-2 rounded-xl bg-white/[0.03] px-3.5 py-2.5 text-[12.5px] text-white/60"
                exit={{ opacity: 0, y: -4 }}
                initial={{ opacity: 0, y: -4 }}
                key={picked.key}
                transition={{ duration: 0.15 }}
              >
                <b className="text-white/85">{picked.detail}</b>
                <div className="mt-1 tabular-nums">
                  {picked.nolog && <span className="mr-1 text-white/40">그때 기록 없음 (다시 계산한 값:)</span>}
                  {corr ? "보정" : "기본"} 예측: 오를 확률{" "}
                  <b style={{ color: levelOf(picked.p).color }}>{(picked.p * 100).toFixed(1)}%</b> ({levelOf(picked.p).word})
                  {picked.eh != null && (
                    <>
                      {" "}· 적중 예상 <b style={{ color: hitTone(picked.eh) }}>{(picked.eh * 100).toFixed(1)}%</b>
                    </>
                  )}
                  <span className="text-white/40">
                    {" "}
                    · {corr ? "기본" : "보정"} {((corr ? picked.pb : picked.pc) * 100).toFixed(1)}%
                  </span>
                  {picked.ret != null && (
                    <>
                      {" "}· 실제{picked.live ? "(지금까지)" : ""}{" "}
                      <b style={{ color: toneOf(picked.ret) }}>{pct(picked.ret)}</b>
                      {!picked.live && picked.ret !== 0 && (
                        <b className="ml-1" style={{ color: isHit(picked) ? "#4ade80" : "#ffffff80" }}>
                          {isHit(picked) ? "✓ 맞힘" : "✗ 틀림"}
                        </b>
                      )}
                    </>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}
    </div>
  );
}

const PRED_MODES = [
  { id: "corr", label: "보정 예측" },
  { id: "base", label: "기본 예측" },
] as const;

function CorrCompare({ title, base, corr }: { title: string; base: Backtest; corr: Backtest }) {
  const diff = (corr.hit - base.hit) * 100;
  // 이 정도 차이는 동전을 던져도 나올 수 있다 (대략 95% 범위)
  const noise = 2 * Math.sqrt(0.25 / Math.max(1, base.n)) * 100;
  return (
    <div className="rounded-xl bg-white/[0.03] p-3.5">
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <span className="font-semibold text-[13.5px] text-white/85">{title}</span>
        <span className="text-[11.5px] text-white/40 tabular-nums">{base.n.toLocaleString()}번 검증</span>
      </div>
      <div className="flex items-center gap-2 text-[13px] tabular-nums">
        <span className="text-white/55">기본</span>
        <b className="text-white/80">{(base.hit * 100).toFixed(1)}%</b>
        <span className="text-white/30">→</span>
        <span className="text-white/55">보정</span>
        <b style={{ color: ORANGE }}>{(corr.hit * 100).toFixed(1)}%</b>
        <span className="ml-auto font-semibold" style={{ color: diff > 0 ? UP : diff < 0 ? DOWN : FLAT }}>
          {diff > 0 ? "+" : ""}
          {diff.toFixed(1)}%p
        </span>
      </div>
      <p className="mt-1.5 text-[11.5px] text-white/40 leading-relaxed">
        {Math.abs(diff) < noise
          ? `±${noise.toFixed(1)}%p 안쪽 차이라 우연일 수도 있어요.`
          : diff > 0
            ? "우연으로 보기엔 큰 차이로 좋아졌어요."
            : "보정이 오히려 나빴어요. 기본 예측을 보세요."}
      </p>
    </div>
  );
}

function WhyChips({ title, why }: { title: string; why: Contribution[] }) {
  if (!why.length) return null;
  const total = why.reduce((a, c) => a + c.pp, 0);
  return (
    <div>
      <div className="mb-1.5 text-[12.5px] text-white/60">
        {title}{" "}
        <span className="tabular-nums" style={{ color: total > 0 ? UP : total < 0 ? DOWN : FLAT }}>
          (합쳐서 약 {total > 0 ? "+" : ""}
          {total.toFixed(1)}%p)
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {why.slice(0, 4).map((c) => (
          <span className="rounded-full bg-white/[0.05] px-2.5 py-1 text-[11.5px] text-white/60" key={c.key}>
            {c.text}{" "}
            <b className="tabular-nums" style={{ color: c.pp > 0 ? UP : DOWN }}>
              {c.pp > 0 ? "+" : ""}
              {c.pp.toFixed(1)}%p
            </b>
          </span>
        ))}
      </div>
    </div>
  );
}

function CorrExplain({ daily, hourly }: { daily: DailyResult; hourly: HourlyResult | null }) {
  return (
    <div className="space-y-3">
      <p className="text-[12.5px] text-white/50 leading-relaxed">
        기본 예측이 과거에 언제, 어느 쪽으로 빗나갔는지를 따로 배우는 두 번째 모델이에요. 기본 확률에 더해 직전
        등락, 최근 흐름, 변동성, <b className="text-white/70">요즘 기본 예측이 잘 맞는지</b>와{" "}
        <b className="text-white/70">어느 쪽으로 빗나가는지</b>를 보고 확률을 고쳐요. 매번 그 시점 이전 결과로만
        배우고, 근거가 약하면 기본 예측 쪽으로 돌아가게 만들었어요.
      </p>
      <div className="grid gap-2.5 md:grid-cols-2">
        <CorrCompare base={daily.backtest} corr={daily.corr.backtest} title="하루 · 최근 1년" />
        {hourly && <CorrCompare base={hourly.backtest} corr={hourly.corr.backtest} title={`1시간 · 최근 ${hourly.testDays}일`} />}
      </div>
      <WhyChips title="오늘 보정 이유" why={daily.corr.why} />
      {hourly && <WhyChips title={`지금(${hourly.next[0].hour}시) 보정 이유`} why={hourly.corr.why} />}
      <p className="text-[11.5px] text-white/35 leading-relaxed">
        내일과 뒤 시간대는 지금까지 끝난 결과로만 고쳐요. 보정도 과거 패턴이라 앞으로도 통한다는 보장은 없어요.
      </p>
    </div>
  );
}

/* ---------- AI 강한 신호 ---------- */

const kstHour = (t: number) => new Date(t + 9 * 3_600_000).getUTCHours();
const kstLabel = (t: number) => {
  const d = new Date(t + 9 * 3_600_000);
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()} ${d.getUTCHours()}시`;
};

function useSignal(enabled: boolean, tick: number) {
  const [s, setS] = useState<{ data: SignalResult | null; failed: boolean }>({ data: null, failed: false });
  useEffect(() => {
    if (!enabled) return;
    let off = false;
    loadSignal()
      .then((d) => !off && setS({ data: d, failed: false }))
      .catch(() => !off && setS((o) => ({ data: o.data, failed: true })));
    return () => {
      off = true;
    };
  }, [enabled, tick]);
  return s;
}

function SignalCard({ data, failed }: { data: SignalResult | null; failed: boolean }) {
  if (!data) {
    return (
      <div className="grid h-28 place-items-center rounded-2xl bg-white/[0.04] text-[13px] text-white/45">
        {failed ? "코인 데이터를 받아오지 못했어요." : "AI가 계산하는 중이에요…"}
      </div>
    );
  }
  const { now, th, record, valid } = data;
  const up = now.p > 0.5;
  const done = record.filter((h) => h.ret !== 0);
  const hits = done.filter((h) => (h.p > 0.5) === h.ret > 0).length;
  const rate = done.length ? hits / done.length : null;
  const since = done.length ? kstLabel(done[0].t).split(" ")[0] : "";
  const h0 = kstHour(now.t);
  return (
    <div className="rounded-2xl bg-white/[0.04] p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="font-semibold text-[14px] text-white/85">AI 강한 신호</span>
        <span className="text-[11.5px] text-white/40">
          이번 1시간 ({h0}시~{(h0 + 1) % 24}시)
        </span>
      </div>
      {now.strong ? (
        <motion.div animate={{ opacity: 1, scale: 1 }} className="mt-2 flex items-center gap-3" initial={{ opacity: 0, scale: 0.96 }}>
          <span className="font-bold text-[34px] leading-none" style={{ color: up ? UP : DOWN }}>
            {up ? "↑" : "↓"}
          </span>
          <div>
            <div className="font-bold text-[19px]" style={{ color: up ? UP : DOWN }}>
              강한 {up ? "상승" : "하락"} 신호
            </div>
            <div className="text-[12.5px] text-white/55 tabular-nums">
              AI {up ? "오를" : "내릴"} 확률 {((up ? now.p : 1 - now.p) * 100).toFixed(1)}%
              {rate != null && done.length >= 10 && <> · 실전 적중 {Math.round(rate * 100)}%</>}
            </div>
          </div>
        </motion.div>
      ) : (
        <div className="mt-2">
          <div className="font-semibold text-[18px] text-white/70">지금은 신호 없음</div>
          <div className="text-[12.5px] text-white/45 tabular-nums">
            AI 오를 확률 {(now.p * 100).toFixed(1)}% · {((0.5 + th) * 100).toFixed(1)}% 이상이거나{" "}
            {((0.5 - th) * 100).toFixed(1)}% 이하일 때만 신호를 내요
          </div>
        </div>
      )}
      <div className="mt-3 border-white/[0.06] border-t pt-2.5">
        <div className="mb-1.5 text-[12px] text-white/55 tabular-nums">
          실전 기록{since && ` (${since}부터)`}: 신호 {done.length}번 중 <b className="text-white/85">{hits}번</b> 맞음
          {rate != null && (
            <b className="ml-1" style={{ color: ORANGE }}>
              ({Math.round(rate * 100)}%)
            </b>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {done.slice(-6).map((h) => {
            const u = h.p > 0.5;
            const ok = u === h.ret > 0;
            return (
              <span
                className="inline-flex items-center gap-1 rounded-full bg-white/[0.05] px-2 py-0.5 text-[11px] tabular-nums"
                key={h.t}
              >
                <span className="text-white/45">{kstLabel(h.t)}</span>
                <b style={{ color: u ? UP : DOWN }}>{u ? "↑" : "↓"}</b>
                <span style={{ color: toneOf(h.ret) }}>{pct(h.ret)}</span>
                <b style={{ color: ok ? "#4ade80" : "#ffffff60" }}>{ok ? "✓" : "✗"}</b>
              </span>
            );
          })}
          {done.length === 0 && <span className="text-[11.5px] text-white/35">아직 실전 신호가 없어요</span>}
        </div>
      </div>
      <p className="mt-2.5 text-[11px] text-white/35 leading-relaxed">
        비트코인·이더리움·솔라나·BNB의 최근 등락, 출렁임, 매수·매도 쏠림, 거래량으로 다음 1시간 방향을 계산해요. AI가
        아주 확신할 때(상위 1%)만 신호를 내요. 보통 이틀에 한 번꼴이고, 출렁일 때 몰려서 떠요. 실전 기록은 학습에 안
        쓴 기간의 신호만 모은 거예요. 매달 1일 최신 데이터로 자동으로 다시 학습해요 (지금 모델: {data.trainEnd}까지 학습
        {valid && `, 직전 ${valid.from}~${valid.to} 시험 ${valid.n}번 중 ${Math.round(valid.hit * 100)}%`}).
      </p>
    </div>
  );
}

/* ---------- 90% 가격 범위 ---------- */

function RangeCard({ rows, price }: { rows: RangeRow[] | null; price: number }) {
  return (
    <div className="rounded-2xl bg-white/[0.04] p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="font-semibold text-[14px] text-white/85">90% 가격 범위</span>
        <span className="text-[11.5px] text-white/40 tabular-nums">지금 ${usd(price)} 기준</span>
      </div>
      {!rows ? (
        <div className="grid h-24 place-items-center text-[13px] text-white/45">1시간 봉을 불러오는 중이에요…</div>
      ) : (
        <div className="mt-2 space-y-2.5">
          {rows.map((r) => {
            const rate = r.n ? r.inside / r.n : 0;
            return (
              <div key={r.h}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                  <span className="text-[12.5px] text-white/55">{r.h === 24 ? "하루" : `${r.h}시간`} 뒤</span>
                  <span className="font-semibold text-[15px] text-white/90 tabular-nums">
                    <span style={{ color: DOWN }}>${Math.round(r.lo).toLocaleString("en-US")}</span>
                    <span className="mx-1 text-white/30">~</span>
                    <span style={{ color: UP }}>${Math.round(r.hi).toLocaleString("en-US")}</span>
                    <span className="ml-1.5 font-normal text-[11.5px] text-white/40">±{r.pct.toFixed(2)}%</span>
                  </span>
                </div>
                <div className="mt-0.5 flex flex-wrap items-center justify-between gap-x-2 text-[11px] text-white/40 tabular-nums">
                  <span>
                    최근 90일 {r.n}번 중 {r.inside}번 범위 안{" "}
                    <b style={{ color: rate >= 0.85 ? "#4ade80" : ORANGE }}>({(rate * 100).toFixed(1)}%)</b>
                  </span>
                  <span className="flex gap-0.5">
                    {r.recent.map((ok, i) => (
                      <span
                        className="size-2 rounded-full"
                        key={`${r.h}-${i}`}
                        style={{ background: ok ? "#4ade80" : "#f87171" }}
                        title={ok ? "범위 안" : "범위 밖"}
                      />
                    ))}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
      <p className="mt-2.5 text-[11px] text-white/35 leading-relaxed">
        방향 대신 "얼마나 움직일지"를 예측해요. 요즘 출렁임 크기로 범위를 정하고, 과거에 10번 중 9번 들어왔던 폭을
        써요. 점 = 최근 결과 (초록 범위 안 · 빨강 범위 밖)
      </p>
    </div>
  );
}

function Forecast({ all }: { all: Day[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "200px" });
  const { hours, failed } = useHours(inView);
  const tick = useHourTick();

  const daily = useMemo(() => {
    const done = all.filter((d) => d.done);
    const today = all.at(-1)?.date ?? new Date();
    return runDaily(done, today);
  }, [all]);
  // 정각이 지나면 '지금' 칸이 한 칸씩 넘어간다
  const hourly = useMemo(() => (hours ? runHourly(hours, tick * 3_600_000) : null), [hours, tick]);
  const todayDay = all.at(-1);
  const sig = useSignal(inView, tick);
  const price = todayDay?.close ?? 0;
  const ranges = useMemo(() => (hours && price ? runRange(hours, price) : null), [hours, price]);
  const blocks = useMemo<BlockMap | null>(() => {
    if (!hours) return null;
    const now = tick * 3_600_000;
    return { "4h": runBlocks(hours, now, 4), "6h": runBlocks(hours, now, 6), "12h": runBlocks(hours, now, 12) };
  }, [hours, tick]);
  // 지금 화면에 보이는 예측을 이 기기에 기록 (처음 본 값만)
  const shown = useMemo(() => {
    const now = tick * 3_600_000;
    const e: Parameters<typeof recordShown>[0] = [];
    if (todayDay && !todayDay.done) e.push({ unit: "day", t: todayDay.t, pb: daily.today.p, pc: daily.corr.today });
    if (hourly) {
      const s0 = hourly.next[0];
      e.push({ unit: "hour", t: now, pb: s0.pred.p, pc: s0.pc, ehB: s0.ehB.hit, ehC: s0.ehC.hit });
    }
    if (blocks) {
      for (const [unit, b] of Object.entries(blocks)) {
        e.push({ unit, t: b.live.t, pb: b.live.p, pc: b.live.pc, ehB: b.live.ehB, ehC: b.live.ehC });
      }
    }
    return recordShown(e, now);
  }, [daily, hourly, blocks, todayDay, tick]);
  const [corrMode, setCorrMode] = usePref<"corr" | "base">("predMode", "corr", oneOf(PRED_MODES));
  const corr = corrMode === "corr";
  const todayP = corr ? daily.corr.today : daily.today.p;
  const tmrP = corr ? daily.corr.tomorrow : daily.tomorrow.p;
  const todayLv = levelOf(todayP);
  const dailyTrust = trustOf(corr ? daily.corr.backtest : daily.backtest);
  const hourTrust = hourly ? trustOf(corr ? hourly.corr.backtest : hourly.backtest) : null;

  return (
    <Panel id="sec-forecast" sub="요일 · 날짜(몇 월) · 시간대의 과거 통계를 합친 확률이에요" title="패턴 예측">
      <div ref={ref}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <Segmented id="pred-mode" items={PRED_MODES} onChange={setCorrMode} value={corrMode} />
          <span className="text-[12px] text-white/40">
            {corr ? "기본 예측이 과거에 틀린 방식을 배워서 고친 값" : "요일·달·시간대 통계만 쓴 값"}
          </span>
        </div>
        <div className="mb-4 flex flex-wrap items-center gap-x-2 gap-y-1.5 rounded-2xl bg-white/[0.04] px-4 py-3 text-[15px] text-white/80">
          <span>
            오늘은{" "}
            <b style={{ color: todayLv.color }}>
              {todayLv.phrase}
            </b>
          </span>
          <span className="hidden text-white/25 sm:inline">·</span>
          <span>
            과거 적중률은 <b className="text-white">{dailyTrust.phrase}</b>
          </span>
          <TrustBadge trust={dailyTrust} />
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
          <PredCard
            corr={corr}
            other={corr ? daily.today.p : daily.corr.today}
            p={todayP}
            sub={todayDay ? `지금까지 ${pct(todayDay.ret)}` : ""}
            title={`오늘 (${DOW_LABEL[daily.todayDow]})`}
          />
          <PredCard
            corr={corr}
            delay={0.05}
            other={corr ? daily.tomorrow.p : daily.corr.tomorrow}
            p={tmrP}
            sub="오전 9시부터"
            title={`내일 (${DOW_LABEL[daily.tomorrowDow]})`}
          />
        </div>

        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="font-semibold text-[14px] text-white/85">앞으로 6시간</span>
            {hourTrust && <TrustBadge trust={hourTrust} />}
          </div>
          {!hourly ? (
            <div className="grid h-20 place-items-center text-[13px] text-white/45">
              {failed ? "1시간 봉을 받아오지 못했어요." : "1시간 봉을 불러오는 중이에요…"}
            </div>
          ) : (
            <HourTimeline corr={corr} slots={hourly.next} />
          )}
        </div>

        <div className="mt-5 grid gap-2.5 md:grid-cols-2">
          <SignalCard data={sig.data} failed={sig.failed} />
          <RangeCard price={price} rows={ranges} />
        </div>

        <div className="mt-6">
          <PastVsActual
            corr={corr}
            daily={daily}
            hourly={hourly}
            hourlyFailed={failed}
            blocks={blocks}
            now={tick * 3_600_000}
            shown={shown}
            today={todayDay}
          />
        </div>

        <div className="mt-5 space-y-2">
          <Disclosure title="왜 이렇게 나왔어?">
            <div className="space-y-3">
              <FactorList pred={daily.today} title={`오늘 (${DOW_LABEL[daily.todayDow]})`} />
              <FactorList pred={daily.tomorrow} title={`내일 (${DOW_LABEL[daily.tomorrowDow]})`} />
              <p className="text-[12px] text-white/45 leading-relaxed">
                요일·달·시간대마다 과거에 오른 비율을 구하고, 표본이 적은 칸은 전체 평균 쪽으로 당겨서 과장되지 않게
                한 뒤 합쳤어요. 뉴스, 거래량, 금리 같은 건 전혀 보지 않아요.
              </p>
            </div>
          </Disclosure>
          <Disclosure title="보정은 뭘 고쳤나?">
            <CorrExplain daily={daily} hourly={hourly} />
          </Disclosure>
          <Disclosure title="과거에 얼마나 맞았나 (자세히)">
            <p className="mb-3 text-[12.5px] text-white/45">
              그날(그 시간) 이전 데이터만 가지고 똑같이 예측해서 실제 결과와 맞춰봤어요.
            </p>
            <div className="grid gap-2.5 md:grid-cols-2">
              <BacktestRow
                bt={corr ? daily.corr.backtest : daily.backtest}
                title={`하루 ${corr ? "보정" : "기본"} 예측 · 최근 1년`}
                unit="일"
              />
              {hourly ? (
                <BacktestRow
                  bt={corr ? hourly.corr.backtest : hourly.backtest}
                  title={`1시간 ${corr ? "보정" : "기본"} 예측 · 최근 ${hourly.testDays}일`}
                  unit="시간"
                />
              ) : (
                <div className="grid place-items-center rounded-xl bg-white/[0.03] p-4 text-[13px] text-white/45">
                  1시간 검증은 데이터를 받은 뒤에 보여요.
                </div>
              )}
            </div>
            {hourly && <CalibTable rows={corr ? hourly.calib.corr : hourly.calib.base} />}
          </Disclosure>
        </div>

        <p className="mt-3 text-center text-[11.5px] text-white/35">
          확률이 50%에 가까울수록 "모른다"는 뜻이에요 · 투자 판단에 쓰지 마세요
        </p>
      </div>
    </Panel>
  );
}

function pickPeriod(done: Day[], period: PeriodId) {
  const span = PERIODS.find((p) => p.id === period)?.days ?? 365;
  return Number.isFinite(span) ? done.slice(-span) : done;
}

function rangeText(days: Day[]) {
  const first = days[0];
  const lastDay = days.at(-1);
  if (!first || !lastDay) return "";
  return `${shortDate(first.date)} ~ ${shortDate(lastDay.date)} · ${days.length.toLocaleString()}일`;
}

function PeriodPicker({
  id,
  value,
  onChange,
}: {
  id: string;
  value: PeriodId;
  onChange: (v: PeriodId) => void;
}) {
  return <Segmented id={id} items={PERIODS} onChange={onChange} value={value} />;
}

/* ------------------------------------------------------------------ */
/* 새 버전 알림 (퀵플렉스와 같은 방식)                                  */
/* ------------------------------------------------------------------ */

declare const __APP_VER__: string;
const APP_VER = typeof __APP_VER__ === "string" ? __APP_VER__ : "dev";
const UPD_DISMISS_KEY = "btcw-upd-dismissed";
const UPD_SEEN_KEY = "btcw-ver-seen";
const UPD_EVERY = 5 * 60_000; // 주기 확인
const UPD_MIN = 8_000; // 화면 복귀 시 재확인 최소 간격

/** 202612191628 → 2026.12.19 16:28 */
function verLabel(v: string) {
  const m = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})$/.exec(v);
  return m ? `${m[1]}.${m[2]}.${m[3]} ${m[4]}:${m[5]}` : v;
}

function UpdateBanner() {
  const [state, setState] = useState<{ kind: "new"; ver: string } | { kind: "done" } | null>(null);

  // 새 버전으로 바뀐 뒤 처음 열었을 때 '업데이트 완료'
  useEffect(() => {
    if (APP_VER === "dev") return;
    try {
      const prev = localStorage.getItem(UPD_SEEN_KEY);
      // 기록이 없으면 예전부터 쓰던 사람(다른 저장값이 있음)만
      const used = Object.keys(localStorage).some((k) => k.startsWith("btcw-") && k !== UPD_SEEN_KEY);
      localStorage.setItem(UPD_SEEN_KEY, APP_VER);
      if (prev ? prev !== APP_VER : used) {
        setState({ kind: "done" });
        const id = setTimeout(() => setState((s) => (s?.kind === "done" ? null : s)), 7000);
        return () => clearTimeout(id);
      }
    } catch {
      /* 저장소를 못 쓰면 생략 */
    }
  }, []);

  useEffect(() => {
    if (APP_VER === "dev") return;
    let busy = false;
    let at = 0;
    const check = async () => {
      if (busy) return;
      busy = true;
      at = Date.now();
      try {
        const r = await fetch(`./version.json?t=${Date.now()}`, { cache: "no-store" });
        if (!r.ok) return;
        const { ver } = (await r.json()) as { ver?: string };
        if (!ver || ver === APP_VER || ver < APP_VER) return;
        let closed = false;
        try {
          closed = sessionStorage.getItem(UPD_DISMISS_KEY) === ver;
        } catch {
          /* 무시 */
        }
        if (!closed) setState({ kind: "new", ver });
      } catch {
        /* 다음에 다시 */
      } finally {
        busy = false;
      }
    };
    const first = setTimeout(check, 1500);
    const id = setInterval(check, UPD_EVERY);
    const onVis = () => {
      if (!document.hidden && Date.now() - at > UPD_MIN) check();
    };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("focus", onVis);
    return () => {
      clearTimeout(first);
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("focus", onVis);
    };
  }, []);

  const apply = (ver: string) => {
    // 캐시를 우회해 최신 파일을 받도록 주소에 버전을 붙여 새로고침
    location.replace(`${location.pathname}?v=${encodeURIComponent(ver)}${location.hash}`);
  };
  const close = () => {
    if (state?.kind === "new") {
      try {
        sessionStorage.setItem(UPD_DISMISS_KEY, state.ver);
      } catch {
        /* 무시 */
      }
    }
    setState(null);
  };

  const isNew = state?.kind === "new";
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-3 pt-[max(10px,env(safe-area-inset-top))]">
      <AnimatePresence>
        {state && (
          <motion.div
            animate={{ opacity: 1, y: 0, scale: 1 }}
            aria-live="polite"
            className="pointer-events-auto flex w-full max-w-md items-center gap-2.5 rounded-2xl border py-2 pr-2 pl-3.5 shadow-[0_12px_32px_-12px_rgba(0,0,0,0.7)] backdrop-blur-md"
            exit={{ opacity: 0, y: -16, scale: 0.97 }}
            initial={{ opacity: 0, y: -24, scale: 0.97 }}
            key={state.kind}
            role="status"
            style={
              isNew
                ? { background: "rgba(247,147,26,0.16)", borderColor: "rgba(247,147,26,0.35)" }
                : { background: "rgba(34,197,94,0.16)", borderColor: "rgba(34,197,94,0.35)" }
            }
            transition={SPRING}
          >
            <span aria-hidden="true" className="text-[14px]">
              {isNew ? "✨" : "✅"}
            </span>
            <div className="flex min-w-0 flex-1 items-baseline gap-1.5">
              <b className="truncate text-[13.5px] text-white">{isNew ? "새 버전이 나왔어요" : "업데이트 완료! 최신 버전이에요"}</b>
              <span className="hidden whitespace-nowrap text-[11px] text-white/50 tabular-nums min-[400px]:inline">
                v{verLabel(isNew ? state.ver : APP_VER)}
              </span>
            </div>
            {isNew && (
              <motion.button
                className="shrink-0 whitespace-nowrap rounded-xl bg-[#f7931a] px-3 py-1.5 font-bold text-[12.5px] text-[#1a1206]"
                onClick={() => apply(state.ver)}
                type="button"
                whileTap={{ scale: 0.95 }}
              >
                지금 업데이트
              </motion.button>
            )}
            <button
              aria-label="업데이트 알림 닫기"
              className="grid size-7 shrink-0 place-items-center rounded-lg text-[16px] text-white/50 active:bg-white/10"
              onClick={close}
              title="닫기"
              type="button"
            >
              ×
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ---------- 섹션 바로 가기 ---------- */
const NAV = [
  { id: "sec-forecast", label: "예측" },
  { id: "sec-dow", label: "요일별" },
  { id: "sec-heat", label: "날짜별" },
  { id: "sec-vol", label: "변동성" },
  { id: "sec-hour", label: "시간대" },
  { id: "sec-cmp", label: "비교" },
  { id: "sec-flow", label: "흐름" },
  { id: "sec-wk", label: "평일·주말" },
] as const;

function JumpNav() {
  const [active, setActive] = useState<string>(NAV[0].id);
  const [stuck, setStuck] = useState(false);
  const bar = useRef<HTMLDivElement>(null);
  const sentinel = useRef<HTMLDivElement>(null);
  const jumping = useRef(0);

  useEffect(() => {
    const onScroll = () => {
      if (Date.now() < jumping.current) return;
      let cur: string = NAV[0].id;
      for (const n of NAV) {
        const el = document.getElementById(n.id);
        if (el && el.getBoundingClientRect().top <= 90) cur = n.id;
      }
      // 맨 아래에 닿으면 마지막 칸
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) cur = NAV.at(-1)!.id;
      setActive(cur);
      setStuck((sentinel.current?.getBoundingClientRect().top ?? 1) < 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  // 지금 칸이 칩 줄 밖에 있으면 보이게 옆으로 민다
  useEffect(() => {
    const b = bar.current;
    const chip = b?.querySelector<HTMLElement>(`[data-id="${active}"]`);
    if (!b || !chip) return;
    const l = chip.offsetLeft - 12;
    const r = chip.offsetLeft + chip.offsetWidth + 12;
    if (l < b.scrollLeft) b.scrollTo({ left: l, behavior: "smooth" });
    else if (r > b.scrollLeft + b.clientWidth) b.scrollTo({ left: r - b.clientWidth, behavior: "smooth" });
  }, [active]);

  const go = (id: string) => {
    setActive(id);
    jumping.current = Date.now() + 900;
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <>
      <div ref={sentinel} />
      <nav
        aria-label="섹션 바로 가기"
        className={`-mx-4 sticky top-0 z-40 mb-4 px-4 py-2 transition-[background-color,box-shadow] duration-200 sm:-mx-6 sm:px-6 ${
          stuck ? "bg-[#0e1014]/85 shadow-[0_8px_20px_-14px_rgba(0,0,0,0.9)] backdrop-blur-md" : ""
        }`}
      >
        <LayoutGroup id="jump-nav">
          <div className="no-scrollbar flex gap-1 overflow-x-auto" ref={bar}>
            {NAV.map((n) => {
              const on = active === n.id;
              return (
                <button
                  aria-current={on ? "true" : undefined}
                  className={`relative shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 font-semibold text-[13px] transition-colors ${
                    on ? "text-[#1a1206]" : "text-white/55 hover:text-white/85"
                  }`}
                  data-id={n.id}
                  key={n.id}
                  onClick={() => go(n.id)}
                  type="button"
                >
                  {on && (
                    <motion.span
                      className="absolute inset-0 rounded-full bg-[#f7931a]"
                      layoutId="jump-pill"
                      transition={SPRING}
                    />
                  )}
                  {!on && <span className="absolute inset-0 rounded-full bg-white/[0.05]" />}
                  <span className="relative">{n.label}</span>
                </button>
              );
            })}
          </div>
        </LayoutGroup>
      </nav>
    </>
  );
}

function agoText(ms: number) {
  const m = Math.floor(ms / 60_000);
  if (m < 1) return "방금";
  if (m < 60) return `${m}분 전`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}시간 전`;
  return `${Math.floor(h / 24)}일 전`;
}

function App() {
  const [all, setAll] = useState<Day[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [info, setInfo] = useState<{ at: number; stale: boolean } | null>(null);
  const [nowTick, setNowTick] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNowTick(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);
  // 화면마다 기간을 따로 고른다
  const [dowPeriod, setDowPeriod] = usePref<PeriodId>("dowPeriod", "1y", oneOf(PERIODS));
  const [heatPeriod, setHeatPeriod] = usePref<PeriodId>("heatPeriod", "1y", oneOf(PERIODS));
  const [flowPeriod, setFlowPeriod] = usePref<PeriodId>("flowPeriod", "1w", oneOf(PERIODS));
  const [wkPeriod, setWkPeriod] = usePref<PeriodId>("wkPeriod", "1y", oneOf(PERIODS));
  const [metric, setMetric] = usePref<MetricId>("metric", "win", oneOf(METRICS));
  const [intensity, setIntensity] = usePref("heatIntensity", true, isBool);
  const [volPeriod, setVolPeriod] = usePref<PeriodId>("volPeriod", "1y", oneOf(PERIODS));
  const [volMetric, setVolMetric] = usePref<VolMetric>("volMetric", "move", oneOf(VOL_METRICS));
  const [cmpA, setCmpA] = usePref<PeriodId>("cmpA", "1y", oneOf(PERIODS));
  const [cmpB, setCmpB] = usePref<PeriodId>("cmpB", "all", oneOf(PERIODS));
  const [cmpMetric, setCmpMetric] = usePref<CmpMetric>("cmpMetric", "win", oneOf(CMP_METRICS));

  const refresh = useCallback(async (force = false) => {
    setLoading(true);
    try {
      const r = await loadDays(force);
      setAll(r.days);
      setInfo({ at: r.at, stale: r.stale });
      setNowTick(Date.now());
      setError(null);
    } catch {
      // 화면에 이미 데이터가 있으면 그대로 두고 '예전 데이터'로 표시
      setInfo((o) => (o ? { ...o, stale: true } : o));
      setError("바이낸스에서 가격을 받아오지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const update = () => {
      refresh(true);
      refreshHours().catch(() => {
        /* 다음에 다시 */
      });
    };
    const id = setInterval(update, 5 * 60_000);
    // 휴대폰에서 다른 앱 갔다가 돌아오면 바로 새로 받는다
    let hiddenAt = 0;
    const onVis = () => {
      if (document.hidden) hiddenAt = Date.now();
      else if (hiddenAt && Date.now() - hiddenAt > 60_000) update();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [refresh]);

  const done = useMemo(() => (all ?? []).filter((d) => d.done), [all]);
  const dowDays = useMemo(() => pickPeriod(done, dowPeriod), [done, dowPeriod]);
  const stats = useMemo(() => statsByDow(dowDays), [dowDays]);
  const heatDays = useMemo(() => pickPeriod(done, heatPeriod), [done, heatPeriod]);
  const wkDays = useMemo(() => pickPeriod(done, wkPeriod), [done, wkPeriod]);
  const volDays = useMemo(() => pickPeriod(done, volPeriod), [done, volPeriod]);
  const volStats = useMemo(() => statsByDow(volDays), [volDays]);
  const cmpAStats = useMemo(() => statsByDow(pickPeriod(done, cmpA)), [done, cmpA]);
  const cmpBStats = useMemo(() => statsByDow(pickPeriod(done, cmpB)), [done, cmpB]);
  const periodLabel = (id: PeriodId) => PERIODS.find((p) => p.id === id)?.label ?? "";
  /** 흐름 칸에는 진행 중인 오늘도 넣는다 */
  const flowDays = useMemo(() => {
    const live = all?.filter((d) => !d.done) ?? [];
    return [...pickPeriod(done, flowPeriod), ...live];
  }, [done, flowPeriod, all]);
  const last = all?.at(-1);

  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 pb-16 sm:px-6">
      <UpdateBanner />
      <header className="mb-5 flex items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-[13px] text-white/45">
            <span className="inline-block size-2 rounded-full bg-[#f7931a]" />
            바이낸스 현물 · BTC/USDT
          </div>
          <h1 className="mt-1.5 font-bold text-[26px] text-white sm:text-[30px]">
            비트코인 요일별 등락
          </h1>
          {last && (
            <div className="mt-2 flex flex-wrap items-baseline gap-x-2.5 tabular-nums">
              <span className="font-semibold text-[20px] text-white">${usd(last.close)}</span>
              <span className="font-semibold text-[14px]" style={{ color: toneOf(last.ret) }}>
                오늘 {pct(last.ret)}
              </span>
              <span className="text-[12px] text-white/35">오전 9시 이후</span>
              {info && (
                <span className="text-[12px] text-white/35">
                  · {info.stale ? "⚠ " : ""}
                  {agoText(nowTick - info.at)} 받음
                </span>
              )}
            </div>
          )}
        </div>
        <motion.button
          aria-label="새로고침"
          className="grid size-9 shrink-0 place-items-center rounded-full bg-white/[0.06] text-white/70 hover:text-white"
          onClick={() => {
            refresh(true);
            refreshHours().catch(() => {
              /* 다음에 다시 */
            });
          }}
          type="button"
          whileTap={{ scale: 0.9 }}
        >
          <motion.svg
            animate={{ rotate: loading ? 360 : 0 }}
            fill="none"
            height="16"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="2"
            transition={loading ? { repeat: Number.POSITIVE_INFINITY, duration: 0.9, ease: "linear" } : { duration: 0 }}
            viewBox="0 0 24 24"
            width="16"
          >
            <path d="M21 12a9 9 0 1 1-2.64-6.36" />
            <path d="M21 3v6h-6" />
          </motion.svg>
        </motion.button>
      </header>

      <AnimatePresence>
        {info?.stale && all && (
          <motion.div
            animate={{ opacity: 1, height: "auto" }}
            className="overflow-hidden"
            exit={{ opacity: 0, height: 0 }}
            initial={{ opacity: 0, height: 0 }}
          >
            <div className="mb-4 flex items-center gap-3 rounded-2xl bg-[#f7931a]/12 px-4 py-3 text-[13.5px] text-[#ffc98a]">
              <span className="flex-1">
                새 가격을 받지 못해서 <b>{agoText(nowTick - info.at)}</b> 데이터를 보여주고 있어요.
              </span>
              <motion.button
                className="shrink-0 rounded-xl bg-[#f7931a] px-3 py-1.5 font-bold text-[12.5px] text-[#1a1206]"
                onClick={() => {
                  refresh(true);
                  refreshHours().catch(() => {
                    /* 다음에 다시 */
                  });
                }}
                type="button"
                whileTap={{ scale: 0.95 }}
              >
                다시 시도
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {error && !all && (
          <motion.div
            animate={{ opacity: 1, height: "auto" }}
            className="mb-4 rounded-2xl bg-[#3182f6]/15 px-4 py-3 text-[14px] text-[#9cc3ff]"
            exit={{ opacity: 0, height: 0 }}
            initial={{ opacity: 0, height: 0 }}
          >
            {error}
          </motion.div>
        )}
      </AnimatePresence>

      {!all ? (
        <div className="grid h-72 place-items-center text-white/45">
          {error ? "" : "가격을 불러오는 중이에요…"}
        </div>
      ) : (
        <div className="space-y-4">
          <JumpNav />
          <Forecast all={all} />

          <Panel
            right={<PeriodPicker id="p-dow" onChange={setDowPeriod} value={dowPeriod} />}
            sub={`${rangeText(dowDays)} · 하루 = 오전 9시 ~ 다음 날 오전 9시`}
            id="sec-dow"
            title="요일별"
          >
            <SampleNote n={minN(stats)} />
            <DowCards period={dowPeriod} stats={stats} />
            <div className="mt-6 mb-1 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[13px] text-white/45">
                평균은 하루 폭등·폭락에 크게 흔들려요. 상승 확률과 중간값을 먼저 보세요.
              </p>
              <Segmented id="metric" items={METRICS} onChange={setMetric} value={metric} />
            </div>
            <DowBars metric={metric} stats={stats} />
          </Panel>

          <Panel
            delay={0.05}
            right={<PeriodPicker id="p-heat" onChange={setHeatPeriod} value={heatPeriod} />}
            sub={rangeText(heatDays)}
            subRight={<OnOff id="heat" label="색 강도" on={intensity} onChange={setIntensity} />}
            id="sec-heat"
            title="날짜별"
          >
            <p className="-mt-1 mb-3 text-[12.5px] text-white/40">
              {intensity
                ? "빨강은 오른 날, 파랑은 내린 날이에요. 진할수록 많이 움직였어요."
                : "빨강은 오른 날, 파랑은 내린 날이에요."}
            </p>
            <Heatmap days={heatDays} intensity={intensity} />
          </Panel>

          <Panel
            delay={0.05}
            right={<PeriodPicker id="p-vol" onChange={setVolPeriod} value={volPeriod} />}
            sub={`${rangeText(volDays)} · 오르내림과 상관없이 얼마나 출렁였나`}
            id="sec-vol"
            title="변동성"
          >
            <div className="mb-3">
              <Segmented id="m-vol" items={VOL_METRICS} onChange={setVolMetric} value={volMetric} />
            </div>
            <SampleNote n={minN(volStats)} />
            <Volatility metric={volMetric} stats={volStats} />
          </Panel>

          <HourHeatmap />

          <Panel
            delay={0.05}
            sub="두 기간의 요일 패턴을 나란히 놓고 달라졌는지 봐요"
            id="sec-cmp"
            title="두 기간 비교"
          >
            <div className="mb-4 flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="w-5 font-bold text-[13px]" style={{ color: A_COLOR }}>A</span>
                <PeriodPicker id="p-cmp-a" onChange={setCmpA} value={cmpA} />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="w-5 font-bold text-[13px]" style={{ color: B_COLOR }}>B</span>
                <PeriodPicker id="p-cmp-b" onChange={setCmpB} value={cmpB} />
              </div>
              <div className="mt-1">
                <Segmented id="m-cmp" items={CMP_METRICS} onChange={setCmpMetric} value={cmpMetric} />
              </div>
            </div>
            <SampleNote
              n={Math.min(minN(cmpAStats), minN(cmpBStats))}
              text={`${minN(cmpAStats) <= minN(cmpBStats) ? `A(${periodLabel(cmpA)})` : `B(${periodLabel(cmpB)})`}는 요일마다 ${Math.min(minN(cmpAStats), minN(cmpBStats))}번뿐이라`}
            />
            <Compare
              a={cmpAStats}
              aLabel={periodLabel(cmpA)}
              b={cmpBStats}
              bLabel={periodLabel(cmpB)}
              metric={cmpMetric}
            />
          </Panel>

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel
              delay={0.1}
              right={<PeriodPicker id="p-flow" onChange={setFlowPeriod} value={flowPeriod} />}
              sub={
                flowPeriod === "1w"
                  ? "월요일 오전 9시부터 지금까지"
                  : flowPeriod === "1m"
                    ? "주별 등락 (월요일 시가 → 일요일 종가)"
                    : flowPeriod === "all"
                      ? "연도별 등락"
                      : "월별 등락"
              }
              id="sec-flow"
              title={flowPeriod === "1w" ? "이번 주" : "기간 흐름"}
            >
              {flowPeriod === "1w" ? (
                <ThisWeek all={all} />
              ) : (
                <PeriodFlow days={flowDays} period={flowPeriod} />
              )}
            </Panel>
            <Panel
              delay={0.15}
              right={<PeriodPicker id="p-wk" onChange={setWkPeriod} value={wkPeriod} />}
              sub={rangeText(wkDays)}
              id="sec-wk"
              title="평일 vs 주말"
            >
              <SampleNote
                n={wkDays.filter((d) => d.dow === 0 || d.dow === 6).length}
                text={`주말이 ${wkDays.filter((d) => d.dow === 0 || d.dow === 6).length}일뿐이라`}
              />
              <WeekendCompare days={wkDays} />
            </Panel>
          </div>

          <p className="px-1 pt-2 text-[12px] text-white/35 leading-relaxed">
            바이낸스 현물 BTC/USDT 일봉을 씁니다. 등락률은 그날 시가 대비 종가예요. 진행 중인 오늘은
            통계에서 빠집니다. 지난 요일 패턴이 앞으로도 이어진다는 보장은 없으니 투자 판단은 스스로
            해주세요.
          </p>
        </div>
      )}
    </div>
  );
}

const root = document.getElementById("app");
if (root) {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
}
