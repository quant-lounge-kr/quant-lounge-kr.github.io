// 보정 모델: 패턴 예측(기본)이 과거에 어떻게 틀렸는지를 배워서 확률을 고친다.
// 기본 확률 + 최근 흐름 + "요즘 기본 예측이 잘 맞나 / 어느 쪽으로 빗나가나"를 넣은
// 로지스틱 회귀를 한 칸씩 앞으로 가며(그 시점 이전 결과만으로) 학습한다.
// 아무 근거가 없으면 기본 예측을 그대로 쓰도록, 가중치를 '보정 없음' 쪽으로 당긴다.

const logit = (p: number) => Math.log(p / (1 - p));
const sigmoid = (x: number) => 1 / (1 + Math.exp(-x));
const clip = (v: number, a: number) => Math.max(-a, Math.min(a, v));

export interface CorrConfig {
  /** 등락률 크기 기준 (%) */
  scale: number;
  /** 최근 흐름을 볼 칸 수 */
  k: number;
  /** 기본 예측 성적을 볼 칸 수 */
  w: number;
  /** 단위 이름 (설명용) */
  unit: "day" | "hour";
}

export const DAY_CORR: CorrConfig = { scale: 3, k: 7, w: 30, unit: "day" };
export const HOUR_CORR: CorrConfig = { scale: 0.5, k: 6, w: 48, unit: "hour" };

const NAMES = ["기울기", "기본 확률", "직전 등락", "최근 흐름", "최근 적중", "빗나간 방향", "변동성"] as const;
/** '보정 없음' = 기본 확률을 그대로 */
const W0 = [0, 1, 0, 0, 0, 0, 0];
// 학습 세기: 작게 잡아 기본 예측에서 크게 벗어나지 않게 (값을 키우면 과거엔 오히려 나빴음)
export const TUNE = { lr: 0.002, l2: 0.02 };


export interface Contribution {
  key: (typeof NAMES)[number];
  text: string;
  /** 확률에 준 영향 (%p, +면 오를 쪽) */
  pp: number;
}

export interface CorrResult {
  /** series 와 같은 길이. 그 칸을 보정한 확률 (학습 전이면 NaN) */
  hist: number[];
  /** 다음 칸들(futureP)을 보정한 확률 */
  next: number[];
  /** 첫 다음 칸의 보정 이유 */
  why: Contribution[];
}

/** series: 끝난 칸 (오래된 순), p = 그때의 기본 확률(없으면 NaN) */
export function runCorrection(
  series: { p: number; ret: number }[],
  futureP: number[],
  cfg: CorrConfig
): CorrResult {
  const n = series.length;
  const { scale, k, w } = cfg;
  // 누적합으로 창 계산을 빠르게
  const cRet = new Float64Array(n + 1);
  const cAbs = new Float64Array(n + 1);
  const cHit = new Float64Array(n + 1);
  const cUp = new Float64Array(n + 1);
  const cP = new Float64Array(n + 1);
  const cCnt = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) {
    const { p, ret } = series[i];
    const ok = Number.isFinite(p) && ret !== 0;
    cRet[i + 1] = cRet[i] + ret;
    cAbs[i + 1] = cAbs[i] + Math.abs(ret);
    cHit[i + 1] = cHit[i] + (ok && p > 0.5 === ret > 0 ? 1 : 0);
    cUp[i + 1] = cUp[i] + (ok && ret > 0 ? 1 : 0);
    cP[i + 1] = cP[i] + (ok ? p : 0);
    cCnt[i + 1] = cCnt[i] + (ok ? 1 : 0);
  }
  /** i 칸을 예측할 때 쓸 값 (i 이전만) */
  const feats = (i: number, p: number): number[] | null => {
    if (i < Math.max(k, w) || !Number.isFinite(p)) return null;
    const cnt = cCnt[i] - cCnt[i - w];
    if (cnt < w / 2) return null;
    const hit = (cHit[i] - cHit[i - w]) / cnt;
    const up = (cUp[i] - cUp[i - w]) / cnt;
    const meanP = (cP[i] - cP[i - w]) / cnt;
    return [
      1,
      logit(Math.min(0.99, Math.max(0.01, p))),
      clip(series[i - 1].ret / scale, 3),
      clip((cRet[i] - cRet[i - k]) / (scale * Math.sqrt(k)), 3),
      clip((hit - 0.5) * 4, 2),
      clip((up - meanP) * 4, 2),
      clip((cAbs[i] - cAbs[i - k]) / k / scale - 1, 3),
    ];
  };

  const wt = [...W0];
  const pred = (x: number[]) => sigmoid(x.reduce((s, v, j) => s + v * wt[j], 0));
  const hist = new Array<number>(n).fill(Number.NaN);
  let seen = 0;
  for (let i = 0; i < n; i++) {
    const x = feats(i, series[i].p);
    if (!x) continue;
    // 충분히 배우기 전에는 기본 확률 그대로
    hist[i] = seen >= 200 ? pred(x) : series[i].p;
    const ret = series[i].ret;
    if (ret === 0) continue;
    const g = (ret > 0 ? 1 : 0) - pred(x);
    for (let j = 0; j < wt.length; j++) wt[j] += TUNE.lr * (g * x[j] - TUNE.l2 * (wt[j] - W0[j]));
    seen++;
  }

  const next = futureP.map((p) => {
    const x = feats(n, p);
    return x && seen >= 200 ? pred(x) : p;
  });

  let why: Contribution[] = [];
  const x0 = futureP.length ? feats(n, futureP[0]) : null;
  if (x0 && seen >= 200) {
    const base = futureP[0];
    const full = pred(x0);
    why = NAMES.map((key, j) => {
      // 이 항목만 '보정 없음'으로 돌렸을 때와의 차이
      const without = sigmoid(x0.reduce((s, v, m) => s + v * (m === j ? W0[m] : wt[m]), 0));
      const pp = (full - without) * 100;
      return { key, pp, text: describe(key, x0[j], pp, cfg, base) };
    })
      .filter((c) => Math.abs(c.pp) >= 0.1)
      .sort((a, b) => Math.abs(b.pp) - Math.abs(a.pp));
  }
  return { hist, next, why };
}

function describe(key: (typeof NAMES)[number], x: number, pp: number, cfg: CorrConfig, base: number): string {
  const day = cfg.unit === "day";
  const dir = pp > 0 ? "올림" : "내림";
  switch (key) {
    case "기울기":
      return `전체적으로 ${pp > 0 ? "상승" : "하락"} 쪽이 더 많았음`;
    case "기본 확률":
      return Math.abs(base - 0.5) < 0.005
        ? "기본 확률 반영"
        : `기본 확률을 ${(base > 0.5) === pp > 0 ? "더 믿음" : "덜 믿음"}`;
    case "직전 등락":
      return `${day ? "어제" : "직전 1시간"} ${x > 0 ? "상승" : "하락"} 뒤 흐름 → ${dir}`;
    case "최근 흐름":
      return `최근 ${cfg.k}${day ? "일" : "시간"} ${x > 0 ? "상승" : "하락"} 흐름 → ${dir}`;
    case "최근 적중":
      return `요즘 기본 예측이 ${x > 0 ? "잘 맞음" : "자주 틀림"} → ${dir}`;
    case "빗나간 방향":
      return `요즘 실제가 기본 예측보다 ${x > 0 ? "더 오름" : "덜 오름"} → ${dir}`;
    case "변동성":
      return `요즘 ${x > 0 ? "많이" : "적게"} 출렁임 → ${dir}`;
  }
}
