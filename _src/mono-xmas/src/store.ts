// 항목마다 localStorage 키 하나: tx:<id> (지출), sav:<id> (아낀 금액)

export const CATS = [
  { id: "food", label: "식비", cover: "Cake" },
  { id: "cafe", label: "카페", cover: "Cocoa" },
  { id: "shop", label: "쇼핑", cover: "Gifts" },
  { id: "move", label: "교통", cover: "Sleigh" },
  { id: "phone", label: "통신", cover: "Bells" },
  { id: "insure", label: "보험", cover: "Globe" },
  { id: "sub", label: "구독", cover: "Stocking" },
  { id: "save", label: "저축", cover: "Snowman" },
  { id: "home", label: "주거", cover: "House" },
  { id: "etc", label: "기타", cover: "Candy" },
] as const;
export type CatId = (typeof CATS)[number]["id"];

export const SAV_TYPES = [
  { id: "card", label: "카드할인", emoji: "💳" },
  { id: "coupon", label: "쿠폰", emoji: "🎟️" },
  { id: "point", label: "포인트 적립", emoji: "⭐" },
] as const;
export type SavType = (typeof SAV_TYPES)[number]["id"];

export interface Tx {
  id: string;
  date: string; // YYYY-MM-DD
  cat: CatId;
  title: string;
  amount: number;
  memo: string;
  createdAt: number;
}
export interface Sav {
  id: string;
  date: string;
  type: SavType;
  title: string;
  amount: number;
  memo: string;
  createdAt: number;
}

const TX = "tx:";
const SAV = "sav:";
const SEEDED = "mx.seeded";

const isCat = (v: unknown): v is CatId => CATS.some((c) => c.id === v);
const isSavType = (v: unknown): v is SavType => SAV_TYPES.some((c) => c.id === v);
const isDate = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);

function readAll<T>(prefix: string, ok: (v: T) => boolean): T[] {
  const out: T[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k?.startsWith(prefix)) continue;
    try {
      const v = JSON.parse(localStorage.getItem(k) ?? "null") as T;
      if (v && ok(v)) out.push(v);
    } catch {
      /* 깨진 항목은 건너뜀 */
    }
  }
  return out;
}

export const loadTx = () =>
  readAll<Tx>(TX, (v) => isDate(v.date) && isCat(v.cat) && Number.isFinite(v.amount) && typeof v.id === "string");
export const loadSav = () =>
  readAll<Sav>(SAV, (v) => isDate(v.date) && isSavType(v.type) && Number.isFinite(v.amount) && typeof v.id === "string");

export const putTx = (t: Tx) => localStorage.setItem(TX + t.id, JSON.stringify(t));
export const putSav = (s: Sav) => localStorage.setItem(SAV + s.id, JSON.stringify(s));
export const delTx = (id: string) => localStorage.removeItem(TX + id);
export const delSav = (id: string) => localStorage.removeItem(SAV + id);

export const newId = () => crypto.randomUUID().slice(0, 8);
export const ymd = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** 처음 열면 이번 달 예시 몇 건 */
export function seedIfEmpty() {
  if (localStorage.getItem(SEEDED)) return;
  localStorage.setItem(SEEDED, "1");
  if (loadTx().length || loadSav().length) return;
  const now = new Date();
  const day = (d: number) => ymd(new Date(now.getFullYear(), now.getMonth(), Math.min(d, now.getDate())));
  const tx: [number, CatId, string, number][] = [
    [1, "home", "12월 월세", 550000],
    [1, "save", "적금 자동이체", 300000],
    [3, "phone", "휴대폰 요금", 59000],
    [5, "insure", "실손보험", 32000],
    [6, "sub", "음악 구독", 10900],
    [8, "food", "장보기 (마트)", 68400],
    [10, "move", "교통카드 충전", 50000],
    [12, "cafe", "카페 라떼", 5800],
    [14, "shop", "크리스마스 선물", 89000],
    [15, "food", "친구랑 저녁", 42000],
    [17, "cafe", "케이크 예약", 36000],
    [18, "etc", "트리 장식", 15900],
  ];
  const t0 = Date.now();
  tx.forEach(([d, cat, title, amount], i) =>
    putTx({ id: newId(), date: day(d), cat, title, amount, memo: "", createdAt: t0 + i })
  );
  const sav: [number, SavType, string, number][] = [
    [8, "card", "마트 카드 청구할인", 3400],
    [12, "point", "카페 스탬프 적립", 580],
    [14, "coupon", "선물 쿠폰 할인", 9000],
    [15, "point", "간편결제 적립", 420],
    [17, "card", "케이크 카드할인", 3600],
  ];
  sav.forEach(([d, type, title, amount], i) =>
    putSav({ id: newId(), date: day(d), type, title, amount, memo: "", createdAt: t0 + i })
  );
}

/* ---------- 여러 줄 붙여넣기 ----------
 * 한 줄에 한 건:  [날짜] 종류 내용 금액
 *   12/20 카페 스타벅스 5800
 *   2026-12-21 식비 점심 김밥 4,500원
 *   12/20 포인트 네이버페이 적립 300     ← 카드할인/쿠폰/포인트면 '아꼈다'로
 *   교통 택시 1.2만                      ← 날짜를 빼면 오늘
 */
const SAV_WORDS: Record<string, SavType> = {
  카드: "card",
  카드할인: "card",
  할인: "card",
  쿠폰: "coupon",
  포인트: "point",
  적립: "point",
  포인트적립: "point",
};

function parseAmount(s: string): number | null {
  const m = /^([\d,.]+)\s*(만|천)?\s*원?$/.exec(s);
  if (!m) return null;
  let v = Number(m[1].replace(/,/g, ""));
  if (!Number.isFinite(v)) return null;
  if (m[2] === "만") v *= 10000;
  if (m[2] === "천") v *= 1000;
  return Math.round(v);
}

export interface Parsed {
  ok: { kind: "tx"; v: Tx }[] | { kind: "sav"; v: Sav }[];
}

export function parseLines(text: string, today: Date) {
  const items: ({ kind: "tx"; v: Tx } | { kind: "sav"; v: Sav })[] = [];
  const bad: string[] = [];
  const t0 = Date.now();
  text
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean)
    .forEach((line, i) => {
      const parts = line.split(/\s+/);
      let date = ymd(today);
      const dm = /^(?:(\d{4})[-./])?(\d{1,2})[-./](\d{1,2})$/.exec(parts[0] ?? "");
      if (dm) {
        const y = dm[1] ? Number(dm[1]) : today.getFullYear();
        date = ymd(new Date(y, Number(dm[2]) - 1, Number(dm[3])));
        parts.shift();
      }
      const kind = parts.shift() ?? "";
      const amount = parseAmount(parts.at(-1) ?? "");
      if (amount == null || amount <= 0) {
        bad.push(line);
        return;
      }
      parts.pop();
      const title = parts.join(" ") || kind;
      const cat = CATS.find((c) => c.label === kind);
      const sav = SAV_WORDS[kind];
      if (cat) items.push({ kind: "tx", v: { id: newId(), date, cat: cat.id, title, amount, memo: "", createdAt: t0 + i } });
      else if (sav) items.push({ kind: "sav", v: { id: newId(), date, type: sav, title, amount, memo: "", createdAt: t0 + i } });
      else bad.push(line);
    });
  return { items, bad };
}
