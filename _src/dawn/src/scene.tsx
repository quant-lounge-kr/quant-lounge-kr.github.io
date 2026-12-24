import { memo, useMemo } from "react";
import { rng } from "./world";

const SKY: Record<string, [string, string, string]> = {
  winter: ["#1b2350", "#5a5f9a", "#f3b69b"], spring: ["#27336b", "#8f7fb5", "#ffc7b5"],
  summer: ["#173a6a", "#4f8fb8", "#ffd9a0"], fall: ["#2a2450", "#a05f78", "#ffb066"],
};
export const seasonOf = (m: number) => (m <= 2 || m === 12 ? "winter" : m <= 5 ? "spring" : m <= 8 ? "summer" : "fall");

export function Vehicle({ id }: { id: string }) {
  const W = ({ x, r = 9 }: { x: number; r?: number }) => <g><circle cx={x} cy={0} r={r} fill="#14171f" /><circle cx={x} cy={0} r={r * .42} fill="#c9ccd2" /></g>;
  if (id === "bike") return <g>
    <rect x={-34} y={-46} width={26} height={24} rx={2} fill="#c98d4f" /><path d="M-34 -36h26M-21 -46v24" stroke="#ffd23f" strokeWidth={3} />
    <path d="M-26 -6 L-12 -22 L10 -20 L20 -6 M10 -20 L16 -36 L10 -38" stroke="#d92d20" strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M-8 -24 L-2 -46 L12 -34" stroke="#2c3344" strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round" /><circle cx={0} cy={-57} r={8} fill="#ffd23f" /><path d="M2 -57h8v5h-8z" fill="#2c3344" />
    <W x={-26} r={10} /><W x={22} r={10} /></g>;
  const box = id === "van" ? 0 : id === "truck" ? 1 : 2, ev = id === "ev";
  const L = [58, 84, 96][box], H = [34, 44, 54][box], c = ev ? "#e9fff4" : box === 2 ? "#ffffff" : box ? "#e9e4d6" : "#f6f7f9";
  return <g>
    <rect x={-L + 18} y={-H - 6} width={L} height={H} rx={box ? 2 : 7} fill={c} />
    <rect x={-L + 18} y={-H + H * .45 - 6} width={L} height={6} fill={ev ? "#19a974" : "#ffd23f"} />
    {box > 0 && <g transform={`translate(${-L / 2 + 6} ${-H + 8})`}><rect width={16} height={13} fill="#c98d4f" /><path d="M8 0v13" stroke="#8a5a2b" strokeWidth={2} /></g>}
    <path d={`M20 -6 V${-H * .8 - 4} H34 Q40 ${-H * .8 - 4} 44 -22 L50 -18 V-6 Z`} fill={ev ? "#19a974" : box ? "#2c56c9" : c} />
    <path d={`M25 -22 V${-H * .8 + 2} H33 Q37 ${-H * .8 + 2} 39 -22 Z`} fill="#9fd0ea" />
    <rect x={46} y={-15} width={5} height={6} rx={2} fill="#ffe98a" />
    <W x={-L + 36} /><W x={34} />{box === 2 && <W x={-L + 56} />}</g>;
}

