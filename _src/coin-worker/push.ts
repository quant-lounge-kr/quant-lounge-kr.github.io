// 웹 푸시: VAPID 서명(RFC 8292)과 내용 암호화(RFC 8291, aes128gcm)
const enc = new TextEncoder();
export const b64 = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b as ArrayBuffer))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export const unb64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const cat = (...a: Uint8Array[]) => {
  const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0));
  let i = 0;
  for (const x of a) o.set(x, i), (i += x.length);
  return o;
};
async function hkdf(salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, len: number) {
  const k = await crypto.subtle.importKey("raw", ikm as any, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: salt as any, info: info as any }, k, len * 8));
}
const EC = { name: "ECDH", namedCurve: "P-256" };

export async function encrypt(text: string, p256dh: string, auth: string, fixed?: { keys: CryptoKeyPair; salt: Uint8Array }) {
  const ua = unb64(p256dh);
  const keys = fixed?.keys ?? ((await crypto.subtle.generateKey(EC, true, ["deriveBits"])) as CryptoKeyPair);
  const salt = fixed?.salt ?? crypto.getRandomValues(new Uint8Array(16));
  const me = new Uint8Array((await crypto.subtle.exportKey("raw", keys.publicKey)) as ArrayBuffer);
  const peer = await crypto.subtle.importKey("raw", ua, EC, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: peer } as any, keys.privateKey, 256));
  const ikm = await hkdf(unb64(auth), shared, cat(enc.encode("WebPush: info\0"), ua, me), 32);
  const cek = await hkdf(salt, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, enc.encode("Content-Encoding: nonce\0"), 12);
  const key = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const body = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, key, cat(enc.encode(text), new Uint8Array([2]))));
  return cat(salt, new Uint8Array([0, 0, 16, 0, me.length]), me, body);
}

export interface Vapid { pub: string; jwk: JsonWebKey }
export async function newVapid(): Promise<Vapid> {
  const k = (await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"])) as CryptoKeyPair;
  return { pub: b64((await crypto.subtle.exportKey("raw", k.publicKey)) as ArrayBuffer), jwk: (await crypto.subtle.exportKey("jwk", k.privateKey)) as JsonWebKey };
}
export async function vapidHeader(v: Vapid, endpoint: string, sub: string) {
  const part = (o: unknown) => b64(enc.encode(JSON.stringify(o)));
  const head = part({ typ: "JWT", alg: "ES256" }) + "." + part({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub });
  const key = await crypto.subtle.importKey("jwk", v.jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  return `vapid t=${head}.${b64(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(head)))}, k=${v.pub}`;
}
/** 브라우저 회사의 푸시 서버만 허용한다 (아무 주소로나 요청을 보내게 두지 않는다) */
export function goodEndpoint(s: unknown): s is string {
  if (typeof s !== "string" || s.length > 1000) return false;
  try {
    const u = new URL(s);
    return u.protocol === "https:" && !u.port && (["web.push.apple.com", "fcm.googleapis.com", "updates.push.services.mozilla.com"].includes(u.hostname) || /\.(push\.apple\.com|notify\.windows\.com)$/.test(u.hostname));
  } catch {
    return false;
  }
}
