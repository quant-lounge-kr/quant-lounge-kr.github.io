// 가격 알림: 화면이 열려 있는 동안 시세를 보고 울린다
import { exOf, hold, type ExId, getTicker, isNow, loadCandles, localOnly, mk, onTick, parseKey, tickersOf, usdKrw } from "./market";
import { addLog, amendLog } from "./inbox";
import { pushOn } from "./push";
import { dirOf, met, moves, moveText, ringText, valueOf, type Rule } from "./rule";
import { getState, subscribe, update, type Settings } from "./store";
import { toast } from "./ui";
import { loadClips, playClip } from "./mic";
import { fresh, say } from "./voice";
import { crowd, hour, rival, whyText } from "./why";

let ctx: AudioContext | null = null;
/** 아이폰은 한 번 눌러야 소리를 낼 수 있다 */
export function unlock() {
  try {
    ctx ??= new AudioContext();
    if (ctx.state !== "running") void ctx.resume();
  } catch {
    /* 소리를 못 쓰는 브라우저 */
  }
}
const TONES: Record<string, [number, number, OscillatorType][]> = {
  chime: [[784, 0, "sine"], [1047, 0.14, "sine"], [1319, 0.28, "sine"]],
  bell: [[1175, 0, "triangle"], [1175, 0.35, "triangle"]],
  pulse: [[660, 0, "square"], [660, 0.12, "square"], [660, 0.24, "square"]],
};
/** 오를 때는 통통 올라가고, 내릴 때는 미끄러지듯 내려가는 가락 */
const TUNE = { up: [523, 659, 784, 1047, 1319], down: [1319, 1047, 880, 659, 523] };
export function play(kind: Settings["sound"], dir?: "up" | "down") {
  if (kind === "off") return;
  unlock();
  if (!ctx) return;
  for (const [f, at, type] of dir ? TUNE[dir].map((f, i) => [f, i * 0.1, TONES[kind][0][2]] as const) : TONES[kind]) {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
    o.type = type;
    o.frequency.value = f;
    if (dir) o.frequency.exponentialRampToValueAtTime(f * (dir === "up" ? 1.06 : 0.86), t + 0.16);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(type === "square" ? 0.07 : 0.22, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (kind === "pulse" ? 0.09 : dir ? 0.3 : 0.6));
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + 0.7);
  }
}

/** 화면에서 바로 울린 알림은 먼저 울리고, 상황 한 줄은 알아낸 뒤 알림함에 덧붙인다 */
async function explain(tag: string, at: number, key: string, prem: boolean) {
  const one = async (k: string | null) => {
    if (!k) return null;
    const rows = await loadCandles(k, "1d").catch(() => []);
    return rows.length ? hour(rows.map((c) => [+c.date, c.open, c.high, c.low, c.close, c.vol]), isNow(k) ? getTicker(k)!.price : rows[rows.length - 1].close) : null;
  };
  const { ex, quote } = parseKey(key), [me, other] = await Promise.all([one(key), one(rival(key, prem))]);
  const text = whyText(prem, me, other, crowd(tickersOf(ex).filter((t) => t.quote === quote && isNow(t.key)).map((t) => t.rate), exOf(ex).name));
  if (text) amendLog(tag, at, text);
}
/** 알림음 → 내 목소리(없으면 기본 말) → 내용 읽기 */
function speak(title: string, body: string) {
  const s = getState().settings, dir = dirOf(title + body);
  play(s.sound, dir);
  if (!s.voice) return;
  const wait = s.sound === "off" ? 0 : 800;
  if (dir) unlock();
  const mine = playClip(ctx, dir, wait);
  say(title, body, wait + (mine && mine + 150), !mine);
}
/** 들어 보기 */
export function sample(dir: "up" | "down") {
  fresh();
  speak("BTC 100,000,000 KRW", `업비트 · 100,000,000 KRW ${dir === "up" ? "이상" : "이하"} 도달`);
}

