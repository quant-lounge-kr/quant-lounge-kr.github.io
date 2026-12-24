// 알림을 한국어로 읽어 준다. 폰에 들어 있는 목소리를 쓰고, 글을 밖으로 보내지 않는다
import { koName } from "./market";
import { dirOf } from "./rule";
import { getState } from "./store";

const synth: SpeechSynthesis | undefined = window.speechSynthesis;
export const canSpeak = !!synth && "SpeechSynthesisUtterance" in window;
// 아이폰은 앱이 뒤에 있으면 읽지 못하고, 다시 열 때 옛 알림을 몰아 읽는다
const apple = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

const UNIT: Record<string, string> = { KRW: "원", USD: "달러", USDT: "달러", USDC: "달러", BTC: "비트코인" };
/** 67,611,440 → 6,761만 (끝자리까지 읽으면 너무 길다) */
function short(text: string, unit: string) {
  const n = Number(text.replace(/,/g, ""));
  if (unit !== "원" || !(n >= 1e6)) return text;
  const man = Math.round(n / 1e4), eok = Math.floor(man / 1e4);
  return [eok && `${eok}억`, man % 1e4 && `${(man % 1e4).toLocaleString("en-US")}만`].filter(Boolean).join(" ");
}
/** 먼저 외치는 말. 물결표는 기호 이름으로 읽는 폰이 있어 소리 나는 대로 늘여 적고, 높낮이와 빠르기로 흥을 낸다 */
export const CHEER = {
  up: { text: "취금이뉘이이이!!", pitch: 1.7, rate: 1.1 },
  down: { text: "롱충이, 꽈추함 볼까아?", pitch: 0.7, rate: 0.95 },
};
/** 알림 글을 귀로 듣기 좋은 말로 바꾼다 */
export function spoken(title: string, body: string): string {
  return [title, body].join("\n")
    .replace(/([\d,]+(?:\.\d+)?) ?(KRW|USDT|USDC|USD|BTC|원)(?![A-Za-z])/g, (_, n, u) => `${short(n, UNIT[u] ?? u)} ${UNIT[u] ?? u}`)
    .replace(/(^|[\s,])([A-Z0-9]*[A-Z][A-Z0-9]*)(?= [\d+-]| 프리미엄)/g, (_, a, c) => a + (koName(c) || c))
    .replace(/\+([\d,.]+)%/g, "플러스 $1퍼센트").replace(/-([\d,.]+)%/g, "마이너스 $1퍼센트").replace(/%/g, "퍼센트")
    .replace(/[()]/g, " ").replace(/ [·/] |\n/g, ". ").replace(/ +/g, " ").replace(/ \./g, ".").trim();
}

let ready = false;
/** 아이폰은 한 번 눌러야 말할 수 있다 */
export function unlockVoice() {
  if (ready || !canSpeak || !getState().settings.voice) return;
  ready = true;
  const u = new SpeechSynthesisUtterance(" ");
  u.volume = 0;
  synth!.speak(u);
}

let waiting = 0;
const keep = new Set<SpeechSynthesisUtterance>();
export function say(title: string, body: string, delay = 0, cheer = true) {
  if (!canSpeak || (apple && document.hidden)) return;
  // 한꺼번에 많이 울리면 세 개까지만 읽는다
  if (waiting >= 3) return;
  waiting++;
  setTimeout(() => {
    if (apple && document.hidden) return void waiting--;
    const dir = cheer ? dirOf(title + body) : undefined, shout = dir && CHEER[dir];
    const v = synth!.getVoices().filter((x) => x.lang.replace("_", "-").startsWith("ko"));
    const best = v.find((x) => x.default) ?? v.find((x) => x.localService) ?? v[0];
    const talk = (text: string, pitch = 1, rate = 1) => {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "ko-KR";
      u.pitch = pitch;
      u.rate = rate;
      if (best) u.voice = best;
      return u;
    };
    const u = talk(spoken(title, body)), yell = shout && talk(shout.text, shout.pitch, shout.rate);
    // 다 읽기 전에 치워지면 끝났다는 신호가 안 오는 브라우저가 있다
    keep.add(u);
    const end = () => void (keep.delete(u) && waiting--);
    u.onend = u.onerror = end;
    setTimeout(end, 30_000);
    synth!.resume();
    if (yell) {
      keep.add(yell);
      yell.onend = yell.onerror = () => void keep.delete(yell);
      synth!.speak(yell);
    }
    synth!.speak(u);
  }, delay);
}
export function hush() {
  if (canSpeak) synth!.cancel();
}
/** 들어 보기 준비: 누른 순간 빈 말을 해 두어야 아이폰이 뒤이은 말을 허락한다 */
export function fresh() {
  if (!canSpeak) return;
  hush();
  waiting = 0;
  keep.clear();
  ready = false;
  unlockVoice();
}

export function startVoice() {
  if (!canSpeak) return;
  synth!.getVoices(); // 목소리 목록을 미리 불러 둔다
  addEventListener("pointerup", unlockVoice);
  if (apple) document.addEventListener("visibilitychange", () => document.hidden && hush());
  // 서버가 보낸 알림. 앱이 직접 울리는 것은 앱이 읽으므로, 서버만 보내는 것(브리핑·시험·멈춤)이나 앱이 뒤에 있을 때만 읽는다
  navigator.serviceWorker?.addEventListener("message", (e) => {
    const d = e.data;
    if (d?.t !== "push" || !getState().settings.voice) return;
    if (document.hidden || /^(brief|test|down-)/.test(d.tag)) say(String(d.title), String(d.body), 600);
  });
}
