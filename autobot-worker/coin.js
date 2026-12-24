// coin-worker/worker.ts
import { DurableObject } from "cloudflare:workers";

// coin/src/feeds.ts
var N = Number;
var per = (a, b, c, d, e) => ({ "1d": a, "1w": b, "1m": c, "3m": d, "1y": e });
var split = (s, quotes) => {
  const q = quotes.find((x) => s.endsWith(x) && s.length > x.length);
  return q ? [s.slice(0, -q.length), q] : null;
};
var joined = (quotes, list, f) => list.flatMap((r) => {
  const [sym, ...v] = f(r);
  const s = split(sym.toUpperCase(), quotes);
  return s ? [[...s, ...v]] : [];
});
var U = ["USDT", "USDC"];
var n = per(96, 168, 180, 90, 52);
var kr = (d) => d.map((t) => {
  const [q, b] = t.market.split("-");
  return [b, q, t.trade_price, t.prev_closing_price, t.high_price, t.low_price, t.acc_trade_price_24h];
});
var krBars = (d) => d.map((k) => [Date.parse(k.candle_date_time_utc + "Z"), k.opening_price, k.high_price, k.low_price, k.trade_price, k.candle_acc_trade_volume]);
var krPath = per("minutes/10?count=144", "minutes/60?count=168", "minutes/240?count=180", "days?count=90", "weeks?count=52");
var bybit = (cat2) => ({
  host: "https://api.bybit.com",
  quotes: cat2 === "spot" ? U : ["USDT"],
  tickers: `/v5/market/tickers?category=${cat2}`,
  parse: (d) => joined(cat2 === "spot" ? U : ["USDT"], d.result.list, (r) => [r.symbol, N(r.lastPrice), N(r.prevPrice24h), N(r.highPrice24h), N(r.lowPrice24h), N(r.turnover24h)]),
  candles: (b, q, p) => `/v5/market/kline?category=${cat2}&symbol=${b}${q}&interval=${per("15", "60", "240", "D", "W")[p]}&limit=${n[p]}`,
  bars: (d) => d.result.list.map((k) => [N(k[0]), N(k[1]), N(k[2]), N(k[3]), N(k[4]), N(k[5])])
});
var okx = (swap) => ({
  host: "https://www.okx.com",
  quotes: swap ? ["USDT"] : U,
  tickers: `/api/v5/market/tickers?instType=${swap ? "SWAP" : "SPOT"}`,
  // 선물의 volCcy24h 는 코인 수량이라 가격을 곱해 거래대금으로 바꾼다
  parse: (d) => d.data.flatMap((r) => {
    const [b, q, x] = r.instId.split("-");
    if (!!x !== swap) return [];
    return [[b, q, N(r.last), N(r.open24h), N(r.high24h), N(r.low24h), N(r.volCcy24h) * (swap ? N(r.last) : 1)]];
  }),
  candles: (b, q, p) => `/api/v5/market/candles?instId=${b}-${q}${swap ? "-SWAP" : ""}&bar=${per("15m", "1H", "4H", "1D", "1W")[p]}&limit=${n[p]}`,
  bars: (d) => d.data.map((k) => [N(k[0]), N(k[1]), N(k[2]), N(k[3]), N(k[4]), N(k[swap ? 6 : 5])])
});
var hp = per("15min", "60min", "4hour", "1day", "1week");
var htxBars = (d) => d.data.map((k) => [k.id * 1e3, k.open, k.high, k.low, k.close, N(k.amount)]);
var FEEDS = {
  upbit: { host: "https://api.upbit.com", quotes: ["KRW"], tickers: "/v1/ticker/all?quote_currencies=KRW", parse: kr, candles: (b, q, p) => `/v1/candles/${krPath[p]}&market=${q}-${b}`, bars: krBars },
  // 빗썸은 목록 전체를 한 번에 주는 주소가 없어 tickers 뒤에 markets 를 붙여 부른다
  bithumb: { host: "https://api.bithumb.com", quotes: ["KRW"], tickers: "/v1/ticker?markets=", parse: kr, candles: (b, q, p) => `/v1/candles/${krPath[p]}&market=${q}-${b}`, bars: krBars },
  binance: {
    host: "https://data-api.binance.vision",
    quotes: ["USDT", "USDC", "BTC"],
    tickers: "/api/v3/ticker/24hr?type=MINI",
    parse: (d) => joined(["USDT", "USDC", "BTC"], d.filter((r) => r.count > 0), (r) => [r.symbol, N(r.lastPrice), N(r.openPrice), N(r.highPrice), N(r.lowPrice), N(r.quoteVolume)]),
    candles: (b, q, p) => `/api/v3/klines?symbol=${encodeURIComponent(b + q)}&interval=${per("15m", "1h", "4h", "1d", "1w")[p]}&limit=${n[p]}`,
    bars: (d) => d.map((k) => [k[0], N(k[1]), N(k[2]), N(k[3]), N(k[4]), N(k[5])])
  },
  bybit: bybit("spot"),
  bybitf: bybit("linear"),
  bitfinex: {
    host: "https://api-pub.bitfinex.com",
    quotes: ["USD"],
    proxy: true,
    tickers: "/v2/tickers?symbols=ALL",
    parse: (d) => d.flatMap((r) => {
      if (r[0][0] !== "t" || r[0].startsWith("tTEST") || !r[0].endsWith("USD")) return [];
      const b = r[0].slice(1, -3).replace(/:$/, "");
      return [[{ UST: "USDT", UDC: "USDC" }[b] ?? b, "USD", r[7], r[7] - r[5], r[9], r[10], r[8] * r[7]]];
    }),
    candles: (b, _q, p) => {
      const s = { USDT: "UST", USDC: "UDC" }[b] ?? b;
      return `/v2/candles/trade:${per("15m", "1h", "6h", "1D", "1W")[p]}:t${s}${s.length > 3 ? ":" : ""}USD/hist?limit=${per(96, 168, 120, 90, 52)[p]}`;
    },
    bars: (d) => d.map((k) => [k[0], k[1], k[3], k[4], k[2], k[5]])
  },
  coinbase: {
    host: "https://api.exchange.coinbase.com",
    quotes: ["USD"],
    tickers: "/products/stats",
    parse: (d) => Object.entries(d).flatMap(([id, v]) => {
      const s = v.stats_24hour;
      return id.endsWith("-USD") && s ? [[id.slice(0, -4), "USD", N(s.last), N(s.open), N(s.high), N(s.low), N(s.volume) * N(s.last)]] : [];
    }),
    candles: () => "",
    // 한 번에 300개까지라 market.ts 에서 나눠 받는다
    bars: (d) => d.map((k) => [k[0] * 1e3, k[3], k[2], k[1], k[4], k[5]])
  },
  coinone: {
    host: "https://api.coinone.co.kr",
    quotes: ["KRW"],
    proxy: true,
    tickers: "/public/v2/ticker_new/KRW",
    parse: (d) => d.tickers.map((r) => [r.target_currency.toUpperCase(), "KRW", N(r.last), N(r.first), N(r.high), N(r.low), N(r.quote_volume)]),
    candles: (b, q, p) => `/public/v2/chart/${q}/${b}?interval=${per("15m", "1h", "4h", "1d", "1w")[p]}&size=${n[p]}`,
    bars: (d) => d.chart.map((k) => [k.timestamp, N(k.open), N(k.high), N(k.low), N(k.close), N(k.target_volume)])
  },
  digitalx: {
    host: "https://api.korbit.co.kr",
    quotes: ["KRW"],
    proxy: true,
    tickers: "/v2/tickers",
    parse: (d) => d.data.filter((r) => r.symbol.endsWith("_krw")).map((r) => [r.symbol.slice(0, -4).toUpperCase(), "KRW", N(r.close), N(r.prevClose), N(r.high), N(r.low), N(r.quoteVolume)]),
    candles: (b, q, p) => `/v2/candles?symbol=${b.toLowerCase()}_${q.toLowerCase()}&interval=${per("15", "60", "240", "1D", "1W")[p]}&limit=${n[p]}`,
    bars: (d) => d.data.map((k) => [k.timestamp, N(k.open), N(k.high), N(k.low), N(k.close), N(k.volume)])
  },
  htx: {
    host: "https://api.htx.com",
    quotes: U,
    tickers: "/market/tickers",
    parse: (d) => joined(U, d.data, (r) => [r.symbol, r.close, r.open, r.high, r.low, r.vol]),
    candles: (b, q, p) => `/market/history/kline?period=${hp[p]}&size=${n[p]}&symbol=${(b + q).toLowerCase()}`,
    bars: htxBars
  },
  htxf: {
    host: "https://api.hbdm.com",
    quotes: ["USDT"],
    tickers: "/linear-swap-ex/market/detail/batch_merged?business_type=swap",
    parse: (d) => d.ticks.flatMap((r) => {
      const [b, q] = r.contract_code.split("-");
      return [[b, q, N(r.close), N(r.open), N(r.high), N(r.low), N(r.trade_turnover)]];
    }),
    candles: (b, q, p) => `/linear-swap-ex/market/history/kline?contract_code=${b}-${q}&period=${hp[p]}&size=${n[p]}`,
    bars: htxBars
  },
  okx: okx(false),
  okxf: okx(true),
  kucoin: {
    host: "https://api.kucoin.com",
    quotes: U,
    proxy: true,
    tickers: "/api/v1/market/allTickers",
    parse: (d) => d.data.ticker.map((r) => {
      const [b, q] = r.symbol.split("-");
      return [b, q, N(r.last), N(r.last) - N(r.changePrice), N(r.high), N(r.low), N(r.volValue)];
    }),
    candles: (b, q, p) => {
      const now = Math.floor(Date.now() / 3e5) * 300, sec = per(900, 3600, 14400, 86400, 604800)[p] * n[p];
      return `/api/v1/market/candles?type=${per("15min", "1hour", "4hour", "1day", "1week")[p]}&symbol=${b}-${q}&startAt=${now - sec}&endAt=${now + 300}`;
    },
    bars: (d) => d.data.map((k) => [N(k[0]) * 1e3, N(k[1]), N(k[3]), N(k[4]), N(k[2]), N(k[5])])
  },
  gate: {
    host: "https://api.gateio.ws",
    quotes: U,
    tickers: "/api/v4/spot/tickers",
    parse: (d) => d.map((r) => {
      const i = r.currency_pair.lastIndexOf("_"), c = N(r.last);
      return [r.currency_pair.slice(0, i), r.currency_pair.slice(i + 1), c, c / (1 + N(r.change_percentage) / 100), N(r.high_24h), N(r.low_24h), N(r.quote_volume)];
    }),
    candles: (b, q, p) => `/api/v4/spot/candlesticks?currency_pair=${b}_${q}&interval=${per("15m", "1h", "4h", "1d", "7d")[p]}&limit=${n[p]}`,
    bars: (d) => d.map((k) => [N(k[0]) * 1e3, N(k[5]), N(k[3]), N(k[4]), N(k[2]), N(k[6])])
  },
  mexc: {
    host: "https://api.mexc.com",
    quotes: U,
    proxy: true,
    tickers: "/api/v3/ticker/24hr",
    parse: (d) => joined(U, d, (r) => [r.symbol, N(r.lastPrice), N(r.openPrice), N(r.highPrice), N(r.lowPrice), N(r.quoteVolume)]),
    candles: (b, q, p) => `/api/v3/klines?symbol=${b}${q}&interval=${per("15m", "60m", "4h", "1d", "1W")[p]}&limit=${n[p]}`,
    bars: (d) => d.map((k) => [k[0], N(k[1]), N(k[2]), N(k[3]), N(k[4]), N(k[5])])
  },
  bitget: {
    host: "https://api.bitget.com",
    quotes: U,
    tickers: "/api/v2/spot/market/tickers",
    // 주식 토큰(RNVDA 등)은 실제 주식시장 거래대금이 섞여 온다. 비트코인의 10%를 넘는 R… 종목의 거래대금은 쓰지 않는다
    parse: (d) => {
      const btc = N(d.data.find((r) => r.symbol === "BTCUSDT")?.usdtVolume) || Infinity;
      return joined(U, d.data, (r) => [r.symbol, N(r.lastPr), N(r.open), N(r.high24h), N(r.low24h), r.symbol[0] === "R" && N(r.usdtVolume) > btc / 10 ? 0 : N(r.usdtVolume)]);
    },
    candles: (b, q, p) => `/api/v2/spot/market/candles?symbol=${b}${q}&granularity=${per("15min", "1h", "4h", "1day", "1week")[p]}&limit=${n[p]}`,
    bars: (d) => d.data.map((k) => [N(k[0]), N(k[1]), N(k[2]), N(k[3]), N(k[4]), N(k[5])])
  }
};

