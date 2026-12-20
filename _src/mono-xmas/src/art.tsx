// 직접 그린 크리스마스 일러스트 (SVG). 캐릭터 '트리몽'은 이 페이지만의 마스코트.
import type { ReactNode } from "react";

export const RED = "#d7263d";
export const GREEN = "#1f7a4d";
export const GOLD = "#e8b64c";
export const SILVER = "#c9d1d9";
export const SNOW = "#ffffff";

function Frame({ bg, children, id }: { bg: [string, string]; children: ReactNode; id: string }) {
  return (
    <svg aria-hidden="true" className="block h-full w-full" preserveAspectRatio="xMidYMid slice" viewBox="0 0 160 100">
      <defs>
        <linearGradient id={`bg-${id}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={bg[0]} />
          <stop offset="1" stopColor={bg[1]} />
        </linearGradient>
      </defs>
      <rect fill={`url(#bg-${id})`} height="100" width="160" />
      {/* 작은 눈 점 */}
      {[12, 34, 58, 92, 118, 146, 24, 76, 132].map((x, i) => (
        <circle cx={x} cy={8 + ((i * 23) % 40)} fill="#fff" key={x} opacity={0.55} r={i % 3 === 0 ? 1.6 : 1} />
      ))}
      {children}
      {/* 눈 쌓인 바닥 */}
      <path d="M0 92 Q40 84 80 90 T160 88 V100 H0Z" fill="#fff" opacity="0.92" />
    </svg>
  );
}

/** 트리몽: 얼굴 있는 작은 트리 */
export function TreeMascot({ size = 52 }: { size?: number }) {
  return (
    <svg aria-label="트리몽" height={size} role="img" viewBox="0 0 64 72" width={size}>
      <path d="M32 4 l3.2 6.6 7.2 1 -5.2 5 1.2 7.2 -6.4-3.4 -6.4 3.4 1.2-7.2 -5.2-5 7.2-1z" fill={GOLD} stroke="#b8862b" strokeWidth="1" />
      <path d="M32 18 L50 40 H42 L56 60 H8 L22 40 H14 Z" fill={GREEN} stroke="#14563a" strokeLinejoin="round" strokeWidth="2" />
      <path d="M17 50 Q32 56 47 46" fill="none" stroke={GOLD} strokeLinecap="round" strokeWidth="2" />
      <circle cx="26" cy="40" fill="#111" r="2" />
      <circle cx="38" cy="40" fill="#111" r="2" />
      <path d="M29 45 Q32 48 35 45" fill="none" stroke="#111" strokeLinecap="round" strokeWidth="1.6" />
      <circle cx="20" cy="55" fill={RED} r="2.4" />
      <circle cx="44" cy="53" fill={SILVER} r="2.4" />
      <circle cx="32" cy="30" fill={RED} r="2" />
      <rect fill="#7a4a2a" height="8" rx="1.5" width="10" x="27" y="60" />
    </svg>
  );
}

export function PartyBg() {
  const lights = Array.from({ length: 14 }, (_, i) => i);
  return (
    <svg aria-hidden="true" className="h-full w-full" preserveAspectRatio="xMidYMin slice" viewBox="0 0 400 800">
      <rect fill="#0d3b28" height="800" width="400" />
      {/* 전구 줄 */}
      <path d="M-10 40 Q100 90 200 40 T410 40" fill="none" stroke="#2a5a40" strokeWidth="3" />
      {lights.map((i) => {
        const x = -10 + i * 31;
        const y = 40 + Math.sin((i / 13) * Math.PI * 2) * -22 + 18;
        return <circle cx={x} cy={y} fill={[RED, GOLD, SNOW, GREEN, SILVER][i % 5]} key={i} r="7" />;
      })}
      {/* 깃발 줄 */}
      <path d="M0 120 Q200 170 400 120" fill="none" stroke={SILVER} strokeWidth="2" />
      {Array.from({ length: 9 }, (_, i) => {
        const x = 20 + i * 44;
        const y = 120 + Math.sin((x / 400) * Math.PI) * 26;
        return <path d={`M${x - 14} ${y} L${x + 14} ${y} L${x} ${y + 30}Z`} fill={[RED, GREEN, GOLD][i % 3]} key={x} />;
      })}
      {/* 큰 트리 */}
      <path d="M200 230 L280 360 H245 L310 470 H90 L155 360 H120 Z" fill={GREEN} />
      <path d="M200 205 l8 16 18 3 -13 12 3 18 -16-9 -16 9 3-18 -13-12 18-3z" fill={GOLD} />
      {[
        [170, 330, RED],
        [228, 352, GOLD],
        [150, 420, SILVER],
        [250, 430, RED],
        [200, 400, SNOW],
      ].map(([x, y, c]) => (
        <circle cx={x as number} cy={y as number} fill={c as string} key={`${x}`} r="10" />
      ))}
      {/* 선물 */}
      <rect fill={RED} height="50" rx="4" width="60" x="70" y="480" />
      <rect fill={GOLD} height="50" width="10" x="95" y="480" />
      <rect fill={SILVER} height="40" rx="4" width="50" x="270" y="490" />
      <rect fill={RED} height="40" width="8" x="291" y="490" />
      {/* 케이크 테이블 */}
      <rect fill="#5b3a24" height="16" rx="6" width="300" x="50" y="620" />
      <rect fill={SNOW} height="40" rx="8" width="90" x="155" y="580" />
      <circle cx="180" cy="580" fill={RED} r="7" />
      <circle cx="220" cy="580" fill={RED} r="7" />
      {/* 꽃가루 */}
      {Array.from({ length: 40 }, (_, i) => (
        <rect
          fill={[RED, GOLD, SNOW, SILVER][i % 4]}
          height="4"
          key={i}
          transform={`rotate(${(i * 37) % 180} ${(i * 97) % 400} ${(i * 53) % 800})`}
          width="8"
          x={(i * 97) % 400}
          y={(i * 53) % 800}
        />
      ))}
    </svg>
  );
}

/* ---------- 카테고리 커버 10장 ---------- */

const Cake = () => (
  <Frame bg={["#f8d7dc", "#f3b2bb"]} id="cake">
    <rect fill="#8a5a3c" height="6" rx="3" width="80" x="40" y="80" />
    <rect fill={SNOW} height="34" rx="6" width="64" x="48" y="48" />
    <path d="M48 58 Q56 66 64 58 T80 58 T96 58 T112 58" fill="none" stroke="#f3b2bb" strokeWidth="5" />
    {[58, 72, 88, 102].map((x) => (
      <circle cx={x} cy="46" fill={RED} key={x} r="5" />
    ))}
    <rect fill={GOLD} height="14" rx="1.5" width="4" x="78" y="28" />
    <path d="M80 18 q4 6 0 10 q-4-4 0-10z" fill="#ff9f1c" />
  </Frame>
);

const Cocoa = () => (
  <Frame bg={["#5b3a24", "#3d2616"]} id="cocoa">
    <rect fill={RED} height="40" rx="8" width="48" x="52" y="44" />
    <path d="M100 52 q16 0 16 12 t-16 12" fill="none" stroke={RED} strokeWidth="6" />
    <ellipse cx="76" cy="46" fill="#7a4a2a" rx="22" ry="5" />
    {[68, 78, 86].map((x) => (
      <rect fill={SNOW} height="8" key={x} rx="2" width="8" x={x - 4} y="40" />
    ))}
    <path d="M66 34 q-6-8 0-14 M78 32 q-6-8 0-14 M90 34 q-6-8 0-14" fill="none" opacity=".7" stroke={SNOW} strokeLinecap="round" strokeWidth="2.5" />
    <path d="M56 64 H96" stroke={SNOW} strokeDasharray="4 4" strokeWidth="3" />
  </Frame>
);

const Gifts = () => (
  <Frame bg={["#1f7a4d", "#14563a"]} id="gifts">
    <rect fill={RED} height="34" rx="3" width="40" x="40" y="54" />
    <rect fill={GOLD} height="34" width="8" x="56" y="54" />
    <rect fill={SILVER} height="26" rx="3" width="34" x="86" y="62" />
    <rect fill={RED} height="26" width="7" x="99.5" y="62" />
    <rect fill={GOLD} height="22" rx="3" width="28" x="62" y="32" />
    <rect fill={GREEN} height="22" width="6" x="73" y="32" />
    <path d="M60 54 q-10-12 0-12 q6 0 4 12 M64 54 q10-12 0-12" fill="none" stroke={GOLD} strokeWidth="3" />
  </Frame>
);

const Sleigh = () => (
  <Frame bg={["#1b2a4a", "#26406e"]} id="sleigh">
    <circle cx="130" cy="22" fill="#fff6d5" r="10" />
    <path d="M30 70 H110 Q122 70 122 58 V48 H40 Q30 48 30 58Z" fill={RED} />
    <path d="M24 80 H118 Q130 80 132 70" fill="none" stroke={GOLD} strokeLinecap="round" strokeWidth="4" />
    <path d="M46 70 V80 M100 70 V80" stroke={GOLD} strokeWidth="3" />
    <rect fill={GREEN} height="18" rx="2" width="20" x="56" y="32" />
    <rect fill={GOLD} height="14" rx="2" width="18" x="80" y="36" />
    <rect fill={SILVER} height="18" width="4" x="64" y="32" />
  </Frame>
);

const Bells = () => (
  <Frame bg={["#2b3a55", "#1c2740"]} id="bells">
    <path d="M60 30 q-16 4 -16 26 v10 h32 v-10 q0-22 -16-26z" fill={GOLD} />
    <path d="M100 30 q-16 4 -16 26 v10 h32 v-10 q0-22 -16-26z" fill={GOLD} />
    <circle cx="60" cy="70" fill="#b8862b" r="4" />
    <circle cx="100" cy="70" fill="#b8862b" r="4" />
    <path d="M60 28 Q80 14 100 28" fill="none" stroke={RED} strokeWidth="5" />
    <path d="M72 20 l-10 -8 M88 20 l10 -8" stroke={RED} strokeLinecap="round" strokeWidth="5" />
    <circle cx="80" cy="22" fill={RED} r="5" />
  </Frame>
);

const Globe = () => (
  <Frame bg={["#3a6f8f", "#244c66"]} id="globe">
    <path d="M56 84 h48 l-6-12 h-36z" fill="#7a4a2a" />
    <circle cx="80" cy="46" fill="#bfe3f2" opacity=".55" r="30" stroke={SILVER} strokeWidth="2" />
    <path d="M66 62 v-10 l14-10 14 10 v10z" fill={RED} />
    <rect fill={GOLD} height="8" width="6" x="77" y="54" />
    <path d="M54 62 Q80 56 106 62 v8 h-52z" fill="#fff" />
    {[66, 74, 88, 96, 80].map((x, i) => (
      <circle cx={x} cy={28 + i * 4} fill="#fff" key={x} r="1.6" />
    ))}
    <ellipse cx="70" cy="30" fill="#fff" opacity=".5" rx="6" ry="3" transform="rotate(-30 70 30)" />
  </Frame>
);

const Stocking = () => (
  <Frame bg={["#6b1d2a", "#4a121d"]} id="stocking">
    <path d="M10 22 H150" stroke={GOLD} strokeWidth="2" />
    <path d="M62 24 h30 v34 q0 12 -12 20 l-14 8 q-12 6 -16 -4 q-3 -9 8 -14 l4-2z" fill={RED} />
    <rect fill={SNOW} height="12" rx="4" width="34" x="60" y="22" />
    <path d="M66 60 l6 6 M74 54 l6 6 M70 70 l4 4" stroke={GOLD} strokeLinecap="round" strokeWidth="3" />
    <rect fill={GOLD} height="12" rx="2" width="10" x="84" y="12" />
  </Frame>
);

const Snowman = () => (
  <Frame bg={["#2f5d50", "#1f4239"]} id="snowman">
    <circle cx="74" cy="70" fill={SNOW} r="18" />
    <circle cx="74" cy="42" fill={SNOW} r="13" />
    <rect fill="#222" height="4" rx="1" width="26" x="61" y="28" />
    <rect fill="#222" height="12" rx="2" width="16" x="66" y="17" />
    <circle cx="69" cy="40" fill="#222" r="1.6" />
    <circle cx="79" cy="40" fill="#222" r="1.6" />
    <path d="M74 44 l7 2 -7 1z" fill="#ff8c1a" />
    <path d="M62 52 Q74 58 86 52" fill="none" stroke={RED} strokeWidth="5" />
    <circle cx="106" cy="66" fill={GOLD} r="12" stroke="#b8862b" strokeWidth="2" />
    <text fill="#7a5410" fontSize="13" fontWeight="800" textAnchor="middle" x="106" y="71">₩</text>
    <path d="M90 64 L96 62" stroke="#7a4a2a" strokeLinecap="round" strokeWidth="3" />
  </Frame>
);

const House = () => (
  <Frame bg={["#3b2a4f", "#271c36"]} id="house">
    <rect fill="#b5713f" height="34" width="56" x="52" y="50" />
    <path d="M46 52 L80 24 L114 52Z" fill="#8a5230" />
    <path d="M46 52 L80 24 L114 52" fill="none" stroke={SNOW} strokeLinejoin="round" strokeWidth="5" />
    <rect fill={RED} height="20" rx="2" width="14" x="73" y="64" />
    <rect fill={GOLD} height="10" width="10" x="58" y="58" />
    <rect fill={GOLD} height="10" width="10" x="92" y="58" />
    {[56, 64, 72, 80, 88, 96, 104].map((x, i) => (
      <circle cx={x} cy="50" fill={[RED, GREEN, SNOW][i % 3]} key={x} r="2.5" />
    ))}
  </Frame>
);

const Candy = () => (
  <Frame bg={["#7d8590", "#59616b"]} id="candy">
    <path d="M60 88 V44 q0-16 16-16 q16 0 16 16" fill="none" stroke={SNOW} strokeLinecap="round" strokeWidth="10" />
    <path d="M60 88 V44 q0-16 16-16 q16 0 16 16" fill="none" stroke={RED} strokeDasharray="7 7" strokeLinecap="butt" strokeWidth="10" />
    <circle cx="112" cy="58" fill={GREEN} r="14" />
    <rect fill={GOLD} height="6" rx="1" width="8" x="108" y="40" />
    <path d="M102 58 h20" stroke={GOLD} strokeWidth="3" />
    <circle cx="107" cy="53" fill="#fff" opacity=".6" r="3" />
  </Frame>
);

export const COVERS = { Cake, Cocoa, Gifts, Sleigh, Bells, Globe, Stocking, Snowman, House, Candy };
