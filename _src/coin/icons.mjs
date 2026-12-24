// symbols.txt 에 적힌 코인의 아이콘만 골라 ../../coin/icons 로 복사하고 목록(icons.json)을 만든다
// 사용: node icons.mjs <@web3icons/core 경로> <icons.json 저장 위치>
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const [pkg, list] = process.argv.slice(2);
const out = join(here, "../../coin/icons");
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const svg = (f) => readFileSync(f, "utf8").match(/<svg[\s\S]*<\/svg>/)[0];
const have = [];
for (const s of readFileSync(join(here, "symbols.txt"), "utf8").split(/\s+/).filter(Boolean)) {
  const f = join(pkg, `dist/svgs/tokens/background/${s}.svg.js`);
  if (!/^[A-Z0-9]+$/.test(s) || !existsSync(f)) continue;
  const x = svg(f);
  if (x.length > 9000) continue;
  writeFileSync(join(out, s + ".svg"), x);
  have.push(s);
}
for (const e of ["upbit", "bithumb", "binance", "bybit", "coinbase", "okx", "kucoin", "gate-io", "bitget"])
  writeFileSync(join(out, `ex-${e.replace("-io", "")}.svg`), svg(join(pkg, `dist/svgs/exchanges/background/${e}.svg.js`)));
// 아이콘 모음에 없는 거래소는 대표 색과 머리글자로
for (const [e, t, bg] of [["coinone", "C", "#0a5cff"], ["digitalx", "X", "#ff5a00"], ["bitfinex", "Bf", "#03a383"], ["htx", "H", "#0b1f8f"], ["mexc", "M", "#1972e2"]])
  writeFileSync(join(out, `ex-${e}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="${bg}" d="M0 0h24v24H0z"/><text x="12" y="16.8" text-anchor="middle" font-family="-apple-system,Arial,sans-serif" font-weight="700" font-size="${t.length > 1 ? 11 : 13.5}" fill="#fff">${t}</text></svg>`);
writeFileSync(list, JSON.stringify(have));
console.log("icons", have.length);