// coin/src/fmt.ts
var nf = (min, max) => new Intl.NumberFormat("ko-KR", { minimumFractionDigits: min, maximumFractionDigits: max });
var F = Array.from({ length: 13 }, (_, i) => nf(0, i));
var F2 = nf(2, 2);
function price(p, quote) {
  const a = Math.abs(p);
  if (!a) return "0";
  if (quote === "KRW") return F[a >= 1e3 ? 0 : a >= 100 ? 1 : a >= 1 ? 2 : a >= 0.01 ? 4 : 8].format(p);
  if (quote === "BTC") return F[8].format(p);
  if (a >= 1e3) return F2.format(p);
  if (a >= 1) return F[4].format(p);
  return F[Math.min(12, 4 - Math.floor(Math.log10(a)))].format(p);
}

// coin/src/names.json
var names_default = { "0G": "제로지", "1INCH": "1인치네트워크", "2Z": "더블제로", A: "볼타", A8: "에인션트8", AAVE: "에이브", ACE: "퓨저니스트", ACH: "알케미페이", ACM: "AC밀란", ACS: "액세스프로토콜", ACU: "아큐라스트", ADA: "에이다", ADP: "어댑터토큰", AEON: "이온", AERO: "에어로드롬파이낸스", AFC: "아스날", AGI: "델리시움", AGLD: "어드벤처골드", AHT: "아하토큰", AI: "젠신", AIA: "디에이전트에이아이", AIOZ: "아이오즈네트워크", AKT: "아카시네트워크", AL: "아치루트", ALGO: "알고랜드", ALICE: "마이네이버앨리스", ALLO: "알로라", ALT: "알트레이어", AMO: "아모코인", AMP: "앰프", AMP2: "앰프", ANIME: "애니메코인", ANKR: "앵커", APE: "에이프코인", API3: "에이피아이쓰리", APT: "앱토스", AR: "알위브", ARB: "아비트럼", ARDR: "아더", ARK: "아크", ARKM: "아캄", ARPA: "알파", ARX: "아르키움", ASTER: "아스터", ASTR: "아스타", AT: "아프로", ATH: "에이셔", ATM: "아틀레티코마드리드", ATOM: "코스모스", AUCTION: "바운스토큰", AUDIO: "오디우스", AVA: "트라발라", AVAIL: "어베일", AVAX: "아발란체", AVL: "아발론", AVNT: "베란타", AWE: "에이더블유이", AXIS: "액시스로보틱스", AXL: "엑셀라", AXS: "엑시인피니티", AZTEC: "아즈텍", B3: "비쓰리", BABY: "바빌론", BANK: "로렌조프로토콜", BAR: "FC바르셀로나", BARD: "롬바드", BASED: "베이스드", BAT: "베이직어텐션토큰", BB: "바운스빗", BCH: "비트코인캐시", BEAM: "빔", BEL: "벨라프로토콜", BERA: "베라체인", BFC: "바이프로스트", BICO: "바이코노미", BIGTIME: "빅타임", BILL: "빌리언즈", BIO: "바이오프로토콜", BIOT: "바이오패스포트", BIRB: "문버드", BLEND: "플루언트", BLESS: "블레스", BLUE: "블루핀", BMT: "버블맵스", BNB: "비앤비", BNT: "뱅코르", BOB: "비오비", BOBA: "보바토큰", BONK: "봉크", BORA: "보라", BOUNTY: "체인바운티", BR: "베드록", BRETT: "브렛", BREV: "브레비스", BSB: "블록스트리트", BSV: "비트코인에스브이", BTC: "비트코인", BTR: "비트레이어", BTT: "비트토렌트", BTW: "비트웨이", C: "체인베이스토큰", C98: "코인98", CAKE: "팬케이크스왑", CAP: "캡", CARDS: "콜렉터크립트", CARV: "카브", CASHCAT: "캐시캣", CBK: "코박토큰", CC: "캔톤", CELO: "셀로", CELR: "셀러네트워크", CFG: "센트리퓨즈", CFX: "콘플럭스", CHECK: "체크메이트", CHIP: "유에스디에이아이", CHR: "크로미아", CHZ: "칠리즈", CITY: "맨체스터시티", CKB: "너보스", CLEAR: "클리어풀", COMP: "컴파운드", COOKIE: "쿠키다오", COS: "콘텐토스", COTI: "코티", COW: "카우프로토콜", CP: "클러스터프로토콜", CRO: "크로노스", CRTS: "크라토스", CRV: "커브", CSPR: "캐스퍼", CT: "콘크리트", CTC: "크레딧코인", CTK: "셴투", CTR: "시트레아", CTSI: "카르테시", CVC: "시빅", CYBER: "사이버", CYS: "싸이식", DAO: "다오메이커", DATA: "데이터네트워크", DBR: "디브릿지", DEBIT: "텔러파이낸스", DEEP: "딥북", DEXE: "딕시", DGAI: "디그리드에이아이", DGB: "디지바이트", DIA: "디아", DKA: "디카르고", DNA: "네오소울", DOGE: "도지코인", DOOD: "두들즈", DOS: "댑오에스", DOT: "폴카닷", DRV: "디라이브", DYDX: "디와이디엑스", EDEN: "오픈에덴", EDGE: "디피니티브", EDGEX: "엣지엑스", EDU: "오픈캠퍼스", EGLD: "멀티버스엑스", EIGEN: "아이겐클라우드", EL: "엘리시아", ELF: "엘프", ELSA: "헤이엘사", ENA: "에테나", ENJ: "엔진코인", ENS: "이더리움네임서비스", ENSO: "엔소", EPT: "밸런스", ERA: "칼데라", ESP: "에스프레소", ETC: "이더리움클래식", ETH: "이더리움", ETHFI: "이더파이", EUL: "오일러", EURC: "이유알코인", F: "신퓨처스", FCT2: "피르마체인", FDUSD: "에프디유에스디", FF: "팔콘파이낸스", FHE: "마인드네트워크", FIGHT: "파이트", FIL: "파일코인", FLOCK: "플록", FLOKI: "플로키", FLR: "플레어", FLUID: "플루이드", FLUX: "플럭스", FOLD: "인터폴드", FORT: "포르타", FRAX: "프랙스", G: "그래비티", GAME2: "게임빌드", GAS: "가스", GEN: "젠레이어", GEOD: "지오드넷", GHX: "게이머코인", GLM: "골렘", GLMR: "문빔", GMT: "스테픈", GMX: "지엠엑스", GNO: "노시스", GPS: "고플러스", GRAM: "그램", GRASS: "그래스", GRND: "슈퍼워크", GRT: "더그래프", GRVT: "그래비티토큰", GTC: "깃코인", GWEI: "이더가스", HAEDAL: "해달프로토콜", HBAR: "헤데라", HEMI: "헤미", HFT: "해시플로우", HIVE: "하이브", HNT: "헬륨", HOLO: "홀로월드에이아이", HOME: "디파이앱", HP: "히포프로토콜", HPP: "하우스파티프로토콜", HUMA: "후마파이낸스", HUNT: "헌트", HYPE: "하이퍼리퀴드", HYPER: "하이퍼레인", ICNT: "임파서블클라우드네트워크", ICP: "인터넷컴퓨터", ID: "스페이스아이디", ILV: "일루비움", IMX: "이뮤터블엑스", IN: "인피닛", INIT: "이니시아", INJ: "인젝티브", INTER: "인터밀란", IO: "아이오넷", IOST: "아이오에스티", IOTA: "아이오타", IOTX: "아이오텍스", IQ: "아이큐", IRYS: "아이리스", JOE: "조", JPYC: "제이피와이코인", JST: "저스트", JTO: "지토", JUP: "주피터", JUV: "유벤투스", KAIA: "카이아", KAITO: "카이토", KAT: "카타나", KAVA: "카바", KERNEL: "커널다오", KGEN: "케이젠", KITE: "카이트", KMNO: "카미노파이낸스", KNC: "카이버네트워크", KNTQ: "키네틱", KSM: "쿠사마", LA: "라그랑주", LAYER: "솔레이어", LDO: "리도다오", LINEA: "리네아", LINK: "체인링크", LISTA: "리스타다오", LIT: "라이터", LM: "레저메타", LPT: "라이브피어", LSK: "리스크", LWP: "루미웨이브프로토콜", MAGIC: "매직", MAGMA: "마그마파이낸스", MANA: "디센트럴랜드", MANTA: "만타네트워크", MAPO: "맵프로토콜", MASK: "마스크네트워크", MAV: "매버릭프로토콜", MAY: "메이플라워", MBL: "무비블록", MBX: "마브렉스", ME: "매직에덴", MED: "메디블록", MEGA: "메가이더", MEME: "밈코인", MEME2: "밈코인", MERL: "멀린체인", MET: "메테오라", MET2: "메테오라", META: "메타디움", META2: "메타다오", METIS: "메티스다오", MEV: "미버스", MEW: "캣인어독스월드", MINA: "미나", MIRA: "미라네트워크", MLK: "밀크", MMT: "모멘텀", MNT: "맨틀", MOC: "모스코인", MOCA: "모카네트워크", MON: "모나드", MOODENG: "무뎅", MORPHO: "모포", MOVE: "무브먼트", MPLX: "메타플렉스", MTL: "메탈", MVC: "마일벌스", MVL: "엠블", NCT: "폴리스웜", NEAR: "니어프로토콜", NEO: "네오", NEWT: "뉴턴프로토콜", NEX: "넥서스", NEXO: "넥소", NFT: "에이아이앤에프티", NIL: "닐리온", NMR: "뉴메레르", NOT: "낫코인", NXPC: "넥스페이스", O: "오원익스체인지", OBSR: "옵저버", OBT: "오비터파이낸스", OCEAN: "오션프로토콜", OGN: "오리진프로토콜", ON: "오로치네트워크", ONDO: "온도파이낸스", ONG: "온톨로지가스", ONT: "온톨로지", OP: "옵티미즘", OPEN: "오픈렛저", OPG: "오픈그라디언트", ORBS: "오브스", ORCA: "오르카", ORDER: "오덜리", OSMO: "오스모시스", OUSD: "오픈유에스디", PARTI: "파티클네트워크", PAXG: "팍스골드", PCI: "페이코인", PEAQ: "피크", PENDLE: "펜들", PENGU: "펏지펭귄", PEPE: "페페", PHA: "팔라네트워크", PIEVERSE: "파이버스", PLUME: "플룸", POD: "돌핀", POKT: "포켓네트워크", POL: "폴리곤에코시스템토큰", POLYX: "폴리매쉬", PONKE: "폰케", PONS: "폰즈", POPCAT: "팝캣", POWR: "파워렛저", PRL: "펄", PROM: "프롬", PROMPT: "웨이파인더", PROS: "파로스", PROVE: "서싱트", PSG: "파리생제르맹", PUFFER: "퍼퍼", PUMP: "펌프펀", PUMPBTC: "펌프", PUNDIX: "펀디엑스", PYBOBO: "카피보보", PYR: "불칸포지드", PYTH: "피스네트워크", PYUSD: "페이팔유에스디", Q: "쿼크에이아이", QKC: "쿼크체인", QNT: "퀀트", QTUM: "퀀텀", QUID: "스퀴드", RAD: "래드웍스", RAY: "레이디움", RE: "리", RED: "레드스톤", REI: "레이", RENDER: "렌더토큰", REQ: "리퀘스트", REZ: "렌조", RITUAL: "리추얼", RLC: "아이젝", RLUSD: "리플유에스디", ROA: "로아코어", ROBO: "패브릭프로토콜", RON: "로닌", RPL: "로켓풀", RSR: "리저브라이트", S: "소닉", SAFE: "세이프", SAHARA: "사하라에이아이", SANC: "생텀", SAND: "샌드박스", SAPIEN: "사피엔", SC: "시아코인", SCR: "스크롤", SD: "스테이더", SEI: "세이", SENT: "센티언트", SFP: "세이프팔", SHELL: "마이쉘", SHIB: "시바이누", SIGN: "사인", SIX: "식스", SKL: "스케일", SKR: "시커", SKY: "스카이프로토콜", SLX: "솔스티스", SNT: "스테이터스네트워크토큰", SOL: "솔라나", SOLV: "솔브프로토콜", SOMI: "솜니아", SONIC: "소닉SVM", SOON: "쑨", SPACE: "스페이스코인", SPK: "스파크", SPX: "에스피엑스6900", SQD: "서브스퀴드", STABLE: "스테이블", STEEM: "스팀", STRAX: "저트라", STRK: "스타크넷", STRN: "새턴", STX: "스택스", SUI: "수이", SUN: "썬", SUPER: "슈퍼버스", SUSHI: "스시스왑", SWAP: "트러스트스왑", SWELL: "스웰네트워크", SXT: "스페이스앤드타임", SYRUP: "메이플파이낸스", T: "쓰레스홀드", TAIKO: "타이코", TAO: "비트텐서", TAVA: "알타바", TDROP: "티드랍", TFUEL: "쎄타퓨엘", THE: "테나", THETA: "쎄타토큰", THQ: "테오릭", TIA: "셀레스티아", TOKAMAK: "토카막네트워크", TOSHI: "토시", TOWNS: "타운즈", TRAC: "오리진트레일", TRB: "텔러", TREE: "트리하우스", TRUMP: "오피셜트럼프", TRUST: "인튜이션", TRX: "트론", TURBO: "터보", TUSD: "트루USD", UB: "유니베이스", UMA: "우마", UNI: "유니스왑", UOS: "울트라", UP: "슈퍼폼", UP2: "슈퍼폼", US: "탈루스", USD1: "월드리버티파이낸셜유에스디", USDC: "유에스디코인", USDE: "유에스디이", USDG: "글로벌달러", USDP: "팍스달러", USDS: "유에스디에스", USDT: "테더", USELESS: "유즈리스", VAL: "밸리디티", VANA: "바나", VERONA: "베로나", VET: "비체인", VIRTUAL: "버추얼프로토콜", VTHO: "비토르토큰", VVV: "베니스토큰", W: "웜홀", WAL: "월러스", WAVES: "웨이브", WAXL: "엑셀라", WAXP: "왁스", WCT: "월렛커넥트", WET: "휴미디파이", WIF: "도그위프햇", WLD: "월드코인", WLFI: "월드리버티파이낸셜", WNCG: "랩트나인크로니클골드", WOO: "우", XAI: "자이", XAN: "아노마", XAUT: "테더골드", XCN: "오닉스코인", XDP: "도플러파이낸스", XEC: "이캐시", XLM: "스텔라루멘", XPL: "플라즈마", XPLA: "콘엑스", XPR: "엑스피알네트워크", XRP: "엑스알피", XTER: "엑스테리오", XTZ: "테조스", XVS: "비너스", XYO: "엑스와이오", YB: "일드베이시스", YFI: "연파이낸스", YGG: "일드길드게임즈", ZAMA: "자마", ZBT: "제로베이스", ZEST: "제스트프로토콜", ZETA: "제타체인", ZK: "지케이싱크", ZKC: "바운드리스", ZKP: "지케이패스", ZORA: "조라", ZRC: "저킷", ZRO: "레이어제로", ZRX: "제로엑스" };

