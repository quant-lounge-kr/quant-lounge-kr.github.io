import NumberFlow from "@number-flow/react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { StrictMode, useCallback, useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { Bar } from "@/charts/bar";
import { BarChart } from "@/charts/bar-chart";
import { BarXAxis } from "@/charts/bar-x-axis";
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
  type DowStat,
  loadDays,
  statsByDow,
  summarize,
} from "./data";

const UP = "#f04452";
const DOWN = "#3182f6";
const FLAT = "#6b7280";
const EMPTY = -1e9;
const SPRING = { type: "spring", stiffness: 420, damping: 34 } as const;

const PERIODS = [
  { id: "4w", label: "4주", days: 28 },
  { id: "3m", label: "3개월", days: 91 },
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
              className={`relative rounded-full px-3.5 py-1.5 font-medium text-sm transition-colors ${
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
  children,
  delay = 0,
}: {
  title: string;
  sub?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
  delay?: number;
}) {
  return (
    <motion.section
      animate={{ opacity: 1, y: 0 }}
      className="rounded-3xl border border-white/[0.07] bg-[#15181e] p-5 sm:p-6"
      initial={{ opacity: 0, y: 16 }}
      transition={{ ...SPRING, delay }}
    >
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-semibold text-[17px] text-white">{title}</h2>
          {sub && <p className="mt-1 text-[13px] text-white/45">{sub}</p>}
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

function DowCards({ stats, period }: { stats: DowStat[]; period: PeriodId }) {
  const withData = stats.filter((s) => s.n > 0);
  const rank = (s: DowStat) => s.winRate * 1000 + s.mean;
  const best = withData.reduce<DowStat | null>((a, s) => (!a || rank(s) > rank(a) ? s : a), null);
  const worst = withData.reduce<DowStat | null>((a, s) => (!a || rank(s) < rank(a) ? s : a), null);
  const narrow = useNarrow();

  if (narrow) {
    return (
      <div className="rounded-3xl border border-white/[0.07] bg-[#15181e] p-3">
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
                <div className="mt-1.5 font-bold text-[17px] tabular-nums leading-none" style={{ color: tone }}>
                  <NumberFlow format={{ maximumFractionDigits: 0 }} value={s.winRate} />
                  <span className="text-[10px]">%</span>
                </div>
                <div className="mt-1.5 text-[10.5px] tabular-nums" style={{ color: toneOf(s.median) }}>
                  {pct(s.median, 1)}
                </div>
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
            className="relative overflow-hidden rounded-2xl border border-white/[0.07] bg-[#15181e] p-4"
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
            <div className="font-bold text-[28px] tabular-nums leading-tight" style={{ color: tone }}>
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

const HEATMAP_MAX_DAYS = 371;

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

function Heatmap({ days }: { days: Day[] }) {
  const narrow = useNarrow();
  const maxDays = narrow ? 126 : HEATMAP_MAX_DAYS;
  const shown = useMemo(() => days.slice(-maxDays), [days, maxDays]);
  const columns = useMemo(() => buildColumns(shown), [shown]);
  const capped = days.length > maxDays;
  return (
    <>
      <div style={{ maxWidth: columns.length * 30 + 26 }}>
      <HeatmapInteractionProvider>
        <HeatmapInteractionBoundary>
          <HeatmapChart
            className="w-full"
            colorScale={cellColor}
            data={columns}
            gap={narrow ? 2 : 3}
            key={columns.length}
            layout="fluid"
            margin={{ top: 24, right: 2, bottom: 0, left: 24 }}
            weekStartDay={1}
          >
            <HeatmapCells
              colorScale={cellColor}
              cornerRadius={narrow ? 3 : 4}
              inactiveOpacity={0.55}
              inactiveScale={0.92}
            />
            <HeatmapXAxis />
            <HeatmapYAxis tickFilter="all" />
            <HeatmapTooltip
              formatLabel={(count) =>
                count < -1e8 ? "데이터 없음" : `시가 대비 ${pct(count)}`
              }
            />
          </HeatmapChart>
        </HeatmapInteractionBoundary>
      </HeatmapInteractionProvider>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-[12px] text-white/45">
        <div className="flex items-center gap-1.5">
          <span>하락</span>
          {[-4, -2.5, -1, -0.3, 0, 0.3, 1, 2.5, 4].map((v) => (
            <span className="size-3 rounded-[3px]" key={v} style={{ background: cellColor(v) }} />
          ))}
          <span>상승</span>
        </div>
        {capped && <span>최근 {narrow ? "4개월" : "1년"}만 보여요</span>}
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

function App() {
  const [all, setAll] = useState<Day[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [period, setPeriod] = useState<PeriodId>("1y");
  const [metric, setMetric] = useState<MetricId>("win");

  const refresh = useCallback(async (force = false) => {
    setLoading(true);
    try {
      setAll(await loadDays(force));
      setError(null);
    } catch {
      setError("바이낸스에서 가격을 받아오지 못했어요. 잠시 뒤 다시 시도해 주세요.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const id = setInterval(() => refresh(true), 5 * 60_000);
    return () => clearInterval(id);
  }, [refresh]);

  const done = useMemo(() => (all ?? []).filter((d) => d.done), [all]);
  const span = PERIODS.find((p) => p.id === period)?.days ?? 365;
  const picked = useMemo(
    () => (Number.isFinite(span) ? done.slice(-span) : done),
    [done, span]
  );
  const stats = useMemo(() => statsByDow(picked), [picked]);
  const last = all?.at(-1);

  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 pb-16 sm:px-6">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[13px] text-white/45">
            <span className="inline-block size-2 rounded-full bg-[#f7931a]" />
            바이낸스 현물 · BTC/USDT
          </div>
          <h1 className="mt-1.5 font-bold text-[26px] text-white sm:text-[30px]">
            비트코인 요일별 등락
          </h1>
          {last && (
            <div className="mt-2 flex items-baseline gap-2.5 tabular-nums">
              <span className="font-semibold text-[20px] text-white">${usd(last.close)}</span>
              <span className="font-semibold text-[14px]" style={{ color: toneOf(last.ret) }}>
                오늘 {pct(last.ret)}
              </span>
              <span className="text-[12px] text-white/35">오전 9시 이후</span>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Segmented id="period" items={PERIODS} onChange={setPeriod} value={period} />
          <motion.button
            aria-label="새로고침"
            className="grid size-9 place-items-center rounded-full bg-white/[0.06] text-white/70 hover:text-white"
            onClick={() => refresh(true)}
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
        </div>
      </header>

      <AnimatePresence>
        {error && (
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
          <div>
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[12.5px] text-white/45">
              <span>
                {shortDate(picked[0]?.date ?? new Date())} ~ {shortDate(picked.at(-1)?.date ?? new Date())} ·{" "}
                {picked.length.toLocaleString()}일
              </span>
              <span>하루 = 오전 9시 ~ 다음 날 오전 9시</span>
            </div>
            <DowCards period={period} stats={stats} />
          </div>

          <Panel
            delay={0.05}
            sub="칸 하나가 하루예요. 빨강은 오른 날, 파랑은 내린 날이고 진할수록 많이 움직였어요."
            title="날짜별 히트맵"
          >
            <Heatmap days={picked} />
          </Panel>

          <Panel
            delay={0.1}
            right={<Segmented id="metric" items={METRICS} onChange={setMetric} value={metric} />}
            sub="평균은 하루 폭등·폭락에 크게 흔들려요. 상승 확률과 중간값을 먼저 보세요."
            title="요일별 비교"
          >
            <DowBars metric={metric} stats={stats} />
          </Panel>

          <div className="grid gap-4 md:grid-cols-2">
            <Panel delay={0.15} sub="월요일 오전 9시부터 지금까지" title="이번 주">
              <ThisWeek all={all} />
            </Panel>
            <Panel delay={0.2} sub="선택한 기간 기준" title="평일 vs 주말">
              <WeekendCompare days={picked} />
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
