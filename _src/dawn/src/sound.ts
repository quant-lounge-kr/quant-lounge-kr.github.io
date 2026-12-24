let ctx: AudioContext | null = null;
export const snd = { on: localStorage.getItem("dawn.snd") !== "0" };
export const setSnd = (v: boolean) => { snd.on = v; localStorage.setItem("dawn.snd", v ? "1" : "0"); };
export function beep(f: number, d = .08, type: OscillatorType = "triangle", v = .12, to?: number) {
  if (!snd.on) return;
  try {
    ctx ??= new AudioContext(); if (ctx.state === "suspended") void ctx.resume();
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + d);
  } catch { /* 소리는 없어도 된다 */ }
}
