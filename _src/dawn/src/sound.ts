/** 소리는 전부 그 자리에서 만든다 (파일 없음) */
let ctx: AudioContext | null = null, bus: GainNode | null = null, noise: AudioBuffer | null = null;
const LS = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, SS = (k: string, v: boolean) => { try { localStorage.setItem(k, v ? "1" : "0"); } catch { /* 저장이 막힌 기기 */ } };
export const snd = { on: LS("dawn.snd") !== "0", bgm: LS("dawn.bgm") !== "0" };
const ready = () => { ctx ??= new AudioContext(); if (ctx.state === "suspended") void ctx.resume(); return ctx; };
export const setSnd = (v: boolean) => { snd.on = v; SS("dawn.snd", v); };
export const setBgm = (v: boolean) => { snd.bgm = v; SS("dawn.bgm", v); if (v) music(); else hush(); };
function tone(f: number, at: number, d: number, type: OscillatorType, v: number, out: AudioNode, to?: number, a = .004) { const c = ctx!, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + d); g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(v, at + a); g.gain.exponentialRampToValueAtTime(.0008, at + d); o.connect(g).connect(out); o.start(at); o.stop(at + d + .02); }
function hiss(at: number, d: number, f: number, v: number, out: AudioNode, to = f, type: BiquadFilterType = "bandpass", q = .8) { const c = ctx!; if (!noise) { noise = c.createBuffer(1, c.sampleRate, c.sampleRate); const x = noise.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; } const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, at); b.frequency.exponentialRampToValueAtTime(to, at + d); g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(v, at + Math.min(.05, d / 4)); g.gain.exponentialRampToValueAtTime(.0008, at + d); s.connect(b).connect(g).connect(out); s.start(at, Math.random() * .5); s.stop(at + d + .02); }
export function beep(f: number, d = .08, type: OscillatorType = "triangle", v = .12, to?: number) { if (!snd.on) return; try { const c = ready(); tone(f, c.currentTime, d, type, v, c.destination, to); } catch { /* 소리는 없어도 된다 */ } }
/** 장면마다 어울리는 소리 */
export type Sfx = "work" | "study" | "body" | "people" | "home" | "rest" | "bell" | "whoosh" | "good" | "bad" | "event" | "party";
export function sfx(k: Sfx) {
  if (!snd.on) return;
  try {
    const c = ready(), t = c.currentTime, o = c.destination, n = (f: number, at: number, d = .3, v = .07, ty: OscillatorType = "triangle") => tone(f, t + at, d, ty, v, o);
    if (k === "work") { tone(62, t, 1.5, "sawtooth", .035, o, 118, .12); hiss(t, 1.5, 260, .05, o, 620); [.42, .74, 1.06].forEach((a, i) => { n(1320 + i * 120, a, .16, .05, "sine"); n(1980 + i * 180, a + .05, .22, .045, "sine"); }); }
    if (k === "study") { [0, .5].forEach((a) => hiss(t + a, .2, 2600, .05, o, 5200)); [.2, .28, .36, .7, .78].forEach((a) => hiss(t + a, .04, 5200, .028, o)); }
    if (k === "body") [0, .35, .7].forEach((a) => { tone(150, t + a, .14, "sine", .16, o, 62); hiss(t + a + .1, .14, 900, .035, o, 420); });
    if (k === "people") { [2350, 3140, 4100].forEach((f, i) => n(f, .22 + i * .004, .5, .03, "sine")); [2350, 3140].forEach((f) => n(f, .78, .5, .024, "sine")); }
    if (k === "home") [523, 659, 784, 1047].forEach((f, i) => n(f, i * .1, .5, .055)); if (k === "rest") [784, 659, 523, 392].forEach((f, i) => n(f, i * .17, .8, .05, "sine"));
    if (k === "bell") { n(988, 0, .28, .07, "sine"); n(784, .13, .42, .07, "sine"); } if (k === "whoosh") hiss(t, .28, 500, .06, o, 2600);
    if (k === "good") [659, 880, 1175].forEach((f, i) => n(f, i * .08, .35, .065)); if (k === "bad") [330, 262].forEach((f, i) => n(f, i * .16, .4, .07)); if (k === "event") [440, 554, 659].forEach((f, i) => n(f, i * .06, .7, .05, "sine"));
    if (k === "party") [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => n(f, i * .13, .5, .07));
  } catch { /* 소리는 없어도 된다 */ }
}
/* 배경 음악: 느긋한 새벽 라디오. 두 마디씩 미리 예약한다 */
let timer = 0, beat = 0, when = 0;
const CH = [[57, 60, 64, 67], [53, 57, 60, 64], [48, 55, 59, 64], [55, 59, 62, 65], [57, 60, 64, 71], [50, 57, 60, 65], [55, 59, 62, 67], [48, 52, 55, 59]], MEL = [76, 0, 74, 72, 0, 69, 0, 0, 72, 0, 74, 0, 76, 79, 0, 0, 74, 0, 72, 0, 67, 0, 69, 0, 71, 0, 0, 74, 0, 0, 0, 0, 76, 0, 79, 81, 0, 79, 0, 76, 74, 0, 0, 72, 0, 74, 0, 0, 71, 0, 74, 0, 79, 0, 76, 0, 72, 0, 0, 0, 0, 0, 0, 0], hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
export let tempo = { bpm: 76 };
function plan() {
  const c = ctx!; while (when < c.currentTime + .5) {
    const e = 30 / tempo.bpm, i = beat % 64, bar = Math.floor(i / 8), k = i % 8, ch = CH[bar], sw = i % 2 ? e * .14 : 0, at = when + sw, b = bus!;
    if (k === 0 || k === 5) ch.forEach((m, j) => tone(hz(m), at + j * .012, e * (k ? 2.6 : 4.4), "sine", k ? .035 : .055, b, undefined, .02)); if (k === 0) ch.forEach((m) => tone(hz(m) * 2, at, e * 1.6, "triangle", .008, b));
    if (k === 0 || k === 3) tone(hz(ch[0] - 12), at, e * 1.9, "triangle", .11, b); if (k === 6) tone(hz(ch[2] - 24), at, e * 1.4, "triangle", .07, b);
    if (k === 0 || k === 5) tone(112, at, .2, "sine", .15, b, 44); if (k === 2 || k === 6) hiss(at, .13, 1900, .05, b, 1300); hiss(at, .035, 7500, i % 2 ? .012 : .02, b);
    if (MEL[i] && Math.floor(beat / 64) % 3 !== 1) { tone(hz(MEL[i]), at, e * 2.4, "sine", .05, b, undefined, .012); tone(hz(MEL[i]) * 2, at, e, "sine", .012, b); } beat++; when += e;
  }
}
export function music() {
  if (!snd.bgm || timer || document.hidden) return;
  try { const c = ready(); if (!bus) { bus = c.createGain(); const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 3400; bus.connect(f).connect(c.destination); } bus.gain.cancelScheduledValues(c.currentTime); bus.gain.setValueAtTime(.0001, c.currentTime); bus.gain.linearRampToValueAtTime(.85, c.currentTime + 1.2); when = c.currentTime + .08; timer = window.setInterval(plan, 120); plan(); } catch { /* 음악은 없어도 된다 */ }
}
export function hush() { clearInterval(timer); timer = 0; if (bus && ctx) { bus.gain.cancelScheduledValues(ctx.currentTime); bus.gain.setTargetAtTime(.0001, ctx.currentTime, .12); } }
document.addEventListener("visibilitychange", () => { if (document.hidden) hush(); else if (ctx) music(); });
addEventListener("pointerdown", () => music(), { passive: true });
export const buzz = (p: number | number[]) => { try { if (snd.on) navigator.vibrate?.(p); } catch { /* 진동이 없는 기기 */ } };
