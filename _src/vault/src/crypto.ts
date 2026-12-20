// 금고 암호화: 마스터 비밀번호 → PBKDF2-SHA256(60만 번) → AES-256-GCM
// 마스터 비밀번호와 풀린 내용은 어디에도 저장하지 않는다. 저장되는 건 잠긴 덩어리뿐.

export interface Item {
  id: string;
  site: string;
  url: string;
  username: string;
  password: string;
  memo: string;
  fav: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface VaultData {
  v: 1;
  items: Item[];
  /** 지운 항목 id → 지운 시각 (다른 기기 백업과 합칠 때 되살아나지 않게) */
  deleted: Record<string, number>;
}

export interface Sealed {
  app: "quant-lounge-vault";
  v: 1;
  kdf: { name: "PBKDF2"; hash: "SHA-256"; iter: number; salt: string };
  iv: string;
  ct: string;
  savedAt: number;
}

export const ITER = 600_000;
const STORE_KEY = "vault.v1";

type Bytes = Uint8Array<ArrayBuffer>;
const enc = new TextEncoder();
const dec = new TextDecoder();

const b64 = (buf: ArrayBuffer | Uint8Array) => {
  const u = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = "";
  for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
  return btoa(s);
};
const unb64 = (s: string): Bytes => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)) as Bytes;

export interface Key {
  key: CryptoKey;
  salt: Bytes;
  iter: number;
}

export async function deriveKey(password: string, salt: Bytes, iter = ITER): Promise<Key> {
  const base = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: iter },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
  return { key, salt, iter };
}

export function newSalt(): Bytes {
  return crypto.getRandomValues(new Uint8Array(16));
}

export async function seal(data: VaultData, k: Key): Promise<Sealed> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, k.key, enc.encode(JSON.stringify(data)));
  return {
    app: "quant-lounge-vault",
    v: 1,
    kdf: { name: "PBKDF2", hash: "SHA-256", iter: k.iter, salt: b64(k.salt) },
    iv: b64(iv),
    ct: b64(ct),
    savedAt: Date.now(),
  };
}

/** 비밀번호가 틀리면 null */
export async function open(s: Sealed, password: string): Promise<{ data: VaultData; key: Key } | null> {
  const key = await deriveKey(password, unb64(s.kdf.salt), s.kdf.iter);
  try {
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(s.iv) }, key.key, unb64(s.ct));
    const data = JSON.parse(dec.decode(pt)) as VaultData;
    data.deleted ??= {};
    return { data, key };
  } catch {
    return null;
  }
}

export function isSealed(v: unknown): v is Sealed {
  const s = v as Sealed;
  return (
    !!s &&
    s.app === "quant-lounge-vault" &&
    s.v === 1 &&
    s.kdf?.name === "PBKDF2" &&
    typeof s.kdf.salt === "string" &&
    Number.isInteger(s.kdf.iter) &&
    s.kdf.iter >= 100_000 &&
    s.kdf.iter <= 10_000_000 &&
    typeof s.iv === "string" &&
    typeof s.ct === "string"
  );
}

export function loadSealed(): Sealed | null {
  try {
    const v = JSON.parse(localStorage.getItem(STORE_KEY) ?? "null");
    return isSealed(v) ? v : null;
  } catch {
    return null;
  }
}

export function storeSealed(s: Sealed) {
  localStorage.setItem(STORE_KEY, JSON.stringify(s));
}

export function wipe() {
  localStorage.removeItem(STORE_KEY);
}

/** 두 금고를 합친다: 같은 항목은 더 최근에 고친 쪽, 지운 기록이 더 최근이면 지운 채로 */
export function merge(a: VaultData, b: VaultData): { data: VaultData; added: number; updated: number } {
  const deleted: Record<string, number> = { ...a.deleted };
  for (const [id, t] of Object.entries(b.deleted ?? {})) deleted[id] = Math.max(deleted[id] ?? 0, t);
  const map = new Map(a.items.map((i) => [i.id, i]));
  let added = 0;
  let updated = 0;
  for (const it of b.items) {
    const cur = map.get(it.id);
    if (!cur) {
      map.set(it.id, it);
      added++;
    } else if (it.updatedAt > cur.updatedAt) {
      map.set(it.id, it);
      updated++;
    }
  }
  const items = [...map.values()].filter((i) => !(deleted[i.id] && deleted[i.id] >= i.updatedAt));
  return { data: { v: 1, items, deleted }, added, updated };
}

/* ---------- 비밀번호 만들기 · 강도 ---------- */

const SETS = {
  lower: "abcdefghijkmnopqrstuvwxyz",
  upper: "ABCDEFGHJKLMNPQRSTUVWXYZ",
  digit: "23456789",
  symbol: "!@#$%^&*-_=+?",
};

function randInt(n: number) {
  // 치우침 없는 난수
  const lim = Math.floor(0x1_0000_0000 / n) * n;
  const u = new Uint32Array(1);
  do crypto.getRandomValues(u);
  while (u[0] >= lim);
  return u[0] % n;
}

export function generate(len: number, symbols: boolean): string {
  const groups = [SETS.lower, SETS.upper, SETS.digit, ...(symbols ? [SETS.symbol] : [])];
  const all = groups.join("");
  const out = groups.map((g) => g[randInt(g.length)]);
  while (out.length < len) out.push(all[randInt(all.length)]);
  for (let i = out.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out.join("");
}

/** 0 아주 약함 ~ 4 강함 */
export function strength(pw: string): number {
  if (!pw) return 0;
  let pool = 0;
  if (/[a-z]/.test(pw)) pool += 26;
  if (/[A-Z]/.test(pw)) pool += 26;
  if (/[0-9]/.test(pw)) pool += 10;
  if (/[^a-zA-Z0-9]/.test(pw)) pool += 20;
  let bits = pw.length * Math.log2(Math.max(pool, 2));
  if (/^(.)\1+$/.test(pw) || /^(?:0123|1234|2345|abcd|qwer|pass)/i.test(pw)) bits = Math.min(bits, 20);
  if (bits < 28) return 0;
  if (bits < 40) return 1;
  if (bits < 60) return 2;
  if (bits < 80) return 3;
  return 4;
}

export const STRENGTH_LABEL = ["아주 약함", "약함", "보통", "강함", "아주 강함"];
export const STRENGTH_COLOR = ["#f04452", "#f7931a", "#eab308", "#22c55e", "#16a34a"];