export const Scene = memo(function Scene({ year, month, ride, tier, snow }: { year: number; month: number; ride: string; tier: number; snow?: boolean }) {
  const s = seasonOf(month), sky = SKY[s];
  const far = useMemo(() => { const r = rng(77), h = Math.min(1, (year - 1998) / 26); return Array.from({ length: 17 }, (_, i) => ({ x: i * 25 - 8, w: 20 + r() * 12, h: 28 + r() * 34 + h * r() * 62 })); }, [year]);
  const near = useMemo(() => { const r = rng(12), h = Math.min(1, (year - 1998) / 26); return Array.from({ length: 8 }, (_, i) => { const w = 38 + r() * 14, H = 34 + r() * 26 + h * r() * 40; return { x: i * 54 - 14, w, h: H, win: Array.from({ length: Math.floor(H / 13) * 3 }, () => r() > .52) }; }); }, [year]);
  const flakes = useMemo(() => { const r = rng(5); return Array.from({ length: 26 }, () => ({ x: r() * 390, d: 4 + r() * 5, o: -r() * 9, s: 1 + r() * 2 })); }, []);
  const home = [["#9a8f84", 30], ["#b9a58e", 46], ["#c0704a", 58], ["#e8ecf2", 92], ["#d9c9a3", 112]][tier] as [string, number];
  return <svg viewBox="0 34 390 178" className="block w-full" role="img" aria-label={`${year}년 ${month}월 새벽 동네`}>
    <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={sky[0]} /><stop offset=".6" stopColor={sky[1]} /><stop offset="1" stopColor={sky[2]} /></linearGradient>
      <radialGradient id="sun"><stop offset="0" stopColor="#fff3c9" /><stop offset=".35" stopColor="#ffd98a" stopOpacity=".75" /><stop offset="1" stopColor="#ffd98a" stopOpacity="0" /></radialGradient></defs>
    <rect width="390" height="212" fill="url(#sky)" />
    {flakes.slice(0, 12).map((f, i) => <circle key={i} cx={f.x} cy={8 + i * 5} r={.9} fill="#fff" opacity={.65} />)}
    <circle cx={292} cy={146} r={88} fill="url(#sun)" /><circle cx={292} cy={146} r={17} fill="#fff1c4" />
    <g fill={sky[1]} opacity=".85">{far.map((b, i) => <rect key={i} x={b.x} y={168 - b.h} width={b.w} height={b.h} />)}</g>
    <g>{near.map((b, i) => <g key={i}><rect x={b.x} y={172 - b.h} width={b.w} height={b.h} fill={sky[0]} />
      {b.win.map((on, j) => on && <rect key={j} x={b.x + 7 + (j % 3) * ((b.w - 14) / 3)} y={172 - b.h + 7 + Math.floor(j / 3) * 13} width={5} height={6} fill="#ffd97a" opacity={.85} />)}</g>)}</g>
    <g transform="translate(26 176)"><rect x={0} y={-home[1]} width={tier < 2 ? 62 : 54} height={home[1]} fill={home[0]} />
      {tier <= 2 && <path d={`M-6 ${-home[1]} L${tier < 2 ? 31 : 27} ${-home[1] - 18} L${tier < 2 ? 68 : 60} ${-home[1]}Z`} fill={tier === 2 ? "#7c3b26" : "#5d6570"} />}
      {Array.from({ length: Math.max(1, Math.floor(home[1] / 20)) }, (_, i) => <g key={i}><rect x={9} y={-home[1] + 8 + i * 20} width={13} height={9} fill={i === 0 ? "#ffd23f" : "#56607a"} /><rect x={32} y={-home[1] + 8 + i * 20} width={13} height={9} fill="#56607a" /></g>)}</g>
    <rect y={174} width={390} height={38} fill="#2b2f3c" /><path d="M0 193H390" stroke="#ffd23f" strokeWidth={2.5} strokeDasharray="20 16" opacity=".85" />
    {s === "spring" && <g><rect x={338} y={136} width={5} height={40} fill="#5b4038" /><g fill="#ffc4d2"><circle cx={332} cy={132} r={16} /><circle cx={350} cy={128} r={18} /><circle cx={342} cy={114} r={14} /></g></g>}
    {s === "summer" && <g><rect x={338} y={136} width={5} height={40} fill="#5b4038" /><g fill="#2f7d58"><circle cx={332} cy={132} r={16} /><circle cx={350} cy={128} r={18} /><circle cx={342} cy={114} r={14} /></g></g>}
    {s === "fall" && <g><rect x={338} y={136} width={5} height={40} fill="#5b4038" /><g fill="#e98a2b"><circle cx={332} cy={132} r={16} /><circle cx={350} cy={128} r={18} /><circle cx={342} cy={114} r={14} /></g></g>}
    {s === "winter" && <g stroke="#5b4038" strokeWidth={4} strokeLinecap="round"><path d="M340 176V128M340 148l-13-16M340 142l14-18" /></g>}
    <g transform="translate(196 190)"><path d="M52 -12 L176 -26 V14 L52 -4Z" fill="#ffe98a" opacity=".3" /><g className="veh"><Vehicle id={ride} /></g></g>
    {(snow ?? (s === "winter")) && <g fill="#fff">{flakes.map((f, i) => <circle key={i} className="flake" cx={f.x} cy={-6} r={f.s} style={{ animationDuration: `${f.d}s`, animationDelay: `${f.o}s` }} />)}</g>}
  </svg>;
});
