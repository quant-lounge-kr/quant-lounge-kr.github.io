// 거래소별 공개 시세 주소와 해석. 앱과 알림 서버(_src/coin-worker)가 같이 쓴다.
export type ExId = "upbit" | "bithumb" | "binance" | "bybit" | "bybitf" | "bitfinex" | "coinbase" | "coinone" | "digitalx" | "htx" | "htxf" | "okx" | "okxf" | "kucoin" | "gate" | "mexc" | "bitget";
export type Period = "1d" | "1w" | "1m" | "3m" | "1y";
/** 코인, 통화, 가격, 비교 가격, 고가, 저가, 거래대금 */
export type Row = [base: string, quote: string, price: number, open: number, high: number, low: number, vol: number];
/** 시각(ms), 시가, 고가, 저가, 종가, 거래량(코인 수) */
export type Bar = [number, number, number, number, number, number?];
export interface Feed {
  host: string;
  quotes: string[];
  tickers: string;
  parse: (d: any) => Row[];
  candles: (base: string, quote: string, p: Period) => string;
  bars: (d: any) => Bar[];
  /** 브라우저에서 바로 못 부르는 곳: 우리 서버를 거친다 */
  proxy?: boolean;
}
const N = Number;
const per = <T,>(a: T, b: T, c: T, d: T, e: T) => ({ "1d": a, "1w": b, "1m": c, "3m": d, "1y": e });
const split = (s: string, quotes: string[]): [string, string] | null => {
  const q = quotes.find((x) => s.endsWith(x) && s.length > x.length);
  return q ? [s.slice(0, -q.length), q] : null;
};
/** 붙여 쓴 기호(BTCUSDT)를 코인과 통화로 나눠 담는다 */
const joined = (quotes: string[], list: any[], f: (r: any) => [string, number, number, number, number, number]): Row[] =>
  list.flatMap((r) => {
    const [sym, ...v] = f(r);
    const s = split(sym.toUpperCase(), quotes);
    return s ? [[...s, ...v] as Row] : [];
  });
const U = ["USDT", "USDC"];
const n = per(96, 168, 180, 90, 52);
const kr = (d: any[]): Row[] => d.map((t) => {
  const [q, b] = t.market.split("-");
  return [b, q, t.trade_price, t.prev_closing_price, t.high_price, t.low_price, t.acc_trade_price_24h];
});
const krBars = (d: any[]): Bar[] => d.map((k) => [Date.parse(k.candle_date_time_utc + "Z"), k.opening_price, k.high_price, k.low_price, k.trade_price, k.candle_acc_trade_volume]);
const krPath = per("minutes/10?count=144", "minutes/60?count=168", "minutes/240?count=180", "days?count=90", "weeks?count=52");
const bybit = (cat: string): Feed => ({
  host: "https://api.bybit.com", quotes: cat === "spot" ? U : ["USDT"],
  tickers: `/v5/market/tickers?category=${cat}`,
  parse: (d) => joined(cat === "spot" ? U : ["USDT"], d.result.list, (r) => [r.symbol, N(r.lastPrice), N(r.prevPrice24h), N(r.highPrice24h), N(r.lowPrice24h), N(r.turnover24h)]),
  candles: (b, q, p) => `/v5/market/kline?category=${cat}&symbol=${b}${q}&interval=${per("15", "60", "240", "D", "W")[p]}&limit=${n[p]}`,
  bars: (d) => d.result.list.map((k: string[]) => [N(k[0]), N(k[1]), N(k[2]), N(k[3]), N(k[4]), N(k[5])]),
});
const okx = (swap: boolean): Feed => ({
  host: "https://www.okx.com", quotes: swap ? ["USDT"] : U,
  tickers: `/api/v5/market/tickers?instType=${swap ? "SWAP" : "SPOT"}`,
  // 선물의 volCcy24h 는 코인 수량이라 가격을 곱해 거래대금으로 바꾼다
  parse: (d) => d.data.flatMap((r: any) => {
    const [b, q, x] = r.instId.split("-");
    if (!!x !== swap) return [];
    return [[b, q, N(r.last), N(r.open24h), N(r.high24h), N(r.low24h), N(r.volCcy24h) * (swap ? N(r.last) : 1)]];
  }),
  candles: (b, q, p) => `/api/v5/market/candles?instId=${b}-${q}${swap ? "-SWAP" : ""}&bar=${per("15m", "1H", "4H", "1D", "1W")[p]}&limit=${n[p]}`,
  bars: (d) => d.data.map((k: string[]) => [N(k[0]), N(k[1]), N(k[2]), N(k[3]), N(k[4]), N(k[swap ? 6 : 5])]),
});
const hp = per("15min", "60min", "4hour", "1day", "1week");
const htxBars = (d: any): Bar[] => d.data.map((k: any) => [k.id * 1000, k.open, k.high, k.low, k.close, N(k.amount)]);

