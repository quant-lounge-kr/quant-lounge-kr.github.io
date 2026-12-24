// 다른 폰으로 옮기기: 내용은 이 기기에서 코드로 잠근 뒤 올린다. 서버는 코드를 모르므로 풀어 볼 수 없다
import { SERVER } from "./market";
const LETTERS = "23456789ABCDEFGHJKMNPQRSTVWXYZ";
const b64 = (b: Uint8Array) => btoa(Array.from(b, (c) => String.fromCharCode(c)).join(""));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
export const tidy = (s: string) => s.toUpperCase().replace(/[^0-9A-Z]/g, "").slice(0, 12);
export const pretty = (s: string) => s.match(/.{1,4}/g)?.join("-") ?? "";

async function open(code: string) {
  const raw = await crypto.subtle.importKey("raw", new TextEncoder().encode(code), "PBKDF2", false, ["deriveBits"]);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode("coin-lounge-move"), iterations: 200_000 }, raw, 384));
  return {
    id: Array.from(bits.slice(0, 16), (x) => x.toString(16).padStart(2, "0")).join(""),
    key: await crypto.subtle.importKey("raw", bits.slice(16), "AES-GCM", false, ["encrypt", "decrypt"]),
  };
}
async function call(path: string, body: unknown) {
  const r = await fetch(SERVER + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(15_000) });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error("server " + r.status);
  return r.json();
}
export async function send(text: string): Promise<string> {
  let code = "";
  // 240 미만만 써서 글자가 고르게 나오게 한다
  while (code.length < 12) for (const x of crypto.getRandomValues(new Uint8Array(24))) if (x < 240 && code.length < 12) code += LETTERS[x % 30];
  const { id, key } = await open(code), iv = crypto.getRandomValues(new Uint8Array(12));
  const body = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(text)));
  if (!(await call("/put", { id, data: b64(iv) + "." + b64(body) }))) throw new Error("put");
  return code;
}
/** 코드가 틀렸거나 10분이 지났으면 null */
export async function receive(code: string): Promise<string | null> {
  const { id, key } = await open(code), r = await call("/take", { id });
  if (!r) return null;
  const [iv, body] = r.data.split(".").map(unb64);
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, body));
}
