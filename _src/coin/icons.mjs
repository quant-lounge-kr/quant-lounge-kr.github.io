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
for (const e of ["upbit", "bithumb", "binance", "bybit", "coinbase"])
  writeFileSync(join(out, `ex-${e}.svg`), svg(join(pkg, `dist/svgs/exchanges/background/${e}.svg.js`)));
writeFileSync(list, JSON.stringify(have));
console.log("icons", have.length);
