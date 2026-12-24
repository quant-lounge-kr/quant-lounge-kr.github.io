// 아이콘과 공유 그림 → dawn/icon-*.png, og.png (render.sh, build.sh 다음에)
const { chromium } = require("playwright"), fs = require("fs"), path = require("path"), D = path.join(__dirname, "../../../dawn/");
const b64 = (f, t) => `data:${t};base64,` + fs.readFileSync(D + f).toString("base64"), im = (n) => b64(`img/${n}.webp`, "image/webp");
const st = `<style>@font-face{font-family:B;src:url(${b64("bagel.woff2", "font/woff2")})}*{margin:0;box-sizing:border-box}body{font-family:B;width:100vw;height:100vh;overflow:hidden;position:relative;background:linear-gradient(#4336b8,#8a63d8 35%,#ff9f7a 75%,#ffd9a0)}img{position:absolute}.c{color:#fff;-webkit-text-stroke:26px #2a2350;paint-order:stroke fill;filter:drop-shadow(0 11px 0 #ff6b4a);line-height:1.02}</style>`;
(async () => {
  const b = await chromium.launch(), shot = async (w, h, html, out) => { const p = await b.newPage({ viewport: { width: w, height: h } }); await p.setContent(st + html); await p.waitForTimeout(500); await p.screenshot({ path: D + out }); await p.close(); };
  for (const n of [180, 192, 512]) await shot(n, n, `<div style="position:absolute;width:86vw;height:86vw;left:7vw;top:12vw;border-radius:50%;background:#ffe7b0"></div><img src="${im("me")}" style="width:150vw;left:-26vw;top:-12vw">`, `icon-${n}.png`);
  await shot(1200, 630, `<img src="${im("bg-villa-fall")}" style="width:1060px;right:-90px;bottom:-110px"><img src="${im("sp-cold")}" style="width:1060px;right:-90px;bottom:-110px"><img src="${im("sp-me")}" style="width:1060px;right:-90px;bottom:-110px"><div style="position:absolute;inset:0;background:linear-gradient(90deg,#4336b8 24%,#4336b8d0 36%,#4336b860 50%,transparent 64%)"></div><div style="position:absolute;left:64px;top:62px"><div class="c" style="font-size:172px">두번째</div><div class="c" style="font-size:216px;color:#ffc94d">새벽</div></div><div style="position:absolute;left:70px;bottom:52px;color:#fff;font-size:36px">새벽배송 기사, 1998년으로 돌아가다</div>`, "og.png");
  await b.close();
})();
