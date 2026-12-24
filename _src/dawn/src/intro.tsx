import { animate, createScope, createTimeline, stagger, utils } from "animejs";
import { useEffect, useRef, useState } from "react";
import { Btn } from "./ui";
import { Vehicle } from "./scene";
import { won } from "./fmt";

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const Boxes = ({ n }: { n: number }) => <>{Array.from({ length: n }, (_, i) => <i key={i} className="fbox" style={{ left: `${(i * 37) % 96}%`, width: 26 + (i * 13) % 34, height: 22 + (i * 11) % 26 }} />)}</>;

/** 제목 화면: 상자 글자가 하나씩 쿵 떨어지고 해가 뜬다 */
export function Title({ go, cont, hall }: { go: () => void; cont?: { label: string; on: () => void }; hall: { title: string; worth: number; saved: number }[] }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (calm()) return;
    const sc = createScope({ root: el }).add(() => {
      createTimeline({ defaults: { ease: "outExpo" } })
        .add(".t-sun", { translateY: [150, 0], scale: [.6, 1], duration: 2200 }, 0)
        .add(".t-ch", { translateY: [-420, 0], rotate: () => [utils.random(-50, 50), utils.random(-3, 3)], opacity: [0, 1], duration: 900, delay: stagger(95), ease: "outBounce" }, 150)
        .add(".t-road", { scaleX: [0, 1], duration: 700 }, 700)
        .add(".t-car", { translateX: [-420, 0], duration: 1300, ease: "outQuint" }, 900)
        .add(".t-in", { translateY: [24, 0], opacity: [0, 1], duration: 700, delay: stagger(90) }, 1250);
      animate(".t-car-in", { translateY: [0, -2.5], duration: 190, loop: true, alternate: true, ease: "inOutSine" });
    });
    return () => sc.revert();
  }, []);
  return <main ref={el} className="title">
    <div className="t-sun" />
    <h1 aria-label="두 번째 새벽">{["두번째", "새벽"].map((w) => <span key={w} className="t-row" aria-hidden="true">{[...w].map((c, i) => <span key={i} className="t-ch">{c}</span>)}</span>)}</h1>
    <div className="t-mid"><svg viewBox="0 0 390 96" aria-hidden="true"><rect className="t-road" y={76} width={390} height={20} fill="#0c0f1c" /><g className="t-car"><g className="t-car-in"><g transform="translate(150 76) scale(1.25)"><path d="M52 -12 L200 -30 V16 L52 -4Z" fill="#ffe98a" opacity=".35" /><Vehicle id="cold" /></g></g></g></svg></div>
    <div className="t-foot"><p className="t-in">새벽배송 기사, 1998년으로 돌아가다</p>
      {cont && <div className="t-in"><Btn kind="sun" className="wide" onClick={cont.on}>이어서 하기 <small>{cont.label}</small></Btn></div>}
      <div className="t-in"><Btn kind={cont ? "line" : "sun"} className={cont ? "wide ghost" : "wide"} onClick={go}>{cont ? "처음부터 새로" : "시작하기"}</Btn></div>
      {hall.length > 0 && <ol className="t-in hall" aria-label="지난 생 기록">{hall.slice(0, 3).map((h, i) => <li key={i}><b>{h.title}</b><span className="num">{won(h.worth)}원 · 구한 사람 {h.saved}</span></li>)}</ol>}
      <p className="t-in tiny">실제 역사의 큰 흐름을 본떠 지어낸 이야기예요. 회사와 시세는 가상이고, 투자 조언이 아니에요.</p></div>
  </main>;
}

export function Intro({ done }: { done: () => void }) {
  const el = useRef<HTMLDivElement>(null), yr = useRef<HTMLDivElement>(null), [end, setEnd] = useState(calm());
  useEffect(() => {
    if (calm()) return; const y = { v: 2026 };
    const sc = createScope({ root: el }).add(() => {
      const say = (tl: ReturnType<typeof createTimeline>, c: string, at: number, hold: number) => tl.add(c, { opacity: [0, 1], translateY: [14, 0], duration: 600 }, at).add(c, { opacity: 0, translateY: -10, duration: 400 }, at + hold);
      const tl = createTimeline({ defaults: { ease: "outCubic" }, onComplete: () => setEnd(true) });
      say(tl, ".i1", 200, 1900); say(tl, ".i2", 2300, 2100); say(tl, ".i3", 4600, 1700);
      tl.add(".i-lamp", { opacity: [.9, .2, .8, 0], duration: 1500 }, 4500)
        .add(".i-year", { opacity: [0, 1], scale: [.5, 1], duration: 500 }, 6300)
        .add(y, { v: 1998, duration: 2900, ease: "inOutQuart", onUpdate: () => { if (yr.current) yr.current.textContent = String(Math.round(y.v)); } }, 6500)
        .add(".fbox", { translateY: ["110vh", "-30vh"], rotate: () => utils.random(-540, 540), duration: () => utils.random(1100, 2300), delay: stagger(65), ease: "inOutSine" }, 6400)
        .add(".i-dawn", { opacity: [0, 1], duration: 1600 }, 8900)
        .add(".i-year", { scale: 1.12, duration: 900, ease: "outElastic(1,.5)" }, 9400);
    });
    return () => sc.revert();
  }, []);
  return <main ref={el} className="intro" onClick={() => !end && setEnd(true)}>
    <div className="i-lamp" />{!end && <Boxes n={26} />}<div className="i-dawn" style={end ? { opacity: 1 } : undefined} />
    {!end && <><p className="i-say i1">2026년 12월, 새벽 4시 10분</p><p className="i-say i2">오늘의 마지막 상자.<br />눈이 자꾸 감긴다.</p><p className="i-say i3">잠깐만… 딱 1분만.</p><div ref={yr} className="i-year num">2026</div><button type="button" className="skip" onClick={() => setEnd(true)}>건너뛰기</button></>}
    {end && <div className="i-end"><div className="i-year num" style={{ opacity: 1, position: "static" }}>1998</div><p>눈을 뜨니 스무 살.<br />주머니에 <b>30만원</b>, 낡은 오토바이 한 대.</p><p>28년의 기억은 <b>군데군데 흐릿하다.</b></p>
      <p>이번에는 돈도, <b>놓쳐 버린 세 사람</b>도<br />놓치지 않을 거다.</p><Btn kind="ink" className="wide" onClick={done}>첫 새벽으로</Btn></div>}
  </main>;
}
