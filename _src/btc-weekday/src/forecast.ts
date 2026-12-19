// 요일 · 날짜(달) · 시간대 과거 통계를 합쳐 "오를 확률"을 계산하고,
// 같은 방법을 과거에 썼다면 얼마나 맞혔는지(검증)도 함께 계산한다.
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
  ret: number;
}

export interface DailyResult {
  history: PastPoint[];
  today: Prediction;
  tomorrow: Prediction;
  todayDow: number;
  tomorrowDow: number;
  backtest: Backtest;
}

/** done: 끝난 일봉(오래된 순). testDays: 마지막 며칠을 검증할지 */
export function runDaily(done: Day[], today: Date, testDays = 365): DailyResult {
  const model = new DayModel();
  const results: { p: number; up: boolean }[] = [];
  const history: PastPoint[] = [];
  const testFrom = done.length - testDays;
  done.forEach((d, i) => {
    if (i >= testFrom && model.all.n > 200) {
      const p = model.predict(d.dow, MONTH(d.date)).p;
      history.push({ t: d.t, dow: d.dow, date: d.date, p, ret: d.ret });
      if (d.ret !== 0) results.push({ p, up: d.ret > 0 });
    }
    model.add(d);
  });
  const tmr = new Date(today);
  tmr.setDate(tmr.getDate() + 1);
  return {
    history,
    today: model.predict(today.getDay(), MONTH(today)),
    tomorrow: model.predict(tmr.getDay(), MONTH(tmr)),
    todayDow: today.getDay(),
    tomorrowDow: tmr.getDay(),
    backtest: score(results),
  };
}

export interface HourlySlot {
  dow: number;
  hour: number;
  live: boolean;
  pred: Prediction;
}

export interface HourlyResult {
  history: PastPoint[];
  next: HourlySlot[];
  backtest: Backtest;
  testDays: number;
}

const HOUR_MS = 3_600_000;
const KST = 9 * HOUR_MS;

/** hours: 끝난 1시간 봉(오래된 순). 지금부터 count시간 예측 */
export function runHourly(hours: Hour[], now: number, count = 6, testDays = 90): HourlyResult {
  const model = new HourModel();
  const results: { p: number; up: boolean }[] = [];
  const history: PastPoint[] = [];
  const testFrom = now - testDays * 24 * HOUR_MS;
  for (const h of hours) {
    if (h.t >= testFrom) {
      const p = model.predict(h.dow, h.hour).p;
      history.push({ t: h.t, dow: h.dow, hour: h.hour, p, ret: h.ret });
      if (h.ret !== 0) results.push({ p, up: h.ret > 0 });
    }
    model.add(h);
  }
  const start = Math.floor(now / HOUR_MS) * HOUR_MS;
  const next = Array.from({ length: count }, (_, i) => {
    const k = new Date(start + i * HOUR_MS + KST);
    const dow = k.getUTCDay();
    const hour = k.getUTCHours();
    return { dow, hour, live: i === 0, pred: model.predict(dow, hour) };
  });
  return { history, next, backtest: score(results), testDays };
}
