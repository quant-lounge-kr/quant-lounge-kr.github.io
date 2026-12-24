// 입구: /coin/* 만 코인 라운지(coin.js)가 맡고, 나머지는 전부 오토봇(worker.js)으로 그대로 넘긴다
import bot from "./worker.js";
import coin, { Watch } from "./coin.js";

// 이 클래스는 배포된 뒤에는 지우면 안 된다(지우면 배포가 실패한다). 코인 라운지를 끄려면 COIN 만 false 로 바꾼다
export { Watch };
const COIN = true;

export default {
  fetch(request, env, ctx) {
    if (COIN && new URL(request.url).pathname.startsWith("/coin/")) return coin.fetch(request, env);
    return bot.fetch(request, env, ctx);
  },
  async scheduled(event, env, ctx) {
    // 5분마다 알림 감시가 살아 있는지 확인. 실패해도 오토봇에는 영향이 없다
    if (COIN && new Date(event.scheduledTime).getUTCMinutes() % 5 === 0) ctx.waitUntil(coin.scheduled(event, env).catch((e) => console.warn("coin", String(e))));
    return bot.scheduled(event, env, ctx);
  },
};
