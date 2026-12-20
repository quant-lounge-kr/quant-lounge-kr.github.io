// 화면에 실제로 보여줬던 예측을 이 기기에 기록한다.
// "다시 계산한 과거"와 달리, 모델을 고쳐도 바뀌지 않는 진짜 기록.
const KEY = "btcw-shown-v1";
const KEEP_MS = 100 * 24 * 3_600_000;

/** [기본, 보정, 적중예상 기본, 적중예상 보정] */
export type ShownRec = [number, number, number | null, number | null];
export type Shown = Record<string, ShownRec>;

export const shownKey = (unit: string, t: number) => `${unit}:${t}`;

function load(): Shown {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Shown) : {};
  } catch {
    return {};
  }
}

const r4 = (x: number | null | undefined) => (x == null || !Number.isFinite(x) ? null : Math.round(x * 10000) / 10000);

/** 처음 보여준 값만 남긴다 (나중에 덮어쓰지 않음). 바뀐 전체 기록을 돌려준다 */
export function recordShown(
  entries: { unit: string; t: number; pb: number; pc: number; ehB?: number | null; ehC?: number | null }[],
  now: number
): Shown {
  const all = load();
  let changed = false;
  for (const e of entries) {
    const k = shownKey(e.unit, e.t);
    if (all[k] || !Number.isFinite(e.pb)) continue;
    all[k] = [r4(e.pb) ?? 0.5, r4(e.pc) ?? r4(e.pb) ?? 0.5, r4(e.ehB), r4(e.ehC)];
    changed = true;
  }
  for (const k of Object.keys(all)) {
    const t = Number(k.slice(k.indexOf(":") + 1));
    if (!Number.isFinite(t) || t < now - KEEP_MS) {
      delete all[k];
      changed = true;
    }
  }
  if (changed) {
    try {
      localStorage.setItem(KEY, JSON.stringify(all));
    } catch {
      /* 저장 공간이 없으면 기록만 건너뜀 */
    }
  }
  return all;
}
