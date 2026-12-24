import { createTimeline, stagger } from "animejs";
import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { startAlerts } from "./alerts";
import { Detail } from "./detail";
import { ensure, loadFx } from "./market";
import { MarketView } from "./market-view";
import { AlertForm, AlertsView, AssetForm, AssetsView, Pick, SettingsView } from "./mine";
import { useStore } from "./store";
import { AnimatePresence, Icon, motion, MotionConfig, spring, Toasts, useStack, type View } from "./ui";

/** 로고 인트로: 시세 선이 그려지고, 끝에 '지금'을 뜻하는 점이 찍힌다 */
function Intro({ done }: { done: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const tl = createTimeline({ defaults: { ease: "outExpo" }, onComplete: done });
    tl.add(el.querySelector("path")!, { strokeDashoffset: [100, 0], duration: 720, ease: "inOutQuart" })
      .add(el.querySelector(".dot")!, { scale: [0, 1], duration: 620, ease: "outBack(2.4)" }, 560)
      .add(el.querySelector(".ring")!, { scale: [0.6, 3.2], opacity: [0.7, 0], duration: 900 }, 620)
      .add(el.querySelectorAll("b i"), { translateY: ["110%", "0%"], duration: 620, delay: stagger(32) }, 420)
      .add(el, { opacity: 0, duration: 260, ease: "inQuad" }, 1450);
    return () => void tl.revert();
  }, []);
  return (
    <div className="intro" ref={ref} onClick={done} aria-hidden="true">
      <svg width="96" height="96" viewBox="0 0 84 84" overflow="visible">
        <path d="M12 60L31 40L45 51L67 25" pathLength="100" strokeDasharray="100" />
        <circle className="ring" cx="67" cy="25" r="8" /><circle className="dot" cx="67" cy="25" r="8" />
      </svg>
      <b>{[..."코인 라운지"].map((c, i) => <span key={i}><i>{c === " " ? "\u00a0" : c}</i></span>)}</b>
    </div>
  );
}

function useAppearance() {
  const { theme, color, awake } = useStore((s) => s.settings);
  useEffect(() => {
    const m = matchMedia("(prefers-color-scheme: light)");
    const set = () => {
      const light = theme === "light" || (theme === "system" && m.matches);
      document.documentElement.dataset.theme = light ? "light" : "dark";
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", light ? "#f5f4f1" : "#0c0d0f");
    };
    set();
    m.addEventListener("change", set);
    return () => m.removeEventListener("change", set);
  }, [theme]);
  useEffect(() => void (document.documentElement.dataset.color = color), [color]);
  useEffect(() => {
    if (!awake || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null, on = true;
    const get = () => !document.hidden && navigator.wakeLock.request("screen").then((l) => (on ? (lock = l) : void l.release()), () => {});
    void get();
    document.addEventListener("visibilitychange", get);
    return () => {
      on = false;
      document.removeEventListener("visibilitychange", get);
      void lock?.release();
    };
  }, [awake]);
}

const TABS = [["market", "시세"], ["bell", "알림"], ["wallet", "자산"], ["gear", "설정"]] as const;
const render = (v: View) =>
  v.t === "detail" ? <Detail k={v.key} /> : v.t === "pick" ? <Pick v={v} /> : v.t === "alert" ? <AlertForm k={v.key} id={v.id} /> : <AssetForm k={v.key} id={v.id} />;

function App() {
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("market");
  const [intro, setIntro] = useState(() => {
    try {
      if (sessionStorage.getItem("ci") || matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
      sessionStorage.setItem("ci", "1");
      return true;
    } catch {
      return false;
    }
  });
  const stack = useStack();
  useAppearance();
  useEffect(() => void document.body.classList.toggle("lock", stack.length > 0), [stack.length > 0]);
  return (
    <MotionConfig reducedMotion="user">
      <main inert={stack.length > 0}>
        <motion.div key={tab} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.18 }}>
          {tab === "market" ? <MarketView /> : tab === "bell" ? <AlertsView /> : tab === "wallet" ? <AssetsView /> : <SettingsView />}
        </motion.div>
      </main>
      <nav className="tabs" aria-label="메뉴" inert={stack.length > 0}>
        {TABS.map(([id, l]) => (
          <button key={id} aria-current={tab === id ? "page" : undefined} onClick={() => (setTab(id), scrollTo(0, 0))}>
            {tab === id && <motion.span layoutId="tab" className="tab-bg" transition={spring} />}
            <Icon n={id} /><span>{l}</span>
          </button>
        ))}
      </nav>
      <AnimatePresence>
        {stack.map(({ n, v }, i) => <motion.div key={n} exit={{ opacity: 1 }} inert={i < stack.length - 1}>{render(v)}</motion.div>)}
      </AnimatePresence>
      <Toasts />
      {intro && <Intro done={() => setIntro(false)} />}
    </MotionConfig>
  );
}

ensure("binance");
ensure("upbit");
void loadFx();
setInterval(() => void loadFx(), 30 * 60_000);
startAlerts();
createRoot(document.getElementById("app")!).render(<App />);
if ("serviceWorker" in navigator && location.protocol === "https:") void navigator.serviceWorker.register("./sw.js").catch(() => {});
