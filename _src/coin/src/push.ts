// 폰을 잠가도 오는 알림: 이 기기의 푸시 주소와 알림 조건만 서버에 맡긴다
import { useSyncExternalStore } from "react";
import { localOnly, SERVER } from "./market";
import { addLog } from "./inbox";
import { getState, isKey, setSetting, subscribe, update } from "./store";

const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const installed = matchMedia("(display-mode: standalone)").matches || (navigator as any).standalone === true;
export const needsInstall = ios && !installed;
const able = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

export type PushState = "off" | "on" | "trouble";
let state: PushState = getState().settings.push ? "on" : "off";
const subs = new Set<() => void>();
const setState = (s: PushState) => s !== state && ((state = s), subs.forEach((f) => f()));
/** 서버가 대신 지켜보고 있는지 */
export const pushOn = () => state === "on";
export const usePush = () => useSyncExternalStore((f) => (subs.add(f), () => void subs.delete(f)), () => state);

async function call(path: string, body?: unknown) {
  const text = body ? JSON.stringify(body) : "";
  // keepalive: 저장하고 바로 폰을 잠가도 끝까지 보낸다 (64KB 까지만 된다)
  const r = await fetch(SERVER + path, text ? { method: "POST", headers: { "Content-Type": "application/json" }, body: text, keepalive: text.length < 30_000, signal: AbortSignal.timeout(12_000) } : { signal: AbortSignal.timeout(12_000) });
  if (!r.ok) throw new Error("server " + r.status);
  return r.json();
}
const bytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

/** 안드로이드·컴퓨터 크롬이 주는 설치 창 */
let prompt: (Event & { prompt: () => Promise<unknown> }) | null = null;
addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  prompt = e as any;
  subs.forEach((f) => f());
});
addEventListener("appinstalled", () => ((prompt = null), subs.forEach((f) => f())));
const canPrompt = () => !!prompt;
/** 설치 창을 띄울 수 있는지 */
export const useInstall = () => useSyncExternalStore((f) => (subs.add(f), () => void subs.delete(f)), canPrompt);
export const install = () => void prompt?.prompt().then(() => ((prompt = null), subs.forEach((f) => f())));

/** 시험 알림. 실패하면 까닭을 돌려준다 */
export async function testPush(): Promise<string | null> {
  try {
    const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
    if (!sub) return "이 기기의 알림 등록이 풀렸어요. 껐다가 다시 켜 주세요.";
    await call("/test", { sub: sub.toJSON() });
    return null;
  } catch {
    return "10초 뒤에 다시 눌러 주세요. 계속 안 되면 알림을 껐다가 다시 켜 주세요.";
  }
}
/** 브리핑을 지금 한 번 받아 본다 */
export async function testBrief(): Promise<string | null> {
  try {
    if (!(await syncPush())) return "알림 서버와 잠깐 끊겼어요. 잠시 뒤에 다시 눌러 주세요.";
    const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
    await call("/brief", { sub: sub!.toJSON() });
    return null;
  } catch {
    return "10초 뒤에 다시 눌러 주세요.";
  }
}
/** 서버가 마지막으로 가격을 확인한 시각 */
export const lastCheck = () => call("/").then((r) => (r.last?.at as number) ?? 0, () => 0);

/** 켜기. 실패하면 사용자에게 보여 줄 까닭을 돌려준다 */
export async function enablePush(): Promise<string | null> {
  if (needsInstall) return "아이폰은 홈 화면에 추가한 앱에서만 켤 수 있어요. 사파리 공유 버튼 → 홈 화면에 추가를 눌러 주세요.";
  if (!able) return "이 브라우저는 잠금 화면 알림을 지원하지 않아요.";
  if ((await Notification.requestPermission()) !== "granted") return "알림 권한이 꺼져 있어요. 휴대폰 설정에서 이 앱의 알림을 켜 주세요.";
  try {
    const { key } = await call("/key");
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    // 서버 열쇠가 바뀌었으면 예전 주소로는 못 받는다
    const cur = sub?.options.applicationServerKey;
    if (sub && cur && btoa(String.fromCharCode(...new Uint8Array(cur))) !== btoa(String.fromCharCode(...bytes(key)))) {
      await sub.unsubscribe();
      sub = null;
    }
    sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) });
    setSetting("push", true);
    setState("on");
    if (!(await syncPush())) throw new Error("sync");
    await call("/test", { sub: sub.toJSON() });
    return null;
  } catch {
    setSetting("push", false);
    setState("off");
    return "알림 서버에 연결하지 못했어요. 잠시 뒤에 다시 켜 주세요.";
  }
}
export async function disablePush() {
  setSetting("push", false);
  setState("off");
  try {
    const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
    if (sub) {
      await call("/off", { sub: sub.toJSON() }).catch(() => {});
      await sub.unsubscribe();
    }
  } catch {
    /* 이 기기에서 끈 상태는 이미 저장했다 */
  }
}

