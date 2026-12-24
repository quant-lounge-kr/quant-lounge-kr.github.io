// 알림 · 자산 · 설정
import { useEffect, useMemo, useRef, useState } from "react";
import { alertValue, jumpPlaces, play, sample } from "./alerts";
import { Area, AreaChart, ChartTooltip, Grid, PieCenter, PieChart, PieSlice, YAxis } from "./charts";
import * as F from "./fmt";
import { exOf, localOnly, getTicker, koName, krwPer, parseKey, useSlowTick, useTicker, useUsdKrw, hold } from "./market";
import { InboxCard } from "./inbox";
import { Empty, ExchangeList, label } from "./market-view";
import { pretty, receive, send, tidy } from "./move";
import { disablePush, enablePush, install, lastCheck, needsInstall, testBrief, testPush, useInstall, usePush } from "./push";
import { canPrem, goodRule, KINDS, met, ruleText, signed, type Kind } from "./rule";
import { dayOf, realized } from "./history";
import { clean, getState, setSetting, toggleFav, uid, update, useStore, type Alert, type AlertDir, type Holding, type Sale, type Settings } from "./store";
import { Chips, Coin, Icon, motion, nav, Rate, Seg, Sheet, toast, Toggle, tone, type View } from "./ui";
import { canRecord, dropClip, MAX, record, useClips, type Dir } from "./mic";
import { canSpeak, hush } from "./voice";

const EVERY = [{ id: "0", label: "한 번" }, { id: "1", label: "1분마다" }, { id: "5", label: "5분마다" }, { id: "60", label: "1시간마다" }] as const;
const everyText = (n: number) => (n ? `${n === 60 ? "1시간" : n + "분"} 간격으로 반복` : "한 번만");

/* ---------- 코인 고르기 ---------- */
export function Pick({ v }: { v: Extract<View, { t: "pick" }> }) {
  return (
    <Sheet full title={v.title} right={v.then === "fav" ? <button className="link" onClick={nav.close}>완료</button> : undefined}>
      <ExchangeList autoFocus={v.then === "detail"} everywhere mark={v.then === "fav" ? "fav" : "none"}
        onPick={(key) => (v.then === "fav" ? toggleFav(key) : nav.replace({ t: v.then as "detail" | "alert" | "asset", key }))} />
    </Sheet>
  );
}

function Num({ value, onChange, unit, label: l, big, autoFocus }: { value: string; onChange: (s: string) => void; unit: string; label: string; big?: boolean; autoFocus?: boolean }) {
  return (
    <label className={"field" + (big ? " big" : "")}><span>{l}</span>
      <div><input inputMode="decimal" autoComplete="off" value={value} placeholder="0" autoFocus={autoFocus} onChange={(e) => {
        // 콤마가 새로 끼어도 커서가 쓰던 숫자 뒤에 남게 한다
        const el = e.target, left = el.value.slice(0, el.selectionStart ?? el.value.length).replace(/[^\d.]/g, "").length;
        const next = F.typed(el.value);
        onChange(next);
        requestAnimationFrame(() => {
          let i = 0;
          for (let n = 0; i < next.length && n < left; i++) if (next[i] !== ",") n++;
          el.setSelectionRange(i, i);
        });
      }} /><em>{unit}</em></div>
    </label>
  );
}

