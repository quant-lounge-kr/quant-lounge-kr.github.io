// 코인 라운지 서버: (1) 폰이 잠겨 있어도 가격 알림 보내기 (2) 브라우저가 직접 못 부르는 거래소 시세 대신 받아 주기
import { DurableObject } from "cloudflare:workers";
import { FEEDS, type ExId, type Row } from "../coin/src/feeds";
import { price } from "../coin/src/fmt";
import names from "../coin/src/names.json";
import { goodRule, KINDS, met, moves, moveText, ringText, signed, touched, valueOf, type Edge, type Kind } from "../coin/src/rule";
import { crowd, hour, rival, whyText, type Hour } from "../coin/src/why";
import { encrypt, goodEndpoint, newVapid, vapidHeader, type Vapid } from "./push";

/** 한국 시간의 날짜와 자정부터 지난 분 */
const kst = (at = Date.now()) => {
  const d = new Date(at + 9 * 3600_000);
  return { day: d.toISOString().slice(0, 10), min: d.getUTCHours() * 60 + d.getUTCMinutes() };
};

export interface Env { WATCH: DurableObjectNamespace<Watch>; /** 멈춤 안내까지 기다리는 시간 (시험할 때만 줄인다) */ DOWN_MS?: number }
const SITE = "https://quant-lounge-kr.github.io";
const EVERY = 20_000;
const CODE = { upbit: "k", bithumb: "b" } as const;
const MAX = { alerts: 200, devices: 2000 };
const EX: Record<ExId, string> = {
  upbit: "업비트", bithumb: "빗썸", binance: "바이낸스", bybit: "바이비트", bybitf: "바이비트 선물", bitfinex: "비트파이넥스", coinbase: "코인베이스", coinone: "코인원",
  digitalx: "디지털엑스", htx: "HTX", htxf: "HTX 선물", okx: "OKX", okxf: "OKX 선물", kucoin: "쿠코인", gate: "Gate", mexc: "MEXC", bitget: "비트겟",
};
/** 1분 봉을 물어볼 수 있는 거래소: 목표에 가까운 알림은 20초 사이에 찍고 돌아온 가격까지 본다 */
const MINUTE: Partial<Record<ExId, (base: string, quote: string) => string>> = {
  upbit: (b, q) => `/v1/candles/minutes/1?count=3&market=${q}-${b}`, bithumb: (b, q) => `/v1/candles/minutes/1?count=3&market=${q}-${b}`,
  binance: (b, q) => `/api/v3/klines?symbol=${encodeURIComponent(b + q)}&interval=1m&limit=3`,
};
/** 한 차례에 물어볼 1분 봉 수와, 목표까지 남은 폭 */
const NEAR = { max: 6, gap: 0.03 };
/** 울릴 때 상황을 알아보려고 한 차례에 부르는 차트 수 */
const WHY = 6;
/** 알림함에 남기는 기간과 기기마다 남기는 수 */
const LOG = { days: 14, max: 100 };
const UA = { "User-Agent": "Mozilla/5.0 (compatible; coin-prices)", Accept: "application/json" };

async function getText(url: string) {
  const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(9000) });
  if (!r.ok) throw new Error(`HTTP ${r.status} ${(await r.text()).replace(/<[^>]*>|\s+/g, " ").trim().slice(0, 80)}`);
  return r.text();
}

/** 거래소가 안내하는 공식 예비 주소 */
const ALT: Partial<Record<ExId, string[]>> = { binance: ["https://api.binance.com", "https://api-gcp.binance.com"], bybit: ["https://api.bytick.com"], bybitf: ["https://api.bytick.com"] };
async function getFrom(ex: ExId, path: string) {
  let err: unknown;
  for (const h of [FEEDS[ex].host, ...(ALT[ex] ?? [])]) {
    try {
      return await getText(h + path);
    } catch (e) {
      err ??= e;
    }
  }
  throw err;
}

/** 여럿이 함께 쓰는 주소라 순간적으로 거절될 때가 있다. 간격을 벌리며 세 번까지 다시 묻는다 */
async function patient(ex: ExId, path: string) {
  for (let i = 0; ; i++) {
    try {
      return await getFrom(ex, path);
    } catch (e) {
      if (i >= 3) throw e;
      await new Promise((r) => setTimeout(r, 700 + i * 700 + Math.random() * 400));
    }
  }
}
/** 중계하는 거래소: 브라우저가 직접 못 부르는 곳 + 지역에 따라 막히는 바이비트 */
const relayed = (ex: string) => !!FEEDS[ex as ExId]?.proxy || ex === "bybit" || ex === "bybitf";

/* ---------- 시세 대신 받아 주기 ---------- */
const mem = new Map<string, { at: number; body: Promise<string> }>();
function relay(ex: ExId, path: string, load: (ex: ExId, path: string) => Promise<string>): Promise<string> {
  const live = path === FEEDS[ex].tickers, id = ex + path, hit = mem.get(id);
  if (hit && Date.now() - hit.at < (live ? 8000 : 60_000)) return hit.body;
  const body = load(ex, path);
  mem.set(id, { at: Date.now(), body });
  body.catch(() => mem.delete(id));
  if (mem.size > 200) for (const [k, v] of mem) if (Date.now() - v.at > 60_000) mem.delete(k);
  return body;
}

