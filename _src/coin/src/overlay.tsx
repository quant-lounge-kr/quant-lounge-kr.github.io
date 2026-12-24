// 차트 위에 겹쳐 그리는 것: 거래량 막대, 이동평균선, 내 평균 매수가
import { useId } from "react";
import { useChartStable, useYScale } from "@/charts/chart-context";
import type { Candle } from "./market";
import type { Mark } from "./ui";

export const MA = [{ n: 5, key: "m5", color: "var(--ma5)" }, { n: 20, key: "m20", color: "var(--ma20)" }] as const;
export type Row = Candle & { m5?: number; m20?: number };
/** 앞의 n개가 모이기 전에는 선을 그리지 않는다 */
export function withMa(rows: Candle[]): Row[] {
  const out: Row[] = rows.map((r) => ({ ...r }));
  for (const { n, key } of MA) {
    let sum = 0;
    rows.forEach((r, i) => {
      sum += r.close - (i >= n ? rows[i - n].close : 0);
      if (i >= n - 1) out[i][key] = sum / n;
    });
  }
  return out;
}
export function Volume({ rows }: { rows: Row[] }) {
  const { xScale, innerHeight, innerWidth } = useChartStable();
  const max = Math.max(...rows.map((r) => r.vol ?? 0));
  if (!(max > 0)) return null;
  const w = Math.max(1, (innerWidth / rows.length) * 0.66), h = innerHeight * 0.2;
  return (
    <g aria-hidden="true" className="vol">
      {rows.map((r) => {
        const y = ((r.vol ?? 0) / max) * h;
        return <rect key={+r.date} x={xScale(r.date) - w / 2} y={innerHeight - y} width={w} height={y} fill={r.close >= r.open ? "var(--up)" : "var(--down)"} />;
      })}
    </g>
  );
}
export function Lines({ rows, ma, avg, mark }: { rows: Row[]; ma: boolean; avg?: number; mark?: Mark }) {
  const { xScale, innerHeight, innerWidth } = useChartStable();
  const y = useYScale(), id = useId().replace(/:/g, "");
  const at = avg ? y(avg) : -1;
  // 울린 자리. 마지막 봉보다 나중이면 끝에, 잠깐 찍은 값이라 차트 밖이면 가장자리에 붙인다
  const mx = mark && rows.length && mark.at >= +rows[0].date ? Math.min(xScale(new Date(mark.at)), innerWidth) : -1;
  const my = mark ? Math.min(innerHeight - 7, Math.max(7, y(mark.price))) : 0;
  return (
    <g aria-hidden="true" pointerEvents="none">
      <clipPath id={id}><rect width={innerWidth} height={innerHeight} /></clipPath>
      {ma && <g clipPath={`url(#${id})`}>{MA.map(({ key, color }) => {
        const pts = rows.filter((r) => r[key] != null);
        return pts.length > 1 && <polyline key={key} points={pts.map((r) => `${xScale(r.date).toFixed(1)},${y(r[key]!).toFixed(1)}`).join(" ")} fill="none" stroke={color} strokeWidth="1.4" strokeLinejoin="round" />;
      })}</g>}
      {at > 0 && at < innerHeight && (
        <g className="mine">
          <line x1="0" x2={innerWidth} y1={at} y2={at} />
          <text x="4" y={at < 18 ? at + 14 : at - 6}>내 평균</text>
        </g>
      )}
      {mx >= 0 && (
        <g className="rang">
          <line x1={mx} x2={mx} y1="0" y2={innerHeight} />
          <circle cx={mx} cy={my} r="5.5" />
          <text x={mx + (mx > innerWidth / 2 ? -11 : 11)} y={my < 20 ? my + 12 : my + 4} textAnchor={mx > innerWidth / 2 ? "end" : "start"}>울린 자리</text>
        </g>
      )}
    </g>
  );
}