/* ---------- 알림 ---------- */
export function AlertForm({ k, id }: { k: string; id?: string }) {
  const old = useMemo(() => getState().alerts.find((a) => a.id === id), [id]);
  const t = useTicker(k);
  const { ex, base, quote } = parseKey(k);
  const [kind, setKind] = useState<Kind>(old?.kind ?? "price");
  const [v, setV] = useState(old ? F.plain(Math.abs(old.price)) : "");
  const [every, setEvery] = useState(String(old?.every ?? 0) as (typeof EVERY)[number]["id"]);
  const [dirSet, setDir] = useState<AlertDir | null>(old?.dir ?? null);
  // 프리미엄은 해외보다 쌀 때(마이너스)도 정할 수 있다
  const [minus, setMinus] = useState(old?.kind === "prem" && old.price < 0);
  useEffect(() => (kind === "prem" ? hold("binance") : undefined), [kind]);
  useSlowTick(2000);
  const n = F.num(v);
  const dir: AlertDir = dirSet ?? (kind === "price" && t && n && n < t.price ? "down" : "up");
  const p = kind === "pct" ? (dir === "up" ? n : -n) : kind === "prem" && minus ? -n : n;
  const rule = { key: k, kind, dir, price: p };
  const now = alertValue(rule);
  const good = v !== "" && goodRule(rule);
  const swap = (x: Kind) => (setKind(x), setV(""), setDir(null), setMinus(false));
  const jump = (r: number) => {
    if (kind === "price") {
      if (!t) return;
      // 65,929,770 같은 끝자리 대신 읽기 쉬운 네 자리 유효숫자로
      setV(F.plain(Number((t.price * (1 + r / 100)).toPrecision(4))));
    } else setV(F.plain(Math.abs(r)) || "0");
    setMinus(kind === "prem" && r < 0);
    setDir(kind === "prem" ? (r > (now ?? 0) ? "up" : "down") : r < 0 ? "down" : "up");
  };
  const save = () => {
    const a: Alert = { id: old?.id ?? uid(), ...rule, every: +every, on: true, rev: Date.now() };
    if (getState().alerts.some((x) => x.id !== a.id && x.key === k && x.kind === kind && x.dir === dir && x.price === p)) return toast("같은 알림이 이미 있어요");
    if (!old && getState().alerts.length >= 200) return toast("알림은 200개까지 만들 수 있어요", "안 쓰는 알림을 지우고 다시 해 주세요.");
    const ok = update((s) => ({ alerts: old ? s.alerts.map((x) => (x.id === a.id ? a : x)) : [...s.alerts, a] }));
    toast(ok ? "알림을 켰어요" : "저장 공간이 없어 이번에만 켜져요", `${base} ${ruleText(a)}`);
    nav.close();
  };
  const noPrem = kind === "prem" && t && now == null;
  return (
    <Sheet title={old ? "알림 수정" : "알림 만들기"}>
      <div className="who-line"><Coin base={base} /><div><b>{label(k)}</b><small>{exOf(ex).name} · 지금 <span className="num">{kind !== "price" ? (now == null ? "–" : signed(now)) : t ? F.price(t.price, quote) : "–"}</span></small></div></div>
      <div className="kind"><Seg id="kind-al" label="알림 종류" value={kind} onChange={swap} items={[{ id: "price", label: "가격" }, { id: "pct", label: "등락률" }, ...(canPrem(k) ? [{ id: "prem" as const, label: "프리미엄" }] : [])]} /></div>
      <Num big label={kind === "price" ? "목표 가격" : kind === "pct" ? "몇 % 움직이면" : "프리미엄 몇 %"} value={v} onChange={(s) => (setV(s), kind === "price" && setDir(null))} unit={kind === "price" ? quote : "%"} autoFocus={!old} />
      <div className="quick" aria-label="빠르게 고르기">
        {(kind === "price" ? [-5, -3, -1, 1, 3, 5] : kind === "pct" ? [-10, -5, -3, 3, 5, 10] : [-2, -1, 0, 1, 3, 5]).map((r) => <button key={r} disabled={!t} onClick={() => jump(r)} className={"num " + tone(r)}>{r > 0 ? "+" : ""}{r}%</button>)}
      </div>
      {kind === "prem" && <div className="opt"><span>국내가</span><Seg id="minus" label="해외와 비교" value={minus ? "m" : "p"} onChange={(x) => setMinus(x === "m")} items={[{ id: "p", label: "더 비쌈 (+)" }, { id: "m", label: "더 쌈 (−)" }]} /></div>}
      <div className="opt"><span>언제</span><Seg id="dir" label="조건" value={dir} onChange={setDir} items={kind === "pct" ? [{ id: "up", label: "오르면" }, { id: "down", label: "내리면" }] : [{ id: "up", label: "이상이면" }, { id: "down", label: "이하면" }]} /></div>
      <div className="opt"><span>반복</span><Seg id="every" label="반복" value={every} onChange={setEvery} items={[...EVERY]} /></div>
      {kind === "pct" && <p className="note">앱에 보이는 등락률({exOf(ex).basis})을 기준으로 해요.</p>}
      {kind === "prem" && <p className="note">{noPrem ? "바이낸스에 없는 코인이거나 시세를 받는 중이라 지금은 비교할 수 없어요." : "바이낸스 가격에 환율을 곱한 값과 비교해요."}</p>}
      {good && met(rule, now) && <p className="note">지금 이미 조건에 맞아서 저장하면 바로 울려요.</p>}
      {localOnly(k) && <p className="note">{exOf(ex).name}은 서버 접속을 막아 둬서, 이 알림은 앱을 열어 둔 동안에만 울려요.</p>}
      <div className="actions"><button className="btn" disabled={!good} onClick={save}>{old ? "수정하고 켜기" : "알림 켜기"}</button></div>
    </Sheet>
  );
}
/** 잠금 화면 알림 켜기. 못 켜는 상황이면 까닭과 방법을 그 자리에서 보여 준다 */
/** 홈 화면에 추가하는 방법 (아이폰) */
export function InstallGuide() {
  return (
    <Sheet title="앱으로 설치하기">
      <ol className="steps">
        <li><b>사파리로 이 화면을 열어요</b><small>카카오톡 같은 앱 안에서 열었다면 사파리로 다시 열어 주세요.</small></li>
        <li><b><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 15V3m0 0L8 7m4-4 4 4M7 11H5v10h14V11h-2" /></svg>공유 버튼을 눌러요</b><small>화면 아래나 위에 있어요. 안 보이면 ··· 버튼 안을 봐 주세요.</small></li>
        <li><b>‘홈 화면에 추가’를 눌러요</b><small>목록을 아래로 내리면 나와요.</small></li>
        <li><b>새로 생긴 앱을 열고 알림을 켜요</b><small>알림 화면의 ‘폰을 잠가도 알림 받기’예요.</small></li>
      </ol>
      <p className="note">사파리에서 저장한 관심코인과 자산은 새 앱에 자동으로 옮겨지지 않아요. 설정의 ‘다른 폰으로 옮기기’로 가져올 수 있어요.</p>
      <div className="actions"><button className="btn" onClick={nav.close}>알겠어요</button></div>
    </Sheet>
  );
}

/** 백업 내용으로 바꾼다. 이 기기의 잠금 화면 알림 상태는 그대로 둔다 */
function apply(text: string) {
  const raw = JSON.parse(text);
  if (raw?.v !== 1 || !Array.isArray(raw.favs)) throw new Error();
  const before = getState(), next = clean(raw);
  update(() => ({ ...next, settings: { ...next.settings, push: before.settings.push }, alerts: next.alerts.map((a) => ({ ...a, rev: Date.now() })) }));
  return () => update(() => before);
}