let busy = false, again = false;
/** 급등·급락과 브리핑 조건. 관심 코인 이름은 브리핑을 켰을 때만 보낸다 */
function extra(st = getState()) {
  const s = st.settings;
  return {
    surge: s.surge, jump: (s.jumpUp ? "u" : "") + (s.jumpDown ? "d" : "") + (s.jumpUpbit ? "k" : "") + (s.jumpBithumb ? "b" : ""),
    brief: s.brief ? s.briefAt : -1, favs: s.brief ? [...new Set(st.favs.map((k) => k.split("|")[1]))].filter((b) => !/^(USDT|USDC|BTC)$/.test(b)) : [],
  };
}
/** 알림 조건을 서버와 맞추고, 앱이 닫힌 사이 울린 기록을 받아 온다 */
export async function syncPush(): Promise<boolean> {
  if (!getState().settings.push || !able) return false;
  if (busy) return (again = true);
  busy = true;
  let ok = false;
  try {
    const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
    if (!sub) {
      // 휴대폰 설정에서 권한을 끈 경우
      setSetting("push", false);
      setState("off");
      return false;
    }
    const s = getState();
    const r = await call("/sync", { sub: sub.toJSON(), ...extra(s), logN: s.logN, alerts: s.alerts.filter((a) => !localOnly(a.key)) });
    const got = new Map<string, { on: boolean; lastAt: number; rev: number }>(r.alerts.map((a: any) => [a.id, a]));
    const next = getState().alerts.map((a) => {
      const g = got.get(a.id);
      if (!g || g.rev !== (a.rev ?? 0) || (g.on === a.on && g.lastAt === (a.lastAt ?? 0))) return a;
      return { ...a, on: a.on && g.on, lastAt: Math.max(a.lastAt ?? 0, g.lastAt) || undefined };
    });
    if (next.some((a, i) => a !== getState().alerts[i])) {
      sent = shape(next);
      update(() => ({ alerts: next }));
    }
    if (r.log?.length) addLog(r.log.map((x: any) => ({ at: x.at, tag: x.tag, title: x.title, body: x.body, key: isKey(x.key) ? x.key : undefined, price: x.price || undefined })), r.log[r.log.length - 1].n);
    setState("on");
    ok = true;
  } catch {
    setState("trouble");
  } finally {
    busy = false;
    if (again) {
      again = false;
      void syncPush();
    }
  }
  return ok;
}
// 서버에 보낼 것만 견주어 쓸데없는 동기화를 줄인다
const shape = (a = getState().alerts) => JSON.stringify([a, extra()]);
let sent = "";
/** 알림에 내 수익률을 붙일 수 있게 평균 매수가를 이 기기의 서비스 워커에만 알려 준다 (서버로는 보내지 않는다) */
let kept: string | null = null;
function keepMine() {
  const s = getState(), text = JSON.stringify(s.settings.hideAmount ? {} : Object.fromEntries(s.holdings.map((h) => [h.key, h.avg])));
  if (text === kept || !("caches" in window)) return;
  kept = text;
  void caches.open("lounge-coin-mine").then((c) => c.put("./mine.json", new Response(text))).catch(() => (kept = null));
}
export function startPush() {
  keepMine();
  subscribe(keepMine);
  let timer = 0;
  sent = shape();
  subscribe(() => {
    const s = shape();
    if (s === sent) return;
    sent = s;
    clearTimeout(timer);
    timer = window.setTimeout(() => void syncPush(), 600);
  });
  void syncPush();
  document.addEventListener("visibilitychange", () => {
    // 저장 직후 폰을 잠가도 조건이 서버에 가도록 기다리지 않고 보낸다
    clearTimeout(timer);
    void syncPush();
  });
  addEventListener("online", () => void syncPush());
  // 서버가 알림을 보냈으면 알림함도 바로 채운다 (서버가 적을 틈을 잠깐 준다)
  navigator.serviceWorker?.addEventListener("message", (e) => e.data?.t === "push" && setTimeout(() => void syncPush(), 1500));
}
