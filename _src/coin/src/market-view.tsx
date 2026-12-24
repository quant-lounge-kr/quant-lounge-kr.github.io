import { Reorder, useDragControls } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Area, AreaChart } from "./charts";
import * as F from "./fmt";
import { EXCHANGES, exOf, hold, peek, koName, krwPer, loadCandles, loadCaps, mk, parseKey, tickersOf, usdKrw, useSlowTick, useStatus, useTicker, useUsdKrw, type Candle, type Cap, type ExId, type Ticker } from "./market";
import { getState, toggleFav, update, useStore, type Settings } from "./store";
import { Coin, ExIcon, Flash, Icon, motion, nav, Range, Rate, Seg, toast, tone } from "./ui";

export const label = (key: string) => {
  const { base, quote } = parseKey(key);
  return `${base}/${quote}`;
};
export function PriceCell({ t, vol }: { t: Ticker; vol?: boolean }) {
  const showKrw = useStore((s) => s.settings.krw);
  const k = krwPer(t.quote);
  return (
    <span className="cell">
      <Flash v={t.price} className="p">{F.price(t.price, t.quote)}</Flash>
      <small className="num">{t.quote !== "KRW" && showKrw && k > 0 ? (vol && t.vol > 0 ? F.big(t.vol * k) : F.krw(t.price * k) + "원") : t.quote === "KRW" ? F.big(t.vol) : t.quote}</small>
    </span>
  );
}
export const RateCell = ({ t }: { t: Ticker }) => (
  <span className="cell rate"><Rate r={t.rate} /><Range t={t} /></span>
);

/** 선 차트 세로 범위: 0이 아니라 실제 움직인 폭에 맞춘다 */
export function yRange(rows: Candle[]): [number, number] {
  const c = rows.map((r) => r.close), lo = Math.min(...c), hi = Math.max(...c), pad = (hi - lo || hi * 0.01) * 0.08;
  return [lo - pad, hi + pad];
}

/* ---------- 맨 위: 비트코인 하루 흐름 ---------- */
const HERO = "binance|BTC|USDT";
function Hero() {
  const t = useTicker(HERO);
  const up = useTicker("upbit|BTC|KRW");
  const tether = useTicker("upbit|USDT|KRW");
  const fx = useUsdKrw();
  const [rows, set] = useState<Candle[] | null>(null);
  useEffect(() => {
    let on = true;
    const go = () => !document.hidden && loadCandles(HERO, "1d").then((r) => on && set(r), () => {});
    void go();
    const id = setInterval(go, 120_000);
    return () => ((on = false), clearInterval(id));
  }, []);
  const prem = t && up && fx ? up.price / (t.price * fx) - 1 : null;
  const color = !t || t.rate >= 0 ? "var(--up)" : "var(--down)";
  return (
    <section className="hero">
      <button className="hero-main" onClick={() => nav.open({ t: "detail", key: HERO })} aria-label="비트코인 자세히 보기">
        <span className="hero-top"><Coin base="BTC" size={22} />비트코인<em>바이낸스 24시간</em></span>
        <span className="hero-price">
          <b className="num">{t ? F.price(t.price, "USDT") : "–"}</b><span>USDT</span>
          {t && <Rate r={t.rate} />}
        </span>
        <span className="hero-chart" aria-hidden="true">
          {rows && (
            <AreaChart data={rows} yDomain={yRange(rows)} margin={{ top: 8, right: 0, bottom: 4, left: 0 }} style={{ height: 92 }} aspectRatio="auto" animationDuration={900}>
              <Area dataKey="close" fill={color} stroke={color} fillOpacity={0.16} strokeWidth={1.8} showHighlight={false} />
            </AreaChart>
          )}
        </span>
      </button>
      <dl className="strip">
        <div><dt>김치 프리미엄</dt><dd>{prem == null ? "–" : <Rate r={prem} />}</dd></div>
        <div><dt>{usdKrw()?.src === "usdt" ? "환율 (테더)" : "달러 환율"}</dt><dd className="num">{fx ? F.krw(Math.round(fx * 10) / 10) : "–"}</dd></div>
        <div><dt>업비트 테더</dt><dd className="num">{tether ? F.krw(tether.price) : "–"}</dd></div>
      </dl>
    </section>
  );
}

