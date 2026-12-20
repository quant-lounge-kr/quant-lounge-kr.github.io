// 강한 신호: 비트코인·이더리움·솔라나·BNB 1시간 봉으로 학습한 AI(트리 모델 + 로지스틱 평균)를
// 브라우저에서 그대로 계산한다. 확신이 아주 높을 때(검증 기간 상위 1%)만 "강한 신호"로 본다.
// 모델은 파이썬으로 미리 학습해 signal-model.json 으로 내보낸 것.

export interface SignalModel {
  features: string[];
  trees: { f: number[]; t: number[]; l: number[]; r: number[] }[];
  mean: number[];
  scale: number[];
  coef: number[];
  icpt: number;
  th: number;
  trainEnd: string;
  /** 학습에 쓴 마지막 결과 봉의 시작 (ms). 이보다 뒤 예측만 '실전' */
  dataEnd?: number;
  /** 학습 직전 떼어 둔 기간 성적 */
  valid?: { from: string; to: string; n: number; hit: number; all: number };
}

/** 지난 모델들이 학습 이후 낸 강한 신호 (매달 재학습 때 채점해 쌓음) */
export interface LogEntry {
  t: number;
  p: number;
  ret: number;
  model: string;
}

interface Bars {
  t: number[];
  o: number[];
  h: number[];
  l: number[];
  c: number[];
  v: number[];
  tb: number[];
}

const HOSTS = ["https://data-api.binance.vision", "https://api.binance.com"];
const SYMS = ["BTC", "ETH", "SOL", "BNB"] as const;

async function klines(sym: string): Promise<Bars> {
  let last: unknown;
  for (const h of HOSTS) {
    try {
      const r = await fetch(`${h}/api/v3/klines?symbol=${sym}USDT&interval=1h&limit=1000`, { cache: "no-store" });
      if (!r.ok) throw new Error(String(r.status));
      const rows = ((await r.json()) as unknown[][]).slice(0, -1); // 진행 중인 봉 제외
      const b: Bars = { t: [], o: [], h: [], l: [], c: [], v: [], tb: [] };
      for (const x of rows) {
        b.t.push(Number(x[0]));
        b.o.push(Number(x[1]));
        b.h.push(Number(x[2]));
        b.l.push(Number(x[3]));
        b.c.push(Number(x[4]));
        b.v.push(Number(x[5]));
        b.tb.push(Number(x[9]));
      }
      return b;
    } catch (e) {
      last = e;
    }
  }
  throw last;
}

const NaNs = (n: number) => new Array<number>(n).fill(Number.NaN);
function rollSum(a: number[], k: number) {
  const out = NaNs(a.length);
  let s = 0;
  let bad = 0;
  for (let i = 0; i < a.length; i++) {
    if (Number.isFinite(a[i])) s += a[i];
    else bad++;
    if (i >= k) {
      if (Number.isFinite(a[i - k])) s -= a[i - k];
      else bad--;
    }
    if (i >= k - 1 && bad === 0) out[i] = s;
  }
  return out;
}
function rollMean(a: number[], k: number) {
  return rollSum(a, k).map((s) => s / k);
}
/** 표본 표준편차 (pandas 기본과 같음) */
function rollStd(a: number[], k: number) {
  const out = NaNs(a.length);
  for (let i = k - 1; i < a.length; i++) {
    let s = 0;
    let ok = true;
    for (let j = i - k + 1; j <= i; j++) {
      if (!Number.isFinite(a[j])) {
        ok = false;
        break;
      }
      s += a[j];
    }
    if (!ok) continue;
    const m = s / k;
    let q = 0;
    for (let j = i - k + 1; j <= i; j++) q += (a[j] - m) ** 2;
    out[i] = Math.sqrt(q / (k - 1));
  }
  return out;
}
function rollExt(a: number[], k: number, max: boolean) {
  const out = NaNs(a.length);
  for (let i = k - 1; i < a.length; i++) {
    let m = a[i];
    for (let j = i - k + 1; j < i; j++) m = max ? Math.max(m, a[j]) : Math.min(m, a[j]);
    out[i] = m;
  }
  return out;
}

function symFeats(b: Bars, p: string): Record<string, number[]> {
  const n = b.c.length;
  const lc = b.c.map(Math.log);
  const lr = lc.map((x, i) => (i ? x - lc[i - 1] : Number.NaN));
  const F: Record<string, number[]> = {};
  for (const k of [1, 2, 4, 8, 24, 72, 168]) F[`${p}r${k}`] = lc.map((x, i) => (i >= k ? x - lc[i - k] : Number.NaN));
  F[`${p}vol24`] = rollStd(lr, 24);
  F[`${p}vol168`] = rollStd(lr, 168);
  F[`${p}z1`] = lr.map((x, i) => x / F[`${p}vol168`][i]);
  for (const k of [1, 4, 24]) {
    const st = rollSum(b.tb, k);
    const sv = rollSum(b.v, k);
    F[`${p}tbr${k}`] = st.map((x, i) => x / sv[i] - 0.5);
  }
  const lv = b.v.map((x) => Math.log(x + 1));
  const m = rollMean(lv, 168);
  const sd = rollStd(lv, 168);
  F[`${p}vz`] = lv.map((x, i) => (x - m[i]) / sd[i]);
  const hi = rollExt(b.c, 168, true);
  const lo = rollExt(b.c, 168, false);
  F[`${p}hi168`] = lc.map((x, i) => x - Math.log(hi[i]));
  F[`${p}lo168`] = lc.map((x, i) => x - Math.log(lo[i]));
  F[`${p}rng`] = b.c.map((c, i) => (b.h[i] - b.l[i]) / c);
  void n;
  return F;
}