/** 다른 폰으로 옮기기 */
export function Move() {
  const [code, setCode] = useState("");
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const run = (f: () => Promise<void>) => async () => {
    if (busy) return;
    setBusy(true);
    await f().catch(() => toast("서버에 연결하지 못했어요", "잠시 뒤에 다시 해 주세요."));
    setBusy(false);
  };
  const give = run(async () => setCode(await send(JSON.stringify(getState()))));
  const take = run(async () => {
    const text = await receive(typed);
    if (!text) return toast("코드가 맞지 않아요", "10분이 지났거나 이미 쓴 코드일 수 있어요. 새 코드를 만들어 주세요.");
    const undo = apply(text);
    nav.close();
    toast("모두 옮겨 왔어요", undefined, undo);
  });
  return (
    <Sheet title="다른 폰으로 옮기기">
      <h3>이 폰에서 보내기</h3>
      <section className="card">
        {code ? <><p className="code num" aria-label="옮기기 코드">{pretty(code)}</p><p className="note">새 폰의 이 화면에 적어 주세요. 10분 동안 한 번만 쓸 수 있어요.</p></>
          : <p className="note">관심코인, 알림, 자산, 설정을 이 폰에서 잠근 뒤 10분만 맡겨 둬요. 코드를 모르면 서버도 열어 볼 수 없어요.</p>}
        <button className="btn ghost" disabled={busy} onClick={give}>{code ? "새 코드 만들기" : "코드 만들기"}</button>
      </section>
      <h3>다른 폰에서 가져오기</h3>
      <section className="card">
        <label className="field"><span>코드 12자리</span><div><input value={pretty(typed)} placeholder="ABCD-EFGH-JKMN" autoComplete="off" autoCapitalize="characters" autoCorrect="off" spellCheck={false} onChange={(e) => setTyped(tidy(e.target.value))} /></div></label>
        <p className="note">지금 이 폰의 내용은 가져온 내용으로 바뀌어요.</p>
        <button className="btn" disabled={busy || typed.length < 12} onClick={take}>가져오기</button>
      </section>
    </Sheet>
  );
}

function PushCard() {
  const st = usePush();
  const awake = useStore((s) => s.settings.awake);
  const [busy, setBusy] = useState(false);
  const [seen, setSeen] = useState(0);
  const [quiet, setQuiet] = useState(false);
  const active = useStore((s) => jumpPlaces(s.settings).length > 0 || s.alerts.some((a) => a.on && !localOnly(a.key)));
  useEffect(() => {
    setQuiet(false);
    if (st !== "on") return;
    let on = true;
    const from = Date.now();
    const go = () => void lastCheck().then((at) => {
      if (!on) return;
      setSeen(at);
      // 막 켠 알림은 서버가 첫 확인을 할 시간을 준다
      setQuiet(active && at > 0 && Date.now() - from > 45_000 && Date.now() - at > 180_000);
    });
    const id = setInterval(go, 60_000);
    go();
    return () => ((on = false), clearInterval(id));
  }, [st, active]);
  const test = async () => {
    const why = await testPush();
    toast(why ? "시험 알림을 못 보냈어요" : "시험 알림을 보냈어요", why ?? "몇 초 안에 안 오면 휴대폰 설정에서 이 앱의 알림이 켜져 있는지 봐 주세요.");
  };
  const flip = async (on: boolean) => {
    if (busy) return;
    setBusy(true);
    if (on) {
      const why = await enablePush();
      if (why) toast("아직 켤 수 없어요", why);
    } else await disablePush();
    setBusy(false);
  };
  return (
    <section className="card lines">
      <div className="line"><div><b>폰을 잠가도 알림 받기</b>
        <small>{busy ? "연결하는 중이에요" : st === "trouble" ? "서버와 잠깐 끊겼어요. 다시 잇는 중이에요" : quiet ? "서버가 가격을 못 보고 있어요. 앱을 열어 두면 울려요" : st === "on" ? (seen && Date.now() - seen < 120_000 ? `켜져 있어요. ${F.when(new Date(seen), true)}에 가격을 확인했어요` : "켜져 있어요. 20초마다 가격을 확인해요") : needsInstall ? "먼저 홈 화면에 앱을 추가해야 해요" : "앱을 닫아도 서버가 대신 지켜봐요"}</small></div>
        {needsInstall ? <button className="link" onClick={() => nav.open({ t: "install" })}>방법 보기</button> : <Toggle on={st !== "off"} onChange={flip} label="폰을 잠가도 알림 받기" />}</div>
      {st === "on" && <div className="line"><div><b>잘 오는지 확인</b><small>누르고 바로 폰을 잠가 보세요</small></div><button className="link" onClick={test}>시험 알림</button></div>}
      {st === "off" && <div className="line"><div><b>화면 켜 두기</b><small>알림은 앱을 화면에 열어 둔 동안 울려요</small></div>
        <Toggle on={awake} onChange={(v) => setSetting("awake", v)} label="화면 켜 두기" /></div>}
    </section>
  );
}
/** 아침 브리핑과 급등·급락: 가격을 정하지 않아도 오는 알림 */
function AutoCard() {
  const s = useStore((x) => x.settings);
  const st = usePush();
  const flip = (on: boolean) => {
    if (on && st === "off") return toast("먼저 잠금 화면 알림을 켜 주세요", needsInstall ? "홈 화면에 앱을 추가한 뒤 ‘폰을 잠가도 알림 받기’를 켜면 돼요." : "바로 위 ‘폰을 잠가도 알림 받기’예요.");
    setSetting("brief", on);
  };
  const now = async () => {
    const why = await testBrief();
    toast(why ? "브리핑을 못 보냈어요" : "브리핑을 보냈어요", why ?? "몇 초 안에 알림으로 와요.");
  };
  // 짝을 모두 끄면 받을 것이 없으므로 통째로 끈다
  const pair = (k: "jumpUp" | "jumpDown" | "jumpUpbit" | "jumpBithumb", other: typeof k) => (v: boolean) => void (v || s[other] ? setSetting(k, v) : setSetting("surge", 0));
  const live = s.brief && st !== "off";
  return (
    <section className="card lines">
      <div className="line"><div><b>매일 브리핑</b><small>{live ? `한국 시간 ${F.clock(s.briefAt)}에 비트코인과 관심 코인을 요약해요` : "정한 시간에 비트코인과 관심 코인을 요약해 드려요"}</small></div><Toggle on={live} onChange={flip} label="매일 브리핑" /></div>
      {live && <div className="line"><label className="time"><span>시간</span><input type="time" value={F.clock(s.briefAt)} onChange={(e) => {
        const [h, m] = e.target.value.split(":").map(Number);
        if (Number.isInteger(h * 60 + m)) setSetting("briefAt", h * 60 + m);
      }} /></label><button className="link" onClick={now}>지금 받아 보기</button></div>}
      <div className="line"><div><b>급등·급락 알림</b><small>{s.surge ? `5분 사이 ${s.surge}% 넘게 움직이면 알려요` : "5분 사이 크게 움직인 코인을 알려 드려요"}</small></div><Toggle on={s.surge > 0} onChange={(v) => setSetting("surge", v ? 5 : 0)} label="급등·급락 알림" /></div>
      {s.surge > 0 && <div className="jump">
        <Chips label="방향" items={[{ label: "급등", on: s.jumpUp, set: pair("jumpUp", "jumpDown") }, { label: "급락", on: s.jumpDown, set: pair("jumpDown", "jumpUp") }]} />
        <Chips label="거래소" items={[{ label: "업비트", on: s.jumpUpbit, set: pair("jumpUpbit", "jumpBithumb") }, { label: "빗썸", on: s.jumpBithumb, set: pair("jumpBithumb", "jumpUpbit") }]} />
        <div className="bar"><span className="sub">움직인 폭</span><Seg small id="surge" label="기준" value={String(s.surge)} onChange={(v) => setSetting("surge", +v)} items={[{ id: "3", label: "3%" }, { id: "5", label: "5%" }, { id: "10", label: "10%" }]} /></div>
      </div>}
    </section>
  );
}
function AlertRow({ a }: { a: Alert }) {
  const t = useTicker(a.key);
  useSlowTick(2000);
  const now = alertValue(a);
  const del = () => {
    const before = getState().alerts;
    update((s) => ({ alerts: s.alerts.filter((x) => x.id !== a.id) }));
    toast("알림을 지웠어요", undefined, () => update(() => ({ alerts: before })));
  };
  return (
    <div className={"al" + (a.on ? "" : " off")}>
      <Toggle on={a.on} label={`${ruleText(a)} 알림`} onChange={(on) => update((s) => ({ alerts: s.alerts.map((x) => (x.id === a.id ? { ...x, on, lastAt: undefined, rev: Date.now() } : x)) }))} />
      <button className="al-main" onClick={() => nav.open({ t: "alert", key: a.key, id: a.id })}>
        <b className="num">{ruleText(a)}</b>
        <small>{t && now != null && (a.kind === "price" ? <>지금보다 <span className="num">{F.pct(a.price / t.price - 1)}</span> · </> : <>지금 <span className="num">{signed(now)}</span> · </>)}{everyText(a.every)}</small>
      </button>
      <button className="ib danger" onClick={del} aria-label="알림 삭제"><Icon n="trash" size={20} /></button>
    </div>
  );
}
export function AlertsView() {
  const alerts = useStore((s) => s.alerts);
  const groups = useMemo(() => {
    const m = new Map<string, Alert[]>();
    alerts.forEach((a) => m.set(a.key, [...(m.get(a.key) ?? []), a]));
    return [...m];
  }, [alerts]);
  const add = () => nav.open({ t: "pick", title: "알림 받을 코인", then: "alert" });
  return (
    <>
      <header className="top"><h1>알림</h1><button className="ib" onClick={add} aria-label="알림 추가"><Icon n="plus" /></button></header>
      <InboxCard />
      <PushCard />
      <AutoCard />
      {groups.map(([k, list]) => {
        const { ex, base } = parseKey(k);
        return (
          <section className="card" key={k}>
            <div className="who-line"><Coin base={base} /><div><b>{label(k)}</b><small>{exOf(ex).name}</small></div><button className="link" onClick={() => nav.open({ t: "alert", key: k })}>추가</button></div>
            {[...list].sort((a, b) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind) || b.price - a.price).map((a) => <AlertRow key={a.id} a={a} />)}
          </section>
        );
      })}
      {!alerts.length && <Empty title="아직 알림이 없어요" body="가격, 등락률, 김치 프리미엄을 정해 두면 그때 알려 드려요."><button className="btn" onClick={add}>첫 알림 만들기</button></Empty>}
    </>
  );
}