/* ---------- 관심코인 ---------- */
type Sort = "mine" | "vol" | "rate";
function FavRow({ k }: { k: string }) {
  const t = useTicker(k);
  const { ex, base, quote } = parseKey(k);
  const st = useStatus(ex);
  return (
    <button className="row" onClick={() => nav.open({ t: "detail", key: k })}>
      <Coin base={base} />
      <span className="who"><b>{base}<i>/{quote}</i></b><small>{exOf(ex).name}</small></span>
      {t ? <><PriceCell t={t} /><RateCell t={t} /></> : <span className="cell wide"><small>{st === "error" ? "연결이 안 돼요" : st === "live" ? "거래 정보 없음" : "불러오는 중"}</small></span>}
    </button>
  );
}
function EditRow({ k }: { k: string }) {
  const c = useDragControls();
  const { ex, base, quote } = parseKey(k);
  const remove = () => {
    const before = getState().favs;
    toggleFav(k);
    toast(`${base}/${quote} 삭제`, undefined, () => update(() => ({ favs: before })));
  };
  return (
    <Reorder.Item value={k} dragListener={false} dragControls={c} className="row edit" as="div">
      <button className="ib danger" onClick={remove} aria-label={`${base} 관심에서 빼기`}><Icon n="trash" size={20} /></button>
      <Coin base={base} />
      <span className="who"><b>{base}<i>/{quote}</i></b><small>{exOf(ex).name}</small></span>
      <span className="grip" onPointerDown={(e) => c.start(e)} aria-hidden="true"><Icon n="grip" /></span>
    </Reorder.Item>
  );
}
function Favs() {
  const favs = useStore((s) => s.favs);
  const [sort, setSort] = useState<Sort>("mine");
  const [edit, setEdit] = useState(false);
  const v = useSlowTick(2000);
  const list = useMemo(() => {
    if (sort === "mine") return favs;
    const val = (k: string) => {
      const { ex, quote } = parseKey(k);
      const t = tickersOf(ex).find((x) => x.key === k);
      return !t ? -Infinity : sort === "rate" ? t.rate : t.vol * (krwPer(quote) || 1);
    };
    return favs.map((k) => [k, val(k)] as const).sort((a, b) => b[1] - a[1]).map((x) => x[0]);
  }, [favs, sort, v]);
  return (
    <>
      <Hero />
      <div className="bar">
        {edit ? <span className="hint">오른쪽 손잡이를 끌어 순서를 바꿔요</span> : (
          <Seg small id="favsort" label="정렬" value={sort} onChange={setSort} items={[{ id: "mine", label: "내 순서" }, { id: "rate", label: "등락률" }, { id: "vol", label: "거래대금" }]} />
        )}
        {favs.length > 0 && <button className="link" onClick={() => setEdit(!edit)}>{edit ? "완료" : "편집"}</button>}
      </div>
      {edit ? (
        <Reorder.Group axis="y" values={favs} onReorder={(f: string[]) => update(() => ({ favs: f }))} className="list" as="div">
          {favs.map((k) => <EditRow key={k} k={k} />)}
        </Reorder.Group>
      ) : (
        <div className="list">{list.map((k) => <motion.div layout="position" key={k} transition={{ duration: 0.25 }}><FavRow k={k} /></motion.div>)}</div>
      )}
      <button className="add-row" onClick={() => nav.open({ t: "pick", title: "관심코인 추가", then: "fav" })}><Icon n="plus" size={18} />관심코인 추가</button>
    </>
  );
}

