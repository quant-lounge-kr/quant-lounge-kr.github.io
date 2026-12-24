import { scaleLinear } from "d3-scale";
import { useEffect, useMemo, useState } from "react";
import { Area, AreaChart, Candlestick, CandlestickChart, ChartTooltip, Grid, YAxis } from "./charts";
import * as F from "./fmt";
import { chartKey, EXCHANGES, exOf, getTicker, peek, koName, krwPer, loadCandles, mk, parseKey, PERIODS, upbitWait, usdKrw, useTicker, useSlowTick, type Candle, type ExId, type Period } from "./market";
import { Empty, label, yRange } from "./market-view";
import { Lines, MA, Volume, withMa } from "./overlay";
import { setSetting, toggleFav, useStore } from "./store";
import { Coin, ExIcon, Flash, Icon, nav, Range, Rate, Seg, Sheet, toast, tone, type Mark } from "./ui";

/** 같은 코인의 다른 거래소 가격. 누르면 그 거래소 화면으로 바뀐다 */
const PLACES = ([["upbit", "KRW"], ["bithumb", "KRW"], ["coinone", "KRW"], ["digitalx", "KRW"], ["binance", "USDT"], ["okx", "USDT"], ["bybit", "USDT"], ["coinbase", "USD"]] as [ExId, string][]).filter(([x]) => EXCHANGES.some((e) => e.id === x));
function Elsewhere({ k }: { k: string }) {
  useSlowTick(1500);
  useEffect(() => {
    const go = () => !document.hidden && peek(PLACES.map(([x]) => x));
    go();
    const id = setInterval(go, 30_000);
    return () => clearInterval(id);
  }, []);
  const { base, quote } = parseKey(k);
  const me = getTicker(k), mine = me ? me.price * krwPer(quote) : 0;
  const rows = PLACES.flatMap(([ex, q]) => {
    const t = getTicker(mk(ex, base, q)), won = t ? t.price * krwPer(q) : 0;
    // 이름만 같은 다른 코인은 가격이 크게 다르다
    return t && t.key !== k && won && mine && Math.abs(won / mine - 1) < 0.5 ? [{ t, won, gap: won / mine - 1 }] : [];
  });
  if (!rows.length) return null;
  return (
    <section className="card else">
      <h3>다른 거래소 가격</h3>
      {rows.map(({ t, won, gap }) => (
        <button key={t.key} onClick={() => nav.replace({ t: "detail", key: t.key })}>
          <ExIcon ex={t.ex} size={22} /><b>{exOf(t.ex).name}</b><span className="num">{F.krw(won)}원</span><Rate r={gap} />
        </button>
      ))}
      <small>지금 보는 거래소보다 얼마나 비싸고 싼지예요. 해외는 환율로 바꾼 값이에요.</small>
    </section>
  );
}