async function ring(title: string, body: string, tag: string, local = false, { prem, ...go }: { key?: string; price?: number; prem?: boolean } = {}) {
  const s = getState().settings;
  const at = Date.now();
  addLog([{ at, tag, title, body, ...go }]);
  if (go.key) void explain(tag, at, go.key, !!prem);
  speak(title, body);
  toast(title, body);
  // 잠금 화면 알림을 켰으면 휴대폰 알림창은 서버가 맡는다 (두 번 뜨지 않게)
  if ((s.push ? local : s.notify) && "Notification" in window && Notification.permission === "granted") {
    try {
      const reg = await navigator.serviceWorker?.getRegistration();
      await reg?.showNotification(title, { body, tag, icon: "./icon-192.png", data: { at, tag, ...go } });
    } catch {
      /* 화면 안 알림은 이미 떴다 */
    }
  }
}

/** 알림이 지켜보는 지금 값 (가격, 등락률 %, 프리미엄 %) */
export function alertValue(a: Rule): number | null {
  const t = getTicker(a.key), far = t && mk("binance", t.base, "USDT");
  if (!isNow(a.key) || (a.kind === "prem" && !isNow(far!))) return null;
  return valueOf(a, t, getTicker(far!)?.price, usdKrw()?.rate);
}

function check() {
  // 앱이 뒤에 가려져 있으면 혼자 울리고 끝내지 않고, 잠금 화면에 띄울 수 있는 서버에 맡긴다
  const away = document.hidden && pushOn();
  const now = Date.now();
  const hit: string[] = [];
  const st = getState();
  for (const a of st.alerts) {
    if (!a.on || (away && !localOnly(a.key))) continue;
    const t = getTicker(a.key), v = alertValue(a);
    if (!t || v == null || !met(a, v)) continue;
    if (a.lastAt && now - a.lastAt < a.every * 60_000) continue;
    hit.push(a.id);
    const m = ringText(a, v, t.price, exOf(t.ex).name);
    void ring(m.title, m.body, a.id, localOnly(a.key), { key: a.key, price: t.price, prem: a.kind === "prem" });
  }
  if (hit.length)
    update((s) => ({ alerts: s.alerts.map((a) => (hit.includes(a.id) ? { ...a, lastAt: now, on: a.every > 0 } : a)) }));
  if (st.settings.surge && !away) surge(st.settings, now);
}

/* 급등·급락: 최근 5분의 최저·최고가와 비교, 같은 코인은 30분에 한 번 */
const hist: Partial<Record<ExId, { at: number; p: Map<string, number> }[]>> = {};
const told = new Map<string, number>();
export const jumpPlaces = (s: Settings) => (s.surge ? ([["upbit", s.jumpUpbit], ["bithumb", s.jumpBithumb]] as [ExId, boolean][]).filter((x) => x[1]).map((x) => x[0]) : []);
function surge(s: Settings, now: number) {
  for (const ex of jumpPlaces(s)) {
    const cur = new Map(tickersOf(ex).filter((t) => isNow(t.key)).map((t) => [t.key, t.price]));
    if (!cur.size) continue;
    let past = (hist[ex] ?? []).filter((h) => now - h.at < 5.5 * 60_000);
    if (!past.length || now - past[past.length - 1].at > 30_000) past = [...past, { at: now, p: cur }];
    hist[ex] = past;
    for (const dir of ["up", "down"] as const) {
      if (!(dir === "up" ? s.jumpUp : s.jumpDown)) continue;
      const list = moves(past.map((h) => h.p), cur, s.surge, dir).filter((x) => now - (told.get(dir + x.key) ?? 0) >= 30 * 60_000);
      if (!list.length) continue;
      list.forEach((x) => told.set(dir + x.key, now));
      const m = moveText(exOf(ex).name, dir, list);
      void ring(m.title, m.body, `jump-${ex}-${dir}`, false, { key: list.length === 1 ? list[0].key : undefined });
    }
  }
}

export function startAlerts() {
  void loadClips();
  const held = new Map<ExId, () => void>();
  const need = () => {
    const s = getState();
    const want = new Set<ExId>(s.alerts.filter((a) => a.on).map((a) => parseKey(a.key).ex));
    jumpPlaces(s.settings).forEach((ex) => want.add(ex));
    if (s.alerts.some((a) => a.on && a.kind === "prem")) want.add("binance");
    want.forEach((ex) => held.has(ex) || held.set(ex, hold(ex)));
    held.forEach((off, ex) => want.has(ex) || (off(), held.delete(ex)));
  };
  need();
  subscribe(need);
  onTick(check);
  addEventListener("pointerdown", unlock, { once: true });
}