/* ---------- 거래소 목록 (검색 화면과 같이 쓴다) ---------- */
/** 고른 거래소가 화면 밖에 있으면 가운데로 밀어 온다 */
const center = (el: HTMLElement | null) => {
  const box = el?.parentElement;
  if (el && box) box.scrollTo({ left: el.offsetLeft - (box.clientWidth - el.offsetWidth) / 2, behavior: "smooth" });
};
function TRow({ t, onPick, mark, place, sort }: { place?: boolean; sort?: string; t: Ticker; onPick: (key: string) => void; mark: "none" | "fav" }) {
  const live = useTicker(t.key, place) ?? t;
  // 거래대금 순으로 볼 때는 모든 거래소에서 거래대금을 보여 준다
  const vol = sort === "vol";
  const fav = useStore((s) => s.favs.includes(t.key));
  return (
    <button className="row" onClick={() => onPick(t.key)} aria-pressed={mark === "fav" ? fav : undefined}>
      <Coin base={t.base} />
      <span className="who"><b>{t.base}{t.quote !== "KRW" && <i>/{t.quote}</i>}</b><small>{place ? exOf(t.ex).name : koName(t.base) || t.quote}</small></span>
      <PriceCell t={live} vol={vol} />
      {mark === "fav" ? <span className={"pickstar" + (fav ? " on" : "")}><Icon n="star" fill={fav} /></span> : <RateCell t={live} />}
    </button>
  );
}
const SORTS = [{ id: "vol", label: "거래대금" }, { id: "up", label: "상승" }, { id: "down", label: "하락" }] as const;
export function ExchangeList({ onPick, mark = "none", autoFocus, everywhere }: { onPick: (key: string) => void; mark?: "none" | "fav"; autoFocus?: boolean; everywhere?: boolean }) {
  const ex = useStore((s) => s.lastEx);
  const e = exOf(ex);
  const [quote, setQuote] = useState(e.quotes[0]);
  const [sort, setSort] = useState<(typeof SORTS)[number]["id"]>("vol");
  const [q, setQ] = useState("");
  const [max, setMax] = useState(40);
  const st = useStatus(ex);
  const v = useSlowTick(2000);
  const qt = e.quotes.includes(quote) ? quote : e.quotes[0];
  useEffect(() => hold(ex), [ex]);
  // 찾기 창에서는 고른 거래소에 없어도 다른 거래소 결과를 이어서 보여 준다
  const wide = !!everywhere && q.trim().length > 0;
  useEffect(() => {
    if (!wide) return;
    peek(EXCHANGES.map((x) => x.id));
  }, [wide]);
  useEffect(() => setMax(40), [ex, qt, sort, q]);
  const rows = useMemo(() => {
    const s = q.trim().toUpperCase();
    const r = tickersOf(ex).filter((t) => t.quote === qt && (!s || t.base.includes(s) || koName(t.base).toUpperCase().includes(s)));
    r.sort(sort === "vol" ? (a, b) => b.vol - a.vol : sort === "up" ? (a, b) => b.rate - a.rate : (a, b) => a.rate - b.rate);
    // 정확히 같은 이름을 맨 위로
    if (s) r.sort((a, b) => +(b.base === s || koName(b.base) === s) - +(a.base === s || koName(a.base) === s));
    return r;
  }, [ex, qt, sort, q, v]);
  const others = useMemo(() => {
    const s = q.trim().toUpperCase();
    if (!wide) return [];
    const hit = (t: Ticker) => t.base === s || koName(t.base).toUpperCase() === s ? 2 : t.base.startsWith(s) || koName(t.base).toUpperCase().startsWith(s) ? 1 : 0;
    return EXCHANGES.filter((x) => x.id !== ex)
      .flatMap((x) => tickersOf(x.id).filter((t) => t.quote === x.quotes[0] && hit(t)))
      .sort((a, b) => hit(b) - hit(a) || b.vol * (krwPer(b.quote) || 1) - a.vol * (krwPer(a.quote) || 1)).slice(0, 20);
  }, [wide, q, ex, v]);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!end.current) return;
    const io = new IntersectionObserver((x) => x[0].isIntersecting && setMax((m) => m + 40), { rootMargin: "600px" });
    io.observe(end.current);
    return () => io.disconnect();
  }, [rows.length > max]);
  return (
    <>
      <label className="search"><Icon n="search" size={19} />
        <input value={q} onChange={(x) => setQ(x.target.value)} placeholder={`${e.name}에서 이름이나 기호로 찾기`} aria-label="코인 검색" autoFocus={autoFocus} autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="search" />
        {q && <button onClick={() => setQ("")} aria-label="지우기"><Icon n="close" size={17} /></button>}
      </label>
      <div className="chips" role="radiogroup" aria-label="거래소">
        {EXCHANGES.map((x) => (
          <button key={x.id} ref={x.id === ex ? center : undefined} role="radio" aria-checked={x.id === ex} onClick={() => update(() => ({ lastEx: x.id }))}><ExIcon ex={x.id} />{x.name}</button>
        ))}
      </div>
      <div className="bar">
        <Seg small id={"exsort" + mark} label="정렬" value={sort} onChange={setSort} items={[...SORTS]} />
        {e.quotes.length > 1 && <Seg small id={"quote" + mark} label="시장" value={qt} onChange={setQuote} items={e.quotes.map((x) => ({ id: x, label: x }))} />}
      </div>
      <div className="list">
        {rows.slice(0, max).map((t) => <TRow key={t.key} t={t} onPick={onPick} mark={mark} sort={sort} />)}
        {rows.length > max && <div ref={end} style={{ height: 1 }} />}
        {!rows.length && !others.length && (tickersOf(ex).length ? <Empty title="찾는 코인이 없어요" body={everywhere ? `연결된 거래소 어디에도 '${q}' 이름이 없어요. 철자를 확인해 주세요.` : `${e.name} ${qt} 시장에 '${q}' 이름이 없어요. 다른 거래소를 골라 보세요.`} />
          : st === "error" ? <Empty title={`${e.name}에 연결하지 못했어요`} body="인터넷 연결을 확인해 주세요. 자동으로 다시 시도하고 있어요." /> : <Skeleton />)}
      </div>
      {others.length > 0 && <><h3>다른 거래소</h3><div className="list">{others.map((t) => <TRow key={t.key} t={t} onPick={onPick} mark={mark} place />)}</div></>}
      {rows.length > 0 && <p className="foot">등락률은 {e.basis}예요.</p>}
    </>
  );
}
export const Skeleton = () => <div className="skel" aria-label="불러오는 중">{Array.from({ length: 7 }, (_, i) => <i key={i} />)}</div>;
export const Empty = ({ title, body, children }: { title: string; body: string; children?: React.ReactNode }) => (
  <div className="empty"><b>{title}</b><p>{body}</p>{children}</div>
);

