// 코인 라운지 서버: (1) 폰이 잠겨 있어도 가격 알림 보내기 (2) 브라우저가 직접 못 부르는 거래소 시세 대신 받아 주기
import { DurableObject } from "cloudflare:workers";
import { FEEDS, type ExId, type Row } from "../coin/src/feeds";
import { goodRule, KINDS, met, ringText, valueOf, type Kind } from "../coin/src/rule";
import { encrypt, goodEndpoint, newVapid, vapidHeader, type Vapid } from "./push";

export interface Env { WATCH: DurableObjectNamespace<Watch>; /** 멈춤 안내까지 기다리는 시간 (시험할 때만 줄인다) */ DOWN_MS?: number }
const SITE = "https://quant-lounge-kr.github.io";
const EVERY = 20_000;
const MAX = { alerts: 50, devices: 2000 };
const EX: Record<ExId, string> = {
  upbit: "업비트", bithumb: "빗썸", binance: "바이낸스", bybit: "바이비트", bybitf: "바이비트 선물", bitfinex: "비트파이넥스", coinbase: "코인베이스", coinone: "코인원",
  digitalx: "디지털엑스", htx: "HTX", htxf: "HTX 선물", okx: "OKX", okxf: "OKX 선물", kucoin: "쿠코인", gate: "Gate", mexc: "MEXC", bitget: "비트겟",
};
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
      if (req.method === "POST" && ["sync", "off", "test", "put", "take"].includes(a)) {
        if (origin && cors["Access-Control-Allow-Origin"] !== origin) return out({ error: "origin" }, 403);
        const text = await req.text();
        if (text.length > (a === "put" ? 120_000 : 32_000)) return out({ error: "too large" }, 413);
        let d: any;
        try {
          d = JSON.parse(text);
        } catch {
          return out({ error: "bad request" }, 400);
        }
        if (a === "put" || a === "take") {
          if (!/^[0-9a-f]{32}$/.test(d?.id ?? "") || (a === "put" && !/^[\w+/=]{16}\.[\w+/=]{20,110000}$/.test(d.data ?? ""))) return out({ error: "bad request" }, 400);
          const data = a === "put" ? await watch.put(d.id, d.data) : await watch.take(d.id);
          return data ? out(a === "put" ? { ok: true } : { data }) : out({ error: "none" }, a === "put" ? 503 : 404);
        }
        if (!goodEndpoint(d?.sub?.endpoint)) return out({ error: "endpoint" }, 400);
        const r = a === "sync" ? await watch.sync(d) : a === "off" ? await watch.off(d.sub.endpoint) : await watch.test(d.sub.endpoint);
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
interface Device { [k: string]: SqlStorageValue; endpoint: string; p256dh: string; auth: string; surge: number }

export class Watch extends DurableObject<Env> {
  sql = this.ctx.storage.sql;
  hist: { at: number; p: Map<string, number> }[] = [];
  good = new Map<string, { at: number; text: string }>();
  /** 거래소별 마지막 성공·확인 시각과 아직 저장하지 않은 횟수 */
  feed = new Map<ExId, { ok: number; seen: number; n: number; fail: number; gap: number }>();
  last: { at: number; exchanges: string[]; failed: string[] } | null = null;
  saved = Date.now();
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
      CREATE TABLE IF NOT EXISTS told(endpoint TEXT, key TEXT, at INTEGER, PRIMARY KEY(endpoint, key));`);
    // 먼저 만들어진 표에는 알림 종류 칸이 없다
    if (!this.sql.exec("SELECT 1 FROM pragma_table_info('al') WHERE name='kind'").toArray().length) this.sql.exec("ALTER TABLE al ADD COLUMN kind TEXT NOT NULL DEFAULT 'price'");
    // 점검용 가짜 기기(주소가 test- 로 시작)가 남아 있으면 지운다
    for (const t of ["dev", "al", "told"]) this.sql.exec(`DELETE FROM ${t} WHERE endpoint LIKE 'https://web.push.apple.com/test-%'`);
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
    const last = this.last ?? JSON.parse(this.sql.exec<{ v: string }>("SELECT v FROM meta WHERE k='last'").toArray()[0]?.v ?? "null");
    this.flush();
    // n: 확인한 횟수, fail: 끝내 못 받은 횟수, gap: 가장 길게 못 받은 시간(초)
    return { last, stat: this.sql.exec("SELECT * FROM stat ORDER BY day DESC, ex LIMIT 40").toArray() };
  }
  /** 쓰기 횟수를 아끼려고 기록은 모아서 저장한다 */
  flush() {
    this.saved = Date.now();
    if (this.last) this.sql.exec("INSERT OR REPLACE INTO meta VALUES('last', ?)", JSON.stringify(this.last));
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
    if (Date.now() - (this.feed.get("okx")?.seen ?? 0) > 240_000) await this.load("okx", []).then(() => this.note("okx", true), () => this.note("okx", false));
    // 볼 알림이 없으면 서버가 곧 잠들어 기억을 잃으므로 그때그때 저장한다
    this.flush();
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

  async sync(d: any): Promise<{ alerts: { id: string; on: boolean; lastAt: number; rev: number }[] } | { error: string }> {
    const { endpoint, keys } = d.sub;
    if (!/^[\w-]{80,100}$/.test(keys?.p256dh ?? "") || !/^[\w-]{16,32}$/.test(keys?.auth ?? "")) return { error: "keys" };
    const known = this.sql.exec("SELECT 1 FROM dev WHERE endpoint=?", endpoint).toArray().length;
    if (!known && this.sql.exec<{ n: number }>("SELECT count(*) n FROM dev").one().n >= MAX.devices) return { error: "full" };
    const list = (Array.isArray(d.alerts) ? d.alerts : []).filter((a: any) => {
      const [ex, base, quote] = String(a?.key).split("|");
      if (a && !KINDS.includes(a.kind)) a.kind = "price";
      return typeof a?.id === "string" && a.id.length <= 40 && FEEDS[ex as ExId]?.quotes.includes(quote) && base.length > 0 && base.length <= 30 && goodRule(a);
    }).slice(0, MAX.alerts);
    const old = new Map(this.sql.exec<AlertRow>("SELECT * FROM al WHERE endpoint=?", endpoint).toArray().map((r) => [r.id, r]));
    this.ctx.storage.transactionSync(() => {
      this.sql.exec("INSERT OR REPLACE INTO dev VALUES(?,?,?,?,?)", endpoint, keys.p256dh, keys.auth, [3, 5, 10].includes(d.surge) ? d.surge : 0, Date.now());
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
    return { alerts: this.sql.exec<AlertRow>("SELECT * FROM al WHERE endpoint=?", endpoint).toArray().map((r) => ({ id: r.id, on: !!r.active, lastAt: r.last, rev: r.rev })) };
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
    for (const t of ["dev", "al", "told"]) this.sql.exec(`DELETE FROM ${t} WHERE endpoint=?`, endpoint);
    return { ok: true };
  }
  async test(endpoint: string) {
    const dev = this.sql.exec<Device>("SELECT * FROM dev WHERE endpoint=?", endpoint).toArray()[0];
    if (!dev) return { error: "unknown" };
    // 같은 기기로 연달아 보내지 못하게 10초에 한 번
    const at = this.sql.exec<{ at: number }>("SELECT at FROM told WHERE endpoint=? AND key='test'", endpoint).toArray()[0]?.at ?? 0;
    if (Date.now() - at < 10_000) return { error: "wait" };
    this.sql.exec("INSERT OR REPLACE INTO told VALUES(?, 'test', ?)", endpoint, Date.now());
    return (await this.send(dev, "알림이 준비됐어요", "이제 폰을 잠가도 이렇게 알려 드려요.", "test")) === "ok" ? { ok: true } : { error: "push" };
  }

  busy() {
    return this.sql.exec("SELECT 1 FROM al WHERE active=1 LIMIT 1").toArray().length > 0 || this.sql.exec("SELECT 1 FROM dev WHERE surge>0 LIMIT 1").toArray().length > 0;
  }
  async wake() {
    if (!this.busy()) return;
    const at = await this.ctx.storage.getAlarm();
    if (at == null || at < Date.now() - 60_000) await this.ctx.storage.setAlarm(Date.now() + 500);
  }
  async alarm() {
    // 중간에 실패해도 다음 차례는 반드시 온다
    if (this.busy()) await this.ctx.storage.setAlarm(Date.now() + EVERY);
    await this.check();
  }

  async load(ex: ExId, keys: string[]): Promise<Row[]> {
    const f = FEEDS[ex];
    let path = f.tickers;
    if (ex === "bithumb") {
      if (Date.now() - this.bithumb.at > 3600_000) {
        const m = JSON.parse(await getText(f.host + "/v1/market/all")) as { market: string }[];
        this.bithumb = { at: Date.now(), codes: new Set(m.map((x) => x.market)) };
      }
      // 한 번에 100개까지. 상장폐지된 코인이 섞이면 전체가 거절되므로 지금 있는 것만 묻는다
      const want = [...new Set(keys.map((k) => "KRW-" + k.split("|")[1]))].filter((c) => this.bithumb.codes.has(c)).slice(0, 100);
      if (!want.length) return [];
      path += want.join(",");
    }
    return f.parse(JSON.parse(await patient(ex, path)));
  }
  async check() {
    const alerts = this.sql.exec<AlertRow>("SELECT * FROM al WHERE active=1").toArray();
    const surge = this.sql.exec<Device>("SELECT * FROM dev WHERE surge>0").toArray();
    const need = new Set(alerts.map((a) => a.key.split("|")[0] as ExId));
    if (surge.length) need.add("upbit");
    const prem = alerts.some((a) => a.kind === "prem");
    if (prem) need.add("binance");
    const px = new Map<string, number>(), rate = new Map<string, number>(), bad: string[] = [];
    await Promise.all([...need].map(async (ex) => {
      try {
        for (const r of await this.load(ex, alerts.filter((a) => a.key.startsWith(ex + "|")).map((a) => a.key))) {
          if (!(r[2] > 0)) continue;
          px.set(`${ex}|${r[0]}|${r[1]}`, r[2]);
          rate.set(`${ex}|${r[0]}|${r[1]}`, r[3] > 0 ? r[2] / r[3] - 1 : 0);
        }
        this.note(ex, true);
      } catch (e) {
        this.note(ex, false);
        bad.push(`${ex}: ${String(e).slice(0, 60)}`);
      }
    }));
    const now = Date.now();
    this.last = { at: now, exchanges: [...need], failed: bad };
    if (now - this.saved > 300_000) this.flush();
    const won = prem ? ((await this.usdKrw()) ?? px.get("upbit|USDT|KRW")) : undefined;
    const jobs: { endpoint: string; title: string; body: string; tag: string; done: () => void }[] = [];
    for (const a of alerts) {
      if (a.last && now - a.last < a.every * 60_000) continue;
      const p = px.get(a.key), [ex, base] = a.key.split("|");
      const v = valueOf(a, p ? { price: p, rate: rate.get(a.key)! } : undefined, px.get(`binance|${base}|USDT`), won);
      if (!p || v == null || !met(a, v)) continue;
      jobs.push({
        endpoint: a.endpoint, tag: a.id, ...ringText(a, v, p, EX[ex as ExId]),
        done: () => this.sql.exec("UPDATE al SET last=?, active=? WHERE endpoint=? AND id=? AND rev=?", now, a.every > 0 ? 1 : 0, a.endpoint, a.id, a.rev),
      });
    }
    if (surge.length) jobs.push(...this.surge(surge, px, now));
    jobs.push(...this.outage(alerts, surge, need, now));
    // 한 번에 보낼 수 있는 바깥 요청 수가 정해져 있어 나머지는 다음 차례(20초 뒤)에 보낸다
    await Promise.all(jobs.slice(0, 25).map(async (j) => {
      const dev = this.sql.exec<Device>("SELECT * FROM dev WHERE endpoint=?", j.endpoint).toArray()[0];
      if (!dev) return;
      const r = await this.send(dev, j.title, j.body, j.tag);
      if (r === "gone") this.off(j.endpoint);
      else if (r === "ok") j.done();
    }));
  }
  /** 10분 넘게 가격을 못 받는 거래소는 멈췄다고 한 번 알리고, 풀리면 다시 알린다 */
  outage(alerts: AlertRow[], surge: Device[], need: Set<ExId>, now: number) {
    const jobs: { endpoint: string; title: string; body: string; tag: string; done: () => void }[] = [];
    const told = this.sql.exec<{ endpoint: string; key: string }>("SELECT endpoint, key FROM told WHERE key LIKE 'down:%'").toArray();
    for (const ex of new Set([...need, ...told.map((t) => t.key.slice(5) as ExId)])) {
      const uses = new Set(alerts.filter((a) => a.key.startsWith(ex + "|") || (ex === "binance" && a.kind === "prem")).map((a) => a.endpoint));
      if (ex === "upbit") surge.forEach((d) => uses.add(d.endpoint));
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
  /** 업비트 급등: 최근 5분 최저가보다 몇 % 올랐는지, 같은 코인은 30분에 한 번 */
  surge(devs: Device[], px: Map<string, number>, now: number) {
    const cur = new Map([...px].filter(([k]) => k.startsWith("upbit|")));
    if (!cur.size) return [];
    this.hist = [...this.hist.filter((h) => now - h.at < 5.2 * 60_000), { at: now, p: cur }];
    const rise = [...cur].map(([k, p]) => ({ k, r: (p / Math.min(...this.hist.map((h) => h.p.get(k) ?? Infinity)) - 1) * 100 })).filter((x) => x.r >= 3).sort((a, b) => b.r - a.r);
    this.sql.exec("DELETE FROM told WHERE key LIKE 'upbit|%' AND at < ?", now - 30 * 60_000);
    return devs.flatMap((d) => {
      const told = new Set(this.sql.exec<{ key: string }>("SELECT key FROM told WHERE endpoint=?", d.endpoint).toArray().map((x) => x.key));
      const up = rise.filter((x) => x.r >= d.surge && !told.has(x.k));
      if (!up.length) return [];
      return [{
        endpoint: d.endpoint, tag: "surge", title: "업비트 급등", body: up.slice(0, 4).map((x) => `${x.k.split("|")[1]} +${x.r.toFixed(1)}%`).join(", ") + " · 최근 5분",
        done: () => up.forEach((x) => this.sql.exec("INSERT OR REPLACE INTO told VALUES(?,?,?)", d.endpoint, x.k, now)),
      }];
    });
  }
  async send(d: Device, title: string, body: string, tag: string): Promise<"ok" | "gone" | "fail"> {
    try {
      const r = await fetch(d.endpoint, {
        method: "POST", signal: AbortSignal.timeout(9000),
        headers: { TTL: "600", Urgency: "high", "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", Authorization: await vapidHeader(await this.vapid(), d.endpoint, SITE + "/coin/") },
        body: await encrypt(JSON.stringify({ title, body, tag }), d.p256dh, d.auth),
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