const sigmoid = (x: number) => 1 / (1 + Math.exp(-x));

function predictRow(m: SignalModel, x: number[]) {
  let raw = 0;
  for (const tr of m.trees) {
    let i = 0;
    while (tr.f[i] >= 0) i = x[tr.f[i]] <= tr.t[i] ? tr.l[i] : tr.r[i];
    raw += tr.t[i];
  }
  let z = m.icpt;
  for (let j = 0; j < x.length; j++) z += m.coef[j] * ((x[j] - m.mean[j]) / m.scale[j]);
  return (sigmoid(raw) + sigmoid(z)) / 2;
}

export interface SignalPoint {
  /** 예측한 1시간 봉의 시작 시각 */
  t: number;
  p: number;
  strong: boolean;
  /** 실제 등락(%) — 아직 안 끝났으면 null */
  ret: number | null;
}

export interface SignalResult {
  now: SignalPoint;
  history: SignalPoint[];
  /** 실전 기록: 지난 모델 기록 + 지금 모델이 학습 이후 낸 강한 신호 (결과 나온 것만, 오래된 순) */
  record: { t: number; p: number; ret: number }[];
  th: number;
  trainEnd: string;
  valid?: SignalModel["valid"];
}

export async function loadSignal(): Promise<SignalResult> {
  const [model, log, ...bars] = await Promise.all([
    fetch("./signal-model.json", { cache: "no-cache" }).then((r) => r.json() as Promise<SignalModel>),
    fetch("./signal-log.json", { cache: "no-cache" })
      .then((r) => (r.ok ? (r.json() as Promise<LogEntry[]>) : []))
      .catch(() => [] as LogEntry[]),
    ...SYMS.map((s) => klines(s)),
  ]);
  // 네 코인을 BTC 시각에 맞춘다
  const base = bars[0];
  const aligned = bars.map((b) => {
    const at = new Map(b.t.map((t, i) => [t, i]));
    const pick = (a: number[]) => base.t.map((t) => (at.has(t) ? a[at.get(t) as number] : Number.NaN));
    return { t: base.t, o: pick(b.o), h: pick(b.h), l: pick(b.l), c: pick(b.c), v: pick(b.v), tb: pick(b.tb) } as Bars;
  });
  const F: Record<string, number[]> = {
    ...symFeats(aligned[0], "b_"),
    hour: base.t.map((t) => new Date(t).getUTCHours()),
    dow: base.t.map((t) => (new Date(t).getUTCDay() + 6) % 7),
    ...symFeats(aligned[1], "eth_"),
    ...symFeats(aligned[2], "sol_"),
    ...symFeats(aligned[3], "bnb_"),
  };
  for (const s of ["eth", "sol", "bnb"]) {
    for (const k of [1, 4, 24]) F[`${s}_rel${k}`] = F[`${s}_r${k}`].map((x, i) => x - F[`b_r${k}`][i]);
  }
  const cols = model.features.map((f) => {
    const a = F[f];
    if (!a) throw new Error(`feature ${f}`);
    return a;
  });
  const n = base.t.length;
  const pts: SignalPoint[] = [];
  for (let i = 0; i < n; i++) {
    const x = cols.map((a) => a[i]);
    if (x.some((v) => !Number.isFinite(v))) continue;
    const p = predictRow(model, x);
    const next = i + 1 < n ? (base.c[i + 1] / base.c[i] - 1) * 100 : null;
    // i 시 봉이 끝난 시점에 낸 예측 = 다음 1시간(i+1 봉) 방향
    pts.push({ t: base.t[i] + 3_600_000, p, strong: Math.abs(p - 0.5) >= model.th, ret: next });
  }
  const now = pts[pts.length - 1];
  const history = pts.slice(0, -1);
  const end = model.dataEnd ?? Date.parse(model.trainEnd);
  const seen = new Set(log.map((e) => e.t));
  const live = history
    .filter((h) => h.t > end && h.strong && h.ret != null && !seen.has(h.t))
    .map((h) => ({ t: h.t, p: h.p, ret: h.ret as number }));
  const record = [...log.map((e) => ({ t: e.t, p: e.p, ret: e.ret })), ...live].sort((a, b) => a.t - b.t);
  return { now, history, record, th: model.th, trainEnd: model.trainEnd, valid: model.valid };
}

// 검증용 (테스트에서만 사용)
export const __test = { symFeats, predictRow };