/** 거래소마다 이 서버에서 시세가 받아지는지 (점검용, 10초에 한 번만 실제로 부른다) */
async function survey() {
  const out: Record<string, string> = {};
  await Promise.all((Object.keys(FEEDS) as ExId[]).map(async (ex) => {
    try {
      const f = FEEDS[ex], n = f.parse(JSON.parse(await getFrom(ex, f.tickers + (ex === "bithumb" ? "KRW-BTC" : "")))).length;
      out[ex] = "ok " + n;
    } catch (e) {
      out[ex] = String(e).slice(0, 120);
    }
  }));
  return out;
}
let seen: { at: number; body: Promise<unknown> } | null = null;

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const origin = req.headers.get("Origin") ?? "";
    const cors: Record<string, string> = {
      "Access-Control-Allow-Origin": origin === SITE || /^http:\/\/localhost(:\d+)?$/.test(origin) ? origin : SITE,
      "Access-Control-Allow-Methods": "GET,POST,OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "86400", Vary: "Origin",
      "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff",
    };
    const out = (d: unknown, status = 200) => new Response(typeof d === "string" ? d : JSON.stringify(d), { status, headers: cors });
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    const u = new URL(req.url), [, a, b] = u.pathname.replace(/^\/coin/, "").split("/");
    const watch = env.WATCH.get(env.WATCH.idFromName("all"), { locationHint: "apac" });
    // 큰 목록을 푸는 일은 계산 시간 한도가 넉넉한 Durable Object 에 맡긴다
    const load = (ex: ExId, path: string) => watch.relay(ex, path) as Promise<string>;
    try {
      if (req.method === "GET" && a === "t" && relayed(b)) return out(await relay(b as ExId, FEEDS[b as ExId].tickers, load));
      if (req.method === "GET" && a === "c" && relayed(b)) {
        const base = u.searchParams.get("b") ?? "", quote = u.searchParams.get("q") ?? "", p = u.searchParams.get("p") ?? "";
        if (!/^[A-Z0-9._]{1,20}$/i.test(base) || !FEEDS[b as ExId].quotes.includes(quote) || !["1d", "1w", "1m", "3m", "1y"].includes(p)) return out({ error: "bad request" }, 400);
        return out(await relay(b as ExId, FEEDS[b as ExId].candles(base, quote, p as any), load));
      }
      if (req.method === "GET" && a === "check") {
        if (!seen || Date.now() - seen.at > 10_000) seen = { at: Date.now(), body: Promise.all([watch.survey(), survey()]).then(([asia, edge]) => ({ colo: (req as any).cf?.colo, asia, edge })) };
        return out(await seen.body);
      }
      if (req.method === "GET" && a === "key") return out({ key: await watch.publicKey() });
      if (req.method === "GET" && !a) return out({ ok: true, ...(await watch.health()) });
      if (req.method === "POST" && ["sync", "off", "test", "brief", "put", "take"].includes(a)) {
        if (origin && cors["Access-Control-Allow-Origin"] !== origin) return out({ error: "origin" }, 403);
        const text = await req.text();
        if (text.length > (a === "put" ? 400_000 : 100_000)) return out({ error: "too large" }, 413);
        let d: any;
        try {
          d = JSON.parse(text);
        } catch {
          return out({ error: "bad request" }, 400);
        }
        if (a === "put" || a === "take") {
          if (!/^[0-9a-f]{32}$/.test(d?.id ?? "") || (a === "put" && !/^[\w+/=]{16}\.[\w+/=]{20,380000}$/.test(d.data ?? ""))) return out({ error: "bad request" }, 400);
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
  async scheduled(_: unknown, env: Env) {
    await env.WATCH.get(env.WATCH.idFromName("all"), { locationHint: "apac" }).tick();
  },
};

interface AlertRow { [k: string]: SqlStorageValue; id: string; endpoint: string; key: string; kind: Kind; dir: "up" | "down"; price: number; every: number; active: number; last: number; rev: number }
interface Job { endpoint: string; title: string; body: string; tag: string; /** 누르면 열 코인과 그때 가격 */ key?: string; price?: number; /** 보내는 순간의 가격 */ now?: number; prem?: boolean; done: () => void }
export interface LogRow { [k: string]: SqlStorageValue; n: number; at: number; tag: string; title: string; body: string; key: string; price: number }
interface Device { [k: string]: SqlStorageValue; endpoint: string; p256dh: string; auth: string; surge: number; /** 급등·급락: u 오름, d 내림, k 업비트, b 빗썸 */ jump: string; /** 브리핑 시각(한국 시간, 자정부터 분), -1 끔 */ brief: number; /** 마지막으로 보낸 날 */ bday: string; favs: string }

export class Watch extends DurableObject<Env> {
  sql = this.ctx.storage.sql;
  good = new Map<string, { at: number; text: string }>();
  /** 거래소별 마지막 성공·확인 시각과 아직 저장하지 않은 횟수 */
  feed = new Map<ExId, { ok: number; seen: number; n: number; fail: number; gap: number }>();
  last: { at: number; exchanges: string[]; failed: string[] } | null = null;
  fx = { at: 0, rate: 0 };
  bithumb = { at: 0, codes: new Set<string>() };
  constructor(ctx: DurableObjectState, env: Env) {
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
    // 먼저 만들어진 표에는 알림 종류 칸이 없다
    if (!this.sql.exec("SELECT 1 FROM pragma_table_info('al') WHERE name='kind'").toArray().length) this.sql.exec("ALTER TABLE al ADD COLUMN kind TEXT NOT NULL DEFAULT 'price'");
    const cols = new Set(this.sql.exec<{ name: string }>("SELECT name FROM pragma_table_info('dev')").toArray().map((x) => x.name));
    for (const [c, t] of [["jump", "TEXT NOT NULL DEFAULT 'uk'"], ["brief", "INTEGER NOT NULL DEFAULT -1"], ["bday", "TEXT NOT NULL DEFAULT ''"], ["favs", "TEXT NOT NULL DEFAULT '[]'"]]) if (!cols.has(c)) this.sql.exec(`ALTER TABLE dev ADD COLUMN ${c} ${t}`);
    const old = this.get<{ feed: [ExId, { ok: number; seen: number; n: number; fail: number; gap: number }][]; fx: { at: number; rate: number }; last: any }>("state");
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
    return { where, ...(await survey()) };
  }
  /** 원본 목록은 1MB 안팎이라 필요한 값만 추려서 돌려준다 */
  async relay(ex: ExId, path: string): Promise<string> {
    const f = FEEDS[ex];
    try {
      const d = JSON.parse(await patient(ex, path));
      const text = JSON.stringify(path === f.tickers ? f.parse(d).filter((r) => f.quotes.includes(r[1]) && r[2] > 0) : f.bars(d));
      this.good.set(ex + path, { at: Date.now(), text });
      if (this.good.size > 150) this.good.delete(this.good.keys().next().value!);
      return text;
    } catch (e) {
      // 그래도 안 되면 직전 값 (시세는 1분, 차트는 10분 안의 것만)
      const old = this.good.get(ex + path);
      if (old && Date.now() - old.at < (path === f.tickers ? 60_000 : 600_000)) return old.text;
      throw e;
    }
  }
  /** 서명 열쇠는 처음 한 번 여기서 만들고 밖으로 내보내지 않는다 */
  async vapid(): Promise<Vapid> {
    const get = () => this.sql.exec<{ v: string }>("SELECT v FROM meta WHERE k='vapid'").toArray()[0]?.v;
    if (!get()) {
      const v = JSON.stringify(await newVapid());
      this.sql.exec("INSERT OR IGNORE INTO meta VALUES('vapid', ?)", v);
    }
    return JSON.parse(get()!);
  }
  async publicKey() {
    return (await this.vapid()).pub;
  }
  health() {
    const last = this.last;
    this.flush();
    this.keep();
    // n: 확인한 횟수, fail: 끝내 못 받은 횟수, gap: 가장 길게 못 받은 시간(초)
    return { last, stat: this.sql.exec("SELECT * FROM stat ORDER BY day DESC, ex LIMIT 40").toArray() };
  }
  get<T>(k: string): T | null {
    return JSON.parse(this.sql.exec<{ v: string }>("SELECT v FROM meta WHERE k=?", k).toArray()[0]?.v ?? "null");
  }
  set(k: string, v: unknown) {
    this.sql.exec("INSERT OR REPLACE INTO meta VALUES(?, ?)", k, JSON.stringify(v));
  }
  /** 다음 차례(20초 뒤) 전에 잠들어 기억을 잃을 수 있어, 이어서 볼 것은 한 줄로 묶어 저장한다 */
  keep() {
    this.set("state", { feed: [...this.feed], fx: this.fx, last: this.last });
  }
  /** 거래소별 횟수를 날짜별 표에 더한다 */
  flush() {
    const day = new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);
    for (const [ex, f] of this.feed) {
      if (!f.n) continue;
      this.sql.exec("INSERT INTO stat VALUES(?,?,?,?,?) ON CONFLICT(day, ex) DO UPDATE SET n=n+excluded.n, fail=fail+excluded.fail, gap=max(gap, excluded.gap)", day, ex, f.n, f.fail, Math.round(f.gap / 1000));
      f.n = f.fail = f.gap = 0;
    }
    this.sql.exec("DELETE FROM stat WHERE day < ?", new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10));
  }
  note(ex: ExId, ok: boolean) {
    const now = Date.now(), f = this.feed.get(ex) ?? { ok: now, seen: now, n: 0, fail: 0, gap: 0 };
    // 한동안 안 보던 거래소는 지금부터 다시 센다
    if (now - f.seen > 90_000) f.ok = now;
    f.n++;
    if (!ok) f.fail++;
    f.gap = Math.max(f.gap, now - f.ok);
    if (ok) f.ok = now;
    f.seen = now;
    this.feed.set(ex, f);
  }
  async tick() {
    this.sweep();
    if (Date.now() - (this.feed.get("okx")?.seen ?? 0) > 240_000) await this.load("okx", []).then(() => this.note("okx", true), () => this.note("okx", false));
    this.flush();
    this.keep();
    this.sql.exec("DELETE FROM log WHERE at < ?", Date.now() - LOG.days * 864e5);
    await this.wake();
  }
  /** 1달러 = ? 원. 앱과 같은 곳에서 3시간마다 받는다 */
  async usdKrw(): Promise<number | undefined> {
    if (Date.now() - this.fx.at > 3 * 3600_000) {
      try {
        const rate = JSON.parse(await getText("https://open.er-api.com/v6/latest/USD")).rates.KRW;
        if (rate > 500) this.fx = { at: Date.now(), rate };
      } catch {
        // 예전 값이라도 있으면 쓰고 10분 뒤 다시 받는다
        this.fx.at = Date.now() - 3 * 3600_000 + 600_000;
      }
    }
    return this.fx.rate || undefined;
  }

  /** 알림함에 남긴다. 폰이 꺼져 있어 못 받은 것도 앱을 열면 볼 수 있다 */
  record(endpoint: string, tag: string, title: string, body: string, key = "", price = 0) {
    this.sql.exec("INSERT INTO log(endpoint, at, tag, title, body, key, price) VALUES(?,?,?,?,?,?,?)", endpoint, Date.now(), tag, title, body, key, price);
    this.sql.exec("DELETE FROM log WHERE endpoint=? AND n <= (SELECT n FROM log WHERE endpoint=? ORDER BY n DESC LIMIT 1 OFFSET ?)", endpoint, endpoint, LOG.max);
  }
  async sync(d: any): Promise<{ alerts: { id: string; on: boolean; lastAt: number; rev: number }[]; log: LogRow[] } | { error: string }> {
    const { endpoint, keys } = d.sub;
    if (!/^[\w-]{80,100}$/.test(keys?.p256dh ?? "") || !/^[\w-]{16,32}$/.test(keys?.auth ?? "")) return { error: "keys" };
    const known = this.sql.exec<Device>("SELECT * FROM dev WHERE endpoint=?", endpoint).toArray()[0];
    if (!known && this.sql.exec<{ n: number }>("SELECT count(*) n FROM dev").one().n >= MAX.devices) return { error: "full" };
    const list = (Array.isArray(d.alerts) ? d.alerts : []).filter((a: any) => {
      const [ex, base, quote] = String(a?.key).split("|");
      if (a && !KINDS.includes(a.kind)) a.kind = "price";
      return typeof a?.id === "string" && a.id.length <= 40 && FEEDS[ex as ExId]?.quotes.includes(quote) && base.length > 0 && base.length <= 30 && goodRule(a);
    }).slice(0, MAX.alerts);
    const old = new Map(this.sql.exec<AlertRow>("SELECT * FROM al WHERE endpoint=?", endpoint).toArray().map((r) => [r.id, r]));
    this.ctx.storage.transactionSync(() => {
      const brief = Number.isInteger(d.brief) && d.brief >= 0 && d.brief < 1440 ? d.brief : -1, now = kst();
      // 이미 지난 시각으로 맞추면 오늘은 건너뛰고 내일부터 보낸다
      const bday = known && known.brief === brief ? known.bday : now.min >= brief ? now.day : "";
      const favs = brief < 0 || !Array.isArray(d.favs) ? [] : [...new Set(d.favs.filter((x: unknown) => typeof x === "string" && /^[A-Z0-9]{1,20}$/.test(x)))].slice(0, 60);
      const jump = typeof d.jump === "string" ? [..."udkb"].filter((c) => d.jump.includes(c)).join("") : "uk";
      this.sql.exec("INSERT OR REPLACE INTO dev(endpoint, p256dh, auth, surge, seen, jump, brief, bday, favs) VALUES(?,?,?,?,?,?,?,?,?)", endpoint, keys.p256dh, keys.auth, [3, 5, 10].includes(d.surge) ? d.surge : 0, Date.now(), jump, brief, bday, JSON.stringify(favs));
      this.sql.exec("DELETE FROM al WHERE endpoint=?", endpoint);
      for (const a of list) {
        const o = old.get(a.id), rev = Number(a.rev) || 0, last = Number(a.lastAt) || 0;
        // 사용자가 고친 적 없으면(rev 같음) 서버가 이미 울리고 끈 상태를 지킨다
        const same = o && o.rev === rev;
        this.sql.exec("INSERT OR REPLACE INTO al(id, endpoint, key, dir, price, every, active, last, rev, kind) VALUES(?,?,?,?,?,?,?,?,?,?)", a.id, endpoint, a.key, a.dir, a.price, [0, 1, 5, 60].includes(a.every) ? a.every : 0,
          a.on && (!same || o.active) ? 1 : 0, same ? Math.max(o.last, last) : last, rev, a.kind);
      }
    });
    await this.wake();
    return { alerts: this.sql.exec<AlertRow>("SELECT * FROM al WHERE endpoint=?", endpoint).toArray().map((r) => ({ id: r.id, on: !!r.active, lastAt: r.last, rev: r.rev })),
      log: this.sql.exec<LogRow>("SELECT n, at, tag, title, body, key, price FROM log WHERE endpoint=? AND n>? ORDER BY n", endpoint, Number.isSafeInteger(d.logN) ? d.logN : 0).toArray() };
  }
  /** 폰 옮기기: 앱이 잠근 내용을 10분만 맡아 두고, 한 번 꺼내 가면 지운다 */
  put(id: string, data: string) {
    this.sql.exec("DELETE FROM move WHERE until < ?", Date.now());
    if (this.sql.exec<{ n: number }>("SELECT count(*) n FROM move").one().n >= 300) return false;
    this.sql.exec("INSERT OR REPLACE INTO move VALUES(?,?,?)", id, data, Date.now() + 600_000);
    return true;
  }
  take(id: string): string | null {
    const r = this.sql.exec<{ data: string; until: number }>("SELECT data, until FROM move WHERE id=?", id).toArray()[0];
    this.sql.exec("DELETE FROM move WHERE id=? OR until < ?", id, Date.now());
    return r && r.until > Date.now() ? r.data : null;
  }
  off(endpoint: string) {
    for (const t of ["dev", "al", "told", "log"]) this.sql.exec(`DELETE FROM ${t} WHERE endpoint=?`, endpoint);
    return { ok: true };
  }
  async test(endpoint: string, brief = false) {
    const dev = this.sql.exec<Device>("SELECT * FROM dev WHERE endpoint=?", endpoint).toArray()[0];
    if (!dev) return { error: "unknown" };
    // 같은 기기로 연달아 보내지 못하게 10초에 한 번
    const at = this.sql.exec<{ at: number }>("SELECT at FROM told WHERE endpoint=? AND key='test'", endpoint).toArray()[0]?.at ?? 0;
    if (Date.now() - at < 10_000) return { error: "wait" };
    this.sql.exec("INSERT OR REPLACE INTO told VALUES(?, 'test', ?)", endpoint, Date.now());
    const m = brief ? await this.briefing(dev.favs) : { title: "알림이 준비됐어요", body: "이제 폰을 잠가도 이렇게 알려 드려요." };
    if (!m) return { error: "price" };
    return (await this.send(dev, m.title, m.body, brief ? "brief" : "test")) === "ok" ? { ok: true } : { error: "push" };
  }

  busy() {
    return this.sql.exec("SELECT 1 FROM al WHERE active=1 LIMIT 1").toArray().length > 0 || this.sql.exec("SELECT 1 FROM dev WHERE surge>0 AND (jump LIKE '%u%' OR jump LIKE '%d%') AND (jump LIKE '%k%' OR jump LIKE '%b%') LIMIT 1").toArray().length > 0;
  }
  /** 다음 브리핑까지 남은 시각. 없으면 null, 보낼 때가 지났으면 1분 뒤 다시 */
  nextBrief(): number | null {
    const now = Date.now(), t = kst(now), min = now - (now % 60_000);
    const at = this.sql.exec<Device>("SELECT * FROM dev WHERE brief>=0").toArray().map((d) =>
      this.due(d, t) ? now + 60_000 : min + ((d.brief - t.min + 1440) % 1440 || 1440) * 60_000);
    return at.length ? Math.min(...at) : null;
  }
  /** 못 보냈으면 한 시간까지 다시 해 본다 */
  due(d: Device, t = kst()) {
    return d.brief >= 0 && d.bday !== t.day && t.min >= d.brief && t.min < d.brief + 60;
  }
  async wake() {
    const next = this.busy() ? Date.now() + 500 : this.nextBrief();
    if (next == null) return;
    const at = await this.ctx.storage.getAlarm();
    if (at == null || at < Date.now() - 60_000 || at > next + EVERY) await this.ctx.storage.setAlarm(next);
  }
  async alarm() {
    // 중간에 실패해도 다음 차례는 반드시 온다
    await this.ctx.storage.setAlarm(Date.now() + (this.busy() ? EVERY : 60_000));
    await this.check();
    await this.briefs();
    if (this.busy()) return;
    const next = this.nextBrief();
    await (next == null ? this.ctx.storage.deleteAlarm() : this.ctx.storage.setAlarm(next));
  }
  /** 하루 한 번: 비트코인, 김치 프리미엄, 관심 코인 중 가장 오르고 내린 것 */
  async briefs() {
    const t = kst(), list = this.sql.exec<Device>("SELECT * FROM dev WHERE brief>=0").toArray().filter((d) => this.due(d, t)).slice(0, 25);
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
  world: { at: number; body: Promise<{ krw: number; won: number | undefined; day: Map<string, { p: number; r: number }> }> } | null = null;
  async briefing(favs: string): Promise<{ title: string; body: string } | null> {
    try {
      // 여러 사람에게 한꺼번에 보낼 때 한 번만 받는다
      if (!this.world || Date.now() - this.world.at > 30_000) this.world = { at: Date.now(), body: Promise.all([this.load("upbit", []), this.load("binance", []), this.usdKrw()]).then(([up, bin, fx]) => ({
        krw: up.find((r) => r[0] === "BTC" && r[1] === "KRW")![2], won: fx ?? up.find((r) => r[0] === "USDT")?.[2],
        day: new Map(bin.filter((r) => r[1] === "USDT" && r[3] > 0).map((r) => [r[0], { p: r[2], r: (r[2] / r[3] - 1) * 100 }])),
      })) };
      const w = await this.world.body, btc = w.day.get("BTC")!;
      const line = [w.won ? `김치 프리미엄 ${signed((w.krw / (btc.p * w.won) - 1) * 100)}` : "", "24시간 기준"].filter(Boolean).join(" · ");
      const mine = (JSON.parse(favs) as string[]).filter((b) => b !== "BTC" && w.day.has(b)).map((b) => ({ n: (names as Record<string, string>)[b] ?? b, r: w.day.get(b)!.r })).sort((a, b) => b.r - a.r);
      const hi = mine[0], lo = mine[mine.length - 1];
      const own = !hi ? "" : mine.length === 1 ? `관심 코인 ${hi.n} ${signed(hi.r)}` : `관심 코인 중 최고 ${hi.n} ${signed(hi.r)}, 최저 ${lo.n} ${signed(lo.r)}`;
      return { title: `비트코인 ${price(w.krw, "KRW")}원 (${signed(btc.r)})`, body: own ? `${line}\n${own}` : line };
    } catch (e) {
      this.world = null;
      console.warn("brief", String(e));
      return null;
    }
  }
  async load(ex: ExId, keys: string[], all = false): Promise<Row[]> {
    const f = FEEDS[ex];
    let path = f.tickers;
    if (ex === "bithumb") {
      if (Date.now() - this.bithumb.at > 3600_000) {
        const m = JSON.parse(await getText(f.host + "/v1/market/all")) as { market: string }[];
        this.bithumb = { at: Date.now(), codes: new Set(m.map((x) => x.market)) };
      }
      if (all) {
        const codes = [...this.bithumb.codes].filter((c) => c.startsWith("KRW-")), parts: string[] = [];
        for (let i = 0; i < codes.length; i += 100) parts.push(codes.slice(i, i + 100).join(","));
        return (await Promise.all(parts.map(async (p) => f.parse(JSON.parse(await patient(ex, path + p)))))).flat();
      }
      // 한 번에 100개까지. 상장폐지된 코인이 섞이면 전체가 거절되므로 지금 있는 것만 묻는다
      const want = [...new Set(keys.map((k) => "KRW-" + k.split("|")[1]))].filter((c) => this.bithumb.codes.has(c)).slice(0, 100);
      if (!want.length) return [];
      path += want.join(",");
    }
    return f.parse(JSON.parse(await patient(ex, path)));
  }
  /** 목표에 가까운 알림만 1분 봉으로 최고·최저가를 본다. 못 받으면 그냥 지금 가격만 본다 */
  async minutes(keys: string[]): Promise<Map<string, Edge[]>> {
    const out = new Map<string, Edge[]>();
    await Promise.all(keys.map(async (k) => {
      const [ex, base, quote] = k.split("|") as [ExId, string, string];
      try {
        const slow = new Promise<never>((_, no) => setTimeout(() => no(new Error("slow")), 5000));
        const bars = FEEDS[ex].bars(JSON.parse(await Promise.race([getText(FEEDS[ex].host + MINUTE[ex]!(base, quote)), slow])));
        out.set(k, bars.map((b) => ({ from: b[0], hi: b[2], lo: b[3] })));
      } catch (e) {
        console.warn("minute", k, String(e).slice(0, 60));
      }
    }));
    return out;
  }
  /** 울린 알림에 지금 상황 한 줄을 붙인다. 4초 안에 못 알아내면 기다리지 않고 그냥 보낸다 */
  async explain(jobs: Job[], px: Map<string, number>, rate: Map<string, number>) {
    const plan = jobs.filter((j) => j.key || j.tag.startsWith("jump-")).map((j) => {
      // 여러 코인이 함께 급등·급락했으면 비트코인과 시장 분위기만 본다
      const key = j.key ?? "", ex = (key || j.tag.slice(5)).split(/[|-]/)[0] as ExId;
      return { j, key, ex, other: key ? rival(key, !!j.prem) : `${ex}|BTC|KRW` };
    });
    const want = [...new Set(plan.flatMap((p) => [p.key, p.other]))].filter((k): k is string => !!k).slice(0, WHY), got = new Map<string, Hour>();
    await Promise.all(want.map(async (k) => {
      const [ex, base, quote] = k.split("|") as [ExId, string, string], path = FEEDS[ex].candles(base, quote, "1d");
      if (!path) return;
      try {
        const slow = new Promise<never>((_, no) => setTimeout(() => no(new Error("slow")), 4000));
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
    const alerts = this.sql.exec<AlertRow>("SELECT * FROM al WHERE active=1").toArray();
    const surge = this.sql.exec<Device>("SELECT * FROM dev WHERE surge>0").toArray();
    const need = new Set(alerts.map((a) => a.key.split("|")[0] as ExId));
    const big = new Set((["upbit", "bithumb"] as const).filter((ex) => surge.some((d) => d.jump.includes(CODE[ex]) && /[ud]/.test(d.jump))));
    big.forEach((ex) => need.add(ex));
    const prem = alerts.some((a) => a.kind === "prem");
    if (prem) need.add("binance");
    const px = new Map<string, number>(), rate = new Map<string, number>(), ends = new Map<string, [hi: number, lo: number, open: number]>(), bad: string[] = [];
    await Promise.all([...need].map(async (ex) => {
      try {
        const rows = this.load(ex, alerts.filter((a) => a.key.startsWith(ex + "|")).map((a) => a.key), ex === "bithumb" && big.has(ex));
        // 한 거래소가 대답이 없어도 다른 거래소 알림이 밀리지 않게 10초까지만 기다린다
        for (const r of await Promise.race([rows, new Promise<never>((_, no) => setTimeout(() => no(new Error("slow")), 10_000))])) {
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
    const won = prem ? ((await this.usdKrw()) ?? px.get("upbit|USDT|KRW")) : undefined;
    const jobs: Job[] = [], miss: { a: AlertRow; p: number; gap: number }[] = [];
    const ring = (a: AlertRow, v: number, p: number, back?: number) => {
      const ex = a.key.split("|")[0] as ExId;
      jobs.push({
        endpoint: a.endpoint, tag: a.id, key: a.key, price: p, now: back ?? p, prem: a.kind === "prem", ...ringText(a, v, p, EX[ex], back),
        done: () => this.sql.exec("UPDATE al SET last=?, active=? WHERE endpoint=? AND id=? AND rev=?", now, a.every > 0 ? 1 : 0, a.endpoint, a.id, a.rev),
      });
    };
    for (const a of alerts) {
      if (a.last && now - a.last < a.every * 60_000) continue;
      const p = px.get(a.key), base = a.key.split("|")[1];
      const v = valueOf(a, p ? { price: p, rate: rate.get(a.key)! } : undefined, px.get(`binance|${base}|USDT`), won);
      if (!p || v == null) continue;
      if (met(a, v)) ring(a, v, p);
      else if (a.kind !== "prem") miss.push({ a, p, gap: a.kind === "price" ? Math.abs(a.price / p - 1) : Math.abs(a.price - v) / 100 });
    }
    // 지난 차례보다 하루 최고가가 높아졌거나 최저가가 낮아졌으면, 그 값은 그 사이에 찍은 것이다
    const was = this.get<Record<string, [at: number, hi: number, lo: number]>>("ends") ?? {}, next: typeof was = {};
    for (const { key } of alerts) {
      const e = ends.get(key);
      if (e) next[key] = [now, e[0], e[1]];
      else if (was[key]) next[key] = was[key];
    }
    this.set("ends", next);
    const close = [...new Set(miss.filter((m) => m.gap <= NEAR.gap && MINUTE[m.a.key.split("|")[0] as ExId]).sort((x, y) => x.gap - y.gap).map((m) => m.a.key))].slice(0, NEAR.max);
    const bars = await this.minutes(close);
    for (const { a, p } of miss) {
      const [hi, lo, open] = ends.get(a.key)!, w = was[a.key], edges = [...(bars.get(a.key) ?? [])];
      if (w && now - w[0] < 600_000) edges.push({ from: w[0], hi: hi > w[1] ? hi : 0, lo: lo < w[2] ? lo : 0 });
      const hit = touched(a, edges, open, Math.max(a.rev, a.last ? a.last + a.every * 60_000 : 0));
      if (hit) ring(a, a.kind === "price" ? hit : (hit / open - 1) * 100, hit, p);
    }
    this.keep();
    if (big.size) jobs.push(...this.surge(surge, big, px, now));
    jobs.push(...this.outage(alerts, surge, need, now));
    // 한 번에 보낼 수 있는 바깥 요청 수가 정해져 있어 나머지는 다음 차례(20초 뒤)에 보낸다
    const out = jobs.slice(0, 25);
    await this.explain(out, px, rate).catch((e) => console.warn("why", String(e)));
    await Promise.all(out.map(async (j) => {
      const dev = this.sql.exec<Device>("SELECT * FROM dev WHERE endpoint=?", j.endpoint).toArray()[0];
      if (!dev) return;
      // 가격 알림은 폰이 꺼져 있어도 여섯 시간 동안 기다렸다가 전한다 (늦게 온 것은 울린 시각을 함께 보여 준다)
      const r = await this.send(dev, j.title, j.body, j.tag, j.price ? 6 * 3600 : 600, j);
      if (r === "gone") this.off(j.endpoint);
      else if (r === "ok") {
        j.done();
        this.record(j.endpoint, j.tag, j.title, j.body, j.key, j.price);
      }
    }));
  }
  /** 10분 넘게 가격을 못 받는 거래소는 멈췄다고 한 번 알리고, 풀리면 다시 알린다 */
  outage(alerts: AlertRow[], surge: Device[], need: Set<ExId>, now: number) {
    const jobs: Job[] = [];
    const told = this.sql.exec<{ endpoint: string; key: string }>("SELECT endpoint, key FROM told WHERE key LIKE 'down:%'").toArray();
    for (const ex of new Set([...need, ...told.map((t) => t.key.slice(5) as ExId)])) {
      const uses = new Set(alerts.filter((a) => a.key.startsWith(ex + "|") || (ex === "binance" && a.kind === "prem")).map((a) => a.endpoint));
      if (ex === "upbit" || ex === "bithumb") surge.filter((d) => d.jump.includes(CODE[ex]) && /[ud]/.test(d.jump)).forEach((d) => uses.add(d.endpoint));
      const knows = new Set(told.filter((t) => t.key === "down:" + ex).map((t) => t.endpoint)), f = this.feed.get(ex);
      const forget = (e: string) => this.sql.exec("DELETE FROM told WHERE endpoint=? AND key=?", e, "down:" + ex);
      const down = !!f && now - f.ok > Number(this.env.DOWN_MS ?? 600_000), up = !!f && f.ok === f.seen;
      for (const e of uses) {
        if (down && !knows.has(e)) jobs.push({ endpoint: e, tag: "down-" + ex, title: `${EX[ex]} 알림이 잠시 멈췄어요`, body: "거래소에서 가격을 못 받고 있어요. 다시 되면 알려 드릴게요.", done: () => this.sql.exec("INSERT OR REPLACE INTO told VALUES(?,?,?)", e, "down:" + ex, now) });
        if (up && need.has(ex) && knows.has(e)) jobs.push({ endpoint: e, tag: "down-" + ex, title: `${EX[ex]} 알림이 다시 돼요`, body: "가격을 다시 확인하고 있어요.", done: () => forget(e) });
      }
      // 그사이 알림을 지운 사람에게는 보내지 않는다
      for (const e of knows) if (!uses.has(e)) forget(e);
    }
    return jobs;
  }
  /** 급등·급락: 최근 5분의 최저·최고가와 견준다. 같은 코인은 30분에 한 번 */
  surge(devs: Device[], big: Set<"upbit" | "bithumb">, px: Map<string, number>, now: number) {
    const jobs: Job[] = [];
    this.sql.exec("DELETE FROM told WHERE (key LIKE 'jump:%' OR key LIKE 'upbit|%') AND at < ?", now - 30 * 60_000);
    const told = new Set(this.sql.exec<{ endpoint: string; key: string }>("SELECT endpoint, key FROM told WHERE key LIKE 'jump:%'").toArray().map((x) => x.endpoint + x.key));
    for (const ex of big) {
      const cur = new Map([...px].filter(([k]) => k.startsWith(ex + "|") && k.endsWith("|KRW")));
      // 가격 알림 몇 개만 받은 차례와 섞이지 않게 거래소별로 따로 모은다
      if (cur.size < 20) continue;
      const past = (this.get<{ at: number; p: Record<string, number> }[]>("hist:" + ex) ?? []).filter((h) => now - h.at < 5.2 * 60_000);
      this.set("hist:" + ex, [...past, { at: now, p: Object.fromEntries(cur) }]);
      const seen = past.map((h) => new Map(Object.entries(h.p)));
      for (const dir of ["up", "down"] as const) {
        const all = moves(seen, cur, 3, dir);
        if (all.length) for (const d of devs) {
          if (!d.jump.includes(CODE[ex]) || !d.jump.includes(dir[0])) continue;
          const tell = all.filter((x) => Math.abs(x.r) >= d.surge && !told.has(d.endpoint + `jump:${dir}:` + x.key));
          if (tell.length) jobs.push({ endpoint: d.endpoint, tag: `jump-${ex}-${dir}`, key: tell.length === 1 ? tell[0].key : undefined, now: tell.length === 1 ? cur.get(tell[0].key) : undefined, ...moveText(EX[ex], dir, tell), done: () => tell.forEach((x) => this.sql.exec("INSERT OR REPLACE INTO told VALUES(?,?,?)", d.endpoint, `jump:${dir}:` + x.key, now)) });
        }
      }
    }
    return jobs;
  }
  async send(d: Device, title: string, body: string, tag: string, ttl = 600, go: { key?: string; price?: number; now?: number } = {}): Promise<"ok" | "gone" | "fail"> {
    try {
      const r = await fetch(d.endpoint, {
        method: "POST", signal: AbortSignal.timeout(9000),
        headers: { TTL: String(ttl), Urgency: "high", "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", Authorization: await vapidHeader(await this.vapid(), d.endpoint, SITE + "/coin/") },
        body: await encrypt(JSON.stringify({ title, body, tag, at: Date.now(), key: go.key, price: go.price, now: go.now }), d.p256dh, d.auth),
      });
      if (r.ok) return "ok";
      console.warn("push", r.status, (await r.text()).slice(0, 120));
      return r.status === 404 || r.status === 410 ? "gone" : "fail";
    } catch (e) {
      console.warn("push", String(e));
      return "fail";
    }
  }
}