export const FEEDS: Record<ExId, Feed> = {
  upbit: { host: "https://api.upbit.com", quotes: ["KRW"], tickers: "/v1/ticker/all?quote_currencies=KRW", parse: kr, candles: (b, q, p) => `/v1/candles/${krPath[p]}&market=${q}-${b}`, bars: krBars },
  // 빗썸은 목록 전체를 한 번에 주는 주소가 없어 tickers 뒤에 markets 를 붙여 부른다
  bithumb: { host: "https://api.bithumb.com", quotes: ["KRW"], tickers: "/v1/ticker?markets=", parse: kr, candles: (b, q, p) => `/v1/candles/${krPath[p]}&market=${q}-${b}`, bars: krBars },
  binance: {
    host: "https://data-api.binance.vision", quotes: ["USDT", "USDC", "BTC"], tickers: "/api/v3/ticker/24hr?type=MINI",
    parse: (d) => joined(["USDT", "USDC", "BTC"], d.filter((r: any) => r.count > 0), (r) => [r.symbol, N(r.lastPrice), N(r.openPrice), N(r.highPrice), N(r.lowPrice), N(r.quoteVolume)]),
    candles: (b, q, p) => `/api/v3/klines?symbol=${encodeURIComponent(b + q)}&interval=${per("15m", "1h", "4h", "1d", "1w")[p]}&limit=${n[p]}`,
    bars: (d) => d.map((k: any[]) => [k[0], N(k[1]), N(k[2]), N(k[3]), N(k[4]), N(k[5])]),
  },
  bybit: bybit("spot"),
  bybitf: bybit("linear"),
  bitfinex: {
    host: "https://api-pub.bitfinex.com", quotes: ["USD"], proxy: true, tickers: "/v2/tickers?symbols=ALL",
    parse: (d) => d.flatMap((r: any[]) => {
      if (r[0][0] !== "t" || r[0].startsWith("tTEST") || !r[0].endsWith("USD")) return [];
      const b = r[0].slice(1, -3).replace(/:$/, "");
      return [[({ UST: "USDT", UDC: "USDC" } as any)[b] ?? b, "USD", r[7], r[7] - r[5], r[9], r[10], r[8] * r[7]]];
    }),
    candles: (b, _q, p) => {
      const s = ({ USDT: "UST", USDC: "UDC" } as any)[b] ?? b;
      return `/v2/candles/trade:${per("15m", "1h", "6h", "1D", "1W")[p]}:t${s}${s.length > 3 ? ":" : ""}USD/hist?limit=${per(96, 168, 120, 90, 52)[p]}`;
    },
    bars: (d) => d.map((k: number[]) => [k[0], k[1], k[3], k[4], k[2], k[5]]),
  },
  coinbase: {
    host: "https://api.exchange.coinbase.com", quotes: ["USD"], tickers: "/products/stats",
    parse: (d) => Object.entries<any>(d).flatMap(([id, v]) => {
      const s = v.stats_24hour;
      return id.endsWith("-USD") && s ? [[id.slice(0, -4), "USD", N(s.last), N(s.open), N(s.high), N(s.low), N(s.volume) * N(s.last)] as Row] : [];
    }),
    candles: () => "", // 한 번에 300개까지라 market.ts 에서 나눠 받는다
    bars: (d) => d.map((k: number[]) => [k[0] * 1000, k[3], k[2], k[1], k[4], k[5]]),
  },
  coinone: {
    host: "https://api.coinone.co.kr", quotes: ["KRW"], proxy: true, tickers: "/public/v2/ticker_new/KRW",
    parse: (d) => d.tickers.map((r: any) => [r.target_currency.toUpperCase(), "KRW", N(r.last), N(r.first), N(r.high), N(r.low), N(r.quote_volume)]),
    candles: (b, q, p) => `/public/v2/chart/${q}/${b}?interval=${per("15m", "1h", "4h", "1d", "1w")[p]}&size=${n[p]}`,
    bars: (d) => d.chart.map((k: any) => [k.timestamp, N(k.open), N(k.high), N(k.low), N(k.close), N(k.target_volume)]),
  },
  digitalx: {
    host: "https://api.korbit.co.kr", quotes: ["KRW"], proxy: true, tickers: "/v2/tickers",
    parse: (d) => d.data.filter((r: any) => r.symbol.endsWith("_krw")).map((r: any) => [r.symbol.slice(0, -4).toUpperCase(), "KRW", N(r.close), N(r.prevClose), N(r.high), N(r.low), N(r.quoteVolume)]),
    candles: (b, q, p) => `/v2/candles?symbol=${b.toLowerCase()}_${q.toLowerCase()}&interval=${per("15", "60", "240", "1D", "1W")[p]}&limit=${n[p]}`,
    bars: (d) => d.data.map((k: any) => [k.timestamp, N(k.open), N(k.high), N(k.low), N(k.close), N(k.volume)]),
  },
  htx: {
    host: "https://api.htx.com", quotes: U, tickers: "/market/tickers",
    parse: (d) => joined(U, d.data, (r) => [r.symbol, r.close, r.open, r.high, r.low, r.vol]),
    candles: (b, q, p) => `/market/history/kline?period=${hp[p]}&size=${n[p]}&symbol=${(b + q).toLowerCase()}`, bars: htxBars,
  },
  htxf: {
    host: "https://api.hbdm.com", quotes: ["USDT"], tickers: "/linear-swap-ex/market/detail/batch_merged?business_type=swap",
    parse: (d) => d.ticks.flatMap((r: any) => {
      const [b, q] = r.contract_code.split("-");
      return [[b, q, N(r.close), N(r.open), N(r.high), N(r.low), N(r.trade_turnover)]];
    }),
    candles: (b, q, p) => `/linear-swap-ex/market/history/kline?contract_code=${b}-${q}&period=${hp[p]}&size=${n[p]}`, bars: htxBars,
  },
  okx: okx(false),
  okxf: okx(true),
  kucoin: {
    host: "https://api.kucoin.com", quotes: U, proxy: true, tickers: "/api/v1/market/allTickers",
    parse: (d) => d.data.ticker.map((r: any) => {
      const [b, q] = r.symbol.split("-");
      return [b, q, N(r.last), N(r.last) - N(r.changePrice), N(r.high), N(r.low), N(r.volValue)];
    }),
    candles: (b, q, p) => {
      const now = Math.floor(Date.now() / 3e5) * 300, sec = per(900, 3600, 14400, 86400, 604800)[p] * n[p];
      return `/api/v1/market/candles?type=${per("15min", "1hour", "4hour", "1day", "1week")[p]}&symbol=${b}-${q}&startAt=${now - sec}&endAt=${now + 300}`;
    },
    bars: (d) => d.data.map((k: string[]) => [N(k[0]) * 1000, N(k[1]), N(k[3]), N(k[4]), N(k[2]), N(k[5])]),
  },
  gate: {
    host: "https://api.gateio.ws", quotes: U, tickers: "/api/v4/spot/tickers",
    parse: (d) => d.map((r: any) => {
      const i = r.currency_pair.lastIndexOf("_"), c = N(r.last);
      return [r.currency_pair.slice(0, i), r.currency_pair.slice(i + 1), c, c / (1 + N(r.change_percentage) / 100), N(r.high_24h), N(r.low_24h), N(r.quote_volume)];
    }),
    candles: (b, q, p) => `/api/v4/spot/candlesticks?currency_pair=${b}_${q}&interval=${per("15m", "1h", "4h", "1d", "7d")[p]}&limit=${n[p]}`,
    bars: (d) => d.map((k: string[]) => [N(k[0]) * 1000, N(k[5]), N(k[3]), N(k[4]), N(k[2]), N(k[6])]),
  },
  mexc: {
    host: "https://api.mexc.com", quotes: U, proxy: true, tickers: "/api/v3/ticker/24hr",
    parse: (d) => joined(U, d, (r) => [r.symbol, N(r.lastPrice), N(r.openPrice), N(r.highPrice), N(r.lowPrice), N(r.quoteVolume)]),
    candles: (b, q, p) => `/api/v3/klines?symbol=${b}${q}&interval=${per("15m", "60m", "4h", "1d", "1W")[p]}&limit=${n[p]}`,
    bars: (d) => d.map((k: any[]) => [k[0], N(k[1]), N(k[2]), N(k[3]), N(k[4]), N(k[5])]),
  },
  bitget: {
    host: "https://api.bitget.com", quotes: U, tickers: "/api/v2/spot/market/tickers",
    // 주식 토큰(RNVDA 등)은 실제 주식시장 거래대금이 섞여 온다. 비트코인의 10%를 넘는 R… 종목의 거래대금은 쓰지 않는다
    parse: (d) => {
      const btc = N(d.data.find((r: any) => r.symbol === "BTCUSDT")?.usdtVolume) || Infinity;
      return joined(U, d.data, (r) => [r.symbol, N(r.lastPr), N(r.open), N(r.high24h), N(r.low24h), r.symbol[0] === "R" && N(r.usdtVolume) > btc / 10 ? 0 : N(r.usdtVolume)]);
    },
    candles: (b, q, p) => `/api/v2/spot/market/candles?symbol=${b}${q}&granularity=${per("15min", "1h", "4h", "1day", "1week")[p]}&limit=${n[p]}`,
    bars: (d) => d.data.map((k: string[]) => [N(k[0]), N(k[1]), N(k[2]), N(k[3]), N(k[4]), N(k[5])]),
  },
};
