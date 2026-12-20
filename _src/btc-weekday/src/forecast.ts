// 요일 · 날짜(달) · 시간대 과거 통계를 합쳐 "오를 확률"을 계산하고,
// 같은 방법을 과거에 썼다면 얼마나 맞혔는지(검증)도 함께 계산한다.
import { type Contribution, DAY_CORR, HOUR_CORR, runCorrection } from "./correct";
import { type Day, DOW_LABEL, type Hour } from "./data";

const logit = (p: number) => Math.log(p / (1 - p));
const sigmoid = (x: number) => 1 / (1 + Math.exp(-x));
const clamp = (p: number) => Math.min(0.99, Math.max(0.01, p));
/** 표본이 적으면 prior(기준 확률) 쪽으로 끌어당긴다 */
const shrink = (up: number, n: number, prior: number, k: number) =>
  (up + prior * k) / (n + k);

class Counter {
  up = 0;
  n = 0;
  add(isUp: boolean) {
    this.n++;
    if (isUp) this.up++;
  }
}

export interface Factor {
  label: string;
  /** 표본 그대로의 상승 확률 (0~1) */
  raw: number;
  n: number;
}

export interface Prediction {
  /** 합친 상승 확률 (0~1) */
  p: number;
  factors: Factor[];
}

export interface Backtest {
  /** 검증한 개수 */
  n: number;
  /** 맞힌 비율 (0~1) */
  hit: number;
  /** 늘 "오른다"고 했을 때 맞힌 비율 */
  alwaysUp: number;
  /** 확률이 55% 이상 또는 45% 이하로 자신 있을 때만 */
  confident: { n: number; hit: number };
}

const DAY_K = 40; // 일봉: 요일·달 표본 끌어당김 세기
const HOUR_K = 60; // 시간봉: 시간대 전체
const CELL_K = 30; // 시간봉: 요일×시간 칸
const CONFIDENT = 0.05;

/* ------------------------------------------------------------------ */
/* 일봉 모델: 요일 + 달(1~12월)                                        */
/* ------------------------------------------------------------------ */

const MONTH = (d: Date) => d.getMonth();

class DayModel {
  all = new Counter();
  dow = Array.from({ length: 7 }, () => new Counter());
  month = Array.from({ length: 12 }, () => new Counter());

  add(d: Day) {
    if (d.ret === 0) return;
    const up = d.ret > 0;
    this.all.add(up);
    this.dow[d.dow].add(up);
    this.month[MONTH(d.date)].add(up);
  }

  predict(dow: number, month: number): Prediction {
    const base = clamp(shrink(this.all.up, this.all.n, 0.5, 2));
    const cd = this.dow[dow];
    const cm = this.month[month];
    const pd = clamp(shrink(cd.up, cd.n, base, DAY_K));
    const pm = clamp(shrink(cm.up, cm.n, base, DAY_K));
    const p = sigmoid(logit(base) + (logit(pd) - logit(base)) + (logit(pm) - logit(base)));
    return {
      p,
      factors: [
        { label: `${DOW_LABEL[dow]}요일`, raw: cd.n ? cd.up / cd.n : 0.5, n: cd.n },
        { label: `${month + 1}월`, raw: cm.n ? cm.up / cm.n : 0.5, n: cm.n },
        { label: "전체 평균", raw: this.all.n ? this.all.up / this.all.n : 0.5, n: this.all.n },
      ],
    };
  }
}

/* ------------------------------------------------------------------ */
/* 시간봉 모델: 시간대 + 요일×시간대                                   */
/* ------------------------------------------------------------------ */

class HourModel {
  all = new Counter();
  hour = Array.from({ length: 24 }, () => new Counter());
  cell = Array.from({ length: 7 }, () => Array.from({ length: 24 }, () => new Counter()));

  add(h: Hour) {
    if (h.ret === 0) return;
    const up = h.ret > 0;
    this.all.add(up);
    this.hour[h.hour].add(up);
    this.cell[h.dow][h.hour].add(up);
  }

