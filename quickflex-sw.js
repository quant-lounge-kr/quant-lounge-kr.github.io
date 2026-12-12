/* 퀵플렉스 정산 · 오프라인 캐시 (v2026.12.12-37: 열 때마다 인터넷에서 최신 화면을 먼저 받고, 2.5초 안에 못 받으면 저장본)
   v2026.12.12-4 · 도우미 파일 v2026.12.12-16 (아래 옛 설명)
   두 번째부터는 이 폰에 저장해 둔 화면으로 바로 열어요 (인터넷을 기다리지 않음).
   그동안 뒤에서 최신 화면을 받아 저장해 두고, 새 버전이면 앱 안의 '업데이트' 알림이 떠요.
   알림의 업데이트 버튼(?v=…)으로 열 때는 인터넷에서 최신 화면을 먼저 받아 와요.
   퀵플렉스 페이지와 아이콘, 도우미 캐릭터 파일(quickflex-helper.js/.css)만 다루고, 다른 페이지·서버 요청은 건드리지 않아요. */
var SW_VER='2026.12.12-38';
var CACHE='qf-offline-v3';
var PAGE='quickflex.html';
var ICONS=['quickflex-icon.png?v=2','quickflex-icon-512.png?v=2'];
var WAIT_MS=3500;
var OPEN_WAIT_MS=2500;   /* v-37: 평소 열 때도 최신 화면을 먼저 기다리는 시간 */

self.addEventListener('install',function(e){
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function(c){
    return Promise.all([PAGE].concat(ICONS).map(function(u){
      return fetch(new Request(u,{cache:'reload'})).then(function(r){ if(r&&r.ok) return c.put(u,r); }).catch(function(){});
    }));
  }));
});

self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.filter(function(k){ return k.indexOf('qf-offline-')===0&&k!==CACHE; }).map(function(k){ return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }).then(function(){
    /* v-38 · 새 서비스워커가 켜지면, 옛 저장 화면으로 열려 있던 퀵플렉스 창을 한 번 최신 화면으로 다시 연다
       (아이폰 홈 화면 앱이 옛 버전에 머물러 업데이트 알림도 못 받는 경우를 서버 쪽에서 풀기 위함 · 버전마다 1번) */
    return self.clients.matchAll({type:'window'}).then(function(cs){
      return Promise.all(cs.map(function(c){
        try{
          var u=new URL(c.url);
          if(!/\/quickflex\.html$/.test(u.pathname)||!c.navigate) return null;
          u.searchParams.set('v',SW_VER);
          return c.navigate(u.toString()).catch(function(){});
        }catch(err){ return null; }
      }));
    });
  }).catch(function(){}));
});

function cachedPage(){
  return caches.open(CACHE).then(function(c){ return c.match(PAGE); });
}
function offlinePage(){
  return new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font-family:-apple-system,sans-serif;background:#0b0f17;color:#e6edf3;padding:40px 24px;line-height:1.6"><h2>인터넷이 연결되지 않았어요</h2><p>연결된 뒤 다시 열어 주세요. 한 번 열린 뒤부터는 인터넷이 없어도 열려요.</p></body>',{status:503,headers:{'Content-Type':'text/html; charset=utf-8'}});
}
/* 인터넷에서 받은 화면을 저장 (정상 응답만) */
function fetchAndStore(req){
  return fetch(req).then(function(res){
    if(res&&res.ok&&res.type==='basic'){
      var copy=res.clone();
      return caches.open(CACHE).then(function(c){ return c.put(PAGE,copy); }).catch(function(){}).then(function(){ return res; });
    }
    return res;
  });
}
/* 업데이트 버튼으로 열 때: 인터넷 먼저, 느리면 저장본 */
function pageFirstNetwork(req){
  var net=fetchAndStore(req);
  return new Promise(function(resolve){
    var settled=false;
    function give(r){ if(!settled&&r){ settled=true; resolve(r); return true; } return false; }
    var t=setTimeout(function(){ cachedPage().then(function(r){ give(r); }); },WAIT_MS);
    net.then(function(r){ clearTimeout(t); give(r); },function(){
      clearTimeout(t);
      cachedPage().then(function(r){ if(!give(r)) give(offlinePage()); });
    });
  });
}
/* v-37 · 평소: 인터넷 먼저(2.5초), 늦거나 안 되면 저장본. 아이폰 홈 화면 앱이 한 버전 뒤에 머무르지 않게. */
function pageNetworkSoon(req){
  var net=fetchAndStore(new Request(req.url,{cache:'no-cache',credentials:'same-origin'}));
  return new Promise(function(resolve){
    var settled=false;
    function give(r){ if(!settled&&r){ settled=true; resolve(r); return true; } return false; }
    var t=setTimeout(function(){ cachedPage().then(function(r){ give(r); }); },OPEN_WAIT_MS);
    net.then(function(r){ clearTimeout(t); if(r&&r.ok) give(r); else cachedPage().then(function(c){ if(!give(c)) give(r); }); },function(){
      clearTimeout(t);
      cachedPage().then(function(r){ if(!give(r)) give(offlinePage()); });
    });
  });
}
/* (v-4 방식, 지금은 안 씀) 저장본으로 바로 열고, 뒤에서 최신 화면을 받아 저장 */
function pageFromCache(e){
  var req=e.request;
  var fresh=fetchAndStore(new Request(req.url,{cache:'no-cache',credentials:'same-origin'}));
  e.waitUntil(fresh.catch(function(){}));
  return cachedPage().then(function(r){
    if(r) return r;
    return fresh.catch(function(){ return offlinePage(); });
  });
}

self.addEventListener('fetch',function(e){
  var req=e.request;
  if(req.method!=='GET') return;
  var url;
  try{ url=new URL(req.url); }catch(err){ return; }
  if(url.origin!==self.location.origin) return;
  if(req.mode==='navigate'&&/\/quickflex\.html$/.test(url.pathname)){
    if(url.searchParams.has('v')) e.respondWith(pageFirstNetwork(req));
    else e.respondWith(pageNetworkSoon(req));
    return;
  }
  /* 🚚 택배기사 키우기 (v2026.12.12-15): 라운지에서 처음 열 때 받아 두고, 그다음부터는 인터넷 없이도 열려요 (버전마다 1번씩 새로 받음)
     📦 도우미 캐릭터 (v2026.12.12-16): quickflex-helper.js/.css도 같은 방식 (버전 주소 그대로 저장, 새 버전 받으면 옛 것 지움) */
  if(/\/quickflex-(courier-game\.js|helper\.(js|css))$/.test(url.pathname)){
    e.respondWith(caches.open(CACHE).then(function(c){
      return c.match(req).then(function(hit){
        if(hit) return hit;
        return fetch(req).then(function(res){
          if(res&&res.ok&&res.type==='basic'){
            var cp=res.clone();
            e.waitUntil(c.keys().then(function(ks){
              return Promise.all(ks.filter(function(k){ try{ var u=new URL(k.url); return u.pathname===url.pathname&&k.url!==req.url; }catch(x){ return false; } }).map(function(k){ return c.delete(k); }));
            }).then(function(){ return c.put(req,cp); }).catch(function(){}));
          }
          return res;
        });
      });
    }));
    return;
  }
  if(/\/quickflex-icon(-512)?\.png$/.test(url.pathname)){
    e.respondWith(caches.open(CACHE).then(function(c){
      return c.match(req,{ignoreSearch:true}).then(function(r){ return r||fetch(req); });
    }));
  }
});
