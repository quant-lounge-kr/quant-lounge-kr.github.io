/* 퀵플렉스 정산 · 오프라인 캐시
   인터넷이 없어도 홈 화면 앱이 열리도록 마지막으로 받은 화면을 보관해요.
   인터넷이 되면 항상 최신 화면을 먼저 받아 와요 (업데이트가 늦어지지 않게).
   퀵플렉스 페이지와 아이콘만 다루고, 다른 페이지·서버 요청은 건드리지 않아요. */
var CACHE='qf-offline-v1';
var PAGE='quickflex.html';
var ICONS=['quickflex-icon.png?v=2','quickflex-icon-512.png?v=2'];
var WAIT_MS=3500;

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
  }).then(function(){ return self.clients.claim(); }));
});

function cachedPage(){
  return caches.open(CACHE).then(function(c){ return c.match(PAGE); });
}
function pageFirstNetwork(req){
  var net=fetch(req).then(function(res){
    if(res&&res.ok&&res.type==='basic'){
      var copy=res.clone();
      caches.open(CACHE).then(function(c){ return c.put(PAGE,copy); }).catch(function(){});
    }
    return res;
  });
  return new Promise(function(resolve){
    var settled=false;
    function give(r){ if(!settled&&r){ settled=true; resolve(r); return true; } return false; }
    /* 인터넷이 느리면 잠깐 기다렸다가 보관해 둔 화면으로 */
    var t=setTimeout(function(){ cachedPage().then(function(r){ give(r); }); },WAIT_MS);
    net.then(function(r){ clearTimeout(t); give(r); },function(){
      clearTimeout(t);
      cachedPage().then(function(r){
        if(!give(r)) give(new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font-family:-apple-system,sans-serif;background:#0b0f17;color:#e6edf3;padding:40px 24px;line-height:1.6"><h2>인터넷이 연결되지 않았어요</h2><p>연결된 뒤 다시 열어 주세요. 한 번 열린 뒤부터는 인터넷이 없어도 열려요.</p></body>',{status:503,headers:{'Content-Type':'text/html; charset=utf-8'}}));
      });
    });
  });
}

self.addEventListener('fetch',function(e){
  var req=e.request;
  if(req.method!=='GET') return;
  var url;
  try{ url=new URL(req.url); }catch(err){ return; }
  if(url.origin!==self.location.origin) return;
  if(req.mode==='navigate'&&/\/quickflex\.html$/.test(url.pathname)){
    e.respondWith(pageFirstNetwork(req));
    return;
  }
  if(/\/quickflex-icon(-512)?\.png$/.test(url.pathname)){
    e.respondWith(caches.open(CACHE).then(function(c){
      return c.match(req,{ignoreSearch:true}).then(function(r){ return r||fetch(req); });
    }));
  }
});