/* ---------- 자산 ---------- */
export function AssetForm({ k, id }: { k: string; id?: string }) {
  const same = useMemo(() => getState().holdings.find((h) => (id ? h.id === id : h.key === k)), [k, id]);
  const editing = !!id && !!same;
  const t = useTicker(k);
  const { ex, base, quote } = parseKey(k);
  const [q, setQ] = useState(editing ? F.plain(same!.qty) : "");
  const [a, setA] = useState(editing ? F.plain(same!.avg) : "");
  const qty = F.num(q), avg = F.num(a);
  // 이미 가진 코인을 또 넣으면 평균 매수가를 다시 계산한다
  const next = !editing && same && qty && avg ? { qty: same.qty + qty, avg: (same.qty * same.avg + qty * avg) / (same.qty + qty) } : { qty, avg };
  const save = () => {
    const h: Holding = { id: same?.id ?? uid(), key: k, ...next };
    const ok = update((s) => ({ holdings: same ? s.holdings.map((x) => (x.id === h.id ? h : x)) : [...s.holdings, h] }));
    toast(ok ? "자산을 저장했어요" : "저장 공간이 없어 이번에만 보여요");
    nav.close();
  };
  const del = () => {
    const before = getState().holdings;
    update((s) => ({ holdings: s.holdings.filter((x) => x.id !== same!.id) }));
    toast(`${base}를 자산에서 지웠어요`, undefined, () => update(() => ({ holdings: before })));
    nav.close();
  };
  return (
    <Sheet title={editing ? "자산 수정" : "자산 추가"} right={editing ? <button className="ib danger" onClick={del} aria-label="자산 삭제"><Icon n="trash" size={20} /></button> : undefined}>
      <div className="who-line"><Coin base={base} /><div><b>{label(k)}</b><small>{exOf(ex).name} · 지금 <span className="num">{t ? F.price(t.price, quote) : "–"}</span></small></div></div>
      <Num big label={!editing && same ? "더 산 수량" : "보유 수량"} value={q} onChange={setQ} unit={base} autoFocus={!editing} />
      <Num big label={!editing && same ? "이번 매수가" : "평균 매수가"} value={a} onChange={setA} unit={quote} />
      {t && <div className="quick"><button onClick={() => setA(F.typed(F.price(t.price, quote)))}>지금 가격 넣기</button></div>}
      {qty > 0 && avg > 0 && (
        <dl className="kv sum">
          <div><dt>매수 금액</dt><dd className="num">{F.price(qty * avg, quote)} {quote}</dd></div>
          {!editing && same && <div><dt>합친 뒤</dt><dd className="num">{F.qty(next.qty)} {base} · 평균 {F.price(next.avg, quote)}</dd></div>}
          {t && <div><dt>수익률</dt><dd><Rate r={t.price / next.avg - 1} /></dd></div>}
        </dl>
      )}
      <div className="actions">{editing && <button className="btn ghost" onClick={() => nav.replace({ t: "sell", key: k, id: same!.id })}>팔았어요</button>}<button className="btn" disabled={!(qty > 0 && avg > 0)} onClick={save}>저장</button></div>
    </Sheet>
  );
}
/** 판 것 적기: 실제로 번 돈을 남기고 보유 수량을 줄인다 */
export function SellForm({ k, id }: { k: string; id: string }) {
  const h = useMemo(() => getState().holdings.find((x) => x.id === id), [id]);
  const t = useTicker(k);
  useUsdKrw();
  const { ex, base, quote } = parseKey(k);
  const [q, setQ] = useState("");
  const [p, setP] = useState("");
  if (!h) return null;
  const qty = F.num(q), price = F.num(p), won = krwPer(quote), over = qty > h.qty * (1 + 1e-9);
  const gain = qty * (price - h.avg);
  const save = () => {
    const before = getState();
    const sale: Sale = { id: uid(), key: k, qty: Math.min(qty, h.qty), avg: h.avg, price, won, at: Date.now() };
    const left = h.qty - sale.qty;
    const ok = update((s) => ({ sales: [...s.sales, sale], holdings: left > h.qty * 1e-9 ? s.holdings.map((x) => (x.id === h.id ? { ...x, qty: Number(left.toPrecision(14)) } : x)) : s.holdings.filter((x) => x.id !== h.id) }));
    toast(ok ? "판 기록을 남겼어요" : "저장 공간이 없어 이번에만 보여요", `${base} ${F.qty(sale.qty)}개`, () => update(() => ({ sales: before.sales, holdings: before.holdings })));
    nav.close();
  };
  return (
    <Sheet title="판 코인 적기">
      <div className="who-line"><Coin base={base} /><div><b>{label(k)}</b><small className="num">{exOf(ex).name} · {F.qty(h.qty)}개 · 평균 {F.price(h.avg, quote)}</small></div></div>
      <Num big label="판 수량" value={q} onChange={setQ} unit={base} autoFocus />
      <div className="quick">{([["25%", 0.25], ["50%", 0.5], ["전부", 1]] as const).map(([l, r]) => <button key={l} onClick={() => setQ(F.plain(r === 1 ? h.qty : Number((h.qty * r).toPrecision(10))))}>{l}</button>)}</div>
      <Num big label="판 가격" value={p} onChange={setP} unit={quote} />
      {t && <div className="quick"><button onClick={() => setP(F.typed(F.price(t.price, quote)))}>지금 가격 넣기</button></div>}
      {over && <p className="note" role="alert">가진 수량({F.qty(h.qty)}개)보다 많아요.</p>}
      {qty > 0 && price > 0 && !over && (
        <dl className="kv sum">
          <div><dt>판 금액</dt><dd className="num">{F.price(qty * price, quote)} {quote}</dd></div>
          <div><dt>번 돈</dt><dd className={"num " + tone(gain)}>{gain > 0 ? "+" : ""}{F.price(gain, quote)} {quote} (<Rate r={price / h.avg - 1} />)</dd></div>
        </dl>
      )}
      <p className="note">수수료와 세금은 빼지 않은 금액이에요.{quote !== "KRW" && " 원화로는 지금 환율로 바꿔 남겨요."}</p>
      <div className="actions"><button className="btn" disabled={!(qty > 0 && price > 0 && won > 0) || over} onClick={save}>기록하기</button></div>
    </Sheet>
  );
}
function SaleRow({ s, hide, del }: { s: Sale; hide: boolean; del?: () => void }) {
  const { base, ex, quote } = parseKey(s.key), gain = s.qty * (s.price - s.avg) * s.won;
  return (
    <div className="sale">
      <Coin base={base} />
      <span className="who"><b>{base}</b><small className="num">{F.when(new Date(s.at), false)} · {hide ? exOf(ex).name : `${F.qty(s.qty)}개 · ${F.price(s.price, quote)}`}</small></span>
      <span className="cell"><span className={"num p " + tone(gain)}>{hide ? "••••" : (gain > 0 ? "+" : "") + F.krw(Math.round(gain))}원</span><small><Rate r={s.price / s.avg - 1} /></small></span>
      {del && <button className="ib danger" aria-label={`${base} 판 기록 삭제`} onClick={del}><Icon n="trash" size={20} /></button>}
    </div>
  );
}
export function Sales() {
  const sales = useStore((s) => s.sales), hide = useStore((s) => s.settings.hideAmount);
  const del = (x: Sale) => {
    const before = getState().sales;
    update((s) => ({ sales: s.sales.filter((y) => y.id !== x.id) }));
    toast("판 기록을 지웠어요", "보유 수량은 그대로예요.", () => update(() => ({ sales: before })));
  };
  return (
    <Sheet full title="판 기록">
      {sales.length ? [...sales].reverse().map((s) => <SaleRow key={s.id} s={s} hide={hide} del={() => del(s)} />) : <Empty title="판 기록이 없어요" body="자산에서 코인을 누르고 ‘팔았어요’를 누르면 남아요." />}
    </Sheet>
  );
}

