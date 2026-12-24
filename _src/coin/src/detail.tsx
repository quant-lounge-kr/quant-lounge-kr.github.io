import { useEffect, useMemo, useState } from "react";
import { Area, AreaChart, Candlestick, CandlestickChart, ChartTooltip, Grid, YAxis } from "./charts";
import * as F from "./fmt";
import { exOf, koName, krwPer, loadCandles, parseKey, PERIODS, upbitWait, usdKrw, useTicker, type Candle, type Period } from "./market";
import { Empty, label, yRange } from "./market-view";
import { toggleFav, useStore } from "./store";
import { Coin, Flash, Icon, nav, Range, Rate, Seg, Sheet, toast, tone } from "./ui";

export function Detail({ k }: { k: string }) {
  const t = useTicker(k);
  const { ex, base, quote } = parseKey(k);
  const fav = useStore((s) => s.favs.includes(k));
  const first = useStore((s) => s.settings.chart);
  const holding = useStore((s) => s.holdings.find((h) => h.key === k));
  const alerts = useStore((s) => s.alerts.filter((a) => a.key === k && a.on).length);
  const [kind, setKind] = useState(first);
  const [period, setPeriod] = useState<Period>("1d");
  const [rows, set] = useState<Candle[] | null>(null);
  const [err, setErr] = useState(false);
  const [slow, setSlow] = useState(false);
  const [again, setAgain] = useState(0);
  useEffect(() => {
    let on = true;
    set(null);
    setErr(false);
    setSlow(ex === "upbit" && upbitWait() > 1500);
    loadCandles(k, period, () => on).then((r) => on && set(r), () => on && setErr(true));
    return () => void (on = false);
  }, [k, period, again]);
  // 마지막 봉은 지금 가격으로 이어 준다. 촛대는 좁은 화면에서도 보이게 최근 60개만.
  const data = useMemo(() => {
    if (!rows) return null;
    const r = kind === "candle" ? rows.slice(-60) : rows;
    const l = r[r.length - 1];
    return t ? [...r.slice(0, -1), { ...l, close: t.price, high: Math.max(l.high, t.price), low: Math.min(l.low, t.price) }] : r;
  }, [rows, kind, t?.price]);
  const span = data ? data[data.length - 1].close / data[0].open - 1 : 0;
  const color = span >= 0 ? "var(--up)" : "var(--down)";
  const intraday = period === "1d" || period === "1w" || period === "1m";
  const krwUnit = krwPer(quote);
  const common = { margin: { top: 14, right: t && t.price < 0.01 ? 88 : 62, bottom: 14, left: 0 }, style: { height: 268 }, aspectRatio: "auto" };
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
      <div className="d-chart">
        {data ? (kind === "line" ? (
          <AreaChart key={period} data={data} yDomain={yRange(data)} {...common} animationDuration={700} yDomainTween={false}>
            {inner}<Area dataKey="close" fill={color} stroke={color} fillOpacity={0.18} strokeWidth={2} />
          </AreaChart>
        ) : (
          <CandlestickChart key={period} data={data} {...common} animationDuration={700} candleGap={0.3} yDomainTween={false}>
            {inner}<Candlestick positiveFill="var(--up)" negativeFill="var(--down)" animate={false} fadedOpacity={0.45} />
          </CandlestickChart>
        )) : err ? <Empty title="차트를 못 받았어요" body="잠시 뒤에 다시 받아 주세요."><button className="btn ghost" onClick={() => setAgain(again + 1)}>다시 받기</button></Empty>
          : <div className="chart-load"><i /><p>{slow ? "업비트는 10초에 한 번만 차트를 보내 줘요. 곧 떠요." : "차트 불러오는 중"}</p></div>}
      </div>
      <div className="bar">
        <Seg small id="period" label="기간" value={period} onChange={setPeriod} items={PERIODS} />
        <Seg small id="kind" label="차트 모양" value={kind} onChange={setKind} items={[{ id: "line", label: "선" }, { id: "candle", label: "봉" }]} />
      </div>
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
      <div className="actions">
        <button className="btn ghost" onClick={() => nav.open({ t: "asset", key: k, id: holding?.id })}>{holding ? "자산 수정" : "자산에 추가"}</button>
        <button className="btn" onClick={() => nav.open({ t: "alert", key: k })}>가격 알림 만들기</button>
      </div>
    </Sheet>
  );
}