// coin/src/rule.ts
var KINDS = ["price", "pct", "prem"];
var signed = (n2) => (n2 > 0 ? "+" : "") + Number(n2.toFixed(2)) + "%";
var canPrem = (key) => /^(upbit|bithumb)\|.+\|KRW$/.test(key) && !/\|USD[TC]\|/.test(key);
function goodRule(a) {
  if (!Number.isFinite(a?.price) || a.dir !== "up" && a.dir !== "down") return false;
  if (a.kind === "pct") return a.price !== 0 && Math.abs(a.price) <= 1e3;
  if (a.kind === "prem") return canPrem(String(a.key)) && Math.abs(a.price) <= 50;
  return a.price > 0;
}
function valueOf(a, now, abroad, usdKrw) {
  if (!now) return null;
  if (a.kind === "price") return now.price;
  if (a.kind === "pct") return now.rate * 100;
  if (!abroad || !usdKrw) return null;
  const p = (now.price / (abroad * usdKrw) - 1) * 100;
  return Math.abs(p) > 50 ? null : p;
}
var met = (a, v) => v != null && (a.dir === "up" ? v >= a.price : v <= a.price);
function ruleText(a) {
  const end = a.dir === "up" ? "이상" : "이하", quote = a.key.split("|")[2];
  return a.kind === "price" ? `${price(a.price, quote)} ${quote} ${end}` : `${a.kind === "pct" ? "등락률" : "프리미엄"} ${signed(a.price)} ${end}`;
}
function ringText(a, v, now, ex, back) {
  const [, base, quote] = a.key.split("|");
  return {
    title: a.kind === "prem" ? `${base} 프리미엄 ${signed(v)}` : a.kind === "pct" ? `${base} ${signed(v)}` : `${base} ${price(now, quote)} ${quote}`,
    body: `${ex} · ${a.kind === "price" || back != null ? "" : `지금 ${price(now, quote)} ${quote} · `}${ruleText(a)} 도달${back == null ? "" : ` · 잠깐 닿고 지금 ${price(back, quote)} ${quote}`}`
  };
}
function touched(a, edges, open, since) {
  if (a.kind === "prem") return null;
  for (const e of edges) {
    const p = a.dir === "up" ? e.hi : e.lo;
    if (e.from >= since && p > 0 && met(a, a.kind === "price" ? p : open > 0 ? (p / open - 1) * 100 : null)) return p;
  }
  return null;
}
function moves(past, now, limit, dir) {
  const out = [];
  for (const [key, p] of now) {
    let edge = p;
    for (const h of past) edge = dir === "up" ? Math.min(edge, h.get(key) ?? edge) : Math.max(edge, h.get(key) ?? edge);
    const r = (p / edge - 1) * 100;
    if (Math.abs(r) >= limit) out.push({ key, r });
  }
  return out.sort((a, b) => Math.abs(b.r) - Math.abs(a.r));
}
var moveText = (ex, dir, list) => ({
  title: `${ex} ${dir === "up" ? "급등" : "급락"}`,
  body: list.slice(0, 4).map((x) => `${x.key.split("|")[1]} ${x.r > 0 ? "+" : ""}${x.r.toFixed(1)}%`).join(", ") + (list.length > 4 ? ` 외 ${list.length - 4}개` : "") + " · 최근 5분"
});