/** 내 자산이 날마다 어떻게 변했는지 */
function Growth({ total, cost }: { total: number | null; cost: number }) {
  const days = useStore((s) => s.days), sales = useStore((s) => s.sales), hide = useStore((s) => s.settings.hideAmount);
  const [mode, setMode] = useState<"v" | "g">("v");
  const [span, setSpan] = useState<"30" | "90" | "all">("30");
  const data = useMemo(() => {
    const today = dayOf(), r = realized(sales);
    const all = total == null ? days : [...days.filter((x) => x.d !== today), { d: today, v: total, c: cost, r }];
    const from = span === "all" ? "" : dayOf(new Date(Date.now() - +span * 864e5));
    return all.filter((x) => x.d >= from).map((x) => ({ date: new Date(x.d + "T12:00:00"), close: mode === "v" ? x.v : x.v - x.c + x.r }));
  }, [days, sales, total == null ? null : Math.round(total / 100), cost, span, mode]);
  const first = data[0]?.close ?? 0, last = data[data.length - 1]?.close ?? 0;
  const color = (mode === "v" ? last - first : last) >= 0 ? "var(--up)" : "var(--down)";
  const c = data.map((x) => x.close), lo = Math.min(...c), hi = Math.max(...c), pad = (hi - lo || Math.abs(hi) * 0.02 || 1) * 0.12;
  const won = (n: number) => (hide ? "••••" : (mode === "g" && n > 0 ? "+" : "") + F.krw(Math.round(n)) + "원");
  return (
    <section className="card growth">
      <div className="bar">
        <Seg small id="gmode" label="무엇을 볼지" value={mode} onChange={setMode} items={[{ id: "v", label: "평가 금액" }, { id: "g", label: "번 돈" }]} />
        <Seg small id="gspan" label="기간" value={span} onChange={setSpan} items={[{ id: "30", label: "30일" }, { id: "90", label: "90일" }, { id: "all", label: "전체" }]} />
      </div>
      {data.length < 2 ? <p className="grow-wait"><b>오늘부터 기록을 시작했어요</b>앱을 여는 날마다 하루에 한 번씩 남겨서, 이틀째부터 선이 그려져요.</p> : (
        <div className="g-chart">
          <AreaChart key={mode + span} data={data} yDomain={[mode === "v" ? Math.max(0, lo - pad) : lo - pad, hi + pad]} margin={{ top: 12, right: hide ? 4 : 58, bottom: 10, left: 0 }} style={{ height: 190 }} aspectRatio="auto" animationDuration={700} yDomainTween={false}>
            <Grid horizontal numTicksRows={3} />
            {hide ? null : <YAxis orientation="right" numTicks={3} formatValue={(v: number) => (Math.abs(v) >= 1e4 ? F.big(v) : F.krw(Math.round(v)))} />}
            <Area dataKey="close" fill={color} stroke={color} fillOpacity={0.16} strokeWidth={2} />
            <ChartTooltip showDatePill={false} content={({ point }) => <div className="tip"><small>{F.when(point.date as Date, false)}</small><b className="num">{won(point.close as number)}</b></div>} />
          </AreaChart>
        </div>
      )}
      {mode === "g" && data.length > 1 && <p className="note">지금 가진 코인의 손익과 팔아서 번 돈을 더한 값이에요.</p>}
    </section>
  );
}
// 비중은 오르내림 색과 헷갈리지 않는 차분한 색으로
const SHARE = ["var(--s1)", "var(--s2)", "var(--s3)", "var(--s4)", "var(--s5)"];
export function AssetsView() {
  const holdings = useStore((s) => s.holdings);
  const hide = useStore((s) => s.settings.hideAmount);
  const fx = useUsdKrw();
  const v = useSlowTick(1000);
  useEffect(() => {
    const off = [...new Set(holdings.map((h) => parseKey(h.key).ex))].map(hold);
    return () => off.forEach((f) => f());
  }, [holdings]);
  const { rows, total, cost, missing } = useMemo(() => {
    const rows = holdings.map((h) => {
      const { quote } = parseKey(h.key);
      const t = getTicker(h.key), k = krwPer(quote);
      return { h, t, value: t && k ? h.qty * t.price * k : null, cost: k ? h.qty * h.avg * k : null };
    }).sort((a, b) => (b.value ?? -1) - (a.value ?? -1));
    const ok = rows.filter((r) => r.value != null);
    return { rows, total: ok.reduce((s, r) => s + r.value!, 0), cost: ok.reduce((s, r) => s + r.cost!, 0), missing: rows.length - ok.length };
  }, [holdings, v, fx]);
  const pie = useMemo(() => {
    const m = new Map<string, number>();
    rows.forEach((r) => r.value && m.set(parseKey(r.h.key).base, (m.get(parseKey(r.h.key).base) ?? 0) + r.value));
    const s = [...m].sort((a, b) => b[1] - a[1]);
    const top = s.length > 5 ? [...s.slice(0, 4), ["나머지", s.slice(4).reduce((a, x) => a + x[1], 0)] as [string, number]] : s;
    return top.map(([l, value], i) => ({ label: l, value, color: SHARE[i] }));
  }, [rows]);
  const won = (n: number) => (hide ? "••••" : F.krw(Math.round(n)));
  const add = () => nav.open({ t: "pick", title: "가진 코인 고르기", then: "asset" });
  const pl = total - cost;
  const sales = useStore((s) => s.sales), got = realized(sales);
  const sold = sales.length > 0 && (
    <section className="card sold">
      <h3>팔아서 번 돈<b className={"num " + tone(got)}>{got > 0 && !hide ? "+" : ""}{won(got)}원</b></h3>
      {sales.slice(-3).reverse().map((s) => <SaleRow key={s.id} s={s} hide={hide} />)}
      <button className="link" onClick={() => nav.open({ t: "sales" })}>판 기록 모두 보기 ({sales.length})</button>
    </section>
  );
  return (
    <>
      <header className="top"><h1>자산</h1>
        <button className="ib" aria-label={hide ? "금액 보이기" : "금액 숨기기"} onClick={() => setSetting("hideAmount", !hide)}><Icon n={hide ? "eyeoff" : "eye"} /></button>
        <button className="ib" onClick={add} aria-label="자산 추가"><Icon n="plus" /></button>
      </header>
      {!holdings.length ? <>{sold && <><Growth total={0} cost={0} />{sold}</>}<Empty title="가진 코인을 넣어 보세요" body="수량과 산 가격만 적으면 평가 금액과 수익률을 실시간으로 계산해요. 내용은 이 기기에만 저장돼요."><button className="btn" onClick={add}>코인 추가</button></Empty></> : (
        <>
          <section className="total">
            <span>총 평가 금액</span>
            <b className="num">{won(total)}<i>원</i></b>
            {cost > 0 && <p className={"num " + tone(pl / cost)}>{pl > 0 && !hide ? "+" : ""}{won(pl)}원 ({F.pct(pl / cost)})</p>}
            {missing > 0 && <small>시세를 기다리는 {missing}개는 아직 빠져 있어요</small>}
          </section>
          <Growth total={missing ? null : total} cost={cost} />
          {pie.length > 1 && (
            <section className="card share">
              <div className="pie"><PieChart data={pie} size={148} innerRadius={50} padAngle={0.03} cornerRadius={3} hoverOffset={4}>
                {pie.map((p, i) => <PieSlice key={p.label} index={i} hoverEffect="grow" />)}
                <PieCenter>{({ isHovered, label: l, value }) => <span className="pie-c"><small>{isHovered ? l : "코인"}</small><b className="num">{isHovered ? Math.round((value / total) * 100) + "%" : pie.length < 5 ? pie.length : rows.length}</b></span>}</PieCenter>
              </PieChart></div>
              <ul>{pie.map((p) => <li key={p.label}><i style={{ background: p.color }} />{p.label}<span className="num">{((p.value / total) * 100).toFixed(1)}%</span></li>)}</ul>
            </section>
          )}
          <div className="list">
            {rows.map(({ h, t, value }) => {
              const { base, ex, quote } = parseKey(h.key);
              return (
                <motion.button layout="position" className="row" key={h.id} onClick={() => nav.open({ t: "asset", key: h.key, id: h.id })}>
                  <Coin base={base} />
                  <span className="who"><b>{base}</b><small className="num">{hide ? exOf(ex).name : `${F.qty(h.qty)}개 · ${exOf(ex).name}`}</small></span>
                  <span className="cell"><span className="num p">{value == null ? "–" : won(value) + "원"}</span><small className="num">평균 {F.price(h.avg, quote)}</small></span>
                  <span className="cell rate">{t ? <Rate r={t.price / h.avg - 1} /> : "–"}</span>
                </motion.button>
              );
            })}
          </div>
          {sold}
          <p className="foot">해외 거래소 자산은 지금 환율로 바꿔 계산해요. 환율 차익은 수익률에 넣지 않아요.</p>
        </>
      )}
    </>
  );
}

