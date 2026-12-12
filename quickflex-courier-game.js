/* 🚚 택배기사 키우기 · 퀵플렉스 라운지 방치형 성장 게임 (v1 · 2026.12.12)
   - 퀵플렉스 본문(quickflex.html)의 mgDefine('courier')가 라운지에서 열 때만 이 파일을 불러와요.
   - 저장: localStorage 'qf_courier_v1' (본문이 계정 동기화 묶음 data.courier로 실어 보내고, 기기끼리 항목별로 합쳐요).
   - 움직임: 인트로·승급·피크 타임 같은 큰 연출은 Anime.js, 버튼·탭·화면 전환은 Motion (CDN이 막히면 CSS만).
   - 게임 안 돈(정산금)·별점·명성은 퀵플렉스 EXP와 따로예요. 실제 돈이 아니에요. */
(function(){
'use strict';
var KEY='qf_courier_v1', SNDKEY='qf_courier_snd', VER=1;
var API=null, ROOT=null, S=null, LIB={anime:null,motion:null};
var T={on:false,timer:0,last:0,wall:0,saveAt:0,touchAt:0,tab:'eq',qty:1,rush:0,rushAt:0,peakUntil:0,
  buffs:{cps:null,tap:null},call:null,callNext:0,tapTimes:[],autoAcc:0,cache:null,listAt:0,fx:0,introDone:false,
  shown:{money:-1,cps:-1,tap:-1},bumpAt:0,modalQ:[],modalOpen:false,earnMs:0,tipN:0,achAt:0,rank:-1,listH:'',hold:0,awayV:0};

/* ---------------- 데이터 ---------------- */
var EQUIP=[
  {ic:'🧤',n:'목장갑',d:'손에 착 감겨서 상자가 안 미끄러져요',c0:15,g:1.17,a:1},
  {ic:'👟',n:'쿠션 운동화',d:'계단 오르내리기가 가벼워져요',c0:250,g:1.17,a:5},
  {ic:'🛒',n:'접이식 핸드카트',d:'한 번에 여러 상자를 끌어요',c0:5000,g:1.18,a:30},
  {ic:'📟',n:'스마트 스캐너',d:'송장 찍는 시간이 반으로',c0:1e5,g:1.18,a:180},
  {ic:'🗺️',n:'경로 최적화 앱',d:'헛걸음 없는 동선',c0:2.5e6,g:1.19,a:1100},
  {ic:'💪',n:'아이언 손목보호대',d:'무거운 생수 박스도 거뜬',c0:7e7,g:1.19,a:7000},
  {ic:'🦺',n:'파워 어시스트 슈트',d:'허리 부담 0, 속도 2배',c0:2e9,g:1.2,a:45000},
  {ic:'🕶️',n:'AR 배송 안경',d:'동·호수가 눈앞에 떠요',c0:6e10,g:1.2,a:3e5}
];
var HELP=[
  {ic:'🧒',n:'이웃집 알바생',d:'방학 동안 분류를 도와줘요',c0:50,g:1.15,r:0.8},
  {ic:'👮',n:'단골 경비원 아저씨',d:'부재중 택배를 맡아 줘요',c0:600,g:1.15,r:6},
  {ic:'🧑',n:'신입 기사',d:'열정 하나는 최고',c0:7500,g:1.15,r:45},
  {ic:'🧔',n:'베테랑 기사',d:'골목 지도가 머릿속에',c0:1e5,g:1.15,r:360},
  {ic:'🤖',n:'분류 도우미 로봇',d:'새벽 분류를 대신해요',c0:1.4e6,g:1.15,r:2800},
  {ic:'😎',n:'배송 팀장',d:'구역 배분의 달인',c0:2e7,g:1.15,r:22000},
  {ic:'👔',n:'지역 지점장',d:'동네 물량을 통째로',c0:3.3e8,g:1.15,r:180000},
  {ic:'🚐',n:'자율주행 밴',d:'밤새 혼자 달려요',c0:5.1e9,g:1.15,r:1.5e6},
  {ic:'🛸',n:'물류 드론 편대',d:'옥상에서 옥상으로',c0:8.5e10,g:1.15,r:1.3e7},
  {ic:'🚀',n:'우주 택배선',d:'궤도 위 택배 허브',c0:1.5e12,g:1.15,r:1.1e8},
  {ic:'🌀',n:'순간이동 게이트',d:'보내는 순간 도착',c0:3e13,g:1.15,r:1e9}
];
var MS=[25,50,100,150,200,300,400,500,600,700,800,900,1000];
var VEH=[
  {ic:'🚶',n:'두 발 배송',c:0,x:1,sc:0},
  {ic:'🚲',n:'중고 자전거',c:1000,x:1.5,sc:0},
  {ic:'🛵',n:'전동 스쿠터',c:5e4,x:1.5,sc:1},
  {ic:'🚙',n:'중고 경차',c:3e6,x:2,sc:1},
  {ic:'🚚',n:'1톤 탑차',c:3e8,x:2,sc:2},
  {ic:'🚛',n:'윙바디 트럭',c:5e10,x:2,sc:2},
  {ic:'🏬',n:'개인 물류창고',c:1e13,x:2.5,sc:3},
  {ic:'🏭',n:'스마트 물류센터',c:5e15,x:2.5,sc:3},
  {ic:'🛰️',n:'위성 배송망',c:5e18,x:3,sc:4},
  {ic:'🪐',n:'행성 간 택배',c:1e22,x:3,sc:4}
];
var RANKS=[
  {t:0,n:'수습 기사'},{t:1e4,n:'신입 기사'},{t:1e6,n:'일반 기사'},{t:1e8,n:'숙련 기사'},
  {t:1e10,n:'베테랑 기사'},{t:1e12,n:'에이스 기사'},{t:1e14,n:'구역 1등'},{t:1e16,n:'전국구 기사'},
  {t:1e18,n:'물류왕'},{t:1e20,n:'택배의 신'},{t:1e24,n:'우주 택배 전설'}
];
var PERKS=[
  {id:'boost',ic:'💰',n:'단가 협상',d:'모든 수익 +10%',max:999,cost:function(l){ return Math.round(12*Math.pow(1.32,l)); }},
  {id:'auto',ic:'👆',n:'손가락 알바',d:'1초마다 자동 배송 +1번',max:10,cost:function(l){ return 8+l*6; }},
  {id:'off',ic:'🌙',n:'야간 근무',d:'자리 비움 수익 최대 시간 +1시간',max:10,cost:function(l){ return 5+l*5; }},
  {id:'offr',ic:'🛌',n:'숙면 보너스',d:'자리 비움 수익 효율 +10%',max:5,cost:function(l){ return 10+l*10; }},
  {id:'call',ic:'📞',n:'콜 단골',d:'급한 콜이 10% 더 자주 와요',max:5,cost:function(l){ return 12+l*8; }},
  {id:'peak',ic:'⚡',n:'체력 단련',d:'피크 타임 +3초',max:5,cost:function(l){ return 10+l*8; }},
  {id:'start',ic:'🎒',n:'창업 자금',d:'새 출발할 때 차량 한 단계 더 갖고 시작',max:3,cost:function(l){ return [30,80,200][l]||999; }}
];
var ACH=[
  {id:'t1',n:'첫 배송 100번',ic:'👆',k:'taps',v:100,s:1},{id:'t2',n:'손가락 단련 1,000번',ic:'👆',k:'taps',v:1000,s:2},
  {id:'t3',n:'톡톡 장인 1만 번',ic:'👆',k:'taps',v:1e4,s:3},{id:'t4',n:'전설의 엄지 10만 번',ic:'👆',k:'taps',v:1e5,s:5},
  {id:'e1',n:'첫 정산 1만 원',ic:'💵',k:'earnAll',v:1e4,s:1},{id:'e2',n:'억대 기사',ic:'💵',k:'earnAll',v:1e8,s:2},
  {id:'e3',n:'조 단위 정산',ic:'💵',k:'earnAll',v:1e12,s:3},{id:'e4',n:'경 단위 물류 제국',ic:'💵',k:'earnAll',v:1e16,s:5},
  {id:'e5',n:'해 단위의 신화',ic:'💵',k:'earnAll',v:1e20,s:8},
  {id:'h1',n:'첫 직원 10명',ic:'🧑‍🤝‍🧑',k:'hire',v:10,s:1},{id:'h2',n:'직원 100명',ic:'🧑‍🤝‍🧑',k:'hire',v:100,s:2},
  {id:'h3',n:'직원 500명',ic:'🧑‍🤝‍🧑',k:'hire',v:500,s:3},{id:'h4',n:'직원 2,000명',ic:'🧑‍🤝‍🧑',k:'hire',v:2000,s:5},
  {id:'v1',n:'스쿠터 개통',ic:'🛵',k:'veh',v:2,s:1},{id:'v2',n:'탑차 사장님',ic:'🚚',k:'veh',v:4,s:2},
  {id:'v3',n:'창고 주인',ic:'🏬',k:'veh',v:6,s:3},{id:'v4',n:'위성까지',ic:'🛰️',k:'veh',v:8,s:5},
  {id:'c1',n:'첫 급한 콜',ic:'📞',k:'calls',v:1,s:1},{id:'c2',n:'콜 10번',ic:'📞',k:'calls',v:10,s:2},
  {id:'c3',n:'콜 100번',ic:'📞',k:'calls',v:100,s:4},
  {id:'p1',n:'첫 피크 타임',ic:'⚡',k:'peaks',v:1,s:1},{id:'p2',n:'피크 타임 25번',ic:'⚡',k:'peaks',v:25,s:3},
  {id:'r1',n:'첫 새 출발',ic:'🌅',k:'rb',v:1,s:3},{id:'r2',n:'새 출발 5번',ic:'🌅',k:'rb',v:5,s:5},
  {id:'r3',n:'새 출발 15번',ic:'🌅',k:'rb',v:15,s:8},
  {id:'d1',n:'3일 출근',ic:'📅',k:'days',v:3,s:2},{id:'d2',n:'7일 출근',ic:'📅',k:'days',v:7,s:3},
  {id:'d3',n:'30일 출근',ic:'📅',k:'days',v:30,s:8}
];
var ATT=[1,1,2,2,3,3,5];

/* ---------------- 숫자 ---------------- */
var U=['','만','억','조','경','해','자','양','구','간','정','재','극'];
function floorTo(v,d){ var p=Math.pow(10,d); return Math.floor(v*p+1e-9)/p; }
function fmt(n){
  n=Number(n)||0;
  if(!isFinite(n)) return '∞';
  if(n<0) return '-'+fmt(-n);
  if(n<1e4){ if(n<100&&n%1) return String(floorTo(n,1)); return Math.floor(n).toLocaleString('ko-KR'); }
  var e=Math.floor(Math.log10(n)/4);
  if(e>=U.length) return n.toExponential(2);
  var v=n/Math.pow(10,e*4);
  if(v>=1e4){ e++; v/=1e4; if(e>=U.length) return n.toExponential(2); }
  var s=v>=1000?Math.floor(v).toLocaleString('ko-KR'):(v>=100?String(Math.floor(v)):(v>=10?floorTo(v,1).toFixed(1):floorTo(v,2).toFixed(2)));
  s=s.replace(/\.0+$/,'').replace(/(\.\d*[1-9])0+$/,'$1');
  return s+U[e];
}
function won(n){ return fmt(n)+'원'; }
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function kstDay(t){ var d=new Date((t||Date.now())+9*3600e3); return d.getUTCFullYear()+'-'+('0'+(d.getUTCMonth()+1)).slice(-2)+'-'+('0'+d.getUTCDate()).slice(-2); }
function dayDiff(a,b){ return Math.round((Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/864e5); }
function hms(sec){ sec=Math.max(0,Math.floor(sec)); var h=Math.floor(sec/3600), m=Math.floor(sec%3600/60), s=sec%60; return h?(h+'시간 '+(m?m+'분':'')):(m?(m+'분 '+(s?s+'초':'')):(s+'초')); }

/* ---------------- 저장 ---------------- */
function fresh(){
  var now=Date.now();
  return {v:VER,at:now,seen:now,rb:0,m:0,fame:0,star:0,eq:[],hp:[],veh:0,perk:{},ach:{},
    st:{taps:0,earnAll:0,earnRun:0,calls:0,peaks:0,buys:0,play:0,bestCps:0,days:0,hire:0},
    day:null,intro:0};
}
function norm(o){
  var f=fresh(), k;
  if(!o||typeof o!=='object') return f;
  var r={v:VER,at:Number(o.at)||f.at,seen:Number(o.seen)||Number(o.at)||f.seen,rb:Math.max(0,Math.floor(Number(o.rb)||0)),
    m:Math.max(0,Number(o.m)||0),fame:Math.max(0,Math.floor(Number(o.fame)||0)),star:Math.max(0,Math.floor(Number(o.star)||0)),
    eq:[],hp:[],veh:Math.min(VEH.length-1,Math.max(0,Math.floor(Number(o.veh)||0))),perk:{},ach:{},st:{},day:null,intro:Number(o.intro)||0};
  var i;
  for(i=0;i<EQUIP.length;i++) r.eq.push(Math.max(0,Math.floor(Number(o.eq&&o.eq[i])||0)));
  for(i=0;i<HELP.length;i++) r.hp.push(Math.max(0,Math.floor(Number(o.hp&&o.hp[i])||0)));
  for(i=0;i<PERKS.length;i++){ k=PERKS[i].id; r.perk[k]=Math.min(PERKS[i].max,Math.max(0,Math.floor(Number(o.perk&&o.perk[k])||0))); }
  if(o.ach&&typeof o.ach==='object') for(k in o.ach){ if(Object.prototype.hasOwnProperty.call(o.ach,k)&&Number(o.ach[k])>0) r.ach[k]=Number(o.ach[k]); }
  for(k in f.st) r.st[k]=Math.max(0,Number(o.st&&o.st[k])||0);
  if(o.day&&typeof o.day==='object'&&/^\d{4}-\d\d-\d\d$/.test(String(o.day.d||''))){
    r.day={d:String(o.day.d),streak:Math.max(1,Math.floor(Number(o.day.streak)||1)),att:o.day.att?1:0,bonus:o.day.bonus?1:0,ms:[]};
    if(Array.isArray(o.day.ms)) o.day.ms.slice(0,3).forEach(function(m){
      if(m&&typeof m==='object') r.day.ms.push({k:String(m.k||''),goal:Math.max(1,Number(m.goal)||1),p:Math.max(0,Number(m.p)||0),c:m.c?1:0});
    });
  }
  return r;
}
function load(){ var o=null; try{ o=JSON.parse(localStorage.getItem(KEY)||'null'); }catch(e){} return norm(o); }
function save(){
  if(!S) return;
  S.at=Date.now();
  try{ localStorage.setItem(KEY,JSON.stringify(S)); }catch(e){}
  T.saveAt=Date.now();
}
function touch(force){
  var now=Date.now();
  if(!force&&now-T.touchAt<90000) return;
  T.touchAt=now;
  save();
  try{ if(API&&API.touch) API.touch(); }catch(e){}
}

/* ---------------- 계산 ---------------- */
function costAt(c0,g,lv){ return c0*Math.pow(g,lv); }
function costN(c0,g,lv,n){ return n<=0?0:c0*Math.pow(g,lv)*(Math.pow(g,n)-1)/(g-1); }
function maxN(c0,g,lv,money){ var b=c0*Math.pow(g,lv); if(money<b) return 0; return Math.max(1,Math.floor(Math.log(money*(g-1)/b+1)/Math.log(g)+1e-9)); }
function msCount(lv){ var n=0; for(var i=0;i<MS.length;i++){ if(lv>=MS[i]) n++; else break; } if(lv>=1000) n+=Math.floor((lv-1000)/100); return n; }
function msNext(lv){ for(var i=0;i<MS.length;i++){ if(lv<MS[i]) return MS[i]; } return Math.floor(lv/100)*100+100; }
function vehMult(){ var x=1; for(var i=1;i<=S.veh;i++) x*=VEH[i].x; return x; }
function achN(){ var n=0; for(var k in S.ach) n++; return n; }
function globalMult(){ return vehMult()*(1+0.05*S.fame)*(1+0.02*achN())*(1+0.1*(S.perk.boost||0)); }
function peakOn(){ return Date.now()<T.peakUntil; }
function buffX(k){ var b=T.buffs[k]; if(b&&Date.now()<b.until) return b.x; T.buffs[k]=null; return 1; }
function helperRate(i){ var lv=S.hp[i]||0; return lv?HELP[i].r*lv*Math.pow(2,msCount(lv)):0; }
function calc(){
  var gm=globalMult(), base=0, i, tap=1;
  for(i=0;i<HELP.length;i++) base+=helperRate(i);
  for(i=0;i<EQUIP.length;i++){ var lv=S.eq[i]||0; if(lv) tap+=EQUIP[i].a*lv*Math.pow(2,msCount(lv)); }
  var cps=base*gm;
  T.cache={cps:cps,tap:tap*gm+cps*0.03,gm:gm};
  if(cps>S.st.bestCps) S.st.bestCps=cps;
  return T.cache;
}
function C(){ return T.cache||calc(); }
function cpsNow(){ return C().cps*buffX('cps')*(peakOn()?2:1); }
function tapNow(){ return C().tap*buffX('tap')*(peakOn()?5:1); }
function rankOf(e){ var r=0; for(var i=0;i<RANKS.length;i++){ if(e>=RANKS[i].t) r=i; } return r; }
function fameGain(){ var e=S.st.earnRun; if(e<1e9) return 0; return Math.floor(Math.sqrt(e/1e9)*3); }
function canRebirth(){ return S.veh>=5||S.st.earnRun>=1e10; }

function earn(v,fromTap){
  if(!(v>0)) return;
  S.m+=v; S.st.earnAll+=v; S.st.earnRun+=v;
  msProg('earn',v);
  var r=rankOf(S.st.earnAll);
  if(r>T.rank){ var old=T.rank; T.rank=r; if(old>=0) rankUp(r); }
}

/* ---------------- 하루 · 출근 · 미션 ---------------- */
function rnd(seed){ var x=Math.sin(seed)*10000; return x-Math.floor(x); }
function genMissions(day){
  var seed=0, i; for(i=0;i<day.length;i++) seed=seed*31+day.charCodeAt(i);
  var cps=Math.max(1,C().cps), tap=C().tap;
  var pool=[
    {k:'tap',goal:[200,300,400][Math.floor(rnd(seed+1)*3)]},
    {k:'buy',goal:[10,15,20][Math.floor(rnd(seed+2)*3)]},
    {k:'call',goal:[2,3][Math.floor(rnd(seed+3)*2)]},
    {k:'peak',goal:[1,2][Math.floor(rnd(seed+4)*2)]},
    {k:'earn',goal:Math.max(5000,Math.round(Math.max(cps*900,tap*400)))}
  ];
  for(i=pool.length-1;i>0;i--){ var j=Math.floor(rnd(seed+10+i)*(i+1)); var t=pool[i]; pool[i]=pool[j]; pool[j]=t; }
  return pool.slice(0,3).map(function(m){ return {k:m.k,goal:m.goal,p:0,c:0}; });
}
function msLabel(m){
  return {tap:'상자 '+fmt(m.goal)+'번 배송',buy:'업그레이드 '+m.goal+'번 사기',call:'급한 콜 '+m.goal+'번 받기',
    peak:'피크 타임 '+m.goal+'번',earn:'정산금 '+won(m.goal)+' 벌기'}[m.k]||m.k;
}
function msProg(k,v){
  if(!S.day||!S.day.ms) return;
  var ch=false;
  S.day.ms.forEach(function(m){ if(m.k===k&&m.p<m.goal){ m.p=Math.min(m.goal,m.p+(v||1)); ch=true; if(m.p>=m.goal){ T.msDone=true; } } });
  if(ch&&k!=='earn') T.msDirty=true;
  if(ch&&k==='earn'&&Date.now()-T.earnMs>800){ T.earnMs=Date.now(); T.msDirty=true; }
}
function checkDay(){
  var d=kstDay();
  if(S.day&&S.day.d===d) return false;
  var streak=1;
  if(S.day&&dayDiff(S.day.d,d)===1) streak=S.day.streak+1;
  S.day={d:d,streak:streak,att:0,bonus:0,ms:genMissions(d)};
  S.st.days+=1;
  save();
  return true;
}

/* ---------------- 효과 · 소리 ---------------- */
function reduced(){ try{ return API&&API.reduced?!!API.reduced():false; }catch(e){ return false; } }
function mo(el,kf,opt){ if(!el||reduced()||!LIB.motion) return false; try{ LIB.motion.animate(el,kf,opt||{type:'spring',stiffness:520,damping:26}); return true; }catch(e){ return false; } }
function an(el,props){ if(!el||reduced()||!LIB.anime) return false; try{ LIB.anime.animate(el,props); return true; }catch(e){ return false; } }
function stg(ms,o){ try{ if(LIB.anime&&LIB.anime.stagger) return LIB.anime.stagger(ms,o); }catch(e){} return function(el,i){ return i*ms; }; }
function cssPop(el,cls){ if(!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
function $(s){ return ROOT?ROOT.querySelector(s):null; }
function $$(s){ return ROOT?Array.prototype.slice.call(ROOT.querySelectorAll(s)):[]; }
var AC=null;
function sndOn(){ try{ return localStorage.getItem(SNDKEY)!=='0'; }catch(e){ return true; } }
function beep(f,d,type,vol,delay){
  if(!sndOn()) return;
  try{
    if(!AC){ var Ctx=window.AudioContext||window.webkitAudioContext; if(!Ctx) return; AC=new Ctx(); }
    if(AC.state==='suspended') AC.resume();
    var t=AC.currentTime+(delay||0), o=AC.createOscillator(), g=AC.createGain();
    o.type=type||'sine'; o.frequency.setValueAtTime(f,t);
    g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(vol||0.05,t+0.01); g.gain.exponentialRampToValueAtTime(0.0001,t+d);
    o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t+d+0.02);
  }catch(e){}
}
function sTap(){ beep(660+Math.random()*120,0.07,'triangle',0.03); }
function sBuy(){ beep(880,0.08,'square',0.025); beep(1320,0.1,'square',0.02,0.06); }
function sWin(){ [523,659,784,1047].forEach(function(f,i){ beep(f,0.18,'triangle',0.05,i*0.08); }); }

function floatText(x,y,txt,cls){
  var fx=$('#cgFx'); if(!fx) return;
  if(T.fx>14) return;
  var s=document.createElement('span');
  s.className='cg-ft'+(cls?' '+cls:''); s.textContent=txt;
  s.style.left=x+'px'; s.style.top=y+'px';
  fx.appendChild(s); T.fx++;
  setTimeout(function(){ if(s.parentNode) s.parentNode.removeChild(s); T.fx--; },900);
}
function burst(x,y,n,chars){
  var fx=$('#cgFx'); if(!fx||reduced()) return;
  var parts=[], i;
  chars=chars||['📦','✨','💵'];
  for(i=0;i<n;i++){
    var p=document.createElement('i'); p.className='cg-pt'; p.textContent=chars[i%chars.length];
    p.style.left=x+'px'; p.style.top=y+'px'; fx.appendChild(p); parts.push(p);
  }
  var done=function(){ parts.forEach(function(p){ if(p.parentNode) p.parentNode.removeChild(p); }); };
  if(LIB.anime){
    parts.forEach(function(p){
      var a=Math.random()*Math.PI*2, r=50+Math.random()*90;
      an(p,{translateX:[0,Math.cos(a)*r],translateY:[0,Math.sin(a)*r-40],scale:[0.4,1.2,0.6],opacity:[1,1,0],rotate:[0,(Math.random()-.5)*360],duration:900+Math.random()*400,ease:'outExpo'});
    });
    setTimeout(done,1400);
  }else{
    parts.forEach(function(p){ var a=Math.random()*Math.PI*2, r=40+Math.random()*70; p.style.setProperty('--dx',Math.cos(a)*r+'px'); p.style.setProperty('--dy',(Math.sin(a)*r-40)+'px'); p.classList.add('css'); });
    setTimeout(done,1000);
  }
}
function banner(html,cls,ms){
  var b=$('#cgBan'); if(!b) return;
  b.className='cg-ban '+(cls||''); b.innerHTML=html; b.hidden=false;
  if(!an(b,{scale:[0.6,1.08,1],opacity:[0,1],translateY:[-16,0],duration:620,ease:'outBack'})) cssPop(b,'pop');
  clearTimeout(T.banT);
  T.banT=setTimeout(function(){
    if(!an(b,{opacity:[1,0],translateY:[0,-12],duration:380,ease:'inQuad',onComplete:function(){ b.hidden=true; }})) b.hidden=true;
  },ms||1800);
}
function toast(t){ try{ if(API&&API.toast) API.toast(t); }catch(e){} }

/* ---------------- 행동 ---------------- */
function doTap(x,y,auto){
  var now=Date.now();
  if(!auto){
    T.tapTimes.push(now);
    while(T.tapTimes.length&&now-T.tapTimes[0]>1000) T.tapTimes.shift();
    if(T.tapTimes.length>22) return; /* 손가락으로는 불가능한 속도는 세지 않아요 */
  }
  var v=tapNow();
  S.st.taps++;
  T.tipN++;
  var tip=false;
  if(T.tipN>=50){ T.tipN=0; v*=10; tip=true; }
  earn(v,true);
  msProg('tap',1);
  if(!auto){
    T.rushAt=now;
    if(!peakOn()){ T.rush=Math.min(1,T.rush+0.035); if(T.rush>=1) startPeak(); }
    var sc=$('#cgScene');
    if(sc&&x==null){ var r=sc.getBoundingClientRect(); x=r.width/2; y=r.height*0.45; }
    floatText(x,y-10,'+'+fmt(v),tip?'tip':(peakOn()?'pk':''));
    if(tip){ floatText(x,y-40,'단골 팁 ×10!','tip big'); burst(x,y,8,['💵','🪙','✨']); beep(1046,0.15,'triangle',0.05); }
    else sTap();
    var box=$('#cgBox .cg-box-in');
    if(!mo(box,{scale:[0.84,1.08,1],rotate:[0,-6,0]},{duration:0.28})) cssPop($('#cgBox'),'hit');
  }
}
function startPeak(){
  T.peakUntil=Date.now()+(10+3*(S.perk.peak||0))*1000;
  T.rush=1;
  S.st.peaks++; msProg('peak',1);
  var sc=$('#cgScene'); if(sc) sc.classList.add('peak');
  banner('<b>⚡ 피크 타임!</b><i>터치 ×5 · 자동 수익 ×2</i>','pk',1600);
  var r=sc?sc.getBoundingClientRect():{width:300,height:200};
  burst(r.width/2,r.height/2,14,['⚡','📦','✨','💨']);
  sWin();
  T.calcDirty=true;
}
function spawnCall(){
  var sc=$('#cgScene'), b=$('#cgCall'); if(!sc||!b) return;
  T.call={until:Date.now()+9000};
  b.style.left=(12+Math.random()*58)+'%'; b.style.top=(14+Math.random()*44)+'%';
  b.hidden=false;
  if(!an(b,{scale:[0,1.15,1],rotate:[-20,8,0],duration:600,ease:'outBack'})) cssPop(b,'pop');
  beep(988,0.09,'square',0.03); beep(1318,0.12,'square',0.03,0.1);
}
function scheduleCall(){ var f=1-0.1*(S.perk.call||0); T.callNext=Date.now()+(55+Math.random()*60)*1000*f; }
function takeCall(){
  if(!T.call) return;
  T.call=null;
  var b=$('#cgCall'); if(b) b.hidden=true;
  S.st.calls++; msProg('call',1);
  var roll=Math.random(), c=C(), msg='';
  if(roll<0.1){ S.star+=1; msg='<b>⭐ 별점 +1</b><i>고객이 별 다섯 개를 줬어요</i>'; }
  else if(roll<0.45){ var v=Math.max(c.cps*90,c.tap*60,50); earn(v); msg='<b>💵 '+won(v)+'</b><i>급한 콜 수수료</i>'; }
  else if(roll<0.75){ T.buffs.cps={x:3,until:Date.now()+30000}; msg='<b>🚀 새벽 특급 30초</b><i>자동 수익 ×3</i>'; }
  else { T.buffs.tap={x:10,until:Date.now()+15000}; msg='<b>👆 팁 폭탄 15초</b><i>터치 수익 ×10</i>'; }
  banner(msg,'call',2000);
  var sc=$('#cgScene'), r=sc?sc.getBoundingClientRect():{width:300,height:200};
  burst(r.width/2,r.height*0.4,12,['📞','💵','⭐','✨']);
  sWin(); scheduleCall(); checkAch(); save();
}
function buyEq(i,n){
  var e=EQUIP[i], lv=S.eq[i]||0;
  if(n==='max') n=maxN(e.c0,e.g,lv,S.m);
  if(n<1) return false;
  var c=costN(e.c0,e.g,lv,n); if(c>S.m+1e-6) return false;
  S.m-=c; S.eq[i]=lv+n; S.st.buys+=n; msProg('buy',n);
  afterBuy(msCount(lv+n)>msCount(lv)?(e.ic+' '+e.n+' Lv.'+(lv+n)+' · 터치 ×2!'):'');
  return true;
}
function buyHp(i,n){
  var h=HELP[i], lv=S.hp[i]||0;
  if(n==='max') n=maxN(h.c0,h.g,lv,S.m);
  if(n<1) return false;
  var c=costN(h.c0,h.g,lv,n); if(c>S.m+1e-6) return false;
  S.m-=c; S.hp[i]=lv+n; S.st.buys+=n; S.st.hire+=n; msProg('buy',n);
  afterBuy(msCount(lv+n)>msCount(lv)?(h.ic+' '+h.n+' '+(lv+n)+'명 · 수익 ×2!'):'');
  return true;
}
function buyVeh(){
  var nx=S.veh+1; if(nx>=VEH.length) return false;
  var v=VEH[nx]; if(S.m<v.c) return false;
  S.m-=v.c; S.veh=nx; S.st.buys++; msProg('buy',1);
  calc(); paintVeh(true); afterBuy('');
  banner('<b>'+v.ic+' '+esc(v.n)+'</b><i>모든 수익 ×'+v.x+' · 새 무대가 열렸어요</i>','veh',2400);
  return true;
}
function buyPerk(id){
  var p=null, i; for(i=0;i<PERKS.length;i++) if(PERKS[i].id===id) p=PERKS[i];
  if(!p) return false;
  var lv=S.perk[id]||0; if(lv>=p.max) return false;
  var c=p.cost(lv); if(S.star<c) return false;
  S.star-=c; S.perk[id]=lv+1;
  if(id==='call') scheduleCall();
  afterBuy(''); toast(p.ic+' '+p.n+' Lv.'+(lv+1));
  return true;
}
function afterBuy(msg){
  calc(); sBuy(); checkAch();
  if(msg) banner('<b>'+esc(msg)+'</b>','ms',1500);
  T.listAt=0; renderList(true); paintTop(true); save(); touch(true);
}
function rebirth(){
  if(!canRebirth()) return;
  var g=fameGain();
  S.fame+=g; S.rb+=1; S.star+=3;
  S.m=0; S.eq=EQUIP.map(function(){ return 0; }); S.hp=HELP.map(function(){ return 0; });
  S.veh=Math.min(VEH.length-1,S.perk.start||0); S.st.earnRun=0;
  T.rush=0; T.peakUntil=0; T.buffs={cps:null,tap:null};
  calc(); checkAch(); save(); touch(true);
  closeModal();
  playRebirthFx(g);
  setTab('eq'); paintAll();
}

/* ---------------- 업적 · 승급 ---------------- */
function achVal(a){
  if(a.k==='veh') return S.veh;
  if(a.k==='rb') return S.rb;
  return S.st[a.k]||0;
}
function checkAch(){
  var got=[];
  ACH.forEach(function(a){ if(!S.ach[a.id]&&achVal(a)>=a.v){ S.ach[a.id]=Date.now(); S.star+=a.s; got.push(a); } });
  if(got.length){
    calc();
    var a=got[0];
    setTimeout(function(){ banner('<b>🏆 업적 · '+esc(a.n)+'</b><i>⭐ +'+a.s+(got.length>1?(' 외 '+(got.length-1)+'개'):'')+' · 모든 수익 +2%</i>','ach',2200); beep(1175,0.14,'triangle',0.05); beep(1568,0.2,'triangle',0.05,0.1); },T.banT?400:0);
  }
}
function rankUp(r){
  S.star+=2;
  var rk=RANKS[r];
  queueModal(function(){
    return '<div class="cg-mo-rank"><div class="cg-mo-badge" id="cgRkBadge">'+VEH[S.veh].ic+'</div>'+
      '<small>승급했어요</small><h3 id="cgRkName">'+esc(rk.n)+'</h3>'+
      '<p>지금까지 번 돈 '+won(S.st.earnAll)+'<br>승급 축하 ⭐ +2</p>'+
      '<button type="button" class="cg-btn go" data-cg="close">계속 배송하기</button></div>';
  },function(box){
    var b=box.querySelector('#cgRkBadge'), n=box.querySelector('#cgRkName');
    an(b,{scale:[0,1.3,1],rotate:[-180,0],duration:900,ease:'outElastic(1,.6)'});
    an(n,{opacity:[0,1],translateY:[20,0],letterSpacing:['.4em','-.02em'],duration:800,delay:200,ease:'outExpo'});
    var r2=box.getBoundingClientRect(); burst(r2.width/2,120,16,['🎉','⭐','✨','🎊']);
    sWin();
  });
}

/* ---------------- 자리 비움 수익 ---------------- */
function awayCap(){ return (2+(S.perk.off||0))*3600; }
function awayRate(){ return 0.5+0.1*(S.perk.offr||0); }
function applyAway(silentUnder){
  var now=Date.now(), el=(now-S.seen)/1000;
  S.seen=now;
  if(!(el>3)) return;
  if(el>86400*400) el=86400*400;
  var use=Math.min(el,awayCap()), v=C().cps*use*awayRate();
  if(!(v>0)) return;
  if(el<(silentUnder||60)){ earn(v); return; }
  T.awayV=v;
  queueModal(function(){
    return '<div class="cg-mo-away"><div class="cg-mo-ic" id="cgAwIc">🌙</div><small>자리 비운 동안</small>'+
      '<h3><b id="cgAwV">0</b></h3>'+
      '<p>'+hms(el)+' 동안 직원들이 배송했어요'+(el>use?('<br><em>최대 '+hms(awayCap())+'까지만 쌓여요 · 상점에서 늘릴 수 있어요</em>'):'')+'<br>효율 '+Math.round(awayRate()*100)+'%</p>'+
      '<button type="button" class="cg-btn go" data-cg="away">받기</button></div>';
  },function(box){
    var vEl=box.querySelector('#cgAwV');
    countUp(vEl,0,v,1200,won);
    an(box.querySelector('#cgAwIc'),{translateY:[-14,0],rotate:[-20,0],duration:900,ease:'outElastic(1,.5)'});
  });
}
function countUp(el,from,to,ms,f){
  if(!el) return;
  f=f||fmt;
  if(LIB.motion&&LIB.motion.animate&&!reduced()){
    try{ LIB.motion.animate(from,to,{duration:ms/1000,ease:'easeOut',onUpdate:function(v){ el.textContent=f(v); }}); return; }catch(e){}
  }
  el.textContent=f(to);
}

/* ---------------- 모달 ---------------- */
function queueModal(html,after){ T.modalQ.push({h:html,a:after}); if(!T.modalOpen) nextModal(); }
function nextModal(){
  var m=$('#cgModal'), box=$('#cgModalBox');
  if(!m||!box){ T.modalQ=[]; return; }
  var it=T.modalQ.shift();
  if(!it){ T.modalOpen=false; return; }
  T.modalOpen=true;
  box.innerHTML=typeof it.h==='function'?it.h():it.h;
  m.hidden=false;
  if(!mo(box,{opacity:[0,1],y:[24,0],scale:[0.94,1]},{type:'spring',stiffness:380,damping:28})) cssPop(box,'pop');
  if(it.a) try{ it.a(box); }catch(e){}
}
function closeModal(){
  var m=$('#cgModal'); if(!m) return;
  var box=$('#cgModalBox');
  var fin=function(){ m.hidden=true; T.modalOpen=false; if(T.modalQ.length) setTimeout(nextModal,120); };
  if(LIB.motion&&!reduced()){ try{ LIB.motion.animate(box,{opacity:[1,0],y:[0,16]},{duration:0.18}).then(fin,fin); return; }catch(e){} }
  fin();
}
function confirmRebirth(){
  var g=fameGain();
  queueModal('<div class="cg-mo-rb"><div class="cg-mo-ic">🌅</div><small>새 출발</small><h3>명성 +'+g+'</h3>'+
    '<p>정산금·장비·직원·차량이 처음으로 돌아가요.<br>대신 명성 1개마다 모든 수익이 영구히 +5% 늘어요.<br>'+
    '지금 명성 '+S.fame+' → <b>'+(S.fame+g)+'</b> (수익 +'+((S.fame+g)*5)+'%)<br>별점 ⭐ +3도 받아요. 별점·상점·업적은 그대로예요.</p>'+
    '<div class="cg-mo-row"><button type="button" class="cg-btn" data-cg="close">더 달릴래요</button>'+
    '<button type="button" class="cg-btn go" data-cg="rbgo">새 출발하기</button></div></div>');
}
function playRebirthFx(g){
  var sc=$('#cgScene'); if(!sc) return;
  var r=sc.getBoundingClientRect();
  burst(r.width/2,r.height/2,20,['🌅','🏅','✨','📦']);
  banner('<b>🌅 새 출발 · 명성 +'+g+'</b><i>모든 수익 +'+(S.fame*5)+'%로 다시 시작</i>','rb',2600);
  an(sc,{filter:['brightness(2.2)','brightness(1)'],duration:1200,ease:'outExpo'});
  sWin();
}
function attendModal(){
  var st=S.day.streak, rw=ATT[(st-1)%7];
  queueModal(function(){
    var dots='', i;
    for(i=0;i<7;i++) dots+='<span class="'+(i<((st-1)%7)+1?'on':'')+'"><b>'+(i+1)+'일</b><i>⭐'+ATT[i]+'</i></span>';
    return '<div class="cg-mo-att"><div class="cg-mo-ic">🌞</div><small>오늘도 출근</small><h3>'+st+'일 연속 출근</h3>'+
      '<div class="cg-att-dots" id="cgAttDots">'+dots+'</div>'+
      '<p>출근 보상 ⭐ +'+rw+'<br>오늘의 미션 3개가 새로 나왔어요</p>'+
      '<button type="button" class="cg-btn go" data-cg="att">보상 받기</button></div>';
  },function(box){
    var ds=box.querySelectorAll('#cgAttDots span');
    if(LIB.anime) an(ds,{scale:[0.5,1],opacity:[0,1],delay:stg(55),duration:420,ease:'outBack'});
  });
}

/* ---------------- 인트로 ---------------- */
function intro(full){
  var el=$('#cgIntro'); if(!el) return;
  el.hidden=false;
  var title='택배기사 키우기'.split('').map(function(c){ return '<span class="ch">'+(c===' '?'&nbsp;':esc(c))+'</span>'; }).join('');
  el.innerHTML='<div class="cg-in-road"><i></i></div><div class="cg-in-truck" id="cgInTruck">🚚</div>'+
    '<div class="cg-in-boxes" id="cgInBoxes"><i>📦</i><i>📦</i><i>📦</i></div>'+
    '<h2 class="cg-in-title" id="cgInTitle">'+title+'</h2>'+
    '<p class="cg-in-sub" id="cgInSub">맨손 배송에서 우주 물류 제국까지</p>'+
    (full?'<button type="button" class="cg-btn go cg-in-go" id="cgInGo" data-cg="introgo">출근하기</button>':'');
  var done=function(){
    if(el.hidden) return;
    if(!an(el,{opacity:[1,0],duration:360,ease:'inQuad',onComplete:function(){ el.hidden=true; el.style.opacity=''; }})) el.hidden=true;
    T.introDone=true; afterIntro();
  };
  T.introEnd=done;
  if(LIB.anime&&!reduced()){
    var A=LIB.anime;
    an($('#cgInTruck'),{translateX:['-140%','0%'],duration:1100,ease:'outExpo'});
    an($$('#cgInBoxes i'),{translateY:[-120,0],opacity:[0,1],rotate:[-40,0],delay:stg(110,{start:500}),duration:700,ease:'outBounce'});
    an($$('#cgInTitle .ch'),{translateY:[40,0],opacity:[0,1],scale:[1.6,1],delay:stg(55,{start:800}),duration:650,ease:'outElastic(1,.7)'});
    an($('#cgInSub'),{opacity:[0,1],translateY:[10,0],delay:1500,duration:600,ease:'outQuad'});
    if(full) an($('#cgInGo'),{opacity:[0,1],scale:[0.7,1],delay:1800,duration:600,ease:'outBack'});
    void A;
  }else{
    el.classList.add('css');
  }
  if(!full) setTimeout(done,1700);
}
function afterIntro(){
  if(!S.intro){ S.intro=1; save(); }
  var nd=checkDay();
  if(nd||(S.day&&!S.day.att)) attendModal();
  applyAway(60);
  paintMs(); paintAll();
  start();
}

/* ---------------- 그리기 ---------------- */
function paintVeh(anim){
  var v=VEH[S.veh], ic=$('#cgVeh'), sc=$('#cgScene'), top=$('#cgVehTop');
  if(ic){ var inn=ic.querySelector('.cg-veh-in'); if(inn) inn.textContent=v.ic; }
  if(top) top.textContent=v.ic;
  if(sc){ sc.setAttribute('data-sc',String(v.sc)); }
  if(anim&&ic){ if(!an(ic,{translateX:['-160%','0%'],scale:[0.6,1.25,1],duration:1000,ease:'outExpo'})) cssPop(ic,'drive'); }
}
function paintTop(force){
  var c=C(), cps=cpsNow(), tap=tapNow();
  var rk=rankOf(S.st.earnAll);
  var set=function(id,t){ var e=$(id); if(e&&e.textContent!==t) e.textContent=t; };
  set('#cgMoney',won(S.m));
  set('#cgCps',won(cps));
  set('#cgTapV',won(tap));
  set('#cgStar',fmt(S.star));
  set('#cgFame',fmt(S.fame));
  set('#cgRank',RANKS[rk].n);
  var nx=RANKS[rk+1];
  set('#cgRankSub',VEH[S.veh].n+(S.rb?(' · 새 출발 '+S.rb+'회'):'')+(nx?(' · 다음 '+nx.n+'까지 '+won(Math.max(0,nx.t-S.st.earnAll))):''));
  var rb=$('#cgRushBar'); if(rb) rb.style.transform='scaleX('+(peakOn()?Math.max(0,(T.peakUntil-Date.now())/((10+3*(S.perk.peak||0))*1000)):T.rush).toFixed(3)+')';
  var rt=$('#cgRushTx'); if(rt) rt.textContent=peakOn()?('⚡ 피크 타임 '+Math.ceil((T.peakUntil-Date.now())/1000)+'초'):('피크 게이지 '+Math.floor(T.rush*100)+'%');
  var bf=$('#cgBuffs');
  if(bf){
    var h='';
    if(buffX('cps')>1) h+='<span class="b c">🚀 자동 ×3 · '+Math.ceil((T.buffs.cps.until-Date.now())/1000)+'초</span>';
    if(buffX('tap')>1) h+='<span class="b t">👆 터치 ×10 · '+Math.ceil((T.buffs.tap.until-Date.now())/1000)+'초</span>';
    if(S.perk.auto) h+='<span class="b a">👆 자동 배송 '+S.perk.auto+'/초</span>';
    if(bf.innerHTML!==h) bf.innerHTML=h;
  }
  if(force||Math.abs(T.shown.money-S.m)>0){ T.shown.money=S.m; }
  void c;
}
function paintMs(){
  var box=$('#cgMs'); if(!box||!S.day) return;
  var all=S.day.ms.every(function(m){ return m.c; });
  var h='<div class="cg-ms-hd"><b>📋 오늘의 미션</b><span>'+S.day.streak+'일 연속 출근</span></div>';
  S.day.ms.forEach(function(m,i){
    var pct=Math.min(100,m.p/m.goal*100), done=m.p>=m.goal;
    h+='<div class="cg-ms-row'+(m.c?' got':(done?' done':''))+'">'+
      '<span class="l">'+esc(msLabel(m))+'<i><u style="width:'+pct.toFixed(1)+'%"></u></i></span>'+
      (m.c?'<em>받음</em>':(done?'<button type="button" class="cg-btn sm go" data-cg="ms" data-i="'+i+'">⭐ +2</button>':'<em>'+(m.k==='earn'?Math.floor(pct)+'%':(fmt(m.p)+'/'+fmt(m.goal)))+'</em>'))+'</div>';
  });
  if(all&&!S.day.bonus) h+='<button type="button" class="cg-btn go cg-ms-bonus" data-cg="msb">🎁 미션 전부 완료 보너스 ⭐ +3</button>';
  box.innerHTML=h;
  T.msDirty=false;
}
function rowHTML(o){
  return '<div class="cg-row'+(o.can?' can':'')+(o.lock?' lock':'')+'" data-k="'+o.k+'">'+
    '<span class="ic">'+o.ic+'</span>'+
    '<span class="bd"><b>'+esc(o.n)+(o.lv!=null?' <em>'+o.lv+'</em>':'')+'</b><i>'+o.d+'</i></span>'+
    (o.btn===false?'':'<button type="button" class="cg-buy'+(o.can?' on':'')+'" data-cg="'+o.act+'" data-i="'+o.i+'"'+(o.can?'':' aria-disabled="true"')+'>'+o.btn+'</button>')+
    '</div>';
}
function qtyLabel(n){ return n==='max'?'MAX':('×'+n); }
function renderList(force){
  var box=$('#cgList'); if(!box) return;
  var h='', i, c=C();
  var qr=$('#cgQty'); if(qr) qr.hidden=!(T.tab==='eq'||T.tab==='hp');
  if(T.tab==='eq'){
    for(i=0;i<EQUIP.length;i++){
      var e=EQUIP[i], lv=S.eq[i]||0;
      if(i>0&&(S.eq[i-1]||0)===0&&lv===0){ h+=rowHTML({k:'e'+i,ic:'🔒',n:'???',d:'앞 장비를 먼저 사면 열려요',lock:true,btn:false}); break; }
      var n=T.qty==='max'?Math.max(1,maxN(e.c0,e.g,lv,S.m)):T.qty, cost=costN(e.c0,e.g,lv,n), each=e.a*Math.pow(2,msCount(lv))*c.gm;
      h+=rowHTML({k:'e'+i,ic:e.ic,n:e.n,lv:'Lv.'+lv,d:esc(e.d)+'<br>터치 +'+fmt(each)+' · 다음 ×2: Lv.'+msNext(lv),can:S.m>=cost,act:'eq',i:i,btn:'<small>'+qtyLabel(T.qty==='max'?n:T.qty)+'</small>'+won(cost)});
    }
  }else if(T.tab==='hp'){
    for(i=0;i<HELP.length;i++){
      var hp=HELP[i], hl=S.hp[i]||0;
      if(i>0&&(S.hp[i-1]||0)===0&&hl===0){ h+=rowHTML({k:'h'+i,ic:'🔒',n:'???',d:'앞 직원을 먼저 뽑으면 열려요',lock:true,btn:false}); break; }
      var hn=T.qty==='max'?Math.max(1,maxN(hp.c0,hp.g,hl,S.m)):T.qty, hc=costN(hp.c0,hp.g,hl,hn);
      var per=hp.r*Math.pow(2,msCount(hl))*c.gm, tot=helperRate(i)*c.gm;
      h+=rowHTML({k:'h'+i,ic:hp.ic,n:hp.n,lv:hl+'명',d:esc(hp.d)+'<br>1명당 초당 +'+fmt(per)+(hl?(' · 지금 '+fmt(tot)+'/초'):'')+' · 다음 ×2: '+msNext(hl)+'명',can:S.m>=hc,act:'hp',i:i,btn:'<small>'+qtyLabel(T.qty==='max'?hn:T.qty)+'</small>'+won(hc)});
    }
  }else if(T.tab==='veh'){
    var cur=VEH[S.veh];
    h+='<div class="cg-vcur"><span class="ic">'+cur.ic+'</span><span><small>지금 차량</small><b>'+esc(cur.n)+'</b><i>차량 보너스 모든 수익 ×'+fmt(vehMult())+'</i></span></div>';
    for(i=S.veh+1;i<VEH.length&&i<=S.veh+3;i++){
      var v=VEH[i], nxt=i===S.veh+1;
      h+=rowHTML({k:'v'+i,ic:nxt?v.ic:'❔',n:nxt?v.n:'다음 차량',d:nxt?('모든 수익 ×'+v.x+' · 배경이 바뀌어요'):'앞 차량을 사면 공개돼요',can:nxt&&S.m>=v.c,act:'veh',i:i,btn:nxt?won(v.c):false,lock:!nxt});
    }
    if(S.veh>=VEH.length-1) h+='<p class="cg-note">모든 차량을 모았어요. 이제 새 출발로 명성을 쌓아 보세요.</p>';
  }else if(T.tab==='shop'){
    h+='<div class="cg-shop-hd">⭐ 별점 <b>'+fmt(S.star)+'</b><i>출근·미션·업적·급한 콜에서 모아요. 새 출발해도 그대로예요.</i></div>';
    PERKS.forEach(function(p){
      var lv=S.perk[p.id]||0, mx=lv>=p.max, cost=mx?0:p.cost(lv);
      h+=rowHTML({k:'p'+p.id,ic:p.ic,n:p.n,lv:p.max>=999?('Lv.'+lv):(lv+'/'+p.max),d:esc(p.d),can:!mx&&S.star>=cost,act:'perk',i:p.id,btn:mx?'완료':('⭐ '+cost)});
    });
  }else if(T.tab==='rec'){
    h+=recHTML();
  }
  if(!force&&Date.now()<T.hold) return;
  if(force||box.getAttribute('data-tab')!==T.tab||T.listH!==h){
    T.listH=h;
    var sw=box.getAttribute('data-tab')!==T.tab;
    box.innerHTML=h; box.setAttribute('data-tab',T.tab);
    if(sw){
      var rows=box.children;
      if(LIB.motion&&!reduced()){ try{ LIB.motion.animate(rows,{opacity:[0,1],y:[10,0]},{delay:LIB.motion.stagger?LIB.motion.stagger(0.035):0,duration:0.28}); }catch(e){} }
      if(T.tab==='rec') recCount();
    }
  }
  T.listAt=Date.now();
}
function recHTML(){
  var g=fameGain(), ok=canRebirth();
  var h='<div class="cg-rb'+(ok?' on':'')+'"><div><b>🌅 새 출발</b><i>'+(ok?('지금 새 출발하면 명성 +'+g+' (모든 수익 +'+(g*5)+'%)'):'윙바디 트럭을 사거나 이번 판에서 '+won(1e10)+'을 벌면 열려요')+'</i></div>'+
    '<button type="button" class="cg-btn'+(ok?' go':'')+'" data-cg="rb"'+(ok?'':' aria-disabled="true"')+'>'+(ok?'새 출발':'잠김')+'</button></div>';
  var st=S.st;
  var stats=[['💵','지금까지 번 돈',st.earnAll,won],['📦','배송한 상자',st.taps,fmt],['⚡','최고 초당 수익',st.bestCps,won],
    ['🧑‍🤝‍🧑','뽑은 직원',st.hire,fmt],['📞','받은 급한 콜',st.calls,fmt],['🔥','피크 타임',st.peaks,fmt],
    ['🌅','새 출발',S.rb,fmt],['🏅','명성 보너스',S.fame*5,function(v){ return '+'+fmt(v)+'%'; }],['📅','출근한 날',st.days,fmt],['⏱️','플레이 시간',st.play,function(v){ return hms(v); }]];
  h+='<div class="cg-stats">';
  stats.forEach(function(s,i){ h+='<div class="cg-stat"><span>'+s[0]+' '+s[1]+'</span><b data-cnt="'+i+'">'+s[3](s[2])+'</b></div>'; });
  h+='</div>';
  T.recStats=stats;
  h+='<div class="cg-ach-hd"><b>🏆 업적 '+achN()+'/'+ACH.length+'</b><i>업적 1개마다 모든 수익 +2%</i></div><div class="cg-ach">';
  ACH.forEach(function(a){
    var got=!!S.ach[a.id], p=Math.min(1,achVal(a)/a.v);
    h+='<div class="cg-a'+(got?' got':'')+'" title="'+esc(a.n)+'"><span>'+a.ic+'</span><b>'+esc(a.n)+'</b><i>'+(got?'달성':(Math.floor(p*100)+'%'))+' · ⭐'+a.s+'</i></div>';
  });
  h+='</div>';
  return h;
}
function recCount(){
  if(!T.recStats) return;
  T.recStats.forEach(function(s,i){
    var el=$('[data-cnt="'+i+'"]'); if(el&&s[2]>0) countUp(el,0,s[2],900,s[3]);
  });
}
function setTab(t){
  T.tab=t;
  $$('.cg-tab').forEach(function(b){
    var on=b.getAttribute('data-tab')===t; b.classList.toggle('on',on); b.setAttribute('aria-selected',on?'true':'false');
    if(on) mo(b,{scale:[0.92,1]},{type:'spring',stiffness:600,damping:22});
  });
  renderList(true);
}
function setQty(q){
  T.qty=q;
  $$('.cg-q').forEach(function(b){ var on=String(b.getAttribute('data-q'))===String(q); b.classList.toggle('on',on); if(on) mo(b,{scale:[0.9,1]},{type:'spring',stiffness:600,damping:22}); });
  renderList(true);
}
function paintAll(){ calc(); paintVeh(false); paintTop(true); paintMs(); renderList(true); }

/* ---------------- 루프 ---------------- */
function loop(){
  if(!T.on||!S) return;
  /* 로비로 돌아가 화면에서 사라지면 멈추고, 다시 열 때 자리 비움 수익으로 계산해요 */
  if(ROOT&&!ROOT.offsetParent){ stop(); return; }
  var now=Date.now(), gap=(now-T.wall)/1000;
  T.wall=now;
  if(gap>5){ applyAway(60); return; }
  if(gap<=0) return;
  S.seen=now;
  S.st.play+=gap;
  var v=cpsNow()*gap;
  if(v>0) earn(v);
  if(S.perk.auto){ T.autoAcc+=S.perk.auto*gap; while(T.autoAcc>=1){ T.autoAcc-=1; doTap(null,null,true); } }
  if(!peakOn()){
    if(T.peakUntil){ T.peakUntil=0; T.rush=0; var sc=$('#cgScene'); if(sc) sc.classList.remove('peak'); }
    if(now-T.rushAt>1500) T.rush=Math.max(0,T.rush-0.06*gap);
  }
  if(T.call&&now>T.call.until){ T.call=null; var cb=$('#cgCall'); if(cb) cb.hidden=true; scheduleCall(); }
  if(!T.call&&T.callNext&&now>T.callNext&&!T.modalOpen) spawnCall();
  paintTop(false);
  if(T.msDirty) paintMs();
  if(now-T.listAt>500&&T.tab!=='rec') renderList(false);
  if(now-T.achAt>2000){ T.achAt=now; checkAch(); }
  if(now-T.saveAt>4000) save();
  touch(false);
}
function start(){
  if(T.on) return;
  T.on=true; T.wall=Date.now(); T.rushAt=0;
  clearInterval(T.timer); T.timer=setInterval(loop,100);
  if(!T.callNext) scheduleCall();
}
function stop(){
  T.on=false; clearInterval(T.timer); T.timer=0;
  if(S){ S.seen=Date.now(); save(); }
}
function onVis(){
  if(!ROOT||ROOT.hidden||!T.mounted) return;
  if(document.hidden){ if(T.on){ stop(); touch(true); } }
  else if(T.entered&&T.introDone!==false&&ROOT.offsetParent&&!T.on&&S.intro){ calc(); applyAway(60); start(); }
}

/* ---------------- 화면 ---------------- */
var CSS='\
.cg{position:relative;display:flex;flex-direction:column;gap:9px;color:#eef2f7;font-variant-numeric:tabular-nums;-webkit-user-select:none;user-select:none}\
.cg *{box-sizing:border-box}\
.cg-top{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:18px;background:linear-gradient(135deg,rgba(255,214,120,.12),rgba(255,255,255,.04));border:1px solid rgba(255,214,120,.25)}\
.cg-top .vic{font-size:30px;line-height:1;filter:drop-shadow(0 4px 10px rgba(0,0,0,.5))}\
.cg-top .rk{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}\
.cg-top .rk b{font-size:16px;font-weight:900;letter-spacing:-.03em;background:linear-gradient(90deg,#ffe7a3,#f5b93a);-webkit-background-clip:text;background-clip:text;color:transparent}\
.cg-top .rk i{font-style:normal;font-size:11px;color:rgba(238,242,247,.62);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\
.cg-cur{display:flex;gap:6px;align-items:center;flex:none}\
.cg-cur span{font-size:12px;font-weight:800;padding:5px 8px;border-radius:999px;background:rgba(0,0,0,.28);border:1px solid rgba(255,255,255,.1)}\
.cg-snd{appearance:none;border:1px solid rgba(255,255,255,.12);background:rgba(0,0,0,.28);color:inherit;border-radius:999px;width:30px;height:28px;font-size:13px}\
.cg-money{padding:12px 14px 11px;border-radius:18px;background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.09);text-align:center}\
.cg-money small{display:block;font-size:11px;font-weight:700;color:rgba(238,242,247,.55);letter-spacing:.04em}\
.cg-money .mv{display:block;font-size:30px;font-weight:950;letter-spacing:-.04em;line-height:1.15;margin:2px 0 6px;background:linear-gradient(180deg,#fff,#cfd8e3);-webkit-background-clip:text;background-clip:text;color:transparent}\
.cg-rates{display:flex;justify-content:center;gap:8px;flex-wrap:wrap}\
.cg-rates span{font-size:11.5px;font-weight:700;color:rgba(238,242,247,.7);padding:4px 9px;border-radius:999px;background:rgba(0,0,0,.25)}\
.cg-rates b{color:#7ff0c8}\
.cg-scene{position:relative;height:210px;border-radius:22px;overflow:hidden;touch-action:manipulation;cursor:pointer;-webkit-tap-highlight-color:transparent;\
  background:linear-gradient(180deg,#1b2a4a 0%,#2d3f6b 55%,#3b3550 100%);border:1px solid rgba(255,255,255,.12);isolation:isolate}\
.cg-scene[data-sc="1"]{background:linear-gradient(180deg,#ff9a6b 0%,#c86b8a 50%,#4b3a6a 100%)}\
.cg-scene[data-sc="2"]{background:linear-gradient(180deg,#5fb0ff 0%,#8fd0ff 55%,#4a6f8f 100%)}\
.cg-scene[data-sc="3"]{background:linear-gradient(180deg,#141a2e 0%,#30245a 50%,#5a2d6b 100%)}\
.cg-scene[data-sc="4"]{background:radial-gradient(circle at 70% 25%,#4b3b8f 0%,#120a2e 45%,#05030f 100%)}\
.cg-city{position:absolute;left:0;right:0;bottom:56px;height:80px;opacity:.55;background:\
  linear-gradient(#0b1020,#0b1020) 4% 100%/9% 70% no-repeat,linear-gradient(#0e1428,#0e1428) 15% 100%/7% 45% no-repeat,\
  linear-gradient(#0b1020,#0b1020) 25% 100%/11% 85% no-repeat,linear-gradient(#0e1428,#0e1428) 39% 100%/8% 55% no-repeat,\
  linear-gradient(#0b1020,#0b1020) 50% 100%/10% 95% no-repeat,linear-gradient(#0e1428,#0e1428) 63% 100%/9% 60% no-repeat,\
  linear-gradient(#0b1020,#0b1020) 75% 100%/12% 80% no-repeat,linear-gradient(#0e1428,#0e1428) 90% 100%/10% 50% no-repeat}\
.cg-scene[data-sc="4"] .cg-city{opacity:0}\
.cg-stars{position:absolute;inset:0;opacity:0;background-image:radial-gradient(1.5px 1.5px at 20% 30%,#fff,transparent),radial-gradient(1px 1px at 60% 20%,#fff,transparent),radial-gradient(1.5px 1.5px at 80% 50%,#fff,transparent),radial-gradient(1px 1px at 35% 60%,#fff,transparent),radial-gradient(1px 1px at 90% 15%,#fff,transparent)}\
.cg-scene[data-sc="0"] .cg-stars,.cg-scene[data-sc="3"] .cg-stars,.cg-scene[data-sc="4"] .cg-stars{opacity:.8}\
.cg-road{position:absolute;left:0;right:0;bottom:0;height:58px;background:#23262e;border-top:3px solid #3a3f4a}\
.cg-scene[data-sc="4"] .cg-road{background:linear-gradient(90deg,rgba(120,90,255,.25),rgba(80,200,255,.25));border-top-color:rgba(160,140,255,.5)}\
.cg-road i{position:absolute;left:0;top:26px;width:200%;height:4px;background:repeating-linear-gradient(90deg,#f5c84a 0 26px,transparent 26px 52px);animation:cgRoad 1.4s linear infinite}\
.cg-scene.peak .cg-road i{animation-duration:.45s}\
@keyframes cgRoad{to{transform:translateX(-52px)}}\
.cg-veh{position:absolute;left:12%;bottom:30px;font-size:58px;line-height:1;transform-origin:50% 100%;filter:drop-shadow(0 6px 10px rgba(0,0,0,.45))}\
.cg-veh-in{display:inline-block;animation:cgBob 1.1s ease-in-out infinite}\
.cg-scene.peak .cg-veh-in{animation-duration:.35s}\
@keyframes cgBob{50%{transform:translateY(-3px)}}\
.cg-veh.drive{animation:cgDrive .9s cubic-bezier(.2,.9,.2,1)}\
@keyframes cgDrive{from{transform:translateX(-160%)}}\
.cg-box{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);font-size:74px;line-height:1;filter:drop-shadow(0 10px 18px rgba(0,0,0,.5));pointer-events:none}\
.cg-box-in{display:inline-block}\
.cg-box.hit .cg-box-in{animation:cgHit .26s ease-out}\
@keyframes cgHit{40%{transform:scale(.84) rotate(-6deg)}75%{transform:scale(1.08)}}\
.cg-hint{position:absolute;left:0;right:0;top:10px;text-align:center;font-size:11.5px;font-weight:800;color:rgba(255,255,255,.8);text-shadow:0 1px 4px rgba(0,0,0,.6);pointer-events:none}\
.cg-fx{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:3}\
.cg-ft{position:absolute;transform:translate(-50%,-50%);font-weight:950;font-size:17px;color:#fff;text-shadow:0 2px 6px rgba(0,0,0,.7);white-space:nowrap;animation:cgFt .9s ease-out forwards}\
.cg-ft.pk{color:#ffe066;font-size:20px}.cg-ft.tip{color:#7ff0c8}.cg-ft.big{font-size:22px}\
@keyframes cgFt{from{opacity:1;transform:translate(-50%,-50%) scale(.8)}20%{transform:translate(-50%,-80%) scale(1.15)}to{opacity:0;transform:translate(-50%,-260%) scale(1)}}\
.cg-pt{position:absolute;font-style:normal;font-size:20px;transform:translate(-50%,-50%)}\
.cg-pt.css{animation:cgPt 1s ease-out forwards}\
@keyframes cgPt{to{opacity:0;transform:translate(calc(-50% + var(--dx)),calc(-50% + var(--dy))) scale(.6)}}\
.cg-call{position:absolute;z-index:4;appearance:none;border:2px solid #ffd54a;border-radius:16px;padding:7px 10px;background:linear-gradient(135deg,#ff5f6d,#ffc371);color:#fff;font-weight:900;font-size:20px;box-shadow:0 8px 24px rgba(255,120,80,.55);animation:cgRing .5s ease-in-out infinite alternate}\
.cg-call b{display:block;font-size:11px}\
@keyframes cgRing{from{transform:rotate(-7deg)}to{transform:rotate(7deg) scale(1.06)}}\
.cg-call.pop,.cg-ban.pop{animation:cgPop .45s cubic-bezier(.2,1.4,.4,1)}\
@keyframes cgPop{from{opacity:0;transform:scale(.5)}}\
.cg-ban{position:absolute;z-index:5;left:50%;top:50%;margin:-34px 0 0 -42%;width:84%;padding:11px 12px;border-radius:16px;text-align:center;background:rgba(10,12,20,.82);border:1px solid rgba(255,214,120,.5);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);pointer-events:none;box-shadow:0 12px 30px rgba(0,0,0,.45)}\
.cg-ban b{display:block;font-size:16px;font-weight:950;letter-spacing:-.02em}\
.cg-ban i{display:block;font-style:normal;font-size:11.5px;color:rgba(238,242,247,.75);margin-top:3px}\
.cg-ban.pk{border-color:#ffe066}.cg-ban.pk b{color:#ffe066}.cg-ban.ach b{color:#ffd27a}.cg-ban.veh b{color:#9fe8ff}.cg-ban.rb b{color:#ffb38a}\
.cg-rush{position:relative;height:22px;border-radius:999px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);overflow:hidden}\
.cg-rush i{position:absolute;inset:0;transform-origin:0 50%;transform:scaleX(0);background:linear-gradient(90deg,#ff8a3d,#ffd54a);transition:transform .12s linear}\
.cg-rush span{position:relative;display:block;text-align:center;font-size:11px;font-weight:850;line-height:20px;text-shadow:0 1px 3px rgba(0,0,0,.6)}\
.cg-buffs{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}.cg-buffs:empty{display:none}\
.cg-buffs .b{font-size:11px;font-weight:800;padding:4px 9px;border-radius:999px;background:rgba(127,240,200,.12);border:1px solid rgba(127,240,200,.3);color:#bff7e2}\
.cg-ms{padding:10px 12px;border-radius:17px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.09);display:flex;flex-direction:column;gap:7px}\
.cg-ms-hd{display:flex;justify-content:space-between;align-items:center;font-size:12.5px}\
.cg-ms-hd span{font-size:11px;color:rgba(238,242,247,.55);font-weight:700}\
.cg-ms-row{display:flex;align-items:center;gap:8px;font-size:12px;font-weight:700}\
.cg-ms-row .l{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}\
.cg-ms-row .l i{display:block;height:5px;border-radius:9px;background:rgba(255,255,255,.08);overflow:hidden}\
.cg-ms-row .l u{display:block;height:100%;background:linear-gradient(90deg,#4fd1a5,#ffd54a);text-decoration:none;transition:width .3s}\
.cg-ms-row em{font-style:normal;font-size:11px;color:rgba(238,242,247,.6);flex:none;min-width:52px;text-align:right}\
.cg-ms-row.got{opacity:.5}\
.cg-tabs{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;padding:4px;border-radius:16px;background:rgba(0,0,0,.25);border:1px solid rgba(255,255,255,.08);position:sticky;top:0;z-index:6;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}\
.cg-tab{appearance:none;border:0;background:transparent;color:rgba(238,242,247,.62);font-weight:850;font-size:12px;padding:8px 2px;border-radius:12px}\
.cg-tab.on{background:linear-gradient(135deg,rgba(255,214,120,.25),rgba(255,214,120,.08));color:#ffe7a3;box-shadow:inset 0 0 0 1px rgba(255,214,120,.35)}\
.cg-qty{display:flex;gap:5px;justify-content:flex-end}.cg-qty[hidden]{display:none}\
.cg-q{appearance:none;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.04);color:rgba(238,242,247,.75);font-weight:850;font-size:11.5px;padding:5px 11px;border-radius:999px}\
.cg-q.on{border-color:rgba(127,240,200,.5);color:#7ff0c8;background:rgba(127,240,200,.1)}\
.cg-list{display:flex;flex-direction:column;gap:7px;min-height:120px}\
.cg-row{display:flex;align-items:center;gap:10px;padding:10px 11px;border-radius:16px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08)}\
.cg-row.can{border-color:rgba(127,240,200,.28);background:rgba(127,240,200,.05)}\
.cg-row.lock{opacity:.5}\
.cg-row .ic{font-size:28px;line-height:1;flex:none;width:36px;text-align:center}\
.cg-row .bd{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}\
.cg-row .bd b{font-size:13.5px;font-weight:900;letter-spacing:-.02em}\
.cg-row .bd b em{font-style:normal;font-size:11px;font-weight:800;color:#ffd27a;margin-left:3px}\
.cg-row .bd i{font-style:normal;font-size:11px;line-height:1.45;color:rgba(238,242,247,.6)}\
.cg-buy{appearance:none;flex:none;min-width:86px;padding:7px 9px;border-radius:13px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.05);color:rgba(238,242,247,.45);font-weight:900;font-size:12px;line-height:1.2;text-align:center}\
.cg-buy small{display:block;font-size:10px;font-weight:800;opacity:.8}\
.cg-buy.on{color:#0b1a14;background:linear-gradient(135deg,#7ff0c8,#ffe07a);border-color:transparent;box-shadow:0 6px 16px rgba(127,240,200,.2)}\
.cg-vcur{display:flex;gap:12px;align-items:center;padding:12px;border-radius:16px;background:linear-gradient(135deg,rgba(159,232,255,.12),rgba(255,255,255,.03));border:1px solid rgba(159,232,255,.25)}\
.cg-vcur .ic{font-size:42px}\
.cg-vcur span{display:flex;flex-direction:column;gap:2px}\
.cg-vcur small{font-size:11px;color:rgba(238,242,247,.55)}.cg-vcur b{font-size:16px;font-weight:950}.cg-vcur i{font-style:normal;font-size:11.5px;color:#9fe8ff}\
.cg-note{font-size:12px;color:rgba(238,242,247,.6);text-align:center;margin:6px 0}\
.cg-shop-hd{padding:10px 12px;border-radius:16px;background:rgba(255,214,120,.08);border:1px solid rgba(255,214,120,.22);font-size:13px;font-weight:800}\
.cg-shop-hd b{color:#ffd27a;font-size:16px}.cg-shop-hd i{display:block;font-style:normal;font-size:11px;font-weight:650;color:rgba(238,242,247,.6);margin-top:3px}\
.cg-rb{display:flex;align-items:center;gap:10px;padding:12px;border-radius:16px;background:rgba(255,255,255,.04);border:1px dashed rgba(255,255,255,.18)}\
.cg-rb.on{border-style:solid;border-color:rgba(255,179,138,.55);background:linear-gradient(135deg,rgba(255,179,138,.14),rgba(255,255,255,.03))}\
.cg-rb>div{flex:1;display:flex;flex-direction:column;gap:3px}.cg-rb b{font-size:14px}.cg-rb i{font-style:normal;font-size:11.5px;color:rgba(238,242,247,.65);line-height:1.45}\
.cg-stats{display:grid;grid-template-columns:1fr 1fr;gap:6px}\
.cg-stat{padding:9px 10px;border-radius:14px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);display:flex;flex-direction:column;gap:3px}\
.cg-stat span{font-size:10.5px;color:rgba(238,242,247,.6);font-weight:700}.cg-stat b{font-size:15px;font-weight:950;letter-spacing:-.02em}\
.cg-ach-hd{display:flex;justify-content:space-between;align-items:baseline;margin-top:4px;font-size:13px}.cg-ach-hd i{font-style:normal;font-size:11px;color:rgba(238,242,247,.55)}\
.cg-ach{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}\
.cg-a{padding:8px 6px;border-radius:13px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.07);text-align:center;opacity:.55;display:flex;flex-direction:column;gap:2px;align-items:center}\
.cg-a span{font-size:20px;filter:grayscale(1)}.cg-a b{font-size:10.5px;line-height:1.3}.cg-a i{font-style:normal;font-size:9.5px;color:rgba(238,242,247,.55)}\
.cg-a.got{opacity:1;border-color:rgba(255,214,120,.35);background:rgba(255,214,120,.07)}.cg-a.got span{filter:none}\
.cg-btn{appearance:none;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.06);color:#eef2f7;font-weight:900;font-size:14px;padding:11px 16px;border-radius:14px}\
.cg-btn.go{border-color:transparent;color:#1a1204;background:linear-gradient(135deg,#ffe7a3,#f5b93a);box-shadow:0 8px 22px rgba(245,185,58,.3)}\
.cg-btn.sm{font-size:11.5px;padding:5px 9px;border-radius:10px;flex:none}\
.cg-btn[aria-disabled="true"]{opacity:.45}\
.cg-ms-bonus{width:100%;font-size:13px}\
.cg-modal{position:fixed;inset:0;z-index:80;display:flex;align-items:center;justify-content:center;padding:22px;background:rgba(3,5,10,.66);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px)}\
.cg-modal[hidden]{display:none}\
.cg-mbox{position:relative;width:100%;max-width:340px;padding:22px 18px 18px;border-radius:24px;text-align:center;background:linear-gradient(180deg,#1a2133,#0f1420);border:1px solid rgba(255,214,120,.3);box-shadow:0 30px 70px rgba(0,0,0,.6);overflow:hidden;color:#eef2f7}\
.cg-mbox.pop{animation:cgPop .4s cubic-bezier(.2,1.3,.4,1)}\
.cg-mbox small{display:block;font-size:12px;color:rgba(238,242,247,.6);font-weight:800;margin-top:4px}\
.cg-mbox h3{margin:4px 0 8px;font-size:24px;font-weight:950;letter-spacing:-.03em;color:#ffe7a3}\
.cg-mbox p{margin:0 0 14px;font-size:12.5px;line-height:1.6;color:rgba(238,242,247,.75)}\
.cg-mbox p em{font-style:normal;color:#ffb38a;font-size:11.5px}\
.cg-mbox .cg-btn{width:100%}\
.cg-mo-ic,.cg-mo-badge{font-size:52px;line-height:1.1;display:inline-block}\
.cg-mo-badge{font-size:64px}\
.cg-mo-row{display:flex;gap:8px}.cg-mo-row .cg-btn{flex:1}\
.cg-att-dots{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin:4px 0 12px}\
.cg-att-dots span{padding:6px 0;border-radius:10px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08);display:flex;flex-direction:column;font-size:9.5px}\
.cg-att-dots span b{font-size:10px}.cg-att-dots span i{font-style:normal}\
.cg-att-dots span.on{background:rgba(255,214,120,.16);border-color:rgba(255,214,120,.45);color:#ffe7a3}\
.cg-intro{position:absolute;inset:-4px;z-index:70;border-radius:22px;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;min-height:420px;\
  background:radial-gradient(circle at 50% 30%,#2b3a66,#0b0f1c 70%)}\
.cg-intro[hidden]{display:none}\
.cg-in-road{position:absolute;left:0;right:0;bottom:22%;height:44px;background:#1f222a;border-top:3px solid #3a3f4a}\
.cg-in-road i{position:absolute;left:0;top:19px;width:200%;height:4px;background:repeating-linear-gradient(90deg,#f5c84a 0 26px,transparent 26px 52px);animation:cgRoad .9s linear infinite}\
.cg-in-truck{position:absolute;bottom:calc(22% + 30px);left:50%;margin-left:-44px;font-size:80px;line-height:1;filter:drop-shadow(0 10px 18px rgba(0,0,0,.6))}\
.cg-in-boxes{position:absolute;bottom:calc(22% + 104px);left:50%;transform:translateX(-50%);display:flex;gap:2px;font-size:30px}\
.cg-in-boxes i{font-style:normal;display:inline-block}\
.cg-in-title{position:relative;margin:0;font-size:34px;font-weight:950;letter-spacing:-.04em;margin-top:-150px;color:#ffd77a;filter:drop-shadow(0 4px 12px rgba(245,185,58,.35))}\
.cg-in-title .ch{display:inline-block;background:linear-gradient(180deg,#fff2c4,#f5b93a);-webkit-background-clip:text;background-clip:text;color:transparent}\
.cg-in-sub{margin:0;font-size:13px;font-weight:700;color:rgba(238,242,247,.7)}\
.cg-in-go{position:absolute;bottom:6%;left:50%;margin-left:-90px;width:180px}\
.cg-intro.css .cg-in-truck{animation:cgDrive 1s cubic-bezier(.2,.9,.2,1)}\
.cg-intro.css .cg-in-title{animation:cgPop .7s .3s both}\
.cg-load{padding:40px 10px;text-align:center;font-size:13px;color:rgba(238,242,247,.6)}\
@media (prefers-reduced-motion:reduce){.cg-road i,.cg-veh-in,.cg-call,.cg-in-road i{animation:none}}\
';

function html(){
  return '<div class="cg" id="cgRoot">'+
    '<div class="cg-top"><span class="vic" id="cgVehTop">🚶</span><span class="rk"><b id="cgRank">수습 기사</b><i id="cgRankSub"></i></span>'+
      '<span class="cg-cur"><span title="별점">⭐ <b id="cgStar">0</b></span><span title="명성">🏅 <b id="cgFame">0</b></span>'+
      '<button type="button" class="cg-snd" data-cg="snd" aria-label="소리 켜기 끄기">'+(sndOn()?'🔊':'🔇')+'</button></span></div>'+
    '<div class="cg-money"><small>내 정산금</small><b class="mv" id="cgMoney">0원</b>'+
      '<div class="cg-rates"><span>초당 <b id="cgCps">0원</b></span><span>터치당 <b id="cgTapV">1원</b></span></div></div>'+
    '<div class="cg-scene" id="cgScene" data-sc="0" role="button" tabindex="0" aria-label="택배 상자를 눌러 배송하기">'+
      '<div class="cg-stars"></div><div class="cg-city"></div><div class="cg-road"><i></i></div>'+
      '<div class="cg-veh" id="cgVeh"><span class="cg-veh-in">🚶</span></div>'+
      '<div class="cg-box" id="cgBox"><span class="cg-box-in">📦</span></div>'+
      '<div class="cg-hint" id="cgHint">상자를 톡톡 눌러서 배송해요 · 50번째마다 단골 팁</div>'+
      '<div class="cg-fx" id="cgFx"></div>'+
      '<button type="button" class="cg-call" id="cgCall" data-cg="call" hidden>📞<b>급한 콜!</b></button>'+
      '<div class="cg-ban" id="cgBan" hidden></div>'+
    '</div>'+
    '<div class="cg-rush"><i id="cgRushBar"></i><span id="cgRushTx">피크 게이지 0%</span></div>'+
    '<div class="cg-buffs" id="cgBuffs"></div>'+
    '<div class="cg-ms" id="cgMs"></div>'+
    '<div class="cg-tabs" role="tablist" aria-label="성장 메뉴">'+
      '<button type="button" class="cg-tab on" data-tab="eq" role="tab" aria-selected="true">🧤 장비</button>'+
      '<button type="button" class="cg-tab" data-tab="hp" role="tab" aria-selected="false">🧑 직원</button>'+
      '<button type="button" class="cg-tab" data-tab="veh" role="tab" aria-selected="false">🚚 차량</button>'+
      '<button type="button" class="cg-tab" data-tab="shop" role="tab" aria-selected="false">⭐ 상점</button>'+
      '<button type="button" class="cg-tab" data-tab="rec" role="tab" aria-selected="false">🏆 기록</button>'+
    '</div>'+
    '<div class="cg-qty" id="cgQty"><button type="button" class="cg-q on" data-q="1">×1</button><button type="button" class="cg-q" data-q="10">×10</button><button type="button" class="cg-q" data-q="100">×100</button><button type="button" class="cg-q" data-q="max">MAX</button></div>'+
    '<div class="cg-list" id="cgList"></div>'+
    '<p class="cg-note">게임 정산금·별점·명성은 이 게임 안에서만 쓰는 점수예요. 퀵플렉스 EXP나 실제 돈과는 관계없어요.</p>'+
    '<div class="cg-modal" id="cgModal" hidden><div class="cg-mbox" id="cgModalBox"></div></div>'+
    '<div class="cg-intro" id="cgIntro" hidden></div>'+
  '</div>';
}

function bind(){
  var sc=$('#cgScene');
  sc.addEventListener('pointerdown',function(e){
    if(e.target&&e.target.closest&&e.target.closest('.cg-call')) return;
    if(e.pointerType==='mouse'&&e.button!==0) return;
    var r=sc.getBoundingClientRect();
    doTap(e.clientX-r.left,e.clientY-r.top,false);
    var h=$('#cgHint'); if(h&&S.st.taps>30&&!h.hidden){ h.hidden=true; }
  });
  var lst=$('#cgList');
  lst.addEventListener('pointerdown',function(){ T.hold=Date.now()+1500; });
  lst.addEventListener('pointerup',function(){ T.hold=Date.now()+250; });
  lst.addEventListener('pointercancel',function(){ T.hold=0; });
  sc.addEventListener('keydown',function(e){ if(e.key===' '||e.key==='Enter'){ e.preventDefault(); doTap(null,null,false); } });
  ROOT.addEventListener('click',function(e){
    var t=e.target&&e.target.closest?e.target.closest('[data-cg],[data-tab],[data-q]'):null;
    if(!t||!ROOT.contains(t)) return;
    if(t.hasAttribute('data-tab')){ setTab(t.getAttribute('data-tab')); return; }
    if(t.hasAttribute('data-q')){ var q=t.getAttribute('data-q'); setQty(q==='max'?'max':parseInt(q,10)); return; }
    var a=t.getAttribute('data-cg'), i=t.getAttribute('data-i');
    if(t.getAttribute('aria-disabled')==='true'&&a!=='rb'){ mo(t,{x:[0,-5,5,-3,0]},{duration:0.3}); return; }
    var ok=true;
    if(a==='eq') ok=buyEq(parseInt(i,10),T.qty);
    else if(a==='hp') ok=buyHp(parseInt(i,10),T.qty);
    else if(a==='veh') ok=buyVeh();
    else if(a==='perk') ok=buyPerk(i);
    else if(a==='call') takeCall();
    else if(a==='snd'){ try{ localStorage.setItem(SNDKEY,sndOn()?'0':'1'); }catch(e2){} t.textContent=sndOn()?'🔊':'🔇'; if(sndOn()) sTap(); }
    else if(a==='close') closeModal();
    else if(a==='away'){ if(T.awayV>0){ earn(T.awayV); T.awayV=0; sWin(); var sc2=$('#cgScene'); if(sc2){ var r2=sc2.getBoundingClientRect(); burst(r2.width/2,r2.height/2,14,['💵','🪙','📦']); } save(); touch(true); } closeModal(); }
    else if(a==='att'){ if(S.day&&!S.day.att){ S.day.att=1; S.star+=ATT[(S.day.streak-1)%7]; checkAch(); save(); touch(true); } closeModal(); paintAll(); }
    else if(a==='ms'){ var m=S.day&&S.day.ms[parseInt(i,10)]; if(m&&m.p>=m.goal&&!m.c){ m.c=1; S.star+=2; sWin(); save(); touch(true); paintMs(); paintTop(true); toast('⭐ 별점 +2'); } }
    else if(a==='msb'){ if(S.day&&!S.day.bonus&&S.day.ms.every(function(x){ return x.c; })){ S.day.bonus=1; S.star+=3; sWin(); save(); touch(true); paintMs(); paintTop(true); banner('<b>🎁 오늘 미션 완료!</b><i>⭐ +3</i>','ach',1600); } }
    else if(a==='rb'){ if(canRebirth()) confirmRebirth(); else toast('윙바디 트럭을 사면 새 출발이 열려요'); }
    else if(a==='rbgo') rebirth();
    else if(a==='introgo'){ if(T.introEnd) T.introEnd(); }
    if(ok===false){ mo(t,{x:[0,-5,5,-3,0]},{duration:0.3}); }
    else if(t.classList.contains('cg-buy')) mo(t,{scale:[0.9,1.06,1]},{type:'spring',stiffness:700,damping:18});
  });
}

/* ---------------- 바깥(퀵플렉스 본문)과 이어지는 부분 ---------------- */
function mount(sec,api){
  API=api||{};
  if(!document.getElementById('cgStyle')){ var st=document.createElement('style'); st.id='cgStyle'; st.textContent=CSS; document.head.appendChild(st); }
  sec.innerHTML=html();
  ROOT=sec.querySelector('#cgRoot');
  S=load(); T.rank=rankOf(S.st.earnAll);
  calc();
  bind();
  T.mounted=true;
  document.addEventListener('visibilitychange',onVis);
  window.addEventListener('pagehide',function(){ if(T.on){ S.seen=Date.now(); save(); } });
  try{ if(API.libs) API.libs().then(function(L){ if(L){ LIB.anime=L.anime||null; LIB.motion=L.motion||null; } }); }catch(e){}
}
function enter(){
  if(!ROOT) return;
  T.entered=true;
  if(T.on&&S){ S.seen=Date.now(); save(); }
  S=load(); T.rank=rankOf(S.st.earnAll);
  paintAll();
  var go=function(){
    if(!T.entered) return;
    if(!S.intro) intro(true);
    else if(!T.introDone) intro(false);
    else afterIntro();
  };
  /* 움직임 라이브러리를 잠깐(최대 0.9초) 기다렸다가 인트로를 띄워요. 못 받으면 CSS 연출로 */
  var waited=false, t=setTimeout(function(){ if(!waited){ waited=true; go(); } },900);
  try{ if(API.libs) API.libs().then(function(L){ if(L){ LIB.anime=L.anime||null; LIB.motion=L.motion||null; } if(!waited){ waited=true; clearTimeout(t); go(); } },function(){}); else { waited=true; clearTimeout(t); go(); } }catch(e){ waited=true; clearTimeout(t); go(); }
}
function leave(){
  T.entered=false;
  if(T.awayV>0&&S){ earn(T.awayV); T.awayV=0; }
  stop();
  closeModalNow();
  touch(true);
}
function closeModalNow(){ var m=$('#cgModal'); if(m) m.hidden=true; T.modalOpen=false; T.modalQ=[]; }
function flush(){ if(S&&T.mounted){ if(T.on) S.seen=Date.now(); save(); } }
function reload(){
  if(!T.mounted) return;
  S=load(); T.rank=rankOf(S.st.earnAll); calc();
  if(T.entered) paintAll();
}
window.QFCourier={mount:mount,enter:enter,leave:leave,flush:flush,reload:reload,_t:{S:function(){ return S; },T:T,calc:calc,fmt:fmt,costN:costN,maxN:maxN,EQUIP:EQUIP,HELP:HELP,VEH:VEH,norm:norm}};
})();