/* ---------- 프리미엄 ---------- */
function Premium() {
  const [home, setHome] = useState<"upbit" | "bithumb">("upbit");
  const [sort, setSort] = useState<"vol" | "high" | "low">("vol");
  const fx = useUsdKrw();
  const v = useSlowTick(2000);
  const st = useStatus(home), sb = useStatus("binance");
  useEffect(() => hold(home), [home]);
  useEffect(() => hold("binance"), []);
  const { rows, avg } = useMemo(() => {
    const g = new Map(tickersOf("binance").filter((t) => t.quote === "USDT").map((t) => [t.base, t]));
    const r = tickersOf(home).flatMap((t) => {
      const b = g.get(t.base);
      if (!b || !fx) return [];
      const abroad = b.price * fx;
      const p = t.price / abroad - 1;
      // 이름만 같은 다른 코인을 거른다
      return Math.abs(p) > 0.5 ? [] : [{ t, abroad, p }];
    });
    const w = r.reduce((s, x) => s + x.t.vol, 0);
    const a = w ? r.reduce((s, x) => s + x.p * x.t.vol, 0) / w : null;
    r.sort(sort === "vol" ? (a, b) => b.t.vol - a.t.vol : sort === "high" ? (a, b) => b.p - a.p : (a, b) => a.p - b.p);
    return { rows: r, avg: a };
  }, [home, sort, fx, v]);
  return (
    <>
      <section className="prem-top">
        <span>{exOf(home).name} 평균 프리미엄</span>
        <b className={"num " + (avg == null ? "" : tone(avg))}>{avg == null ? "–" : F.pct(avg)}</b>
        <small>거래대금 가중 · 바이낸스 USDT 가격 × 환율 {fx ? F.krw(fx) : "–"}원과 비교</small>
      </section>
      <div className="bar">
        <Seg small id="premhome" label="국내 거래소" value={home} onChange={setHome} items={[{ id: "upbit", label: "업비트" }, { id: "bithumb", label: "빗썸" }]} />
        <Seg small id="premsort" label="정렬" value={sort} onChange={setSort} items={[{ id: "vol", label: "거래대금" }, { id: "high", label: "높은" }, { id: "low", label: "낮은" }]} />
      </div>
      <div className="list">
        {rows.slice(0, 120).map(({ t, abroad, p }) => (
          <button className="row" key={t.key} onClick={() => nav.open({ t: "detail", key: t.key })}>
            <Coin base={t.base} />
            <span className="who"><b>{t.base}</b><small>{koName(t.base)}</small></span>
            <span className="cell"><span className="num p">{F.price(t.price, "KRW")}</span><small className="num">{F.price(abroad, "KRW")}</small></span>
            <span className="cell rate"><Rate r={p} /><small className={"num " + tone(p)}>{F.diff(t.price - abroad)}원</small></span>
          </button>
        ))}
        {!rows.length && (st === "error" || sb === "error" ? <Empty title="비교할 시세를 못 받았어요" body="자동으로 다시 시도하고 있어요." /> : <Skeleton />)}
      </div>
    </>
  );
}