/* ---------- 설정 ---------- */
const Line = ({ t, d, children }: { t: string; d?: string; children: React.ReactNode }) => (
  <div className="line"><div><b>{t}</b>{d && <small>{d}</small>}</div>{children}</div>
);
/** 오를 때·내릴 때 나올 말을 듣고, 내 목소리로 바꾼다 */
function MyVoice({ d }: { d: Dir }) {
  const mine = !!useClips()[d];
  const [left, setLeft] = useState(0);
  const stop = useRef<(() => void) | null>(null), gone = useRef(false);
  const name = d === "up" ? "오를 때" : "내릴 때";
  useEffect(() => ((gone.current = false), () => ((gone.current = true), stop.current?.())), []);
  useEffect(() => {
    if (!left) return;
    const id = setTimeout(() => setLeft((n) => Math.max(1, n - 1)), 1000);
    return () => clearTimeout(id);
  }, [left]);
  const start = async () => {
    hush();
    setLeft(MAX);
    try {
      stop.current = await record(d, (r) => {
        stop.current = null;
        setLeft(0);
        if (gone.current) return;
        if (r === "ok") toast("녹음했어요", "듣기를 눌러 확인해 보세요.");
        else toast(r === "quiet" ? "소리가 안 들렸어요" : "녹음을 저장하지 못했어요", "다시 한 번 해 주세요.");
      });
      setLeft(MAX);
      if (gone.current) stop.current();
    } catch {
      setLeft(0);
      toast("마이크를 쓸 수 없어요", "마이크 사용을 허용한 뒤 다시 해 주세요.");
    }
  };
  return (
    <Line t={name} d={left ? `말해 보세요 · ${left}초` : mine ? "내 목소리" : "기본 목소리"}>
      <span className="pair">
        {left ? <button className="link" aria-label={name + " 녹음 멈추기"} onClick={() => stop.current?.()}>멈추기</button> : <>
          <button className="link" aria-label={name + " 들어 보기"} onClick={() => sample(d)}>듣기</button>
          {canRecord && <button className="link" aria-label={name + " 녹음"} onClick={start}>{mine ? "다시 녹음" : "녹음"}</button>}
          {mine && <button className="link" aria-label={name + " 녹음 지우기"} onClick={() => void dropClip(d)}>지우기</button>}
        </>}
      </span>
    </Line>
  );
}
export function SettingsView() {
  const s = useStore((x) => x.settings);
  const pick = <K extends keyof Settings>(k: K) => (v: Settings[K]) => void setSetting(k, v);
  const canInstall = useInstall();
  const askNotify = async (on: boolean) => {
    if (!on) return void setSetting("notify", false);
    if (!("Notification" in window)) return toast("이 브라우저는 휴대폰 알림을 못 써요", "아이폰은 공유 버튼 → 홈 화면에 추가한 뒤 켤 수 있어요.");
    const r = await Notification.requestPermission();
    setSetting("notify", r === "granted");
    if (r !== "granted") toast("알림 권한이 꺼져 있어요", "휴대폰 설정에서 이 앱의 알림을 켜 주세요.");
  };
  const backup = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(getState())], { type: "application/json" }));
    a.download = `coin-lounge-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  const restore = async (f?: File) => {
    if (!f) return;
    try {
      toast("백업을 불러왔어요", undefined, apply(await f.text()));
    } catch {
      toast("이 앱의 백업 파일이 아니에요");
    }
  };
  return (
    <>
      <header className="top"><h1>설정</h1></header>
      {(needsInstall || canInstall) && <section className="card lines"><Line t="앱으로 설치하기" d="홈 화면에서 바로 열고 알림도 받아요"><button className="link" onClick={() => (canInstall ? install() : nav.open({ t: "install" }))}>{canInstall ? "설치" : "방법 보기"}</button></Line></section>}
      <h3>화면</h3>
      <section className="card lines">
        <Line t="화면 모드"><Seg small id="theme" label="화면 모드" value={s.theme} onChange={pick("theme")} items={[{ id: "system", label: "자동" }, { id: "dark", label: "어둡게" }, { id: "light", label: "밝게" }]} /></Line>
        <Line t="오르내림 색"><Seg small id="color" label="오르내림 색" value={s.color} onChange={pick("color")} items={[{ id: "kr", label: "빨강·파랑" }, { id: "global", label: "초록·빨강" }]} /></Line>
        <Line t="원화 함께 표시" d="해외 거래소 가격 아래에 원화를 보여줘요"><Toggle on={s.krw} onChange={pick("krw")} label="원화 함께 표시" /></Line>
        <Line t="화면 켜짐 유지" d="앱을 보는 동안 화면이 꺼지지 않아요"><Toggle on={s.awake} onChange={pick("awake")} label="화면 켜짐 유지" /></Line>
      </section>
      <h3>첫 화면</h3>
      <section className="card lines">
        <Line t="앱을 열면"><Seg small id="home" label="첫 화면" value={s.home} onChange={pick("home")} items={[{ id: "fav", label: "관심" }, { id: "ex", label: "거래소" }, { id: "prem", label: "프리미엄" }, { id: "cap", label: "시총" }]} /></Line>
        <Line t="차트 모양"><Seg small id="chartk" label="차트 모양" value={s.chart} onChange={pick("chart")} items={[{ id: "line", label: "선" }, { id: "candle", label: "봉" }]} /></Line>
      </section>
      <h3>알림</h3>
      <section className="card lines">
        <Line t="알림음"><Seg small id="sound" label="알림음" value={s.sound} onChange={(v) => (setSetting("sound", v), play(v))} items={[{ id: "chime", label: "차임" }, { id: "bell", label: "벨" }, { id: "pulse", label: "펄스" }, { id: "off", label: "끔" }]} /></Line>
        {(canSpeak || canRecord) && <Line t="음성으로 읽어 주기" d="앱이 열려 있을 때 알림을 말로 알려 줘요"><Toggle on={s.voice} onChange={(v) => (setSetting("voice", v), v ? sample("up") : hush())} label="음성으로 읽어 주기" /></Line>}
        {s.voice && (canSpeak || canRecord) && (["up", "down"] as const).map((d) => <MyVoice key={d} d={d} />)}
        <Line t="폰을 잠가도 알림 받기" d="브리핑, 급등·급락도 알림 화면에 있어요"><span className="sub">{s.push ? "켜짐" : "꺼짐"}</span></Line>
        {!s.push && <Line t="휴대폰 알림창에도 표시" d="앱이 열려 있는 동안만 와요"><Toggle on={s.notify} onChange={askNotify} label="휴대폰 알림창에도 표시" /></Line>}
      </section>
      <h3>내 데이터</h3>
      <section className="card lines">
        <Line t="다른 폰으로 옮기기" d="코드 하나로 모두 옮겨요"><button className="link" onClick={() => nav.open({ t: "move" })}>열기</button></Line>
        <Line t="백업 파일 저장" d="관심코인, 알림, 자산과 기록, 설정"><button className="link" onClick={backup}>저장</button></Line>
        <Line t="백업 불러오기" d="지금 내용을 백업 내용으로 바꿔요"><label className="link">파일 고르기<input type="file" accept="application/json,.json" hidden onChange={(e) => (void restore(e.target.files?.[0]), (e.target.value = ""))} /></label></Line>
      </section>
      <p className="foot">시세는 각 거래소의 공개 자료예요. 늦거나 틀릴 수 있으니 주문 전에는 거래소에서 확인하세요.<br />잠금 화면 알림을 켜면 알림 조건과 이 기기의 알림 주소만 서버에 저장하고, 끄면 지워요. 브리핑을 켜면 관심 코인 이름도 저장해요. 자산은 다른 폰으로 옮길 때만, 서버가 열어 볼 수 없게 잠가서 10분 동안 맡겨요.<br />코인 라운지 {__APP_VER__}</p>
    </>
  );
}
declare const __APP_VER__: string;