  predict(dow: number, hour: number): Prediction {
    const base = clamp(shrink(this.all.up, this.all.n, 0.5, 2));
    const ch = this.hour[hour];
    const cc = this.cell[dow][hour];
    const ph = clamp(shrink(ch.up, ch.n, base, HOUR_K));
    const p = clamp(shrink(cc.up, cc.n, ph, CELL_K));
    return {
      p,
      factors: [
        { label: `${DOW_LABEL[dow]}요일 ${hour}시`, raw: cc.n ? cc.up / cc.n : 0.5, n: cc.n },
        { label: `${hour}시 (모든 요일)`, raw: ch.n ? ch.up / ch.n : 0.5, n: ch.n },
      ],
    };
  }
}

/* ------------------------------------------------------------------ */
/* 검증: 그날(그 시간) 이전 데이터만으로 예측하고 실제와 비교          */
/* ------------------------------------------------------------------ */

function score(results: { p: number; up: boolean }[]): Backtest {
  const n = results.length;
  const hits = results.filter((r) => r.p > 0.5 === r.up).length;
  const ups = results.filter((r) => r.up).length;
  const conf = results.filter((r) => Math.abs(r.p - 0.5) >= CONFIDENT);
  return {
    n,
    hit: n ? hits / n : 0,
    alwaysUp: n ? ups / n : 0,
    confident: {
      n: conf.length,
      hit: conf.length ? conf.filter((r) => r.p > 0.5 === r.up).length / conf.length : 0,
    },
  };
}

/** 과거 한 칸: 그때(이전 데이터만으로) 낸 예측과 실제 결과 */
export interface PastPoint {
  t: number;
  dow: number;
  /** 시간봉일 때만 */
  hour?: number;
  date?: Date;
  p: number;
  /** 보정한 확률 */
  pc: number;
  ret: number;
  /** 그때 냈던 적중 예상 (시간봉만) */
  ehB?: number;
  ehC?: number;
}

/** 보정 결과 */
export interface Corrected {
  today: number;
  tomorrow: number;
  backtest: Backtest;
  why: Contribution[];
}

export interface DailyResult {
  history: PastPoint[];
  today: Prediction;
  tomorrow: Prediction;
  corr: Corrected;
  todayDow: number;
  tomorrowDow: number;
  backtest: Backtest;
}

/** done: 끝난 일봉(오래된 순). testDays: 마지막 며칠을 검증할지 */
export function runDaily(done: Day[], today: Date, testDays = 365): DailyResult {
  const model = new DayModel();
  // 모든 날의 기본 확률 (그날 이전 데이터만으로)
  const baseP = done.map((d) => {
    const p = model.all.n > 200 ? model.predict(d.dow, MONTH(d.date)).p : Number.NaN;
    model.add(d);
    return p;
  });
  const tmr = new Date(today);
  tmr.setDate(tmr.getDate() + 1);
  const todayPred = model.predict(today.getDay(), MONTH(today));
  const tmrPred = model.predict(tmr.getDay(), MONTH(tmr));
  const corr = runCorrection(
    done.map((d, i) => ({ p: baseP[i], ret: d.ret })),
    [todayPred.p, tmrPred.p],
    DAY_CORR
  );

  const results: { p: number; up: boolean }[] = [];
  const resultsC: { p: number; up: boolean }[] = [];
  const history: PastPoint[] = [];
  const testFrom = done.length - testDays;
  done.forEach((d, i) => {
    const p = baseP[i];
    if (i < testFrom || !Number.isFinite(p)) return;
    const pc = Number.isFinite(corr.hist[i]) ? corr.hist[i] : p;
    history.push({ t: d.t, dow: d.dow, date: d.date, p, pc, ret: d.ret });
    if (d.ret !== 0) {
      results.push({ p, up: d.ret > 0 });
      resultsC.push({ p: pc, up: d.ret > 0 });
    }
  });
  return {
    history,
    today: todayPred,
    tomorrow: tmrPred,
    corr: { today: corr.next[0], tomorrow: corr.next[1], backtest: score(resultsC), why: corr.why },
    todayDow: today.getDay(),
    tomorrowDow: tmr.getDay(),
    backtest: score(results),
  };
}

/* ------------------------------------------------------------------ */
/* 적중 예상: "이 정도 확신으로 말했을 때 과거에 몇 % 맞았나"            */
/* ------------------------------------------------------------------ */

