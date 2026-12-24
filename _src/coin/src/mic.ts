// 내 목소리: 짧게 녹음해 이 폰 안에만 두고(IndexedDB), 알림이 울릴 때 튼다
import { useSyncExternalStore } from "react";
export type Dir = "up" | "down";
export const canRecord = !!navigator.mediaDevices?.getUserMedia && "MediaRecorder" in window && "indexedDB" in window;
export const MAX = 5;

const run = <T,>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>) =>
  new Promise<T>((ok, no) => {
    const o = indexedDB.open("coin-voice", 1);
    o.onupgradeneeded = () => o.result.createObjectStore("clip");
    o.onerror = () => no(o.error);
    o.onsuccess = () => {
      const t = o.result.transaction("clip", mode), r = fn(t.objectStore("clip"));
      t.oncomplete = () => (o.result.close(), ok(r.result));
      t.onerror = t.onabort = () => (o.result.close(), no(t.error));
    };
  });

/** 바로 틀 수 있게 풀어 둔 소리. from 은 말이 시작되는 곳, gain 은 작은 목소리를 키우는 값 */
interface Clip { buf: AudioBuffer; from: number; gain: number }
let clips: Partial<Record<Dir, Clip>> = {};
const subs = new Set<() => void>();
const set = (d: Dir, c?: Clip) => ((clips = { ...clips, [d]: c }), subs.forEach((f) => f()));
export const useClips = () => useSyncExternalStore((f) => (subs.add(f), () => void subs.delete(f)), () => clips);

async function open(raw: ArrayBuffer): Promise<Clip | null> {
  // 소리를 내지 않고 풀기만 하므로 누르지 않아도 된다
  const buf = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(raw.slice(0));
  const x = buf.getChannelData(0);
  let peak = 0;
  for (let i = 0; i < x.length; i++) peak = Math.max(peak, Math.abs(x[i]));
  if (peak < 0.01 || buf.duration < 0.2) return null;
  let i = 0;
  while (Math.abs(x[i]) < peak * 0.12) i++;
  return { buf, from: Math.max(0, i / buf.sampleRate - 0.08), gain: Math.min(6, 0.9 / peak) };
}
export async function loadClips() {
  if (!canRecord) return;
  for (const d of ["up", "down"] as const) {
    try {
      const raw = await run<ArrayBuffer | undefined>("readonly", (s) => s.get(d));
      const c = raw && (await open(raw));
      if (c) set(d, c);
    } catch {
      /* 저장소를 못 쓰면 기본 목소리로 읽는다 */
    }
  }
}
export async function dropClip(d: Dir) {
  set(d);
  await run("readwrite", (s) => s.delete(d)).catch(() => {});
}
/** 녹음을 튼다. 끝날 때까지 걸리는 시간(ms), 녹음이 없으면 0 */
export function playClip(ctx: AudioContext | null, d: Dir | undefined, delay: number): number {
  const c = d && clips[d];
  if (!c || !ctx) return 0;
  const s = ctx.createBufferSource(), g = ctx.createGain();
  s.buffer = c.buf;
  g.gain.value = c.gain;
  s.connect(g).connect(ctx.destination);
  s.start(ctx.currentTime + delay / 1000, c.from);
  return (c.buf.duration - c.from) * 1000;
}
/** 녹음을 시작하고 멈추는 함수를 돌려준다. 끝나면 done 에 결과가 온다 */
export async function record(d: Dir, done: (r: "ok" | "quiet" | "fail") => void): Promise<() => void> {
  const mic = await navigator.mediaDevices.getUserMedia({ audio: true });
  const off = () => mic.getTracks().forEach((t) => t.stop());
  try {
    const rec = new MediaRecorder(mic), parts: Blob[] = [];
    rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
    rec.onstop = async () => {
      clearTimeout(id);
      off();
      try {
        const raw = await new Blob(parts, { type: rec.mimeType }).arrayBuffer();
        const c = raw.byteLength ? await open(raw) : null;
        if (!c) return done("quiet");
        await run("readwrite", (s) => s.put(raw, d));
        set(d, c);
        done("ok");
      } catch {
        done("fail");
      }
    };
    const stop = () => void (rec.state !== "inactive" && rec.stop());
    const id = setTimeout(stop, MAX * 1000);
    rec.start();
    return stop;
  } catch (e) {
    off();
    throw e;
  }
}