// coin/src/why.ts
var HOUR = 36e5;
function hour(bars, price2, now = Date.now()) {
  const all = [...bars].sort((a, b) => a[0] - b[0]), i = all.findIndex((b) => b[0] > now - HOUR);
  if (i < 1 || !(price2 > 0) || !(all[i][1] > 0)) return null;
  const from = all[i][0], sum = (l) => l.reduce((s, b) => s + (b[5] ?? 0), 0);
  if (now - from < HOUR * 0.6) return null;
  const old = sum(all.slice(0, i)) / ((from - all[0][0]) / HOUR), cur = sum(all.slice(i)) / ((now - from) / HOUR);
  return { r: (price2 / all[i][1] - 1) * 100, vol: from - all[0][0] >= 12 * HOUR && old > 0 && cur > 0 ? cur / old : void 0 };
}
function rival(key, prem) {
  const [ex, base, quote] = key.split("|");
  if (prem) return canPrem(key) ? `binance|${base}|USDT` : null;
  return base === "BTC" ? null : `${ex}|BTC|${quote === "BTC" ? "USDT" : quote}`;
}
function crowd(rates, ex) {
  if (rates.length < 30) return "";
  const up = rates.filter((r) => r > 0).length / rates.length, down = rates.filter((r) => r < 0).length / rates.length;
  const side = Math.max(up, down);
  return side < 0.7 ? "" : `하루 기준 ${ex} 코인 ${Math.round(side * 100)}%가 ${up > down ? "상승" : "하락"}`;
}
function whyText(prem, me, other, many = "") {
  if (prem) return me && other ? `1시간 새 국내 ${signed(me.r)}, 해외 ${signed(other.r)}` : "";
  const out = [];
  if (me) {
    out.push(`1시간 새 ${signed(me.r)}`);
    if (me.vol && me.vol >= 1.5) out.push(`거래량 하루 평균의 ${me.vol >= 10 ? Math.round(me.vol) : me.vol.toFixed(1)}배`);
    else if (me.vol && me.vol <= 0.5) out.push("거래량은 평소보다 적음");
  }
  if (other) out.push(`비트코인${me && me.r * other.r > 0 && Math.abs(other.r) >= 0.5 ? "도" : "은"} ${me ? "" : "1시간 새 "}${signed(other.r)}`);
  if (many) out.push(many);
  return out.slice(0, 3).join(" · ");
}

// coin-worker/push.ts
var enc = new TextEncoder();
var b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
var unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
var cat = (...a) => {
  const o = new Uint8Array(a.reduce((n2, x) => n2 + x.length, 0));
  let i = 0;
  for (const x of a) o.set(x, i), i += x.length;
  return o;
};
async function hkdf(salt, ikm, info, len) {
  const k = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, k, len * 8));
}
var EC = { name: "ECDH", namedCurve: "P-256" };
async function encrypt(text, p256dh, auth, fixed) {
  const ua = unb64(p256dh);
  const keys = fixed?.keys ?? await crypto.subtle.generateKey(EC, true, ["deriveBits"]);
  const salt = fixed?.salt ?? crypto.getRandomValues(new Uint8Array(16));
  const me = new Uint8Array(await crypto.subtle.exportKey("raw", keys.publicKey));
  const peer = await crypto.subtle.importKey("raw", ua, EC, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: peer }, keys.privateKey, 256));
  const ikm = await hkdf(unb64(auth), shared, cat(enc.encode("WebPush: info\0"), ua, me), 32);
  const cek = await hkdf(salt, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, enc.encode("Content-Encoding: nonce\0"), 12);
  const key = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const body = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, key, cat(enc.encode(text), new Uint8Array([2]))));
  return cat(salt, new Uint8Array([0, 0, 16, 0, me.length]), me, body);
}
async function newVapid() {
  const k = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  return { pub: b64(await crypto.subtle.exportKey("raw", k.publicKey)), jwk: await crypto.subtle.exportKey("jwk", k.privateKey) };
}
async function vapidHeader(v, endpoint, sub) {
  const part = (o) => b64(enc.encode(JSON.stringify(o)));
  const head = part({ typ: "JWT", alg: "ES256" }) + "." + part({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1e3) + 12 * 3600, sub });
  const key = await crypto.subtle.importKey("jwk", v.jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  return `vapid t=${head}.${b64(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(head)))}, k=${v.pub}`;
}
function goodEndpoint(s) {
  if (typeof s !== "string" || s.length > 1e3) return false;
  try {
    const u = new URL(s);
    return u.protocol === "https:" && !u.port && (["web.push.apple.com", "fcm.googleapis.com", "updates.push.services.mozilla.com"].includes(u.hostname) || /\.(push\.apple\.com|notify\.windows\.com)$/.test(u.hostname));
  } catch {
    return false;
  }
}