/** 봉 차트가 실제로 보여 주는 세로 범위 (Bklit 과 같은 계산) */
function candleRange(rows: Candle[]) {
  const lo = Math.min(...rows.map((r) => r.low)), hi = Math.max(...rows.map((r) => r.high)), pad = (hi - lo) * 0.05 || 1;
  return scaleLinear().domain([lo - pad, hi + pad]).nice().domain();
}
/** 울린 때가 보이는 가장 짧은 기간 */
const spanOf = (m?: Mark): Period => {
  const d = m ? (Date.now() - m.at) / 864e5 : 0;
  return d < 0.9 ? "1d" : d < 6.5 ? "1w" : d < 28 ? "1m" : "3m";
};
export function Detail({ k, mark }: { k: string; mark?: Mark }) {
  const t = useTicker(k);
  const { ex, base, quote } = parseKey(k);
  const fav = useStore((s) => s.favs.includes(k));
  const first = useStore((s) => s.settings.chart);
  const holding = useStore((s) => s.holdings.find((h) => h.key === k));
  const alerts = useStore((s) => s.alerts.filter((a) => a.key === k && a.on).length);
  const ma = useStore((s) => s.settings.ma);
  const [kind, setKind] = useState(first);
  const [period, setPeriod] = useState<Period>(() => spanOf(mark));
  const [rows, set] = useState<Candle[] | null>(null);
  const [err, setErr] = useState(false);
  const [slow, setSlow] = useState(false);
  const [again, setAgain] = useState(0);
  useEffect(() => {
    let on = true;
    set(null);
    setErr(false);
    setSlow(chartKey(k).startsWith("upbit|") && upbitWait() > 1500);
    loadCandles(k, period, () => on).then((r) => on && set(r), () => on && setErr(true));
    // 오래 열어 두면 새 봉이 생기므로 조용히 다시 받는다
    const more = () => !document.hidden && loadCandles(k, period, () => on).then((r) => on && set(r), () => {});
    const id = setInterval(more, 120_000);
    document.addEventListener("visibilitychange", more);
    return () => ((on = false), clearInterval(id), document.removeEventListener("visibilitychange", more));
  }, [k, period, again]);
  // 마지막 봉은 지금 가격으로 이어 준다. 촛대는 좁은 화면에서도 보이게 최근 60개만.
  const data = useMemo(() => {
    if (!rows) return null;
    const l = rows[rows.length - 1];
    const r = withMa(t ? [...rows.slice(0, -1), { ...l, close: t.price, high: Math.max(l.high, t.price), low: Math.min(l.low, t.price) }] : rows);
    return kind === "candle" ? r.slice(-60) : r;
  }, [rows, kind, t?.price]);
  const span = data ? data[data.length - 1].close / data[0].open - 1 : 0;
  const color = span >= 0 ? "var(--up)" : "var(--down)";
  const intraday = period === "1d" || period === "1w" || period === "1m";
  const krwUnit = krwPer(quote);
  const common = { margin: { top: 14, right: t && t.price < 0.01 ? 88 : 62, bottom: 14, left: 0 }, style: { height: 268 }, aspectRatio: "auto" };
  const avg = holding?.avg;
  // 산 가격이 보이는 범위 밖이면 선 대신 글로 알려 준다
  const seen = data && (kind === "line" ? yRange(data) : candleRange(data));
  const away = avg && seen ? (avg > seen[1] ? "위" : avg < seen[0] ? "아래" : "") : "";
  const inner = [
    <Grid key="g" horizontal numTicksRows={4} />,
    <YAxis key="y" orientation="right" numTicks={4} formatValue={(v: number) => F.axis(v, quote)} />,
    <ChartTooltip key="t" showDatePill={false} content={({ point }) => {
      const c = point as unknown as Candle;
      return (
        <div className="tip">
          <small>{F.when(c.date, intraday)}</small>
          {kind === "line" ? <b className="num">{F.price(c.close, quote)}</b> : (
            <dl>{([["시가", c.open], ["고가", c.high], ["저가", c.low], ["종가", c.close]] as const).map(([l, v]) => <div key={l}><dt>{l}</dt><dd className="num">{F.price(v, quote)}</dd></div>)}</dl>
          )}
          {(c.vol ?? 0) > 0 && <small className="num">거래량 {F.amount(c.vol!)} {base}</small>}
        </div>
      );
    }} />,
  ];
  return (
    <Sheet full title={<><Coin base={base} size={22} />{label(k)}</>}
      right={<button className={"ib star" + (fav ? " on" : "")} aria-pressed={fav} aria-label="관심코인" onClick={() => (toggleFav(k), toast(fav ? "관심에서 뺐어요" : "관심에 넣었어요"))}><Icon n="star" fill={fav} /></button>}>
      <div className="d-head">
        <small>{koName(base) || base} · {exOf(ex).name}</small>
        <div className="d-price">{t ? <Flash v={t.price}>{F.price(t.price, quote)}</Flash> : "–"}<span>{quote}</span></div>
        {t && <p><Rate r={t.rate} /> <span className={"num " + tone(t.rate)}>{t.change > 0 ? "+" : ""}{F.price(t.change, quote)}</span><em>{exOf(ex).basis}</em></p>}
        {quote !== "KRW" && t && krwUnit > 0 && <p className="sub num">약 {F.krw(t.price * krwUnit)}원{usdKrw()?.src === "usdt" ? " (테더 기준)" : ""}</p>}
      </div>
      {mark && (
        <p className="d-rang"><Icon n="bell" size={18} /><span><b className="num">{F.when(new Date(mark.at), true)}</b>에 <b className="num">{F.price(mark.price, quote)}</b>에서 울렸어요{t && <>. 그 뒤 <Rate r={t.price / mark.price - 1} /></>}</span></p>
      )}
      <div className="d-chart">
        {data ? (kind === "line" ? (
          <AreaChart key={period} data={data} yDomain={yRange(data)} {...common} animationDuration={700} yDomainTween={false}>
            <Volume rows={data} />{inner}<Area dataKey="close" fill={color} stroke={color} fillOpacity={0.18} strokeWidth={2} /><Lines rows={data} ma={ma} avg={avg} mark={mark} />
          </AreaChart>
        ) : (
          <CandlestickChart key={period} data={data} {...common} animationDuration={700} candleGap={0.3} yDomainTween={false}>
            <Volume rows={data} />{inner}<Candlestick positiveFill="var(--up)" negativeFill="var(--down)" animate={false} fadedOpacity={0.45} /><Lines rows={data} ma={ma} avg={avg} mark={mark} />
          </CandlestickChart>
        )) : err ? <Empty title="차트를 못 받았어요" body="잠시 뒤에 다시 받아 주세요."><button className="btn ghost" onClick={() => setAgain(again + 1)}>다시 받기</button></Empty>
          : <div className="chart-load"><i /><p>{slow ? "업비트는 10초에 한 번만 차트를 보내 줘요. 곧 떠요." : "차트 불러오는 중"}</p></div>}
      </div>
      <div className="bar">
        <Seg small id="period" label="기간" value={period} onChange={setPeriod} items={PERIODS} />
        <Seg small id="kind" label="차트 모양" value={kind} onChange={setKind} items={[{ id: "line", label: "선" }, { id: "candle", label: "봉" }]} />
      </div>
      {data && (
        <div className="legend">
          <button aria-pressed={ma} onClick={() => setSetting("ma", !ma)}>{MA.map((m) => <span key={m.n}><i style={{ background: m.color }} />{m.n}개 평균</span>)}<em>{ma ? "숨기기" : "보기"}</em></button>
          {data.some((r) => r.vol) && <span><i className="bar-i" />거래량</span>}
        </div>
      )}
      {away && <p className="note">내 평균 매수가 {F.price(avg!, quote)}는 지금 보이는 차트보다 {away}에 있어요.</p>}
      {chartKey(k) !== k && <p className="note">{exOf(ex).name}은 차트를 열어 두지 않아 {exOf(parseKey(chartKey(k)).ex).name} 차트를 보여 줘요. 가격은 {exOf(ex).name} 가격이에요.</p>}
      {data && <p className="d-span">{kind === "candle" && rows!.length > 60 ? "보이는 구간" : PERIODS.find((p) => p.id === period)!.label + " 동안"} <Rate r={span} /></p>}
      {t && (
        <section className="card">
          <div className="hl"><span>저가 <b className="num">{F.price(t.low, quote)}</b></span><span>고가 <b className="num">{F.price(t.high, quote)}</b></span></div>
          <Range t={t} />
          <dl className="kv">
            <div><dt>24시간 거래대금</dt><dd className="num">{krwUnit ? F.big(t.vol * krwUnit) + "원" : F.big(t.vol) + " " + quote}</dd></div>
            {holding && <div><dt>내 보유</dt><dd className="num">{F.qty(holding.qty)} {base} · <Rate r={t.price / holding.avg - 1} /></dd></div>}
            {alerts > 0 && <div><dt>켜진 알림</dt><dd>{alerts}개</dd></div>}
          </dl>
        </section>
      )}
      <Elsewhere k={k} />
      <div className="actions">
        <button className="btn ghost" onClick={() => nav.open({ t: "asset", key: k, id: holding?.id })}>{holding ? "자산 수정" : "자산에 추가"}</button>
        <button className="btn" onClick={() => nav.open({ t: "alert", key: k })}>가격 알림 만들기</button>
      </div>
    </Sheet>
  );
}