/** 확신도(50%에서 떨어진 정도) 구간 */
export const HIT_BUCKETS = [0, 0.01, 0.02, 0.035, 0.05] as const;
const HIT_K = 40; // 표본이 적으면 50% 쪽으로 당김
const bucketOf = (p: number) => {
  const d = Math.abs(p - 0.5);
  let b = 0;
  for (let i = 0; i < HIT_BUCKETS.length; i++) if (d >= HIT_BUCKETS[i]) b = i;
  return b;
};

export interface HitBucket {
  from: number;
  to: number | null;
  n: number;
  hit: number;
}

/** 한 칸씩 앞으로 가며 쌓는 적중 기록 */
class HitCalib {
  n = HIT_BUCKETS.map(() => 0);
  h = HIT_BUCKETS.map(() => 0);
  /** 이 확률로 예측하면 맞을 확률 (지금까지 기록 기준) */
  expect(p: number) {
    const b = bucketOf(p);
    return { hit: (this.h[b] + 0.5 * HIT_K) / (this.n[b] + HIT_K), n: this.n[b] };
  }
  add(p: number, ret: number) {
    if (ret === 0) return;
    const b = bucketOf(p);
    this.n[b]++;
    if (p > 0.5 === ret > 0) this.h[b]++;
  }
  table(): HitBucket[] {
    return HIT_BUCKETS.map((from, i) => ({
      from,
      to: HIT_BUCKETS[i + 1] ?? null,
      n: this.n[i],
      hit: this.n[i] ? this.h[i] / this.n[i] : 0,
    }));
  }
}

export interface HitExpect {
  /** 맞을 확률 (0~1) */
  hit: number;
  /** 근거가 된 과거 예측 수 */
  n: number;
}

export interface HourlySlot {
  dow: number;
  hour: number;
  live: boolean;
  pred: Prediction;
  /** 보정한 확률 */
  pc: number;
  /** 적중 예상: 기본 / 보정 */
  ehB: HitExpect;
  ehC: HitExpect;
}

export interface HourlyResult {
  history: PastPoint[];
  next: HourlySlot[];
  backtest: Backtest;
  corr: { backtest: Backtest; why: Contribution[] };
  testDays: number;
  /** 확신도 구간별 실제 적중률 (전체 기록) */
  calib: { base: HitBucket[]; corr: HitBucket[] };
}

const HOUR_MS = 3_600_000;
const KST = 9 * HOUR_MS;

/** hours: 끝난 1시간 봉(오래된 순). 지금부터 count시간 예측 */
export function runHourly(hours: Hour[], now: number, count = 6, testDays = 90): HourlyResult {
  const model = new HourModel();
  // 처음 2주는 표본이 너무 적어 기본 확률을 만들지 않는다
  const baseP = hours.map((h) => {
    const p = model.all.n > 24 * 14 ? model.predict(h.dow, h.hour).p : Number.NaN;
    model.add(h);
    return p;
  });
  const start = Math.floor(now / HOUR_MS) * HOUR_MS;
  const slots = Array.from({ length: count }, (_, i) => {
    const k = new Date(start + i * HOUR_MS + KST);
    const dow = k.getUTCDay();
    const hour = k.getUTCHours();
    return { dow, hour, live: i === 0, pred: model.predict(dow, hour) };
  });
  const corr = runCorrection(
    hours.map((h, i) => ({ p: baseP[i], ret: h.ret })),
    slots.map((s) => s.pred.p),
    HOUR_CORR
  );
  // 적중 예상은 그 시점 이전 결과로만 쌓는다
  const calB = new HitCalib();
  const calC = new HitCalib();
  const ehB: number[] = [];
  const ehC: number[] = [];
  hours.forEach((h, i) => {
    const p = baseP[i];
    if (!Number.isFinite(p)) return;
    const pc = Number.isFinite(corr.hist[i]) ? corr.hist[i] : p;
    ehB[i] = calB.expect(p).hit;
    ehC[i] = calC.expect(pc).hit;
    calB.add(p, h.ret);
    calC.add(pc, h.ret);
  });
  const next = slots.map((s, i) => ({
    ...s,
    pc: corr.next[i],
    ehB: calB.expect(s.pred.p),
    ehC: calC.expect(corr.next[i]),
  }));

  const results: { p: number; up: boolean }[] = [];
  const resultsC: { p: number; up: boolean }[] = [];
  const history: PastPoint[] = [];
  const testFrom = now - testDays * 24 * HOUR_MS;
  hours.forEach((h, i) => {
    const p = baseP[i];
    if (h.t < testFrom || !Number.isFinite(p)) return;
    const pc = Number.isFinite(corr.hist[i]) ? corr.hist[i] : p;
    history.push({ t: h.t, dow: h.dow, hour: h.hour, p, pc, ret: h.ret, ehB: ehB[i], ehC: ehC[i] });
    if (h.ret !== 0) {
      results.push({ p, up: h.ret > 0 });
      resultsC.push({ p: pc, up: h.ret > 0 });
    }
  });
  return {
    history,
    next,
    backtest: score(results),
    corr: { backtest: score(resultsC), why: corr.why },
    testDays,
    calib: { base: calB.table(), corr: calC.table() },
  };
}

