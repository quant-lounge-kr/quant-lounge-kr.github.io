// 90% 가격 범위: "앞으로 H시간 뒤 가격이 이 범위 안에 있을 확률 90%".
// 요즘 출렁임(지수가중 변동성) × 과거에 90%가 들어왔던 배수(k)로 범위를 만든다.
import type { Hour } from "./data";

export const RANGE_HS = [1, 4, 24] as const;
const LAMBDA = 1 - 2 / 49; // 최근 48시간 쪽에 무게
const COVER = 0.9;
const TEST_DAYS = 90;

export interface RangeRow {
  h: number;
  lo: number;
  hi: number;
  /** ± 폭 (%) */
  pct: number;
  /** 최근 90일 검증: 범위 안에 든 횟수 / 전체 */
  n: number;
  inside: number;
  /** 최근 결과 (오래된 → 최신), true = 범위 안 */
  recent: boolean[];
}

function quantile(a: number[], q: number) {
  const s = [...a].sort((x, y) => x - y);
  return s[Math.min(s.length - 1, Math.floor(q * s.length))];
}

export function runRange(hours: Hour[], price: number): RangeRow[] {
  const lr = hours.map((h) => Math.log(1 + h.ret / 100));
  // σ_i: i 시간 봉이 끝난 시점에 아는 1시간 변동성
  const sig: number[] = [];
  let v = 0;
  lr.forEach((r, i) => {
    v = i === 0 ? r * r : LAMBDA * v + (1 - LAMBDA) * r * r;
    sig.push(Math.sqrt(v));
  });
  const cum = [0];
  for (const r of lr) cum.push(cum[cum.length - 1] + r);
  const WARM = 200;
  const n = lr.length;
  const testFrom = n - TEST_DAYS * 24;
  return RANGE_HS.map((H) => {
    const zs = (from: number, to: number, step = 1) => {
      const out: { i: number; z: number }[] = [];
      for (let i = from; i + H < to; i += step) {
        if (i < WARM || sig[i] <= 0) continue;
        out.push({ i, z: (cum[i + 1 + H] - cum[i + 1]) / (sig[i] * Math.sqrt(H)) });
      }
      return out;
    };
    // 검증: 검증 기간 이전으로만 k를 정하고, 검증 기간은 겹치지 않게 H칸씩
    const kTest = quantile(zs(0, testFrom).map((x) => Math.abs(x.z)), COVER);
    const test = zs(testFrom, n, H);
    const res = test.map((x) => Math.abs(x.z) <= kTest);
    // 지금 쓸 k: 전체 기록
    const k = quantile(zs(0, n).map((x) => Math.abs(x.z)), COVER);
    const w = k * sig[n - 1] * Math.sqrt(H);
    return {
      h: H,
      lo: price * Math.exp(-w),
      hi: price * Math.exp(w),
      pct: (Math.exp(w) - 1) * 100,
      n: res.length,
      inside: res.filter(Boolean).length,
      recent: res.slice(-12),
    };
  });
}