/* ---------- 시가총액 ---------- */
function Caps() {
  const [rows, set] = useState<Cap[] | null>(null);
  const [err, setErr] = useState(false);
  const load = () => (setErr(false), loadCaps().then(set, () => setErr(true)));
  useEffect(() => {
    void load();
    const id = setInterval(() => !document.hidden && void load(), 180_000);
    return () => clearInterval(id);
  }, []);
  const open = (c: Cap) => {
    const b = c.symbol.toUpperCase();
    for (const [ex, q] of [["upbit", "KRW"], ["binance", "USDT"], ["bithumb", "KRW"], ["okx", "USDT"], ["bitget", "USDT"], ["gate", "USDT"], ["bybit", "USDT"], ["coinbase", "USD"]] as [ExId, string][])
      if (tickersOf(ex).some((t) => t.base === b && t.quote === q)) return nav.open({ t: "detail", key: mk(ex, b, q) });
    toast("연결된 거래소에 없는 코인이에요");
  };
  const top = rows?.[0]?.market_cap ?? 1;
  if (err && !rows) return <Empty title="시가총액을 못 받았어요" body="잠깐 요청이 몰렸을 수 있어요. 1분쯤 뒤에 다시 눌러 주세요."><button className="btn ghost" onClick={load}>다시 받기</button></Empty>;
  if (!rows) return <Skeleton />;
  return (
    <>
      <div className="list">
        {rows.map((c) => (
          <button className="row" key={c.id} onClick={() => open(c)}>
            <span className="rank num">{c.market_cap_rank}</span>
            <Coin base={c.symbol.toUpperCase()} />
            <span className="who"><b>{c.symbol.toUpperCase()}</b><small>{koName(c.symbol.toUpperCase()) || c.name}</small></span>
            <span className="cell"><span className="num p">{F.big(c.market_cap)}</span><span className="capbar"><i style={{ width: `${Math.max(1.5, Math.sqrt(c.market_cap / top) * 100)}%` }} /></span></span>
            <span className="cell rate"><Rate r={(c.price_change_percentage_24h ?? 0) / 100} /><small className="num">{F.price(c.current_price, "KRW")}</small></span>
          </button>
        ))}
      </div>
      <p className="foot">자료: CoinGecko · 막대는 1위와 비교한 크기(제곱근 눈금)예요.</p>
    </>
  );
}

const TABS: { id: Settings["home"]; label: string }[] = [{ id: "fav", label: "관심" }, { id: "ex", label: "거래소" }, { id: "prem", label: "프리미엄" }, { id: "cap", label: "시가총액" }];
export function MarketView() {
  const [tab, setTab] = useState(() => getState().settings.home);
  return (
    <>
      <header className="top">
        <Seg id="market" label="시세 보기" value={tab} onChange={(t) => (setTab(t), scrollTo(0, 0))} items={TABS} />
        <button className="ib" aria-label="코인 찾기" onClick={() => nav.open({ t: "pick", title: "코인 찾기", then: "detail" })}><Icon n="search" /></button>
      </header>
      <motion.div key={tab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }}>
        {tab === "fav" ? <Favs /> : tab === "ex" ? <ExchangeList onPick={(key) => nav.open({ t: "detail", key })} /> : tab === "prem" ? <Premium /> : <Caps />}
      </motion.div>
    </>
  );
}