/* ------------------------------------------------------------------ */
/* 묶음 봉 (4·6·12시간): 1시간 봉을 UTC 기준으로 묶어 같은 방법으로 예측 */
/* ------------------------------------------------------------------ */

export interface BlockLive {
  t: number;
  dow: number;
  hour: number;
  p: number;
  pc: number;
  ehB: number;
  ehC: number;
  /** 지금까지 끝난 1시간 봉으로 본 등락 (아직 없으면 null) */
  ret: number | null;
}

export interface BlockResult {
  history: PastPoint[];
  live: BlockLive;
}

/** hours: 끝난 1시간 봉(오래된 순). size시간씩 묶는다 (24의 약수) */
export function runBlocks(hours: Hour[], now: number, size: number, testDays = 90): BlockResult {
  const span = size * HOUR_MS;
  // 묶음별로 끝난 1시간 봉을 모은다
  const groups = new Map<number, { n: number; g: number }>();
  for (const h of hours) {
    const s = Math.floor(h.t / span) * span;
    const o = groups.get(s) ?? { n: 0, g: 1 };
    o.n++;
    o.g *= 1 + h.ret / 100;
    groups.set(s, o);
  }
  const liveStart = Math.floor(now / span) * span;
  const blocks: Hour[] = [];
  for (const [s, o] of [...groups].sort((a, b) => a[0] - b[0])) {
    if (s >= liveStart || o.n < size) continue; // 덜 끝났거나 빠진 봉이 있는 묶음은 뺀다
    const k = new Date(s + KST);
    blocks.push({ t: s, dow: k.getUTCDay(), hour: k.getUTCHours(), ret: (o.g - 1) * 100 });
  }

  const model = new HourModel();
  const perDay = 24 / size;
  const baseP = blocks.map((b) => {
    const p = model.all.n > perDay * 14 ? model.predict(b.dow, b.hour).p : Number.NaN;
    model.add(b);
    return p;
  });
  const lk = new Date(liveStart + KST);
  const liveDow = lk.getUTCDay();
  const liveHour = lk.getUTCHours();
  const liveP = model.predict(liveDow, liveHour).p;
  const corr = runCorrection(
    blocks.map((b, i) => ({ p: baseP[i], ret: b.ret })),
    [liveP],
    { scale: 0.5 * Math.sqrt(size), k: 6, w: Math.max(30, Math.round(48 / Math.sqrt(size))), unit: "hour" }
  );

  const calB = new HitCalib();
  const calC = new HitCalib();
  const history: PastPoint[] = [];
  const testFrom = now - testDays * 24 * HOUR_MS;
  blocks.forEach((b, i) => {
    const p = baseP[i];
    if (!Number.isFinite(p)) return;
    const pc = Number.isFinite(corr.hist[i]) ? corr.hist[i] : p;
    if (b.t >= testFrom) {
      history.push({ t: b.t, dow: b.dow, hour: b.hour, p, pc, ret: b.ret, ehB: calB.expect(p).hit, ehC: calC.expect(pc).hit });
    }
    calB.add(p, b.ret);
    calC.add(pc, b.ret);
  });
  const lg = groups.get(liveStart);
  const livePc = corr.next[0];
  return {
    history,
    live: {
      t: liveStart,
      dow: liveDow,
      hour: liveHour,
      p: liveP,
      pc: livePc,
      ehB: calB.expect(liveP).hit,
      ehC: calC.expect(livePc).hit,
      ret: lg ? (lg.g - 1) * 100 : null,
    },
  };
}