// coin-worker/worker.ts
var kst = (at = Date.now()) => {
  const d = new Date(at + 9 * 36e5);
  return { day: d.toISOString().slice(0, 10), min: d.getUTCHours() * 60 + d.getUTCMinutes() };
};
var SITE = "https://quant-lounge-kr.github.io";
var EVERY = 2e4;
var CODE = { upbit: "k", bithumb: "b" };
var MAX = { alerts: 200, devices: 2e3 };
var EX = {
  upbit: "업비트",
  bithumb: "빗썸",
  binance: "바이낸스",
  bybit: "바이비트",
  bybitf: "바이비트 선물",
  bitfinex: "비트파이넥스",
  coinbase: "코인베이스",
  coinone: "코인원",
  digitalx: "디지털엑스",
  htx: "HTX",
  htxf: "HTX 선물",
  okx: "OKX",
  okxf: "OKX 선물",
  kucoin: "쿠코인",
  gate: "Gate",
  mexc: "MEXC",
  bitget: "비트겟"
};
var MINUTE = {
  upbit: (b, q) => `/v1/candles/minutes/1?count=3&market=${q}-${b}`,
  bithumb: (b, q) => `/v1/candles/minutes/1?count=3&market=${q}-${b}`,
  binance: (b, q) => `/api/v3/klines?symbol=${encodeURIComponent(b + q)}&interval=1m&limit=3`
};
var NEAR = { max: 6, gap: 0.03 };
var WHY = 6;
var LOG = { days: 14, max: 100 };
var UA = { "User-Agent": "Mozilla/5.0 (compatible; coin-prices)", Accept: "application/json" };
async function getText(url) {
  const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(9e3) });
  if (!r.ok) throw new Error(`HTTP ${r.status} ${(await r.text()).replace(/<[^>]*>|\s+/g, " ").trim().slice(0, 80)}`);
  return r.text();
}
var ALT = { binance: ["https://api.binance.com", "https://api-gcp.binance.com"], bybit: ["https://api.bytick.com"], bybitf: ["https://api.bytick.com"] };
async function getFrom(ex, path) {
  let err;
  for (const h of [FEEDS[ex].host, ...ALT[ex] ?? []]) {
    try {
      return await getText(h + path);
    } catch (e) {
      err ??= e;
    }
  }
  throw err;
}
async function patient(ex, path) {
  for (let i = 0; ; i++) {
    try {
      return await getFrom(ex, path);
    } catch (e) {
      if (i >= 3) throw e;
      await new Promise((r) => setTimeout(r, 700 + i * 700 + Math.random() * 400));
    }
  }
}
var relayed = (ex) => !!FEEDS[ex]?.proxy || ex === "bybit" || ex === "bybitf";
var mem = /* @__PURE__ */ new Map();
function relay(ex, path, load) {
  const live = path === FEEDS[ex].tickers, id = ex + path, hit = mem.get(id);
  if (hit && Date.now() - hit.at < (live ? 8e3 : 6e4)) return hit.body;
  const body = load(ex, path);
  mem.set(id, { at: Date.now(), body });
  body.catch(() => mem.delete(id));
  if (mem.size > 200) {
    for (const [k, v] of mem) if (Date.now() - v.at > 6e4) mem.delete(k);
  }
  return body;
}
async function survey() {
  const out = {};
  await Promise.all(Object.keys(FEEDS).map(async (ex) => {
    try {
      const f = FEEDS[ex], n2 = f.parse(JSON.parse(await getFrom(ex, f.tickers + (ex === "bithumb" ? "KRW-BTC" : "")))).length;
      out[ex] = "ok " + n2;
    } catch (e) {
      out[ex] = String(e).slice(0, 120);
    }
  }));
  return out;
}
var seen = null;
var worker_default = {
  async fetch(req, env) {
    const origin = req.headers.get("Origin") ?? "";
    const cors = {
      "Access-Control-Allow-Origin": origin === SITE || /^http:\/\/localhost(:\d+)?$/.test(origin) ? origin : SITE,
      "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Max-Age": "86400",
      Vary: "Origin",
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff"
    };
    const out = (d, status = 200) => new Response(typeof d === "string" ? d : JSON.stringify(d), { status, headers: cors });
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    const u = new URL(req.url), [, a, b] = u.pathname.replace(/^\/coin/, "").split("/");
    const watch = env.WATCH.get(env.WATCH.idFromName("all"), { locationHint: "apac" });
    const load = (ex, path) => watch.relay(ex, path);
    try {
      if (req.method === "GET" && a === "t" && relayed(b)) return out(await relay(b, FEEDS[b].tickers, load));
      if (req.method === "GET" && a === "c" && relayed(b)) {
        const base = u.searchParams.get("b") ?? "", quote = u.searchParams.get("q") ?? "", p = u.searchParams.get("p") ?? "";
        if (!/^[A-Z0-9._]{1,20}$/i.test(base) || !FEEDS[b].quotes.includes(quote) || !["1d", "1w", "1m", "3m", "1y"].includes(p)) return out({ error: "bad request" }, 400);
        return out(await relay(b, FEEDS[b].candles(base, quote, p), load));
      }
      if (req.method === "GET" && a === "check") {
        if (!seen || Date.now() - seen.at > 1e4) seen = { at: Date.now(), body: Promise.all([watch.survey(), survey()]).then(([asia, edge]) => ({ colo: req.cf?.colo, asia, edge })) };
        return out(await seen.body);
      }
      if (req.method === "GET" && a === "key") return out({ key: await watch.publicKey() });
      if (req.method === "GET" && !a) return out({ ok: true, ...await watch.health() });
      if (req.method === "POST" && ["sync", "off", "test", "brief", "put", "take"].includes(a)) {
        if (origin && cors["Access-Control-Allow-Origin"] !== origin) return out({ error: "origin" }, 403);
        const text = await req.text();
        if (text.length > (a === "put" ? 4e5 : 1e5)) return out({ error: "too large" }, 413);
        let d;
        try {
          d = JSON.parse(text);
        } catch {
          return out({ error: "bad request" }, 400);
        }
        if (a === "put" || a === "take") {
          if (!/^[0-9a-f]{32}$/.test(d?.id ?? "") || a === "put" && !/^[\w+/=]{16}\.[\w+/=]{20,380000}$/.test(d.data ?? "")) return out({ error: "bad request" }, 400);
          const data = a === "put" ? await watch.put(d.id, d.data) : await watch.take(d.id);
          return data ? out(a === "put" ? { ok: true } : { data }) : out({ error: "none" }, a === "put" ? 503 : 404);
        }
        if (!goodEndpoint(d?.sub?.endpoint)) return out({ error: "endpoint" }, 400);
        const r = a === "sync" ? await watch.sync(d) : a === "off" ? await watch.off(d.sub.endpoint) : await watch.test(d.sub.endpoint, a === "brief");
        return out(r, "error" in r ? 400 : 200);
      }
      return out({ error: "not found" }, 404);
    } catch (e) {
      console.warn(a, b, String(e));
      return out({ error: "upstream" }, 502);
    }
  },
  // 5분마다: 끊긴 알람을 되살리고 OKX 가 얼마나 자주 막히는지 잰다
  async scheduled(_, env) {
    await env.WATCH.get(env.WATCH.idFromName("all"), { locationHint: "apac" }).tick();
  }
};
var Watch = class extends DurableObject {
  sql = this.ctx.storage.sql;
  good = /* @__PURE__ */ new Map();
  /** 거래소별 마지막 성공·확인 시각과 아직 저장하지 않은 횟수 */
  feed = /* @__PURE__ */ new Map();
  last = null;
  fx = { at: 0, rate: 0 };
  bithumb = { at: 0, codes: /* @__PURE__ */ new Set() };
  constructor(ctx, env) {
    super(ctx, env);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v TEXT);
      CREATE TABLE IF NOT EXISTS dev(endpoint TEXT PRIMARY KEY, p256dh TEXT, auth TEXT, surge INTEGER, seen INTEGER);
      CREATE TABLE IF NOT EXISTS al(id TEXT, endpoint TEXT, key TEXT, dir TEXT, price REAL, every INTEGER, active INTEGER, last INTEGER, rev INTEGER, PRIMARY KEY(endpoint, id));
      CREATE INDEX IF NOT EXISTS al_active ON al(active);
      CREATE TABLE IF NOT EXISTS stat(day TEXT, ex TEXT, n INTEGER, fail INTEGER, gap INTEGER, PRIMARY KEY(day, ex));
      CREATE TABLE IF NOT EXISTS move(id TEXT PRIMARY KEY, data TEXT, until INTEGER);
      CREATE TABLE IF NOT EXISTS log(n INTEGER PRIMARY KEY AUTOINCREMENT, endpoint TEXT, at INTEGER, tag TEXT, title TEXT, body TEXT, key TEXT, price REAL);
      CREATE INDEX IF NOT EXISTS log_dev ON log(endpoint, n);
      CREATE TABLE IF NOT EXISTS told(endpoint TEXT, key TEXT, at INTEGER, PRIMARY KEY(endpoint, key));`);
    if (!this.sql.exec("SELECT 1 FROM pragma_table_info('al') WHERE name='kind'").toArray().length) this.sql.exec("ALTER TABLE al ADD COLUMN kind TEXT NOT NULL DEFAULT 'price'");
    const cols = new Set(this.sql.exec("SELECT name FROM pragma_table_info('dev')").toArray().map((x) => x.name));
    for (const [c, t] of [["jump", "TEXT NOT NULL DEFAULT 'uk'"], ["brief", "INTEGER NOT NULL DEFAULT -1"], ["bday", "TEXT NOT NULL DEFAULT ''"], ["favs", "TEXT NOT NULL DEFAULT '[]'"]]) if (!cols.has(c)) this.sql.exec(`ALTER TABLE dev ADD COLUMN ${c} ${t}`);
    const old = this.get("state");
    if (old) {
      this.feed = new Map(old.feed);
      this.fx = old.fx;
      this.last = old.last;
    }
    this.sweep();
  }
  /** 점검용 가짜 기기(주소가 test- 로 시작)가 남아 있으면 지운다 */
  sweep() {
    for (const t of ["dev", "al", "told", "log"]) this.sql.exec(`DELETE FROM ${t} WHERE endpoint LIKE 'https://web.push.apple.com/test-%'`);
  }
  async survey() {
    const where = await getText("https://www.cloudflare.com/cdn-cgi/trace").then((t) => /colo=(\w+)/.exec(t)?.[1] ?? "").catch(() => "");
    return { where, ...await survey() };
  }
  /** 원본 목록은 1MB 안팎이라 필요한 값만 추려서 돌려준다 */
  async relay(ex, path) {
    const f = FEEDS[ex];
    try {
      const d = JSON.parse(await patient(ex, path));
      const text = JSON.stringify(path === f.tickers ? f.parse(d).filter((r) => f.quotes.includes(r[1]) && r[2] > 0) : f.bars(d));
      this.good.set(ex + path, { at: Date.now(), text });
      if (this.good.size > 150) this.good.delete(this.good.keys().next().value);
      return text;
    } catch (e) {
      const old = this.good.get(ex + path);
      if (old && Date.now() - old.at < (path === f.tickers ? 6e4 : 6e5)) return old.text;
      throw e;
    }
  }
  /** 서명 열쇠는 처음 한 번 여기서 만들고 밖으로 내보내지 않는다 */
  async vapid() {
    const get = () => this.sql.exec("SELECT v FROM meta WHERE k='vapid'").toArray()[0]?.v;
    if (!get()) {
      const v = JSON.stringify(await newVapid());
      this.sql.exec("INSERT OR IGNORE INTO meta VALUES('vapid', ?)", v);
    }
    return JSON.parse(get());
  }
  async publicKey() {
    return (await this.vapid()).pub;
  }
  health() {
    const last = this.last;
    this.flush();
    this.keep();
    return { last, stat: this.sql.exec("SELECT * FROM stat ORDER BY day DESC, ex LIMIT 40").toArray() };
  }
  get(k) {
    return JSON.parse(this.sql.exec("SELECT v FROM meta WHERE k=?", k).toArray()[0]?.v ?? "null");
  }
  set(k, v) {
    this.sql.exec("INSERT OR REPLACE INTO meta VALUES(?, ?)", k, JSON.stringify(v));
  }
  /** 다음 차례(20초 뒤) 전에 잠들어 기억을 잃을 수 있어, 이어서 볼 것은 한 줄로 묶어 저장한다 */
  keep() {
    this.set("state", { feed: [...this.feed], fx: this.fx, last: this.last });
  }
  /** 거래소별 횟수를 날짜별 표에 더한다 */
  flush() {
    const day = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
    for (const [ex, f] of this.feed) {
      if (!f.n) continue;
      this.sql.exec("INSERT INTO stat VALUES(?,?,?,?,?) ON CONFLICT(day, ex) DO UPDATE SET n=n+excluded.n, fail=fail+excluded.fail, gap=max(gap, excluded.gap)", day, ex, f.n, f.fail, Math.round(f.gap / 1e3));
      f.n = f.fail = f.gap = 0;
    }
    this.sql.exec("DELETE FROM stat WHERE day < ?", new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10));
  }
  note(ex, ok) {
    const now = Date.now(), f = this.feed.get(ex) ?? { ok: now, seen: now, n: 0, fail: 0, gap: 0 };
    if (now - f.seen > 9e4) f.ok = now;
    f.n++;
    if (!ok) f.fail++;
    f.gap = Math.max(f.gap, now - f.ok);
    if (ok) f.ok = now;
    f.seen = now;
    this.feed.set(ex, f);
  }
  async tick() {
    this.sweep();
    if (Date.now() - (this.feed.get("okx")?.seen ?? 0) > 24e4) await this.load("okx", []).then(() => this.note("okx", true), () => this.note("okx", false));
    this.flush();
    this.keep();
    this.sql.exec("DELETE FROM log WHERE at < ?", Date.now() - LOG.days * 864e5);
    await this.wake();
  }
  /** 1달러 = ? 원. 앱과 같은 곳에서 3시간마다 받는다 */
  async usdKrw() {
    if (Date.now() - this.fx.at > 3 * 36e5) {
      try {
        const rate = JSON.parse(await getText("https://open.er-api.com/v6/latest/USD")).rates.KRW;
        if (rate > 500) this.fx = { at: Date.now(), rate };
      } catch {
        this.fx.at = Date.now() - 3 * 36e5 + 6e5;
      }
    }
    return this.fx.rate || void 0;
  }
  /** 알림함에 남긴다. 폰이 꺼져 있어 못 받은 것도 앱을 열면 볼 수 있다 */
  record(endpoint, tag, title, body, key = "", price2 = 0) {
    this.sql.exec("INSERT INTO log(endpoint, at, tag, title, body, key, price) VALUES(?,?,?,?,?,?,?)", endpoint, Date.now(), tag, title, body, key, price2);
    this.sql.exec("DELETE FROM log WHERE endpoint=? AND n <= (SELECT n FROM log WHERE endpoint=? ORDER BY n DESC LIMIT 1 OFFSET ?)", endpoint, endpoint, LOG.max);
  }
  async sync(d) {
    const { endpoint, keys } = d.sub;
    if (!/^[\w-]{80,100}$/.test(keys?.p256dh ?? "") || !/^[\w-]{16,32}$/.test(keys?.auth ?? "")) return { error: "keys" };
    const known = this.sql.exec("SELECT * FROM dev WHERE endpoint=?", endpoint).toArray()[0];
    if (!known && this.sql.exec("SELECT count(*) n FROM dev").one().n >= MAX.devices) return { error: "full" };
    const list = (Array.isArray(d.alerts) ? d.alerts : []).filter((a) => {
      const [ex, base, quote] = String(a?.key).split("|");
      if (a && !KINDS.includes(a.kind)) a.kind = "price";
      return typeof a?.id === "string" && a.id.length <= 40 && FEEDS[ex]?.quotes.includes(quote) && base.length > 0 && base.length <= 30 && goodRule(a);
    }).slice(0, MAX.alerts);
    const old = new Map(this.sql.exec("SELECT * FROM al WHERE endpoint=?", endpoint).toArray().map((r) => [r.id, r]));
    this.ctx.storage.transactionSync(() => {
      const brief = Number.isInteger(d.brief) && d.brief >= 0 && d.brief < 1440 ? d.brief : -1, now = kst();
      const bday = known && known.brief === brief ? known.bday : now.min >= brief ? now.day : "";
      const favs = brief < 0 || !Array.isArray(d.favs) ? [] : [...new Set(d.favs.filter((x) => typeof x === "string" && /^[A-Z0-9]{1,20}$/.test(x)))].slice(0, 60);
      const jump = typeof d.jump === "string" ? [..."udkb"].filter((c) => d.jump.includes(c)).join("") : "uk";
      this.sql.exec("INSERT OR REPLACE INTO dev(endpoint, p256dh, auth, surge, seen, jump, brief, bday, favs) VALUES(?,?,?,?,?,?,?,?,?)", endpoint, keys.p256dh, keys.auth, [3, 5, 10].includes(d.surge) ? d.surge : 0, Date.now(), jump, brief, bday, JSON.stringify(favs));
      this.sql.exec("DELETE FROM al WHERE endpoint=?", endpoint);
      for (const a of list) {
        const o = old.get(a.id), rev = Number(a.rev) || 0, last = Number(a.lastAt) || 0;
        const same = o && o.rev === rev;
        this.sql.exec(
          "INSERT OR REPLACE INTO al(id, endpoint, key, dir, price, every, active, last, rev, kind) VALUES(?,?,?,?,?,?,?,?,?,?)",
          a.id,
          endpoint,
          a.key,
          a.dir,
          a.price,
          [0, 1, 5, 60].includes(a.every) ? a.every : 0,
          a.on && (!same || o.active) ? 1 : 0,
          same ? Math.max(o.last, last) : last,
          rev,
          a.kind
        );
      }
    });
    await this.wake();
    return {
      alerts: this.sql.exec("SELECT * FROM al WHERE endpoint=?", endpoint).toArray().map((r) => ({ id: r.id, on: !!r.active, lastAt: r.last, rev: r.rev })),
      log: this.sql.exec("SELECT n, at, tag, title, body, key, price FROM log WHERE endpoint=? AND n>? ORDER BY n", endpoint, Number.isSafeInteger(d.logN) ? d.logN : 0).toArray()
    };
  }
  /** 폰 옮기기: 앱이 잠근 내용을 10분만 맡아 두고, 한 번 꺼내 가면 지운다 */
  put(id, data) {
    this.sql.exec("DELETE FROM move WHERE until < ?", Date.now());
    if (this.sql.exec("SELECT count(*) n FROM move").one().n >= 300) return false;
    this.sql.exec("INSERT OR REPLACE INTO move VALUES(?,?,?)", id, data, Date.now() + 6e5);
    return true;
  }
  take(id) {
    const r = this.sql.exec("SELECT data, until FROM move WHERE id=?", id).toArray()[0];
    this.sql.exec("DELETE FROM move WHERE id=? OR until < ?", id, Date.now());
    return r && r.until > Date.now() ? r.data : null;
  }
  off(endpoint) {
    for (const t of ["dev", "al", "told", "log"]) this.sql.exec(`DELETE FROM ${t} WHERE endpoint=?`, endpoint);
    return { ok: true };
  }
  async test(endpoint, brief = false) {
    const dev = this.sql.exec("SELECT * FROM dev WHERE endpoint=?", endpoint).toArray()[0];
    if (!dev) return { error: "unknown" };
    const at = this.sql.exec("SELECT at FROM told WHERE endpoint=? AND key='test'", endpoint).toArray()[0]?.at ?? 0;
    if (Date.now() - at < 1e4) return { error: "wait" };
    this.sql.exec("INSERT OR REPLACE INTO told VALUES(?, 'test', ?)", endpoint, Date.now());
    const m = brief ? await this.briefing(dev.favs) : { title: "알림이 준비됐어요", body: "이제 폰을 잠가도 이렇게 알려 드려요." };
    if (!m) return { error: "price" };
    return await this.send(dev, m.title, m.body, brief ? "brief" : "test") === "ok" ? { ok: true } : { error: "push" };
  }
  busy() {
    return this.sql.exec("SELECT 1 FROM al WHERE active=1 LIMIT 1").toArray().length > 0 || this.sql.exec("SELECT 1 FROM dev WHERE surge>0 AND (jump LIKE '%u%' OR jump LIKE '%d%') AND (jump LIKE '%k%' OR jump LIKE '%b%') LIMIT 1").toArray().length > 0;
  }
  /** 다음 브리핑까지 남은 시각. 없으면 null, 보낼 때가 지났으면 1분 뒤 다시 */
  nextBrief() {
    const now = Date.now(), t = kst(now), min = now - now % 6e4;
    const at = this.sql.exec("SELECT * FROM dev WHERE brief>=0").toArray().map((d) => this.due(d, t) ? now + 6e4 : min + ((d.brief - t.min + 1440) % 1440 || 1440) * 6e4);
    return at.length ? Math.min(...at) : null;
  }
  /** 못 보냈으면 한 시간까지 다시 해 본다 */
  due(d, t = kst()) {
    return d.brief >= 0 && d.bday !== t.day && t.min >= d.brief && t.min < d.brief + 60;
  }
  async wake() {
    const next = this.busy() ? Date.now() + 500 : this.nextBrief();
    if (next == null) return;
    const at = await this.ctx.storage.getAlarm();
    if (at == null || at < Date.now() - 6e4 || at > next + EVERY) await this.ctx.storage.setAlarm(next);
  }
  async alarm() {
    await this.ctx.storage.setAlarm(Date.now() + (this.busy() ? EVERY : 6e4));
    await this.check();
    await this.briefs();
    if (this.busy()) return;
    const next = this.nextBrief();
    await (next == null ? this.ctx.storage.deleteAlarm() : this.ctx.storage.setAlarm(next));
  }
  /** 하루 한 번: 비트코인, 김치 프리미엄, 관심 코인 중 가장 오르고 내린 것 */
  async briefs() {
    const t = kst(), list = this.sql.exec("SELECT * FROM dev WHERE brief>=0").toArray().filter((d) => this.due(d, t)).slice(0, 25);
    if (!list.length) return;
    await Promise.all(list.map(async (d) => {
      const m = await this.briefing(d.favs);
      if (!m) return;
      const r = await this.send(d, m.title, m.body, "brief", 3600);
      if (r === "gone") this.off(d.endpoint);
      else if (r === "ok") {
        this.sql.exec("UPDATE dev SET bday=? WHERE endpoint=?", t.day, d.endpoint);
        this.record(d.endpoint, "brief", m.title, m.body);
      }
    }));
  }
  world = null;
  async briefing(favs) {
    try {
      if (!this.world || Date.now() - this.world.at > 3e4) this.world = { at: Date.now(), body: Promise.all([this.load("upbit", []), this.load("binance", []), this.usdKrw()]).then(([up, bin, fx]) => ({
        krw: up.find((r) => r[0] === "BTC" && r[1] === "KRW")[2],
        won: fx ?? up.find((r) => r[0] === "USDT")?.[2],
        day: new Map(bin.filter((r) => r[1] === "USDT" && r[3] > 0).map((r) => [r[0], { p: r[2], r: (r[2] / r[3] - 1) * 100 }]))
      })) };
      const w = await this.world.body, btc = w.day.get("BTC");
      const line = [w.won ? `김치 프리미엄 ${signed((w.krw / (btc.p * w.won) - 1) * 100)}` : "", "24시간 기준"].filter(Boolean).join(" · ");
      const mine = JSON.parse(favs).filter((b) => b !== "BTC" && w.day.has(b)).map((b) => ({ n: names_default[b] ?? b, r: w.day.get(b).r })).sort((a, b) => b.r - a.r);
      const hi = mine[0], lo = mine[mine.length - 1];
      const own = !hi ? "" : mine.length === 1 ? `관심 코인 ${hi.n} ${signed(hi.r)}` : `관심 코인 중 최고 ${hi.n} ${signed(hi.r)}, 최저 ${lo.n} ${signed(lo.r)}`;
      return { title: `비트코인 ${price(w.krw, "KRW")}원 (${signed(btc.r)})`, body: own ? `${line}
${own}` : line };
    } catch (e) {
      this.world = null;
      console.warn("brief", String(e));
      return null;
    }
  }
  async load(ex, keys, all = false) {
    const f = FEEDS[ex];
    let path = f.tickers;
    if (ex === "bithumb") {
      if (Date.now() - this.bithumb.at > 36e5) {
        const m = JSON.parse(await getText(f.host + "/v1/market/all"));
        this.bithumb = { at: Date.now(), codes: new Set(m.map((x) => x.market)) };
      }
      if (all) {
        const codes = [...this.bithumb.codes].filter((c) => c.startsWith("KRW-")), parts = [];
        for (let i = 0; i < codes.length; i += 100) parts.push(codes.slice(i, i + 100).join(","));
        return (await Promise.all(parts.map(async (p) => f.parse(JSON.parse(await patient(ex, path + p)))))).flat();
      }
      const want = [...new Set(keys.map((k) => "KRW-" + k.split("|")[1]))].filter((c) => this.bithumb.codes.has(c)).slice(0, 100);
      if (!want.length) return [];
      path += want.join(",");
    }
    return f.parse(JSON.parse(await patient(ex, path)));
  }
  /** 목표에 가까운 알림만 1분 봉으로 최고·최저가를 본다. 못 받으면 그냥 지금 가격만 본다 */
  async minutes(keys) {
    const out = /* @__PURE__ */ new Map();
    await Promise.all(keys.map(async (k) => {
      const [ex, base, quote] = k.split("|");
      try {
        const slow = new Promise((_, no) => setTimeout(() => no(new Error("slow")), 5e3));
        const bars = FEEDS[ex].bars(JSON.parse(await Promise.race([getText(FEEDS[ex].host + MINUTE[ex](base, quote)), slow])));
        out.set(k, bars.map((b) => ({ from: b[0], hi: b[2], lo: b[3] })));
      } catch (e) {
        console.warn("minute", k, String(e).slice(0, 60));
      }
    }));
    return out;
  }
  /** 울린 알림에 지금 상황 한 줄을 붙인다. 4초 안에 못 알아내면 기다리지 않고 그냥 보낸다 */
  async explain(jobs, px, rate) {
    const plan = jobs.filter((j) => j.key || j.tag.startsWith("jump-")).map((j) => {
      const key = j.key ?? "", ex = (key || j.tag.slice(5)).split(/[|-]/)[0];
      return { j, key, ex, other: key ? rival(key, !!j.prem) : `${ex}|BTC|KRW` };
    });
    const want = [...new Set(plan.flatMap((p) => [p.key, p.other]))].filter((k) => !!k).slice(0, WHY), got = /* @__PURE__ */ new Map();
    await Promise.all(want.map(async (k) => {
      const [ex, base, quote] = k.split("|"), path = FEEDS[ex].candles(base, quote, "1d");
      if (!path) return;
      try {
        const slow = new Promise((_, no) => setTimeout(() => no(new Error("slow")), 4e3));
        const bars = FEEDS[ex].bars(JSON.parse(await Promise.race([getText(FEEDS[ex].host + path), slow])));
        got.set(k, hour(bars, px.get(k) ?? [...bars].sort((a, b) => b[0] - a[0])[0]?.[4]));
      } catch (e) {
        console.warn("why", k, String(e).slice(0, 60));
      }
    }));
    for (const { j, key, ex, other } of plan) {
      const quote = key.split("|")[2] ?? "KRW", all = [...rate].filter(([k]) => k.startsWith(ex + "|") && k.endsWith("|" + quote)).map((x) => x[1]);
      const text = whyText(!!j.prem, got.get(key) ?? null, got.get(other ?? "") ?? null, crowd(all, EX[ex]));
      if (text) j.body += "\n" + text;
    }
  }
  async check() {
    const alerts = this.sql.exec("SELECT * FROM al WHERE active=1").toArray();
    const surge = this.sql.exec("SELECT * FROM dev WHERE surge>0").toArray();
    const need = new Set(alerts.map((a) => a.key.split("|")[0]));
    const big = new Set(["upbit", "bithumb"].filter((ex) => surge.some((d) => d.jump.includes(CODE[ex]) && /[ud]/.test(d.jump))));
    big.forEach((ex) => need.add(ex));
    const prem = alerts.some((a) => a.kind === "prem");
    if (prem) need.add("binance");
    const px = /* @__PURE__ */ new Map(), rate = /* @__PURE__ */ new Map(), ends = /* @__PURE__ */ new Map(), bad = [];
    await Promise.all([...need].map(async (ex) => {
      try {
        const rows = this.load(ex, alerts.filter((a) => a.key.startsWith(ex + "|")).map((a) => a.key), ex === "bithumb" && big.has(ex));
        for (const r of await Promise.race([rows, new Promise((_, no) => setTimeout(() => no(new Error("slow")), 1e4))])) {
          if (!(r[2] > 0)) continue;
          px.set(`${ex}|${r[0]}|${r[1]}`, r[2]);
          rate.set(`${ex}|${r[0]}|${r[1]}`, r[3] > 0 ? r[2] / r[3] - 1 : 0);
          ends.set(`${ex}|${r[0]}|${r[1]}`, [r[4], r[5], r[3]]);
        }
        this.note(ex, true);
      } catch (e) {
        this.note(ex, false);
        bad.push(`${ex}: ${String(e).slice(0, 60)}`);
      }
    }));
    const now = Date.now();
    this.last = { at: now, exchanges: [...need], failed: bad };
    const won = prem ? await this.usdKrw() ?? px.get("upbit|USDT|KRW") : void 0;
    const jobs = [], miss = [];
    const ring = (a, v, p, back) => {
      const ex = a.key.split("|")[0];
      jobs.push({
        endpoint: a.endpoint,
        tag: a.id,
        key: a.key,
        price: p,
        now: back ?? p,
        prem: a.kind === "prem",
        ...ringText(a, v, p, EX[ex], back),
        done: () => this.sql.exec("UPDATE al SET last=?, active=? WHERE endpoint=? AND id=? AND rev=?", now, a.every > 0 ? 1 : 0, a.endpoint, a.id, a.rev)
      });
    };
    for (const a of alerts) {
      if (a.last && now - a.last < a.every * 6e4) continue;
      const p = px.get(a.key), base = a.key.split("|")[1];
      const v = valueOf(a, p ? { price: p, rate: rate.get(a.key) } : void 0, px.get(`binance|${base}|USDT`), won);
      if (!p || v == null) continue;
      if (met(a, v)) ring(a, v, p);
      else if (a.kind !== "prem") miss.push({ a, p, gap: a.kind === "price" ? Math.abs(a.price / p - 1) : Math.abs(a.price - v) / 100 });
    }
    const was = this.get("ends") ?? {}, next = {};
    for (const { key } of alerts) {
      const e = ends.get(key);
      if (e) next[key] = [now, e[0], e[1]];
      else if (was[key]) next[key] = was[key];
    }
    this.set("ends", next);
    const close = [...new Set(miss.filter((m) => m.gap <= NEAR.gap && MINUTE[m.a.key.split("|")[0]]).sort((x, y) => x.gap - y.gap).map((m) => m.a.key))].slice(0, NEAR.max);
    const bars = await this.minutes(close);
    for (const { a, p } of miss) {
      const [hi, lo, open] = ends.get(a.key), w = was[a.key], edges = [...bars.get(a.key) ?? []];
      if (w && now - w[0] < 6e5) edges.push({ from: w[0], hi: hi > w[1] ? hi : 0, lo: lo < w[2] ? lo : 0 });
      const hit = touched(a, edges, open, Math.max(a.rev, a.last ? a.last + a.every * 6e4 : 0));
      if (hit) ring(a, a.kind === "price" ? hit : (hit / open - 1) * 100, hit, p);
    }
    this.keep();
    if (big.size) jobs.push(...this.surge(surge, big, px, now));
    jobs.push(...this.outage(alerts, surge, need, now));
    const out = jobs.slice(0, 25);
    await this.explain(out, px, rate).catch((e) => console.warn("why", String(e)));
    await Promise.all(out.map(async (j) => {
      const dev = this.sql.exec("SELECT * FROM dev WHERE endpoint=?", j.endpoint).toArray()[0];
      if (!dev) return;
      const r = await this.send(dev, j.title, j.body, j.tag, j.price ? 6 * 3600 : 600, j);
      if (r === "gone") this.off(j.endpoint);
      else if (r === "ok") {
        j.done();
        this.record(j.endpoint, j.tag, j.title, j.body, j.key, j.price);
      }
    }));
  }
  /** 10분 넘게 가격을 못 받는 거래소는 멈췄다고 한 번 알리고, 풀리면 다시 알린다 */
  outage(alerts, surge, need, now) {
    const jobs = [];
    const told = this.sql.exec("SELECT endpoint, key FROM told WHERE key LIKE 'down:%'").toArray();
    for (const ex of /* @__PURE__ */ new Set([...need, ...told.map((t) => t.key.slice(5))])) {
      const uses = new Set(alerts.filter((a) => a.key.startsWith(ex + "|") || ex === "binance" && a.kind === "prem").map((a) => a.endpoint));
      if (ex === "upbit" || ex === "bithumb") surge.filter((d) => d.jump.includes(CODE[ex]) && /[ud]/.test(d.jump)).forEach((d) => uses.add(d.endpoint));
      const knows = new Set(told.filter((t) => t.key === "down:" + ex).map((t) => t.endpoint)), f = this.feed.get(ex);
      const forget = (e) => this.sql.exec("DELETE FROM told WHERE endpoint=? AND key=?", e, "down:" + ex);
      const down = !!f && now - f.ok > Number(this.env.DOWN_MS ?? 6e5), up = !!f && f.ok === f.seen;
      for (const e of uses) {
        if (down && !knows.has(e)) jobs.push({ endpoint: e, tag: "down-" + ex, title: `${EX[ex]} 알림이 잠시 멈췄어요`, body: "거래소에서 가격을 못 받고 있어요. 다시 되면 알려 드릴게요.", done: () => this.sql.exec("INSERT OR REPLACE INTO told VALUES(?,?,?)", e, "down:" + ex, now) });
        if (up && need.has(ex) && knows.has(e)) jobs.push({ endpoint: e, tag: "down-" + ex, title: `${EX[ex]} 알림이 다시 돼요`, body: "가격을 다시 확인하고 있어요.", done: () => forget(e) });
      }
      for (const e of knows) if (!uses.has(e)) forget(e);
    }
    return jobs;
  }
  /** 급등·급락: 최근 5분의 최저·최고가와 견준다. 같은 코인은 30분에 한 번 */
  surge(devs, big, px, now) {
    const jobs = [];
    this.sql.exec("DELETE FROM told WHERE (key LIKE 'jump:%' OR key LIKE 'upbit|%') AND at < ?", now - 30 * 6e4);
    const told = new Set(this.sql.exec("SELECT endpoint, key FROM told WHERE key LIKE 'jump:%'").toArray().map((x) => x.endpoint + x.key));
    for (const ex of big) {
      const cur = new Map([...px].filter(([k]) => k.startsWith(ex + "|") && k.endsWith("|KRW")));
      if (cur.size < 20) continue;
      const past = (this.get("hist:" + ex) ?? []).filter((h) => now - h.at < 5.2 * 6e4);
      this.set("hist:" + ex, [...past, { at: now, p: Object.fromEntries(cur) }]);
      const seen2 = past.map((h) => new Map(Object.entries(h.p)));
      for (const dir of ["up", "down"]) {
        const all = moves(seen2, cur, 3, dir);
        if (all.length) for (const d of devs) {
          if (!d.jump.includes(CODE[ex]) || !d.jump.includes(dir[0])) continue;
          const tell = all.filter((x) => Math.abs(x.r) >= d.surge && !told.has(d.endpoint + `jump:${dir}:` + x.key));
          if (tell.length) jobs.push({ endpoint: d.endpoint, tag: `jump-${ex}-${dir}`, key: tell.length === 1 ? tell[0].key : void 0, now: tell.length === 1 ? cur.get(tell[0].key) : void 0, ...moveText(EX[ex], dir, tell), done: () => tell.forEach((x) => this.sql.exec("INSERT OR REPLACE INTO told VALUES(?,?,?)", d.endpoint, `jump:${dir}:` + x.key, now)) });
        }
      }
    }
    return jobs;
  }
  async send(d, title, body, tag, ttl = 600, go = {}) {
    try {
      const r = await fetch(d.endpoint, {
        method: "POST",
        signal: AbortSignal.timeout(9e3),
        headers: { TTL: String(ttl), Urgency: "high", "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", Authorization: await vapidHeader(await this.vapid(), d.endpoint, SITE + "/coin/") },
        body: await encrypt(JSON.stringify({ title, body, tag, at: Date.now(), key: go.key, price: go.price, now: go.now }), d.p256dh, d.auth)
      });
      if (r.ok) return "ok";
      console.warn("push", r.status, (await r.text()).slice(0, 120));
      return r.status === 404 || r.status === 410 ? "gone" : "fail";
    } catch (e) {
      console.warn("push", String(e));
      return "fail";
    }
  }
};
export {
  Watch,
  worker_default as default
};
