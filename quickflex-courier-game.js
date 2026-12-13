/* 🚚 택배기사 키우기 · 퀵플렉스 라운지 방치형 성장 게임 (2판 · 2026.12.12)
   - 퀵플렉스 본문(quickflex.html)의 mgDefine('courier')가 라운지에서 열 때만 이 파일을 불러와요.
   - 게임을 열면 화면을 꽉 채우는 몰입 모드로 바뀌어요 (지원하는 브라우저에선 진짜 전체화면도).
   - 저장: localStorage 'qf_courier_v1' (1판 저장 그대로 이어져요. 본문이 계정 동기화 묶음 data.courier로 실어 보내요).
   - 소리: 배경음악과 효과음을 Web Audio로 직접 만들어요. 외부 음원 파일은 쓰지 않아요.
   - 움직임: 큰 연출은 Anime.js, 버튼·탭·화면 전환은 Motion (CDN이 막히면 CSS만).
   - 게임 안 돈(정산금)·별점·명성·투자는 퀵플렉스 EXP나 실제 돈과 관계없어요. */
(function(){
'use strict';
var KEY='qf_courier_v1', SNDKEY='qf_courier_snd', VER=2;
var API=null, ROOT=null, S=null, LIB={anime:null,motion:null};
var T={on:false,timer:0,last:0,wall:0,saveAt:0,touchAt:0,tab:'eq',qty:1,rush:0,rushAt:0,peakUntil:0,
  buffs:{cps:null,tap:null},call:null,callNext:0,tapTimes:[],autoAcc:0,cache:null,listAt:0,fx:0,introDone:false,
  shown:{money:-1,cps:-1,tap:-1},bumpAt:0,modalQ:[],modalOpen:false,earnMs:0,tipN:0,achAt:0,rank:-1,listH:'',hold:0,awayNotice:false,awayShown:0};

/* ---------------- 데이터 ---------------- */
var EQUIP=[
  {ic:'🧤',n:'목장갑',d:'손에 착 감겨서 상자가 안 미끄러져요',c0:15,g:1.20,a:1},
  {ic:'👟',n:'쿠션 운동화',d:'계단 오르내리기가 가벼워져요',c0:250,g:1.20,a:5},
  {ic:'🛒',n:'접이식 핸드카트',d:'한 번에 여러 상자를 끌어요',c0:5000,g:1.21,a:30},
  {ic:'📟',n:'스마트 스캐너',d:'송장 찍는 시간이 반으로',c0:1e5,g:1.21,a:180},
  {ic:'🗺️',n:'경로 최적화 앱',d:'헛걸음 없는 동선',c0:2.5e6,g:1.22,a:1100},
  {ic:'💪',n:'아이언 손목보호대',d:'무거운 생수 박스도 거뜬',c0:7e7,g:1.22,a:7000},
  {ic:'🦺',n:'파워 어시스트 슈트',d:'허리 부담 0, 속도 2배',c0:2e9,g:1.23,a:45000},
  {ic:'🕶️',n:'AR 배송 안경',d:'동·호수가 눈앞에 떠요',c0:6e10,g:1.23,a:3e5}
];
var HELP=[
  {ic:'🧒',n:'이웃집 알바생',d:'방학 동안 분류를 도와줘요',c0:50,g:1.17,r:0.8},
  {ic:'👮',n:'단골 경비원 아저씨',d:'부재중 택배를 맡아 줘요',c0:600,g:1.17,r:6},
  {ic:'🧑',n:'신입 기사',d:'열정 하나는 최고',c0:7500,g:1.17,r:45},
  {ic:'🧔',n:'베테랑 기사',d:'골목 지도가 머릿속에',c0:1e5,g:1.17,r:360},
  {ic:'🤖',n:'분류 도우미 로봇',d:'새벽 분류를 대신해요',c0:1.4e6,g:1.17,r:2800},
  {ic:'😎',n:'배송 팀장',d:'구역 배분의 달인',c0:2e7,g:1.17,r:22000},
  {ic:'👔',n:'지역 지점장',d:'동네 물량을 통째로',c0:3.3e8,g:1.17,r:180000},
  {ic:'🚐',n:'자율주행 밴',d:'밤새 혼자 달려요',c0:5.1e9,g:1.17,r:1.5e6},
  {ic:'🛸',n:'물류 드론 편대',d:'옥상에서 옥상으로',c0:8.5e10,g:1.17,r:1.3e7},
  {ic:'🚀',n:'우주 택배선',d:'궤도 위 택배 허브',c0:1.5e12,g:1.17,r:1.1e8},
  {ic:'🌀',n:'순간이동 게이트',d:'보내는 순간 도착',c0:3e13,g:1.17,r:1e9}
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
var AWAY_BASE_RATE=0.4;
var PERKS=[
  {id:'boost',ic:'💰',n:'단가 협상',d:'모든 수익 +10%',max:999,cost:function(l){ return Math.round(12*Math.pow(1.32,l)); }},
  {id:'auto',ic:'👆',n:'손가락 알바',d:'1초마다 자동 배송 +1번',max:10,cost:function(l){ return 8+l*6; }},
  {id:'off',ic:'🌙',n:'야간 근무',d:'자리 비움 기본 적립 시간 +1시간',max:10,cost:function(l){ return 5+l*5; }},
  {id:'offr',ic:'🛌',n:'숙면 보너스',d:'자리 비움 수익 효율 +6%p (기본 '+Math.round(AWAY_BASE_RATE*100)+'%)',max:5,cost:function(l){ return 10+l*10; }},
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


/* ---------------- 이야기 · 승진 (수습 기사 → 회사 대표) ---------------- */
var PPL={
  park:{ic:'🧔',n:'박 반장',c:'#ffb36b'},
  doyun:{ic:'😏',n:'라이벌 도윤',c:'#7fb8ff'},
  minji:{ic:'👩',n:'분류장 민지',c:'#ff8fc3'},
  gran:{ic:'👵',n:'503호 할머니',c:'#b8f08f'},
  me:{ic:'🙋',n:'나',c:'#ffe7a3'}
};
/* t: 지금까지 번 돈(새 출발해도 이어져요) · un: 이 단계에서 열리는 것 */
var CAREER=[
  {t:0,n:'수습 기사',un:[],sc:[['park','오늘이 첫날이지? 장갑 끼고, 상자는 톡톡 두드려서 송장부터 확인해.'],['minji','난 분류장 민지! 몇 번 두드리면 배송 완료야. 연타하면 콤보도 붙어!']]},
  {t:300,n:'신입 기사',un:['hire'],sc:[['park','첫 주 버텼네? 혼자선 물량 못 쳐. 동네 알바 하나 붙여 줄게.'],['minji','이제 직원 탭이 열렸어! 쉬는 동안에도 걔들이 배송해 준대.']]},
  {t:8e3,n:'정식 기사',un:['veh','call','home'],sc:[['doyun','어이 신입, 아직도 걸어 다녀? 난 벌써 스쿠터 탄다고.'],['gran','기사 양반, 늘 고마워요. 귤 하나 가져가요 🍊'],['park','급한 콜도 들어오기 시작할 거다. 📞 뜨면 바로 잡아.']]},
  {t:2e5,n:'베테랑 기사',un:['rush'],sc:[['park','새벽 분류가 밀렸다. 손 빠른 놈 찾는데… 너다.'],['minji','분류 러시! 색이랑 글자 보고 레인에 착착 넣으면 돼. 기록 깨 봐!']]},
  {t:1e7,n:'배송 팀장',un:['event','bldg'],sc:[['minji','팀장님이라니! 이제 구역 사건 사고는 다 네 담당이야 ㅋㅋ'],['doyun','…축하는 한다. 다음엔 내가 먼저야.']]},
  {t:5e8,n:'영업소 소장',un:['inv'],sc:[['park','내가 처음 소장 됐을 때보다 빠르네. 사람 챙기는 건 잊지 마라.'],['gran','소장님 됐다면서요? 그래도 우리 집은 직접 와 줘요 🍊🍊']]},
  {t:5e10,n:'지점장',un:[],sc:[['doyun','솔직히 인정한다. …나 네 지점으로 옮겨도 되냐?'],['minji','도윤 씨가 고개 숙이는 날이 오다니! 사진 찍어 둘걸.']]},
  {t:5e12,n:'물류 본부장',un:[],sc:[['gran','TV에 나오던데? 우리 기사 양반이 본부장이래!'],['park','이제 숫자 말고 사람을 봐라. 그게 본부장 일이다.']]},
  {t:1e15,n:'대표',un:['ceo'],sc:[['park','이제 네 회사다. 이름 하나 멋지게 지어 봐.'],['doyun','첫 직원은 나다. 연봉 협상은… 나중에.']]},
  {t:1e18,n:'그룹 회장',un:[],sc:[['minji','분류장 새내기들이 다 네 얘기해. 전설이래, 전설!'],['gran','회장님, 귤은 여전히 503호에 있어요.']]},
  {t:1e22,n:'우주 물류 대표',un:[],sc:[['doyun','달까지 당일 배송이라니… 졌다, 완전히.'],['park','첫날 끼던 목장갑 기억나냐? 그게 시작이었다.'],['me','다음 목적지는… 화성 503호!']]}
];
var UNLOCK_N={hire:'🧑 직원 고용',veh:'🚚 차량',call:'📞 급한 콜',rush:'🎯 분류 러시',event:'🎲 구역 사건',ceo:'🏢 내 회사 이름 짓기',home:'🏠 내 집 마련',bldg:'🏢 월세 건물',inv:'📈 가상 투자'};
var RANKS=CAREER;
function unlockAt(k){ for(var i=0;i<CAREER.length;i++){ if(CAREER[i].un.indexOf(k)>=0) return i; } return 0; }

/* ---------------- 구역 (차량이 커질수록 세상이 넓어져요) ---------------- */
var ZONES=[
  {n:'우리 동네 골목',deco:['🏠','🌳','🏡','🏪','🌳','🏠','🏡','⛪','🌳']},
  {n:'신도시 아파트 단지',deco:['🏢','🌳','🏢','🏬','🏢','🏫','🌳','🏢','🏥']},
  {n:'도심 오피스 거리',deco:['🏙️','🏦','🏢','🏨','🏛️','🏢','🏙️','🏬','🏢']},
  {n:'초대형 물류 허브',deco:['🏭','🏗️','📦','🏭','🚛','🏗️','🏭','📦','🏭']},
  {n:'궤도 배송 정거장',deco:['🪐','🛰️','🌙','✨','🚀','🌍','🛰️','✨','🌕']}
];
function addrOf(sc){
  var r=function(a,b){ return a+Math.floor(Math.random()*(b-a+1)); };
  if(sc===0) return '행복골목 '+r(1,9)+'길 '+r(2,48);
  if(sc===1) return '푸른마을 '+r(101,118)+'동 '+r(2,25)+'0'+r(1,4)+'호';
  if(sc===2) return '스카이타워 '+r(5,62)+'층';
  if(sc===3) return '메가허브 '+'ABCDEFG'.charAt(r(0,6))+'-'+r(1,40)+' 도크';
  return '궤도정거장 '+r(1,12)+'번 모듈';
}

/* ---------------- 택배 종류 ---------------- */
var PARCELS=[
  {id:'n',ic:'📦',n:'일반 택배',need:[4,6],x:1,w:56},
  {id:'s',ic:'💌',n:'손편지 한 통',need:[2,2],x:0.7,w:9},
  {id:'f',ic:'🥬',n:'새벽 신선식품',need:[5,7],x:1.5,w:13,fresh:4},
  {id:'g',ic:'🍷',n:'파손 주의',need:[6,8],x:2,w:9},
  {id:'b',ic:'🛋️',n:'대형 가구',need:[12,16],x:3.4,w:7},
  {id:'v',ic:'💎',n:'VIP 소포',need:[8,10],x:5,w:2.6,star:1},
  {id:'o',ic:'🎁',n:'황금 선물상자',need:[10,10],x:4,w:1.6,box:1}
];

/* ---------------- 동료 카드 (선물상자에서 나와요) ---------------- */
var RAR={C:{n:'일반',w:58},R:{n:'희귀',w:29},E:{n:'영웅',w:10},L:{n:'전설',w:3}};
var CARDS=[
  {id:'cat',r:'C',ic:'🐈',n:'골목 고양이 나비',b:'tap',v:0.04},
  {id:'side',r:'C',ic:'🍙',n:'반찬 가게 사장님',b:'cps',v:0.04},
  {id:'snack',r:'C',ic:'🧑‍🍳',n:'분식집 이모',b:'del',v:0.08},
  {id:'dog',r:'C',ic:'🐕',n:'동네 강아지 콩이',b:'combo',v:80},
  {id:'kid',r:'C',ic:'🧒',n:'인사 잘하는 꼬마',b:'tap',v:0.04},
  {id:'chief',r:'C',ic:'👷',n:'공사장 반장님',b:'cps',v:0.04},
  {id:'lift',r:'R',ic:'🧑‍🔧',n:'엘리베이터 기사님',b:'cps',v:0.1},
  {id:'post',r:'R',ic:'📮',n:'우체국 동기',b:'del',v:0.2},
  {id:'rider',r:'R',ic:'🏍️',n:'퀵 라이더 형',b:'tap',v:0.1},
  {id:'cvs',r:'R',ic:'🏪',n:'편의점 야간 알바',b:'call',v:0.2},
  {id:'map',r:'E',ic:'🧓',n:'골목 지도 할아버지',b:'all',v:0.12},
  {id:'ai',r:'E',ic:'🤖',n:'AI 배차 비서',b:'off',v:0.08},
  {id:'fox',r:'E',ic:'🦊',n:'새벽의 질주자',b:'peak',v:2},
  {id:'drag',r:'L',ic:'🐉',n:'물류의 수호신',b:'all',v:0.3},
  {id:'king',r:'L',ic:'👑',n:'전설의 택배왕',b:'gold',v:0.8},
  {id:'comet',r:'L',ic:'🌠',n:'별똥별 배달부',b:'cps',v:0.35}
];
var CARD_B={tap:'터치 수익',cps:'자동 수익',del:'배송 완료 보너스',combo:'콤보 유지 시간',call:'급한 콜·사건 보상',all:'모든 수익',off:'자리 비움 효율',peak:'피크 타임',gold:'황금 상자 확률'};
function cardLv(id){ var n=(S&&S.col&&S.col[id])||0; return Math.min(5,n); }
function cardEff(c,lv){ return lv?c.v*(1+0.5*(lv-1)):0; }
function cardB(b){ var s=0; for(var i=0;i<CARDS.length;i++){ if(CARDS[i].b===b) s+=cardEff(CARDS[i],cardLv(CARDS[i].id)); } return s+tmB(b); }
function cardTxt(c,lv){
  var e=cardEff(c,Math.max(1,lv));
  if(c.b==='combo') return CARD_B[c.b]+' +'+(e/1000).toFixed(2)+'초';
  if(c.b==='peak') return CARD_B[c.b]+' +'+e+'초';
  return CARD_B[c.b]+' +'+Math.round(e*100)+'%';
}
function cardsOwned(){ var n=0; for(var i=0;i<CARDS.length;i++) if(cardLv(CARDS[i].id)) n++; return n; }

/* ---------------- 자산: 내 집 · 월세 건물 · 가상 투자 (모두 게임 안 정산금으로만) ---------------- */
var HOMES=[
  {ic:'🛏️',n:'찜질방 생활',c:0,d:'아직 내 방이 없어요'},
  {ic:'🚪',n:'고시원 한 칸',c:2e4,d:'그래도 내 문이 생겼어요'},
  {ic:'🏚️',n:'반지하 원룸',c:6e5,d:'창문으로 발이 보여요'},
  {ic:'🏘️',n:'역세권 오피스텔',c:2.5e7,d:'출근길이 10분 줄었어요'},
  {ic:'🏢',n:'신축 아파트 34평',c:1.2e9,d:'드디어 내 집 마련'},
  {ic:'🏡',n:'마당 있는 전원주택',c:7e10,d:'강아지 콩이도 데려왔어요'},
  {ic:'🌇',n:'한강뷰 펜트하우스',c:5e12,d:'창밖이 전부 야경'},
  {ic:'🛸',n:'궤도 위 스위트룸',c:4e14,d:'지구가 창문에 걸려 있어요'}
];
/* 집 한 단계마다: 터치 수익 +25% · 자리 비움 최대 +1시간 · 월세 보관 +30분 */
var BLDG=[
  {ic:'🏪',n:'골목 편의점 상가',c0:1.5e5,g:1.22,r:600},
  {ic:'🏠',n:'원룸 건물',c0:4e6,g:1.22,r:1.2e4},
  {ic:'🏬',n:'역 앞 꼬마빌딩',c0:1e8,g:1.22,r:2.6e5},
  {ic:'🏢',n:'강남 오피스 빌딩',c0:2.8e9,g:1.22,r:6e6},
  {ic:'🏭',n:'물류 창고 단지',c0:8e10,g:1.22,r:1.4e8},
  {ic:'🗼',n:'랜드마크 타워',c0:2.6e12,g:1.22,r:3.6e9},
  {ic:'🛗',n:'우주 엘리베이터',c0:9e13,g:1.22,r:1e11}
];
var FUNDS=[
  {id:'tan',ic:'🍊',n:'제주 귤농장 펀드',vol:0.012,dr:0.00012,d:'느리지만 꾸준해요'},
  {id:'app',ic:'🛵',n:'배달앱 성장주',vol:0.03,dr:0.00018,d:'뉴스에 따라 출렁여요'},
  {id:'sky',ic:'🚀',n:'우주항공 테마',vol:0.055,dr:0.00022,d:'오르면 크게, 내리면 아프게'},
  {id:'coin',ic:'🪙',n:'택배코인',vol:0.09,dr:0.0002,d:'하루에도 천국과 지옥'}
];
var NEWS=[
  ['tan',1,'🍊 올겨울 귤 대풍년! 귤농장 펀드 상승'],['tan',-1,'🌀 태풍 소식에 귤농장 펀드 주춤'],
  ['app',1,'🛵 배달앱 주문 역대 최고! 성장주 급등'],['app',-1,'📉 배달 수수료 논란에 성장주 하락'],
  ['sky',1,'🚀 화성 택배 시험 발사 성공! 우주항공 테마 폭등'],['sky',-1,'💥 시험 발사 연기에 우주항공 테마 급락'],
  ['coin',1,'🪙 택배코인, 503호 할머니도 샀다는 소문에 폭등'],['coin',-1,'🧊 택배코인 거래소 점검… 코인 폭락']
];

/* 2판: 첫 업그레이드를 더 빨리 (목장갑 15→10원, 알바생 50→40원) */
EQUIP[0].c0=10; HELP[0].c0=40;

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
function load(){ var o=null; try{ o=JSON.parse(localStorage.getItem(KEY)||'null'); }catch(e){} return norm(o); }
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
function achN(){ var n=0; for(var k in S.ach) n++; return n; }
function peakOn(){ return Date.now()<T.peakUntil; }
function buffX(k){ var b=T.buffs[k]; if(b&&Date.now()<b.until) return b.x; T.buffs[k]=null; return 1; }
function C(){ return T.cache||calc(); }
function rankOf(e){ var r=0; for(var i=0;i<RANKS.length;i++){ if(e>=RANKS[i].t) r=i; } return r; }
function earn(v,fromTap){
  if(!(v>0)) return;
  S.m+=v; S.st.earnAll+=v; S.st.earnRun+=v;
  msProg('earn',v);
  var r=rankOf(S.st.earnAll);
  if(r>T.rank){ var old=T.rank; T.rank=r; if(old>=0) rankUp(r); }
}

/* ---------------- 하루 · 출근 · 미션 ---------------- */
function rnd(seed){ var x=Math.sin(seed)*10000; return x-Math.floor(x); }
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

/* ---------------- 소리 (Web Audio로 직접 만든 효과음과 배경음악 · 외부 음원 없음) ---------------- */
var SND={sfx:1,bgm:1,sv:0.8,bv:0.45};
(function(){ try{ var v=localStorage.getItem(SNDKEY); if(v==='0'){ SND.sfx=0; SND.bgm=0; } else if(v&&v.charAt(0)==='{'){ var o=JSON.parse(v); for(var k in SND) if(o[k]!=null) SND[k]=Number(o[k]); } }catch(e){} })();
function sndSave(){ try{ localStorage.setItem(SNDKEY,JSON.stringify(SND)); }catch(e){} }
function sndOn(){ return !!SND.sfx; }
var AU={ctx:null,sfx:null,bgm:null,nb:null,unlocked:false,timer:0,next:0,step:0,fever:false,zone:0};
function auInit(){
  if(AU.ctx) return AU.ctx;
  var Ctx=window.AudioContext||window.webkitAudioContext; if(!Ctx) return null;
  try{
    var c=new Ctx(), comp=c.createDynamicsCompressor(), m=c.createGain();
    comp.threshold.value=-14; comp.ratio.value=4; m.gain.value=0.9;
    m.connect(comp); comp.connect(c.destination);
    AU.sfx=c.createGain(); AU.sfx.gain.value=SND.sfx?SND.sv:0; AU.sfx.connect(m);
    AU.bgm=c.createGain(); AU.bgm.gain.value=SND.bgm?SND.bv*0.55:0; AU.bgm.connect(m);
    var len=c.sampleRate, buf=c.createBuffer(1,len,c.sampleRate), d=buf.getChannelData(0);
    for(var i=0;i<len;i++) d[i]=Math.random()*2-1;
    AU.nb=buf; AU.ctx=c;
  }catch(e){ AU.ctx=null; }
  return AU.ctx;
}
function auUnlock(){
  var c=auInit(); if(!c) return;
  if(c.state==='suspended'){ try{ c.resume(); }catch(e){} }
  if(!AU.unlocked){ AU.unlocked=true; if(T.on) bgmStart(); }
}
function auApply(){
  if(!AU.ctx) return;
  var t=AU.ctx.currentTime;
  AU.sfx.gain.setTargetAtTime(SND.sfx?SND.sv:0,t,0.05);
  AU.bgm.gain.setTargetAtTime(SND.bgm?SND.bv*0.55:0,t,0.08);
  if(SND.bgm&&T.on) bgmStart(); else if(!SND.bgm) bgmStop();
}
/* 기본 음 하나: f 주파수, d 길이(초), o 옵션 */
function tone(f,d,o){
  o=o||{};
  var c=AU.ctx; if(!c||c.state!=='running') return;
  if(o.bus!=='bgm'&&!SND.sfx) return;
  try{
    var t=(o.t!=null?o.t:c.currentTime)+(o.at||0), osc=c.createOscillator(), g=c.createGain(), v=o.v||0.12, a=o.a||0.005;
    osc.type=o.w||'triangle';
    osc.frequency.setValueAtTime(f,t);
    if(o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20,o.to),t+d);
    if(o.det) osc.detune.setValueAtTime(o.det,t);
    g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(v,t+a); g.gain.exponentialRampToValueAtTime(0.0001,t+d);
    osc.connect(g); g.connect(o.bus==='bgm'?AU.bgm:AU.sfx); osc.start(t); osc.stop(t+d+0.03);
  }catch(e){}
}
function noise(d,o){
  o=o||{};
  var c=AU.ctx; if(!c||c.state!=='running'||!AU.nb) return;
  if(o.bus!=='bgm'&&!SND.sfx) return;
  try{
    var t=(o.t!=null?o.t:c.currentTime)+(o.at||0), s=c.createBufferSource(), f=c.createBiquadFilter(), g=c.createGain();
    s.buffer=AU.nb; f.type=o.ft||'highpass'; f.frequency.value=o.fq||6000; if(o.q) f.Q.value=o.q;
    g.gain.setValueAtTime(o.v||0.08,t); g.gain.exponentialRampToValueAtTime(0.0001,t+d);
    s.connect(f); f.connect(g); g.connect(o.bus==='bgm'?AU.bgm:AU.sfx); s.start(t,Math.random()*0.5); s.stop(t+d+0.02);
  }catch(e){}
}
function hz(semi){ return 261.63*Math.pow(2,semi/12); } /* 0 = 도(C4) */
var PENTA=[0,2,4,7,9,12,14,16,19,21,24,26,28,31];
function vib(p){ try{ if(navigator.vibrate) navigator.vibrate(p); }catch(e){} }

function sTap(combo){
  var i=Math.min(PENTA.length-1,Math.floor((combo||0)/5)), f=hz(12+PENTA[i]);
  tone(f,0.07,{w:'triangle',v:0.1});
  tone(f*2,0.03,{w:'square',v:0.018});
  if(peakOn()) tone(f*1.5,0.05,{w:'sine',v:0.04,at:0.02});
}
function sCoin(){ tone(hz(35),0.05,{w:'square',v:0.05}); tone(hz(40),0.16,{w:'square',v:0.05,at:0.05}); }
function sDel(){ tone(hz(28),0.16,{w:'sine',v:0.14}); tone(hz(24),0.3,{w:'sine',v:0.13,at:0.14}); tone(hz(40),0.12,{w:'square',v:0.03,at:0.05}); }
function sBuy(){ noise(0.05,{v:0.06,fq:5000}); tone(hz(31),0.06,{w:'square',v:0.045,at:0.02}); tone(hz(36),0.14,{w:'square',v:0.045,at:0.08}); }
function sClick(){ tone(hz(24),0.03,{w:'triangle',v:0.05}); }
function sWin(){ [0,4,7,12].forEach(function(s,i){ tone(hz(12+s),0.2,{w:'triangle',v:0.1,at:i*0.07}); tone(hz(24+s),0.12,{w:'square',v:0.02,at:i*0.07}); }); }
function sLevel(){
  [0,4,7,12,16,19,24].forEach(function(s,i){ tone(hz(12+s),0.16,{w:'square',v:0.05,at:i*0.06}); });
  [0,4,7].forEach(function(s){ tone(hz(24+s),0.7,{w:'triangle',v:0.07,at:0.46}); });
  noise(0.5,{v:0.04,fq:8000,at:0.46});
}
function sPeak(){ tone(220,0.45,{w:'sawtooth',v:0.05,to:1400}); [0,4,7,11].forEach(function(s){ tone(hz(24+s),0.35,{w:'square',v:0.03,at:0.42}); }); noise(0.3,{v:0.05,fq:7000,at:0.42}); }
function sCall(){ for(var i=0;i<3;i++){ tone(1320,0.07,{w:'square',v:0.04,at:i*0.16}); tone(1046,0.07,{w:'square',v:0.04,at:i*0.16+0.08}); } }
function sEvent(){ tone(hz(-5),0.25,{w:'triangle',v:0.12}); tone(hz(-2),0.4,{w:'triangle',v:0.12,at:0.2}); tone(hz(31),0.2,{w:'sine',v:0.04,at:0.45}); }
function sShake(){ for(var i=0;i<8;i++) noise(0.04,{v:0.05+i*0.008,ft:'bandpass',fq:1800,q:1.2,at:i*0.085-i*i*0.002}); }
function sReveal(r){
  var n={C:2,R:3,E:5,L:8}[r]||2, sc=[0,4,7,12,16,19,24,28];
  for(var i=0;i<n;i++) tone(hz(12+sc[i]),0.25,{w:'triangle',v:0.1,at:i*0.06});
  if(r==='E'||r==='L'){ noise(0.6,{v:0.04,fq:9000,at:0.1}); [0,4,7].forEach(function(s){ tone(hz(24+s),0.9,{w:'sine',v:0.06,at:n*0.06}); }); }
  if(r==='L'){ tone(180,0.6,{w:'sawtooth',v:0.04,to:900}); [0,4,7,11,14].forEach(function(s){ tone(hz(12+s),1.4,{w:'triangle',v:0.05,at:0.6}); }); }
}
function sCount(go){ tone(go?1760:880,go?0.25:0.1,{w:'square',v:0.05}); }
function sOK(st){ var i=Math.min(PENTA.length-1,st||0); tone(hz(12+PENTA[i]),0.08,{w:'triangle',v:0.1}); tone(hz(24+PENTA[i]),0.05,{w:'square',v:0.02}); }
function sBad(){ tone(170,0.22,{w:'sawtooth',v:0.07,to:80}); }
function sCombo(n){ var b=n>=100?7:(n>=50?4:0); [0,4,7,12].forEach(function(s,i){ tone(hz(12+b+s),0.12,{w:'square',v:0.04,at:i*0.05}); }); }
function sTalk(){ tone(hz(19+Math.floor(Math.random()*5)),0.04,{w:'square',v:0.025}); }

/* 배경음악: 직접 쓴 4마디 선율을 구역마다 조를 바꿔 반복해요. 피크 타임에는 빨라지고 드럼이 붙어요 */
var BGM_KEY=[0,2,4,5,7], BGM_LEAD=['square','triangle','square','sawtooth','sine'];
var BGM_CH=[0,9,5,7];
var BGM_MEL=[
  12,null,16,null,19,null,16,null,21,null,19,null,16,null,14,null,
  12,null,null,9,12,null,16,null,14,null,12,null,9,null,null,null,
  9,null,12,null,17,null,16,null,14,null,12,null,14,null,16,null,
  19,null,null,17,16,null,14,null,11,null,14,null,7,null,null,null
];
function bgmStart(){
  if(!SND.bgm||!AU.unlocked||!AU.ctx||AU.timer) return;
  if(AU.ctx.state==='suspended'){ try{ AU.ctx.resume(); }catch(e){} }
  AU.next=AU.ctx.currentTime+0.1;
  AU.timer=setInterval(bgmTick,25);
}
function bgmStop(){ clearInterval(AU.timer); AU.timer=0; }
function bgmTick(){
  var c=AU.ctx; if(!c){ bgmStop(); return; }
  while(AU.next<c.currentTime+0.14){ bgmStep(AU.step,AU.next); AU.step=(AU.step+1)%128; AU.next+=60/(AU.fever?138:108)/4; }
}
function bgmStep(s,t){
  var k=BGM_KEY[AU.zone]||0, bar=Math.floor(s/16)%4, i=s%16, root=BGM_CH[bar]+k, minor=(bar===1);
  var B={t:t,bus:'bgm'};
  /* 베이스 */
  if(i===0||i===6||i===8||i===14) tone(hz(root-24),0.22,{w:'triangle',v:0.16,t:t,bus:'bgm'});
  /* 화음 아르페지오 */
  if(i%2===0){ var ch=[0,minor?3:4,7,12][(i/2)%4]; tone(hz(root+ch),0.12,{w:'square',v:0.022,t:t,bus:'bgm'}); }
  /* 선율: 두 번째 바퀴는 한 옥타브 위 */
  var m=BGM_MEL[(s%64)];
  if(m!=null) tone(hz(m+k+(s>=64?12:0)),0.2,{w:BGM_LEAD[AU.zone]||'square',v:0.045,t:t,bus:'bgm'});
  /* 드럼 */
  if(i%4===2) noise(0.03,{v:AU.fever?0.05:0.025,fq:8000,t:t,bus:'bgm'});
  if(AU.fever||i%8===0){ if(i%4===0) tone(110,0.12,{w:'sine',v:0.18,to:45,t:t,bus:'bgm'}); }
  if(AU.fever&&i%8===4) noise(0.08,{v:0.06,ft:'bandpass',fq:2000,q:0.8,t:t,bus:'bgm'});
  void B;
}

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
  if(fx.childElementCount>36) return;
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
/* ---------------- 행동 ---------------- */
function scheduleCall(){ var f=1-0.1*(S.perk.call||0); T.callNext=Date.now()+(55+Math.random()*60)*1000*f; }
function buyEq(i,n){
  var e=EQUIP[i], lv=S.eq[i]||0;
  if(n==='max') n=maxN(e.c0,e.g,lv,S.m);
  if(n<1) return false;
  var c=costN(e.c0,e.g,lv,n); if(c>S.m+1e-6) return false;
  S.m-=c; S.eq[i]=lv+n; S.st.buys+=n; msProg('buy',n);
  afterBuy(msCount(lv+n)>msCount(lv)?(e.ic+' '+e.n+' Lv.'+(lv+n)+' · 터치 ×1.5!'):'');
  return true;
}
function hpFirstDiscount(i){ return i===3?0.35:i===4?0.45:0; }
function hpCost(i,lv,n){
  var h=HELP[i];
  return costN(h.c0,h.g,lv,n)-(lv===0&&n>0?h.c0*hpFirstDiscount(i):0);
}
function hpMax(i,lv,money){
  var h=HELP[i];
  return maxN(h.c0,h.g,lv,money+(lv===0?h.c0*hpFirstDiscount(i):0));
}
function buyHp(i,n){
  var h=HELP[i], lv=S.hp[i]||0;
  if(n==='max') n=hpMax(i,lv,S.m);
  if(n<1) return false;
  var c=hpCost(i,lv,n); if(c>S.m+1e-6) return false;
  S.m-=c; S.hp[i]=lv+n; S.st.buys+=n; S.st.hire+=n; msProg('buy',n);
  afterBuy(msCount(lv+n)>msCount(lv)?(h.ic+' '+h.n+' '+(lv+n)+'명 · 수익 ×1.5!'):'');
  if(!lv&&typeof hireComic==='function') setTimeout(function(){ hireComic(i); },700);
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
/* ---------------- 업적 · 승급 ---------------- */
function checkAch(){
  var got=[];
  ACH.forEach(function(a){ if(!S.ach[a.id]&&achVal(a)>=a.v){ S.ach[a.id]=Date.now(); S.star+=a.s; got.push(a); } });
  if(got.length){
    calc();
    var a=got[0];
    setTimeout(function(){ banner('<b>🏆 업적 · '+esc(a.n)+'</b><i>⭐ +'+a.s+(got.length>1?(' 외 '+(got.length-1)+'개'):'')+' · 모든 수익 +2%</i>','ach',2200); sLevel(); vib([10,40,10]); },T.banT?400:0);
  }
}
/* ---------------- 자리 비움 수익 ---------------- */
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
  if($('#cgModalBox .cs-panel'))csPause();
  var m=$('#cgModal'); if(!m) return;
  var box=$('#cgModalBox');
  var fin=function(){ m.hidden=true; T.modalOpen=false; if(T.modalQ.length) setTimeout(nextModal,120); };
  if(LIB.motion&&!reduced()){ try{ LIB.motion.animate(box,{opacity:[1,0],y:[0,16]},{duration:0.18}).then(fin,fin); return; }catch(e){} }
  fin();
}
/* Legendary waybills: lasting collection and optional delivery objectives. */
var LEGACY_TARGETS=[0.5,0.15,0.20,0.25,0.30];
var LEGACY_ROUTE=[
 {ic:'🌙',n:'비밀 야간 노선',rank:1,need:4,t:'일반 배송 4건',story:['폐점한 분류장 앞으로 이름 없는 운송장이 왔어요. 지도에 없던 야간 노선을 따라가 봐요.','가로등 없는 첫 골목에 파란 불이 켜졌어요.','야간 경비 아저씨가 뜨거운 캔커피를 건네줬어요.','마지막 상자에서 오래된 달 모양 배지가 달그락거려요.','배지 뒤에 쓰인 글씨: “다음 기사에게 이 길을 남겨 주세요.”']},
 {ic:'🗺️',n:'지도에 없는 골목',rank:2,need:3,t:'콤보 10 이상으로 배송 3건',story:['낡은 골목 지도의 표시를 따라가니 주소 대신 배송 순서가 적혀 있어요. 박자를 놓치지 말아요.','첫 번째 초인종이 울리자 옆집 등도 켜졌어요.','두 번째 문에 남은 메모: “고양이는 배송 완료 도장을 못 찍어요.”','세 집이 연결되자 막다른 길에서 돌아 나갈 지름길이 열렸어요.']},
 {ic:'🏕️',n:'전설 캠프 · 첫 차량 출동',rank:5,need:3,t:'피버 또는 무지개 타임에 배송 3건',story:['전설 캠프 첫날, 후배들의 차량이 모두 같은 시간에 들어왔어요. 가장 정신없는 시간에 같이 출발해요.','첫 상자를 건네자 후배가 배차 순서를 외치기 시작했어요.','트럭 조명이 하나씩 켜지고 캠프 입구에 사람들이 모였어요.','마지막 송장을 찍었어요. 간판 아래에 오늘 함께 달린 팀의 이름이 남아요.']}
];
function legacyNorm(o){
  o=o&&typeof o==='object'?o:{};
  var active=Number.isInteger(o.active)&&o.active>=0&&o.active<3?o.active:-1;
  var steps=LEGACY_ROUTE.map(function(r,i){return Math.min(r.need,Math.max(0,Math.floor(fin(o.steps&&o.steps[i],0))));});
  return {choice:(Math.floor(fin(o.choice,0))&3),steps:steps,active:active,at:Math.max(0,fin(o.at,0)),paint:o.paint===0?0:1};
}
function legacyTarget(){return Math.round(CAREER[CAREER.length-1].t*LEGACY_TARGETS[Math.min(4,Math.max(0,S.rb|0))]);}
function legacyHasGlove(){return S.rb>=2&&!!(S.legacy.choice&1)&&S.st.earnRun<legacyTarget()*0.1;}
function legacyRouteOpen(i){
  var r=LEGACY_ROUTE[i]; return !!r&&S.rb>=r.rank&&(i!==1||!!(S.legacy.choice&2));
}
function legacyNext(){
  if(S.rb<1)return [1,'별빛 차량 도색 · 비밀 야간 노선'];
  if(S.rb<2)return [2,'배송 유산 선택: 장갑 또는 골목 지도'];
  if(S.rb<3)return [3,'달토끼 배송 짝꿍'];
  if(S.rb<5)return [5,'전설 캠프 · 전용 출동 의뢰'];
  return [0,'전설 운송장 모든 단계 해금'];
}
function legacyStatus(){
  if(canRebirth())return '지금 새 출발 가능';
  if(S.story<CAREER.length-1)return '첫 조건: 우주 물류 대표 승진';
  return '이번 판 '+won(S.st.earnRun)+' / '+won(legacyTarget());
}
function legacyPaint(){
  var el=$('#cgLegacy'),nx=legacyNext(), on=S.legacy.active, scene=$('#cgScene');
  if(!el||!scene)return;
  var state=legacyStatus(), b=el.querySelector('b'), i=el.querySelector('small');
  var route=legacyRouteOpen(on)&&S.legacy.steps[on]<LEGACY_ROUTE[on].need?LEGACY_ROUTE[on]:null;
  var title=route?route.ic+' '+route.n:'🌅 전설 운송장';
  var next=route?(S.legacy.steps[on]+'/'+route.need+'건 · '+route.t):(canRebirth()?'새 출발 가능 · '+(nx[0]?'다음 '+nx[0]+'회 보상':'조건과 보상'):(nx[0]?nx[0]+'회 보상: '+nx[1]:state));
  if(b.textContent!==title)b.textContent=title;
  if(i.textContent!==next)i.textContent=next;
  el.classList.toggle('ready',canRebirth());
  var routeKey=route?['night','alley','camp'][on]:'';
  if(scene.getAttribute('data-legacy-route')!==routeKey)scene.setAttribute('data-legacy-route',routeKey);
  var art=S.rb>=5?'camp':S.rb>=1&&S.legacy.paint?'starlight':'';
  if(scene.getAttribute('data-legacy-art')!==art)scene.setAttribute('data-legacy-art',art);
  var cap=$('#cgLegacyPlace'), label=route?route.n:(art==='camp'?'전설 캠프':'');
  if(cap&&cap.textContent!==label)cap.textContent=label;
}
function legacyHTML(){
  var l=S.legacy, next=legacyNext(), last=CAREER[CAREER.length-1], need=legacyTarget(), earn=Math.max(0,S.st.earnRun),
      rankOk=S.story>=CAREER.length-1, p=Math.min(100,Math.floor(100*earn/need)), rankP=Math.min(100,Math.floor(100*S.st.earnAll/last.t));
  var h='<div class="cg-legacy-page"><h3 tabindex="-1">🌅 전설 운송장</h3><p>새 출발할 때만 열리는 배송길과 영구 보상이에요. 지금 '+fmt(S.rb)+'회 완료.</p>'+
    '<div class="lg-box"><b>다음 새 출발 조건</b><small>'+(rankOk?'✓ 우주 물류 대표 승진 완료':'① 우주 물류 대표까지 승진 · 누적 '+won(Math.min(S.st.earnAll,last.t))+' / '+won(last.t)+(rankP===100?' · 승진 이야기 완료 필요':''))+'</small>'+
    '<progress aria-label="누적 승진 진행률" max="100" value="'+(rankOk?100:rankP)+'"></progress><small>② 이번 판 배송 수익 '+won(Math.min(earn,need))+' / '+won(need)+' · '+p+'%</small>'+
    '<progress aria-label="이번 판 수익 진행률" max="100" value="'+p+'"></progress><small>'+(canRebirth()?'현재 예상: 명성 +'+fameGain()+' · 별점 +3':'투자 손익과 현재 잔액이 아닌 이번 판 누적 배송 수익 기준')+'</small>'+
    (canRebirth()?'<button type="button" class="cg-btn go" data-cg="lgrb">새 출발 자세히 보기</button>':'')+'</div>';
  h+='<div class="lg-stamps"><b>환생 보상 지도</b>';
  [[1,'🚚','별빛 차량 도색','비밀 야간 노선 열림'],[2,'🧤','배송 유산','베테랑 장갑 또는 숨은 골목 지도'],[3,'🐇','달빛 토끼','비밀 야간 노선 완주 후 동행'],[5,'🏕️','전설 캠프','전용 간판과 첫 출동 의뢰']].forEach(function(r){
    var k=S.rb>=r[0]?'unlocked':next[0]===r[0]?'next':'';
    h+='<div class="lg-stamp '+k+'"><span>'+r[1]+'</span><div><b>'+r[0]+'회 · '+r[2]+'</b><small>'+r[3]+'</small></div><em>'+(k==='unlocked'?'해금':k==='next'?'다음':'잠김')+'</em></div>';
  });
  h+='</div>';
  if(S.rb>=1){h+='<div class="lg-box"><b>🚚 별빛 도색</b><small>지금 타는 차량에 전설 운송장 색을 입혀요.</small><button type="button" class="cg-btn" data-cg="lgpaint">'+(l.paint?'기본 도색으로':'별빛 도색 사용')+'</button></div>';}
  if(S.rb>=2){
    var second=l.steps[0]>=LEGACY_ROUTE[0].need;
    h+='<div class="lg-box"><b>🧤 배송 유산</b><small>먼저 하나를 고르고, 첫 야간 노선을 완주하면 나머지도 얻어요.</small>';
    [[1,'베테랑 장갑','이번 판 목표 10%까지 터치 수익 +10%'],[2,'골목 지도','콤보를 쓰는 숨은 배송 의뢰 해금']].forEach(function(g){
      h+='<small>'+g[1]+' · '+g[2]+'</small>';
      h+=l.choice&g[0]?'<em>보유 중</em>':(!l.choice||second)?'<button type="button" class="cg-btn" data-cg="lgchoice" data-i="'+g[0]+'">'+g[1]+' 받기</button>':'<em>야간 노선 완주 후 획득</em>';
    });h+='</div>';
  }
  LEGACY_ROUTE.forEach(function(r,i){
    var n=l.steps[i], open=legacyRouteOpen(i), done=n>=r.need;
    h+='<div class="lg-box"><b>'+r.ic+' '+r.n+'</b><small>'+(open?r.story[n]:(i===1?'환생 2회 + 골목 지도 필요':'환생 '+r.rank+'회부터 열려요'))+'</small>';
    if(open){
      h+='<small>'+r.t+' · '+n+'/'+r.need+'</small>';
      if(!done)h+='<button type="button" class="cg-btn '+(l.active===i?'go':'')+'" data-cg="lgroute" data-i="'+i+'">'+(l.active===i?'이 노선으로 배송 중':'이 노선 시작')+'</button>';
      else h+='<em>✓ 운송장에 완주 도장 찍음</em>';
    }h+='</div>';
  });
  if(S.rb>=3&&l.steps[0]>=LEGACY_ROUTE[0].need){
    h+='<div class="lg-box"><b>🐇 달빛 토끼</b><small>비밀 야간 노선 마지막 상자에 숨어 있던 전용 짝꿍이에요.</small>'+
       (S.pet.own&64?'<em>✓ 배송 짝꿍에서 함께 갈 수 있어요.</em>':'<button type="button" class="cg-btn go" data-cg="lgrabbit">달빛 토끼 만나기</button>')+'</div>';
  }
  return h+'<button type="button" class="cg-btn" data-cg="close">닫기</button></div>';
}
function legacyRefresh(){
  legacyPaint();
  var p=$('#cgModalBox'); if(!p||!p.querySelector('.cg-legacy-page'))return;
  var y=p.scrollTop; p.innerHTML=legacyHTML(); p.scrollTop=y;
}
function legacyAct(a,i){
  var l=S.legacy;
  if(a==='legacy'){if(!T.modalOpen)queueModal(legacyHTML);return true;}
  if(a==='lgrb'){if(!canRebirth())return false;closeModal();confirmRebirth();return true;}
  if(a==='lgpaint'&&S.rb>=1)l.paint=l.paint?0:1;
  else if(a==='lgchoice'&&S.rb>=2&&(i===1||i===2)&&!(l.choice&i)&&(!l.choice||l.steps[0]>=LEGACY_ROUTE[0].need))l.choice|=i;
  else if(a==='lgroute'&&legacyRouteOpen(i)&&l.steps[i]<LEGACY_ROUTE[i].need){l.active=i;l.at=Date.now();save();touch(true);closeModal();legacyPaint();toast('운송장 접수 · '+LEGACY_ROUTE[i].n);return true;}
  else if(a==='lgrabbit'&&S.rb>=3&&l.steps[0]>=LEGACY_ROUTE[0].need&&!(S.pet.own&64)){
    S.pet.own|=64;S.pet.on=6;S.pet.updated=Date.now();petPaint();toast('🐇 달빛 토끼가 함께 배송해요!');
  }else return false;
  l.at=Date.now();save();touch(true);legacyRefresh();return true;
}
function legacyDelivered(){
  var l=S.legacy,i=l.active;
  if(!legacyRouteOpen(i)||l.steps[i]>=LEGACY_ROUTE[i].need)return;
  if((i===1&&T.combo<10)||(i===2&&!peakOn()&&T.combo<CB_TIER[2][0]))return;
  var r=LEGACY_ROUTE[i], n=++l.steps[i];
  if(n>=r.need)l.active=-1;
  l.at=Date.now(); save(); touch(true); legacyPaint();
  if(n===r.need)banner('<b>📬 '+r.n+' 완주</b><i>전설 운송장에 도장이 찍혔어요.</i>','ach',2100);
  else toast(r.ic+' '+n+'/'+r.need+' · '+r.story[n]);
}

var LEGACY_CSS=".cg-legacy-hud{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:38px;width:100%;padding:5px 9px;text-align:left;border-radius:10px;border:1px solid #7d6648;background:linear-gradient(110deg,#261d32,#302b45);color:#ffe9be;font:inherit}\n.cg-legacy-hud b{font-size:12px;flex:0 1 auto}.cg-legacy-hud small{font-size:10px;color:#eee1ff;text-align:right;line-height:1.25}.cg-legacy-hud.ready{border-color:#ffd16d}\n.cg-legacy-hud:focus-visible,.cg-legacy-page button:focus-visible{outline:2px solid #ffe2a2;outline-offset:2px}\n.cg-legacy-page{color:inherit}.cg-legacy-page h3{margin:0 0 5px}.cg-legacy-page p{margin:0 0 8px}.lg-box,.lg-stamps{display:grid;gap:6px;margin:8px 0;padding:10px;border:1px solid #9d8ab07a;border-radius:11px;background:#9172ae18;text-align:left}\n.cg-legacy-page small{line-height:1.4;font-size:12px}.cg-legacy-page progress{width:100%;height:9px;accent-color:#bb79f7}.lg-stamp{display:grid;grid-template-columns:2em 1fr auto;gap:5px;align-items:center;border-radius:7px;padding:5px 6px}.lg-stamp b,.lg-stamp small{display:block}.lg-stamp.next{background:#f8bf5730}.lg-stamp.unlocked{background:#6ed8ae26}.lg-stamp em,.lg-box em{font-size:11px;font-style:normal;font-weight:800}\n.cg-legacy-place{display:none;position:absolute;right:8px;bottom:88px;max-width:47%;padding:3px 7px;border-radius:7px;background:#2e2345df;color:#ffeba8;border:1px solid #d4aa63;pointer-events:none;z-index:2;font-size:10px;font-weight:800}\n.cg.imm .cg-legacy-place{bottom:calc(var(--hb,140px) + 72px)}.cg-legacy-place:not(:empty){display:block}\n.cg-scene[data-legacy-art=\"starlight\"] .cg-veh-in{filter:hue-rotate(35deg) saturate(1.45) drop-shadow(0 0 5px #b49cff)}\n.cg-scene[data-legacy-art=\"camp\"] .cg-veh-in{filter:hue-rotate(-28deg) saturate(1.55) drop-shadow(0 0 5px #ffd26b)}\n.cg-scene[data-legacy-art=\"starlight\"] #cgVeh::before,.cg-scene[data-legacy-art=\"camp\"] #cgVeh::before{content:\"✦\";position:absolute;top:-5px;right:1px;color:#ffe39b;font-size:14px;text-shadow:1px 1px #514064;z-index:1}\n.cg-pet-sprite[data-p=\"6\"]{--pet-roam:5.4s;--pet-hop:-17px}\n.cg-scene[data-legacy-route=\"night\"]::before,.cg-scene[data-legacy-route=\"alley\"]::before,.cg-scene[data-legacy-route=\"camp\"]::before{content:\"\";pointer-events:none;position:absolute;inset:0;z-index:1;background:linear-gradient(180deg,#23195862,transparent 65%);}\n.cg-scene[data-legacy-route=\"alley\"]::before{background:linear-gradient(180deg,#00646640,transparent 67%)}\n.cg-scene[data-legacy-route=\"camp\"]::before{background:linear-gradient(180deg,#71370752,transparent 70%)}\n";
/* Casino is an optional fictional arcade; the isolated chip balance has no monetary use. */
var CS_CAP=99999, CS_BETS=[5,10,25], CS_GAMES=[
 ['slot','🎰','송장 슬롯','릴 3개 · 같은 그림 맞추기'],
 ['black','🂡','블랙잭 21','히트 또는 스탠드 · 딜러와 대결'],
 ['wheel','🎡','차고 룰렛','빨강·검정 또는 초록 0'],
 ['bacc','♦️','바카라','플레이어·뱅커·타이 중 선택'],
 ['park','🚚','트럭 정차 챌린지','무료 실력 게임 · 정차선 맞추기']
];
var CS_SHOP=[
 {ic:'🌌',n:'오로라 LED 번호판',cost:85,txt:'배송 차량 위에 보랏빛 LED 번호판이 켜져요.'},
 {ic:'📦',n:'금박 송장 상자',cost:125,txt:'배송 박스를 두르면 금박 테두리가 반짝여요.'},
 {ic:'🌃',n:'심야 배송 네온',cost:175,txt:'메인 배송 거리 아래에 청록·자주 네온을 켜요.'},
 {ic:'🎖️',n:'골드 오너 배지',cost:255,txt:'메인 상단의 카지노 버튼 옆에 골드 배지가 붙어요.'}
];
var CS={tab:'home',bet:5,note:'',tone:'',reels:[0,1,2],wheel:null,pick:'red',mem:null,park:null,timer:0,tick:0,token:0};
var CS_SUMMONS=[
  {n:'흑요성룡 아르크',kind:'용 · 잿불',cost:650,c:'#ff9b63',bg:'#472632',fx:'잿불 비행',stat:'fever',pct:25,statLabel:'피버 중 터치 수익',txt:'날개를 펼쳐 불씨를 흩뿌려요.'},
  {n:'오로라 유니콘 루미',kind:'유니콘 · 별빛',cost:500,c:'#a1fff4',bg:'#274454',fx:'별빛 도약',stat:'rainbow',pct:18,statLabel:'무지개 콤보(60+) 터치 수익',txt:'도약할 때 발밑에 오로라 고리가 번져요.'},
  {n:'화석왕 크라그',kind:'티라노 · 황금 화석',cost:750,c:'#ffd390',bg:'#553428',fx:'화석 발구름',stat:'special',pct:25,statLabel:'특수 배송 완료 보상',txt:'발을 구를 때 황금빛 지진파가 퍼져요.'},
  {n:'택배기갑 오메가',kind:'장갑 로봇 · 플라스마',cost:950,c:'#8cddff',bg:'#242c53',fx:'추진기 점화',stat:'auto',pct:12,statLabel:'직원 자동 수익',txt:'추진기를 켜고 푸른 불꽃을 내며 떠올라요.'},
  {n:'네온 거인 브릭',kind:'괴력 거인 · 에너지',cost:1100,c:'#d0ff86',bg:'#35452c',fx:'지면 강타',stat:'parcel',pct:30,statLabel:'상자 배송 완료 보상',txt:'주먹을 내리치면 초록빛 파동이 터져요.'}
];
var CS_SUMMON_ART=[
  '<path fill="#632849" d="M66 61 21 20 9 70l22-14 4 22 32-6 35-47 4 50-18-12-2 18z"/><path fill="#db6051" d="M22 26l33 38-20-11-10-13-8 23zm77 7L77 68l11-13 11 8z"/><path fill="none" stroke="#8b3d61" stroke-width="9" d="M84 81q26 9 26-14"/><path fill="#ffb36b" d="m109 65 1-12 7 8-5 11z"/><path fill="#45314e" d="M69 49q34 27 16 39l-10 6-1 6H58l4-8-12-10-7 14H30l6-9 9-20z"/><path fill="#aa565e" d="M47 67q20 8 27-3l5 13-19 12-16-9z"/><path fill="#482945" d="m40 40 11-13 18 5 11 13-9 16-21 3-13-6-11 1-5-9z"/><path fill="#ffd6a0" d="m48 39-8-19 13 11m11 6 12-14-1 17M27 57l5 7 3-7 5 4 3-5"/><path fill="#ffcb77" d="m36 47 15-6-4 7-8 3z"/><path fill="none" stroke="#f88768" stroke-width="2" d="m46 70 13 5 10-3m-18 7 11 4 7-3m11-25 12-9"/>',
  '<path fill="#9d89e9" d="M86 61q24 0 20 15-5 14 7 14-31 9-24-11l-11-8z"/><path fill="#b9bdec" d="m52 71-5 22 9 1 7-23m14-5 6 25 10-1-5-25"/><path fill="#f5ebff" d="M37 48q18 5 24 11l23-1q15 16-2 24l-1 17-12 2 2-21-21-3-9 20-14 1 11-25q-11-9-8-17z"/><path fill="#8aeae5" d="M41 37q17-3 24 19 4 18 20 15-14 19-26 3L45 53l-10-1z"/><path fill="#ce9aed" stroke="none" d="M48 41q16 12 12 25 9 11 19 8-15 6-22-3L42 54z"/><path fill="#fff1fb" d="m28 43 4-15 11 11 10 1-2 16-13 11-18-5-2-9z"/><path fill="#ffe6a2" d="m30 43-10-25 17 22z"/><path fill="none" stroke="#d994ab" stroke-width="1.4" d="m24 27 4 2m-2 3 5 3"/><path stroke="#6f5c93" fill="none" stroke-width="2.5" d="m35 51 3 1m-15 8 4 0"/><path fill="#d5ffee" d="m67 24 3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/>',
  '<path fill="#a16439" d="M62 71q34 0 51-27-5 37-35 41l-19-3z"/><path fill="#6c4738" d="m71 76 12 11-1 10 10-2 3 5H73l-6-15z"/><path fill="#ce8b41" d="M45 46q24 0 43 25-4 14-23 15l-8 10 8-1 4 6H47l-4-10 6-13-11-12z"/><path fill="#f1ca7f" d="m48 53 23 12q-2 14-18 14l-13-6z"/><path fill="#d2924d" d="M12 41l13-9 27-5 17 11-2 17-16 10-34-4-5-7 27 1 5-6-30 1z"/><path fill="#fff2c3" d="m16 48 5 9 5-8 4 7 5-9 5 5 5-6"/><path fill="#ffeca0" d="m44 39 12-3-6 9-5 1z"/><path fill="none" stroke="#775343" stroke-width="3" d="m37 68-5 7 10 4m17 4 4 7m6-50 4 6 2 9m2 2 8 5"/><path fill="none" stroke="#ffd177" stroke-width="2" d="m67 49-7 3m6 17 10 4-3 5m15-2 9-5"/>',
  '<path fill="#34526a" d="m36 53-13 6-7 20 7 10 13-2 7-17m39-18 13 5 10 18-5 13-17-1-5-16"/><path fill="#374369" d="m50 70-9 17-2 11 17 1 7-12 5 12 16-1-2-16-12-11z"/><path fill="#648ca7" d="M42 50l13-8h18l12 11-6 24-21 8-16-9z"/><path fill="#a7b5cf" d="m39 35 12-13 20-3 16 13-2 16-15 10-26-5z"/><path fill="#243850" d="m45 37 31-5 5 5-3 9-23 3-8-5z"/><path fill="#a5f8ff" stroke="none" d="m50 39 10-2 1 5-9 2zm16-3 10-2-3 5-8 2z"/><path fill="#83ecff" d="m61 54 12 4-1 11-10 7-10-8 1-9z"/><path fill="none" stroke="#81e8ff" stroke-width="2" d="m22 73 8 1 3-7m59 0 4 7 5 1m-52 17 6-2m19-1 6 3"/><path fill="#57c5ec" d="m44 97-1 11 9-10m22 0 4 10 6-11"/>',
  '<path fill="#43543c" d="M43 75l-10 12 1 13 15 1 9-15 9 1 5 14 18-2-1-16-12-9z"/><path fill="#466351" d="M38 50q-23 1-25 19l-2 14q7 9 24 3l14-17m33-19q20-4 24 17l5 16q-11 9-27 4L72 67"/><path fill="#879c50" d="M35 62q19-13 48-10l12 17-13 12-20 5-18-6z"/><path fill="#a1af65" d="M41 34l8-8h25l13 8-2 18-9 11-24-1-12-9z"/><path fill="#374736" d="m41 35 10-13 18-3 18 10v10l-11-5-14 3-10-5-12 9z"/><path fill="#dfed91" stroke="none" d="m47 43 13 3-10 3zm18 3 13-3-2 6z"/><path fill="none" d="m51 55 9-4 12 3m-51 21 9 2m60-3 10-1"/><path stroke="#d8ff80" stroke-width="2" fill="none" d="m26 64-3 6 5 3-4 9m46-12 9-4 4 4 13-4m-61 22 7 4-2 6"/><path fill="#a5ea70" d="m8 48 10 6-5 4 4 8-9-5 3-4z"/>'
];
function csSummonActive(){
  var o=S&&S.casino;
  return o&&o.summonOn>=0&&(o.summons&(1<<o.summonOn))?CS_SUMMONS[o.summonOn]:null;
}
function csSummonX(kind){
  var m=csSummonActive();
  return m&&m.stat===kind?1+m.pct/100:1;
}
function csSummonTapX(){
  // The equipped summon can grant only one perk. Only physical taps earn this multiplier.
  var m=csSummonActive();
  return m&&((m.stat==='fever'&&peakOn())||(m.stat==='rainbow'&&T.combo>=CB_TIER[2][0]))?1+m.pct/100:1;
}
function csSummonArt(i){
  return '<svg class="cs-summon-art" viewBox="0 0 120 112" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><g stroke="#201c31" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">'+CS_SUMMON_ART[i]+'</g></svg>';
}
function csSummonHTML(o){
  return '<section class="cs-summon-shop"><header><small>◆ 전설 소환소</small><h4>배달길에 전설이 따라온다</h4><p>각자 다른 배송 능력과 피버·무지개 연출. 원하는 소환수를 골라 데려와요.</p></header><div class="cs-summon-list">'+CS_SUMMONS.map(function(s,i){
    var owns=!!(o.summons&(1<<i)),on=o.summonOn===i,ready=CS.summonConfirm===i;
    return '<article style="--summon:'+s.c+';--summon-bg:'+s.bg+'"><div class="cs-summon-portrait'+(CS.summonPreview===i?' preview':'')+'">'+csSummonArt(i)+'<i></i></div><div class="cs-summon-copy"><small>전설 · '+s.kind+'</small><b>'+s.n+'</b><p><strong>'+s.fx+'</strong> · '+s.txt+'</p><div class="cs-summon-stat"><span>'+s.statLabel+'</span><strong>+'+s.pct+'%</strong></div><div class="cs-summon-actions">'+
      csButton('summonpreview',CS.summonPreview===i?'연출 끄기':'연출 보기',i,false,'','aria-pressed="'+(CS.summonPreview===i)+'"')+
      (owns?csButton('summonwear',on?'동행 해제':'동행하기',i,false,on?'':'hot'):
      csButton(ready?'summonbuy':'summonask',o.chips<s.cost?s.cost+'칩 필요':ready?s.cost+'칩으로 확정':s.cost+'칩',i,o.chips<s.cost,'hot'))+
      '</div></div></article>';
  }).join('')+'</div><p>전설 소환수는 한 마리만 동행하고 기존 배송 짝꿍은 그대로예요. 능력은 배송 게임에만 적용되며 카지노 확률·칩 보상은 그대로예요.</p></section>';
}
function csSummonPaint(){
  var spr=$('#cgSummon'),o=csRead();if(!spr)return;
  var i=o.summonOn;
  if(spr.hidden!==(i<0))spr.hidden=i<0;
  if(i<0){if(spr.hasAttribute('data-summon')){spr.removeAttribute('data-summon');spr.innerHTML='';}return;}
  if(spr.getAttribute('data-summon')===String(i))return;
  spr.setAttribute('data-summon',i);
  spr.style.setProperty('--summon',CS_SUMMONS[i].c);
  spr.innerHTML=csSummonArt(i)+'<i></i>';
  petMood();
}

var CS_SUMMON_CSS=".cg .cs-summon-shop>header{padding:14px;border-radius:13px;border:1px solid #c19d666b;background:radial-gradient(ellipse at 90% 5%,#684158,#2d223a 60%,#201a30);margin-bottom:8px}\n.cg .cs-summon-shop>header h4{margin:4px 0;color:#fff5db;font-size:19px}\n.cg .cs-summon-shop>header small{color:#ffdb9b;font-weight:800}\n.cg .cs-summon-shop p{font-size:11px;line-height:1.4;margin:4px 0;color:#ddd4ec}\n.cg .cs-summon-list{display:grid;gap:7px}\n.cg .cs-summon-list article{display:grid;grid-template-columns:minmax(60px,28%) minmax(0,1fr);gap:8px;padding:6px;align-items:center;border:1px solid #a4a1b64c;border-radius:11px;background:#282239}\n.cg .cs-summon-portrait{margin:0;display:grid;place-items:center;position:relative;aspect-ratio:1;border:1px solid var(--summon);border-radius:9px;background:radial-gradient(ellipse,var(--summon-bg),#171624);isolation:isolate;overflow:hidden}\n.cg .cs-summon-art{width:100%;height:auto;display:block;filter:drop-shadow(0 2px 2px #10101da0);z-index:1}\n.cg .cs-summon-copy{display:grid;min-width:0;gap:1px}\n.cg .cs-summon-copy small,.cg .cs-summon-copy strong{color:var(--summon);font-size:10px}\n.cg .cs-summon-copy b{color:#fff7e9;font-size:14px}\n.cg .cs-summon-actions{display:flex;flex-wrap:wrap;gap:3px}\n.cg .cs-summon-actions .cs-btn{flex:1;padding:3px 4px;min-height:35px;font-size:10px;white-space:nowrap}\n.cg .cg-summon{position:absolute;left:25%;bottom:26px;width:clamp(44px,15vw,64px);z-index:4;pointer-events:none;isolation:isolate;transform:translateX(-50%);line-height:0}\n.cg.imm .cg-summon{bottom:calc(var(--hb,170px) + 27px)}\n.cg .cg-summon[hidden]{display:none!important}\n.cg-summon:before{content:\"\";position:absolute;z-index:-1;left:21%;right:19%;bottom:6px;height:6px;background:#11152478;border-radius:50%}\n.cg-summon i,.cs-summon-portrait i{position:absolute;pointer-events:none;left:18%;right:18%;bottom:5%;height:19%;border:2px solid var(--summon);border-radius:50%;opacity:0;box-shadow:0 0 7px var(--summon)}\n.cg .cs-summon-portrait.preview i,.cg-scene:is([data-summon-move=peak],[data-summon-move=rainbow]) .cg-summon i{animation:csSummonRing 1.2s ease-out infinite}\n.cg .cs-summon-portrait.preview .cs-summon-art,.cg-scene:is([data-summon-move=peak],[data-summon-move=rainbow]) .cg-summon .cs-summon-art{animation:csSummonJump 1.2s ease-in-out infinite}\n.cg .cg-summon[data-summon=\"0\"],.cg .cs-summon-list article:nth-child(1){--jump:-14px;--angle:-10deg;--pulse:1.7}\n.cg .cg-summon[data-summon=\"1\"],.cg .cs-summon-list article:nth-child(2){--jump:-11px;--angle:9deg;--pulse:1.5}\n.cg .cg-summon[data-summon=\"2\"],.cg .cs-summon-list article:nth-child(3){--jump:-4px;--angle:7deg;--pulse:2}\n.cg .cg-summon[data-summon=\"3\"],.cg .cs-summon-list article:nth-child(4){--jump:-16px;--angle:-2deg;--pulse:1.3}\n.cg .cg-summon[data-summon=\"4\"],.cg .cs-summon-list article:nth-child(5){--jump:-6px;--angle:12deg;--pulse:2.3}\n.cg-scene[data-summon-move=idle] .cg-summon .cs-summon-art{animation:csSummonIdle 3s ease-in-out infinite}\n.cg-scene[data-summon-move=rainbow] .cg-summon i{border-style:dashed;animation-duration:.8s}\n@keyframes csSummonIdle{50%{transform:translateY(-3px) rotate(-3deg)}}\n@keyframes csSummonJump{0%,100%{transform:translateY(0)}40%{transform:translateY(var(--jump,-8px)) rotate(var(--angle,0deg));filter:drop-shadow(0 0 4px var(--summon))}}\n@keyframes csSummonRing{0%,39%{opacity:0;transform:scale(.55)}52%{opacity:.95}95%,100%{opacity:0;transform:scale(var(--pulse,1.8))}}\n@media(prefers-reduced-motion:reduce){.cg-summon *, .cs-summon-portrait *{animation:none!important}.cg .cs-summon-portrait.preview i{opacity:.85}}\n.cg .cs-summon-portrait::after,.cg .cg-summon::after{content:var(--summon-fx);position:absolute;left:8%;right:8%;top:18%;z-index:2;color:var(--summon);font-weight:900;font-size:12px;white-space:pre;text-align:center;letter-spacing:.08em;opacity:0;pointer-events:none;text-shadow:0 0 5px var(--summon)}\n.cg .cs-summon-portrait.preview::after,.cg-scene:is([data-summon-move=peak],[data-summon-move=rainbow]) .cg-summon::after{animation:csSummonMarks 1.2s ease-out infinite}\n.cg .cg-summon[data-summon=\"0\"],.cg .cs-summon-list article:nth-child(1){--summon-fx:\"\u2726   \u2022   \u2727\";--mark-y:-15px;--mark-spin:-15deg}\n.cg .cg-summon[data-summon=\"1\"],.cg .cs-summon-list article:nth-child(2){--summon-fx:\"\u2727   \u2606   \u2727\";--mark-y:-19px;--mark-spin:10deg}\n.cg .cg-summon[data-summon=\"2\"],.cg .cs-summon-list article:nth-child(3){--summon-fx:\"\u25c6   \u25aa   \u25c6\";--mark-y:22px;--mark-spin:-10deg}\n.cg .cg-summon[data-summon=\"3\"],.cg .cs-summon-list article:nth-child(4){--summon-fx:\"\u224b       \u224b\";--mark-y:28px;--mark-spin:0deg}\n.cg .cg-summon[data-summon=\"4\"],.cg .cs-summon-list article:nth-child(5){--summon-fx:\"\u03df       \u03df\";--mark-y:10px;--mark-spin:9deg}\n@keyframes csSummonMarks{0%,30%,100%{opacity:0;transform:translateY(0) scale(.65)}45%{opacity:.95}88%{opacity:0;transform:translateY(var(--mark-y)) rotate(var(--mark-spin)) scale(1.6)}}\n@media(prefers-reduced-motion:reduce){.cg .cg-summon::after,.cg .cs-summon-portrait::after{animation:none!important}}\n";
var CS_BACC_LABEL={player:'플레이어',banker:'뱅커',tie:'타이'};
function csBaccPoint(c){var v=c%13+1;return v<10?v:0;}
function csBaccScore(hand){return hand.reduce(function(sum,c){return sum+csBaccPoint(c);},0)%10;}
function csBaccBankDraw(score,third){
  if(third===null)return score<=5;
  if(score<=2)return true;
  if(score===3)return third!==8;
  if(score===4)return third>=2&&third<=7;
  if(score===5)return third>=4&&third<=7;
  if(score===6)return third===6||third===7;
  return false;
}
function csBaccRound(draw){
  var p=[draw()],b=[draw()];p.push(draw());b.push(draw());
  var ps=csBaccScore(p),bs=csBaccScore(b),n=null;
  if(ps<8&&bs<8){
    if(ps<=5){var extra=draw();p.push(extra);n=csBaccPoint(extra);}
    if(csBaccBankDraw(bs,n))b.push(draw());
  }
  ps=csBaccScore(p);bs=csBaccScore(b);
  return {p:p,b:b,ps:ps,bs:bs,natural:p.length===2&&b.length===2&&(ps>=8||bs>=8),result:ps===bs?'tie':ps>bs?'player':'banker'};
}
function csBaccPayout(pick,result,bet){
  if(pick===result)return result==='banker'?bet+Math.floor(bet*95/100):result==='tie'?bet*9:bet*2;
  return result==='tie'?bet:0;
}
function csBaccDraw(){
  // Fresh eight-deck shoe for each fictional hand, without replacement within that hand.
  var shoe=Array.from({length:416},function(_,i){return i%52;});
  return function(){
    var i=Math.min(shoe.length-1,Math.floor(Math.random()*shoe.length)),c=shoe[i];
    shoe[i]=shoe[shoe.length-1];shoe.pop();return c;
  };
}
function csBaccHTML(){
  var hand=CS.bacc,spin=CS.fx&&CS.fx.kind==='bacc',pick=CS.baccPick||'player',last=hand&&hand.result;
  var sides=['player','banker'];
  function seat(key,k){
    var cards=hand&&(k?hand.b:hand.p);
    return '<div class="cs-bacc-seat '+key+(last&&!spin&&(last===key||last==='tie')?' leader':'')+'"><header><b>'+CS_BACC_LABEL[key]+'</b><span data-bscore="'+k+'">'+(!spin&&hand?(k?hand.bs:hand.ps):'—')+'</span></header><div class="cs-hand">'+
      [0,1,2].map(function(i){return '<span class="cs-bacc-pocket" data-bcard="'+k+'-'+i+'">'+
        (!spin&&cards&&i<cards.length?csBaccFace(cards[i]):spin&&cards&&i<cards.length?'<span class="cs-card back" aria-label="뒤집힌 카드">◆</span>':'<i aria-hidden="true">'+(i+1)+'</i>')+'</span>';}).join('')+'</div></div>';
  }
  var table='<div class="cs-tabletag"><span>◆ 바카라 테이블</span><small>'+(hand?'제 '+CS.baccRound+'판':'9에 가까운 쪽이 승리')+'</small></div>'+
    '<div class="cs-bacc-table">'+sides.map(seat).join('')+'</div><div class="cs-bacc-status" data-bstage><b>'+
    (spin?'카드 공개 준비':hand?(last==='tie'?'타이 · 무승부':CS_BACC_LABEL[last]+' 승리'):'어느 쪽이 9에 더 가까울까요?')+'</b>'+
    (hand&&!spin?'<small>'+hand.ps+' : '+hand.bs+(hand.natural?' · 첫 두 장으로 결정':'')+'</small>':'')+'</div>';
  return csStage('cs-bacc-stage cs-live-felt'+(spin?' dealing':''),table,'')+
    '<div class="cs-colors cs-bacc-picks">'+['player','banker','tie'].map(function(k){
      return csButton('baccpick','<b>'+CS_BACC_LABEL[k]+'</b><small>'+({player:'2배',banker:'1.95배',tie:'9배'})[k]+'</small>',k,false,(pick===k?'hot':'')+' pick-'+k,'aria-pressed="'+(pick===k)+'"');
    }).join('')+'</div>'+
    csBets()+csButton('baccdeal',spin?'카드 공개 중…':hand?'다음 판 · 카드 받기':'카드 받기',null,csRead().chips<CS.bet,'hot wide')+
    csButton('tab','◆ 전설 소환소','shop',false,'wide')+
    csRules('규칙과 배당','카드 합계의 일의 자리가 점수예요. A는 1점, 10·J·Q·K는 0점이에요. 첫 두 장으로 어느 한쪽이 8점 또는 9점을 내면 추가 카드 없이 끝나요. 뱅커 적중 배당은 칩 단위로 내림하며, 타이에 플레이어·뱅커를 골랐다면 참가 칩이 반환돼요.');
}
function csBaccFace(c){
  var suit=['♠','♥','♣','♦'][Math.floor(c/13)], name=['A','2','3','4','5','6','7','8','9','10','J','Q','K'][c%13];
  return '<span class="cs-card cs-bacc-face'+(/[♥♦]/.test(suit)?' red':'')+'" aria-label="'+name+' '+suit+'"><b>'+name+'</b><span>'+suit+'</span><i aria-hidden="true">'+name+'</i></span>';
}
function csBaccAnimate(hand,before){
  var order=[[0,0],[1,0],[0,1],[1,1]];
  if(hand.p.length===3)order.push([0,2]);
  if(hand.b.length===3)order.push([1,2]);
  csFx('bacc',320+order.length*285+500,before);
  if(!CS.fx)return;
  if(sndOn()&&SND.sv&&!document.hidden)auUnlock();
  order.forEach(function(pair,i){
    csDetailAfter('bacc',320+i*285,function(panel){
      var k=pair[0],j=pair[1],cards=k?hand.b:hand.p, box=panel.querySelector('[data-bcard="'+k+'-'+j+'"]');
      if(!box)return;
      box.innerHTML=csBaccFace(cards[j]);
      box.classList.add('shown');
      panel.querySelector('[data-bscore="'+k+'"]').textContent=csBaccScore(cards.slice(0,j+1));
      panel.querySelector('[data-bstage] b').textContent=(k?'뱅커':'플레이어')+' · '+(j===2?'추가 카드':(j+1)+'번째 카드');
      if(sndOn()&&SND.sv)noise(.055,{ft:'bandpass',fq:1720+k*570,q:.7,v:.13});
    });
  });
}
var CS_BACC_CSS=".cg .cs-panel .cs-bacc-stage{background:radial-gradient(ellipse at 50% 3%,#603975,#281a41 68%);border-color:#926aa3}\n.cg .cs-bacc-table{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;padding:6px}\n.cg .cs-bacc-seat{min-width:0;padding:7px 2px;background:#10132791;border:1px solid #68517d;border-radius:11px;text-align:center}\n.cg .cs-bacc-seat.leader{border-color:#ffdc90;background:#75563b55}\n.cg .cs-bacc-seat>b{display:block;color:#f4e4ff;font-size:12px}\n.cg .cs-bacc-seat>b span{color:#ffde98;font-size:16px}\n.cg .cs-bacc-seat .cs-hand{display:flex;justify-content:center;gap:2px;margin:6px 0 0;flex-wrap:nowrap}\n.cg .cs-bacc-seat .cs-card{width:31px;min-width:0;height:45px;text-align:center;flex:0 1 31px;padding:1px}\n.cg .cs-bacc-picks{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}\n.cg .cs-bacc-picks button{white-space:nowrap;padding-inline:3px}\n";
var CS_DETAIL_CSS=".cg .cs-panel .cs-live-felt,.cg .cs-panel .cs-garage{position:relative;margin:0;padding:12px 9px 10px;border:1px solid #947749;border-radius:18px;background:radial-gradient(ellipse at 50% 5%,#245e4d,#102e29 60%,#101e24);box-shadow:inset 0 0 0 3px #0b2420,inset 0 0 0 4px #d4af673e,0 5px 18px #0004;overflow:hidden}\n.cg .cs-panel .cs-garage{background:radial-gradient(ellipse at 50% 36%,#3d364b 2%,#221c30 58%,#151824);box-shadow:inset 0 0 0 3px #221c29,inset 0 0 0 4px #d4af673e}\n.cg .cs-tabletag{display:flex;justify-content:space-between;align-items:center;gap:5px;margin:1px 5px 6px;color:#ffe1a5;font-size:11px;font-weight:800;letter-spacing:.025em}\n.cg .cs-stage .cs-tabletag small{font-size:10px;color:#d5dedc;text-align:right}\n.cg .cs-live-felt .cs-bacc-table{padding:3px 3px 8px;gap:6px}\n.cg .cs-live-felt .cs-bacc-seat{padding:6px 4px 8px;background:#081f2290;border:1px solid #7cbfc37c}\n.cg .cs-live-felt .cs-bacc-seat.banker{border-color:#ed99966b}\n.cg .cs-live-felt .cs-bacc-seat.leader{background:#434936a5;border-color:#ffe5a5;box-shadow:0 0 12px #fbd3812f}\n.cg .cs-bacc-seat header{display:flex;align-items:center;justify-content:space-between;gap:3px;margin:0 3px;color:#aee7fa;font-size:clamp(10px,3vw,15px)}\n.cg .cs-bacc-seat.banker header{color:#ffc0bb}\n.cg .cs-bacc-seat header span{font-size:18px;font-variant-numeric:tabular-nums;color:#fff5d9}\n.cg .cs-bacc-seat .cs-hand{gap:3px}\n.cg .cs-bacc-pocket{display:grid;place-items:center;width:clamp(21px,9vw,42px);min-width:0;flex:0 1 42px;height:clamp(34px,12vw,60px);border:1px dashed #cae0d05c;background:#0b1c2263;border-radius:5px;color:#bbcfbe;font-size:10px}\n.cg .cs-live-felt .cs-bacc-pocket .cs-card{display:grid;place-items:center;width:100%;height:100%;min-width:0;padding:0;border-radius:4px;box-sizing:border-box}\n.cg .cs-live-felt .cs-bacc-pocket .back{background:repeating-linear-gradient(135deg,#224c4d 0 2px,#1a363e 2px 5px);border:1px solid #a19e72;color:#ebce84}\n.cg .cs-bacc-pocket .cs-bacc-face{position:relative;grid-template-rows:1fr;background:linear-gradient(145deg,#fffdfa,#f2e5d2);font-size:clamp(13px,5vw,22px);line-height:1;box-shadow:0 2px 5px #0007}\n.cg .cs-bacc-face b,.cg .cs-bacc-face i{position:absolute;font-size:clamp(8px,2.8vw,12px);font-style:normal;line-height:1}\n.cg .cs-bacc-face b{top:3px;left:3px}.cg .cs-bacc-face i{bottom:3px;right:3px;transform:rotate(180deg)}\n.cg .cs-bacc-pocket.shown .cs-card{animation:csBaccFlip .21s ease-out both}\n@keyframes csBaccFlip{from{transform:perspective(160px) rotateY(86deg) translateY(-2px)}to{transform:perspective(160px) rotateY(0)}}\n.cg .cs-bacc-status,.cg .cs-wheel-status{display:grid;place-content:center;min-height:35px;line-height:1.2;color:#ffe9bb;font-size:13px;font-weight:800}\n.cg .cs-bacc-status small{color:#dce8db;font-size:10px;font-variant-numeric:tabular-nums}\n.cg .cs-bacc-picks .cs-btn{min-height:43px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px}\n.cg .cs-bacc-picks .cs-btn small{font-size:10px;color:inherit;opacity:.8}\n.cg .cs-garage .cs-real-wheel{width:clamp(145px,53vw,212px);margin:5px auto 0;box-shadow:0 8px 20px #0007}\n.cg .cs-garage .cs-rim{background:repeating-conic-gradient(#ae794d 0deg 2deg,#362d3f 2deg 12deg);border:2px solid #c38c54;box-shadow:inset 0 0 0 3px #211824}\n.cg .cs-garage .cs-number-wheel{border-color:#ead09f}\n.cg .cs-garage .cs-number-wheel i.landed{background:#fff1bb;color:#3c2719;border-radius:50%;box-shadow:0 0 8px #ffe088;line-height:13px}\n.cg .cs-garage .cs-ball-orbit i{box-shadow:0 0 6px 1px #fff4b5;background:radial-gradient(circle at 33% 30%,white 20%,#ffe2a3 60%,#a27d50)}\n.cg .cs-garage .cs-wheel-dial{border-color:#f5d498;background:radial-gradient(circle at 48% 36%,#384356,#1a1c26 66%);box-shadow:0 0 0 3px #141422,inset 0 0 0 3px #b78a614d}\n.cg .cs-garage .cs-wheel-status.red{color:#ffc3c7}.cg .cs-garage .cs-wheel-status.green{color:#8ff5c8}.cg .cs-garage .cs-wheel-status.black{color:#f0e8ff}\n.cg .cs-garage .spinning .cs-number-wheel{animation:csGarageWheel 2.2s cubic-bezier(.12,.61,.26,1) both}\n.cg .cs-garage .spinning .cs-ball-orbit{animation:csGarageBall 2.2s cubic-bezier(.12,.55,.32,1) both}\n.cg .cs-garage .cs-real-wheel:not(.spinning) .cs-ball-orbit:not(.parked){transform:scale(.91)}\n@keyframes csGarageWheel{from{transform:rotate(var(--start))}to{transform:rotate(calc(1080deg + var(--settle)))}}\n@keyframes csGarageBall{0%{transform:rotate(-65deg) scale(1)}78%{transform:rotate(-1360deg) scale(1)}100%{transform:rotate(-1440deg) scale(.91)}}\n@media(prefers-reduced-motion:reduce){.cg .cs-bacc-pocket.shown .cs-card,.cg .cs-garage .spinning .cs-number-wheel,.cg .cs-garage .spinning .cs-ball-orbit{animation:none}}\n";
var CS_SIGNS=['📦','⭐','🚚','🏅','🌙','👑'];
var CS_TRACK=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
/* A turn settles and saves before the scene animates. Closing the panel can never cancel a payout. */
function csFx(kind,Ms,before,meta){
  if(reduced())return;
  var ticket=CS.token, fx=CS.fx={kind:kind,meta:meta||{},balance:before};
  clearTimeout(CS.fxTimer);
  CS.fxTimer=setTimeout(function(){
    if(CS.token!==ticket||CS.fx!==fx)return;
    CS.fx=null;CS.fxTimer=0;csRefresh();
  },Ms);
}
function csSlotStopMs(i){return 620+i*205;}
function csSlotSoundStop(){
  if(!CS.slotTimers)return;
  CS.slotTimers.forEach(function(t){clearTimeout(t);});
  CS.slotTimers=null;
}
function csSlotSound(){
  if(!sndOn()||!SND.sv||document.hidden)return;
  csSlotSoundStop();
  // Run on the spin button gesture, so iPhone Safari can resume the existing effects bus.
  auUnlock();
  var ticket=CS.token, timers=CS.slotTimers=[];
  function after(at,play){
    timers.push(setTimeout(function(){
      if(ticket!==CS.token||CS.tab!=='slot'||document.hidden||!T.modalOpen||!sndOn())return;
      play();
    },at));
  }
  var calm=reduced(), ticks=calm?[26,70]:[20,64,110,157,205,255,308,365,425,488,556,690,775,910];
  ticks.forEach(function(ms,i){
    after(ms,function(){
      noise(.027,{ft:'bandpass',fq:2300+(i%3)*320,q:1.7,v:.082});
      tone(162+(i%2)*24,.022,{w:'triangle',v:.045});
    });
  });
  for(var j=0;j<3;j++)(function(i){
    after(calm?116+i*47:csSlotStopMs(i),function(){
      noise(.041,{ft:'bandpass',fq:1510+i*255,q:1.2,v:.115});
      tone(219+i*45,.043,{w:'triangle',v:.088,to:105+i*14});
    });
  })(j);
}
function csDetailAfter(tab,ms,fn){
  var ticket=CS.token, list=CS.detailTimers||(CS.detailTimers=[]);
  var id=setTimeout(function(){
    var at=list.indexOf(id);if(at>=0)list.splice(at,1);
    if(CS.token!==ticket||CS.tab!==tab||document.hidden||!T.modalOpen)return;
    var panel=$('#cgModalBox .cs-panel');if(panel)fn(panel);
  },ms);list.push(id);
}
function csWheelAnimate(before,old){
  var calm=reduced();
  csFx('wheel',2330,before,{old:old});
  if(sndOn()&&SND.sv&&!document.hidden){
    auUnlock();
    var ticks=calm?[35,130,280]:[30,84,140,198,257,318,383,453,526,607,693,787,888,1001,1128,1270,1435,1620,1835,2080];
    ticks.forEach(function(ms,i){csDetailAfter('wheel',ms,function(){
      if(!sndOn()||!SND.sv)return;
      noise(.039,{ft:'bandpass',fq:3000-i*51,q:1.6,v:.105+(i%3)*.018});
      tone(576-i*13,.026,{w:'triangle',v:.065,to:400-i*10});
    });});
    csDetailAfter('wheel',calm?420:2230,function(){
      if(!sndOn()||!SND.sv)return;
      noise(.08,{ft:'bandpass',fq:1710,q:1.3,v:.16});
      tone(389,.14,{w:'triangle',v:.095,to:185});
    });
  }
  if(!calm)csDetailAfter('wheel',1390,function(panel){
    var a=panel.querySelector('[data-wstage]');if(a)a.textContent='공이 느려지는 중…';
  });
}
function csBusy(){return !!CS.fx;}
function csStage(cl,inner,legend){
  return '<div class="cs-stage '+cl+'">'+inner+(legend?'<div class="cs-stage-label">'+legend+'</div>':'')+'</div>';
}
function csReel(n,j,spin){
  var cells=[],steps=13+j*4;
  if(spin){
    for(var k=0;k<steps;k++)cells.push('<i>'+CS_SIGNS[(k+j*2+CS.fx.meta.old[j])%6]+'</i>');
  }
  cells.push('<i>'+CS_SIGNS[n]+'</i>');
  return '<span class="cs-reel"><span class="cs-strip'+(spin?' running':'')+'" style="--steps:'+steps+';--duration:'+csSlotStopMs(j)+'ms">'+cells.join('')+'</span></span>';
}
function csDial(n,spin){
  var deg=360/37, idx=CS_TRACK.indexOf(n), stop=idx<0?0:(360-idx*deg)%360;
  var start=spin?CS_TRACK.indexOf(CS.fx.meta.old):-1;
  start=start<0?0:(360-start*deg)%360;
  var stripe=[], labels=[];
  CS_TRACK.forEach(function(v,i){
    var k=csWheelColor(v),t=i*deg;
    stripe.push((k==='red'?'#aa2949':k==='black'?'#161a38':'#127952')+' '+t.toFixed(2)+'deg '+((i+1)*deg).toFixed(2)+'deg');
    labels.push('<i'+(!spin&&v===n?' class="landed"':'')+' style="--ct:'+t.toFixed(3)+'deg;--ctn:'+(-t).toFixed(3)+'deg">'+v+'</i>');
  });
  return '<div class="cs-wheel cs-real-wheel'+(spin?' spinning':'')+'" style="--settle:'+stop.toFixed(3)+'deg;--start:'+start.toFixed(3)+'deg;--arcs:conic-gradient(from -4.865deg,'+stripe.join(',')+')">'+
    '<div class="cs-rim"></div><div class="cs-number-wheel">'+labels.join('')+'</div>'+
    '<div class="cs-ball-orbit'+(n==null?' parked':'')+'"><i></i></div><i class="cs-wheel-pointer"></i>'+
    '<div class="cs-wheel-dial"><b class="'+(n==null||spin?'':csWheelColor(n))+'">'+(spin?'•':n==null?'–':n)+'</b></div></div>';
}

var CS_FX_CSS=".cg .cs-panel{\n  --cs-gold:#ffe29b;--cs-mint:#75ffe0;--cs-ink:#101025;\n  color:#f8f4ff;\n  letter-spacing:-.025em;\n}\n.cg .cs-panel .cs-head{\n  padding:14px 11px 12px;background:\n    radial-gradient(ellipse at 60% -35%,#9a4fcfbb,transparent 64%),\n    repeating-linear-gradient(135deg,#2a1c4733 0 2px,transparent 2px 9px),#1b1736;\n  border:1px solid #8355b285;border-radius:14px;\n}\n.cg .cs-head h3{font-size:clamp(19px,5.8vw,26px);letter-spacing:-.06em;margin:4px 0 0}\n.cg .cs-head small{color:#dec4ff;letter-spacing:.10em}\n.cg .cs-chip{background:#282036;border-color:#e9bf6c;color:#fff0bc}\n.cg .cs-panel .cs-games>.game{position:relative;min-height:87px;overflow:hidden;border:1px solid #ffffff2e;box-shadow:inset 0 1px 0 #ffffff22;text-align:left}\n.cg .cs-games>.game::after{content:\"\";position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 100% 110%,#ffffff15,transparent 73%)}\n.cg .cs-games>.game:nth-child(1){background:linear-gradient(140deg,#372042,#73395a)}\n.cg .cs-games>.game:nth-child(2){background:linear-gradient(140deg,#123529,#265753)}\n.cg .cs-games>.game:nth-child(3){background:linear-gradient(140deg,#322043,#76345e)}\n.cg .cs-games>.game:nth-child(4){background:linear-gradient(140deg,#243663,#463e69)}\n.cg .cs-games>.game:nth-child(5){background:linear-gradient(140deg,#182f47,#246075)}\n.cg .cs-panel .cs-games>.game b{color:#fff}\n.cg .cs-panel .cs-btn:focus-visible{outline:2px solid #fbd589;outline-offset:2px}\n.cg .cs-panel .cs-btn:not(:disabled):active{transform:scale(.97)}\n.cg .cs-stage{position:relative;isolation:isolate;border-radius:15px;overflow:hidden;border:1px solid #786687;background:#14182b;box-shadow:inset 0 1px 0 #ffffff18}\n.cg .cs-stage-label{padding:6px;text-align:center;font-size:11px;font-weight:800;letter-spacing:.01em;min-height:30px;color:#e5dcfa}\n.cg .cs-stage .cs-machine{padding:14px 13px 7px;background:radial-gradient(ellipse at top,#7b3c86,transparent 71%),#231630;border:0;margin:0}\n.cg .cs-stage .cs-reels{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));position:relative;gap:6px;margin:0}\n.cg .cs-stage .cs-reels::after{content:\"\";position:absolute;left:0;right:0;top:50%;border-top:1px dashed #ffe1ad7d;pointer-events:none}\n.cg .cs-stage .cs-reels>.cs-reel{height:54px;width:auto;min-width:0;overflow:hidden;position:relative;display:block;background:#fff1d8;box-shadow:inset 0 7px 10px #49314842,inset 0 -7px 8px #49314840;border:1px solid #ffe7b8;padding:0}\n.cg .cs-stage .cs-strip{position:absolute;top:0;left:0;right:0;display:block;z-index:1;background:none;border:0;border-radius:0;min-width:0;height:auto;box-shadow:none;padding:0;transform:translate3d(0,0,0)}\n.cg .cs-stage .cs-strip i{height:54px;display:grid;place-items:center;line-height:1;font-size:clamp(25px,8vw,37px);font-style:normal}\n.cg .cs-strip.running{animation:csReelWind var(--duration) cubic-bezier(.16,.68,.24,1) both}\n@keyframes csReelWind{from{transform:translate3d(0,0,0)}to{transform:translate3d(0,calc(-54px * var(--steps)),0)}}\n.cg .cs-stage .cs-real-wheel{width:clamp(158px,53vw,212px);height:auto;aspect-ratio:1;position:relative;border-radius:50%;background:none;box-shadow:0 6px 20px #09051470;margin:10px auto;padding:0;display:block;border:0;overflow:visible}\n.cg .cs-stage .cs-real-wheel::before,.cg .cs-stage .cs-real-wheel::after{content:none}\n.cg .cs-wheel-stage{background:radial-gradient(circle at 50% 45%,#684269,#251a40 67%,#19162a)}\n.cg .cs-rim{position:absolute;inset:0;border-radius:50%;background:linear-gradient(150deg,#fff3c4,#be8145 38%,#793c57 58%,#e5ae64);box-shadow:inset 0 0 0 2px #f9dd9c67}\n.cg .cs-number-wheel{position:absolute;inset:9%;border-radius:50%;background:var(--arcs);border:2px solid #f7ce8a;transform:rotate(var(--settle));box-shadow:inset 0 0 0 3px #0006}\n.cg .cs-number-wheel i{position:absolute;left:50%;top:50%;width:13px;height:13px;margin:-6.5px 0 0 -6.5px;text-align:center;color:white;font-style:normal;font-size:7px;font-weight:900;transform:rotate(var(--ct)) translateY(clamp(-74px,-17vw,-54px)) rotate(var(--ctn))}\n.cg .cs-ball-orbit{position:absolute;inset:3%;border-radius:50%;transform:rotate(0deg)}\n.cg .cs-ball-orbit.parked{opacity:0}\n.cg .cs-ball-orbit i{position:absolute;top:1px;left:calc(50% - 4px);width:8px;height:8px;border-radius:100%;background:#fff;color:#fff;box-shadow:0 0 7px 1px #ffeee6}\n.cg .cs-wheel-pointer{position:absolute;z-index:3;top:-4px;left:calc(50% - 7px);border-left:7px solid transparent;border-right:7px solid transparent;border-top:10px solid #fff4b1;filter:drop-shadow(0 2px 2px #40273b)}\n.cg .cs-real-wheel .cs-wheel-dial{position:absolute;inset:31%;width:auto;height:auto;display:grid;place-items:center;border-radius:50%;background:radial-gradient(#344359,#141b2e);border:2px solid #f2c583}\n.cg .cs-real-wheel .cs-wheel-dial b{font-size:clamp(20px,6vw,32px);line-height:1}\n.cg .spinning .cs-number-wheel{animation:csWheelTurn 1.35s cubic-bezier(.2,.8,.21,1) both}\n.cg .spinning .cs-ball-orbit{animation:csOrbTurn 1.35s cubic-bezier(.22,.56,.25,1) both}\n@keyframes csWheelTurn{from{transform:rotate(0deg)}to{transform:rotate(calc(1080deg + var(--settle)))}}\n@keyframes csOrbTurn{from{transform:rotate(25deg) scale(1.02)}70%{scale:.87}to{transform:rotate(-1080deg) scale(1)}}\n.cg .cs-stage .cs-table{background:radial-gradient(ellipse at 50% 5%,#235950,#123a3b 54%,#13282c);padding:9px;margin:0;border:0}\n.cg .cs-stage .cs-table .cs-card{box-shadow:0 3px 8px #081d23a0;border-radius:6px}\n.cg .cs-stage .cs-card.fresh{animation:csCardSlide .33s ease-out both;animation-delay:var(--cd)}\n.cg .cs-stage .cs-card.back{background:repeating-linear-gradient(135deg,#355161,#355161 3px,#243b4f 3px,#243b4f 6px);color:#fff4d3;border:1px solid #a8bab9}\n@keyframes csCardSlide{from{opacity:.15;transform:translate(18px,-14px) rotate(-12deg) rotateY(38deg)}to{opacity:1;transform:none}}\n.cg .cs-memory .tile{background:linear-gradient(140deg,#3c4277,#262845);border-color:#8797cd78}\n.cg .cs-memory .tile.shown{background:linear-gradient(135deg,#f8ecd5,#c4d9ff)}\n.cg .cs-memory .tile.matched{background:linear-gradient(145deg,#e4ffce,#91e5c9);color:#133d3b}\n.cg .cs-memory .tile.just{animation:csFlip .27s cubic-bezier(.24,.58,.35,1) both}\n@keyframes csFlip{from{transform:rotateY(88deg) scale(.96)} to{transform:rotateY(0) scale(1)}}\n.cg .cs-stage .cs-park-board{margin:0;border:0;background:linear-gradient(#253757,#182439)}\n.cg .cs-park-board .cs-lane{height:56px;position:relative;overflow:hidden;background:#36374d;border-top:3px solid #ffd77c;border-bottom:3px solid #ffd77c}\n.cg .cs-lane::before{content:\"\";position:absolute;inset:0;background:repeating-linear-gradient(90deg,#fbefba88 0 12px,transparent 12px 31px) left 54%/100% 2px no-repeat;pointer-events:none}\n.cg .cs-lane.going::before{animation:csRoadFlow .35s linear infinite}\n.cg .cs-lane #csParkingCar{transform:translateX(-50%);min-width:22px;font-size:29px;filter:drop-shadow(0 2px 3px #0607159c)}\n.cg .cs-lane.going #csParkingCar{margin-top:-1px}\n.cg .cs-lane.stopped #csParkingCar{animation:csBrake .37s ease-out both}\n.cg .cs-park-board .cs-zone{border:2px dashed #ade9b8;background:#59fcaa33;box-shadow:inset 0 0 9px #a7f7c758}\n@keyframes csRoadFlow{to{background-position:-31px 54%}}\n@keyframes csBrake{0%,100%{rotate:0deg}30%{rotate:-8deg}60%{rotate:4deg}}\n.cg .cs-result.win:not(:empty){background:linear-gradient(100deg,#245249,#33275c);box-shadow:0 0 11px #8ce5dc39;border:1px solid #7ee3ca80;animation:csWinIn .32s ease-out}\n.cg .cs-result.pending{color:#e6d6ff;background:#221d3a}\n@keyframes csWinIn{from{opacity:.72;transform:translateY(4px)}to{opacity:1;transform:none}}\n.cg .cs-shop .cs-shop-lock{display:block;padding:15px;border:1px dashed #a894cb80;border-radius:12px;background:#241e3c}.cg .cs-shop-lock b,.cg .cs-shop-lock small{display:block}.cg .cs-shop-lock small{margin-top:5px}\n@media(prefers-reduced-motion:reduce){\n .cg .cs-panel *,.cg .cs-panel *::before,.cg .cs-panel *::after{animation:none!important;transition:none!important}\n}\n";
function csInt(v,cap){return Math.round(Math.max(0,Math.min(cap,fin(v,0))));}
function csCards(o){return Array.isArray(o)?o.filter(function(n){return Number.isInteger(n)&&n>=0&&n<52;}).slice(0,12):[];}
function csNorm(o){
  o=o&&typeof o==='object'?o:{};
  var day=function(d){return typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)?d:'';};
  var own=csInt(o.own,15), b=o.black, a=null;
  if(b&&CS_BETS.indexOf(b.bet)>=0){
    var p=csCards(b.p),d=csCards(b.d),all=p.concat(d);
    var phase=['play','win','loss','push','natural'].indexOf(b.phase)>=0?b.phase:'';
    if(p.length>=2&&d.length>=2&&new Set(all).size===all.length&&phase)a={bet:b.bet,p:p,d:d,phase:phase};
  }
  var summons=Number.isInteger(o.summons)?o.summons&31:0, son=o.summonOn;
  return {summons:summons,summonOn:Number.isInteger(son)&&son>=0&&son<CS_SUMMONS.length&&(summons&(1<<son))?son:-1,chips:csInt(o.chips,CS_CAP),own:own,on:csInt(o.on,15)&own,free:day(o.free),skillDay:day(o.skillDay),
    memory:csInt(o.memory,2),park:csInt(o.park,2),at:Math.max(0,fin(o.at,0)),black:a};
}
function csRead(){if(!S.casino)S.casino=csNorm(null);return S.casino;}
function csSave(){csRead().at=Date.now();save();touch(true);}
function csGain(n){var o=csRead();o.chips=Math.min(CS_CAP,Math.max(0,o.chips+n));}
function csDaily(){
  var o=csRead(),day=kstDay();
  if(o.skillDay!==day){o.memory=0;o.park=0;o.skillDay=day;}
  return day;
}
function csPayout(phase,bet){return phase==='natural'?bet+Math.floor(bet*1.5):phase==='win'?bet*2:phase==='push'?bet:0;}
function csValue(a){
  var n=0,aces=0;
  a.forEach(function(c){var k=c%13;n+=k===0?11:Math.min(10,k+1);if(k===0)aces++;});
  while(n>21&&aces){n-=10;aces--;}
  return n;
}
function csDeal(used){
  var bag=[];for(var n=0;n<52;n++)if(used.indexOf(n)<0)bag.push(n);
  return bag[Math.floor(Math.random()*bag.length)];
}
function csBlackDone(b,phase){
  b.phase=phase;csGain(csPayout(phase,b.bet));
  CS.note=phase==='natural'?'블랙잭! · '+csPayout(phase,b.bet)+'칩 받음':phase==='win'?'승리 · '+csPayout(phase,b.bet)+'칩 받음':phase==='push'?'무승부 · '+b.bet+'칩 반환':'딜러 승리 · 이번 참가 칩 소모';
  CS.tone=phase==='loss'?'loss':'win';
}
function csBlackStep(stop){
  var b=csRead().black;if(!b||b.phase!=='play')return false;
  if(!stop)b.p.push(csDeal(b.p.concat(b.d)));
  var pv=csValue(b.p), dv=csValue(b.d);
  if(pv>21)csBlackDone(b,'loss');
  else if(stop||pv===21){
    while(dv<17){b.d.push(csDeal(b.p.concat(b.d)));dv=csValue(b.d);}
    csBlackDone(b,dv>21||pv>dv?'win':pv===dv?'push':'loss');
  }
  csSave();return true;
}
function csNow(){return typeof performance!=='undefined'?performance.now():Date.now();}
function csTurn(){var now=csNow();if(CS.lastTurn!=null&&now-CS.lastTurn<300)return false;CS.lastTurn=now;return true;}
function csPos(p){var f=((csNow()-p.start)%p.ms)/p.ms;return Math.round((f<.5?f:1-f)*200);}
function csParkingTick(){
  clearTimeout(CS.tick);CS.tick=0;
  if(!CS.park||!CS.park.on||!T.modalOpen||CS.tab!=='park'||document.hidden||!$('#cgModalBox .cs-park-board'))return;
  var o=CS.park, v=csPos(o), car=$('#csParkingCar'), pos=$('#csParkingPos');
  if(car)car.style.left=v+'%';
  if(pos)pos.textContent='현재 '+v+' / 목표 '+o.target;
  CS.tick=setTimeout(csParkingTick,reduced()?120:36);
}
function csPause(){
  csSlotSoundStop();
  (CS.detailTimers||[]).forEach(clearTimeout);CS.detailTimers=[];
  CS.token++;clearTimeout(CS.timer);clearTimeout(CS.tick);clearTimeout(CS.fxTimer);CS.timer=CS.tick=CS.fxTimer=0;CS.fx=null;
  if(CS.mem&&CS.mem.look.length===2)CS.mem.look=[];
  if(CS.park&&CS.park.on)CS.park.on=false;
}
function csNotice(msg,tone){CS.note=msg;CS.tone=tone||'';}
function csSkill(k,n){
  csDaily();var o=csRead();
  if(n<=0)return ' · 연습 기록';
  if(o[k]>=2)return ' · 오늘 보상 횟수 끝';
  o[k]++;csGain(n);csSave();return ' · +'+n+'칩';
}
function csCard(c,order){
  var suit=['♠','♥','♣','♦'][Math.floor(c/13)], val=['A','2','3','4','5','6','7','8','9','10','J','Q','K'][c%13],cl=/[♥♦]/.test(suit)?' red':'';
  return '<span class="cs-card'+cl+(order>=0?' fresh" style="--cd:'+(order*90)+'ms':'')+'"><b>'+val+'</b><small>'+suit+'</small></span>';
}
function csButton(a,label,i,off,cl,extra){
  return '<button type="button" class="cs-btn '+(cl||'')+'" data-cg="cs'+a+'"'+(i==null?'':' data-i="'+i+'"')+((off||csBusy()&&a!=='tab')?' disabled':'')+(extra?' '+extra:'')+'>'+label+'</button>';
}
function csRules(title,body){
  return '<details class="cs-rules"><summary>'+title+'</summary><p>'+body+'</p></details>';
}
function csBets(){
  return '<div class="cs-bets"><span>참가 칩</span>'+CS_BETS.map(function(n){return csButton('bet',n+'칩',n,false,n===CS.bet?'hot':'','aria-pressed="'+(n===CS.bet)+'"');}).join('')+'</div>';
}
function csSlotHTML(){
  var spin=CS.fx&&CS.fx.kind==='slot';
  var reels='<div class="cs-machine"><div class="cs-reels" aria-label="'+(spin?'릴 회전 중':'릴 결과')+'">'+CS.reels.map(function(i,j){return csReel(i,j,spin);}).join('')+'</div></div>';
  return csStage('cs-slot-stage',reels,spin?'릴이 하나씩 멈춰요':'세 칸의 송장을 맞춰요')+
    csBets()+csButton('spin',spin?'릴 회전 중…':'릴 돌리기',null,csRead().chips<CS.bet,'hot wide')+
    csRules('배당 보기','3개 같음: 참가 칩의 8배. 2개 같음: 1배 반환. 전부 다름: 반환 없음. 릴은 각자 6종 중 하나를 같은 확률로 뽑아요.');
}
function csBlackHTML(){
  var b=csRead().black,play=b&&b.phase==='play',fx=CS.fx&&CS.fx.kind==='black'?CS.fx.meta:null,h='';
  if(b){
    function deal(row,who){
      return row.map(function(c,i){
        var order=-1;
        if(fx&&fx.deal)order=2*i+(who==='d'?1:0);
        else if(fx&&(who==='p'?i>=fx.p:i>=fx.d||i===1&&fx.close))order=who==='p'?0:Math.max(0,i-1);
        return csCard(c,order);
      }).join('');
    }
    h='<div class="cs-table"><b>딜러 '+(play?' · 한 장 숨김':csValue(b.d))+'</b><div class="cs-hand">'+
      (play?deal([b.d[0]],'d')+'<span class="cs-card back'+(fx&&fx.deal?' fresh" style="--cd:270ms':'')+'">✦</span>':deal(b.d,'d'))+
      '</div><b>내 카드 '+csValue(b.p)+'</b><div class="cs-hand">'+deal(b.p,'p')+'</div></div>';
  }else h='<div class="cs-table cs-empty">🂡<span>21을 넘기지 않고 딜러 점수를 이겨보세요.</span></div>';
  h=csStage('cs-felt',h,fx?'카드 공개 중…':play?'한 장 더 받을까, 여기서 멈출까?':'딜러와 21 승부');
  if(play)h+='<div class="cs-pair">'+csButton('hit','히트 · 한 장')+csButton('stand','스탠드 · 멈춤',null,false,'hot')+'</div><small>진행 중인 판이 저장돼요. 나갔다 돌아와도 이어할 수 있어요.</small>';
  else h+=csBets()+csButton('deal','카드 받기',null,csRead().chips<CS.bet,'hot wide');
  return h+csRules('카드 규칙과 배당','딜러는 17 이상에서 멈춰요. A는 1 또는 11, J·Q·K는 10. 일반 승리 2배, 첫 두 장 블랙잭은 2.5배(내림), 무승부는 참가 칩을 반환해요. 더블·스플릿은 없어요.');
}
function csWheelColor(n){
  if(n===0)return 'green';
  return [1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36].indexOf(n)>=0?'red':'black';
}
function csWheelHTML(){
  var d=CS.wheel,spin=CS.fx&&CS.fx.kind==='wheel';
  var label=d==null?'칩을 놓을 색을 고르세요':({'red':'빨강','black':'검정','green':'초록'})[csWheelColor(d)]+' · '+d+'번';
  return csStage('cs-wheel-stage cs-garage'+(spin?' rolling':''),
    '<div class="cs-tabletag"><span>✦ 차고 룰렛</span><small>0–36</small></div>'+csDial(d,spin)+
    '<div data-wstage class="cs-wheel-status'+(!spin&&d!=null?' '+csWheelColor(d):'')+'">'+(spin?'공이 굴러가는 중…':label)+'</div>','')+
    '<div class="cs-colors">'+[['red','빨강'],['black','검정'],['green','초록 0']].map(function(a){return csButton('color',a[1],a[0],false,'color '+a[0]+(CS.pick===a[0]?' active':''),'aria-pressed="'+(CS.pick===a[0])+'"');}).join('')+'</div>'+
    csBets()+csButton('wheel',spin?'룰렛 회전 중…':'룰렛 돌리기',null,csRead().chips<CS.bet,'hot wide')+
    csRules('확률과 배당','0~36의 숫자가 같은 확률로 나와요. 빨강 18/37, 검정 18/37(적중 2배), 초록 0 1/37(적중 36배). 배당에는 참가 칩이 포함돼요.');
}
var CS_PACKS=['🧤','📦','🧊','🛴','🎁','🥛'];
function csMemStart(){
  var a=[0,0,1,1,2,2,3,3,4,4,5,5];
  for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),p=a[i];a[i]=a[j];a[j]=p;}
  CS.mem={a:a,look:[],done:[],turn:0,end:false};csNotice('');
}
function csMemHTML(){
  var m=CS.mem,o=csRead(),h='';
  if(m){
    h='<div class="cs-stats"><b>완료 '+m.done.length/2+'/6쌍</b><b>뒤집기 '+m.turn+'번</b></div><div class="cs-memory">'+m.a.map(function(k,i){
      var matched=m.done.indexOf(i)>=0,up=matched||m.look.indexOf(i)>=0;return csButton('flip',up?CS_PACKS[k]:'✦',i,matched||up||m.end,'tile'+(up?' shown':'')+(matched?' matched':'')+(m.just===i&&up?' just':''),'aria-label="'+(i+1)+'번 카드'+(up?' '+CS_PACKS[k]:'')+'"');
    }).join('')+'</div>';
  }
  return '<small>오늘 보상 '+o.memory+'/2회 · 참가 칩 없음</small>'+h+csButton('mem',m?'새 판':'카드 섞기',null,!!m&&m.look.length>0&&!m.end,'hot wide')+
    csRules('보상 기준','6쌍을 맞춰요. 9번 이하 +24칩, 12번 이하 +16칩, 그 이상 +8칩. 보상은 하루 2판까지이며 이후에는 무료 연습이에요.');
}
function csParkHTML(){
  var p=CS.park,q=p?(p.on?csPos(p):p.stop||0):0,z=p?p.target:50,w=7;
  var rz=reduced(),o=csRead();
  return '<small>오늘 보상 '+o.park+'/2회 · 참가 칩 없음</small>'+csStage('cs-night-road','<div class="cs-park-board">'+
    (!rz?'<div class="cs-lane'+(p&&p.on?' going':p?' stopped':'')+'"><span class="cs-zone" style="left:'+(z-w)+'%;width:'+(w*2)+'%"></span><span id="csParkingCar" style="left:'+q+'%">🚚</span></div>':'')+
    '<div id="csParkingPos">현재 '+q+' / 목표 '+z+'</div><small>정차선 가운데에 멈추면 가장 높은 보상을 받아요.</small></div>',p&&p.on?'주차 구역 중앙을 노려요':p?'정차 완료':'야간 물류 차고')+
    (p&&p.on?csButton('brake','지금 정차!',null,false,'hot wide'):csButton('park','트럭 출발',null,false,'hot wide'))+
    csRules('정차 기준','목표 숫자와의 차이 3 이하면 +24칩, 7 이하면 +15칩, 12 이하면 +6칩. 하루 2번 성공까지 보상하고 이후엔 연습이에요.');
}
function csShopHTML(){
  var o=csRead();
  var existing=CS_SHOP.map(function(g,i){
    var bit=1<<i;if(!(o.own&bit))return '';
    var on=o.on&bit;
    return '<article><span class="cs-shop-art cs-art-'+i+'">'+g.ic+'</span><div><b>'+g.n+'</b><small>이전에 획득한 장식</small></div>'+
      csButton('equip',on?'사용 중 · 끄기':'착용하기',i,false,on?'hot':'')+'</article>';
  }).join('');
  return csSummonHTML(o)+(existing?'<div class="cs-shop"><b>내 장식 보관함</b>'+existing+'</div>':'');
}
function csHTML(){
  var o=csRead(), day=csDaily(), tab=CS.tab, g=CS_GAMES.find(function(a){return a[0]===tab;});
  return '<section class="cs-panel" aria-label="배송 카지노"><header class="cs-head"><div><small>QUICKFLEX · AFTER HOURS</small><h3 tabindex="-1">🎲 배송 카지노</h3></div><span class="cs-chip">◉ '+(CS.fx?CS.fx.balance:o.chips)+' 칩</span></header>'+
    '<nav class="cs-nav" aria-label="카지노 메뉴">'+[['home','게임 라운지'],['shop','칩 상점']].map(function(x){
      return csButton('tab',x[1],x[0],false,tab===x[0]||(x[0]==='home'&&g)?'hot':'');
    }).join('')+'<button type="button" class="cs-btn" data-cg="close">닫기</button></nav>'+
    (g?'<h4>'+g[1]+' '+g[2]+'</h4><p>'+g[3]+'</p>':'')+
    (tab==='home'?'<div class="cs-daily"><div><b>매일 무료 칩</b><small>한국 시간 자정 갱신 · 80칩</small></div>'+csButton('daily',o.free===day?'오늘 받음':'80칩 받기',null,o.free===day,'hot')+'</div><div class="cs-games">'+CS_GAMES.map(function(x){
      return csButton('tab','<span>'+x[1]+'</span><b>'+x[2]+'</b><small>'+x[3]+'</small>',x[0],false,'game');}).join('')+'</div>':
      tab==='shop'?csShopHTML():tab==='summon'?csSummonHTML(o):tab==='slot'?csSlotHTML():tab==='black'?csBlackHTML():tab==='wheel'?csWheelHTML():tab==='bacc'?csBaccHTML():csParkHTML())+
    '<div class="cs-result '+(CS.fx?'pending':CS.tone)+'" role="status" aria-live="polite">'+(CS.fx?'진행 중…':CS.note?esc(CS.note):'')+'</div>'+
    '<footer>칩은 게임 안에서만 쓰는 무료 포인트예요. 구매·양도·환전하거나 EXP, 정산금과 교환할 수 없어요.</footer></section>';
}
function csPaint(){
  if(!S)return;csSummonPaint();var o=csRead(), sc=$('#cgScene'), b=$('#cgFieldLaunch');
  if(sc&&sc.getAttribute('data-casino')!==String(o.on))sc.setAttribute('data-casino',String(o.on));
  if(b)b.classList.toggle('cs-owner',!!(o.on&8));
  if(sc){
    ['car','box','neon'].forEach(function(k,i){sc.classList.toggle('cs-cos-'+k,!!(o.on&(1<<i)));});
  }
}
function csRefresh(a,i,focusHead){
  var m=$('#cgModalBox');if(!m||!m.querySelector('.cs-panel'))return;
  var el=document.activeElement, key=el&&el.getAttribute('data-cg'), idx=el&&el.getAttribute('data-i'), pos=m.scrollTop;
  m.innerHTML=csHTML();m.scrollTop=focusHead?0:pos;
  if(focusHead){var h=m.querySelector('h3');if(h)h.focus({preventScroll:true});}
  else if(key){var b=Array.prototype.find.call(m.querySelectorAll('[data-cg]'),function(x){return x.getAttribute('data-cg')===key&&x.getAttribute('data-i')===idx;});if(b&&!b.disabled)b.focus({preventScroll:true});}
  if(CS.tab==='park')csParkingTick();
}
function csAct(a,i){
  var o=csRead(), d=csDaily(), n=Number(i), b, r, v,before=o.chips;
  if(a==='csopen'){if(T.modalOpen)return false;csPause();CS.tab='home';csNotice('');queueModal(csHTML);return true;}
  var pane=$('#cgModalBox .cs-panel');if(!pane||!T.modalOpen)return false;
  if(a==='cstab'&&(['home','shop','summon'].indexOf(i)>=0||CS_GAMES.some(function(g){return g[0]===i;}))){
    csPause();CS.summonConfirm=-1;CS.summonPreview=-1;CS.tab=i;csNotice('');csRefresh(a,i,true);return true;
  }
  if(csBusy())return false;
  if(a==='csdaily'&&CS.tab==='home'&&o.free!==d){o.free=d;csGain(80);csSave();csNotice('무료 칩 +80','win');}
  else if(a==='csbet'&&['slot','black','wheel','bacc'].indexOf(CS.tab)>=0&&CS_BETS.indexOf(n)>=0){CS.bet=n;csNotice('');}
  else if(a==='csspin'&&CS.tab==='slot'&&o.chips>=CS.bet&&csTurn()){
    var old=CS.reels.slice();csGain(-CS.bet);CS.reels=[0,0,0].map(function(){return Math.floor(Math.random()*6);});
    v=new Set(CS.reels).size;r=v===1?CS.bet*8:v===2?CS.bet:0;csGain(r);csSave();
    csNotice(v===1?'세 그림 일치! · '+r+'칩 받음':v===2?'두 그림 일치 · '+r+'칩 반환':'그림이 모두 달라요 · 이번 참가 칩 소모',v===1?'win':v===2?'':'loss');
    csFx('slot',csSlotStopMs(2)+50,before,{old:old});
    csSlotSound();
  }
  else if(a==='csdeal'&&CS.tab==='black'&&o.chips>=CS.bet&&(!o.black||o.black.phase!=='play')&&csTurn()){
    csGain(-CS.bet);var deck=[];for(var j=0;j<4;j++)deck.push(csDeal(deck));b=o.black={bet:CS.bet,p:[deck[0],deck[2]],d:[deck[1],deck[3]],phase:'play'};
    var pn=csValue(b.p)===21,dn=csValue(b.d)===21;
    if(pn||dn)csBlackDone(b,pn&&dn?'push':pn?'natural':'loss');else csNotice('');csSave();
    csFx('black',680,before,{deal:true});
  }
  else if((a==='cshit'||a==='csstand')&&CS.tab==='black'){
    var hand=o.black;if(!hand||hand.phase!=='play'||!csTurn())return false;
    var p0=hand.p.length,d0=hand.d.length; if(!csBlackStep(a==='csstand'))return false;
    csFx('black',Math.max(430,370+Math.max(0,hand.d.length-d0)*90),before,{p:p0,d:d0,close:hand.phase!=='play'});
  }
  else if(a==='cscolor'&&CS.tab==='wheel'&&['red','black','green'].indexOf(i)>=0){CS.pick=i;csNotice('');}
  else if(a==='cswheel'&&CS.tab==='wheel'&&o.chips>=CS.bet&&csTurn()){
    var oldWheel=CS.wheel;csGain(-CS.bet);var w=CS.wheel=Math.floor(Math.random()*37),hit=csWheelColor(w)===CS.pick;r=hit?CS.bet*(w===0?36:2):0;csGain(r);csSave();
    csNotice(w+' · '+(hit?'적중! '+r+'칩 받음':'적중하지 않았어요 · 참가 칩 소모'),hit?'win':'loss');
    csWheelAnimate(before,oldWheel);
  }
  else if(a==='csbaccpick'&&CS.tab==='bacc'&&Object.prototype.hasOwnProperty.call(CS_BACC_LABEL,i)){CS.baccPick=i;csNotice('');}
  else if(a==='csbaccdeal'&&CS.tab==='bacc'&&o.chips>=CS.bet&&csTurn()){
    var wj=CS.bacc=csBaccRound(csBaccDraw()), pick=CS.baccPick||'player',same=pick===wj.result;
    var paid=csBaccPayout(pick,wj.result,CS.bet);csGain(paid-CS.bet);csSave();
    csNotice(CS_BACC_LABEL[wj.result]+' · '+(same?'적중! '+paid+'칩 받음':paid?'동점 · 참가 칩 반환':'적중하지 않았어요'),same?'win':paid?'':'loss');
    CS.baccRound=(CS.baccRound||0)+1;csBaccAnimate(wj,before);
  }
  else if(a==='csmem'&&CS.tab==='memory'&&(!CS.mem||CS.mem.look.length===0||CS.mem.end)){csPause();csMemStart();}
  else if(a==='csflip'&&CS.tab==='memory'){
    var m=CS.mem;if(!m||m.end||m.look.length>=2||!Number.isInteger(n)||n<0||n>=12||m.done.indexOf(n)>=0||m.look.indexOf(n)>=0)return false;
    m.look.push(n);m.just=n;csNotice('');
    if(m.look.length===2){
      m.turn++;
      if(m.a[m.look[0]]===m.a[m.look[1]]){
        m.done=m.done.concat(m.look);m.look=[];
        if(m.done.length===12){m.end=true;csNotice('송장 6쌍 완성 · '+m.turn+'번'+csSkill('memory',m.turn<=9?24:m.turn<=12?16:8),'win');}
      }else{var t=CS.token;CS.timer=setTimeout(function(){if(t===CS.token){m.look=[];csRefresh();}},650);}
    }
  }
  else if(a==='cspark'&&CS.tab==='park'&&(!CS.park||!CS.park.on)){CS.park={on:true,start:csNow(),target:30+Math.floor(Math.random()*42),ms:reduced()?4000:2600};csNotice('');}
  else if(a==='csbrake'&&CS.tab==='park'&&CS.park&&CS.park.on){
    b=CS.park;b.stop=csPos(b);b.on=false;var e=Math.abs(b.stop-b.target),rw=e<=3?24:e<=7?15:e<=12?6:0;
    csNotice((e<=3?'완벽 정차':rw?'정차 성공':'정차선을 벗어났어요')+' · 목표 차이 '+e+csSkill('park',rw),rw?'win':'loss');
  }
  else if(a.indexOf('cssummon')===0&&(CS.tab==='shop'||CS.tab==='summon')&&Number.isInteger(n)&&CS_SUMMONS[n]){
    var summon=CS_SUMMONS[n], bit=1<<n, own=!!(o.summons&bit);
    if(a==='cssummonpreview'){CS.summonPreview=CS.summonPreview===n?-1:n;CS.summonConfirm=-1;csNotice('');}
    else if(a==='cssummonask'&&!own&&o.chips>=summon.cost){CS.summonConfirm=n;csNotice(summon.n+' · 확정 버튼을 한 번 더 누르면 '+summon.cost+'칩을 사용해요.');}
    else if(a==='cssummonbuy'&&CS.summonConfirm===n&&!own&&o.chips>=summon.cost){
      csGain(-summon.cost);o.summons|=bit;o.summonOn=n;CS.summonConfirm=-1;csSave();csSummonPaint();paintTop(true);csNotice(summon.n+' · '+summon.statLabel+' +'+summon.pct+'%','win');
      // Status includes the equipped perk, not merely the purchase result.

    }else if(a==='cssummonwear'&&own){o.summonOn=o.summonOn===n?-1:n;CS.summonConfirm=-1;csSave();csSummonPaint();paintTop(true);csNotice(o.summonOn<0?'전설 소환수 동행 해제':summon.n+' 동행 중');}
    else return false;
  }
  else if(a==='csequip'&&CS.tab==='shop'&&Number.isInteger(n)&&CS_SHOP[n]&&(o.own&(1<<n))){
    v=1<<n;o.on^=v;csNotice(o.on&v?'장착 완료':'장착 해제');csSave();csPaint();
  }else return false;
  csRefresh(a,i,false);return true;
}

var CS_CSS=".cg #cgFieldLaunch.cs-launch{background:linear-gradient(140deg,#472958,#242d59);color:#ffe4ac;border-color:#ddb776;cursor:pointer}\n.cg #cgFieldLaunch.cs-owner{box-shadow:inset 0 0 0 1px #fff0b8,0 0 10px #e9b74991}\n.cg #cgFieldLaunch.cs-owner::after{content:\"✦\";margin-left:3px;color:#ffe082}\n.cg-scene.cs-cos-car #cgVeh .cg-veh-in{position:relative}\n.cg-scene.cs-cos-car #cgVeh .cg-veh-in::after{content:\"AURORA\";position:absolute;bottom:2px;left:50%;transform:translateX(-50%);padding:1px 3px;border-radius:4px;border:1px solid #c1f6ff;line-height:1.1;background:#591996;color:#fff;font-size:6px;font-weight:950;box-shadow:0 0 8px #dd93f6}\n.cg-scene.cs-cos-box .cg-box-in{outline:2px dashed #f8d278;outline-offset:4px;border-radius:13px}\n.cg-scene.cs-cos-neon .cg-road{box-shadow:0 2px 0 #baa5ff,inset 0 4px 0 #66e2d570,inset 0 -3px 0 #eda1ff75}\n.cg .cs-panel{color:#fff2df;background:linear-gradient(156deg,#28213e,#17152c 57%,#25243f);border:1px solid #c3a46a9c;border-radius:14px;padding:12px;text-align:left;font-size:13px;box-sizing:border-box}\n.cg .cs-panel :where(h3,h4,p,footer){margin:0}\n.cg .cs-panel h3{color:#ffe5a1;font-size:20px;line-height:1.2}\n.cg .cs-panel h4{margin-top:12px;color:#ffe8b8;font-size:17px}\n.cg .cs-panel p{color:#e5dbf7;margin:5px 0 8px;line-height:1.4}\n.cg .cs-panel small{font-size:11px;color:#e5dbf7;line-height:1.35}\n.cg .cs-head,.cg .cs-daily,.cg .cs-stats{display:flex;align-items:center;justify-content:space-between;gap:6px}\n.cg .cs-head div{min-width:0}\n.cg .cs-head small{display:block;margin-bottom:4px;font-size:8px;letter-spacing:.11em;color:#eecd9a}\n.cg .cs-chip{white-space:nowrap;padding:6px 8px;border-radius:99px;border:1px solid #d5b884;color:#ffe7a5;background:#6f4b1c41;font-weight:900;font-size:11px}\n.cg .cs-nav{display:flex;gap:5px;margin:12px 0}\n.cg .cs-nav>*{flex:1}\n.cg .cs-btn{min-height:42px;padding:5px 8px;border-radius:9px;border:1px solid #a795c070;background:#352a4c;color:#fff2ef;font:inherit;font-size:12px;font-weight:850;cursor:pointer}\n.cg .cs-btn:disabled{opacity:.55;cursor:default}\n.cg .cs-btn:focus-visible,.cg .cs-rules summary:focus-visible{outline:2px solid #ffe08a;outline-offset:2px}\n.cg .cs-btn.hot{background:linear-gradient(135deg,#ffdf8c,#efb44d);color:#271629;border-color:#ffe1a3}\n.cg .cs-btn.wide{width:100%;margin-top:8px}\n.cg .cs-daily{padding:9px;border-radius:10px;background:#5e45744d;border:1px solid #ad90c66e}\n.cg .cs-daily small,.cg .cs-shop small{display:block;margin-top:2px}\n.cg .cs-games{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:9px}\n.cg .cs-games .game{min-width:0;display:grid;text-align:left;gap:3px;line-height:1.2;padding:8px;background:linear-gradient(132deg,#4d3264,#29243e);border-color:#b88cc991}\n.cg .cs-games .game:nth-child(even){background:linear-gradient(132deg,#2b5262,#282b4a)}\n.cg .cs-games .game:last-child{grid-column:1/-1;grid-template-columns:auto 1fr;align-items:center;column-gap:8px}\n.cg .cs-games .game:last-child small{grid-column:2}\n.cg .cs-games .game span{font-size:23px}\n.cg .cs-games .game small{font-size:10px}\n.cg .cs-result{margin-top:8px;border-radius:8px;min-height:0;font-size:12px;font-weight:800}\n.cg .cs-result:not(:empty){padding:8px;border:1px solid #ab93bb78;background:#51365c81}\n.cg .cs-result.win{color:#c2fbdc}\n.cg .cs-result.loss{color:#ffe1d3}\n.cg .cs-panel footer{margin-top:9px;color:#cabbdc;font-size:9px;line-height:1.45}\n.cg .cs-machine{padding:10px;border-radius:10px;border:1px solid #ad8294;background:linear-gradient(140deg,#7c3f5b,#2d2441);text-align:center}\n.cg .cs-machine i{display:block;margin-top:5px;font-size:11px;color:#fff1cb;font-style:normal}\n.cg .cs-reels{display:flex;gap:6px;justify-content:center}\n.cg .cs-reels span{display:grid;place-items:center;width:54px;height:52px;border:2px solid #e2ba80;border-radius:9px;background:#f6e7d5;color:#29182f;font-size:27px}\n.cg .cs-bets,.cg .cs-colors,.cg .cs-pair{display:flex;gap:6px;align-items:center;margin-top:8px}\n.cg .cs-bets button,.cg .cs-colors button,.cg .cs-pair button{flex:1}\n.cg .cs-bets span{white-space:nowrap;text-align:left;font-size:11px}\n.cg .cs-rules{margin-top:7px;border-radius:8px;background:#8d74952d;padding:6px 8px}\n.cg .cs-rules summary{cursor:pointer;padding:4px;font-weight:850;font-size:11px}\n.cg .cs-rules p{margin:4px 0 3px;font-size:11px}\n.cg .cs-table{display:grid;gap:5px;padding:8px;background:#173f42;border:1px solid #77b2a5;border-radius:10px}\n.cg .cs-table.cs-empty{font-size:24px;text-align:center}\n.cg .cs-table.cs-empty span{font-size:12px}\n.cg .cs-table b{font-size:11px}\n.cg .cs-hand{display:flex;flex-wrap:wrap;gap:4px;min-height:38px}\n.cg .cs-card{display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:28px;height:38px;padding:0 4px;border:1px solid #e9d0ab;border-radius:5px;background:#fff3df;color:#231938;box-shadow:0 2px 0 #21152f6b}\n.cg .cs-card small{color:inherit;font-size:11px}\n.cg .cs-card.red{color:#a93451}\n.cg .cs-card.back{background:repeating-linear-gradient(135deg,#65458b 0 3px,#9a78bb 3px 6px);color:#fff}\n.cg .cs-wheel{display:grid;place-items:center;height:101px}\n.cg .cs-wheel-dial{display:grid;place-items:center;width:96px;height:96px;border-radius:50%;border:3px solid #d7b478;background:conic-gradient(#329570 0 14deg,#bd4957 14deg 55deg,#25253d 55deg 100deg,#bd4957 100deg 145deg,#25253d 145deg 185deg,#bd4957 185deg 230deg,#25253d 230deg 275deg,#bd4957 275deg 320deg,#25253d 320deg 360deg);box-shadow:0 0 13px #e5a9b952}\n.cg .cs-wheel-dial b{display:grid;place-items:center;width:42px;height:42px;border-radius:50%;border:2px solid #e9c47c;background:#342841;font-size:24px}\n.cg .cs-wheel-dial b.red,.cg .cs-colors .red{background:#a7304c}\n.cg .cs-wheel-dial b.green,.cg .cs-colors .green{background:#236653}\n.cg .cs-wheel-dial b.black,.cg .cs-colors .black{background:#25243a}\n.cg .cs-colors .active{outline:2px solid #ffdc86;outline-offset:-2px}\n.cg .cs-stats{margin:8px 0;font-size:12px;color:#f1dfbd}\n.cg .cs-memory{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px}\n.cg .cs-memory .tile{padding:0;min-width:0;font-size:19px;background:linear-gradient(135deg,#644575,#3c325b);color:#f1dbc7}\n.cg .cs-memory .tile.shown{opacity:1;background:#614d75}\n.cg .cs-memory .tile.matched{background:#245e58;border-color:#7bc1a5}\n.cg .cs-park-board{display:grid;gap:6px;margin-top:8px;border-radius:10px;background:#292f4b;border:1px solid #a685968a;padding:9px;font-weight:850;text-align:center;font-variant-numeric:tabular-nums}\n.cg .cs-lane{position:relative;height:32px;margin:0 9px;border-radius:6px;background:linear-gradient(#55536a 0 44%,#d5c474 44% 50%,#55536a 50%)}\n.cg .cs-zone{position:absolute;top:0;height:100%;background:#61cf9b88;box-shadow:inset 1px 0 #6fffc0,inset -1px 0 #6fffc0}\n.cg #csParkingCar{position:absolute;top:3px;transform:translateX(-50%);font-size:21px}\n.cg .cs-shop article{display:grid;grid-template-columns:36px minmax(0,1fr) auto;align-items:center;gap:6px;padding:6px;margin-top:6px;border:1px solid #ab86bb9c;border-radius:9px;background:#52456d9c}\n.cg .cs-shop article small{font-size:9px}\n.cg .cs-shop-art{display:grid;place-items:center;width:34px;height:35px;border-radius:7px;background:#b990bc55;font-size:23px}\n@media(max-width:355px){.cg .cs-panel{padding:9px}.cg .cs-btn{padding-inline:5px;font-size:11px}.cg .cs-shop article{grid-template-columns:30px minmax(0,1fr) auto}.cg .cs-shop-art{width:29px}}\n@media(prefers-reduced-motion:no-preference){\n .cg .cs-machine.reveal .cs-reels span,.cg .cs-wheel.reveal .cs-wheel-dial b{animation:csReveal .22s cubic-bezier(.18,.68,.3,1.1) both}\n .cg .cs-machine.reveal .cs-reels span:nth-child(2){animation-delay:.045s}\n .cg .cs-machine.reveal .cs-reels span:nth-child(3){animation-delay:.09s}\n @keyframes csReveal{from{transform:translateY(-5px) scale(.85);opacity:.55}to{transform:translateY(0) scale(1);opacity:1}}\n}\n";
function playRebirthFx(g){
  var sc=$('#cgScene'); if(!sc) return;
  var r=sc.getBoundingClientRect();
  burst(r.width/2,r.height/2,20,['🌅','🏅','✨','📦']);
  banner('<b>🌅 새 출발 · 명성 +'+g+'</b><i>모든 수익 +'+(S.fame*5)+'%로 다시 시작</i>','rb',2600);
  an(sc,{filter:['brightness(2.2)','brightness(1)'],duration:1200,ease:'outExpo'});
  sWin();
}
/* ---------------- 인트로 ---------------- */
/* ---------- 그림: 손그림 느낌의 굵은 외곽선 + 단색 면 (SVG). 모두 이 게임만의 그림이에요 ---------- */
var AO='#2b1d16';
function svA(w,h,body,cls){ return '<svg class="ar'+(cls?' '+cls:'')+'" viewBox="0 0 '+w+' '+h+'" width="'+(w/h).toFixed(3)+'em" height="1em" aria-hidden="true" focusable="false"><g stroke="'+AO+'" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">'+body+'</g></svg>'; }
function arPick(a){ return a[Math.floor(Math.random()*a.length)]; }
function arWheel(x,y,r){ return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="#2f3340"/><circle cx="'+x+'" cy="'+y+'" r="'+(r*0.42).toFixed(1)+'" fill="#c9d1dc" stroke-width="1.6"/>'; }
/* 택배 상자 */
var AR_BOX={c:['#f0bf76','#cf9150','#b47a3c','#f6e3bd'],g:['#ffe07a','#f2b430','#d39417','#fff4c2'],v:['#b9a3ff','#8c6cf0','#6d4fd6','#efe8ff'],f:['#f4f8fc','#cfdbe8','#b3c4d6','#5fb2ff']};
function arBox(kind){
  var c=AR_BOX[kind]||AR_BOX.c;
  var b='<polygon points="8,22 32,12 56,22 32,32" fill="'+c[0]+'"/>'+
    '<polygon points="8,22 32,32 32,58 8,48" fill="'+c[1]+'"/>'+
    '<polygon points="32,32 56,22 56,48 32,58" fill="'+c[2]+'"/>'+
    '<polygon points="19,17.4 24,15.4 47,25.4 42,27.4" fill="'+c[3]+'" stroke-width="1.6"/>'+
    '<polygon points="42,27.4 47,25.4 47,50.4 42,52.4" fill="'+c[3]+'" stroke-width="1.6"/>'+
    '<polygon points="12.5,32 25,37.2 25,45 12.5,39.8" fill="#fffaf0" stroke-width="1.6"/>'+
    '<path d="M15 36.4 L22.5 39.5 M15 39.4 L20 41.5" stroke-width="1.3"/>';
  if(kind==='g') b+='<path d="M50 8 L51.6 12 L56 13.4 L51.6 15 L50 19 L48.4 15 L44 13.4 L48.4 12Z" fill="#fff" stroke-width="1.6"/>';
  return svA(64,64,b);
}
function arParcel(p){
  var k=p.box?'g':(p.star?'v':(p.fresh?'f':'c'));
  return arBox(k)+(p.ic&&p.ic!=='📦'?'<span class="pc-ic">'+p.ic+'</span>':'');
}
/* 하늘 */
function arSun(){
  var r='', i; for(i=0;i<8;i++){ var a=i*Math.PI/4, x1=32+Math.cos(a)*20, y1=32+Math.sin(a)*20, x2=32+Math.cos(a)*27, y2=32+Math.sin(a)*27; r+='<path d="M'+x1.toFixed(1)+' '+y1.toFixed(1)+' L'+x2.toFixed(1)+' '+y2.toFixed(1)+'" stroke="#ffb52e" stroke-width="4"/>'; }
  return svA(64,64,r+'<circle cx="32" cy="32" r="15" fill="#ffd84a"/><circle cx="27" cy="30" r="1.6" fill="'+AO+'" stroke="none"/><circle cx="37" cy="30" r="1.6" fill="'+AO+'" stroke="none"/><path d="M27.5 36 Q32 39.5 36.5 36" fill="none" stroke-width="2"/><circle cx="24" cy="35" r="2.2" fill="#ff9a7a" stroke="none" opacity=".7"/><circle cx="40" cy="35" r="2.2" fill="#ff9a7a" stroke="none" opacity=".7"/>');
}
function arMoon(){ return svA(64,64,'<path d="M40 10 A22 22 0 1 0 54 44 A18 18 0 1 1 40 10Z" fill="#ffeaa0"/><circle cx="28" cy="40" r="3" fill="#f0d27a" stroke-width="1.4"/><circle cx="22" cy="28" r="2" fill="#f0d27a" stroke-width="1.4"/>'); }
function arPlanet(){ return svA(64,64,'<ellipse cx="32" cy="34" rx="28" ry="8" fill="none" stroke="#e8b86a" stroke-width="4" transform="rotate(-18 32 34)"/><circle cx="32" cy="32" r="15" fill="#f08a5d"/><path d="M19 28 Q32 24 45 28" fill="none" stroke-width="2"/><path d="M4 42 Q32 52 60 26" fill="none" stroke="#e8b86a" stroke-width="4" transform="rotate(0)"/>'); }
function arCloud(){ return svA(80,44,'<path d="M14 38 Q4 38 6 29 Q8 21 18 23 Q20 10 34 12 Q44 3 55 13 Q67 11 68 24 Q78 25 75 33 Q73 38 64 38 Z" fill="#fff"/><path d="M14 38 L64 38" stroke="#dfe7f1" stroke-width="3"/>'); }
/* 건물 · 나무 (구역 장식) */
var AR_DECO={
  house:function(){ return svA(56,56,'<rect x="11" y="28" width="34" height="25" fill="#f4dcae"/><polygon points="6,30 28,10 50,30" fill="#e0574f"/><rect x="24" y="39" width="9" height="14" fill="#9a643f"/><rect x="14" y="34" width="7" height="7" fill="#9fd6ff"/><rect x="36" y="34" width="6" height="7" fill="#9fd6ff"/>'); },
  house2:function(){ return svA(56,56,'<rect x="36" y="10" width="6" height="12" fill="#b9775a"/><rect x="10" y="26" width="36" height="27" fill="#fff0d2"/><polygon points="5,28 28,9 51,28" fill="#4f84d9"/><rect x="15" y="34" width="9" height="9" fill="#9fd6ff"/><rect x="31" y="38" width="9" height="15" fill="#7a5235"/>'); },
  tree:function(){ return svA(56,56,'<rect x="25" y="36" width="7" height="18" fill="#8e5d3b"/><path d="M28 7 C40 7 46 17 44 25 C52 29 48 41 38 39 L18 39 C8 41 4 29 12 25 C10 15 16 7 28 7Z" fill="#5fbf5a"/><path d="M18 24 Q22 20 26 22" fill="none" stroke="#3f9a3d" stroke-width="2"/>'); },
  shop:function(){ return svA(56,56,'<rect x="7" y="24" width="42" height="29" fill="#fff4e0"/><path d="M5 24 L51 24 L48 15 L8 15Z" fill="#ff7a6b"/><path d="M15 15 L13 24 M23 15 L22 24 M33 15 L34 24 M41 15 L43 24" stroke-width="2"/><rect x="12" y="31" width="14" height="12" fill="#9fd6ff"/><rect x="31" y="31" width="11" height="22" fill="#6db36d"/>'); },
  apt:function(){ var w=''; for(var r=0;r<5;r++) for(var c=0;c<3;c++) w+='<rect x="'+(16+c*9)+'" y="'+(10+r*8)+'" width="5" height="5" fill="#8fc4f0" stroke-width="1.4"/>'; return svA(56,56,'<rect x="11" y="4" width="34" height="50" fill="#dfe6f0"/>'+w); },
  apt2:function(){ var w=''; for(var r=0;r<4;r++) for(var c=0;c<2;c++) w+='<rect x="'+(18+c*12)+'" y="'+(16+r*9)+'" width="7" height="5" fill="#ffe08a" stroke-width="1.4"/>'; return svA(56,56,'<rect x="12" y="10" width="32" height="44" fill="#f0c9a8"/><rect x="10" y="7" width="36" height="5" fill="#c98e6a"/>'+w); },
  hosp:function(){ return svA(56,56,'<rect x="9" y="16" width="38" height="38" fill="#f2f6fa"/><rect x="22" y="4" width="12" height="12" fill="#ff6b6b"/><path d="M28 6.5 V13.5 M24.5 10 H31.5" stroke="#fff" stroke-width="2.6"/><rect x="14" y="24" width="8" height="7" fill="#9fd6ff"/><rect x="34" y="24" width="8" height="7" fill="#9fd6ff"/><rect x="23" y="40" width="10" height="14" fill="#9fd6ff"/>'); },
  tower:function(){ return svA(56,56,'<path d="M28 0 V8" stroke-width="2"/><polygon points="16,10 40,10 42,54 14,54" fill="#79a9df"/><path d="M22 12 L21 54 M28 10 L28 54 M34 12 L35 54" stroke="#4f7cb3" stroke-width="2"/><path d="M15.5 24 H40.5 M15 38 H41" stroke="#4f7cb3" stroke-width="2"/>'); },
  tower2:function(){ return svA(56,56,'<rect x="14" y="6" width="28" height="48" fill="#8f9cb5"/><rect x="18" y="2" width="20" height="5" fill="#6d7a94"/><path d="M19 12 V50 M25 12 V50 M31 12 V50 M37 12 V50" stroke="#ffe08a" stroke-width="2.4" stroke-dasharray="3 4"/>'); },
  bank:function(){ return svA(56,56,'<polygon points="5,20 28,6 51,20" fill="#f3ead6"/><rect x="7" y="20" width="42" height="5" fill="#e2d6bb"/><rect x="11" y="25" width="5" height="22" fill="#fff"/><rect x="20" y="25" width="5" height="22" fill="#fff"/><rect x="31" y="25" width="5" height="22" fill="#fff"/><rect x="40" y="25" width="5" height="22" fill="#fff"/><rect x="5" y="47" width="46" height="7" fill="#e2d6bb"/><circle cx="28" cy="14" r="3" fill="#ffd84a" stroke-width="1.6"/>'); },
  hotel:function(){ return svA(56,56,'<rect x="12" y="8" width="32" height="46" fill="#e8b4c8"/><rect x="21" y="2" width="14" height="9" fill="#fff"/><path d="M25 4 V9 M31 4 V9 M25 6.5 H31" stroke-width="1.8"/><path d="M17 18 H39 M17 27 H39 M17 36 H39" stroke="#fff" stroke-width="3"/><rect x="23" y="44" width="10" height="10" fill="#9fd6ff"/>'); },
  factory:function(){ return svA(56,56,'<rect x="38" y="6" width="7" height="22" fill="#b06a52"/><circle cx="44" cy="4" r="3.5" fill="#e6ebf2" stroke-width="1.6"/><path d="M5 54 V26 L17 18 V26 L29 18 V26 L41 18 V26 L51 22 V54Z" fill="#c9cfd8"/><rect x="11" y="36" width="9" height="7" fill="#ffe08a"/><rect x="25" y="36" width="9" height="7" fill="#ffe08a"/><rect x="38" y="40" width="9" height="14" fill="#7d8796"/>'); },
  crane:function(){ return svA(56,56,'<path d="M16 54 V8 H50" fill="none" stroke="#f2b430" stroke-width="5"/><path d="M16 54 V8 H50" fill="none" stroke-width="1.6"/><path d="M44 8 V26" stroke-width="1.6"/><rect x="39" y="26" width="10" height="9" fill="#cf9150"/><rect x="9" y="48" width="14" height="6" fill="#7d8796"/>'); },
  boxes:function(){ return svA(56,56,'<rect x="6" y="32" width="22" height="22" fill="#cf9150"/><rect x="28" y="32" width="22" height="22" fill="#b47a3c"/><rect x="17" y="10" width="22" height="22" fill="#f0bf76"/><path d="M28 10 V32 M17 32 V54 M39 32 V54" stroke="#f6e3bd" stroke-width="3"/>'); },
  wh:function(){ return svA(56,56,'<polygon points="3,22 28,10 53,22" fill="#7d93b8"/><rect x="5" y="22" width="46" height="32" fill="#a9b8d0"/><rect x="15" y="30" width="26" height="24" fill="#e8edf4"/><path d="M15 36 H41 M15 42 H41 M15 48 H41" stroke-width="1.6"/>'); },
  planet:function(){ return arPlanet(); },
  sat:function(){ return svA(56,56,'<rect x="4" y="20" width="14" height="14" fill="#5f8fe0"/><rect x="38" y="20" width="14" height="14" fill="#5f8fe0"/><path d="M18 27 H38" stroke-width="2"/><rect x="21" y="19" width="14" height="16" rx="3" fill="#d9dee7"/><path d="M28 19 V11" stroke-width="2"/><circle cx="28" cy="9" r="3" fill="#ff6b6b" stroke-width="1.6"/>'); },
  star:function(){ return svA(56,56,'<path d="M28 6 L33 22 L50 22 L36 32 L41 49 L28 39 L15 49 L20 32 L6 22 L23 22Z" fill="#ffe07a"/>'); },
  earth:function(){ return svA(56,56,'<circle cx="28" cy="28" r="22" fill="#5aa9e6"/><path d="M14 18 Q22 14 26 22 Q22 30 14 28Z M32 30 Q42 26 44 36 Q36 44 30 38Z" fill="#6cc46a" stroke-width="1.8"/>'); },
  rocket:function(){ return svA(56,56,'<path d="M28 4 Q40 16 38 38 H18 Q16 16 28 4Z" fill="#f2f6fa"/><circle cx="28" cy="20" r="5" fill="#8fc4f0" stroke-width="1.8"/><path d="M18 30 L10 42 L18 40Z M38 30 L46 42 L38 40Z" fill="#ff6b6b"/><path d="M22 38 L28 52 L34 38Z" fill="#ffb52e"/>'); }
};
var AR_ZONE=[
  ['house','tree','house2','shop','tree','house','house2','tree','shop'],
  ['apt','tree','apt2','shop','apt','hosp','tree','apt2','apt'],
  ['tower','bank','tower2','hotel','tower','bank','tower2','shop','hotel'],
  ['factory','crane','boxes','wh','factory','crane','wh','boxes','factory'],
  ['planet','sat','star','rocket','earth','sat','star','planet','star']
];
function arDeco(k){ var f=AR_DECO[k]; return f?f():''; }
/* 탈것 (왼쪽을 바라봐요) */
function arCar(col,kind){
  col=col||'#ff6b6b';
  if(kind==='bus') return svA(96,48,'<rect x="6" y="8" width="84" height="30" rx="7" fill="'+col+'"/><path d="M14 14 H82 V24 H14Z" fill="#cfe9ff" stroke-width="2"/><path d="M32 14 V24 M50 14 V24 M68 14 V24" stroke-width="2"/>'+arWheel(24,38,7)+arWheel(72,38,7));
  if(kind==='truck') return svA(96,52,'<rect x="34" y="6" width="58" height="34" rx="3" fill="'+col+'"/><path d="M6 40 V24 Q8 16 16 16 H34 V40Z" fill="#f2f6fa"/><path d="M10 25 Q12 20 18 20 H28 V27 H10Z" fill="#cfe9ff" stroke-width="2"/><rect x="48" y="14" width="30" height="12" rx="2" fill="#fff" stroke-width="1.8"/>'+arWheel(20,42,7)+arWheel(56,42,7)+arWheel(78,42,7));
  if(kind==='taxi') return svA(72,44,'<rect x="28" y="4" width="16" height="7" rx="2" fill="#fff" stroke-width="1.8"/><path d="M6 32 V24 Q8 18 16 17 L22 10 H50 L58 17 Q66 18 66 26 V32Z" fill="#ffd23f"/><path d="M24 14 H35 V19 H20Z M39 14 H48 L53 19 H39Z" fill="#cfe9ff" stroke-width="1.8"/>'+arWheel(18,34,6.5)+arWheel(54,34,6.5));
  if(kind==='scooter') return svA(56,48,'<path d="M10 22 L16 8 H20" fill="none" stroke-width="3"/><path d="M14 30 H44 Q48 24 42 20 H26 L22 30" fill="'+col+'"/><circle cx="34" cy="10" r="6" fill="#f4c8a0"/><path d="M28 10 Q34 2 40 8" fill="'+col+'" stroke-width="2"/><path d="M30 16 L34 22" stroke-width="3"/>'+arWheel(12,36,6.5)+arWheel(44,36,6.5));
  if(kind==='bike') return svA(56,48,'<path d="M12 34 L24 20 L38 34 M24 20 H36 L38 34 M24 20 L20 14 H16" fill="none" stroke-width="2.6"/>'+arWheel(12,34,8)+arWheel(42,34,8));
  if(kind==='ufo') return svA(72,44,'<ellipse cx="36" cy="18" rx="13" ry="11" fill="#9fe8d8"/><ellipse cx="36" cy="26" rx="32" ry="9" fill="#b7bfcc"/><circle cx="18" cy="27" r="2.5" fill="#ffe07a" stroke-width="1.4"/><circle cx="36" cy="30" r="2.5" fill="#ffe07a" stroke-width="1.4"/><circle cx="54" cy="27" r="2.5" fill="#ffe07a" stroke-width="1.4"/>');
  if(kind==='rocketL') return svA(80,40,'<path d="M8 20 Q22 6 56 10 V30 Q22 34 8 20Z" fill="#f2f6fa"/><circle cx="30" cy="20" r="5" fill="#8fc4f0" stroke-width="1.8"/><path d="M48 10 L60 2 L58 12Z M48 30 L60 38 L58 28Z" fill="#ff6b6b"/><path d="M56 13 L74 20 L56 27Z" fill="#ffb52e"/>');
  if(kind==='van') return svA(80,46,'<path d="M6 34 V20 Q8 10 20 9 H74 V34Z" fill="'+col+'"/><path d="M12 20 Q14 14 22 14 H30 V21 H12Z" fill="#cfe9ff" stroke-width="1.8"/><path d="M36 9 V34" stroke-width="1.8"/>'+arWheel(20,36,6.5)+arWheel(62,36,6.5));
  return svA(72,44,'<path d="M6 32 V24 Q8 18 16 17 L22 9 H48 L57 17 Q66 18 66 26 V32Z" fill="'+col+'"/><path d="M24 13 H35 V18 H20Z M39 13 H47 L52 18 H39Z" fill="#cfe9ff" stroke-width="1.8"/><path d="M60 22 H65" stroke="#ffe07a" stroke-width="3"/>'+arWheel(18,34,6.5)+arWheel(54,34,6.5));
}
var AR_TRAFFIC=[
  [['car','#ff6b6b'],['car','#5fa8ff'],['scooter','#5fbf5a'],['bike'],['van','#ffffff'],['car','#ffd23f']],
  [['car','#ff8a5c'],['car','#8f7bff'],['bus','#5fbf5a'],['taxi'],['scooter','#ff6b6b'],['van','#9fe0ff']],
  [['taxi'],['car','#2f3340'],['bus','#4f84d9'],['car','#ff6b6b'],['van','#f2f6fa'],['taxi']],
  [['truck','#4f84d9'],['truck','#ffd23f'],['van','#f2f6fa'],['truck','#ff8a5c'],['van','#5fbf5a']],
  [['ufo'],['rocketL'],['ufo'],['rocketL']]
];
function arTraffic(z){ var t=arPick(AR_TRAFFIC[Math.min(4,z)]); return arCar(t[1],t[0]); }
/* 사람 (행인 · 직원) */
function arPerson(o){
  o=o||{};
  var sk=o.skin||arPick(['#f4c8a0','#e9b48a','#d79b6f']), sh=o.shirt||arPick(['#ff8a5c','#5fa8ff','#5fbf5a','#b98cff','#ffd23f','#ff6b9a']), pa=o.pants||'#3a4158', hr=o.hair||arPick(['#3a2a20','#5a3a24','#1f1a17','#8a5a3b']);
  var b='<rect x="17" y="40" width="5" height="14" rx="2" fill="'+pa+'"/><rect x="25" y="40" width="5" height="14" rx="2" fill="'+pa+'"/>'+
    '<path d="M13 42 Q13 26 24 26 Q35 26 35 42Z" fill="'+sh+'"/>'+
    '<circle cx="24" cy="17" r="10" fill="'+sk+'"/>'+
    (o.cap?'<path d="M14 15 Q15 6 24 6 Q33 6 34 15Z" fill="'+o.cap+'"/><path d="M14 15 H6" stroke="'+AO+'" stroke-width="3"/>':'<path d="M14 15 Q15 6 24 6 Q34 6 34 14 Q28 10 20 12 Q16 13 14 15Z" fill="'+hr+'"/>')+
    '<circle cx="20" cy="18" r="1.4" fill="'+AO+'" stroke="none"/><circle cx="27" cy="18" r="1.4" fill="'+AO+'" stroke="none"/>';
  if(o.box) b+='<rect x="4" y="27" width="14" height="12" fill="#cf9150"/><path d="M11 27 V39" stroke="#f6e3bd" stroke-width="2.4"/>';
  if(o.tie) b+='<path d="M24 28 L22 34 L24 40 L26 34Z" fill="'+o.tie+'" stroke-width="1.4"/>';
  return svA(48,56,b);
}
function arDog(){ return svA(56,40,'<rect x="14" y="26" width="5" height="11" rx="2" fill="#c98a45"/><rect x="36" y="26" width="5" height="11" rx="2" fill="#c98a45"/><ellipse cx="28" cy="24" rx="17" ry="8" fill="#e9b46a"/><circle cx="10" cy="16" r="8" fill="#e9b46a"/><path d="M6 10 L4 4 L11 9Z" fill="#c98a45"/><circle cx="8" cy="15" r="1.4" fill="'+AO+'" stroke="none"/><path d="M44 20 Q52 12 50 8" fill="none" stroke-width="2.6"/>'); }
function arAstro(){ return svA(48,56,'<rect x="16" y="40" width="7" height="14" rx="3" fill="#e8edf4"/><rect x="25" y="40" width="7" height="14" rx="3" fill="#e8edf4"/><rect x="12" y="26" width="24" height="17" rx="6" fill="#f2f6fa"/><circle cx="24" cy="17" r="12" fill="#f2f6fa"/><rect x="16" y="12" width="16" height="10" rx="5" fill="#5fa8ff"/><path d="M19 15 L22 15" stroke="#fff" stroke-width="2"/>'); }
function arWalker(z){
  if(z===4) return Math.random()<0.6?arAstro():arPerson({shirt:'#9fe8d8',skin:'#9fe08a',hair:'#5fbf5a'});
  if(Math.random()<0.15) return arDog();
  if(z===3) return arPerson({cap:'#ffd23f',shirt:'#ff8a5c'});
  if(z===2&&Math.random()<0.5) return arPerson({shirt:'#2f3340',pants:'#2f3340',tie:'#ff6b6b'});
  return arPerson({});
}
function arBird(z){ if(z===4) return AR_DECO.star(); return svA(40,28,'<path d="M4 14 Q12 4 20 14 Q28 4 36 14" fill="none" stroke-width="3"/>'); }
/* 직원 (모자 색으로 구분) */
var AR_CREW=['#5fbf5a','#5fa8ff','#ff8a5c','#b98cff','#ffd23f','#ff6b9a','#9fe8d8','#f2f6fa'];
function arCrew(i){ return arPerson({cap:AR_CREW[i%AR_CREW.length],shirt:AR_CREW[(i+3)%AR_CREW.length],box:true,skin:'#f4c8a0'}); }
/* 내 탈것 */
function arVeh(i){
  switch(i){
    case 0: return svA(64,48,'<path d="M8 10 L14 10 L22 38" fill="none" stroke-width="3"/><rect x="22" y="14" width="22" height="14" fill="#cf9150"/><rect x="24" y="2" width="18" height="12" fill="#f0bf76"/><path d="M18 30 H50" stroke-width="3"/>'+arWheel(24,38,6)+arWheel(46,38,6));
    case 1: return svA(64,48,'<rect x="4" y="10" width="16" height="12" fill="#cf9150"/><path d="M12 22 V30 M16 36 L28 20 L44 36 M28 20 H42 L44 36 M42 20 L46 12 H52" fill="none" stroke-width="2.8"/>'+arWheel(14,36,9)+arWheel(48,36,9));
    case 2: return svA(64,48,'<rect x="4" y="12" width="18" height="15" rx="2" fill="#ff6b6b"/><path d="M8 18 H18" stroke="#fff" stroke-width="2"/><path d="M50 26 L54 8 H58" fill="none" stroke-width="3"/><path d="M8 32 H48 Q54 26 46 22 H26 L20 32" fill="#5fbf5a"/>'+arWheel(14,38,7)+arWheel(50,38,7));
    case 3: return svA(72,44,'<path d="M6 32 V22 Q8 12 22 11 H52 Q64 12 66 24 V32Z" fill="#ffd23f"/><path d="M42 15 H51 Q58 15 60 22 H42Z" fill="#cfe9ff" stroke-width="1.8"/><path d="M26 15 H38 V22 H24Z" fill="#cfe9ff" stroke-width="1.8"/>'+arWheel(20,34,7)+arWheel(54,34,7));
    case 4: return svA(96,52,'<rect x="4" y="6" width="58" height="34" rx="3" fill="#f2f6fa"/><path d="M14 18 H50" stroke="#5fa8ff" stroke-width="5"/><path d="M62 40 V16 H80 Q90 18 90 30 V40Z" fill="#5fa8ff"/><path d="M68 20 H78 Q84 21 85 28 H68Z" fill="#cfe9ff" stroke-width="2"/>'+arWheel(18,42,7)+arWheel(42,42,7)+arWheel(76,42,7));
    case 5: return svA(112,52,'<rect x="4" y="4" width="76" height="36" rx="3" fill="#4f84d9"/><path d="M4 22 H80" stroke-width="1.8"/><rect x="18" y="10" width="44" height="8" rx="2" fill="#ffd23f" stroke-width="1.6"/><path d="M80 40 V14 H96 Q106 16 106 30 V40Z" fill="#f2f6fa"/><path d="M86 18 H95 Q101 19 102 27 H86Z" fill="#cfe9ff" stroke-width="2"/>'+arWheel(16,42,7)+arWheel(32,42,7)+arWheel(64,42,7)+arWheel(92,42,7));
    case 6: return svA(96,56,'<polygon points="4,22 40,6 76,22" fill="#7d93b8"/><rect x="6" y="22" width="68" height="32" fill="#a9b8d0"/><rect x="18" y="30" width="28" height="24" fill="#e8edf4"/><path d="M18 36 H46 M18 42 H46 M18 48 H46" stroke-width="1.6"/><rect x="52" y="30" width="16" height="10" fill="#ffe08a" stroke-width="1.8"/><path d="M76 54 V36 H86 Q92 38 92 46 V54Z" fill="#ff6b6b"/>');
    case 7: return svA(100,56,'<path d="M4 54 V24 L20 14 V24 L36 14 V24 L52 14 V24 L68 18 V54Z" fill="#c9cfd8"/><rect x="58" y="4" width="8" height="18" fill="#b06a52"/><rect x="10" y="32" width="12" height="8" fill="#9fe8d8"/><rect x="28" y="32" width="12" height="8" fill="#9fe8d8"/><rect x="68" y="40" width="28" height="6" fill="#7d8796"/><rect x="72" y="32" width="9" height="8" fill="#cf9150" stroke-width="1.6"/><rect x="84" y="32" width="9" height="8" fill="#f0bf76" stroke-width="1.6"/>');
    case 8: return AR_DECO.sat();
    default: return AR_DECO.planet();
  }
}
/* 사건 물건 */
var AR_EV={
  tip:function(){ return svA(56,40,'<rect x="4" y="6" width="48" height="30" rx="3" fill="#ffb3c7"/><path d="M4 8 L28 24 L52 8" fill="none"/><path d="M28 14 C24 8 18 12 22 17 L28 22 L34 17 C38 12 32 8 28 14Z" fill="#ff5d7a" stroke-width="1.8"/>'); },
  coin:function(){ return svA(40,40,'<circle cx="20" cy="20" r="16" fill="#ffd23f"/><circle cx="20" cy="20" r="11" fill="none" stroke="#e0a91f" stroke-width="2"/><path d="M14 15 L17 26 L20 17 L23 26 L26 15 M13 20 H27" fill="none" stroke-width="2"/>'); },
  cat:function(){ return svA(64,44,'<path d="M48 26 Q60 20 58 8" fill="none" stroke="#ff9a4d" stroke-width="5"/><path d="M48 26 Q60 20 58 8" fill="none" stroke-width="1.4"/><ellipse cx="32" cy="28" rx="18" ry="10" fill="#ff9a4d"/><rect x="18" y="32" width="5" height="10" rx="2" fill="#ff9a4d"/><rect x="38" y="32" width="5" height="10" rx="2" fill="#ff9a4d"/><circle cx="14" cy="18" r="9" fill="#ff9a4d"/><path d="M7 12 L7 3 L13 10Z M15 10 L21 3 L21 12Z" fill="#ff9a4d"/><circle cx="11" cy="17" r="1.4" fill="'+AO+'" stroke="none"/><circle cx="17" cy="17" r="1.4" fill="'+AO+'" stroke="none"/><path d="M26 22 L30 34 M34 21 L36 33" stroke="#e07a2e" stroke-width="2"/>'); },
  balloon:function(){ return svA(40,64,'<path d="M20 40 Q14 50 22 56 Q28 60 22 64" fill="none" stroke-width="1.6"/><path d="M20 4 C34 4 36 22 28 32 Q24 38 20 39 Q16 38 12 32 C4 22 6 4 20 4Z" fill="#ff5d6c"/><path d="M17 39 L23 39 L20 43Z" fill="#ff5d6c" stroke-width="1.6"/><path d="M13 14 Q15 9 19 9" fill="none" stroke="#fff" stroke-width="2.6"/>'); },
  vip:function(){ return arPerson({shirt:'#22252c',pants:'#22252c',tie:'#e5b53a',hair:'#1f1a17'}); },
  gold:function(){ return svA(96,52,'<rect x="4" y="6" width="58" height="34" rx="3" fill="#ffd23f"/><path d="M14 18 H50" stroke="#fff4c2" stroke-width="5"/><path d="M62 40 V16 H80 Q90 18 90 30 V40Z" fill="#f2b430"/><path d="M68 20 H78 Q84 21 85 28 H68Z" fill="#cfe9ff" stroke-width="2"/>'+arWheel(18,42,7)+arWheel(42,42,7)+arWheel(76,42,7)); }
};
/* 기사 소품 */
var AR_ACC={
  '⭐':function(){ return svA(24,24,'<path d="M12 2 L14.6 9 L22 9 L16 13.5 L18.4 21 L12 16.5 L5.6 21 L8 13.5 L2 9 L9.4 9Z" fill="#ffd23f" stroke-width="1.6"/>'); },
  '🎧':function(){ return svA(40,32,'<path d="M6 22 Q6 4 20 4 Q34 4 34 22" fill="none" stroke-width="3.4"/><rect x="2" y="16" width="9" height="13" rx="4" fill="#2f3340"/><rect x="29" y="16" width="9" height="13" rx="4" fill="#2f3340"/><path d="M33 28 Q30 32 24 31" fill="none" stroke-width="1.8"/>'); },
  '🕶️':function(){ return svA(40,16,'<path d="M2 4 H38" stroke-width="2.4"/><path d="M4 4 H17 Q17 13 10 13 Q4 13 4 4Z M23 4 H36 Q36 13 30 13 Q23 13 23 4Z" fill="#1f2230"/><path d="M7 6 L10 6" stroke="#8aa0c8" stroke-width="1.6"/>'); },
  '👑':function(){ return svA(40,26,'<path d="M4 22 L6 6 L14 14 L20 3 L26 14 L34 6 L36 22Z" fill="#ffd23f"/><circle cx="20" cy="15" r="2.6" fill="#ff5d6c" stroke-width="1.4"/><path d="M4 22 H36" stroke-width="2.4"/>'); }
};
function arAcc(a){ var f=AR_ACC[a]; return f?f():(a||''); }
var AR_CSS=[
'svg.ar{display:inline-block;vertical-align:bottom;overflow:visible}',
'.cg-box-in{position:relative;line-height:0}',
'.cg-box-in .pc-ic{position:absolute;right:-.08em;bottom:.02em;width:.42em;height:.42em;border-radius:50%;background:#fff;border:2px solid '+AO+';font-size:.42em;line-height:1;display:flex;align-items:center;justify-content:center;font-size:.24em;width:1.75em;height:1.75em;box-shadow:0 2px 0 rgba(0,0,0,.25)}',
'.cg-box{font-size:84px}',
'.cg.imm .cg-box{font-size:92px}',
'.cg-veh-in{line-height:0}.cg-veh-in svg.ar{transform:scaleX(-1)}',
'.cg-veh{font-size:52px}',
'.cg-deco i{line-height:0;display:flex;align-items:flex-end;justify-content:center;height:46px;font-size:44px}',
'.cg-deco{height:50px}',
'.cg-sky .sk-sun{line-height:0;font-size:60px}',
'.cg-sky .sk-cl{line-height:0;font-size:34px}',
'.lv-car{line-height:0;font-size:32px}.lv-car.far{font-size:22px}',
'.lv-walk{line-height:0;font-size:30px}',
'.lv-bird{line-height:0;font-size:12px}',
'.dk-w b{line-height:0;font-size:30px}.dk-w i{display:none}',
'.lv-tip svg.ar,.lv-coin svg.ar,.lv-cat svg.ar,.lv-bal svg.ar,.lv-vip svg.ar,.lv-gold svg.ar{display:block;margin:0 auto}',
'.lv-tip svg.ar{font-size:34px}.lv-coin svg.ar{font-size:30px}.lv-cat svg.ar{font-size:34px}.lv-bal svg.ar{font-size:52px}.lv-vip svg.ar{font-size:44px}.lv-gold svg.ar{font-size:40px}',
'.cg-man .mn-b{filter:drop-shadow(1.4px 0 0 '+AO+') drop-shadow(-1.4px 0 0 '+AO+') drop-shadow(0 1.4px 0 '+AO+') drop-shadow(0 -1.4px 0 '+AO+')}',
'.cg-man .mn-ac{line-height:0}.cg-man .mn-ac svg.ar{font-size:1em}',
'.cg-man .mn-ac[data-a="eye"]{top:9px;left:1px;font-size:10px}',
'.cg-man .mn-ac[data-a="head"]{top:-6px;left:-1px;font-size:24px}',
'.cg-man .mn-ac[data-a="top"]{top:-14px;left:3px;font-size:17px}',
'.cg-man .mn-ac[data-a="chest"]{top:30px;left:4px;font-size:11px}'
].join('\n');
/* 메뉴 그림 (아래 탭) */
var AR_TAB={
  ms:function(){ return svA(48,48,'<rect x="10" y="8" width="28" height="36" rx="3" fill="#f6efe0"/><rect x="17" y="4" width="14" height="8" rx="2" fill="#ffd23f"/><path d="M15 20 L18 23 L23 17 M27 20 H34 M15 30 L18 33 L23 27 M27 30 H34" fill="none" stroke-width="2.2"/>'); },
  eq:function(){ return svA(48,48,'<path d="M14 44 V26 Q10 22 10 16 Q10 12 13 12 Q16 12 16 18 V10 Q16 6 19.5 6 Q23 6 23 10 V8 Q23 4 26.5 4 Q30 4 30 8 V10 Q30 6 33.5 6 Q37 6 37 10 V30 Q37 38 32 44Z" fill="#f2e6c9"/><path d="M14 36 H34" stroke="#e0574f" stroke-width="3"/><path d="M23 10 V22 M30 10 V22" stroke-width="1.6"/>'); },
  hp:function(){ return svA(48,48,'<path d="M8 44 Q8 30 18 30 Q28 30 28 44Z" fill="#5fa8ff"/><circle cx="18" cy="20" r="8" fill="#f4c8a0"/><path d="M10 18 Q11 10 18 10 Q26 10 26 18Z" fill="#5fbf5a"/><path d="M22 44 Q22 32 32 32 Q42 32 42 44Z" fill="#ff8a5c"/><circle cx="32" cy="23" r="7" fill="#e9b48a"/><path d="M25 22 Q26 15 32 15 Q39 15 39 21 Q34 18 29 19Z" fill="#3a2a20"/>'); },
  veh:function(){ return svA(48,48,'<rect x="4" y="12" width="26" height="20" rx="2" fill="#f2f6fa"/><path d="M8 20 H26" stroke="#5fa8ff" stroke-width="4"/><path d="M30 32 V18 H38 Q44 19 44 26 V32Z" fill="#5fa8ff"/><path d="M33 21 H38 Q41 22 41 26 H33Z" fill="#cfe9ff" stroke-width="1.6"/>'+arWheel(12,34,5)+arWheel(36,34,5)); },
  asset:function(){ return svA(48,48,'<rect x="10" y="22" width="28" height="22" fill="#f4dcae"/><polygon points="5,24 24,7 43,24" fill="#e0574f"/><rect x="21" y="31" width="7" height="13" fill="#9a643f"/><rect x="13" y="27" width="6" height="6" fill="#9fd6ff"/><rect x="31" y="27" width="5" height="6" fill="#9fd6ff"/><rect x="32" y="9" width="5" height="9" fill="#b9775a"/>'); },
  card:function(){ return svA(48,48,'<rect x="6" y="10" width="22" height="30" rx="3" fill="#b9a3ff" transform="rotate(-12 17 25)"/><rect x="20" y="8" width="22" height="30" rx="3" fill="#fff4c2" transform="rotate(10 31 23)"/><path d="M31 17 L33 22 L38 22 L34 25 L35.5 30 L31 27 L26.5 30 L28 25 L24 22 L29 22Z" fill="#ffd23f" stroke-width="1.6" transform="rotate(10 31 23)"/>'); },
  shop:function(){ return svA(48,48,'<path d="M24 4 L29.6 17 L44 18 L33 27.4 L36.6 42 L24 34 L11.4 42 L15 27.4 L4 18 L18.4 17Z" fill="#ffd23f"/><circle cx="20" cy="22" r="1.6" fill="'+AO+'" stroke="none"/><circle cx="28" cy="22" r="1.6" fill="'+AO+'" stroke="none"/><path d="M20.5 27 Q24 30 27.5 27" fill="none" stroke-width="1.8"/>'); },
  rec:function(){ return svA(48,48,'<path d="M14 6 H34 V18 Q34 30 24 30 Q14 30 14 18Z" fill="#ffd23f"/><path d="M14 10 H7 Q7 22 16 22 M34 10 H41 Q41 22 32 22" fill="none" stroke-width="2.6"/><rect x="21" y="30" width="6" height="7" fill="#e0a91f"/><rect x="13" y="37" width="22" height="7" rx="2" fill="#9a643f"/>'); },
  lock:function(){ return svA(48,48,'<path d="M15 22 V15 Q15 6 24 6 Q33 6 33 15 V22" fill="none" stroke-width="4"/><rect x="10" y="21" width="28" height="22" rx="4" fill="#ffd23f"/><circle cx="24" cy="30" r="3" fill="'+AO+'" stroke="none"/><path d="M24 31 V37" stroke-width="3"/>'); },
  q:function(){ return svA(48,48,'<rect x="7" y="7" width="34" height="34" rx="9" fill="#4a5578"/><path d="M18 19 Q18 12 24 12 Q31 12 31 18 Q31 23 25 25 V29" fill="none" stroke="#fff" stroke-width="3.6"/><circle cx="25" cy="35.5" r="2.4" fill="#fff" stroke="none"/>'); }
};
/* 장비 그림 */
var AR_EQ=[
  AR_TAB.eq,
  function(){ return svA(48,48,'<path d="M5 34 Q6 24 14 24 L20 14 L28 16 Q30 26 40 28 Q45 30 44 36 H6Z" fill="#5fa8ff"/><path d="M5 36 H44 V40 H5Z" fill="#fff"/><path d="M19 20 L24 22 M17 24 L22 26" stroke="#fff" stroke-width="2"/>'); },
  function(){ return svA(48,48,'<path d="M8 8 H14 L18 38 H40" fill="none" stroke-width="3.2"/><rect x="18" y="16" width="16" height="12" fill="#cf9150"/><rect x="21" y="6" width="12" height="10" fill="#f0bf76"/>'+arWheel(20,40,4.5)+arWheel(36,40,4.5)); },
  function(){ return svA(48,48,'<rect x="12" y="4" width="22" height="40" rx="5" fill="#2f3340"/><rect x="15" y="8" width="16" height="22" rx="2" fill="#9fe8d8"/><path d="M18 14 V24 M21 14 V24 M24 14 V24 M28 14 V24" stroke="#2f3340" stroke-width="1.6"/><path d="M8 19 H38" stroke="#ff4d4d" stroke-width="2.4"/><circle cx="23" cy="37" r="3" fill="#ffd23f" stroke-width="1.6"/>'); },
  function(){ return svA(48,48,'<rect x="12" y="4" width="24" height="40" rx="5" fill="#f2f6fa"/><rect x="15" y="8" width="18" height="30" rx="2" fill="#bfe6b0"/><path d="M18 34 Q20 22 26 24 Q32 26 30 13" fill="none" stroke="#ff6b6b" stroke-width="2.6" stroke-dasharray="3 3"/><path d="M30 8 C34 8 34 13 30 17 C26 13 26 8 30 8Z" fill="#ff4d4d" stroke-width="1.6"/>'); },
  function(){ return svA(48,48,'<path d="M10 30 Q8 18 18 16 L22 8 Q28 6 30 12 L34 16 Q42 18 40 30Z" fill="#f4c8a0"/><rect x="9" y="28" width="32" height="12" rx="4" fill="#ff8a5c"/><path d="M14 34 H36" stroke="#fff" stroke-width="2.4" stroke-dasharray="4 3"/>'); },
  function(){ return svA(48,48,'<path d="M12 12 Q24 4 36 12 L40 40 H8Z" fill="#ff9a2e"/><path d="M10 26 H38 M9 34 H39" stroke="#fff4c2" stroke-width="3.4"/><path d="M20 10 V40 M28 10 V40" stroke-width="1.6"/><circle cx="24" cy="20" r="3" fill="#5fe8ff" stroke-width="1.6"/>'); },
  function(){ return svA(48,48,'<path d="M4 18 H44" stroke-width="2.6"/><path d="M6 18 H22 Q22 32 13 32 Q6 32 6 18Z M26 18 H42 Q42 32 35 32 Q26 32 26 18Z" fill="#5fe8ff"/><path d="M10 22 L14 22 M30 22 L34 22" stroke="#fff" stroke-width="2"/><path d="M12 10 L16 14 M24 8 V13 M36 10 L32 14" stroke="#ffd23f" stroke-width="2"/>'); }
];
/* 직원 그림: 직원마다 생김새가 달라요 */
function arStaff(i){
  switch(i){
    case 0: return arPerson({skin:'#f4c8a0',shirt:'#ffd23f',pants:'#5fa8ff',cap:'#ff6b6b'});
    case 1: return svA(48,56,'<rect x="17" y="40" width="5" height="14" rx="2" fill="#26304a"/><rect x="25" y="40" width="5" height="14" rx="2" fill="#26304a"/><path d="M12 42 Q12 26 24 26 Q36 26 36 42Z" fill="#3b4f86"/><circle cx="24" cy="18" r="10" fill="#e9b48a"/><path d="M13 13 L24 5 L35 13 L33 15 H15Z" fill="#26304a"/><circle cx="24" cy="10" r="2" fill="#ffd23f" stroke-width="1.2"/><circle cx="20" cy="19" r="1.4" fill="'+AO+'" stroke="none"/><circle cx="27" cy="19" r="1.4" fill="'+AO+'" stroke="none"/><path d="M19 23 Q24 21 29 23" fill="none" stroke-width="2.4"/><rect x="28" y="31" width="5" height="3" fill="#ffd23f" stroke-width="1"/>');
    case 2: return arPerson({skin:'#f4c8a0',shirt:'#5fbf5a',pants:'#3a4158',cap:'#3f9a3d',box:true});
    case 3: return svA(48,56,'<rect x="17" y="40" width="5" height="14" rx="2" fill="#4a3a2c"/><rect x="25" y="40" width="5" height="14" rx="2" fill="#4a3a2c"/><path d="M12 42 Q12 26 24 26 Q36 26 36 42Z" fill="#b06a3a"/><circle cx="24" cy="17" r="10" fill="#d79b6f"/><path d="M15 20 Q16 30 24 30 Q32 30 33 20 Q28 24 24 22 Q20 24 15 20Z" fill="#3a2a20"/><path d="M14 15 Q15 6 24 6 Q33 6 34 15Z" fill="#7a5235"/><path d="M14 15 H6" stroke="'+AO+'" stroke-width="3"/><circle cx="20" cy="17" r="1.4" fill="'+AO+'" stroke="none"/><circle cx="28" cy="17" r="1.4" fill="'+AO+'" stroke="none"/><rect x="4" y="27" width="14" height="12" fill="#cf9150"/>');
    case 4: return svA(48,56,'<rect x="16" y="44" width="6" height="10" fill="#7d8796"/><rect x="26" y="44" width="6" height="10" fill="#7d8796"/><rect x="11" y="24" width="26" height="21" rx="4" fill="#c9d1dc"/><circle cx="24" cy="34" r="4" fill="#5fe8ff" stroke-width="1.6"/><rect x="12" y="6" width="24" height="16" rx="5" fill="#e8edf4"/><rect x="16" y="10" width="16" height="8" rx="3" fill="#2f3340"/><circle cx="20" cy="14" r="1.8" fill="#5fe8ff" stroke="none"/><circle cx="28" cy="14" r="1.8" fill="#5fe8ff" stroke="none"/><path d="M24 6 V1" stroke-width="2"/><circle cx="24" cy="1" r="1.6" fill="#ff6b6b" stroke-width="1"/><path d="M11 30 H4 M37 30 H44" stroke-width="3"/>');
    case 5: return arPerson({skin:'#e9b48a',shirt:'#1f3d7a',pants:'#22252c',hair:'#1f1a17',tie:'#ffd23f'}).replace('</g></svg>','<path d="M16 17 H32" stroke-width="2"/><rect x="16" y="15" width="7" height="5" rx="2" fill="#1f2230" stroke-width="1.4"/><rect x="25" y="15" width="7" height="5" rx="2" fill="#1f2230" stroke-width="1.4"/></g></svg>');
    case 6: return arPerson({skin:'#f4c8a0',shirt:'#5b6472',pants:'#3a3f4a',hair:'#8f8f8f',tie:'#ff6b6b'});
    case 7: return arCar('#f2f6fa','van').replace('</g></svg>','<circle cx="48" cy="5" r="4" fill="#5fe8ff" stroke-width="1.6"/></g></svg>');
    case 8: return svA(56,40,'<path d="M10 8 H22 M34 8 H46" stroke-width="3"/><path d="M16 8 V14 M40 8 V14" stroke-width="2"/><rect x="14" y="14" width="28" height="12" rx="5" fill="#ff8a5c"/><circle cx="28" cy="20" r="3" fill="#5fe8ff" stroke-width="1.4"/><path d="M22 26 V30 M34 26 V30" stroke-width="2"/><rect x="21" y="30" width="14" height="9" fill="#cf9150"/>');
    case 9: return AR_DECO.rocket();
    default: return svA(56,56,'<circle cx="28" cy="28" r="24" fill="#6d4fd6"/><circle cx="28" cy="28" r="17" fill="#8c6cf0"/><path d="M28 28 m-10 0 a10 10 0 1 1 10 10 a6 6 0 1 1 -6 -6" fill="none" stroke="#efe8ff" stroke-width="3"/>');
  }
}
/* 목록 줄 그림: 장비·직원·차량은 손그림으로 */
function rowArt(o){
  if(o.lock) return o.ic==='🔒'?AR_TAB.lock():AR_TAB.q();
  var k=String(o.k||''), n=parseInt(k.slice(1),10);
  if(isNaN(n)) return o.ic;
  if(k[0]==='e'&&AR_EQ[n]) return AR_EQ[n]();
  if(k[0]==='h'&&n<11) return arStaff(n);
  if(k[0]==='v'&&n<10) return arVeh(n);
  return o.ic;
}
function rowHTML(o){
  return '<div class="cg-row'+(o.can?' can':'')+(o.lock?' lock':'')+'" data-k="'+o.k+'">'+
    '<span class="ic">'+rowArt(o)+'</span>'+
    '<span class="bd"><b>'+esc(o.n)+(o.lv!=null?' <em>'+o.lv+'</em>':'')+'</b><i>'+o.d+'</i></span>'+
    (o.btn===false?'':'<button type="button" class="cg-buy'+(o.can?' on':'')+'" data-cg="'+o.act+'" data-i="'+o.i+'"'+(o.can?'':' aria-disabled="true"')+'>'+o.btn+'</button>')+
    '</div>';
}
/* 화면 정리: 윗줄은 돈 한 줄, 직급·목표·바로가기는 배송 화면 위에, 메뉴는 그림 버튼 */
var AR_CSS2=[
'.cg.imm>.cg-bar{padding:4px 6px;gap:6px;min-height:40px;box-sizing:border-box;border-radius:14px;background:rgba(8,11,22,.74)}',
'.cg-bar .cg-money{flex:1;min-width:0;display:flex;align-items:center;gap:7px;padding:0;margin:0;background:none;border:0;border-radius:0;text-align:left}',
'.cg-bar .cg-money .mv{font-size:22px;margin:0;line-height:1.05;white-space:nowrap;transform-origin:0 50%;flex:none}',
'.cg-bar .cg-rates{flex-direction:column;align-items:flex-start;gap:0;flex-wrap:nowrap;min-width:0;overflow:hidden}',
'.cg-bar .cg-rates span{padding:0;background:none;font-size:10px;line-height:1.3;white-space:nowrap}',
'.cg-bar .cg-pills{display:flex;flex-direction:column;gap:0;margin:0;align-items:flex-start;flex:none}',
'.cg-bar .cg-pills span{padding:0;background:none;border:0;font-size:9.5px;line-height:1.22;white-space:nowrap;font-weight:850}',
'.cg-bar .cg-pills b{margin-left:2px}',
'.cg-hud{display:flex;flex-direction:column;gap:4px}',
'.cg.imm>.cg-hud{order:-1;position:relative;z-index:5}',
'.cg-hud .hd-rk{display:flex;align-items:center;gap:8px;padding:4px 9px 5px;border-radius:13px;background:#fff6e0;border:2px solid '+AO+';box-shadow:0 3px 0 rgba(0,0,0,.28);color:'+AO+'}',
'.cg-hud .vic{font-size:20px;line-height:1;flex:none}.cg-hud .vic[hidden]{display:none}',
'.cg-hud .rk{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}',
'.cg-hud .rk b{font-size:13px;font-weight:950;letter-spacing:-.03em;color:#8a4b12;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
'.cg-hud .rk i{font-style:normal;font-size:9.5px;font-weight:750;color:#6b5646;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
'.cg-hud .rk u{display:block;height:4px;border-radius:9px;background:rgba(43,29,22,.15);overflow:hidden}',
'.cg-hud .rk s{display:block;height:100%;transform-origin:0 50%;transform:scaleX(0);background:linear-gradient(90deg,#ff9d2e,#ffd23f);transition:transform .3s}',
'.cg-hud .cg-zone{position:static;flex:none;max-width:42%;padding:3px 7px;font-size:9.5px;background:#5fbf5a;color:#fff;border:2px solid '+AO+';text-shadow:0 1px 0 rgba(0,0,0,.3)}',
'.cg-hud .cg-goal{height:24px;border-radius:11px;border:2px solid '+AO+';background:#fff6e0;color:'+AO+';box-shadow:0 3px 0 rgba(0,0,0,.28)}',
'.cg-hud .cg-goal i{background:linear-gradient(90deg,#9fe08a,#ffe07a)}',
'.cg-hud .cg-goal span{line-height:20px;font-size:10.5px;font-weight:900;padding:0 9px}',
'.cg-hud .cg-goal.ready{border-color:#2f8a3a;background:#e7ffd8}',
'.cg-hud .cg-buffs{justify-content:flex-start;flex-wrap:nowrap;overflow:hidden;gap:4px;pointer-events:none}',
'.cg-hud .cg-buffs .b{padding:2px 7px;font-size:10px;background:rgba(8,11,22,.72);white-space:nowrap}',
'@media (max-height:700px){.cg-hud .cg-buffs{display:none}}',
'.cg.imm .dk-sk{top:calc(var(--ht,40px) + 10px)}',
'.dk-sk button span{line-height:0;font-size:26px;top:5px}.dk-sk button{background:#4a5aa8;border:2px solid '+AO+';box-shadow:0 4px 0 rgba(0,0,0,.4)}.dk-sk button b{color:#fff;text-shadow:0 1px 0 '+AO+'}',
'.cg.imm .cg-sky .sk-sun{right:auto;left:26%;top:calc(var(--ht,40px) + 14px)}',
'.cg.imm>.cg-quick{position:absolute;right:calc(env(safe-area-inset-right,0px) + 10px);left:auto;top:calc(var(--ht) + 10px);width:auto;max-width:38%;margin:0;flex-direction:column;align-items:flex-end;gap:7px;overflow:visible;z-index:6;padding:0}',
'.cg.imm>.cg-quick .cg-chip{max-width:100%;overflow:hidden;text-overflow:ellipsis;padding:5px 10px;font-size:11px;font-weight:900;border:2px solid '+AO+';background:#fff6e0;color:'+AO+';box-shadow:0 3px 0 rgba(0,0,0,.3)}',
'.cg.imm>.cg-quick .cg-chip.hot{background:#ffe07a;color:'+AO+';animation:arHot 1.4s ease-in-out infinite}',
'.cg.imm>.cg-quick .cg-chip.up.no{opacity:.82;background:#e9e2d2}',
'.cg.imm>.cg-quick .cg-chip:active{transform:translateY(2px);box-shadow:0 1px 0 rgba(0,0,0,.3)}',
'@keyframes arHot{50%{transform:scale(1.05)}}',
'.cg.imm>.cg-tabs{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:2px;padding:3px;overflow:visible}',
'.cg.imm>.cg-tabs .cg-tab{min-width:0;padding:3px 0 2px;display:flex;flex-direction:column;align-items:center;gap:1px;border-radius:11px;font-size:10px;line-height:1.1}',
'.cg-tab .tg{line-height:0;font-size:25px;display:block;transition:transform .15s}',
'.cg-tab .tl{font-size:10px;font-weight:850;letter-spacing:-.05em;white-space:nowrap}',
'.cg-tab.on{background:rgba(255,224,122,.2)}.cg-tab.on .tg{transform:translateY(-2px) scale(1.14)}.cg-tab.on .tl{color:#ffe07a}',
'.cg-tab.lk .tg{filter:grayscale(1);opacity:.7}',
'.cg.imm>.cg-tabs .cg-tab em{top:0;right:2px}',
'.cg-row .ic svg.ar,.cg-vcur .ic svg.ar{width:36px;height:34px}',
'.cg.imm .cg-row .ic{background:#fff6e0;border:2px solid '+AO+';box-shadow:0 2px 0 rgba(0,0,0,.3)}',
'.cg.imm .cg-row.can .ic{background:#e7ffd8}',
'.cg.imm .cg-row.lock .ic{background:#d9d4c8}',
'.cg-vcur .ic{display:flex;align-items:center;justify-content:center;width:46px;height:46px;border-radius:12px;background:#fff6e0;border:2px solid '+AO+';flex:none}',
'@media (prefers-reduced-motion:reduce){.cg.imm>.cg-quick .cg-chip.hot{animation:none}}'
].join('\n');
/* 기술 버튼 그림 */
var AR_SK={
  rush:function(){ return svA(48,48,'<path d="M28 3 L10 27 H22 L18 45 L38 19 H26Z" fill="#ffd23f"/><path d="M6 14 H12 M4 22 H9 M38 30 H44 M36 38 H42" stroke="#fff" stroke-width="2.6"/>'); },
  gold:function(){ return svA(48,48,'<path d="M14 44 V26 Q10 22 10 16 Q10 12 13 12 Q16 12 16 18 V10 Q16 6 19.5 6 Q23 6 23 10 V8 Q23 4 26.5 4 Q30 4 30 8 V10 Q30 6 33.5 6 Q37 6 37 10 V30 Q37 38 32 44Z" fill="#ffd23f"/><path d="M23 10 V22 M30 10 V22" stroke-width="1.6"/><path d="M40 4 L41.4 8 L45 9 L41.4 10.4 L40 14 L38.6 10.4 L35 9 L38.6 8Z" fill="#fff" stroke-width="1.4"/>'); }
};

/* ---------- 직원들: 뽑은 직원마다 자기 모습으로 화면에서 일하고 말해요. 눌러 주면 힘내서 조금 더 벌어 와요 ---------- */
var CREW_LINES=[
  ['방학 알바 최고!','상자 정리 끝났어요!','사장님 간식은요?','이거 어디 둬요?','오늘 용돈 벌었다!'],
  ['택배 맡아 뒀어요','오늘도 순찰 중이에요','302호는 부재중이래요','커피 한잔 하고 가요','수상한 상자 없음!'],
  ['열심히 하겠습니다!','이 주소 맞나요?','첫 배송 성공!','계단이 몇 층이죠…','선배님 따라갈게요!'],
  ['이 골목은 내 손바닥','지름길 알려줄까?','옛날엔 다 손으로 했어','오늘 물량쯤이야','허리 조심하고!'],
  ['분류 완료. 삐빅','오류 없음','충전 87%','상자 인식 중…','주인님 최고. 삐빅'],
  ['구역 나눠서 갑시다!','오늘 목표 초과!','다들 수고 많아요','점심은 제가 쏩니다','A조 출발!'],
  ['이번 달 실적 좋네요','본사에 보고 올릴게요','새 구역 열립니다','회의는 짧게!','다 같이 회식 갈까요?'],
  ['자율주행 중입니다','경로 다시 찾는 중','야간 배송 출발!'],
  ['옥상 착륙!','바람이 세네요~','위잉~ 배송 완료'],
  ['궤도 진입 완료','달 기지 도착!','무중력 택배 갑니다'],
  ['순간 배송!','지이이잉…','0.1초 만에 도착!']
];
var CREW_KIND=['walk','walk','walk','walk','robot','walk','walk','van','drone','rocket','gate'];
T.crewSayAt=0; T.crewTapAt={};
function crewPick(){
  var out=[], i;
  for(i=HELP.length-1;i>=0&&out.length<7;i--) if((S.hp[i]||0)>0) out.push(i);
  return out;
}
function crewHTML(i,j){
  var k=CREW_KIND[i], rv=(j%2===1), d, st='';
  if(k==='walk'){ d=(10+((i*37+j*13)%9)).toFixed(1); st='animation-duration:'+d+'s;animation-delay:'+(-((i*2.7+j*3.3)%d)).toFixed(1)+'s;bottom:'+(4+(j%3)*7)+'px'; }
  else if(k==='van'){ d='7.5'; st='animation-duration:'+d+'s;animation-delay:-'+(j*1.7).toFixed(1)+'s'; }
  else if(k==='drone'){ d='13'; st='animation-duration:'+d+'s;animation-delay:-'+(j*2.1).toFixed(1)+'s'; }
  else if(k==='rocket'){ d='16'; st='animation-duration:'+d+'s'; }
  return '<span class="dk-w k-'+k+(rv&&k==='walk'?' rv':'')+'" data-i="'+i+'" style="'+st+'"><b>'+arStaff(i)+'</b><q hidden></q></span>';
}
function dkCrewTick(now){
  var el=$('#dkCrew'); if(!el||!S) return;
  if(now-(T.crewAt||0)<1200) return; T.crewAt=now;
  paintTown();
  var ids=reduced()?[]:crewPick(), key=ids.join(',');
  if(el.getAttribute('data-k')!==key){
    el.setAttribute('data-k',key);
    el.innerHTML=ids.map(crewHTML).join('');
    if(!el.getAttribute('data-b')){ el.setAttribute('data-b','1'); el.addEventListener('pointerdown',crewTap); }
  }
  if(ids.length&&now>T.crewSayAt){ T.crewSayAt=now+4200+Math.random()*4200; crewSay(ids[Math.floor(Math.random()*ids.length)]); }
}
function crewSay(i,txt){
  var w=$('#dkCrew .dk-w[data-i="'+i+'"]'); if(!w) return;
  var q=w.querySelector('q'); if(!q) return;
  var L=CREW_LINES[i]||['수고하셨습니다!'];
  q.textContent=txt||L[Math.floor(Math.random()*L.length)]; q.hidden=false;
  clearTimeout(q._t); q._t=setTimeout(function(){ q.hidden=true; },2600);
}
function crewTap(e){
  var w=e.target&&e.target.closest?e.target.closest('.dk-w'):null; if(!w) return;
  e.stopPropagation();
  var i=+w.getAttribute('data-i'), now=Date.now();
  if(now<(T.crewTapAt[i]||0)){ crewSay(i,'잠깐 쉬는 중이에요~'); return; }
  T.crewTapAt[i]=now+9000;
  var h=HELP[i], lv=S.hp[i]||0;
  var share=(lv*h.r)/Math.max(1e-9,baseCpsRaw()), v=Math.max(lvRw(3), cpsNow()*share*8);
  crewSay(i,arPick(['힘내 볼게요!','고마워요 사장님!','더 빨리 갈게요!','응원 받았다!']));
  lvGain(w,v);
  var b=w.querySelector('b'); if(b) an(b,{scale:[1,1.35,1],duration:420,ease:'outBack'});
}
function baseCpsRaw(){ var t=0; for(var i=0;i<HELP.length;i++) t+=(S.hp[i]||0)*HELP[i].r; return t; }
var CREW_CSS=[
'.dk-crew{position:absolute;left:0;right:0;top:var(--ht,40px);bottom:calc(var(--hb,190px) + 6px);height:auto;pointer-events:none;z-index:3;overflow:hidden}',
'.cg:not(.imm) .dk-crew{top:40px;bottom:56px}',
'.dk-crew .dk-w{position:absolute;left:auto;bottom:auto;font-size:inherit;animation:none;pointer-events:auto;cursor:pointer;touch-action:manipulation}',
'.dk-crew .dk-w b{display:block;line-height:0;animation:none;transform:none}',
'.dk-w q{position:absolute;left:50%;bottom:calc(100% + 4px);transform:translateX(-50%);white-space:nowrap;quotes:none;font-size:10.5px;font-weight:900;color:'+AO+';background:#fff;border:2px solid '+AO+';border-radius:10px;padding:3px 7px;box-shadow:0 2px 0 rgba(0,0,0,.25);animation:crSay .25s ease-out}',
'.dk-w q::after{content:"";position:absolute;left:50%;top:100%;margin-left:-4px;border:4px solid transparent;border-top-color:'+AO+'}',
'.dk-w q[hidden]{display:none}',
'@keyframes crSay{from{opacity:0;transform:translate(-50%,6px) scale(.6)}to{opacity:1;transform:translate(-50%,0) scale(1)}}',
'.dk-crew .dk-w.k-walk{left:-40px;animation:dkWalk 12s linear infinite}',
'.dk-crew .dk-w.k-walk b{font-size:38px;animation:dkStep .42s ease-in-out infinite alternate}',
'.dk-crew .dk-w.k-walk.rv{animation-name:dkWalkR}.dk-crew .dk-w.k-walk.rv b{animation-name:dkStepR}',
'.dk-crew .dk-w.k-robot{right:20%;bottom:6px}.dk-crew .dk-w.k-robot b{font-size:38px;animation:crBob .6s ease-in-out infinite alternate}',
'.dk-crew .dk-w.k-van{bottom:-2px;left:-80px;animation:dkWalkR 7.5s linear infinite}.dk-crew .dk-w.k-van b{font-size:32px}',
'.dk-crew .dk-w.k-drone{top:34%;left:-60px;animation:dkWalk 13s linear infinite}.dk-crew .dk-w.k-drone b{font-size:30px;animation:crBob 1s ease-in-out infinite alternate}',
'.dk-crew .dk-w.k-rocket{top:6%;left:-60px;animation:crFly 16s linear infinite}.dk-crew .dk-w.k-rocket b{font-size:30px;transform:rotate(60deg)}',
'.dk-crew .dk-w.k-gate{right:6px;bottom:30%}.dk-crew .dk-w.k-gate b{font-size:40px;animation:crSpin 3s linear infinite}',
'@keyframes crBob{to{transform:translateY(-4px)}}',
'@keyframes crSpin{to{transform:rotate(360deg)}}',
'@keyframes crFly{0%{left:-60px;transform:translateY(40px)}60%{left:calc(100% + 20px);transform:translateY(-10px)}100%{left:calc(100% + 20px);transform:translateY(-10px)}}',
'@media (prefers-reduced-motion:reduce){.dk-w,.dk-w b{animation:none!important}}'
].join('\n');

/* ---------- 내 동네: 집·월세 건물·물류 시설을 살 때마다 길가에 진짜 건물이 생겨요 ---------- */
function arFlag(){ return '<path d="M6 2 V22" stroke-width="2.2"/><path d="M6 3 L18 6.5 L6 10Z" fill="#ff5d6c" stroke-width="1.8"/>'; }
function arOwned(w,h,body){ return svA(w,h,body+'<g transform="translate(2,0)">'+arFlag()+'</g>'); }
var AR_HOME=[
  null,
  function(){ return arOwned(56,56,'<rect x="18" y="14" width="22" height="40" fill="#cfd6e0"/><rect x="22" y="20" width="5" height="5" fill="#ffe08a" stroke-width="1.4"/><rect x="31" y="20" width="5" height="5" fill="#9fd6ff" stroke-width="1.4"/><rect x="22" y="30" width="5" height="5" fill="#9fd6ff" stroke-width="1.4"/><rect x="31" y="30" width="5" height="5" fill="#ffe08a" stroke-width="1.4"/><rect x="25" y="42" width="8" height="12" fill="#7a5235"/>'); },
  function(){ return arOwned(56,56,'<rect x="10" y="30" width="38" height="24" fill="#d8c8b0"/><polygon points="8,32 29,18 50,32" fill="#9a7a5a"/><rect x="14" y="46" width="10" height="6" fill="#9fd6ff" stroke-width="1.4"/><path d="M4 52 H52" stroke="#6b8f4a" stroke-width="4"/><rect x="32" y="38" width="8" height="14" fill="#7a5235"/>'); },
  AR_DECO.apt2, AR_DECO.apt, AR_DECO.house2,
  function(){ return arOwned(56,56,'<rect x="14" y="10" width="28" height="44" fill="#3a4a7a"/><path d="M19 16 H37 M19 24 H37 M19 32 H37 M19 40 H37" stroke="#ffe08a" stroke-width="3"/><polygon points="12,10 28,2 44,10" fill="#ffd23f"/>'); },
  function(){ return arOwned(56,56,'<rect x="25" y="20" width="6" height="34" fill="#9aa5b8"/><ellipse cx="28" cy="18" rx="22" ry="8" fill="#d9dee7"/><ellipse cx="28" cy="15" rx="9" ry="7" fill="#9fe8d8"/><circle cx="12" cy="18" r="2" fill="#ffe07a" stroke-width="1"/><circle cx="44" cy="18" r="2" fill="#ffe07a" stroke-width="1"/>'); }
];
var AR_BLDG=[
  function(){ return arOwned(56,56,'<rect x="7" y="22" width="42" height="32" fill="#fff4e0"/><rect x="7" y="16" width="42" height="8" fill="#5fbf5a"/><path d="M14 20 H42" stroke="#fff" stroke-width="2.2"/><rect x="12" y="30" width="20" height="14" fill="#9fd6ff"/><rect x="36" y="30" width="9" height="24" fill="#cfe9ff"/>'); },
  function(){ return arOwned(56,56,'<rect x="12" y="8" width="32" height="46" fill="#f0c9a8"/><rect x="10" y="6" width="36" height="5" fill="#c98e6a"/><rect x="17" y="15" width="7" height="6" fill="#ffe08a" stroke-width="1.4"/><rect x="32" y="15" width="7" height="6" fill="#9fd6ff" stroke-width="1.4"/><rect x="17" y="27" width="7" height="6" fill="#9fd6ff" stroke-width="1.4"/><rect x="32" y="27" width="7" height="6" fill="#ffe08a" stroke-width="1.4"/><rect x="24" y="42" width="8" height="12" fill="#7a5235"/>'); },
  function(){ return arOwned(56,56,'<rect x="11" y="4" width="34" height="50" fill="#b9d6f2"/><rect x="11" y="40" width="34" height="14" fill="#ff8a5c"/><path d="M15 12 H41 M15 20 H41 M15 28 H41" stroke="#5f8fc0" stroke-width="3"/><rect x="20" y="44" width="16" height="10" fill="#fff4e0"/>'); },
  AR_DECO.tower,
  AR_DECO.wh,
  function(){ return arOwned(56,64,'<path d="M28 0 V12" stroke-width="2.4"/><polygon points="22,12 34,12 40,62 16,62" fill="#ffd23f"/><rect x="20" y="22" width="16" height="6" fill="#ff8a5c" stroke-width="1.6"/><path d="M24 34 H32 M23 42 H33 M22 50 H34" stroke="#c98a12" stroke-width="2.4"/>'); },
  function(){ return arOwned(56,64,'<path d="M26 0 V64 M30 0 V64" stroke-width="2.2"/><rect x="20" y="24" width="16" height="12" rx="3" fill="#9fe8d8"/><rect x="12" y="56" width="32" height="8" fill="#7d8796"/><circle cx="28" cy="2" r="2.5" fill="#ff6b6b" stroke-width="1.2"/>'); }
];
var AR_FAC=[
  [6,function(){ return AR_DECO.wh(); }],
  [7,function(){ return AR_DECO.factory(); }],
  [8,function(){ return svA(56,56,'<rect x="24" y="34" width="8" height="20" fill="#9aa5b8"/><path d="M8 20 Q28 46 48 20Z" fill="#e8edf4"/><path d="M28 34 L36 16" stroke-width="2.4"/><circle cx="37" cy="14" r="3" fill="#ff6b6b" stroke-width="1.4"/><path d="M42 6 Q48 8 48 14 M44 2 Q52 6 52 14" fill="none" stroke-width="1.8"/>'); }],
  [9,function(){ return AR_DECO.rocket(); }]
];
function arLot(){ return svA(56,56,'<path d="M4 54 H52" stroke="#8a6a3a" stroke-width="4"/><rect x="16" y="22" width="24" height="16" rx="2" fill="#fff6e0"/><path d="M22 38 V54 M34 38 V54" stroke-width="2.4"/><path d="M20 28 H36 M20 33 H31" stroke="#b47a3c" stroke-width="2"/>'); }
function townItems(){
  var it=[], i;
  if(S.home>0&&AR_HOME[S.home]) it.push({k:'h'+S.home,f:AR_HOME[S.home],n:HOMES[S.home].n});
  for(i=0;i<BLDG.length;i++) if((S.bd[i]||0)>0) it.push({k:'b'+i,f:AR_BLDG[i],n:BLDG[i].n,lv:S.bd[i]});
  for(i=0;i<AR_FAC.length;i++) if(S.veh>=AR_FAC[i][0]) it.push({k:'f'+i,f:AR_FAC[i][1],n:VEH[AR_FAC[i][0]].n});
  return it;
}
function paintTown(){
  var el=$('#cgTown'); if(!el||!S) return;
  var W=el.getBoundingClientRect().width||360, max=Math.max(3,Math.floor(W/64)), it=townItems();
  if(it.length>max){ var hm=(it[0]&&it[0].k.charAt(0)==='h')?[it[0]]:[]; it=hm.concat(it.slice(it.length-(max-hm.length))); }
  var lots=Math.max(0,Math.min(2,max-it.length));
  if(has('bldg')||S.home>0||it.length) {} else lots=Math.min(lots,1);
  var key=it.map(function(o){ return o.k; }).join(',')+'|'+lots+'|'+max;
  if(el.getAttribute('data-k')===key) return;
  var prev=(el.getAttribute('data-k')||'').split('|')[0].split(','), first=!el.getAttribute('data-k');
  el.setAttribute('data-k',key);
  var h='', n=it.length+lots, i;
  for(i=0;i<it.length;i++){
    var isNew=!first&&prev.indexOf(it[i].k)<0;
    h+='<i class="tw'+(isNew?' new':'')+'" style="left:'+((i+0.5)/n*100).toFixed(1)+'%" title="'+esc(it[i].n)+'">'+it[i].f()+'</i>';
    if(isNew) setTimeout((function(nm){ return function(){ banner('<b>🏗️ 우리 동네에 새 건물!</b><i>'+esc(nm)+'</i>','veh',2200); }; })(it[i].n),300);
  }
  for(i=0;i<lots;i++) h+='<i class="tw lot" style="left:'+((it.length+i+0.5)/n*100).toFixed(1)+'%">'+arLot()+'</i>';
  el.innerHTML=h;
}
var TOWN_CSS=[
'.cg-town{position:absolute;left:10px;right:10px;bottom:52px;height:66px;pointer-events:none;z-index:0}',
'.cg.imm .cg-town{bottom:calc(var(--hb) + 50px)}',
'.cg-town .tw{position:absolute;bottom:0;transform:translateX(-50%);line-height:0;font-size:60px;filter:drop-shadow(0 4px 4px rgba(0,0,0,.3))}',
'.cg-town .tw.lot{font-size:40px;opacity:.85}',
'.cg-town .tw.new{animation:twPop .9s cubic-bezier(.2,1.6,.4,1)}',
'@keyframes twPop{0%{transform:translateX(-50%) scale(0,.2);transform-origin:50% 100%}60%{transform:translateX(-50%) scale(1.15,1.2)}100%{transform:translateX(-50%) scale(1)}}',
'.cg-scene[data-tod="night"] .cg-town .tw{filter:brightness(.8) drop-shadow(0 0 6px rgba(255,220,130,.55))}',
'.cg.imm .cg-deco{opacity:.55}'
].join('\n');

/* ---------- 4컷 만화: 승진할 때와 직원을 처음 뽑을 때 한 편씩. 본 만화는 기록 탭 도감에서 다시 볼 수 있어요 (글·그림 모두 이 게임만의 것) ---------- */
var CM_R=[
  [['park','첫날이지? 장갑부터 껴.','hub','box'],['me','넵! 상자는 어떻게…?','hub','sweat'],['minji','톡톡 두드리면 배송 완료!','hub','star'],['me','이거… 중독되는데?','st','coin']],
  [['park','첫 주 버텼네? 대단하다.','hub',''],['me','계단만 300층 올랐어요…','st','sweat'],['park','알바 하나 붙여 줄게.','hub','heart'],['minji','직원 탭이 열렸어!','hub','star']],
  [['doyun','아직도 걸어 다녀? ㅋ','st','car'],['me','두고 봐라, 도윤…','st','boom'],['gran','기사 양반, 귤 가져가요','hm','gul'],['me','이 맛에 배송하지!','hm','heart']],
  [['park','새벽 분류가 밀렸다.','nt','box'],['park','손 빠른 놈… 너다.','nt','star'],['minji','분류 러시! 레인에 착착!','hub','box'],['me','기록 깨러 갑니다!','hub','boom']],
  [['minji','팀장님이라니!','hub','star'],['minji','사건 사고는 다 네 담당 ㅋㅋ','hub','sweat'],['doyun','…축하는 한다.','st',''],['doyun','다음엔 내가 먼저야.','st','boom']],
  [['park','나보다 빠르네, 소장님.','of','star'],['park','사람 챙기는 건 잊지 마라.','of','heart'],['gran','그래도 우리 집은 직접 와요','hm','gul'],['me','당연하죠, 할머니!','hm','heart']],
  [['doyun','솔직히 인정한다.','of',''],['doyun','나… 네 지점 가도 되냐?','of','sweat'],['minji','도윤 씨가 고개를?!','hub','star'],['me','환영해, 라이벌!','of','heart']],
  [['gran','TV에 기사 양반 나오네!','hm','star'],['me','할머니 귤 덕분이에요','hm','gul'],['park','숫자 말고 사람을 봐라.','of',''],['me','명심할게요, 반장님.','of','heart']],
  [['park','이제 네 회사다.','of','star'],['park','이름 하나 멋지게 지어 봐.','of',''],['doyun','첫 직원은 나다.','of','heart'],['doyun','연봉 협상은… 나중에.','of','sweat']],
  [['minji','새내기들이 다 네 얘기해!','hub','star'],['minji','전설이래, 전설!','hub','boom'],['gran','회장님, 귤은 그대로예요','hm','gul'],['me','503호는 제가 직접 갑니다','hm','heart']],
  [['doyun','달까지 당일 배송…?','sp','car'],['doyun','졌다. 완전히.','sp','sweat'],['park','첫날 목장갑 기억나냐?','sp','heart'],['me','다음은 화성 503호!','sp','boom']]
];
var CM_H=[
  [['s0','방학 알바 왔어요!','st','star'],['me','상자 나를 수 있겠어?','st','box'],['s0','게임으로 단련된 손이에요','st','boom'],['me','…진짜 빠르다?!','st','coin']],
  [['s1','부재중 택배는 나한테 맡겨','hm','box'],['me','정말요? 든든해요!','hm','heart'],['s1','대신 커피 한 잔이면 돼','hm','cup'],['me','매일 사 올게요!','hm','heart']],
  [['s2','신입입니다! 열정은 최고!','hub','star'],['me','내 첫날이 생각나네','hub','heart'],['s2','이 주소… 어디죠?','st','sweat'],['me','지도 앱부터 깔자','st','box']],
  [['s3','이 골목은 내 손바닥이지','st',''],['me','지름길 좀 알려 주세요!','st','sweat'],['s3','따라와. 놓치지 말고','st','boom'],['me','30분이 줄었어?!','st','coin']],
  [['s4','분류 로봇 가동. 삐빅','hub','star'],['me','새벽 분류 부탁해!','hub','box'],['s4','작업 완료. 오류 0건','hub','box'],['me','…나보다 낫네','hub','sweat']],
  [['s5','구역 나눠서 갑시다','of',''],['me','어떻게 나누죠?','of','sweat'],['s5','A조 북쪽, B조 남쪽!','st','boom'],['me','배송이 두 배로 빨라졌다!','st','coin']],
  [['s6','동네 물량은 제가 맡죠','of',''],['me','동네 전체를요?','of','sweat'],['s6','회의는 짧게, 배송은 많이','of','star'],['me','멋진 분이 오셨다','of','heart']],
  [['me','운전자가… 없어?','nt','sweat'],['s7','자율주행 모드 켜짐','nt','car'],['s7','밤새 혼자 다녀올게요','nt','box'],['me','아침엔 다 끝나 있겠네!','st','coin']],
  [['s8','위잉~ 드론 편대 도착','st','star'],['me','옥상으로 배송한다고?','st','sweat'],['s8','엘리베이터 고장 걱정 끝','st','box'],['gran','어머, 하늘에서 귤이…','hm','gul']],
  [['s9','궤도 허브 준비 완료','sp','star'],['me','택배가 우주로 간다고?','sp','sweat'],['s9','달 기지도 당일 도착','sp','box'],['me','택배 역사가 바뀐다!','sp','boom']],
  [['me','이 소용돌이는 뭐지?','sp','sweat'],['s10','보내는 순간 도착합니다','sp','star'],['me','기다릴 필요가 없네?','sp','box'],['doyun','이건 반칙이잖아!','sp','boom']]
];
var CM_NAME={park:'박 반장',doyun:'도윤',minji:'민지',gran:'503호 할머니',me:'나'};
function cmChar(k,r){
  if(k==='me') return lkArt(r);
  if(k==='park') return arPerson({skin:'#e9b48a',shirt:'#ff8a5c',pants:'#4a3a2c',hair:'#3a2a20',cap:'#e0662f'}).replace('</g></svg>','<path d="M17 21 Q24 30 31 21 Q30 26 24 27 Q18 26 17 21Z" fill="#3a2a20" stroke-width="1.4"/></g></svg>');
  if(k==='doyun') return arPerson({skin:'#f4c8a0',shirt:'#4f84d9',pants:'#22252c',hair:'#1f1a17'}).replace('</g></svg>','<path d="M20 23 Q25 25 29 21" fill="none" stroke-width="2"/></g></svg>');
  if(k==='minji') return arPerson({skin:'#f4c8a0',shirt:'#ff8fc3',pants:'#3a4158',hair:'#5a3a24'}).replace('</g></svg>','<path d="M33 12 Q42 14 40 26 Q36 20 33 18Z" fill="#5a3a24"/><circle cx="33" cy="12" r="2.4" fill="#ffd23f" stroke-width="1.2"/></g></svg>');
  if(k==='gran') return arPerson({skin:'#e9c3a0',shirt:'#b98cff',pants:'#5b4a7a',hair:'#dcdcdc'}).replace('</g></svg>','<circle cx="24" cy="5" r="4" fill="#dcdcdc"/><path d="M17 18 H22 M26 18 H31" stroke-width="1.4"/></g></svg>');
  if(k.charAt(0)==='s') return arStaff(+k.slice(1));
  return arPerson({});
}
function cmFx(f){
  if(f==='box') return arBox('c');
  if(f==='coin') return AR_EV.coin();
  if(f==='heart') return svA(40,36,'<path d="M20 34 C4 22 2 12 8 7 C14 2 19 6 20 10 C21 6 26 2 32 7 C38 12 36 22 20 34Z" fill="#ff5d7a"/>');
  if(f==='star') return AR_ACC['⭐']();
  if(f==='sweat') return svA(24,32,'<path d="M12 2 Q22 18 18 24 Q12 32 6 24 Q2 18 12 2Z" fill="#8fd0ff"/>');
  if(f==='boom') return svA(48,48,'<path d="M24 2 L29 16 L44 10 L34 22 L46 30 L31 31 L32 46 L23 34 L12 44 L15 30 L2 26 L15 20 L8 8 L20 15Z" fill="#ffd23f"/>');
  if(f==='gul') return svA(40,40,'<circle cx="20" cy="22" r="15" fill="#ff9a2e"/><path d="M20 7 Q24 2 30 4 Q26 9 20 8Z" fill="#5fbf5a" stroke-width="1.6"/><circle cx="14" cy="18" r="2" fill="#ffd08a" stroke="none"/>');
  if(f==='cup') return svA(40,40,'<path d="M8 12 H28 L26 36 H10Z" fill="#fff"/><path d="M28 16 Q36 16 34 24 Q32 28 27 27" fill="none" stroke-width="2.4"/><path d="M14 4 Q12 8 15 10 M20 3 Q18 7 21 9" fill="none" stroke-width="1.8"/><rect x="9" y="18" width="18" height="6" fill="#b47a3c" stroke-width="1.4"/>');
  if(f==='car') return arCar('#ff6b6b','scooter');
  return '';
}
function cmBg(b){
  if(b==='st') return arDeco('house')+arDeco('tree');
  if(b==='nt') return arMoon()+arDeco('apt');
  if(b==='hub') return arDeco('boxes')+arDeco('wh');
  if(b==='of') return arDeco('tower')+arDeco('tower2');
  if(b==='hm') return arDeco('apt2')+arDeco('tree');
  if(b==='sp') return arDeco('earth')+arDeco('star');
  return '';
}
function cmPanel(p,r,n){
  var right=n%2===1;
  return '<div class="cm-p bg-'+p[2]+(right?' rt':'')+'" data-n="'+n+'"><b class="cm-no">'+(n+1)+'</b><div class="cm-bg">'+cmBg(p[2])+'</div>'+
    '<div class="cm-ch">'+cmChar(p[0],r)+'</div><div class="cm-fx">'+cmFx(p[3])+'</div>'+
    '<p class="cm-b"><small>'+esc(CM_NAME[p[0]]||(p[0].charAt(0)==='s'?HELP[+p[0].slice(1)].n:''))+'</small>'+esc(p[1])+'</p></div>';
}
function cmGrid(pan,r){ return '<div class="cm-grid">'+pan.map(function(p,i){ return cmPanel(p,r,i); }).join('')+'</div>'; }
function cmShow(i,fast){
  var p=document.querySelector('.cm-grid .cm-p[data-n="'+i+'"]'); if(!p||p.classList.contains('on')) return;
  p.classList.add('on');
  if(fast||reduced()) return;
  if(!an(p,{scale:[0.6,1.04,1],opacity:[0,1],rotate:[i%2?3:-3,0],duration:520,ease:'outBack'})) cssPop(p,'pop');
  var ch=p.querySelector('.cm-ch'); if(ch) an(ch,{translateY:[14,0],duration:420,ease:'outQuad'});
  var fx=p.querySelector('.cm-fx'); if(fx) an(fx,{scale:[0,1.3,1],rotate:[-20,0],delay:220,duration:500,ease:'outBack'});
  sTalk();
}
/* 승진 만화 (예전 대사 창을 대신해요) */
function storyModal(r){
  var car=CAREER[r];
  T.st={r:r,i:0,lines:CM_R[r]||[],un:(T.pendUn||[]).slice(),typing:0,comic:1};
  T.pendUn=[];
  queueModal(function(){
    return '<div class="cg-story cm"><div class="cg-st-hd"><small>'+(r===0?'첫 출근':'승진했어요')+'</small><h3 id="cgStT">'+esc(car.n)+'</h3>'+
      (r>Math.max(S.story,0)?'<span class="cg-st-rw">⭐ +'+2*(r-Math.max(S.story,0))+'</span>':'')+'</div>'+cmGrid(CM_R[r]||[],r)+'<div class="cg-st-body cm-end" id="cgStB"></div>'+
      '<div class="cg-mo-row"><button type="button" class="cg-btn" data-cg="stskip">다 보기</button><button type="button" class="cg-btn go" data-cg="stnext" id="cgStN">다음 ▶</button></div></div>';
  },function(box){
    an(box.querySelector('#cgStT'),{scale:[0.4,1.15,1],opacity:[0,1],letterSpacing:['.3em','-.03em'],duration:800,ease:'outElastic(1,.7)'});
    if(r) burst(box.getBoundingClientRect().width/2,60,12,['🎉','⭐','✨']);
    stRender();
  });
}
function stRender(){
  var s=T.st, b=$('#cgStB'), nb=$('#cgStN'); if(!s||!b) return;
  var i;
  if(s.i<s.lines.length){ for(i=0;i<s.i;i++) cmShow(i,1); cmShow(s.i); b.innerHTML=''; if(nb) nb.textContent=s.i===s.lines.length-1?'마무리 ▶':'다음 ▶'; return; }
  for(i=0;i<s.lines.length;i++) cmShow(i,1);
  var nx=CAREER[s.r+1], h='<div class="cg-unl">';
  if(s.un.length){ h+='<small>새로 열렸어요</small>'; s.un.forEach(function(k){ h+='<b>'+esc(UNLOCK_N[k]||k)+'</b>'; }); }
  if(nx) h+='<small>다음 목표</small><em>'+esc(nx.n)+' · 지금까지 번 돈 '+won(nx.t)+'</em>';
  else h+='<em>모든 승진을 이뤘어요. 이제 전설을 써 내려가요!</em>';
  b.innerHTML=h+'</div>';
  if(LIB.motion&&!reduced()){ try{ LIB.motion.animate(b.querySelectorAll('.cg-unl > *'),{opacity:[0,1],y:[10,0]},{delay:LIB.motion.stagger?LIB.motion.stagger(0.08):0,duration:0.3}); }catch(e){} }
  if(s.un.length) sWin();
  if(nb) nb.textContent='계속하기';
}
/* 직원 첫 고용 만화 · 도감에서 다시 보기 */
function cmSeen(k,i){ S.cm=S.cm||{r:[],h:[]}; return !!(S.cm[k]&&S.cm[k][i]); }
function hireComic(i){
  if(!CM_H[i]||cmSeen('h',i)||S.tut<COACH.length) return;
  cmOpen('h',i);
}
function cmOpen(k,i){
  var pan=k==='h'?CM_H[i]:CM_R[i]; if(!pan) return;
  var first=k==='h'&&!cmSeen('h',i), r=careerOf(S.st.earnAll);
  T.cmv={k:k,i:i,step:0,first:first};
  var ttl=k==='h'?('새 직원 · '+HELP[i].n):CAREER[i].n;
  queueModal(function(){
    return '<div class="cg-story cm"><div class="cg-st-hd"><small>'+(k==='h'?'처음 만난 날':'승진 만화 다시 보기')+'</small><h3>'+esc(ttl)+'</h3>'+(first?'<span class="cg-st-rw">⭐ +1</span>':'')+'</div>'+
      cmGrid(pan,k==='r'?i:r)+'<div class="cg-mo-row"><button type="button" class="cg-btn" data-cg="cmall">다 보기</button><button type="button" class="cg-btn go" data-cg="cmnext" id="cgCmN">다음 ▶</button></div></div>';
  },function(){ cmShow(0); });
}
function cmNext(all){
  var v=T.cmv; if(!v) return;
  var n=(v.k==='h'?CM_H[v.i]:CM_R[v.i]).length;
  if(v.step>=n-1||all){
    if(all&&v.step<n-1){ for(var j=0;j<n;j++) cmShow(j,1); v.step=n-1; var nb0=$('#cgCmN'); if(nb0) nb0.textContent='닫기'; return; }
    T.cmv=null;
    if(v.k==='h'){ S.cm=S.cm||{r:[],h:[]}; if(!S.cm.h[v.i]){ S.cm.h[v.i]=1; S.star+=1; floatText(lvW()/2,120,'⭐ 별점 +1','tip'); } save(); }
    closeModal(); renderList(true); paintTop(true); return;
  }
  v.step++; cmShow(v.step); sClick();
  var nb=$('#cgCmN'); if(nb&&v.step>=n-1) nb.textContent='닫기';
}
function bookHTML(){
  var h='<div class="cm-book"><b class="cm-bt">📖 만화 도감</b><div class="cm-bg2">', rk=Math.max(0,S.story), i, got=0, tot=CM_R.length+CM_H.length;
  for(i=0;i<CM_R.length;i++){ var ok=i<=rk; if(ok) got++; h+='<button type="button" class="cm-slot'+(ok?'':' lk')+'" data-cg="cmplay" data-i="r'+i+'"'+(ok?'':' aria-disabled="true"')+'><span>'+(ok?cmChar('me',i):AR_TAB.q())+'</span><i>'+(ok?esc(CAREER[i].n):'승진하면')+'</i></button>'; }
  for(i=0;i<CM_H.length;i++){ var ok2=(S.hp[i]||0)>0, nw=ok2&&!cmSeen('h',i); if(ok2) got++; h+='<button type="button" class="cm-slot'+(ok2?'':' lk')+(nw?' nw':'')+'" data-cg="cmplay" data-i="h'+i+'"'+(ok2?'':' aria-disabled="true"')+'><span>'+(ok2?arStaff(i):AR_TAB.q())+'</span><i>'+(ok2?esc(HELP[i].n):'뽑으면')+'</i>'+(nw?'<em>NEW</em>':'')+'</button>'; }
  return h+'</div><small class="cm-cnt">'+got+' / '+tot+'편 모음</small></div>';
}
function cmPlay(key){
  var k=String(key||'').charAt(0), i=parseInt(String(key).slice(1),10); if(isNaN(i)) return;
  if(k==='r'&&i<=Math.max(0,S.story)) cmOpen('r',i);
  else if(k==='h'&&(S.hp[i]||0)>0) cmOpen('h',i);
}
var CM_CSS=[
'.cg-story.cm .cg-st-hd{margin-bottom:8px}',
'.cm-grid{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin:4px 0 8px}',
'.cm-p{position:relative;aspect-ratio:1/1.2;border:3px solid '+AO+';border-radius:6px;overflow:hidden;background:#cfeaff;visibility:hidden;box-shadow:0 3px 0 rgba(0,0,0,.35)}',
'.cm-p.on{visibility:visible}',
'.cm-p.bg-nt{background:#26305a}.cm-p.bg-hub{background:#f3e3c3}.cm-p.bg-of{background:#d9e6f5}.cm-p.bg-hm{background:#ffe9d2}.cm-p.bg-sp{background:#1b1f3e}.cm-p.bg-st{background:#cfeaff}',
'.cm-p::after{content:"";position:absolute;left:0;right:0;bottom:0;height:18%;background:rgba(43,29,22,.12)}',
'.cm-no{position:absolute;left:4px;top:3px;font-size:9px;font-weight:950;color:'+AO+';background:#fff;border:1.5px solid '+AO+';border-radius:6px;padding:0 4px;z-index:3}',
'.cm-bg{position:absolute;right:4px;bottom:16%;font-size:34px;line-height:0;opacity:.6;display:flex;gap:2px}',
'.cm-ch{position:absolute;left:8%;bottom:4%;font-size:50px;line-height:0;z-index:1}',
'.cm-p.rt .cm-ch{left:auto;right:10%}.cm-p.rt .cm-ch svg{transform:scaleX(-1)}',
'.cm-fx{position:absolute;right:12%;bottom:34%;font-size:26px;line-height:0;z-index:2}',
'.cm-p.rt .cm-fx{right:auto;left:12%}',
'.cm-b{position:absolute;left:5px;right:5px;top:16px;margin:0;padding:4px 7px 5px;background:#fff;border:2px solid '+AO+';border-radius:10px;font-size:11px;line-height:1.3;font-weight:850;color:'+AO+';z-index:3;text-align:left;word-break:keep-all}',
'.cg-story .cm-p .cm-b{color:'+AO+';opacity:1}',
'.cm-b::after{content:"";position:absolute;left:22px;bottom:-8px;border:6px solid transparent;border-top:8px solid '+AO+';border-bottom:0}',
'.cm-p.rt .cm-b::after{left:auto;right:22px}',
'.cm-b small{display:block;font-size:9px;font-weight:950;color:#a0522d;margin-bottom:1px}',
'.cm-end{min-height:0;margin:0 0 10px}',
'.cm-book{margin:4px 0 10px;padding:10px;border-radius:16px;background:#fff6e0;border:2px solid '+AO+';color:'+AO+'}',
'.cm-bt{display:block;font-size:13px;font-weight:950;margin-bottom:8px}',
'.cm-bg2{display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:6px}',
'.cm-slot{appearance:none;position:relative;display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 2px 4px;border-radius:12px;border:2px solid '+AO+';background:#fff;color:'+AO+';font:inherit}',
'.cm-slot span{line-height:0;font-size:34px}.cm-slot i{font-style:normal;font-size:9.5px;font-weight:850;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}',
'.cm-slot.lk{background:#e5dfd2;opacity:.75}.cm-slot.lk span{font-size:26px}',
'.cm-slot em{position:absolute;top:-6px;right:-4px;font-style:normal;font-size:8.5px;font-weight:950;background:#ff4d4f;color:#fff;border-radius:8px;padding:1px 4px}',
'.cm-cnt{display:block;margin-top:7px;font-size:10.5px;font-weight:800;opacity:.8}'
].join('\n');

/* ---------- 무지개 콤보 게이지: 빠르게 누를수록 ×1.2 → ×1.5 ---------- */
var CB_TIER=[[10,1.2],[30,1.3],[60,1.4],[100,1.5]];
function comboTier(n){ var t=-1; for(var i=0;i<CB_TIER.length;i++) if(n>=CB_TIER[i][0]) t=i; return t; }
function cbPaint(el){
  var n=T.combo, t=comboTier(n), lo=t<0?0:CB_TIER[t][0], hi=t<CB_TIER.length-1?CB_TIER[t+1][0]:lo, p=hi>lo?(n-lo)/(hi-lo):1;
  if(!el.firstChild) el.innerHTML='<div class="cb-top"><b class="cb-n"></b><small>콤보</small><i class="cb-x"></i></div><div class="cb-trk"><span class="cb-fill"></span></div><div class="cb-cd"><span></span></div><span class="cb-tk"></span>';
  el.className='cg-combo t'+(t+1);
  el.querySelector('.cb-n').textContent=n;
  el.querySelector('.cb-x').textContent='×'+comboMult().toFixed(1);
  el.querySelector('.cb-fill').style.width=(t<0?n/10:p)*100+'%';
  el.querySelector('.cb-tk').textContent=t<CB_TIER.length-1?((CB_TIER[t+1][0]-n)+'번 더 → ×'+CB_TIER[t+1][1].toFixed(1)):'최고 배율!';
  var cd=el.querySelector('.cb-cd span');
  if(cd&&cd.animate){ try{ if(T.cbAnim) T.cbAnim.cancel(); T.cbAnim=cd.animate([{transform:'scaleX(1)'},{transform:'scaleX(0)'}],{duration:Math.max(comboWin(),(T.keepUntil||0)-Date.now()),fill:'forwards'}); }catch(e){} }
  if(t!==T.cbT){
    var up=t>(T.cbT==null?-1:T.cbT); T.cbT=t;
    if(up&&t>=0){
      sCombo(CB_TIER[t][0]); vib(12);
      var sc=$('#cgScene'), r=sc?sc.getBoundingClientRect():{width:300,height:220};
      floatText(r.width/2,r.height*0.32,'🌈 ×'+CB_TIER[t][1].toFixed(1)+'!','combo');
      if(!an(el,{scale:[1,1.35,1],rotate:[0,-4,4,0],duration:520,ease:'outElastic(1,.6)'})) cssPop(el,'pop');
      if(t>=2) burst(r.width/2,r.height*0.18,t>=3?14:8,['🌈','✨','⭐']);
    }
  }
}
var CB_CSS=[
'.cg .cg-combo{right:auto;left:calc(47% - min(17%,82px));transform:none;top:calc(var(--ht,0px) + 8px);display:block;width:min(34%,164px);box-sizing:border-box;padding:4px 8px 5px;border-radius:14px;background:#fff6e0;border:2px solid '+AO+';color:'+AO+';box-shadow:0 3px 0 rgba(43,29,22,.35);font-size:10px}',
'.cg.imm .cg-combo{top:calc(var(--ht) + 8px)}',
'.cb-top{display:flex;align-items:baseline;gap:3px;line-height:1}',
'.cb-n{font-size:17px;font-weight:950;letter-spacing:-.04em}.cb-top small{font-size:10px;font-weight:900}',
'.cb-x{margin-left:auto;position:relative;z-index:1;font-style:normal;font-size:15px;font-weight:950;color:#e0462f}',
'.cb-trk{position:relative;height:9px;margin-top:3px;border-radius:6px;background:#e9dcc0;border:1.5px solid '+AO+';overflow:hidden}',
'.cb-fill{position:absolute;left:0;top:0;bottom:0;border-radius:6px;background:linear-gradient(90deg,#ff4d4f,#ff9a2e,#ffd23f,#5fbf5a,#3fc3e8,#5f7dff,#b98cff,#ff4d4f);background-size:200% 100%;transition:width .12s}',
'.cg-combo.t3 .cb-fill,.cg-combo.t4 .cb-fill{animation:cbRb 1.1s linear infinite}',
'.cb-tk{display:block;margin-top:2px;font-size:9px;font-weight:900;color:#7a5a40;line-height:1.1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
'.cb-cd{height:3px;margin-top:3px;border-radius:2px;background:rgba(43,29,22,.15);overflow:hidden}.cb-cd span{display:block;height:100%;background:'+AO+';transform-origin:left center}',
'.cg-combo.t2{background:#fff3c4}.cg-combo.t3{background:#ffe2c4}.cg-combo.t4{background:linear-gradient(90deg,#ffd6d6,#fff1b8,#d6f5d0,#d2ecff,#ead8ff);animation:cbGl 1s ease-in-out infinite alternate}',
'@keyframes cbRb{to{background-position:-200% 0}}',
'@keyframes cbGl{to{box-shadow:0 3px 0 rgba(43,29,22,.35),0 0 16px rgba(255,120,200,.75)}}',
'@media (prefers-reduced-motion:reduce){.cg-combo .cb-fill,.cg-combo.t4{animation:none}}'
].join('\n');


/* ---------------- 2판: 몰입 · 콤보 · 택배 종류 · 이야기 ---------------- */
var RUSH_CD=300000, LOGOS=['🚚','🦊','⚡','🐉','🌟','🦅','🐻','🚀','🍊','💎'];
T.combo=0; T.comboAt=0; T.keepUntil=0; T.pc=null; T.pcPaint=0; T.ev=null; T.evNext=0; T.evUntil=0; T.rg=null;
T.coachAt=0; T.coachKey=''; T.qAt=0; T.qH=''; T.mkAt=0; T.hist={}; T.newsAt=0; T.news=''; T.imm=false; T.fs=false; T.st=null; T.pendUn=[]; T.logoPick='';
function careerOf(e){ var r=0; for(var i=0;i<CAREER.length;i++){ if(e>=CAREER[i].t) r=i; } return r; }
function has(k){
  if(!S) return false;
  if(k==='hire'&&S.hp.some(function(v){ return v>0; })) return true;
  if(k==='veh'&&S.veh>0) return true;
  if(k==='card') return S.box>0||cardsOwned()>0||S.tut>=5;
  return careerOf(S.st.earnAll)>=unlockAt(k);
}
function lockTxt(k){ if(k==='card') return '수습 교육을 마치면 열려요'; return CAREER[unlockAt(k)].n+'(으)로 승진하면 열려요'; }
function peakLen(){ return 10+3*(S.perk.peak||0)+cardB('peak')+lovPeak(); }
function comboWin(){ return 650+cardB('combo')+(lovDayIs('cmb')?300:0); }
function comboMult(){ var t=comboTier(T.combo); return t<0?1+T.combo*0.015:CB_TIER[t][1]; }
function rentBase(){ var s=0; for(var i=0;i<BLDG.length;i++) s+=BLDG[i].r*(S.bd[i]||0); return s*(lovDayIs('rent')?1.25:1); }
function rentCap(){ return C().rent*(3600+1800*(S.home||0)); }
function buff(k,x,sec){ var b=T.buffs[k]; if(b&&Date.now()<b.until&&b.x>x){ b.until=Math.max(b.until,Date.now()+sec*1000); return; } T.buffs[k]={x:x,until:Date.now()+sec*1000}; }
function addRush(v){ if(peakOn()) return; T.rush=Math.min(1,T.rush+v); if(T.rush>=1) startPeak(); }
function gauss(){ var u=0,v=0; while(!u) u=Math.random(); while(!v) v=Math.random(); return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v); }
function shake(el,a){ if(!mo(el,{x:[0,-a,a,-a*0.6,a*0.6,0]},{duration:0.32})) cssPop(el,'shk'); }
function moneyPop(){ mo($('#cgMoney'),{scale:[1,1.08,1]},{duration:0.26}); }
function toast(t){ banner('<b>'+esc(t)+'</b>','',1300); }
function visible(){ if(T.imm&&T.ph) return !!T.ph.getClientRects().length; return !!(ROOT&&ROOT.getClientRects().length); }

/* 몰입 모드: 게임을 켜면 바로 화면을 꽉 채워요.
   게임 화면을 잠깐 문서 맨 위(body)로 옮겨서 퀵플렉스의 머리말·탭 바를 모두 덮고, 나가면 제자리로 돌려놔요.
   안드로이드 등 진짜 전체화면을 지원하는 브라우저에서는 전체화면도 켜요 (아이폰 사파리는 지원하지 않아 화면 덮기로 대신). */
function fsEl(){ return document.fullscreenElement||document.webkitFullscreenElement||null; }
function fsReq(){
  try{
    if(fsEl()) return;
    var de=document.documentElement, f=de.requestFullscreen||de.webkitRequestFullscreen;
    if(!f||document.fullscreenEnabled===false) return;
    T.fs=true; var p=f.call(de,{navigationUI:'hide'}); if(p&&p.catch) p.catch(function(){ T.fs=false; });
  }catch(e){ T.fs=false; }
}
function fsExit(){
  try{ if((T.fs||window.__cgFs)&&fsEl()){ var x=document.exitFullscreen||document.webkitExitFullscreen; if(x){ var p=x.call(document); if(p&&p.catch) p.catch(function(){}); } } }catch(e){}
  T.fs=false; try{ window.__cgFs=0; }catch(e){}
}
function setImm(on){
  if(!ROOT) return;
  on=!!on;
  if(on===T.imm&&on){ fsReq(); return; }
  if(on){
    if(!T.ph){ T.ph=document.createElement('div'); T.ph.className='cg-ph'; T.ph.setAttribute('aria-hidden','true'); }
    if(ROOT.parentNode&&ROOT.parentNode!==document.body){ ROOT.parentNode.insertBefore(T.ph,ROOT); document.body.appendChild(ROOT); }
    ROOT.classList.add('imm');
    document.documentElement.classList.add('cg-lock');
    T.imm=true;
    fsReq();
    ROOT.scrollTop=0;
    closeSheetNow();
    T.layHt=T.layHb=null; layoutImm(); setTimeout(layoutImm,60); setTimeout(layoutImm,400);
    bindImmLayout();
    if(!T.resz){ T.resz=1; window.addEventListener('resize',function(){ T.layHt=T.layHb=null; layoutImm(); }); }
    clearInterval(T.immIv);
    T.immIv=setInterval(function(){ if(T.imm&&T.ph&&T.ph.parentNode&&!T.ph.getClientRects().length){ try{ leave(); }catch(e){ setImm(false); } } },600);
  }else{
    clearInterval(T.immIv); T.immIv=0;
    ROOT.classList.remove('imm');
    var dks=$('#cgSheet'); if(dks) dks.classList.remove('dock'); closeSheetNow();
    document.documentElement.classList.remove('cg-lock');
    T.imm=false;
    if(T.layObs){ T.layObs.disconnect(); T.layObs=null; }
    if(T.ph&&T.ph.parentNode){ T.ph.parentNode.insertBefore(ROOT,T.ph); T.ph.parentNode.removeChild(T.ph); }
    fsExit();
  }
}
function exitGame(){
  var b=document.getElementById('mgPlayBack');
  leave();
  if(b) b.click();
}

/* ---------- 택배 한 상자 ---------- */
function newParcel(anim){
  var sc=VEH[S.veh].sc, w=[], tw=0, i, p;
  if(S.st.dels<1){ p=PARCELS[0]; T.pc={p:p,need:4,got:0,t0:Date.now(),addr:addrOf(sc)}; paintParcel(anim); return; }
  for(i=0;i<PARCELS.length;i++){
    var q=PARCELS[i], wi=q.w;
    if((q.star||q.box)&&S.st.dels<3) wi=0;
    if(q.id==='b'&&S.st.dels<6) wi=0;
    if(q.box) wi*=1+cardB('gold');
    w.push(wi); tw+=wi;
  }
  var r=Math.random()*tw; p=PARCELS[0];
  for(i=0;i<w.length;i++){ r-=w[i]; if(r<0){ p=PARCELS[i]; break; } }
  T.pc={p:p,need:p.need[0]+Math.floor(Math.random()*(p.need[1]-p.need[0]+1)),got:0,t0:Date.now(),addr:addrOf(sc)};
  paintParcel(anim);
  if(p.box||p.star){ tone(hz(36),0.12,{w:'sine',v:0.06}); tone(hz(43),0.2,{w:'sine',v:0.06,at:0.08}); }
}
function paintParcel(anim){
  var pc=T.pc; if(!pc) return;
  T.pcPaint=Date.now();
  var bx=$('#cgBox'), inn=bx?bx.querySelector('.cg-box-in'):null;
  if(inn&&inn.getAttribute('data-k')!==pc.p.ic){ inn.innerHTML=arParcel(pc.p); inn.setAttribute('data-k',pc.p.ic); }
  if(bx){var bc='cg-box'+(pc.p.box?' gold':(pc.p.star?' vip':''));if(bx.className!==bc)bx.className=bc;}
  var tg=$('#cgPcTag');
  if(tg){
    var fr='';
    if(pc.p.fresh){ var left=pc.p.fresh-(Date.now()-pc.t0)/1000; fr=left>0?' <em>⏱ '+Math.ceil(left)+'초 안에 ×1.5</em>':''; }
    var h='<b>'+esc(pc.p.n)+'</b> · '+esc(pc.addr)+' <span class="cg-pc-count">'+pc.got+'/'+pc.need+'</span>'+fr;
    if(tg.innerHTML!==h) tg.innerHTML=h;
  }
  var bar=$('#cgPcBar'); if(bar){var tr='scaleX('+Math.min(1,pc.got/pc.need).toFixed(3)+')';if(bar.style.transform!==tr)bar.style.transform=tr;}
  if(anim&&inn){ if(!mo(inn,{y:[-70,0],scale:[0.5,1.12,1],opacity:[0,1]},{type:'spring',stiffness:420,damping:20})) cssPop(bx,'drop'); }
}
/* Delivery companions: cosmetic-only, quest unlocks and photo collection. */
var PETS=[
  {n:'박스 코끼리',ic:'🐘',line:'생수 특송대',color:'#9ac2f0',clue:'생수 주문 12개. 받을 분 키가 박스 3개보다 큽니다.',task:'생수 보관함까지 배달하기',need:2,special:0,scene:'코로 생수를 쌓다가 굴러가는 마지막 병까지 슬쩍 잡았어요.'},
  {n:'새벽 호랑이',ic:'🐯',line:'야간조 반장',color:'#ffaa55',clue:'초인종은 누르지 말아 주세요. 반장님이 놀라요.',task:'공동현관 앞에 배달하기',need:2,special:2,scene:'초인종에 기사 뒤로 숨었는데, 꼬리만 내밀고 용감한 척했어요.'},
  {n:'포장 문어',ic:'🐙',line:'물류센터 잠수부',color:'#e99bdb',clue:'테이프 8개 주문. 손이 부족하다고 적혀 있어요.',task:'포장 테이프 주문 배달하기',need:3,special:0,scene:'생수 8박스를 번쩍! 9번째 박스 앞에서 자기 팔부터 세어 봤어요.'},
  {n:'손전등 아귀',ic:'🐟',line:'생긴 게 반칙',color:'#88dbba',clue:'반짝이는 주소표가 필요합니다. 수령 위치는 어두운 골목.',task:'반사 주소표 배달하기',need:3,special:2,scene:'이마 전등으로 동·호수를 찾고, 마지막엔 자기 이름표를 비추며 뿌듯해했어요.'},
  {n:'상자 천산갑',ic:'🛡️',line:'새벽 배달부',color:'#d4b58b',clue:'동그란 게 들어갈 상자 하나. 흔들려도 괜찮습니다.',task:'둥근 상자 배달하기',need:4,special:1,scene:'모래 포대가 쓰러지자 몸을 말고 굴러서 마지막 포대 밑을 받쳤어요.'},
  {n:'낮잠 레서판다',ic:'🦊',line:'산동네 원정대',color:'#f4987b',clue:'제일 작은 빈 박스로 부탁드려요. 침대 대신 씁니다.',task:'낮잠용 빈 박스 배달하기',need:4,special:1,scene:'고양이 모래는 무사히 도착했는데, 짝꿍은 빈 상자에서 코를 골고 있었어요.'},
  {n:'달빛 토끼',ic:'🐇',line:'전설 운송장 짝꿍',color:'#ded3fc',clue:'환생 3회 후 비밀 야간 노선을 완주하면 만나요.',task:'전설 운송장',need:0,special:2,scene:'두 귀로 초인종 소리를 듣고 밤길을 안내했어요.'}
];
var CG_LAYOUT_CSS='.cg.imm>#cgTabs{margin-top:auto;flex:none} .cg-hud .cg-goal-card{width:100%;min-height:44px;font:inherit;text-align:left}.cg-hud .cg-goal-card:focus-visible{outline:2px solid #f2b92d;outline-offset:2px}.cg-hud .goal-text{line-height:1.18}.cg-hud .cg-goal-card.ready .goal-text{color:#245f31}.cg.imm .cg-scene{--box-y:clamp(calc(var(--ht,110px) + 77px),calc((var(--ht,110px) + 100% - var(--hb,170px))/2 - 10px),calc(100% - var(--tbh,60px) - 101px))}.cg.imm .cg-scene .cg-box{top:var(--box-y)}.cg.imm .cg-scene .cg-pctag{top:calc(var(--box-y) - 66px)}.cg.imm .cg-scene .cg-pcb{top:calc(var(--box-y) + 50px)}.cg .cg-scene>.cg-rush{position:absolute;z-index:5;top:calc(var(--box-y,47%) + 72px);left:50%;width:min(58%,210px);transform:translateX(-50%);height:16px;pointer-events:none;margin:0;background:#181d2bcc}.cg .cg-scene>.cg-rush span{font-size:10px;line-height:14px;white-space:nowrap}.cg .cg-scene>.cg-rush.cg-hl{position:absolute}.cg.imm>.cg-sheet:not([hidden]){position:absolute;inset:auto 0 var(--tbh,60px);max-height:min(60dvh,560px);width:100%;box-sizing:border-box;flex:none}.cg.imm>.cg-sheet:not([hidden]) .cg-sh-hd{display:flex}.cg-sheet[data-k=tab]>.cg-sh-bd>.cg-quick,.cg-sheet .cg-quick[hidden]{display:none!important}.cg-sheet[data-k=ms] .cg-quick:not([hidden]){display:flex;flex-wrap:wrap;overflow:visible}.cg-sheet[data-k=ms] .cg-quick .cg-chip{min-height:44px;max-width:100%}';
var PET_CSS='.cg-activities{display:flex;gap:6px;min-width:0}.cg-activities[hidden]{display:none!important}.cg-activities>button{flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.cg-activities>.cg-pet-open{flex:0 1 43%;text-align:center}.cg-activities>.cg-pet-open:only-child,.cg-activities>.cg-sp[hidden]+.cg-pet-open{flex:1} .cg-pet-open{min-height:44px;width:100%;border-radius:10px;border:1px solid #826696;background:#261d35;color:#f3dcff;padding:6px 8px;text-align:left;font:inherit;font-size:12px;font-weight:750;line-height:1.2}.cg-pet-open[hidden],.cg-pet-sprite[hidden]{display:none!important}.cg-pet-open:focus-visible,.cg-pet-book button:focus-visible{outline:2px solid #eaaefa;outline-offset:2px}.cg-pet-sprite{position:absolute;bottom:calc(var(--hb,190px) + 22px);left:9%;width:clamp(38px,12vw,65px);height:auto;z-index:4;filter:drop-shadow(0 3px 4px #17101b88);pointer-events:none;transform-origin:bottom}.cg-pet-sprite svg,.cg-pet-icon svg{display:block;width:100%;height:auto}.cg-pet-sprite.pet-wave{animation:cgPetWave .72s ease-out}.cg-pet-sprite[data-p="1"].pet-wave,.cg-pet-sprite[data-p="5"].pet-wave{animation-name:cgPetDuck}.cg-pet-sprite[data-p="2"].pet-wave,.cg-pet-sprite[data-p="4"].pet-wave{animation-name:cgPetRoll}.cg-pet-sprite[data-p="3"].pet-wave{animation-name:cgPetFlash}@keyframes cgPetWave{30%{transform:translateY(-9px) rotate(-10deg)}60%{transform:translateY(-3px) rotate(6deg)}}@keyframes cgPetDuck{36%{transform:scaleY(.67) translateX(-6px)}72%{transform:translateY(-3px)}}@keyframes cgPetRoll{48%{transform:translateX(14px) rotate(22deg)}78%{transform:rotate(-13deg)}}@keyframes cgPetFlash{38%{filter:drop-shadow(0 0 14px #ffec9c);transform:scale(1.05)}}.cg-pet-book{text-align:left;max-height:min(66vh,560px);overflow:auto;overscroll-behavior:contain;padding:2px}.cg-pet-book h3{margin:4px 0}.cg-pet-book p{margin:6px 0 9px;line-height:1.4}.cg-pet-book .pet-detail{border:1px solid #725a82;background:#211a2e;padding:9px;border-radius:11px;margin:8px 0}.cg-pet-book .pet-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin:8px 0}.cg-pet-book button{min-height:44px;min-width:0}.cg-pet-book .pet-tile{background:#1c1b31;border:1px solid #4d4164;color:#fff;border-radius:9px;padding:5px;line-height:1.2;font:inherit;font-size:12px;text-align:left}.cg-pet-book .pet-tile[aria-pressed="true"]{border-color:#f1b3ff;background:#47315c}.cg-pet-icon{display:block;width:33px}.cg-pet-icon.empty{font-size:24px;line-height:1.2}.cg-pet-book .pet-tile small{display:block;color:#e2c9ec;font-size:10px;margin-top:3px}.cg-pet-book .pet-actions{display:flex;flex-wrap:wrap;gap:6px}.cg-pet-book .pet-actions>.cg-btn{flex:1 1 95px}.cg-pet-book .pet-hint{font-size:12px;color:#e6c5ff}@media(prefers-reduced-motion:reduce){.cg-pet-sprite.pet-wave{animation:none!important}}';
var PET_WALK_CSS=".cg-pet-sprite{left:calc(64% - clamp(52px,15vw,68px));bottom:20px;width:clamp(38px,12vw,58px);z-index:4;filter:none;isolation:isolate;transform-origin:50% 100%;--pet-roam:7s;--pet-hop:-8px}\n.cg.imm .cg-pet-sprite{bottom:calc(var(--hb,170px) + 22px)}\n.cg-pet-sprite::before{content:\"\";position:absolute;left:18%;right:13%;bottom:5%;height:11%;border-radius:50%;background:#11152655;z-index:-1}\n.cg-pet-sprite svg{position:relative;transform-origin:50% 90%;filter:drop-shadow(0 2px 1px #2b193d50)}\n.cg-pet-book .cg-pet-icon{width:clamp(43px,14vw,58px)}\n.cg-pet-book .pet-tile .cg-pet-icon{margin-bottom:2px}\n.cg-pet-book .pet-grid .pet-tile b{display:block}\n.cg-pet-sprite[data-p=\"1\"]{--pet-roam:5.8s;--pet-hop:-12px}\n.cg-pet-sprite[data-p=\"2\"]{--pet-roam:6.6s;--pet-hop:-10px}\n.cg-pet-sprite[data-p=\"3\"]{--pet-roam:7.8s;--pet-hop:-14px}\n.cg-pet-sprite[data-p=\"4\"]{--pet-roam:8.2s;--pet-hop:-7px}\n.cg-pet-sprite[data-p=\"5\"]{--pet-roam:6.3s;--pet-hop:-11px}\n.cg-scene[data-pet-move=\"idle\"] #cgPetSprite{animation:qfPetPace var(--pet-roam) ease-in-out infinite}\n.cg-scene[data-pet-move=\"idle\"] #cgPetSprite svg{animation:qfPetStep .65s ease-in-out infinite}\n.cg-scene[data-pet-move=\"idle\"] #cgPetSprite[data-p=\"3\"] svg{animation:qfPetFloat 1.45s ease-in-out infinite}\n.cg-scene[data-pet-move=\"idle\"] #cgPetSprite.pet-wave svg{animation:qfPetHello .72s ease-out}\n.cg-scene[data-pet-move=\"peak\"],.cg-scene[data-pet-move=\"rainbow\"]{--pet-beat:.80s;--pet-symbol:\"✦\"}\n.cg-scene[data-pet-move=\"rainbow\"]{--pet-beat:.60s;--pet-symbol:\"♪\"}\n.cg-scene[data-pet-move=\"peak\"] #cgPetSprite,.cg-scene[data-pet-move=\"rainbow\"] #cgPetSprite{animation:none}\n.cg-scene[data-pet-move=\"peak\"] #cgPetSprite svg,.cg-scene[data-pet-move=\"rainbow\"] #cgPetSprite svg{animation:qfPetDance var(--pet-beat) ease-in-out infinite}\n.cg-scene[data-pet-move=\"peak\"] #cgMan,.cg-scene[data-pet-move=\"rainbow\"] #cgMan{animation:qfDriverDance var(--pet-beat) ease-in-out infinite}\n.cg-scene[data-pet-move=\"peak\"] #cgMan .mn-ar,.cg-scene[data-pet-move=\"rainbow\"] #cgMan .mn-ar{animation:qfDriverArms var(--pet-beat) ease-in-out infinite}\n.cg-scene[data-pet-move=\"peak\"] #cgMan .mn-ar.r,.cg-scene[data-pet-move=\"rainbow\"] #cgMan .mn-ar.r{animation-direction:reverse}\n.cg-scene[data-pet-move=\"peak\"] #cgPetSprite::after,.cg-scene[data-pet-move=\"rainbow\"] #cgPetSprite::after{content:var(--pet-symbol);position:absolute;top:-7px;right:2px;font-size:15px;color:#ffe39e;text-shadow:0 1px 2px #34224e;animation:qfPetNote calc(var(--pet-beat) * 2) ease-out infinite}\n.cg-scene[data-pet-move=\"rainbow\"] #cgPetSprite::after{color:#fdb8fc}\n@keyframes qfPetPace{0%,100%{transform:translateX(0)}12%{transform:translateX(4px)}36%,48%{transform:translateX(-23px)}70%{transform:translateX(-8px)}82%{transform:translateX(5px)}}\n@keyframes qfPetStep{0%,100%{transform:translateY(0) rotate(-3deg)}50%{transform:translateY(-3px) rotate(3deg)}}\n@keyframes qfPetFloat{0%,100%{transform:translateY(-3px) rotate(-3deg)}50%{transform:translateY(-7px) rotate(4deg)}}\n@keyframes qfPetHello{30%{transform:translateY(var(--pet-hop)) rotate(-10deg)}58%{transform:translateY(-3px) rotate(7deg)}}\n@keyframes qfPetDance{0%,100%{transform:translate(-3px,0) rotate(-7deg)}25%{transform:translate(1px,var(--pet-hop)) rotate(10deg)}50%{transform:translate(5px,0) rotate(8deg)}75%{transform:translate(1px,var(--pet-hop)) rotate(-10deg)}}\n@keyframes qfDriverDance{0%,100%{translate:-2px 0;rotate:-4deg}25%{translate:0 -9px;rotate:4deg}50%{translate:3px 0;rotate:4deg}75%{translate:0 -9px;rotate:-4deg}}\n@keyframes qfDriverArms{0%,100%{rotate:-24deg}50%{rotate:27deg}}\n@keyframes qfPetNote{0%{opacity:0;transform:translateY(0)}35%{opacity:1}100%{opacity:0;transform:translateY(-13px)}}\n@media(prefers-reduced-motion:reduce){.cg-scene[data-pet-move] #cgPetSprite,.cg-scene[data-pet-move] #cgPetSprite svg,.cg-scene[data-pet-move] #cgPetSprite::after,.cg-scene[data-pet-move] #cgMan,.cg-scene[data-pet-move] #cgMan .mn-ar{animation:none!important}.cg-scene[data-pet-move] #cgPetSprite::after{content:none}}\n";
function petCount(m){ var n=0; for(var j=0;j<PETS.length;j++) if(m&(1<<j)) n++; return n; }
function petNorm(o){
  o=o&&typeof o==='object'?o:{};
  function id(n){ return Number.isInteger(n)&&n>=0&&n<PETS.length?n:-1; }
  var own=((Number(o.own)||0)|0)&127, on=id(o.on), q=id(o.q); if(q===6)q=-1;
  return {own:own,on:on>=0&&(own&(1<<on))?on:-1,q:q>=0&&!(own&(1<<q))?q:-1,
    photo:(((Number(o.photo)||0)|0)&own),base:Math.max(0,Math.floor(fin(o.base,0))),updated:Math.max(0,fin(o.updated,0))};
}
/* Tiny, original full-body sprites share the same art in the album and on the street. */
function petArt(i){
  var p=PETS[i], ink='#31263b', d=[
   '<path fill="#759fd5" d="M37 33q12 3 13-5 4 9-9 10"/><ellipse class="pet-torso" cx="37" cy="35" rx="15" ry="11"/><path class="pet-feet" d="M24 38v9q1 3 6 2l3-2v-4m8-5v9q1 3 6 2l3-2v-6"/><ellipse cx="23" cy="25" rx="13" ry="12"/><ellipse fill="#648dcb" cx="30" cy="26" rx="8" ry="9"/><ellipse fill="#f2b8d2" stroke="none" cx="31" cy="27" rx="4" ry="6"/><path class="pet-tail" d="M16 28q1 13-5 14-5 1-6-5l4-2q0 4 2 3l1-9"/><circle fill="#31263b" stroke="none" cx="16" cy="24" r="1.8"/><ellipse fill="#f8b4cb" stroke="none" cx="19" cy="30" rx="3" ry="1.6"/><path fill="#ffce7a" d="m36 26 9 2-2 7-9-2z"/>',
   '<path class="pet-tail" fill="none" stroke="#b86739" stroke-width="5" d="M47 37q13 0 10-12"/><path class="pet-tail" fill="none" stroke="#352538" d="m56 27 3-2m-4 6 4 1"/><ellipse class="pet-torso" cx="37" cy="37" rx="15" ry="11"/><path class="pet-feet" fill="#fff1cd" d="M22 42v4q1 4 6 3 4-1 4-5m7-2v4q1 4 6 3 4-1 4-5"/><circle cx="12" cy="17" r="6"/><circle cx="34" cy="16" r="6"/><circle fill="#ffe4b5" stroke="none" cx="12" cy="17" r="3"/><circle fill="#ffe4b5" stroke="none" cx="34" cy="16" r="3"/><ellipse cx="23" cy="27" rx="16" ry="13"/><path fill="#fff1d7" stroke="none" d="M9 30q8 0 14 5 6-5 14-5-2 9-14 9T9 30z"/><path fill="none" stroke-width="2.2" d="m19 15 3 5m6-5-2 5m-16 4 4 2m-6 3 4 1m20-6 4-2m-1 7 3-2m3 8 3 4m2-7 3 4"/><path fill="none" d="M15 28h1m12 0h1m-8 5 2 1 2-1"/>',
   '<ellipse class="pet-torso" fill="#bd70c4" cx="32" cy="40" rx="16" ry="8"/><path class="pet-feet" d="M18 34q-5 5-8 4-7-4-8 2 0 9 12 7 5 6 12 2 5 6 11 0 7 5 11-1 13-1 12-8-1-5-6-1-5 2-12-6"/><path class="pet-tail" fill="none" stroke="#e99bdb" stroke-width="5" d="M43 36q10-7 8-15"/><path d="M14 28c0-20 35-22 36 0 1 9-8 12-18 12s-19-3-18-12z"/><ellipse fill="#ffe0e8" stroke="none" cx="22" cy="30" rx="3.5" ry="1.8"/><ellipse fill="#ffe0e8" stroke="none" cx="41" cy="30" rx="3.5" ry="1.8"/><circle fill="#31263b" stroke="none" cx="25" cy="25" r="2"/><circle fill="#31263b" stroke="none" cx="39" cy="25" r="2"/><path fill="none" d="M29 29q3 4 6 0"/><path fill="#ffd886" d="m48 19 8-2 2 7-8 2z"/>',
   '<path class="pet-tail" fill="#61b9a7" d="M21 30 5 21l2 19 14-5"/><path class="pet-torso" d="M16 30q1-14 22-14 20 0 18 16-3 14-23 13-18-1-17-15z"/><path fill="#d2f8da" stroke="none" d="M21 34q15 5 33-1-6 10-20 10-10 0-13-9z"/><path class="pet-feet" fill="#61b9a7" d="M34 31q-12 0-10 10 9 0 13-6"/><path class="pet-tail" fill="none" d="M33 17Q33 3 44 7"/><circle fill="#ffe581" cx="46" cy="8" r="5"/><circle fill="#fcffee" cx="43" cy="27" r="5"/><circle fill="#31263b" stroke="none" cx="45" cy="27" r="2"/><path fill="none" d="M44 34q5 4 9-1"/><path fill="#fff2d0" d="m46 36 3 2 1-3"/>',
   '<path class="pet-tail" d="M26 36Q12 40 5 34q3 12 18 11l12-5"/><path class="pet-feet" d="M24 40v7q2 3 7 1l3-6m7-2v7q2 3 7 1l2-6"/><path class="pet-torso" fill="#bd916b" d="M17 33q-1-16 19-16 12 0 17 14l6 5-4 3-14-1q-14 9-24-5z"/><path fill="#e5c492" d="M19 32q-3-7 4-13 7-6 16-1l7 6-6 2-5-4-4 6-5-3-6 7z"/><path fill="none" d="m19 36 7-4 5 4 5-6 5 4m-27 4 2 4m-7-4 1 4"/><circle fill="#31263b" stroke="none" cx="49" cy="31" r="1.7"/><ellipse fill="#ffbca2" stroke="none" cx="48" cy="35" rx="3" ry="1.3"/><path fill="#9ddbb3" d="M29 17q-3-7 5-8 0 7-5 8z"/>',
   '<path class="pet-tail" fill="#d6825d" d="M35 38q12 3 18-7 7-4 8 3 1 12-20 13l-9-3z"/><path class="pet-tail" fill="none" stroke="#fae1bc" stroke-width="3.9" d="m48 38 3 6m1-10 5 6m-2-9 4 5"/><ellipse class="pet-torso" cx="36" cy="38" rx="15" ry="10"/><path class="pet-feet" fill="#814b47" d="M23 41q-4 8 2 8 7 0 7-6m8-2q-1 8 5 8 5 0 4-6"/><path d="M10 22q-7-16 7-12l7 6 7-1q12-9 12 5 7 5 3 14-4 9-18 9-19-1-20-14z"/><path fill="#fff0d5" stroke="none" d="M10 30l8-7 9 6 8-6 11 6q-2 12-18 12t-18-11z"/><path fill="none" d="M16 28q2-2 4 0m13 0q2-2 4 0m-12 5 2 1 2-1"/><path fill="#ffcf81" d="m30 41 5-2 3 3-4 4z"/>',
   '<path class="pet-tail" d="M45 34q9-6 12 2 0 7-11 7Z" fill="#faf0ff"/><ellipse class="pet-torso" cx="36" cy="36" rx="15" ry="11"/><path class="pet-feet" d="M23 40q-3 2-3 6 0 4 8 3l5-4m7-5q8 3 8 6 0 4-8 3l-5-4" fill="#c7b2f4"/><ellipse cx="22" cy="13" rx="4.5" ry="11" transform="rotate(-17 22 13)"/><ellipse cx="31" cy="12" rx="4.5" ry="10" transform="rotate(17 31 12)"/><path d="M22 9l2 8m7-11l-1 9" stroke="#ed93cd"/><ellipse cx="27" cy="26" rx="12" ry="10"/><circle cx="23" cy="25" r="1" fill="#332641"/><circle cx="30" cy="25" r="1" fill="#332641"/><path d="M24 29q3 3 6 0" fill="none"/><path d="M40 25q-3 8 5 9-10 3-11-3 0-4 6-6Z" stroke="#604d8b" fill="#ffe391"/>'
  ][i];
  return '<svg class="pet-art" viewBox="0 0 64 54" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><g fill="'+p.color+'" stroke="'+ink+'" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round">'+d+'</g></svg>';
}
/* Follow existing peak / rainbow-combo state. No extra game loop or economy changes. */
var TEAM_STAGE_CSS=".cg-team-scene{position:absolute;inset:0;z-index:3;pointer-events:none;isolation:isolate;--tm-ground:20px}\n.cg.imm .cg-team-scene{--tm-ground:calc(var(--hb,170px) + 22px)}\n.cg-team-scene[hidden]{display:none!important}\n.cg-team-stage-mate{position:absolute;left:var(--tm-lane);bottom:calc(var(--tm-ground) + var(--tm-row));width:clamp(30px,10vw,44px);transform:translateX(-50%);line-height:0}\n.cg-team-stage-mate::before{content:\"\";position:absolute;bottom:1px;left:20%;right:20%;height:5px;background:#17152669;border-radius:50%;z-index:-1}\n.cg-team-stage-mate svg{display:block;width:100%;height:auto;transform-origin:50% 89%}\n.cg-scene[data-team-move=\"idle\"] .cg-team-stage-mate svg{animation:qfTeamIdle 2.2s ease-in-out var(--tm-delay) infinite}\n.cg-scene[data-team-move=\"peak\"],.cg-scene[data-team-move=\"rainbow\"]{--team-beat:.80s;--team-accent:#ffe093;--team-mark:\"✦\"}\n.cg-scene[data-team-move=\"rainbow\"]{--team-beat:.60s;--team-accent:#f7baff;--team-mark:\"♪\"}\n.cg-scene:is([data-team-move=\"peak\"],[data-team-move=\"rainbow\"]) .cg-team-stage-mate svg{animation:qfTeamDance var(--team-beat) ease-in-out var(--tm-delay) infinite}\n.cg-scene:is([data-team-move=\"peak\"],[data-team-move=\"rainbow\"]) .cg-team-stage-mate::after{content:var(--team-mark);position:absolute;top:0;right:0;color:var(--team-accent);text-shadow:0 1px 2px #252037;font-size:13px;animation:qfTeamSpark calc(var(--team-beat) * 2) ease-out var(--tm-delay) infinite}\n.cg-scene:is([data-team-move=\"peak\"],[data-team-move=\"rainbow\"]) #cgMan{animation:qfDriverDance var(--team-beat) ease-in-out infinite}\n.cg-scene:is([data-team-move=\"peak\"],[data-team-move=\"rainbow\"]) #cgMan .mn-ar{animation:qfDriverArms var(--team-beat) ease-in-out infinite}\n.cg-scene:is([data-team-move=\"peak\"],[data-team-move=\"rainbow\"]) #cgMan .mn-ar.r{animation-direction:reverse}\n@keyframes qfTeamIdle{0%,100%{transform:translateY(0) rotate(-1deg)}50%{transform:translateY(-3px) rotate(2deg)}}\n@keyframes qfTeamDance{0%,100%{transform:translate(-2px,0) rotate(-9deg)}25%{transform:translate(0,-8px) rotate(8deg)}50%{transform:translate(2px,0) rotate(9deg)}75%{transform:translate(0,-8px) rotate(-8deg)}}\n@keyframes qfTeamSpark{0%,100%{opacity:0;transform:translateY(1px)}32%{opacity:1}85%{opacity:0;transform:translateY(-12px)}}\n@media(max-width:360px){.cg-team-stage-mate{width:32px}}\n@media(prefers-reduced-motion:reduce){.cg-team-stage-mate svg,.cg-team-stage-mate::after,.cg-scene[data-team-move] #cgMan,.cg-scene[data-team-move] #cgMan .mn-ar{animation:none!important}.cg-team-stage-mate::after{content:none!important}}\n";
function petMood(spr){
  var sc=$('#cgScene'); if(!sc) return;
  spr=spr||$('#cgPetSprite');
  var stage=$('#cgTeamStage');
  var mode=T.entered&&!document.hidden&&!reduced()?(T.combo>=CB_TIER[2][0]?'rainbow':peakOn()?'peak':'idle'):'';
  function paintMode(attr,show){
    if(show&&mode){if(sc.getAttribute(attr)!==mode) sc.setAttribute(attr,mode);}
    else if(sc.hasAttribute(attr)) sc.removeAttribute(attr);
  }
  paintMode('data-pet-move',spr&&!spr.hidden);
  paintMode('data-team-move',stage&&!stage.hidden);
  var summon=$('#cgSummon');paintMode('data-summon-move',summon&&!summon.hidden);
}
function petReady(){ return S&&S.pet&&(S.pet.own>0||S.sp.total>0); }
function petProgress(){ return Math.max(0,S.st.dels-S.pet.base); }
function activityRow(){
  var row=$('#cgActivities'),a=$('#cgSpecial'),b=$('#cgPetOpen');
  if(row&&a&&b){ var h=a.hidden&&b.hidden; if(row.hidden!==h) row.hidden=h; }
}
function petPaint(){
  var btn=$('#cgPetOpen'), spr=$('#cgPetSprite'); if(!btn||!spr||!S) return;
  var show=petReady(), o=S.pet, id=o.on;
  if(btn.hidden) btn.hidden=false;
  if(!show) btn.setAttribute('aria-label','배송 짝꿍 미리 보기. 첫 특수 배송 완료 후 열려요');
  else if(id>=0) btn.setAttribute('aria-label','배송 짝꿍. '+PETS[id].n+' 동행 중');
  else btn.removeAttribute('aria-label');
  var title='🐾 배송 짝꿍 미리보기';
  if(show) title=!o.own?'🐾 첫 배송 짝꿍 고르기':o.q>=0?('📦 수상한 의뢰 '+Math.min(petProgress(),PETS[o.q].need)+'/'+PETS[o.q].need+(petProgress()>=PETS[o.q].need?' · 만나기':'')):(id>=0?PETS[id].ic:'🐾')+' 배송 짝꿍 '+petCount(o.own)+'/'+PETS.length;
  if(btn.textContent!==title) btn.textContent=title;
  activityRow();
  if(spr.hidden!==(id<0)) spr.hidden=id<0;
  if(id>=0&&spr.getAttribute('data-p')!==String(id)){ spr.setAttribute('data-p',String(id)); spr.innerHTML=petArt(id); }
  petMood(spr);
}
function petNudge(){
  petPaint();
  var spr=$('#cgPetSprite');
  if(spr&&!spr.hidden&&!reduced()&&!spr.classList.contains('pet-wave')){
    spr.classList.add('pet-wave');setTimeout(function(){spr.classList.remove('pet-wave');},760);
  }
}
function petOnSpecial(id){
  if(!petReady()) return '';
  var o=S.pet, p=PETS[o.on]; petNudge();
  if(!p||p.special!==id) return '';
  var bit=1<<o.on, fresh=!(o.photo&bit);
  if(fresh){ o.photo|=bit; o.updated=Date.now(); }
  return (fresh?'📸 사진첩 추가! ':'')+p.scene;
}
function petTile(i,n,tail,action,on){
  return '<button type="button" class="pet-tile" data-cg="'+action+'" data-i="'+i+'" aria-pressed="'+(on?'true':'false')+'">'+
    (n?'<span class="cg-pet-icon">'+petArt(i)+'</span>':'<span class="cg-pet-icon empty">📦</span>')+'<b>'+(n?PETS[i].n:'수상한 상자 '+(i+1))+'</b><small>'+tail+'</small></button>';
}
function petRegion(){
  if(!petReady()){
    var count=Math.min(8,S.st.dels), hint=count<8?'일반 배송 '+count+'/8건':'일반 배송 8건 완료';
    if(S.tut<2) hint+=' · 수습 안내 초반을 마쳐 주세요';
    return '<div class="cg-pet-book"><h3 tabindex="-1">배송 짝꿍 미리보기</h3><p>첫 특수 배송을 완료하면 아래 짝꿍 중 한 마리를 고를 수 있어요.</p><p class="pet-hint">'+hint+'</p><div class="pet-grid">'+PETS.slice(0,3).map(function(p,i){return '<div class="pet-tile"><span class="cg-pet-icon">'+petArt(i)+'</span><b>'+p.n+'</b><small>'+p.line+'</small></div>';}).join('')+'</div><button class="cg-btn" type="button" data-cg="close">닫기</button></div>';
  }
  var o=S.pet, tiles='', detail='', view=T.petView;
  if(!o.own){
    for(var i=0;i<3;i++) tiles+=petTile(i,true,PETS[i].line,'petfirst',false);
    detail='<p>첫 짝꿍을 한 마리 골라요. 나머지는 수상한 배송 의뢰로 만날 수 있어요.</p>';
  }else{
    if(!Number.isInteger(view)||view<0||view>=PETS.length) view=o.on>=0?o.on:0;
    if(!(o.own&63)&&S.sp.total>0){
      for(var f=0;f<3;f++)tiles+=petTile(f,true,'첫 일반 짝꿍 고르기','petfirst',false);
    }
    for(var j=0;j<PETS.length;j++){
      var owned=!!(o.own&(1<<j));
      tiles+=petTile(j,owned,owned?(o.on===j?'동행 중':(o.photo&(1<<j)?'사진 2/2':'사진 1/2')):(o.q===j?'배송 진행 중':'의뢰 확인'),'petview',view===j);
    }
    var p=PETS[view], vBit=1<<view, q=o.q, qP=PETS[q], vOwned=!!(o.own&vBit), prog=qP?Math.min(qP.need,petProgress()):0;
    if(qP){
      detail+='<div class="pet-detail"><b>📦 '+qP.task+'</b><p>일반 배송 '+prog+'/'+qP.need+'건 · 평소대로 상자를 누르면 돼요.</p>'+
        (prog===qP.need?'<button type="button" class="cg-btn go" data-cg="petclaim" data-i="'+q+'">짝꿍 만나기</button>':'')+'</div>';
    }
    if(vOwned){
      if(T.petArrival===view){ detail+='<div class="pet-detail" role="status"><span class="cg-pet-icon">'+petArt(view)+'</span><b>🎉 수상한 상자에서 '+p.n+' 등장!</b></div>'; }
      detail+='<div class="pet-detail"><b>'+p.ic+' '+p.n+' · '+p.line+'</b><p>✅ 첫 출근 사진<br>'+(o.photo&vBit?'✅ '+p.scene:('📷 사진 힌트: '+SP_CASES[p.special].n+' 특수 배송에 함께 가 보세요.'))+'</p><div class="pet-actions">'+
        (o.on===view?'<button type="button" class="cg-btn" data-cg="petrest">캠프에서 쉬기</button>':'<button type="button" class="cg-btn go" data-cg="petequip" data-i="'+view+'">같이 배송하기</button>')+'</div></div>';
    }else if(view===6){
      detail+='<div class="pet-detail"><b>🐇 달빛 토끼</b><p>환생 3회 후 비밀 야간 노선을 완주하고 전설 운송장에서 만나요.</p></div>';
    }else{
      detail+='<div class="pet-detail"><b>📦 수상한 배송 의뢰</b><p>'+p.clue+'</p><p class="pet-hint">일반 배송 '+p.need+'건을 마치면 짝꿍이 합류해요. 의뢰를 바꿔도 이미 한 배송은 남아요.</p>'+
        (q===view?'':('<button type="button" class="cg-btn go" data-cg="petpick" data-i="'+view+'">'+(q<0?'이 의뢰 추적':'이 의뢰로 바꾸기')+'</button>'))+'</div>';
    }
  }
  return '<div class="cg-pet-book"><h3 tabindex="-1">배송 짝꿍 · '+petCount(o.own)+'/'+PETS.length+'</h3>'+detail+'<div class="pet-grid">'+tiles+'</div><button type="button" class="cg-btn" data-cg="close">닫기</button></div>';
}
function petOpen(){
  if(!S||!S.pet||T.modalOpen) return false;
  var o=S.pet; T.petArrival=-1;
  if(o.q>=0) T.petView=o.q;
  else if(o.on>=0) T.petView=o.on;
  queueModal(petRegion); return true;
}
function petRefresh(){
  petPaint();
  var pane=$('#cgModalBox'), book=pane&&pane.querySelector('.cg-pet-book');
  if(!book) return;
  var y=book.scrollTop;
  pane.innerHTML=petRegion();
  book=pane.querySelector('.cg-pet-book');
  if(book){ book.scrollTop=y; var h=book.querySelector('h3'); if(h) h.focus({preventScroll:true}); }
}
function petAct(a,i){
  if(a==='petopen') return petOpen();
  if(!petReady()) return false;
  var o=S.pet, valid=Number.isInteger(i)&&i>=0&&i<PETS.length, owned=valid&&!!(o.own&(1<<i));
  if(a==='petview'&&valid){ T.petView=i; petRefresh(); return true; }
  if(a==='petfirst'&&valid&&i<3&&!(o.own&63)&&S.sp.total>0){ o.own|=1<<i; o.on=i; T.petView=i; T.petArrival=i; }
  else if(a==='petpick'&&valid&&i<6&&(o.own&63)&&!owned&&o.q!==i){ if(o.q<0) o.base=S.st.dels; o.q=i; T.petView=i; }
  else if(a==='petclaim'&&valid&&i<6&&!owned&&o.q===i&&petProgress()>=PETS[i].need){
    o.own|=1<<i; o.on=i; o.q=-1; o.base=0; T.petView=i; T.petArrival=i;
    toast(PETS[i].ic+' '+PETS[i].n+' 합류! 첫 출근 사진을 찍었어요.');
  }else if(a==='petequip'&&owned){ o.on=i; }
  else if(a==='petrest'&&o.on>=0){ o.on=-1; }
  else return false;
  o.updated=Date.now(); touch(true); petRefresh(); return true;
}

/* Optional courier jobs use ordinary taps without replacing normal parcels. */
var SP_CASES=[
  {ic:'💧',n:'생수 12박스',d:'엘리베이터가 고장 났대요. 물은 한 병도 빠지면 안 됩니다.',nTap:36,time:60,note:'엘리베이터는 마지막 박스를 올리자마자 고쳐졌습니다.'},
  {ic:'🐈',n:'고양이 모래 6포대',d:'문 뒤에서 고양이 세 마리가 배송을 지켜보고 있어요.',nTap:30,time:55,note:'고객님이 별 다섯 개를, 고양이들은 빈 상자를 가져갔어요.'},
  {ic:'🏢',n:'공동현관 비번 오류',d:'동은 맞는데 비밀번호가 틀렸어요. 관리실을 거쳐 묶음 배송을 마쳐요.',nTap:24,time:50,note:'맞는 비밀번호를 받았더니 옆 동 비밀번호였대요. 관리실 덕에 해결!'}
];
var SP_CSS='.cg-sp{position:relative;min-height:44px;width:100%;border-radius:10px;border:1px solid #3b586a;background:#14252e;color:#d4f5ff;font:inherit;font-size:12px;font-weight:750;line-height:1.2;padding:6px 8px;text-align:left}.cg-sp[hidden]{display:none!important}.cg-sp:focus-visible{outline:2px solid #8defff;outline-offset:2px}.cg-spd p{margin:7px 0}.cg-spd .cg-btn{display:block;width:100%;min-height:44px;margin-top:7px}.cg-spd .cg-btn:disabled{opacity:.58}.cg-spd .cg-btn small{display:block;font-size:.82em;white-space:normal}.cg-spd .cg-spnote{font-size:.84em}';
function spNorm(o){
  o=o&&typeof o==='object'?o:{};
  function ni(v,max){ return Math.min(max,Math.max(0,Math.floor(fin(v,0)))); }
  var a=o.active, day=/^\d{4}-\d\d-\d\d$/.test(o.day)?o.day:'', active=null;
  if(day&&a&&Number.isInteger(a.id)&&a.id>=0&&a.id<SP_CASES.length&&['tap','staff','cart'].indexOf(a.mode)>=0&&Number.isFinite(a.end)&&Number.isFinite(a.reward)&&a.reward>=1){
    var need=a.mode==='staff'?0:Math.ceil(SP_CASES[a.id].nTap*(a.mode==='cart'?0.5:1));
    active={id:a.id,mode:a.mode,end:ni(a.end,Number.MAX_SAFE_INTEGER),reward:ni(a.reward,Number.MAX_SAFE_INTEGER),got:ni(a.got,need)};
  }
  return {day:day,done:ni(o.done,3),gate:ni(o.gate,Number.MAX_SAFE_INTEGER),mask:ni(o.mask,7),
    total:ni(o.total,Number.MAX_SAFE_INTEGER),updated:ni(o.updated,Number.MAX_SAFE_INTEGER),active:active};
}
function spSyncDay(){
  var o=S.sp, d=kstDay();
  if(o.day!==d&&!o.active){ o.day=d; o.done=0; o.gate=0; o.updated=Date.now(); }
  return o;
}
function spId(o){
  var seed=Number(o.day.replace(/-/g,''))||0;
  return (seed+o.done)%SP_CASES.length;
}
function spCanOffer(o){ return S.tut>=2&&S.st.dels>=8&&S.st.dels>=o.gate&&o.done<3&&!o.active; }
function spNeed(a){ return Math.ceil(SP_CASES[a.id].nTap*(a.mode==='cart'?0.5:1)); }
function spReward(mode){
  var c=C(), amount=Math.max(30,c.cps*42,c.tap*20);
  return Math.min(Number.MAX_SAFE_INTEGER,Math.floor(amount*(mode==='staff'?0.5:(mode==='cart'?1.15:1))*csSummonX('special')));
}
function spCanMode(mode){
  return mode==='tap'||(mode==='staff'&&S.hp.some(function(n){ return n>0; }))||(mode==='cart'&&(S.eq[2]||0)>0);
}
function spFinish(at){
  var o=S.sp, a=o.active; if(!a) return false;
  var now=at||Date.now(), staff=a.mode==='staff';
  if(staff?now<a.end:(now>a.end||a.got<spNeed(a))) return false;
  var z=SP_CASES[a.id];
  o.active=null; o.done++; o.total++; o.mask|=1<<a.id; o.gate=S.st.dels+4; o.updated=now;
  var petNote=petOnSpecial(a.id);
  earn(a.reward); touch(true); spPaint(now); paintTop(true);
  banner('<b>'+z.ic+' 특수 배송 완료 · '+won(a.reward)+'</b><i>'+esc(petNote||z.note)+'</i>','ach',petNote?5200:4200); sWin();
  return true;
}
function spTally(now){
  var a=S.sp.active;
  if(!a||a.mode==='staff'||now>a.end) return;
  a.got++; S.sp.updated=now;
  if(a.got>=spNeed(a)) spFinish(now);
  else spPaint(now);
}
function spPaint(now){
  var el=$('#cgSpecial'); if(!el||!S) return;
  if(S.st.dels<8){ if(!el.hidden) el.hidden=true; activityRow(); return; }
  var o=spSyncDay(), a=o.active, t='';
  if(a&&a.mode!=='staff'&&now>a.end){
    o.active=null; o.gate=S.st.dels; o.updated=now; a=null; touch(true);
    banner('<b>다시 도전할 수 있어요</b><i>특수 배송 시간이 끝났어요. 정산금은 그대로예요.</i>','',2000);
  }
  if(a){
    var z=SP_CASES[a.id], sec=Math.max(0,Math.ceil((a.end-now)/1000));
    t=z.ic+' '+z.n+' · '+(a.mode==='staff'?(sec?'직원 배송 중 '+sec+'초':'완료 보상 받기'):(a.got+'/'+spNeed(a)+'번 · '+sec+'초'));
  }else if(spCanOffer(o)){
    var z0=SP_CASES[spId(o)]; t=z0.ic+' 특수 배송 · '+z0.n;
  }
  if(el.hidden!==!t) el.hidden=!t;
  if(t&&el.textContent!==t) el.textContent=t;
  activityRow();
}
function spOpen(){
  var now=Date.now(); spPaint(now);
  var o=spSyncDay(), a=o.active;
  if(a){
    if(a.mode==='staff'&&now>=a.end) return spFinish();
    var hint=a.mode==='staff'?'준비가 끝나면 이 배너에서 보상을 받아요. 잠시 나갔다 와도 진행돼요.':'평소처럼 가운데 상자를 누르면 두 배송에 함께 반영돼요.';
    toast(hint); return true;
  }
  if(!spCanOffer(o)) return false;
  var id=spId(o), z=SP_CASES[id];
  function choice(mode,title,hint){
    return '<button type="button" class="cg-btn'+(mode==='tap'?' go':'')+'" data-cg="spstart" data-mode="'+mode+'" data-i="'+id+'"'+(!spCanMode(mode)?' disabled':'')+'>'+title+'<small>'+hint+'</small></button>';
  }
  queueModal('<div class="cg-spd"><div class="cg-mo-ic">'+z.ic+'</div><small>오늘의 특수 배송 · '+(o.done+1)+'/3</small><h3>'+esc(z.n)+'</h3><p>'+esc(z.d)+'</p>'+
    choice('tap','직접 배송',z.time+'초 안에 '+z.nTap+'번 · '+won(spReward('tap')))+
    choice('staff','직원에게 맡기기',spCanMode('staff')?'45초 뒤 완료 · '+won(spReward('staff')):'직원 1명 이상 필요')+
    choice('cart','핸드카트 사용',spCanMode('cart')?z.time+'초 안에 '+Math.ceil(z.nTap*0.5)+'번 · '+won(spReward('cart')):'접이식 핸드카트 장비 필요')+
    '<p class="cg-spnote">선택 사항이에요. 건너뛰거나 시간이 지나도 정산금은 줄지 않아요.</p><button type="button" class="cg-btn" data-cg="close">나중에</button></div>');
  return true;
}
function spStart(id,mode){
  var o=spSyncDay(), now=Date.now();
  if(!spCanOffer(o)||spId(o)!==id||!spCanMode(mode)) return false;
  o.active={id:id,mode:mode,end:now+1000*(mode==='staff'?45:SP_CASES[id].time),reward:spReward(mode),got:0};
  o.updated=now; touch(true); closeModal(); spPaint(now);
  return true;
}
function sDeliveryScan(done){
  if(!sndOn())return;
  noise(done?.045:.022,{ft:'bandpass',fq:done?1900:1550,q:1.4,v:done?.12:.055});
  tone(done?790:575,done?.11:.038,{w:'triangle',v:done?.115:.07,to:done?1140:475});
  if(done)tone(1190,.076,{w:'sine',v:.065,at:.07});
}
function deliver(){
  var pc=T.pc, p=pc.p, now=Date.now();
  var v=tapNow()*pc.need*0.35*p.x*(1+cardB('del'))*comboMult()*znPcX()*csSummonX('parcel'), extra='';
  if(p.fresh&&now-pc.t0<=p.fresh*1000){ v*=1.5; extra='신선 보너스 ×1.5'; }
  earn(v);
  S.st.dels++; msProg('del',1); tmDel(); petNudge();
  if(p.star){ S.star+=p.star; extra='💎 VIP 고객 · ⭐ 별점 +'+p.star; }
  if(p.box){ S.box+=1; S.st.golds++; extra='🎁 선물상자 +1'; }
  var sc=$('#cgScene'), r=sc?sc.getBoundingClientRect():{width:300,height:220};
  var bx=$('#cgBox'), br=bx?bx.getBoundingClientRect():null, cx=br?(br.left-r.left+br.width/2):r.width/2, cy=br?(br.top-r.top+br.height/2):r.height*0.4;
  /* 배송한 상자는 오른쪽으로 날아가고 새 상자가 떨어져요 */
  var fx=$('#cgFx');
  if(fx&&!reduced()&&fx.querySelectorAll('.cg-ship-mark').length<3){
    var finish=Math.min(r.width-24,cx+Math.min(112,r.width*.32));
    var gh=document.createElement('i'), stamp=document.createElement('span');
    gh.className='cg-ship-mark';gh.setAttribute('aria-hidden','true');gh.innerHTML=arParcel(p);
    gh.style.left=cx+'px';gh.style.top=cy+'px';gh.style.setProperty('--ship-dx',(finish-cx)+'px');
    stamp.className='cg-ship-stamp';stamp.textContent='인계 완료';stamp.setAttribute('aria-hidden','true');stamp.style.left=finish+'px';stamp.style.top=(cy+12)+'px';
    fx.appendChild(gh);fx.appendChild(stamp);
    setTimeout(function(){gh.remove();stamp.remove();},750);
  }
  floatText(cx,cy-46,'배송 완료 +'+fmt(v),'del');
  if(extra) floatText(cx,cy-76,extra,'tip big');
  sDeliveryScan(true); vib(13);
  burst(cx,cy,p.box||p.star?16:5,p.box?['🎁','✨','🪙','⭐']:(p.star?['💎','⭐','✨']:['✨','💵']));
  if(p.box||p.star){ banner(p.box?'<b>🎁 황금 선물상자 배송!</b><i>선물상자를 하나 받았어요</i>':'<b>💎 VIP 배송 완료</b><i>⭐ 별점 +1</i>','ach',1700); shake(sc,7); sWin(); }
  else if(p.id==='b') shake(sc,5);
  moneyPop();
  manAct(Math.random()<0.7?'toss':'bell',true);
  newParcel(true);
  legacyDelivered();
}
function paintCombo(){
  petMood();
  var el=$('#cgCombo'); if(!el) return;
  if(T.combo<5){ if(!el.hidden){ el.hidden=true; T.cbT=null; } return; }
  el.hidden=false;
  cbPaint(el);
}
function comboMilestone(n){
  if([25,50,100,150,200,300,400,500].indexOf(n)<0&&!(n>500&&n%250===0)) return;
  sCombo(n); vib([10,30,10]);
  var sc=$('#cgScene'), r=sc?sc.getBoundingClientRect():{width:300,height:220};
  floatText(r.width/2,r.height*0.2,'🔥 콤보 '+n+'!','combo');
  burst(r.width-60,34,n>=100?12:7,['🔥','✨','⚡']);
  mo($('#cgCombo'),{scale:[1,1.5,1],rotate:[0,-8,0]},{duration:0.4});
}

/* ---------- 이야기 장면 ---------- */
function stNext(){
  var s=T.st; if(!s) return;
  if(s.typing){ clearInterval(s.typing); s.typing=0; var sy=$('#cgSay'); if(sy) sy.textContent=s.full; return; }
  s.i++;
  if(s.i>s.lines.length) stEnd(); else { sClick(); stRender(); }
}
function stEnd(){
  var s=T.st; if(!s) return;
  clearInterval(s.typing);
  T.st=null;
  var gain=Math.max(0,s.r-Math.max(S.story,0));
  if(gain) S.star+=2*gain;
  S.story=Math.max(S.story,s.r); save(); touch(true);
  closeModal();
  renderTabs(); paintTop(true);
  if(careerOf(S.st.earnAll)>S.story) setTimeout(function(){ promote(careerOf(S.st.earnAll)); },500);
  if(CAREER[s.r].un.indexOf('ceo')>=0&&!S.co) setTimeout(companyModal,300);
  if(s.un.indexOf('event')>=0) T.evNext=Date.now()+40000;
}
function companyModal(){
  T.logoPick=S.logo||'🚚';
  queueModal('<div class="cg-co"><div class="cg-mo-ic">🏢</div><small>대표 취임</small><h3>내 회사 이름은?</h3>'+
    '<input id="cgCoIn" type="text" maxlength="12" autocomplete="off" placeholder="예: 번개물류" value="'+esc(S.co||'')+'">'+
    '<div class="cg-logos">'+LOGOS.map(function(l){ return '<button type="button" data-cg="logo" data-i="'+l+'" class="'+(T.logoPick===l?'on':'')+'">'+l+'</button>'; }).join('')+'</div>'+
    '<button type="button" class="cg-btn go" data-cg="cosave">이 이름으로 정하기</button></div>');
}
function coSave(){
  var inp=$('#cgCoIn'); if(!inp) return;
  var v=String(inp.value||'').replace(/[<>&"'`\\]/g,'').replace(/\s+/g,' ').trim().slice(0,12);
  if(!v){ shake(inp,6); return; }
  S.co=v; S.logo=T.logoPick||'🚚'; save(); touch(true);
  closeModal(); paintTop(true);
  banner('<b>'+esc(S.logo+' '+S.co)+' 출범!</b><i>오늘부터 대표님이에요</i>','rb',2400);
  sLevel();
}


/* ---------- 구역 사건 (선택지) ---------- */
function evBase(){ var c=C(); return Math.max(c.cps*40,c.tap*25,30)*(1+cardB('call'))*(lovDayIs('ev')?1.4:1); }
var EVENTS=[
  {ic:'🌧️',t:'갑자기 소나기!',d:'상자가 젖으면 큰일이에요.',
    a:{l:'☔ 우비 사고 계속 배송',s:function(){ return '정산금 '+won(evBase()*0.4)+' · 45초 동안 자동 수익 ×2'; },cost:function(){ return evBase()*0.4; },f:function(){ buff('cps',2,45); return ['☔ 빗속의 프로','비 오는 날 할증! 45초 동안 자동 수익 ×2']; }},
    b:{l:'🏠 처마 밑에서 숨 고르기',s:function(){ return '무료 · 피크 게이지 +60%'; },f:function(){ addRush(0.6); return ['🏠 잠깐 휴식','숨을 고르니 피크 게이지가 차올랐어요']; }}},
  {ic:'🚧',t:'도로 공사로 길이 막혔어요',d:'오늘 안에 배송을 끝내야 해요.',
    a:{l:'🏃 지름길로 뛰기',s:function(){ return '55% 확률로 '+won(evBase()*3); },f:function(){ if(Math.random()<0.55){ var v=evBase()*3; earn(v); return ['🏃 지름길 대성공',won(v)+' 보너스!']; } return ['🧱 막다른 골목…','이번엔 꽝! 다음엔 운이 따를 거예요']; }},
    b:{l:'🚗 안전하게 돌아가기',s:function(){ return '확정 '+won(evBase()); },f:function(){ var v=evBase(); earn(v); return ['🚗 무사히 도착',won(v)+' 받았어요']; }}},
  {ic:'😠',t:'703호 고객님이 화가 났어요',d:'택배가 문 앞에 없다고 하세요.',
    a:{l:'🙇 정중히 사과하고 같이 찾기',s:function(){ return '70% 확률로 ⭐ 별점 +1'; },f:function(){ if(Math.random()<0.7){ S.star+=1; return ['🙇 오해가 풀렸어요','옆집 앞에 있었네요! ⭐ +1']; } return ['🚪 문이 쾅','고객님이 바쁘시대요. 그래도 잘 버텼어요']; }},
    b:{l:'📸 배송 사진 보여 드리기',s:function(){ return '20초 동안 터치 수익 ×4'; },f:function(){ buff('tap',4,20); return ['📸 증거 확실!','기분 좋게 해결! 20초 동안 터치 ×4']; }}},
  {ic:'🐕',t:'강아지가 졸졸 따라와요',d:'꼬리를 엄청 흔들고 있어요.',
    a:{l:'🦴 간식 나눠 주기',s:function(){ return '정산금 '+won(C().tap*20)+' · 40초 동안 콤보가 안 끊겨요'; },cost:function(){ return C().tap*20; },f:function(){ T.keepUntil=Date.now()+40000; return ['🐕 든든한 응원단','40초 동안 손을 떼도 콤보가 이어져요']; }},
    b:{l:'👋 살살 달래고 지나가기',s:function(){ return '지금 상자 바로 배송 완료'; },f:function(){ if(T.pc){ T.pc.got=T.pc.need; deliver(); } return ['👋 착한 강아지','덕분에 상자 하나를 바로 배송했어요']; }}},
  {ic:'🔍',t:'주인 없는 상자를 발견했어요',d:'송장이 반쯤 찢어져 있어요.',
    a:{l:'🔦 직접 주인 찾아 주기',s:function(){ return '50% 확률로 🎁 선물상자'; },f:function(){ if(Math.random()<0.5){ S.box+=1; return ['🎁 고맙다며 선물을!','선물상자를 하나 받았어요']; } var v=evBase()*1.5; earn(v); return ['🔦 주인을 찾았어요','사례금 '+won(v)]; }},
    b:{l:'📞 센터에 맡기기',s:function(){ return '확정 '+won(evBase()*0.8); },f:function(){ var v=evBase()*0.8; earn(v); return ['📞 깔끔한 처리',won(v)+' 받았어요']; }}},
  {ic:'🎤',t:'동네 방송국 인터뷰 요청!',d:'"친절한 택배 기사"로 소개하고 싶대요.',
    a:{l:'🎤 출연하기',s:function(){ return '⭐ 별점 +2'; },f:function(){ S.star+=2; return ['🎤 동네 스타 등극','⭐ +2 · 503호 할머니가 녹화했대요']; }},
    b:{l:'🙅 정중히 사양하기',s:function(){ return '60초 동안 자동 수익 ×2'; },f:function(){ buff('cps',2,60); return ['🙅 겸손한 기사님','직원들이 감동해서 60초 동안 자동 수익 ×2']; }}},
  {ic:'☕',t:'경비원 아저씨가 커피를 건네요',d:'"오늘도 고생 많아요!"',
    a:{l:'☕ 감사히 마시기',s:function(){ return '피크 타임 바로 시작'; },f:function(){ T.rush=0; startPeak(); return ['☕ 카페인 충전!','피크 타임 시작!']; }},
    b:{l:'🥤 포장해 가기',s:function(){ return '30초 동안 터치 수익 ×3'; },f:function(){ buff('tap',3,30); return ['🥤 이따 마실게요','30초 동안 터치 ×3']; }}},
  {ic:'📦',t:'대량 주문 의뢰가 들어왔어요',d:'분류만 빨리 해 주면 보너스를 준대요.',need:'rush',
    a:{l:'💪 받기',s:function(){ return '분류 러시 시작 · 보상 ×2'; },f:function(){ setTimeout(function(){ startRush(2); },350); return null; }},
    b:{l:'🙏 다음에 할게요',s:function(){ return '확정 '+won(evBase()*0.5); },f:function(){ var v=evBase()*0.5; earn(v); return ['🙏 다음 기회에','소개비 '+won(v)]; }}},
  {ic:'🛗',t:'엘리베이터가 고장 났어요',d:'배송지는 25층이에요.',
    a:{l:'🪜 계단으로 뛰어 올라가기',s:function(){ return '12초 동안 터치 수익 ×6'; },f:function(){ buff('tap',6,12); return ['🪜 허벅지가 불타요!','12초 동안 터치 ×6, 연타하세요!']; }},
    b:{l:'⏳ 수리 기다리며 쉬기',s:function(){ return '피크 게이지 +30% · '+won(C().cps*60); },f:function(){ var v=C().cps*60; earn(v); addRush(0.3); return ['⏳ 꿀 같은 휴식',won(v)+' · 피크 게이지 +30%']; }}},
  {ic:'😏',t:'도윤이 배송 내기를 걸어요',d:'"누가 더 빨리 끝내나 보자고."',
    a:{l:'🔥 내기 받기',s:function(){ return '60% 승리: ⭐ +2와 '+won(evBase()*2)+' · 패배: '+won(evBase()*0.5)+' 내기'; },f:function(){ if(Math.random()<0.6){ var v=evBase()*2; S.star+=2; earn(v); return ['🔥 내가 이겼다!','⭐ +2와 '+won(v)+' · 도윤이 분해해요']; } var l=Math.min(S.m,evBase()*0.5); S.m-=l; return ['😤 아깝게 졌어요',won(l)+'을 줬어요. 다음엔 꼭!']; }},
    b:{l:'🙄 신경 끄기',s:function(){ return '피크 게이지 +20%'; },f:function(){ addRush(0.2); return ['🙄 쿨하게 무시','도윤이 김샜어요']; }}}
];
function scheduleEv(){ T.evNext=Date.now()+(85+Math.random()*80)*1000; }
function spawnEv(){
  var b=$('#cgEv'); if(!b) return;
  var pool=EVENTS.filter(function(e){ return !e.need||has(e.need); });
  T.ev=pool[Math.floor(Math.random()*pool.length)];
  T.evUntil=Date.now()+14000;
  b.innerHTML=T.ev.ic+'<b>사건 발생!</b>';
  b.style.left=(55+Math.random()*25)+'%'; b.style.top=(16+Math.random()*30)+'%';
  b.hidden=false;
  if(!an(b,{scale:[0,1.2,1],rotate:[25,-6,0],duration:650,ease:'outBack'})) cssPop(b,'pop');
  sEvent(); vib(12);
}
function hideEv(){ var b=$('#cgEv'); if(b) b.hidden=true; T.evUntil=0; }
function openEv(){
  var e=T.ev; if(!e) return;
  hideEv();
  queueModal(function(){
    var ch=function(o,k){ var c=o.cost?o.cost():0, no=c>S.m; return '<button type="button" class="cg-ev-ch'+(no?' no':'')+'" data-cg="evc" data-i="'+k+'"><b>'+esc(o.l)+'</b><i>'+esc(o.s())+(no?' · 정산금이 모자라요':'')+'</i></button>'; };
    return '<div class="cg-evm"><div class="cg-mo-ic" id="cgEvIc">'+e.ic+'</div><small>구역 사건</small><h3>'+esc(e.t)+'</h3><p>'+esc(e.d)+'</p>'+
      '<div class="cg-ev-list">'+ch(e.a,'a')+ch(e.b,'b')+'</div></div>';
  },function(box){
    an(box.querySelector('#cgEvIc'),{rotate:[-20,15,-8,0],scale:[0.5,1.2,1],duration:800,ease:'outElastic(1,.6)'});
    if(LIB.motion&&!reduced()){ try{ LIB.motion.animate(box.querySelectorAll('.cg-ev-ch'),{opacity:[0,1],x:[-16,0]},{delay:LIB.motion.stagger?LIB.motion.stagger(0.08,{startDelay:0.15}):0,duration:0.3}); }catch(err){} }
  });
}
function chooseEv(k,btn){
  var e=T.ev; if(!e) return;
  var o=e[k], c=o.cost?o.cost():0;
  if(c>S.m){ shake(btn,6); sBad(); return; }
  S.m-=c;
  T.ev=null;
  var res=o.f();
  S.st.events++; msProg('ev',1); checkAch(); save(); touch(true); scheduleEv(); paintTop(true);
  if(!res){ closeModal(); return; }
  var box=$('#cgModalBox');
  if(box){
    box.innerHTML='<div class="cg-evm"><div class="cg-mo-ic" id="cgEvR">'+e.ic+'</div><small>결과</small><h3>'+esc(res[0])+'</h3><p>'+esc(res[1])+'</p><button type="button" class="cg-btn go" data-cg="close">좋아요</button></div>';
    mo(box,{scale:[0.94,1]},{type:'spring',stiffness:500,damping:22});
    an(box.querySelector('#cgEvR'),{scale:[1.4,1],rotate:[0,360],duration:700,ease:'outExpo'});
  }
  sWin();
}

/* ---------- 분류 러시 (20초 미니게임) ---------- */
var LANES=[{k:'A',n:'동쪽',c:'#ff5d6c'},{k:'B',n:'서쪽',c:'#4ea8ff'},{k:'C',n:'북쪽',c:'#3fd98e'}];
function rushLeft(){ return Math.max(0,RUSH_CD-(Date.now()-(S.rushAt||0))); }
function startRush(mult){
  if(T.rg||!has('rush')) return;
  var el=$('#cgRg'); if(!el) return;
  if(!mult&&rushLeft()>0) return;
  if(!mult) S.rushAt=Date.now();
  msProg('rush',1); save();
  T.rg={mult:mult||1,score:0,streak:0,best:0,end:0,on:false,cur:0,iv:0};
  el.innerHTML='<div class="cg-rg-top"><b>🎯 분류 러시'+(mult>1?' · 보상 ×'+mult:'')+'</b><span>점수 <em id="cgRgSc">0</em></span><button type="button" class="cg-x" data-cg="rgquit" aria-label="그만하기">✕</button></div>'+
    '<div class="cg-rg-time"><i id="cgRgT"></i></div><div class="cg-rg-msg" id="cgRgMsg">상자에 붙은 색과 글자를 보고 같은 레인을 눌러요</div>'+
    '<div class="cg-rg-belt"><div class="cg-rg-card" id="cgRgCard"></div><div class="cg-rg-cd" id="cgRgCd"></div></div>'+
    '<div class="cg-rg-lanes">'+LANES.map(function(l,i){ return '<button type="button" class="cg-rg-lane" data-cg="lane" data-i="'+i+'" style="--c:'+l.c+'"><b>'+l.k+'</b><i>'+l.n+'</i></button>'; }).join('')+'</div>';
  el.hidden=false;
  mo(el,{opacity:[0,1]},{duration:0.25});
  var cd=$('#cgRgCd'), n=3;
  var step=function(){
    if(!T.rg) return;
    if(n>0){ cd.textContent=n; sCount(false); if(!an(cd,{scale:[2.2,1],opacity:[0,1,0.9],duration:700,ease:'outExpo'})) cssPop(cd,'pop'); n--; setTimeout(step,750); return; }
    cd.textContent='시작!'; sCount(true); an(cd,{scale:[1.6,1],opacity:[1,0],duration:600,ease:'outQuad'});
    setTimeout(function(){ if(cd) cd.textContent=''; },600);
    var g=T.rg; g.on=true; g.end=Date.now()+20000; rgCard();
    g.iv=setInterval(rgTick,50);
  };
  step();
}
function rgTick(){
  var g=T.rg; if(!g||!g.on) return;
  var left=g.end-Date.now(), bar=$('#cgRgT');
  if(bar){ bar.style.transform='scaleX('+Math.max(0,Math.min(1,left/20000)).toFixed(3)+')'; bar.classList.toggle('low',left<5000); }
  if(left<=0) rgEnd();
}
function rgCard(){
  var g=T.rg, card=$('#cgRgCard'); if(!g||!card) return;
  var prev=g.cur; g.cur=Math.floor(Math.random()*3); if(g.score>3&&g.cur===prev&&Math.random()<0.5) g.cur=(g.cur+1)%3;
  var hard=g.score>=12, l=LANES[g.cur];
  card.className='cg-rg-card'+(hard?' hard':'');
  card.innerHTML='<span class="ic">📦</span><span class="tag" style="'+(hard?'':'background:'+l.c)+'">'+l.k+'</span><i>'+esc(addrOf(VEH[S.veh].sc))+'</i>';
  if(!mo(card,{y:[-60,0],opacity:[0,1],scale:[0.8,1]},{type:'spring',stiffness:600,damping:24})) cssPop(card,'pop');
}
function rgMsg(t,cls){ var m=$('#cgRgMsg'); if(!m) return; m.textContent=t; m.className='cg-rg-msg'+(cls?' '+cls:''); mo(m,{scale:[1.15,1]},{duration:0.2}); }
function rgPick(i,btn){
  var g=T.rg; if(!g||!g.on) return;
  var card=$('#cgRgCard');
  if(i===g.cur){
    g.score++; g.streak++; if(g.streak>g.best) g.best=g.streak;
    sOK(g.streak); vib(6);
    mo(btn,{scale:[0.9,1.05,1]},{duration:0.18});
    if(card&&LIB.anime&&!reduced()){
      var gh=card.cloneNode(true); gh.removeAttribute('id'); gh.classList.add('ghost'); card.parentNode.appendChild(gh);
      an(gh,{translateX:[0,(i-1)*120],translateY:[0,170],scale:[1,0.4],opacity:[1,0],duration:280,ease:'inQuad',onComplete:function(){ if(gh.parentNode) gh.parentNode.removeChild(gh); }});
    }
    if(g.streak%5===0){ g.end+=1000; rgMsg('연속 '+g.streak+'개! +1초','ok'); }
    else if(g.score===12) rgMsg('이제 색 힌트 없이 글자만 보고!','hard');
    rgCard();
  }else{
    g.streak=0; g.end-=2000; sBad(); vib([30,40,30]);
    shake(card,10); rgMsg('앗, 다른 레인이에요 · −2초','bad');
  }
  var sc=$('#cgRgSc'); if(sc){ sc.textContent=g.score; mo(sc,{scale:[1.4,1]},{duration:0.2}); }
}
function rgEnd(){
  var g=T.rg; if(!g) return;
  g.on=false; clearInterval(g.iv);
  var c=C(), base=Math.max(c.cps*6,c.tap*5,30), rw=base*g.score*(1+g.best/20)*g.mult;
  if(rw>0) earn(rw);
  var nb=g.score>S.st.rushBest; if(nb) S.st.rushBest=g.score;
  var bx=g.score>=25; if(bx) S.box+=1;
  checkAch(); save(); touch(true);
  var el=$('#cgRg'); if(!el) return;
  el.innerHTML='<div class="cg-rg-res"><div class="cg-mo-ic" id="cgRgIc">'+(g.score>=25?'🏆':(g.score>=12?'🥈':'📦'))+'</div><small>분류 러시 끝</small>'+
    '<h3><b id="cgRgPts">0</b>점</h3><p>최고 연속 '+g.best+'개'+(nb?' · <em>새 최고 기록!</em>':' · 최고 '+S.st.rushBest+'점')+'</p>'+
    '<div class="cg-rg-rw"><span>보상</span><b id="cgRgRw">0원</b>'+(bx?'<i>🎁 25점 넘김! 선물상자 +1</i>':'<i>25점을 넘기면 선물상자도 받아요</i>')+'</div>'+
    '<button type="button" class="cg-btn go" data-cg="rgdone">받기</button></div>';
  countUp($('#cgRgPts'),0,g.score,700,function(v){ return String(Math.round(v)); });
  countUp($('#cgRgRw'),0,rw,1100,won);
  an($('#cgRgIc'),{scale:[0,1.3,1],rotate:[-90,0],duration:900,ease:'outElastic(1,.6)'});
  if(g.score>=12) burst(el.getBoundingClientRect().width/2,140,16,['🎉','📦','✨','🪙']);
  sLevel();
}
function rgClose(){
  var g=T.rg; if(g){ clearInterval(g.iv); }
  T.rg=null;
  var el=$('#cgRg'); if(el){ el.hidden=true; el.innerHTML=''; }
  paintTop(true); paintQuick(true);
}

/* ---------- 선물상자 · 동료 카드 ---------- */
function rollCard(force){
  S.pity=(S.pity||0)+1;
  var r;
  if(force) r=force;
  else if(S.pity>=10) r=Math.random()<0.22?'L':'E';
  else { var x=Math.random()*100; r=x<RAR.L.w?'L':(x<RAR.L.w+RAR.E.w?'E':(x<RAR.L.w+RAR.E.w+RAR.R.w?'R':'C')); }
  if(r==='E'||r==='L') S.pity=0;
  var pool=CARDS.filter(function(c){ return c.r===r; }), c=pool[Math.floor(Math.random()*pool.length)];
  var before=S.col[c.id]||0;
  if(before>=5){ S.star+=3; } else S.col[c.id]=before+1;
  S.st.boxes++;
  return {c:c,isNew:!before,lv:Math.min(5,before+1),maxed:before>=5};
}
function openBox(){
  if(!S||S.box<1) return;
  S.box--;
  var res=rollCard(), c=res.c;
  calc(); checkAch(); save(); touch(true);
  queueModal(function(){
    return '<div class="cg-gacha r-'+c.r+'"><div class="cg-gb" id="cgGb">🎁</div>'+
      '<div class="cg-gcard" id="cgGc" hidden><span class="ic">'+c.ic+'</span><em class="rr">'+RAR[c.r].n+'</em><b>'+esc(c.n)+'</b>'+
      '<i>'+esc(cardTxt(c,res.lv))+'</i><u>'+(res.maxed?'이미 최대 레벨 · ⭐ +3으로 바꿨어요':(res.isNew?'NEW! 새 동료':'Lv.'+res.lv+'로 올랐어요'))+'</u></div>'+
      '<div class="cg-mo-row" id="cgGbtn" hidden>'+(S.box>0?'<button type="button" class="cg-btn" data-cg="boxagain">하나 더 ('+S.box+')</button>':'')+'<button type="button" class="cg-btn go" data-cg="close">좋아요</button></div></div>';
  },function(box){
    var gb=box.querySelector('#cgGb'), gc=box.querySelector('#cgGc'), bt=box.querySelector('#cgGbtn');
    sShake();
    var reveal=function(){
      gb.hidden=true; gc.hidden=false; bt.hidden=false;
      var w=box.getBoundingClientRect().width;
      burst(w/2,110,c.r==='L'?24:(c.r==='E'?16:9),c.r==='L'?['🌟','✨','👑','🎊']:['✨','⭐','🎉']);
      if(!an(gc,{rotateY:[90,0],scale:[0.6,1.08,1],duration:700,ease:'outBack'})) cssPop(gc,'pop');
      sReveal(c.r); vib(c.r==='L'?[40,60,40,60,80]:20);
      if(c.r==='L'||c.r==='E') an(box,{boxShadow:['0 0 0 0 rgba(255,207,74,0)','0 0 60px 10px rgba(255,207,74,.55)','0 30px 70px rgba(0,0,0,.6)'],duration:1400,ease:'outQuad'});
    };
    if(LIB.anime&&!reduced()){
      an(gb,{rotate:[0,-14,14,-18,18,-22,22,0],scale:[1,1.05,1.1,1.18],duration:900,ease:'inOutSine',onComplete:reveal});
    }else setTimeout(reveal,500);
  });
}
function cardTabHTML(){
  var h='<div class="cg-boxhd"><div><b>🎁 선물상자 '+S.box+'개</b><i>황금 상자 배송 · 미션 · 분류 러시 · 사건에서 얻어요<br>영웅 이상 확정까지 '+Math.max(1,10-(S.pity||0))+'번</i></div>'+
    '<button type="button" class="cg-btn'+(S.box?' go':'')+'" data-cg="box"'+(S.box?'':' aria-disabled="true"')+'>열기</button></div>';
  h+='<div class="cg-cards">';
  ['C','R','E','L'].forEach(function(r){
    CARDS.forEach(function(c){
      if(c.r!==r) return;
      var lv=cardLv(c.id);
      h+=lv?('<div class="cg-card r-'+c.r+'"><span>'+c.ic+'</span><b>'+esc(c.n)+'</b><em>'+RAR[c.r].n+' · Lv.'+lv+'</em><i>'+esc(cardTxt(c,lv))+'</i></div>')
        :('<div class="cg-card off r-'+c.r+'"><span>❔</span><b>???</b><em>'+RAR[c.r].n+'</em><i>아직 못 만났어요</i></div>');
    });
  });
  h+='</div><p class="cg-note">동료 '+cardsOwned()+'/'+CARDS.length+' · 같은 동료가 또 나오면 레벨이 올라요 (최대 5)</p>';
  return h;
}


/* ---------- 승진 ---------- */
function promote(r){
  if(!S||r<=S.story) return;
  /* Keep first story pending on saved story=-1. stEnd catches up later ranks. */
  if(S.story<0){ firstShiftStory(); return; }
  if(T.st||T.storyQ){ return; }
  var un=[], i;
  for(i=Math.max(0,S.story+1);i<=r;i++) un=un.concat(CAREER[i].un);
  T.pendUn=un; T.storyQ=true;
  storyModal(r);
  setTimeout(function(){ T.storyQ=false; },50);
}

/* ---------- 자산: 내 집 · 월세 · 가상 투자 ---------- */
function buyHome(){
  var nx=S.home+1; if(nx>=HOMES.length) return false;
  var h=HOMES[nx]; if(S.m<h.c) return false;
  S.m-=h.c; S.home=nx; S.st.buys++; msProg('buy',1);
  calc(); afterBuy('');
  banner('<b>'+h.ic+' '+esc(h.n)+'</b><i>'+esc(h.d)+' · 터치 수익 +25%</i>','veh',2200);
  var sc=$('#cgScene'); if(sc){ var r=sc.getBoundingClientRect(); burst(r.width/2,r.height/2,14,['🏠','🔑','✨','🎉']); }
  sLevel();
  return true;
}
function buyBd(i){
  var b=BLDG[i], lv=S.bd[i]||0, c=costAt(b.c0,b.g,lv);
  if(S.m<c) return false;
  S.m-=c; S.bd[i]=lv+1; S.st.buys++; msProg('buy',1);
  afterBuy(lv===0?(b.ic+' '+b.n+' 매입! 월세가 쌓여요'):'');
  return true;
}
function collectRent(){
  var v=S.rentAcc; if(!(v>=1)) return false;
  S.rentAcc=0; earn(v);
  floatText(ROOT.getBoundingClientRect().width/2,120,'월세 +'+fmt(v),'tip big');
  banner('<b>🏢 월세 '+won(v)+'</b><i>세입자분들이 꼬박꼬박 보내 주셨어요</i>','ach',1500);
  sCoin(); setTimeout(sCoin,90); vib(12);
  save(); touch(true); paintTop(true); paintQuick(true); T.listAt=0; renderList(true);
  return true;
}
function fundById(id){ for(var i=0;i<FUNDS.length;i++) if(FUNDS[i].id===id) return FUNDS[i]; return null; }
function seedHist(){
  FUNDS.forEach(function(f){
    if(T.hist[f.id]&&T.hist[f.id].length) return;
    var p=S.inv.p[f.id]||100, arr=[p], lp=Math.log(p);
    for(var i=0;i<29;i++){ lp-=f.vol*gauss()*0.8+f.dr; arr.unshift(Math.exp(lp)); }
    T.hist[f.id]=arr;
  });
}
function tickMarket(){
  var now=Date.now(); T.mkAt=now;
  seedHist();
  var iv=S.inv;
  if(!T.newsAt) T.newsAt=now+25000;
  if(now>T.newsAt){
    var nw=NEWS[Math.floor(Math.random()*NEWS.length)], f0=fundById(nw[0]);
    iv.mu[nw[0]]=(iv.mu[nw[0]]||0)+nw[1]*f0.vol*1.1;
    T.news=nw[2]; T.newsAt=now+(40+Math.random()*50)*1000;
    if(T.tab==='asset'||(iv.x[nw[0]]||0)>0) banner('<b>📰 속보</b><i>'+esc(nw[2])+'</i>','',2200);
  }
  FUNDS.forEach(function(f){
    var p=iv.p[f.id]||100, tr=iv.tr[f.id]||0, mu=iv.mu[f.id]||0;
    var lp=Math.log(p/100), dev=lp-tr;
    tr+=f.dr;
    lp=tr+dev*0.98+mu+f.vol*gauss();
    iv.mu[f.id]=Math.abs(mu)<1e-5?0:mu*0.8;
    iv.tr[f.id]=tr;
    iv.p[f.id]=Math.min(1e6,Math.max(3,100*Math.exp(lp)));
    var h=T.hist[f.id]; h.push(iv.p[f.id]); if(h.length>40) h.shift();
  });
}
function fundBuy(id,frac){
  var f=fundById(id); if(!f) return false;
  var amt=Math.floor(S.m*frac);
  if(amt<10) return false;
  var p=S.inv.p[id]||100;
  S.m-=amt; S.inv.x[id]=(S.inv.x[id]||0)+amt/p; S.inv.c[id]=(S.inv.c[id]||0)+amt;
  sBuy(); save(); touch(true); paintTop(true); T.listAt=0; renderList(true);
  toast(f.ic+' '+won(amt)+' 매수');
  return true;
}
function fundSell(id){
  var f=fundById(id), x=S.inv.x[id]||0; if(!f||!(x>0)) return false;
  var val=x*(S.inv.p[id]||100), c=S.inv.c[id]||0, pr=val-c;
  if(!Number.isFinite(val)||!Number.isFinite(pr)||val<0) return false;
  S.inv.x[id]=0; S.inv.c[id]=0;
  S.m+=val;
  S.st.invNet+=pr; S.st.invNetAt=Date.now();
  if(pr>=0){ banner('<b>📈 수익 실현 +'+won(pr)+'</b><i>'+esc(f.n)+' 전부 팔았어요</i>','ach',1800); sWin(); }
  else { banner('<b>📉 손절 '+won(-pr)+'</b><i>다음엔 더 좋은 타이밍이 올 거예요</i>','',1800); sBad(); }
  save(); touch(true); paintTop(true); T.listAt=0; renderList(true);
  return true;
}
function spark(arr){
  if(!arr||arr.length<2) return '';
  var mn=Math.min.apply(null,arr), mx=Math.max.apply(null,arr), w=96, h=30, d=mx-mn||1;
  var pts=arr.map(function(v,i){ return (i/(arr.length-1)*w).toFixed(1)+','+(h-2-(v-mn)/d*(h-4)).toFixed(1); }).join(' ');
  var up=arr[arr.length-1]>=arr[0];
  return '<svg class="cg-spark" viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" aria-hidden="true"><polyline points="'+pts+'" fill="none" stroke="'+(up?'#4fe0a5':'#ff6b7d')+'" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>';
}
function assetHTML(){
  var h='', i, c=C();
  var hm=HOMES[S.home], nx=HOMES[S.home+1];
  h+='<div class="cg-sec-hd"><b>🏠 내 집</b><i>집이 좋아질수록 터치 수익 +25% · 자리 비움 +1시간 · 월세 보관 +30분</i></div>';
  h+='<div class="cg-vcur home"><span class="ic">'+hm.ic+'</span><span><small>지금 사는 곳</small><b>'+esc(hm.n)+'</b><i>'+esc(hm.d)+(S.home?' · 터치 +'+(S.home*25)+'%':'')+'</i></span></div>';
  if(nx) h+=rowHTML({k:'home',ic:nx.ic,n:nx.n,d:esc(nx.d)+'<br>터치 +25% · 자리 비움 +1시간',can:S.m>=nx.c,act:'home',i:0,btn:won(nx.c)});
  else h+='<p class="cg-note">우주 최고의 집에 살고 있어요 🛸</p>';
  h+='<div class="cg-sec-hd"><b>🏢 월세 건물</b><i>건물을 사면 월세가 쌓여요. 보관함이 차기 전에 받아 주세요</i></div>';
  if(!has('bldg')) h+=rowHTML({k:'bl',ic:'🔒',n:'월세 건물',d:esc(lockTxt('bldg')),lock:true,btn:false});
  else{
    var cap=rentCap(), pct=cap>0?Math.min(1,S.rentAcc/cap):0;
    h+='<div class="cg-rent"><div><b>쌓인 월세 '+won(S.rentAcc)+'</b><i>초당 '+won(c.rent)+' · 보관함 '+Math.floor(pct*100)+'% (최대 '+hms(3600+1800*S.home)+')</i><u><s style="transform:scaleX('+pct.toFixed(3)+')"></s></u></div>'+
      '<button type="button" class="cg-btn'+(S.rentAcc>=1?' go':'')+'" data-cg="rent"'+(S.rentAcc>=1?'':' aria-disabled="true"')+'>받기</button></div>';
    for(i=0;i<BLDG.length;i++){
      var b=BLDG[i], lv=S.bd[i]||0;
      if(i>0&&(S.bd[i-1]||0)===0&&lv===0){ h+=rowHTML({k:'b'+i,ic:'🔒',n:'???',d:'앞 건물을 먼저 사면 열려요',lock:true,btn:false}); break; }
      var cost=costAt(b.c0,b.g,lv);
      h+=rowHTML({k:'b'+i,ic:b.ic,n:b.n,lv:lv?(lv+'채'):'',d:'1채당 초당 월세 +'+fmt(b.r*c.gm)+(lv?' · 지금 '+fmt(b.r*lv*c.gm)+'/초':''),can:S.m>=cost,act:'bd',i:i,btn:won(cost)});
    }
  }
  h+='<div class="cg-sec-hd"><b>📈 가상 투자</b><i>게임 속 가상 시장이에요. 실제 투자와 관계없어요</i></div>';
  if(!has('inv')) h+=rowHTML({k:'iv',ic:'🔒',n:'가상 투자',d:esc(lockTxt('inv')),lock:true,btn:false});
  else{
    seedHist();
    h+='<div class="cg-news">'+(T.news?esc(T.news):'📰 시장이 조용해요. 게임을 켜 둔 동안 가격이 움직여요')+'</div>';
    FUNDS.forEach(function(f){
      var p=S.inv.p[f.id]||100, x=S.inv.x[f.id]||0, cb=S.inv.c[f.id]||0, hs=T.hist[f.id]||[p];
      var prev=hs.length>1?hs[hs.length-2]:p, ch=(p/prev-1)*100;
      var val=x*p, pl=cb>0?(val/cb-1)*100:0;
      h+='<div class="cg-fund"><div class="cg-fund-top"><span class="ic">'+f.ic+'</span><span class="bd"><b>'+esc(f.n)+'</b><i>'+esc(f.d)+'</i></span>'+
        '<span class="pr"><b>'+p.toFixed(p<100?2:1)+'</b><i class="'+(ch>=0?'up':'dn')+'">'+(ch>=0?'▲':'▼')+Math.abs(ch).toFixed(2)+'%</i></span>'+spark(hs)+'</div>'+
        (x>0?'<div class="cg-hold">보유 '+won(val)+' · <em class="'+(pl>=0?'up':'dn')+'">'+(pl>=0?'+':'')+pl.toFixed(1)+'%</em></div>':'')+
        '<div class="cg-fund-bt"><button type="button" class="cg-q" data-cg="ivb" data-i="'+f.id+'" data-f="0.1">10%</button><button type="button" class="cg-q" data-cg="ivb" data-i="'+f.id+'" data-f="0.25">25%</button><button type="button" class="cg-q" data-cg="ivb" data-i="'+f.id+'" data-f="0.5">50%</button>'+
        '<button type="button" class="cg-q sell'+(x>0?' on':'')+'" data-cg="ivs" data-i="'+f.id+'"'+(x>0?'':' aria-disabled="true"')+'>전부 팔기</button></div></div>';
    });
    h+='<p class="cg-note">보유한 정산금의 몇 %를 넣을지 골라요. 매도 대금은 정산금에 반영되지만, 투자 손익은 배송 승진이나 새 출발에 반영되지 않아요. 새 출발하면 집·건물·투자도 처음으로 돌아가요.</p>';
  }
  return h;
}

/* ---------- 수습 교육 (처음 4단계) ---------- */
var COACH=[
  {t:'가운데 상자를 톡톡 눌러 첫 배송을 끝내 봐요!',sel:'#cgBox',done:function(){ return S.st.dels>=1; }},
  {t:'첫 배송 완료! 장비에서 🧤 목장갑을 사면 터치 수익이 올라요',sel:'[data-k="e0"] .cg-buy',tab:'eq',done:function(){ return (S.eq[0]||0)>=1; }},
  {t:'직원 탭에서 🧒 알바생을 뽑으면 쉬는 동안에도 벌어요',sel:'[data-k="h0"] .cg-buy',tab:'hp',need:'hire',wait:'300원을 벌면 신입 기사로 승진해요. 조금만 더 배송해요!',done:function(){ return (S.hp[0]||0)>=1; }},
  {t:'빠르게 연타해서 피크 게이지를 꽉 채워요 ⚡',sel:'#cgRushWrap',done:function(){ return S.st.peaks>=1; }}
];
function clearHl(){ $$('.cg-hl').forEach(function(e){ e.classList.remove('cg-hl'); }); }
function firstShiftStoryReady(){
  return !!(S&&S.story<0&&(S.tut>=COACH.length||((S.eq[0]||0)>=1&&S.st.dels>=1)));
}
function firstShiftStory(){
  if(!T.entered||!T.introDone||T.modalOpen||T.rg||T.st||T.storyQ||!firstShiftStoryReady()) return false;
  T.pendUn=[]; storyModal(0); return true;
}
function tutTick(){
  var co=$('#cgCoach'); if(!co) return;
  firstShiftStory();
  if(!S||S.tut>=COACH.length||!T.introDone||T.modalOpen||T.rg){ if(!co.hidden){ co.hidden=true; clearHl(); } if(S&&S.tut>=COACH.length) return; if(T.modalOpen||T.rg||!T.introDone) return; }
  var st=COACH[S.tut];
  if(st.done()){
    S.tut++; save(); sOK(S.tut+2); clearHl(); T.coachKey='';
    if(S.tut>=COACH.length){ co.hidden=true; tutReward(); }
    return;
  }
  var waiting=st.need&&!has(st.need), key=S.tut+(waiting?'w':'');
  var el=st.sel?$(st.sel):null;
  if(!waiting&&st.tab&&T.tab!==st.tab&&T.coachKey!==key){ T.tab=st.tab; renderTabs(); renderList(true); }
  el=st.sel?$(st.sel):null;
  if(st.tab&&(T.sheet!=='tab'||T.tab!==st.tab)) el=$('#cgTabs [data-tab="'+st.tab+'"]')||el;
  if(T.coachKey!==key){
    T.coachKey=key;
    co.innerHTML='<span class="who">👩</span><p><small>분류장 민지 · 수습 교육 '+(S.tut+1)+'/'+COACH.length+'</small>'+esc(waiting?st.wait:st.t)+'</p><button type="button" data-cg="tutskip" aria-label="교육 건너뛰기">건너뛰기</button>';
    co.hidden=false;
    if(!mo(co,{y:[30,0],opacity:[0,1]},{type:'spring',stiffness:420,damping:26})) cssPop(co,'pop');
    clearHl();
    T.coachScroll=(!waiting&&S.tut>0&&S.tut<3)?key:'';
  }
  /* 손을 멈췄을 때만 해당 버튼 쪽으로 화면을 옮겨요 (연타 중엔 화면이 움직이지 않게) */
  if(T.coachScroll===key&&el&&Date.now()-T.comboAt>1300){
    T.coachScroll='';
    var rr=el.getBoundingClientRect(), vh=window.innerHeight||700;
    if(rr.top<60||rr.bottom>vh-110){ try{ el.scrollIntoView({block:'center',behavior:reduced()?'auto':'smooth'}); }catch(e){} }
  }
  if(!waiting&&el&&!el.classList.contains('cg-hl')){ clearHl(); el.classList.add('cg-hl'); }
}
function tutReward(){
  S.box+=1; S.star+=3; save(); touch(true); renderTabs();
  queueModal('<div class="cg-mo-rank"><div class="cg-mo-badge" id="cgTutB">🎓</div><small>수습 교육 수료</small><h3>이제 진짜 기사님!</h3>'+
    '<p>수료 선물로 🎁 선물상자 1개와 ⭐ +3을 받았어요.<br>상자를 열면 함께할 동료가 나와요.</p>'+
    '<button type="button" class="cg-btn go" data-cg="tutbox">선물상자 열어 보기</button></div>',function(box){
    an(box.querySelector('#cgTutB'),{scale:[0,1.3,1],rotate:[-30,0],duration:900,ease:'outElastic(1,.6)'});
    burst(box.getBoundingClientRect().width/2,90,14,['🎓','🎉','✨']); sLevel();
  });
}

/* ---------- 설정 ---------- */
function settingsModal(){
  queueModal('<div class="cg-set"><div class="cg-mo-ic">⚙️</div><h3>소리 설정</h3>'+
    '<label class="cg-sw"><span>🎵 배경음악</span><input type="checkbox" data-set="bgm"'+(SND.bgm?' checked':'')+'><i></i></label>'+
    '<label class="cg-rng"><span>음악 크기</span><input type="range" min="0" max="100" step="5" data-set="bv" value="'+Math.round(SND.bv*100)+'"></label>'+
    '<label class="cg-sw"><span>🔔 효과음</span><input type="checkbox" data-set="sfx"'+(SND.sfx?' checked':'')+'><i></i></label>'+
    '<label class="cg-rng"><span>효과음 크기</span><input type="range" min="0" max="100" step="5" data-set="sv" value="'+Math.round(SND.sv*100)+'"></label>'+
    '<p>아이폰은 옆면 무음 스위치가 켜져 있으면 소리가 안 나요.<br>진동은 지원하는 기기에서만 울려요.</p>'+
    '<button type="button" class="cg-btn go" data-cg="close">닫기</button></div>');
}
function onSet(el){
  var k=el.getAttribute('data-set');
  if(k==='bgm'||k==='sfx') SND[k]=el.checked?1:0;
  else if(k==='bv'||k==='sv') SND[k]=Math.max(0,Math.min(1,(parseInt(el.value,10)||0)/100));
  sndSave(); auUnlock(); auApply();
  if(k==='bgm'){ if(SND.bgm&&T.on) bgmStart(); else bgmStop(); }
  if(k==='sfx'&&SND.sfx) sCoin();
  if(k==='sv') sClick();
  var sb=$('[data-cg="set"]'); if(sb) sb.textContent=(SND.sfx||SND.bgm)?'⚙️':'🔇';
}

/* ---------- 빠른 줄 · 다음 목표 · 탭 ---------- */
function paintQuick(force){
  var el=$('#cgQuick'); if(!el||T.sheet!=='ms') return;
  var now=Date.now(); if(!force&&now-T.qAt<450) return; T.qAt=now;
  var h=quickChip();
  if(has('rush')){ var l=rushLeft(); h+='<button type="button" class="cg-chip'+(l?'':' hot')+'" data-cg="rush">🎯 '+(l?'러시 '+Math.floor(l/60000)+':'+('0'+Math.floor(l%60000/1000)).slice(-2):'러시 준비!')+'</button>'; }
  if(S.box>0) h+='<button type="button" class="cg-chip hot" data-cg="gobox">🎁 상자 '+S.box+'</button>';
  if(has('bldg')&&S.rentAcc>=1){ var full=S.rentAcc>=rentCap()*0.999; h+='<button type="button" class="cg-chip'+(full?' hot':'')+'" data-cg="rent">🏢 '+fmt(S.rentAcc)+(full?' 가득!':'')+'</button>'; }
  if(has('inv')){ var tv=0,tc=0; FUNDS.forEach(function(f){ tv+=(S.inv.x[f.id]||0)*(S.inv.p[f.id]||100); tc+=S.inv.c[f.id]||0; }); if(tc>0){ var pl=(tv/tc-1)*100; h+='<button type="button" class="cg-chip" data-cg="goinv">📈 '+(pl>=0?'+':'')+pl.toFixed(1)+'%</button>'; } }
  if(h!==T.qH){ T.qH=h; el.innerHTML=h; el.hidden=!h; }
}
function paintProgress(el,value){
  if(!el) return;
  var tx='scaleX('+String(Number(value.toFixed(3)))+')';
  if(el.style.transform!==tx) el.style.transform=tx;
}
function paintGoal(){
  legacyPaint();
  var el=$('#cgGoal'); if(!el) return;
  var t='', p=0, act='';
  if(!S.rb&&has('hire')&&(S.hp[2]||0)>0&&!(S.hp[3]||0)&&S.veh>0){
    var hc=hpCost(3,0,1); p=S.m/hc; act='hp';
    t=p>=1?'✅ 베테랑 기사를 처음 고용할 수 있어요':'🎯 첫 베테랑 기사까지 '+won(Math.ceil(hc-S.m));
  }else if(!has('veh')){
    var r=careerOf(S.st.earnAll), nx=CAREER[r+1];
    if(nx){ t='목표: '+nx.n+'까지 '+won(Math.max(0,Math.ceil(nx.t-S.st.earnAll))); p=(S.st.earnAll-CAREER[r].t)/(nx.t-CAREER[r].t); act='rec'; }
  }else if(S.veh<VEH.length-1){
    var v=VEH[S.veh+1]; t='🎯 '+v.ic+' '+v.n+'까지 '+won(Math.max(0,Math.ceil(v.c-S.m)))+' 더'; p=S.m/v.c; act='veh';
    if(p>=1) t='✅ '+v.ic+' '+v.n+' 살 수 있어요! 눌러서 차량 탭으로';
  }else if(canRebirth()){ t='🌅 새 출발로 명성 +'+fameGain()+' 받을 수 있어요'; p=1; act='rec'; }
  if(!t){ t='성장 기록 보기'; act='rec'; }
  if(el.getAttribute('data-go')!==act) el.setAttribute('data-go',act);
  var tx=el.querySelector('.goal-text'), bar=el.querySelector('.goal-fill');
  if(tx&&tx.textContent!==t) tx.textContent=t;
  paintProgress(bar,Math.max(0,Math.min(1,p)));
  if(el.classList.contains('ready')!==(p>=1)) el.classList.toggle('ready',p>=1);
}
var TABS=[['eq','🧤','장비',''],['hp','🧑','직원','hire'],['veh','🚚','차량','veh'],['asset','🏠','자산','home'],['card','🃏','동료','card'],['shop','⭐','상점',''],['rec','🏆','기록','']];
function renderTabs(){
  var el=$('#cgTabs'); if(!el||!S) return;
  var h='', mc=0;
  if(S.day&&Array.isArray(S.day.ms)) S.day.ms.forEach(function(m){ if(m&&!m.c&&m.p>=m.goal) mc++; });
  h+='<button type="button" class="cg-tab msb'+(T.sheet==='ms'?' on':'')+'" data-cg="sheet" data-k="ms"><span class="tg">'+AR_TAB.ms()+'</span><span class="tl">미션</span>'+(mc?'<em>'+mc+'</em>':'')+'</button>';
  TABS.forEach(function(t){
    var lk=t[3]&&!has(t[3]), on=T.tab===t[0]&&T.sheet==='tab';
    h+='<button type="button" class="cg-tab'+(on?' on':'')+(lk?' lk':'')+'" data-tab="'+t[0]+'" role="tab" aria-selected="'+(on?'true':'false')+'"><span class="tg">'+(lk?AR_TAB.lock():AR_TAB[t[0]]())+'</span><span class="tl">'+t[2]+'</span>'+(t[0]==='card'&&S.box>0?'<em>'+S.box+'</em>':'')+'</button>';
  });
  if(T.tabH!==h||!el.firstChild){ T.tabH=h; el.innerHTML=h; }
}
function updateModal(){
  queueModal('<div class="cg-mo-rank"><div class="cg-mo-badge" id="cgUpB">🎁</div><small>대규모 업데이트</small><h3>택배기사 키우기 2판</h3>'+
    '<p class="cg-up">⛶ 게임을 열면 화면을 꽉 채워요<br>📖 수습 기사부터 회사 대표까지 승진 이야기<br>📦 택배 종류 · 콤보 · 황금 선물상자<br>🎯 분류 러시 · 🎲 구역 사건<br>🃏 동료 카드 16종<br>🏠 내 집 · 🏢 월세 건물 · 📈 가상 투자<br>🎵 새 배경음악과 효과음</p>'+
    '<p>그동안 열심히 배송해 주셔서 🎁 선물상자 2개를 드려요.</p>'+
    '<button type="button" class="cg-btn go" data-cg="close">좋아요</button></div>',function(box){
    an(box.querySelector('#cgUpB'),{scale:[0,1.3,1],rotate:[-20,10,0],duration:900,ease:'outElastic(1,.6)'});
    burst(box.getBoundingClientRect().width/2,90,14,['🎁','✨','🎉','📦']);
    sLevel();
  });
}

/* 총 자산 = 현금 + 내 집 값 + 건물 매입가 + 투자 평가액 (순위표 🚚 탭에 이 숫자 하나만 올라가요) */
function worth(){
  if(!S) return 0;
  var v=Math.max(0,S.m||0), i, l;
  for(i=1;i<=S.home&&i<HOMES.length;i++) v+=HOMES[i].c||0;
  for(i=0;i<BLDG.length;i++){ var lv=S.bd[i]||0; for(l=0;l<lv&&l<400;l++) v+=costAt(BLDG[i].c0,BLDG[i].g,l); }
  FUNDS.forEach(function(f){ v+=(S.inv.x[f.id]||0)*(S.inv.p[f.id]||100); });
  return isFinite(v)?Math.floor(v):0;
}
function save(){
  if(!S) return;
  S.at=Date.now();
  try{ S.worth=worth(); }catch(e){}
  try{ localStorage.setItem(KEY,JSON.stringify(S)); }catch(e){}
  T.saveAt=Date.now();
}

/* ---------- 한 화면 게임 레이아웃: 배경은 배송 장면, 위·아래는 얇은 정보줄, 나머지는 아래에서 올라오는 시트 ---------- */
function sheetTitle(k){
  if(k==='ms') return '📋 오늘의 미션';
  for(var i=0;i<TABS.length;i++) if(TABS[i][0]===T.tab) return TABS[i][1]+' '+TABS[i][2];
  return '';
}
function sheetOpen(k,quiet){
  var s=$('#cgSheet'), b=$('#cgShBg'); if(!s) return;
  s.classList.remove('dock');
  var was=!s.hidden;
  T.sheet=k; s.setAttribute('data-k',k);
  var tt=$('#cgShT'); if(tt) tt.textContent=sheetTitle(k);
  s.hidden=false; if(b) b.hidden=false;
  renderTabs(); if(k==='tab') renderList(true); else { paintMs(); paintQuick(true); }
  var bd=$('#cgShBd'); if(bd&&!was) bd.scrollTop=0;
  if(!was){ if(!mo(s,{y:['100%','0%']},{type:'spring',stiffness:420,damping:36})) cssPop(s,'up'); if(b) mo(b,{opacity:[0,1]},{duration:0.2}); }
  sClick();
}
function sheetClose(){
  var s=$('#cgSheet'), b=$('#cgShBg');
  if(!s||s.hidden){ T.sheet=null; return; }
  T.sheet=null; renderTabs();
  var done=function(){ if(!T.sheet){ s.hidden=true; if(b) b.hidden=true; } };
  if(LIB.motion&&!reduced()){ try{ LIB.motion.animate(s,{y:['0%','100%']},{duration:0.22,ease:'easeIn'}).then(done,done); }catch(e){ done(); } }
  else done();
}
function bindImmLayout(){
  if(T.layObs||typeof ResizeObserver!=='function') return;
  var obs;
  try{
    obs=new ResizeObserver(function(){
      if(!T.imm||T.layFrame) return;
      T.layFrame=requestAnimationFrame(function(){ T.layFrame=0; layoutImm(); });
    });
    [ROOT,$('.cg-bar'),$('#cgHud'),$('#cgQuick'),$('#cgRushWrap'),$('#cgTabs'),$('#cgSheet')].forEach(function(e){ if(e) obs.observe(e); });
    T.layObs=obs;
  }catch(e){ if(obs) obs.disconnect(); }
}
function layoutImm(){
  if(!T.imm||!ROOT) return;
  var r=ROOT.getBoundingClientRect(), hud=$('#cgHud'), tb=(hud&&hud.offsetParent)?hud:$('.cg-money');
  var ht=tb?Math.round(tb.getBoundingClientRect().bottom-r.top):160, tabs=$('#cgTabs');
  var tbh=tabs?Math.round(r.bottom-tabs.getBoundingClientRect().top):60;
  var hb=Math.max(tbh+48,Math.round(r.height*0.23));
  if(T.layHt!==ht){ T.layHt=ht; ROOT.style.setProperty('--ht',ht+'px'); }
  if(T.layHb!==hb){ T.layHb=hb; ROOT.style.setProperty('--hb',hb+'px'); }

  if(T.layTb!==tbh){ T.layTb=tbh; ROOT.style.setProperty('--tbh',tbh+'px'); }
}


/* ---------- 출석체크: 28칸 출석부 · 7일마다 보상이 커지고 다 채우면 개근 보상 ----------
   빠진 날이 있어도 칸은 지워지지 않아요. 출석한 날만 한 칸씩 채워져요 (초기화 없이 멈춤). */
function attToday(){ return !!(S&&S.att&&S.att.last===kstDay()); }
function attCash(m){ var c=C(); return Math.max(c.cps*60*m,c.tap*30*m,300*m); }
function attReward(d){ /* d: 1~28 */
  var wk=Math.ceil(d/7), last=d%7===0;
  if(d===28) return {star:15,box:3,card:'L',mo:1,big:1,txt:'전설 동료 확정 · 🎁×3 · ⭐+15 · 개근왕 칭호(모든 수익 +5%)'};
  if(last) return {star:[3,5,8][wk-1],box:[1,2,2][wk-1],card:wk===3?'E':'',cash:wk>1?attCash(wk*10):0,big:1,
    txt:(wk===3?'영웅 동료 확정 · ':'')+'🎁×'+[1,2,2][wk-1]+' · ⭐+'+[3,5,8][wk-1]+(wk>1?' · 보너스 정산금':'')};
  return {star:wk,cash:wk>1?attCash(wk*5):0,txt:'⭐+'+wk+(wk>1?' · 보너스 정산금':'')};
}
function attIcon(d){ if(d===28) return '👑'; if(d%7===0) return d===21?'💜':'🎁'; return ['','⭐','💵','💰','💎'][Math.ceil(d/7)]; }
function attendModal(){
  var done=attToday(), n=S.att.n, today=done?n:n+1;
  queueModal(function(){
    var h='', d;
    for(var w=1;w<=4;w++){
      h+='<div class="cg-attw"><span class="wl">'+w+'주차</span>';
      for(var k=1;k<=7;k++){
        d=(w-1)*7+k;
        var got=d<=n||(done&&d===today), now=!done&&d===today, big=d%7===0;
        h+='<span class="cg-attc'+(got?' got':'')+(now?' now':'')+(big?' big':'')+(d===28?' last':'')+'" data-d="'+d+'"><b>'+d+'</b><i>'+(got?'✅':attIcon(d))+'</i></span>';
      }
      h+='</div>';
    }
    var rw=attReward(Math.min(28,today));
    return '<div class="cg-attm"><div class="cg-attm-hd"><small>출석체크 · '+(S.att.mo?'개근 '+S.att.mo+'회 · ':'')+'연속 '+(S.day?S.day.streak:1)+'일</small><h3>'+(done?'오늘 출석 완료!':today+'일째 출석')+'</h3></div>'+
      '<div class="cg-attb-grid" id="cgAttGrid">'+h+'</div>'+
      '<p>'+(done?'내일 '+(n+1>28?1:n+1)+'일째 보상: '+esc(attReward(Math.min(28,n+1)).txt):'오늘 보상: <b>'+esc(rw.txt)+'</b>')+
      '<br><em>7일마다 보상이 커지고, 28칸을 다 채우면 개근 보상! 빠진 날이 있어도 칸은 그대로예요.</em></p>'+
      '<button type="button" class="cg-btn go" data-cg="'+(done?'attdone':'att')+'">'+(done?'닫기':'출석 도장 찍기')+'</button></div>';
  },function(box){
    var cs=box.querySelectorAll('.cg-attc');
    if(LIB.anime) an(cs,{scale:[0.6,1],opacity:[0,1],delay:stg(18),duration:380,ease:'outBack'});
  });
}
function attClaim(btn){
  if(attToday()){ closeModal(); return; }
  var d=S.att.n+1, rw=attReward(d), card=null;
  S.att.last=kstDay();
  if(S.day) S.day.att=1;
  S.star+=rw.star||0; S.box+=rw.box||0;
  if(rw.cash) earn(rw.cash);
  if(rw.card) card=rollCard(rw.card);
  if(d>=28){ S.att.mo+=1; S.att.n=0; } else S.att.n=d;
  calc(); checkAch(); save(); touch(true);
  var cell=$('#cgAttGrid .cg-attc[data-d="'+d+'"]');
  if(cell){
    cell.classList.remove('now'); cell.classList.add('got');
    var ii=cell.querySelector('i'); if(ii) ii.textContent='✅';
    var stamp=document.createElement('em'); stamp.className='cg-stamp'; stamp.textContent='출석'; cell.appendChild(stamp);
    if(!an(stamp,{scale:[3,1],opacity:[0,1],rotate:[-30,-12],duration:520,ease:'outExpo'})) cssPop(stamp,'pop');
  }
  sShake(); setTimeout(function(){ rw.big?sLevel():sWin(); vib(rw.big?[30,50,30]:20); },380);
  var box=$('#cgModalBox');
  setTimeout(function(){
    if(!box) return;
    var w=box.getBoundingClientRect().width;
    burst(w/2,150,rw.big?22:10,d===28?['👑','🌟','🎊','✨']:['⭐','✨','💵','🎉']);
    var p=box.querySelector('p'), b=box.querySelector('.cg-btn');
    if(p) p.innerHTML='<b class="cg-attgot">'+(d===28?'🏆 한 달 개근 달성!':d+'일째 출석 완료!')+'</b><br>'+esc(rw.txt)+(rw.cash?'<br>정산금 +'+won(rw.cash):'')+
      (card?'<br>'+card.c.ic+' '+esc(card.c.n)+' ('+RAR[card.c.r].n+')'+(card.maxed?' · ⭐+3으로 바뀜':(card.isNew?' NEW!':' Lv.'+card.lv)):'')+
      (d===28?'<br><em>개근왕 칭호를 받았어요. 출석부가 새로 시작돼요.</em>':'');
    if(b){ b.textContent='좋아요'; b.setAttribute('data-cg','attdone'); }
    var h3=box.querySelector('h3'); if(h3){ h3.textContent='오늘 출석 완료!'; mo(h3,{scale:[1.25,1]},{type:'spring',stiffness:500,damping:18}); }
    if(d===28) an(box,{boxShadow:['0 0 0 0 rgba(255,207,74,0)','0 0 70px 14px rgba(255,207,74,.6)','0 30px 70px rgba(0,0,0,.6)'],duration:1600,ease:'outQuad'});
  },420);
  paintTop(true); renderTabs();
}


/* ---------- 택배기사 캐릭터: 누를 때마다 다른 행동 · 승진하면 옷이 바뀌어요 · 피크 타임엔 불꽃 질주 ---------- */
var OUTFIT=[
  {u:'#7d8590',h:'',a:'',tie:''},             /* 수습: 늘어난 회색 후드 */
  {u:'#3fae6a',h:'#2c7d4b',a:'',tie:''},      /* 신입: 초록 조끼와 모자 */
  {u:'#2f7de1',h:'#1d4f9a',a:'',tie:''},      /* 정식: 파란 유니폼 */
  {u:'#1f3d7a',h:'#14295a',a:'⭐',tie:''},     /* 베테랑: 별 배지 */
  {u:'#1f3d7a',h:'#14295a',a:'🎧',tie:''},     /* 팀장: 헤드셋 */
  {u:'#f2f4f7',h:'',a:'',tie:'#d23b3b'},      /* 소장: 셔츠와 넥타이 */
  {u:'#5b6472',h:'',a:'',tie:'#2f7de1'},      /* 지점장: 회색 정장 */
  {u:'#22252c',h:'',a:'🕶️',tie:'#8a1c1c'},    /* 본부장: 검은 정장 */
  {u:'#15171c',h:'',a:'🕶️',tie:'#e5b53a'},    /* 대표: 금색 넥타이 */
  {u:'#f3efe3',h:'',a:'👑',tie:'#e5b53a'},     /* 회장: 흰 정장과 왕관 */
  {u:'#e8eef7',h:'',a:'',tie:'',sp:1}          /* 우주 물류 대표: 우주복 */
];
var MAN_LINES=[
  ['라면 값은 벌자!','오늘도 무사 배송!','계단… 또 계단…','엘리베이터 고장이래요','콤보 가자!','언젠가 내 차를 살 거야'],
  ['오늘 물량 실화?','반장님 보고 계세요?','좋았어, 한 상자 더!','손이 빨라졌어!','배송 완료 문자 발송!'],
  ['내 구역은 내가 지킨다','팀원들 밥은 내가 쏜다','오늘도 지각 0건!','콜 들어왔다!'],
  ['회의는 배송 끝나고!','이번 분기 신기록 가자','본사에서 연락 왔어요','투자 보고서 볼 시간…'],
  ['헬기 대기시켜 주세요','오늘 점심은 우주에서','택배 왕국의 아침이 밝았다','창업 첫날이 생각나네']
];
var REACT=[
  {ic:'🐕',t:'멍멍!'},{ic:'🐈',t:'냐옹~'},{ic:'👵',t:'고마워요 기사님~'},{ic:'👦',t:'택배 왔다!'},
  {ic:'🧑‍💼',t:'수고하십니다!'},{ic:'🐥',t:'삐약'},{ic:'👩',t:'문 앞에 두세요~'},{ic:'🕊️',t:'구구'}
];
T.manBusy=0; T.manLast=''; T.manTalkN=0; T.reactAt=0; T.manRk=-1; T.fevAt=0;
function manHTML(){
  return '<div class="cg-man" id="cgMan" aria-hidden="true">'+lkManInner()+'</div>';
}
function manDress(force){
  var m=$('#cgMan'); if(!m||!S) return;
  var rk=careerOf(S.st.earnAll); if(!force&&rk===T.manRk) return;
  var up=T.manRk>=0&&rk>T.manRk; T.manRk=rk;
  lkApply(m,rk);
  if(up){ if(!an(m,{scale:[1,1.5,1],rotate:[0,360],duration:900,ease:'outBack'})) cssPop(m,'mn-spin'); manSay('새 옷 어때요?',1); lkPromo(rk); lkDirty(); }
}
function manPos(){
  var sc=$('#cgScene'), m=$('#cgMan'); if(!sc||!m) return null;
  var r=sc.getBoundingClientRect(), q=m.getBoundingClientRect();
  return {w:r.width,h:r.height,x:q.left-r.left+q.width/2,y:q.top-r.top,b:q.bottom-r.top,mw:q.width,mh:q.height};
}
function prop(txt,x,y,cls,anim,ms){
  var fx=$('#cgFx'); if(!fx) return null;
  var e=document.createElement('i'); e.className='cg-prop '+(cls||''); e.textContent=txt;
  e.style.left=x+'px'; e.style.top=y+'px'; fx.appendChild(e);
  if(!anim||!an(e,anim)) e.classList.add('css');
  setTimeout(function(){ if(e.parentNode) e.parentNode.removeChild(e); },ms||900);
  return e;
}
function limb(sel,props){ var el=$('#cgMan '+sel); if(el) an(el,props); }
function manSay(txt,force){
  var p=manPos(); if(!p) return;
  var old=$('#cgFx .cg-say'); if(old&&!force) return; if(old&&old.parentNode) old.parentNode.removeChild(old);
  var e=prop(txt,Math.min(p.w-70,Math.max(70,p.x)),p.y-14,'cg-say',{scale:[0.4,1],opacity:[0,1],translateY:[8,0],duration:320,ease:'outBack'},1900);
  if(e) setTimeout(function(){ an(e,{opacity:[1,0],translateY:[0,-8],duration:300,ease:'inQuad'}); },1500);
  sTalk(); setTimeout(sTalk,70);
}
var MAN_ACTS={
  toss:function(p){
    limb('.mn-ar.r',{rotate:[0,-150,0],duration:420,ease:'outQuad'});
    limb('.mn-b',{rotate:[0,-8,0],duration:420});
    prop(['📦','📦','📮','🎁'][Math.floor(Math.random()*4)],p.x+8,p.y+14,'pr-s',{translateX:[0,p.w-p.x+30],translateY:[0,-60,10],rotate:[0,300],duration:560,ease:'inQuad'},620);
    prop('슝!',p.x+30,p.y-4,'pr-t',{translateY:[0,-16],opacity:[1,0],duration:600},640);
  },
  scan:function(p){
    limb('.mn-ar.r',{rotate:[0,-80,-80,0],duration:520});
    var e=prop('📟',p.x+18,p.y+18,'pr-s pr-scan',{scale:[0.5,1],duration:200,ease:'outBack'},560);
    prop('삑!',p.x+26,p.y-6,'pr-t',{translateY:[0,-18],opacity:[1,0],duration:520},560);
    tone(1760,0.06,{w:'square',v:0.04}); tone(2200,0.05,{w:'square',v:0.03,at:0.07});
  },
  bell:function(p){
    limb('.mn-ar.r',{rotate:[0,-100,-70,-100,0],duration:560});
    prop('🔔',p.x+22,p.y-2,'pr-s',{rotate:[-25,25,-20,15,0],scale:[0.6,1.1,1],duration:560},620);
    prop('딩동!',p.x+34,p.y-18,'pr-t',{translateY:[0,-14],opacity:[1,0],duration:700},720);
    tone(1318,0.18,{w:'sine',v:0.07}); tone(1046,0.26,{w:'sine',v:0.07,at:0.16});
    if(Math.random()<0.6){ var c=prop(['🙋','🙋‍♂️','🧑','👩‍🦱'][Math.floor(Math.random()*4)],p.w-26,p.b-48,'pr-c',{translateX:[30,0],opacity:[0,1],duration:300,ease:'outQuad'},1300); if(c) setTimeout(function(){ an(c,{translateX:[0,30],opacity:[1,0],duration:300}); },950); }
  },
  stack:function(p){
    limb('.mn-ar.l',{rotate:[0,-60,0],duration:420}); limb('.mn-ar.r',{rotate:[0,-60,0],duration:420});
    for(var i=0;i<3;i++) prop('📦',p.x-34,p.b-18-i*15,'pr-m',{translateY:[-40,0],opacity:[0,1],delay:i*90,duration:300,ease:'outBounce'},820);
  },
  sweat:function(p){
    limb('.mn-ar.l',{rotate:[0,-150,-130,-150,0],duration:560});
    prop('💦',p.x-10,p.y+2,'pr-m',{translateY:[0,22],translateX:[0,-10],opacity:[1,0],duration:620},640);
    prop('후~',p.x-26,p.y-6,'pr-t',{translateY:[0,-12],opacity:[1,0],duration:620},640);
  },
  thumb:function(p){
    limb('.mn-ar.r',{rotate:[0,-120,-120,0],duration:600});
    prop('👍',p.x+18,p.y+2,'pr-s',{scale:[0,1.3,1],duration:380,ease:'outBack'},600);
  },
  jump:function(p){
    limb('.mn-b',{translateY:[0,-34,0],rotate:[0,-12,0],duration:520,ease:'outQuad'});
    limb('.mn-lg.l',{rotate:[0,-40,0],duration:520}); limb('.mn-lg.r',{rotate:[0,40,0],duration:520});
    prop('💨',p.x-6,p.b-14,'pr-m',{translateX:[0,-18],opacity:[1,0],scale:[0.6,1.2],duration:500},520);
  },
  photo:function(p){
    limb('.mn-ar.r',{rotate:[0,-90,-90,0],duration:560}); limb('.mn-ar.l',{rotate:[0,-70,-70,0],duration:560});
    prop('📸',p.x+16,p.y+10,'pr-s',{scale:[0.5,1],duration:200},560);
    prop('',p.x+30,p.y+14,'pr-flash',{scale:[0,4],opacity:[0.95,0],duration:380,ease:'outQuad'},420);
    prop('찰칵',p.x+30,p.y-10,'pr-t',{translateY:[0,-14],opacity:[1,0],duration:560},600);
    noise(0.05,{v:0.06});
  },
  run:function(p){
    limb('.mn-lg.l',{rotate:[0,35,-35,35,0],duration:420}); limb('.mn-lg.r',{rotate:[0,-35,35,-35,0],duration:420});
    limb('.mn-b',{translateX:[0,10,-6,0],duration:420});
    for(var i=0;i<3;i++) prop('💨',p.x-20-i*10,p.b-12,'pr-m',{translateX:[0,-24],opacity:[0.9,0],delay:i*70,duration:380},560);
  },
  sign:function(p){
    limb('.mn-ar.r',{rotate:[0,-50,-40,-55,0],duration:560});
    prop('📝',p.x+18,p.y+18,'pr-s',{rotate:[0,-10,10,0],duration:520},600);
    prop('사인 완료',p.x+30,p.y-8,'pr-t',{translateY:[0,-14],opacity:[1,0],duration:640},680);
  }
};
var MAN_KEYS=['toss','scan','bell','stack','sweat','thumb','jump','photo','run','sign'];
function manAct(kind,force){
  var m=$('#cgMan'); if(!m||reduced()) return;
  var move=m.parentNode&&m.parentNode.getAttribute('data-pet-move');
  if(move==='peak'||move==='rainbow') return;
  var now=Date.now();
  if(!force&&now<T.manBusy){ cssPop(m,'mn-tap'); return; }
  if(!LIB.anime){ cssPop(m,'mn-tap'); return; }
  var p=manPos(); if(!p) return;
  if(!kind){ var k; do{ k=MAN_KEYS[Math.floor(Math.random()*MAN_KEYS.length)]; }while(k===T.manLast); kind=k; }
  T.manLast=kind; T.manBusy=now+(peakOn()?260:520);
  try{ MAN_ACTS[kind](p); }catch(e){}
  if(++T.manTalkN>=18+Math.floor(Math.random()*14)){ T.manTalkN=0; var L=MAN_LINES[Math.min(4,Math.floor(careerOf(S.st.earnAll)/2))]; manSay(L[Math.floor(Math.random()*L.length)]); }
  if(now-T.reactAt>7000&&Math.random()<0.09) manReact(p);
}
function manReact(p){
  T.reactAt=Date.now();
  var r=REACT[Math.floor(Math.random()*REACT.length)];
  var e=prop(r.ic,p.w+10,p.b-40,'pr-c',{translateX:[0,-(p.w-p.x)+30],duration:900,ease:'outQuad'},2600);
  if(!e) return;
  setTimeout(function(){
    var q=manPos(); if(!q) return;
    var b=prop(r.t,q.x+56,q.y-12,'cg-say sm',{scale:[0.4,1],opacity:[0,1],duration:260,ease:'outBack'},1400);
    if(r.ic==='🐕') { tone(330,0.08,{w:'sawtooth',v:0.05,to:220}); tone(330,0.08,{w:'sawtooth',v:0.05,to:220,at:0.14}); }
    else sTalk();
    an(e,{translateX:[-(p.w-p.x)+30,40],opacity:[1,0],delay:900,duration:700,ease:'inQuad'});
  },900);
}
/* 피크 타임: 화면이 금빛으로 빛나고 주기적으로 꽃가루가 터져요 */
function manTick(now){
  if(!peakOn()||reduced()) return;
  if(now-T.fevAt<900) return; T.fevAt=now;
  var sc=$('#cgScene'); if(!sc) return; var r=sc.getBoundingClientRect();
  burst(r.width*(0.2+Math.random()*0.6),r.height*(0.15+Math.random()*0.3),7,['🎊','✨','🔥','💛','⭐']);
}
/* 누적 정산금 돌파 축하 (1천원 → 1만 → 10만 …) */
function mileCheck(){
  if(!S||!(S.st.earnAll>=1000)) return;
  var e=Math.floor(Math.log(S.st.earnAll)/Math.LN10+1e-9);
  if(!(e>(S.mile||0))) return;
  var first=!S.mile; S.mile=e; if(first&&e>3) return;
  var v=Math.pow(10,e);
  banner('<b>🎉 누적 '+won(v)+' 돌파!</b><i>'+esc(['첫 월급 같은 기분!','이 속도면 금방 부자!','동네에 소문났어요','반장님도 놀랐어요','이제 진짜 사장님 소리 들어요'][Math.min(4,Math.floor((e-3)/3))])+'</i>','ach',1900);
  var sc=$('#cgScene'); if(sc){ var r=sc.getBoundingClientRect(); burst(r.width/2,r.height*0.35,16,['🎉','🎊','💵','✨']); }
  sWin(); vib([12,30,12]); manAct('jump',true);
}

/* ---------- 🛍️ 꾸미기 상점 목록: 등급 · 부위 · 세트 · 시즌 (약 250가지) ----------
   등급 가격은 '지금 직급의 시간당 수익'을 기준으로 정해요 (일반 0.4시간 · 고급 1.5시간 · 희귀 6시간 · 전설 24시간).
   희귀·전설은 오늘의 상점에 번갈아 진열돼요. 시즌 옷은 그 기간에만 팔아요. */
var LK_GR=[{n:'일반',c:'#8e98a3',h:0.4},{n:'고급',c:'#2f9e5c',h:1.5},{n:'희귀',c:'#4f6fd6',h:6},{n:'전설',c:'#e0961a',h:24}];
var LK_U=[100,2500,60000,3e6,1.5e7,3e7,7e7,2e8,6e8,2e9,8e9];
var LK_SLOT=[['tp','윗옷'],['bt','하의'],['sh','신발'],['ht','모자'],['gl','얼굴'],['ac','소품'],['bg','가방·날개'],['gv','장갑'],['pt','펫'],['vh','탈것'],['bk','배경']];
var LK_SEA={xmas:{n:'🎄 크리스마스',a:1201,b:1231,t:'12월'},ny:{n:'🧧 설날',a:115,b:225,t:'1~2월'},spr:{n:'🌸 벚꽃',a:315,b:430,t:'3~4월'},sum:{n:'🏖️ 여름',a:701,b:831,t:'7~8월'},hal:{n:'🎃 할로윈',a:1010,b:1107,t:'10월'}};
var LK_ITEMS=[], LK_BY={}, LK_SETS=[], LK_SETBY={};
function lkI(id,s,n,g,k,c,x){ var it={id:id,s:s,n:n,g:g,k:k,c:c||''}; if(x) for(var p in x) it[p]=x[p]; LK_ITEMS.push(it); LK_BY[id]=it; return it; }
function lkS(id,n,g,sea,pieces){
  var st={id:id,n:n,g:g,sea:sea||'',slots:[]};
  pieces.forEach(function(p){ var x=p[5]||{}; x.set=id; if(sea) x.sea=sea; lkI(p[0],p[1],p[2],g,p[3],p[4],x); if(st.slots.indexOf(p[1])<0) st.slots.push(p[1]); });
  LK_SETS.push(st); LK_SETBY[id]=st;
}
(function(){
  var W='#f4f4f6';
  /* 윗옷 */
  lkI('t_tee_w','tp','하얀 반팔 티',0,'p',W,{free:1});
  [['bk','검정','#2a2c33'],['sky','하늘','#8fd3ff'],['lime','연두','#a6e36b']].forEach(function(a){ lkI('t_tee_'+a[0],'tp',a[1]+' 반팔 티',0,'p',a[2]); });
  [['red','빨간','#e0524a'],['gray','회색','#9aa3ad'],['navy','남색','#2f4a7a'],['yel','노란','#ffc93c']].forEach(function(a){ lkI('t_hd_'+a[0],'tp',a[1]+' 후드',0,'hd',a[2],{c2:W}); });
  [['pink','분홍','#ff8fc3'],['grn','초록','#3fae6a'],['beige','베이지','#e8d3b0'],['pur','보라','#9b7bff']].forEach(function(a){ lkI('t_mt_'+a[0],'tp',a[1]+' 맨투맨',0,'mt',a[2]); });
  [['mint','민트','#5fd0b5'],['w','하얀','#f7f7fa'],['sky','하늘색','#a9d4ff']].forEach(function(a){ lkI('t_sh_'+a[0],'tp',a[1]+' 셔츠',0,'sh',a[2],{c2:'#fff'}); });
  [['pur','보라','#9b7bff'],['cream','크림','#f3e6c8'],['wine','버건디','#8a2c3c']].forEach(function(a){ lkI('t_kn_'+a[0],'tp',a[1]+' 니트',0,'kn',a[2]); });
  lkI('t_st_blue','tp','파란 줄무늬 티',0,'st','#2f7de1',{c2:'#fff'}); lkI('t_st_red','tp','빨간 줄무늬 티',0,'st','#e04848',{c2:'#fff'}); lkI('t_st_mar','tp','마린 티',0,'st','#fff',{c2:'#2f4a7a'});
  lkI('t_vest_yel','tp','노란 조끼',0,'vs','#ffc93c',{c2:W,arm:W});
  lkI('t_leather','tp','가죽 재킷',1,'jk','#2a2c33',{c2:W}); lkI('t_denim','tp','데님 재킷',1,'jk','#4f7fbf',{c2:W}); lkI('t_varsity','tp','야구 점퍼',1,'jk','#c2453a',{c2:W,arm:W});
  lkI('t_pd_bk','tp','검정 패딩',1,'pd','#2a2c33'); lkI('t_pd_w','tp','하얀 패딩',1,'pd','#f1f3f6'); lkI('t_pd_or','tp','주황 패딩',1,'pd','#ff8a3d');
  /* 하의 */
  lkI('b0','bt','기본 바지',0,'pa','#2b2f3a',{free:1}); lkI('b1','bt','기본 반바지',0,'sr','#2b2f3a',{free:1}); lkI('b2','bt','기본 치마',0,'sk','#2f3340',{free:1});
  lkI('b_jean_l','bt','연청 바지',0,'pa','#5b86c4'); lkI('b_jean_d','bt','진청 바지',0,'pa','#2c4a7c');
  lkI('b_chino_b','bt','베이지 면바지',0,'pa','#d9c49a'); lkI('b_chino_k','bt','카키 면바지',0,'pa','#7d7a4a');
  lkI('b_trk_bk','bt','검정 트레이닝 바지',0,'pa','#22252c',{c2:'#fff'}); lkI('b_trk_nv','bt','남색 트레이닝 바지',0,'pa','#24345a',{c2:'#fff'});
  lkI('b_sr_jean','bt','청 반바지',0,'sr','#5b86c4'); lkI('b_sr_red','bt','빨간 반바지',0,'sr','#e04848'); lkI('b_sr_beige','bt','베이지 반바지',0,'sr','#e8d3b0');
  lkI('b_sk_pink','bt','분홍 치마',0,'sk','#ff8fc3'); lkI('b_sk_nv','bt','남색 치마',0,'sk','#2f4a7a'); lkI('b_sk_w','bt','하얀 치마',0,'sk','#f4f4f6'); lkI('b_sk_red','bt','빨간 치마',0,'sk','#c2453a');
  lkI('b_ls_lav','bt','라벤더 롱스커트',1,'ls','#b48ae8');
  /* 신발 */
  lkI('s0','sh','기본 운동화',0,'sn','#14161c',{free:1});
  [['w','하얀','#f4f4f6'],['red','빨간','#e04848'],['blue','파란','#2f7de1']].forEach(function(a){ lkI('s_sn_'+a[0],'sh',a[1]+' 운동화',0,'sn',a[2]); });
  lkI('s_hi_bk','sh','검정 하이탑',0,'hi','#22252c',{c2:'#fff'}); lkI('s_hi_yel','sh','노란 하이탑',0,'hi','#ffd23f',{c2:'#fff'});
  lkI('s_dr_br','sh','갈색 구두',0,'dr','#7a4b2a'); lkI('s_dr_bk','sh','검정 광택 구두',1,'dr','#16171b');
  lkI('s_bo_yel','sh','노란 장화',0,'bo','#ffd23f'); lkI('s_bo_grn','sh','초록 장화',0,'bo','#3fae6a'); lkI('s_sl_blue','sh','파란 슬리퍼',0,'sl','#5fa8ff');
  /* 모자 */
  [['blue','파란','#2f7de1'],['red','빨간','#e04848'],['bk','검정','#2a2c33'],['w','하얀','#f4f4f6']].forEach(function(a){ lkI('h_cap_'+a[0],'ht',a[1]+' 캡',0,'cap',a[2]); });
  [['yel','노란','#ffb02e'],['gray','회색','#9aa3ad'],['pink','분홍','#ff8fc3']].forEach(function(a){ lkI('h_bn_'+a[0],'ht',a[1]+' 비니',0,'bn',a[2]); });
  [['pink','분홍','#ff5d8a'],['red','빨간','#e04848'],['sky','하늘색','#7fc4ff']].forEach(function(a){ lkI('h_bw_'+a[0],'ht',a[1]+' 리본',0,'bw',a[2]); });
  lkI('h_bk_beige','ht','베이지 버킷햇',0,'bk','#e8d3b0'); lkI('h_bk_lime','ht','연두 버킷햇',0,'bk','#a6e36b'); lkI('h_hb_red','ht','빨간 헤어밴드',0,'hb','#e04848');
  lkI('h_ear_bk','ht','검은 고양이 귀',1,'ear','#2a2c33',{c2:'#ff9ab8'}); lkI('h_ear_pk','ht','분홍 고양이 귀',1,'ear','#ffb3d1',{c2:'#fff'});
  lkI('h_flw_yel','ht','해바라기 머리띠',1,'flw','#ffd23f'); lkI('h_horn','ht','악마 뿔',2,'horn','#e04848');
  /* 얼굴 */
  lkI('g_rd','gl','동그란 안경',0,'rd','#2a2c33'); lkI('g_rd_gold','gl','금테 안경',1,'rd','#d9a441'); lkI('g_sq','gl','네모 안경',0,'sq','#2a2c33');
  lkI('g_sun','gl','선글라스',0,'sun','#1f2230'); lkI('g_heart','gl','하트 선글라스',1,'heart','#ff5d8a'); lkI('g_star','gl','별 선글라스',2,'star','#ffd23f'); lkI('g_mono','gl','외알 안경',2,'mono','#d9a441');
  /* 소품 */
  lkI('a_star','ac','별 배지',0,'star','#ffd23f'); lkI('a_hs','ac','헤드셋',0,'hs','#2f3340');
  lkI('a_sc_red','ac','빨간 목도리',0,'sc','#e04848'); lkI('a_sc_grn','ac','초록 목도리',0,'sc','#3fae6a'); lkI('a_sc_yel','ac','노란 목도리',0,'sc','#ffd23f'); lkI('a_sc_pink','ac','분홍 목도리',0,'sc','#ff8fc3');
  lkI('a_bt_red','ac','빨간 나비넥타이',0,'bt','#e04848'); lkI('a_bt_bk','ac','검정 나비넥타이',0,'bt','#22252c');
  lkI('a_id','ac','사원증',0,'id','#2f7de1'); lkI('a_nk','ac','진주 목걸이',1,'nk','#fff'); lkI('a_md','ac','금메달',2,'md','#ffd23f');
  /* 가방 · 날개 */
  lkI('bg_cb_br','bg','갈색 크로스백',0,'cb','#a0683d'); lkI('bg_cb_bk','bg','검정 크로스백',0,'cb','#2a2c33');
  [['red','빨간','#e04848'],['blue','파란','#2f7de1'],['yel','노란','#ffc93c']].forEach(function(a){ lkI('bg_bp_'+a[0],'bg',a[1]+' 백팩',0,'bp',a[2]); });
  lkI('bg_box','bg','택배 상자',0,'bx','#cf9150'); lkI('bg_wg_dv','bg','악마 날개',2,'wgd','#8a1c1c'); lkI('bg_wg_bf','bg','나비 날개',2,'wgb','#ff9ad5',{c2:'#7fc4ff'}); lkI('bg_wg_dr','bg','용의 날개',3,'wgd','#3fae6a');
  /* 장갑 */
  lkI('gv_cot','gv','목장갑',0,'g',W); lkI('gv_rub','gv','고무장갑',0,'g','#ffd23f'); lkI('gv_lth','gv','가죽 장갑',1,'g','#3a2a20'); lkI('gv_w','gv','하얀 장갑',1,'g','#ffffff');
  lkI('gv_box','gv','권투 장갑',2,'box','#e04848'); lkI('gv_gold','gv','황금 장갑',3,'g','#ffd23f',{glow:1});
  /* 펫 */
  lkI('p_chick','pt','병아리',0,'chick'); lkI('p_ham','pt','햄스터',1,'ham'); lkI('p_dog','pt','강아지',1,'dog'); lkI('p_cat','pt','고양이',1,'cat'); lkI('p_rab','pt','토끼',1,'rab');
  lkI('p_pen','pt','펭귄',2,'pen'); lkI('p_fox','pt','여우',2,'fox'); lkI('p_pan','pt','판다',2,'pan'); lkI('p_shiba','pt','시바견',2,'shiba');
  lkI('p_robo','pt','로봇 강아지',3,'robo'); lkI('p_drg','pt','아기 용',3,'drg'); lkI('p_uni','pt','유니콘',3,'uni');
  lkI('p_rud','pt','아기 루돌프',2,'rud',0,{sea:'xmas'}); lkI('p_snow','pt','꼬마 눈사람',1,'snow',0,{sea:'xmas'}); lkI('p_tig','pt','아기 호랑이',2,'tig',0,{sea:'ny'});
  /* 탈것 꾸미기 */
  lkI('v_star','vh','별 스티커',0,'star'); lkI('v_heart','vh','하트 스티커',0,'heart'); lkI('v_fire','vh','불꽃 스티커',1,'fire'); lkI('v_bolt','vh','번개 스티커',1,'bolt'); lkI('v_ribbon','vh','리본 장식',1,'ribbon');
  lkI('v_flag','vh','해적 깃발',2,'flag'); lkI('v_bal','vh','풍선 다발',2,'bal'); lkI('v_neon','vh','네온 불빛',2,'neon'); lkI('v_spark','vh','반짝이 꼬리',2,'spark');
  lkI('v_rain','vh','무지개 꼬리',3,'rain'); lkI('v_gold','vh','황금 오라',3,'gold'); lkI('v_xmas','vh','크리스마스 전구',1,'xmas',0,{sea:'xmas'});
  /* 배경 */
  lkI('k_snow','bk','함박눈',1,'snow'); lkI('k_star','bk','별빛 밤',1,'star'); lkI('k_leaf','bk','단풍',1,'leaf'); lkI('k_heart','bk','하트 비',1,'heart');
  lkI('k_sak','bk','벚꽃비',2,'sak'); lkI('k_rain','bk','무지개 하늘',2,'rain'); lkI('k_sun','bk','노을 바다',2,'sun');
  lkI('k_aur','bk','오로라',3,'aur'); lkI('k_gold','bk','황금빛',3,'gold'); lkI('k_fw','bk','불꽃놀이',3,'fw');
  lkI('k_xmas','bk','크리스마스 거리',2,'xmas',0,{sea:'xmas'}); lkI('k_ny','bk','새해 복',2,'ny',0,{sea:'ny'});
  /* 세트 */
  lkS('dl','택배 유니폼',1,'',[['t_dl','tp','택배 조끼','vs','#ff8a3d',{c2:W,arm:W}],['b_dl','bt','작업 바지','pa','#3b4252'],['s_dl','sh','안전화','bo','#3a3a3a'],['h_dl','ht','택배 캡','cap','#ff8a3d']]);
  lkS('of','오피스',1,'',[['t_of','tp','네이비 정장','su','#24345a',{c2:'#fff',c3:'#d23b3b'}],['b_of','bt','정장 바지','pa','#24345a'],['b_of2','bt','정장 치마','sk','#24345a'],['s_of','sh','정장 구두','dr','#16171b'],['bg_of','bg','서류가방','bc','#7a4b2a']]);
  lkS('stt','스트릿',1,'',[['t_stt','tp','오버핏 후드','hd','#22252c',{c2:'#ffd23f'}],['b_stt','bt','카고 바지','pa','#7d7a4a'],['s_stt','sh','스트릿 하이탑','hi','#f4f4f6',{c2:'#e04848'}],['h_stt','ht','검정 버킷햇','bk','#22252c']]);
  lkS('cp','캠핑',1,'',[['t_cp','tp','체크 셔츠','ck','#c2453a',{c2:'#2a2c33'}],['b_cp','bt','등산 바지','pa','#6b6f7a'],['s_cp','sh','등산화','bo','#7a4b2a'],['bg_cp','bg','캠핑 배낭','cp','#3fae6a']]);
  lkS('spt','스포츠',1,'',[['t_spt','tp','등번호 저지','sp','#2f7de1',{c2:'#fff',num:'7'}],['b_spt','bt','트레이닝 반바지','sr','#2f7de1'],['s_spt','sh','형광 운동화','sn','#b6ff3c'],['h_spt','ht','하얀 헤어밴드','hb','#f4f4f6']]);
  lkS('chf','셰프',1,'',[['t_chf','tp','셰프복','ap','#f7f7fa',{c2:'#2a2c33'}],['b_chf','bt','셰프 바지','pa','#4a4f5c'],['h_chf','ht','요리사 모자','chef','#fff'],['a_chf','ac','셰프 스카프','cs','#e04848']]);
  lkS('vac','바캉스',1,'',[['t_vac','tp','하와이안 셔츠','hw','#ff8a3d',{c2:'#fff3a0'}],['b_vac','bt','바캉스 반바지','sr','#5fd0b5'],['s_vac','sh','쪼리','sl','#ff5d8a'],['h_vac','ht','밀짚모자','straw','#e8c46a',{c2:'#e04848'}]]);
  lkS('sch','교복',0,'',[['t_sch','tp','교복 셔츠','ti','#f7f7fa',{c2:'#fff',c3:'#2f4a7a'}],['b_sch','bt','교복 바지','pa','#2f3a55'],['b_sch2','bt','교복 치마','sk','#2f3a55'],['s_sch','sh','로퍼','dr','#5a3a22'],['bg_sch','bg','책가방','bp','#2f3a55']]);
  lkS('pjm','고양이 파자마',1,'',[['t_pjm','tp','고양이 잠옷','pj','#ffd6e8',{c2:'#fff'}],['b_pjm','bt','잠옷 바지','pa','#ffd6e8'],['s_pjm','sh','토끼 슬리퍼','sl','#ffffff'],['h_pjm','ht','하얀 고양이 귀','ear','#ffffff',{c2:'#ffb3d1'}]]);
  lkS('hbk','한복',2,'',[['t_hbk','tp','한복 저고리','hb','#ff6b8a',{c2:'#5b7bd6'}],['b_hbk','bt','한복 치마','ls','#5b7bd6'],['b_hbk2','bt','한복 바지','pa','#5b7bd6'],['s_hbk','sh','꽃신','dr','#ff8fc3'],['h_hbk','ht','갓','gat','#22252c'],['h_hbk2','ht','댕기','dg','#d8323a']]);
  lkS('pir','해적',2,'',[['t_pir','tp','해적 코트','jk','#7a1f2b',{c2:'#f3e6c8'}],['b_pir','bt','해적 바지','pa','#5a3a22'],['s_pir','sh','해적 부츠','bo','#16171b'],['h_pir','ht','해적 모자','pir','#22252c'],['g_pir','gl','해적 안대','patch','#16171b']]);
  lkS('wiz','마법사',2,'',[['t_wiz','tp','마법 로브','rb','#5b3fa8',{c2:'#ffd23f'}],['b_wiz','bt','마법 바지','pa','#2b2550'],['s_wiz','sh','마법 부츠','bo','#2b2550'],['h_wiz','ht','마법사 모자','wiz','#5b3fa8',{c2:'#ffd23f'}]]);
  lkS('nin','닌자',2,'',[['t_nin','tp','닌자복','nj','#22252c',{c2:'#c2453a'}],['b_nin','bt','닌자 바지','pa','#22252c'],['s_nin','sh','닌자 버선','sn','#2a2c33'],['h_nin','ht','닌자 두건','nin','#22252c',{c2:'#c2453a'}]]);
  lkS('idl','아이돌 무대',2,'',[['t_idl','tp','반짝이 재킷','sq','#c7ccd6',{c2:'#22252c'}],['b_idl','bt','가죽 바지','pa','#16171b'],['s_idl','sh','무대 부츠','bo','#f4f4f6'],['a_idl','ac','무대 마이크','mic','#22252c']]);
  lkS('spc','우주 탐사',3,'',[['t_spc','tp','우주복','ss','#eef2f8'],['b_spc','bt','우주 바지','pa','#dfe5ee'],['s_spc','sh','우주 부츠','bo','#c9d1dc'],['h_spc','ht','우주 헬멧','helm','#bfe3ff']]);
  lkS('knt','기사 갑옷',3,'',[['t_knt','tp','은빛 갑옷','ar','#c9d1dc',{c2:'#e04848'}],['b_knt','bt','갑옷 다리','pa','#9aa3ad'],['s_knt','sh','철 부츠','bo','#7d8796'],['h_knt','ht','기사 투구','knt','#c9d1dc',{c2:'#e04848'}]]);
  lkS('gld','황금 회장',3,'',[['t_gld','tp','황금 정장','gd','#e5b53a',{c2:'#fff8dc',c3:'#8a1c1c'}],['b_gld','bt','황금 바지','pa','#d9a441'],['s_gld','sh','황금 구두','dr','#e5b53a'],['h_gld','ht','황금 왕관','cr','#ffd23f']]);
  lkS('ang','천사',3,'',[['t_ang','tp','천사 옷','an','#fbfbff',{c2:'#ffd23f'}],['b_ang','bt','천사 바지','pa','#f4f4f6'],['s_ang','sh','구름 신발','sl','#ffffff'],['h_ang','ht','천사 링','halo','#ffd23f'],['bg_ang','bg','천사 날개','wga','#ffffff']]);
  lkS('snt','산타',2,'xmas',[['t_snt','tp','산타 옷','sant','#d8323a',{c2:'#22252c',c3:'#ffd23f'}],['b_snt','bt','산타 바지','pa','#d8323a'],['s_snt','sh','산타 부츠','bo','#16171b'],['h_snt','ht','산타 모자','santa','#d8323a']]);
  lkS('rud','루돌프',1,'xmas',[['t_rud','tp','루돌프 니트','sw','#8a5a3b',{c2:'#f4f4f6'}],['b_rud','bt','갈색 바지','pa','#5a3a22'],['h_rud','ht','루돌프 뿔','ant','#8a5a3b'],['g_rud','gl','빨간 코','nose','#ff3b3b']]);
  lkS('ny','설날',2,'ny',[['t_ny','tp','색동 저고리','sd','#ffd23f',{c2:'#d8323a'}],['b_ny','bt','설빔 치마','ls','#d8323a'],['b_ny2','bt','설빔 바지','pa','#d8323a'],['h_ny','ht','조바위','jo','#22252c',{c2:'#d8323a'}],['bg_ny','bg','복주머니','pch','#ff6b8a']]);
  lkS('hal','할로윈',2,'hal',[['t_hal','tp','호박 옷','pk','#ff8a3d'],['b_hal','bt','검은 바지','pa','#22252c'],['h_hal','ht','마녀 모자','wiz','#22252c',{c2:'#ff8a3d'}],['bg_hal','bg','박쥐 날개','wgd','#2a2c33']]);
  lkS('sak','벚꽃 피크닉',1,'spr',[['t_sak','tp','벚꽃 블라우스','fl','#ffe3ef',{c2:'#ff8fc3'}],['b_sak','bt','하얀 플리츠 치마','sk','#ffffff'],['h_sak','ht','벚꽃 머리띠','flw','#ff8fc3'],['bg_sak','bg','피크닉 바구니','bsk','#c98a45']]);
  lkS('sea','여름 바다',1,'sum',[['t_sea','tp','래쉬가드','st','#5fd0b5',{c2:'#fff'}],['b_sea','bt','수영 반바지','sr','#2f7de1'],['g_sea','gl','물안경','gog','#2f7de1'],['bg_sea','bg','튜브','tube','#ff5d6c']]);
  /* 직급 옷: 승진하면 공짜로 받아요 */
  for(var i=0;i<11;i++) lkI('rk'+i,'tp','',0,'rank','',{rk:i});
})();
var LK_TITLE=[[5,'패션 새내기'],[20,'옷 잘 입는 기사'],[50,'멋쟁이 기사'],[100,'패셔니스타'],[150,'스타일 아이콘'],[200,'전설의 옷장']];
var LK_SETB=[0.03,0.03,0.04,0.05];

/* ---------- 👕 내 캐릭터 그리기 3판: 부위 11곳 · 펫 · 탈것 · 배경 ----------
   저장: S.look = {v:3,g,hs,hc,sk,eq:{부위:아이템},own:{아이템:1},seen,shop:{d,r}}.
   머리 모양·머리 색·피부·성별은 공짜, 옷과 소품은 게임머니로 사요 (lkshop.js).
   'rank'는 직급 따라: 승진할 때마다 옷이 바뀌는 원래 재미가 그대로예요. 옛 저장의 꾸민 모습은 옷장에 넣어 그대로 이어져요. */
var LK_SK=['#f4c8a0','#ffdcc0','#e9b48a','#c98e62','#9a6440'];
var LK_HC=[['#3a2a20','흑갈색'],['#1f1a17','검정'],['#8a5a3b','밤색'],['#d9a441','금발'],['#c2453a','빨강'],['#dfe1ea','은발'],['#5b7bd6','파랑'],['#ff8fc3','분홍']];
var LK_HS=['짧은 머리','삐죽 머리','단발','긴 생머리','포니테일','양갈래','까까머리','뽀글 파마'];
var LK_RANKABLE={tp:1,ht:1,gl:1,ac:1};
var LK_OLD={tp:['rank','t_hd_red','t_vest_yel','t_mt_pink','t_sh_mint','t_kn_pur','t_tee_w','t_leather','t_gld'],bt:['b0','b1','b2'],ht:['rank','','h_cap_blue','h_cap_red','h_bn_yel','h_bw_pink','h_gld']};
var LK_N=0;
function lkEqDef(){ return {tp:'rank',bt:'b0',sh:'s0',ht:'rank',gl:'rank',ac:'rank',bg:'',gv:'',pt:'',vh:'',bk:''}; }
function lkDef(){ return {v:3,g:0,hs:0,hc:0,sk:0,eq:lkEqDef(),own:{},seen:0,seenD:'',shop:{d:'',r:0}}; }
function lkNorm(o){
  var d=lkDef(); if(!o||typeof o!=='object') return d;
  var n=function(v,mx){ v=Math.floor(Number(v)); return isFinite(v)&&v>=0&&v<mx?v:0; };
  d.g=n(o.g,2); d.hs=n(o.hs,LK_HS.length); d.hc=n(o.hc,LK_HC.length); d.sk=n(o.sk,LK_SK.length); d.seen=o.seen?1:0;
  if(o.v===3&&o.eq&&typeof o.eq==='object'){
    if(o.own&&typeof o.own==='object') for(var k in o.own){ if(LK_BY[k]&&o.own[k]) d.own[k]=1; }
    LK_SLOT.forEach(function(s){ var sl=s[0], v=o.eq[sl];
      if(v==='rank'&&LK_RANKABLE[sl]) d.eq[sl]='rank';
      else if(v===''&&sl!=='bt'&&sl!=='sh'&&sl!=='tp') d.eq[sl]='';
      else if(typeof v==='string'&&LK_BY[v]&&LK_BY[v].s===sl) d.eq[sl]=v; });
    d.seenD=String(o.seenD||'').slice(0,12);
    if(o.shop&&typeof o.shop==='object'){ d.shop.d=String(o.shop.d||'').slice(0,12); d.shop.r=o.shop.r?1:0; }
    return d;
  }
  /* 옛 꾸미기(2판): 고른 것을 옷장에 넣어 모습 그대로 */
  var put=function(slot,id){ if(id===undefined) return; d.eq[slot]=id; if(id&&id!=='rank'&&LK_BY[id]) d.own[id]=1; };
  put('tp',LK_OLD.tp[n(o.tp,9)]); put('bt',LK_OLD.bt[n(o.bt,3)]); put('ht',LK_OLD.ht[n(o.ht,7)]);
  var ac=n(o.ac,5);
  if(ac===1){ d.eq.ac=''; d.eq.gl=''; } else if(ac===2){ put('ac','a_star'); d.eq.gl=''; } else if(ac===3){ put('ac','a_hs'); d.eq.gl=''; } else if(ac===4){ d.eq.ac=''; put('gl','g_sun'); }
  return d;
}
function lkGet(){ if(S&&(!S.look||S.look.v!==3)) S.look=lkNorm(S.look); return (S&&S.look)||lkDef(); }
function lkRank(){ return S?careerOf(S.st.earnAll):0; }
function lkNm(it){ return it?(it.rk!=null?(CAREER[it.rk]?CAREER[it.rk].n:'직급')+' 옷':it.n):''; }
function lkHas(id){ var it=LK_BY[id]; if(!it) return false; if(it.free) return true; if(it.rk!=null) return it.rk<=lkRank(); return !!lkGet().own[id]; }
function lkDk(c,f){ var m=/^#([0-9a-f]{6})$/i.exec(c||''); if(!m) return c; var v=parseInt(m[1],16), r=(v>>16)&255, g=(v>>8)&255, b=v&255; f=f==null?0.78:f; var h=function(x){ x=Math.max(0,Math.min(255,Math.round(x*f))); return ('0'+x.toString(16)).slice(-2); }; return '#'+h(r)+h(g)+h(b); }
/* 직급 옷 그림 */
function lkRankTop(n){
  var o=OUTFIT[Math.min(OUTFIT.length-1,Math.max(0,n))], k=n===0?'hd':(n===1?'vs':(n<=4?'sh':(n===5?'ti':(n===10?'ss':'su'))));
  return {k:k,c:o.u,c2:k==='vs'?'#f4f4f6':(k==='su'||k==='ti'?'#fff':'#f4f4f6'),c3:o.tie||'',arm:k==='vs'?'#f4f4f6':'',sp:!!o.sp};
}
/* 꾸민 모습 계산: 고른 것 + 직급 옷 (+ 상점에서 입어 보는 것) */
function lkLook(rk,L,tr){
  L=L||lkGet(); var e={}, s; for(s in L.eq) e[s]=L.eq[s]; if(tr) for(s in tr) e[s]=tr[s];
  var ti=LK_BY[e.tp], src=(ti&&ti.rk!=null)?ti.rk:rk;
  var o=OUTFIT[Math.min(OUTFIT.length-1,Math.max(0,src))];
  var it=function(sl){ var v=e[sl]; return v&&v!=='rank'?LK_BY[v]||null:null; };
  var top=(e.tp==='rank'||!ti)?lkRankTop(rk):(ti.rk!=null?lkRankTop(ti.rk):ti);
  var hat=null, gl=null, ac=null;
  if(e.ht==='rank'){ if(o.h) hat={k:'cap',c:o.h}; else if(o.a==='👑') hat={k:'cr',c:'#ffd23f'}; } else hat=it('ht');
  if(e.gl==='rank'){ if(o.a==='🕶️') gl={k:'sun',c:'#1f2230'}; } else gl=it('gl');
  if(e.ac==='rank'){ if(o.a==='⭐') ac={k:'star',c:'#ffd23f'}; else if(o.a==='🎧') ac={k:'hs',c:'#2f3340'}; } else ac=it('ac');
  return {top:top,bot:it('bt')||LK_BY.b0,sh:it('sh')||LK_BY.s0,hat:hat,gl:gl,ac:ac,bag:it('bg'),gv:it('gv'),pt:it('pt'),vh:it('vh'),bk:it('bk'),
    sk:LK_SK[L.sk],hair:LK_HC[L.hc][0],hs:L.hs,fe:L.g===1};
}
var LK_TK={p:{},hd:{fr:'hood'},mt:{fr:'rib'},sh:{fr:'col'},kn:{pat:'rib2'},st:{pat:'st'},vs:{fr:'band'},jk:{fr:'open'},pd:{pat:'pl'},su:{fr:'v'},ck:{pat:'ck'},sp:{fr:'num'},ap:{fr:'apr'},hw:{pat:'fl'},ti:{fr:'tie'},pj:{pat:'dt'},
  hb:{fr:'wrap'},sd:{pat:'rb',fr:'wrap'},rb:{pat:'dt',long:1},nj:{fr:'wrap'},sq:{pat:'sq',fr:'open'},ss:{fr:'panel'},ar:{pat:'pl',fr:'ar'},gd:{pat:'sq',fr:'v'},an:{long:1,fr:'belt'},sant:{fr:'belt',trim:1},sw:{pat:'zz'},pk:{pat:'pk'},fl:{pat:'fl'}};
var LK_COVER={cap:1,bn:1,bk:1,straw:1,chef:1,gat:1,pir:1,wiz:1,nin:1,knt:1,santa:1,jo:1};
function lkStar(cx,cy,r,f){ return '<path d="M'+cx+' '+(cy-r)+' L'+(cx+r*0.3)+' '+(cy-r*0.3)+' L'+(cx+r)+' '+cy+' L'+(cx+r*0.3)+' '+(cy+r*0.3)+' L'+cx+' '+(cy+r)+' L'+(cx-r*0.3)+' '+(cy+r*0.3)+' L'+(cx-r)+' '+cy+' L'+(cx-r*0.3)+' '+(cy-r*0.3)+'Z" fill="'+f+'" stroke="none"/>'; }
/* 윗옷 무늬 (몸 좌표 46×76: 몸통 x7~39, y30~59) */
function lkTopSvg(t){
  var sp=LK_TK[t.k]||{}, H=sp.long?72:59, c2=t.c2||'#fff', s='', p='', i, y, x, id='lkc'+(++LK_N);
  if(sp.pat==='st') for(y=33;y<H;y+=6) p+='<rect x="6" y="'+y+'" width="34" height="3" fill="'+c2+'" stroke="none"/>';
  else if(sp.pat==='ck'){ for(x=12;x<40;x+=7) p+='<path d="M'+x+' 28 V'+H+'" stroke="'+c2+'" stroke-width="2" opacity=".6"/>'; for(y=35;y<H;y+=7) p+='<path d="M6 '+y+' H40" stroke="'+c2+'" stroke-width="2" opacity=".6"/>'; }
  else if(sp.pat==='dt'){ for(y=34,i=0;y<H;y+=6,i++) for(x=10+(i%2)*3;x<39;x+=7) p+=(t.k==='rb')?lkStar(x,y,1.8,c2):'<circle cx="'+x+'" cy="'+y+'" r="1.3" fill="'+c2+'" stroke="none"/>'; }
  else if(sp.pat==='fl'){ [[13,36],[31,39],[19,48],[34,53],[11,56],[25,57]].forEach(function(q){ for(var a=0;a<5;a++){ var r=a*1.2566; p+='<circle cx="'+(q[0]+Math.cos(r)*1.9).toFixed(1)+'" cy="'+(q[1]+Math.sin(r)*1.9).toFixed(1)+'" r="1.3" fill="'+c2+'" stroke="none"/>'; } p+='<circle cx="'+q[0]+'" cy="'+q[1]+'" r="1" fill="#ffd23f" stroke="none"/>'; }); }
  else if(sp.pat==='pl'){ for(y=37;y<H;y+=7) p+='<path d="M6 '+y+' Q23 '+(y+2.5)+' 40 '+y+'" fill="none" stroke="rgba(0,0,0,.28)" stroke-width="1.4"/>'; }
  else if(sp.pat==='rib2'){ for(x=10;x<39;x+=4) p+='<path d="M'+x+' 31 V'+H+'" stroke="rgba(0,0,0,.14)" stroke-width="1.2"/>'; }
  else if(sp.pat==='sq'){ [[12,35],[28,37],[19,44],[35,46],[11,52],[26,54],[33,33]].forEach(function(q){ p+=lkStar(q[0],q[1],2.2,'#fff'); }); }
  else if(sp.pat==='zz'){ [41,51].forEach(function(yy){ var d='M6 '+yy; for(x=6;x<40;x+=4) d+=' L'+(x+2)+' '+(yy-3)+' L'+(x+4)+' '+yy; p+='<path d="'+d+'" fill="none" stroke="'+c2+'" stroke-width="2"/>'; }); p+='<circle cx="13" cy="46" r="1.3" fill="'+c2+'" stroke="none"/><circle cx="23" cy="46" r="1.3" fill="'+c2+'" stroke="none"/><circle cx="33" cy="46" r="1.3" fill="'+c2+'" stroke="none"/>'; }
  else if(sp.pat==='pk'){ p+='<path d="M15 31 Q11 45 15 59 M31 31 Q35 45 31 59 M23 30 V59" fill="none" stroke="rgba(0,0,0,.22)" stroke-width="1.4"/><path d="M15 41 L19 37 L21 42Z M31 41 L27 37 L25 42Z" fill="#2b1d16" stroke="none"/><path d="M14 49 L17 52 L20 49 L23 52 L26 49 L29 52 L32 49 Q23 57 14 49Z" fill="#2b1d16" stroke="none"/>'; }
  else if(sp.pat==='rb'){ var cs=['#ff5d6c','#ffd23f','#5fd0b5','#5b7bd6','#ff8fc3']; for(y=30,i=0;y<H;y+=5,i++) p+='<rect x="6" y="'+y+'" width="34" height="5" fill="'+cs[i%5]+'" stroke="none"/>'; }
  if(p) s+='<clipPath id="'+id+'"><rect x="7" y="30" width="32" height="'+(H-30)+'" rx="9"/></clipPath><g clip-path="url(#'+id+')">'+p+'</g>';
  var fr=sp.fr, dk=lkDk(t.c);
  if(fr==='hood') s+='<path d="M14 31.5 Q23 25 32 31.5 Q23 28.5 14 31.5Z" fill="'+dk+'"/><path d="M20 32 V41 M26 32 V41" stroke="'+c2+'" stroke-width="1.5"/><rect x="15" y="47" width="16" height="7" rx="2" fill="rgba(0,0,0,.13)" stroke="none"/>';
  else if(fr==='rib') s+='<path d="M17 30.5 Q23 35 29 30.5" fill="none" stroke="'+dk+'" stroke-width="1.6"/><path d="M8 56 H38" stroke="'+dk+'" stroke-width="1.4"/>';
  else if(fr==='col'||fr==='tie'){ s+='<path d="M16.5 30 L23 36 L22 30Z M29.5 30 L23 36 L24 30Z" fill="'+c2+'" stroke-width="1.1"/>'; if(fr==='tie'&&t.c3) s+='<path d="M23 34.5 L21.6 37 L23 47 L24.4 37Z" fill="'+t.c3+'" stroke-width="1.1"/>'; else s+='<circle cx="23" cy="41" r=".9" fill="rgba(0,0,0,.4)" stroke="none"/><circle cx="23" cy="47" r=".9" fill="rgba(0,0,0,.4)" stroke="none"/><circle cx="23" cy="53" r=".9" fill="rgba(0,0,0,.4)" stroke="none"/>'; }
  else if(fr==='band') s+='<rect x="19" y="29.5" width="8" height="30" fill="'+c2+'" stroke-width="1.1"/><path d="M7.5 45 H19 M27 45 H38.5" stroke="#e9eef5" stroke-width="3"/>';
  else if(fr==='open') s+='<rect x="18.5" y="30" width="9" height="'+(H-30)+'" fill="'+c2+'" stroke-width="1.1"/><path d="M18.5 30 L21.5 40 M27.5 30 L24.5 40" stroke-width="1.2"/>';
  else if(fr==='v'){ s+='<path d="M16 30 L30 30 L23 43Z" fill="'+c2+'" stroke-width="1.1"/>'; if(t.c3) s+='<path d="M23 32 L21.6 34.5 L23 43 L24.4 34.5Z" fill="'+t.c3+'" stroke-width="1.1"/>'; s+='<path d="M16 30 L21 45 M30 30 L25 45" stroke-width="1.2"/><circle cx="23" cy="50" r="1.1" fill="rgba(0,0,0,.4)" stroke="none"/>'; }
  else if(fr==='num') s+='<path d="M16 30.5 Q23 36 30 30.5" fill="none" stroke="'+c2+'" stroke-width="2"/><text x="23" y="54" text-anchor="middle" font-size="14" font-weight="900" font-family="sans-serif" fill="'+c2+'" stroke="'+AO+'" stroke-width=".8">'+esc(t.num||'7')+'</text>';
  else if(fr==='apr'){ s+='<path d="M15 30 Q23 34 31 30" fill="none" stroke="'+c2+'" stroke-width="1.4"/>'; [38,45,52].forEach(function(yy){ s+='<circle cx="18" cy="'+yy+'" r="1.2" fill="'+c2+'" stroke="none"/><circle cx="28" cy="'+yy+'" r="1.2" fill="'+c2+'" stroke="none"/>'; }); }
  else if(fr==='wrap') s+='<path d="M15.5 30 L20 30 L31 44 L26.5 44Z" fill="#fff" stroke-width="1.1"/><path d="M28 42 Q31 38 33 41 Q31 44 28 42Z M28 42 Q25 38 23 41 Q25 44 28 42Z" fill="'+c2+'" stroke-width="1"/><path d="M28 42 L31 54 M28 42 L26 53" stroke="'+c2+'" stroke-width="2.2"/>';
  else if(fr==='belt'){ var bc=t.k==='an'?(t.c2||'#ffd23f'):(t.c2||'#22252c'); s+='<rect x="7" y="47" width="32" height="'+(t.k==='an'?2.6:4)+'" fill="'+bc+'" stroke-width="1"/>'; if(t.c3) s+='<rect x="20" y="46" width="6" height="6" fill="none" stroke="'+t.c3+'" stroke-width="1.6"/>'; if(sp.trim) s+='<rect x="7" y="55" width="32" height="4.5" rx="2" fill="#fff" stroke-width="1"/><path d="M16 30.5 Q23 35 30 30.5" fill="none" stroke="#fff" stroke-width="2.6"/>'; }
  else if(fr==='panel') s+='<rect x="14" y="36" width="18" height="10" rx="2" fill="#5fa8ff" stroke-width="1.1"/><circle cx="17" cy="50" r="1.6" fill="#ff5d6c" stroke-width=".9"/><circle cx="22" cy="50" r="1.6" fill="#ffd23f" stroke-width=".9"/><path d="M16 30.5 Q23 34 30 30.5" fill="none" stroke="#9aa3ad" stroke-width="2"/>';
  else if(fr==='ar') s+='<path d="M23 31 V58" stroke="rgba(0,0,0,.25)" stroke-width="1.4"/><circle cx="12" cy="34" r="1.1" fill="#fff" stroke="none"/><circle cx="34" cy="34" r="1.1" fill="#fff" stroke="none"/><path d="M19 38 L23 36 L27 38 L27 44 Q23 48 19 44Z" fill="'+(t.c2||'#e04848')+'" stroke-width="1"/>';
  return s;
}
/* 모자 (머리 좌표 48×56: 머리 가운데 24,17 반지름 10) */
function lkHatSvg(h){
  if(!h) return ''; var c=h.c||'#2f7de1', c2=h.c2||'#fff', dk=lkDk(c);
  switch(h.k){
    case 'cap': return '<path d="M14 15 Q15 5.5 24 5.5 Q33 5.5 34 15Z" fill="'+c+'"/><path d="M33 14 Q39 13 43.5 15.6 L34 16.4Z" fill="'+dk+'"/>';
    case 'bn': return '<path d="M13 15.5 Q13 3.5 24 3.5 Q35 3.5 35 15.5Z" fill="'+c+'"/><path d="M13 14 H35" stroke="'+dk+'" stroke-width="3.4"/><path d="M13 12.4 H35 M13 15.6 H35" stroke-width="1.2"/><circle cx="24" cy="2.5" r="3.2" fill="#fff"/>';
    case 'bw': return '<path d="M27 7 L34 3 L34 11Z M27 7 L20 3 L20 11Z" fill="'+c+'" stroke-width="1.2"/><circle cx="27" cy="7" r="1.8" fill="'+c+'" stroke-width="1.2"/>';
    case 'cr': return '<path d="M15.5 9 L16.5 -1 L20.5 4 L24 -3 L27.5 4 L31.5 -1 L32.5 9Z" fill="'+(h.c||'#ffd23f')+'"/><circle cx="24" cy="5" r="1.7" fill="#ff5d6c" stroke-width="1"/>';
    case 'bk': return '<path d="M16.5 11 Q17 3.5 24 3.5 Q31 3.5 31.5 11Z" fill="'+c+'"/><path d="M10 14 Q24 7.5 38 14 Q24 17 10 14Z" fill="'+c+'"/><path d="M17 10.5 H31" stroke="'+dk+'" stroke-width="1.6"/>';
    case 'hb': return '<path d="M14.6 12.5 Q24 3 33.4 12.5" fill="none" stroke-width="5"/><path d="M14.6 12.5 Q24 3 33.4 12.5" fill="none" stroke="'+c+'" stroke-width="3"/>';
    case 'ear': return '<path d="M14.8 12 Q24 3.5 33.2 12" fill="none" stroke-width="2.2"/><path d="M14.5 10.5 L15 0.5 L21.5 6.5Z M33.5 10.5 L33 0.5 L26.5 6.5Z" fill="'+c+'"/><path d="M16.3 8 L16.6 3.6 L19.4 6.3Z M31.7 8 L31.4 3.6 L28.6 6.3Z" fill="'+c2+'" stroke="none"/>';
    case 'flw': var f=''; [[16,9],[20,5.5],[24,4.5],[28,5.5],[32,9]].forEach(function(q,i){ f+='<circle cx="'+q[0]+'" cy="'+q[1]+'" r="2.4" fill="'+(i%2?'#fff':c)+'" stroke-width="1"/><circle cx="'+q[0]+'" cy="'+q[1]+'" r=".8" fill="#ffd23f" stroke="none"/>'; }); return '<path d="M14.6 12 Q24 3 33.4 12" fill="none" stroke="#3fae6a" stroke-width="1.8"/>'+f;
    case 'horn': return '<path d="M16 9 Q13 3 15 -1 Q17 4 20 6.5Z M32 9 Q35 3 33 -1 Q31 4 28 6.5Z" fill="'+c+'"/>';
    case 'straw': return '<ellipse cx="24" cy="12.5" rx="16" ry="4.2" fill="'+c+'"/><path d="M16.5 12 Q17 2.5 24 2.5 Q31 2.5 31.5 12Z" fill="'+c+'"/><path d="M16.8 9.6 H31.2" stroke="'+c2+'" stroke-width="2.6"/>';
    case 'chef': return '<path d="M15 12.5 Q11 3 17.5 2.5 Q19 -3.5 25 -2.5 Q31.5 -4.5 32.5 2.5 Q37.5 4 33 12.5Z" fill="#fff"/><path d="M15 12.5 H33" stroke-width="2.2"/><path d="M20 8 V12 M24 7 V12 M28 8 V12" stroke="#e3e6ec" stroke-width="1.2"/>';
    case 'gat': return '<ellipse cx="24" cy="10.5" rx="17" ry="3.4" fill="rgba(34,37,44,.78)"/><path d="M19 10.5 V1 Q24 -1 29 1 V10.5Z" fill="rgba(34,37,44,.9)"/><path d="M14 13 Q12 24 19 28 M34 13 Q36 24 29 28" fill="none" stroke-width="1"/>';
    case 'dg': return '<path d="M30 12 Q37 14 37 24 L39 30 L35 28 L33 31 Q33 20 30 16Z" fill="'+c+'" stroke-width="1.2"/>';
    case 'pir': return '<path d="M9 13 Q12 1 24 2.5 Q36 1 39 13 Q24 8.5 9 13Z" fill="'+c+'"/><path d="M11 11.6 Q24 7 37 11.6" fill="none" stroke="#e5b53a" stroke-width="1.4"/><circle cx="24" cy="6.5" r="2.2" fill="#fff" stroke-width="1"/>';
    case 'wiz': return '<path d="M16 12 L28 -12 L32.5 12Z" fill="'+c+'"/><ellipse cx="24" cy="12.5" rx="14.5" ry="3.2" fill="'+c+'"/><path d="M25.5 2 L26.3 4.2 L28.6 4.2 L26.8 5.6 L27.4 7.8 L25.5 6.5 L23.6 7.8 L24.2 5.6 L22.4 4.2 L24.7 4.2Z" fill="'+c2+'" stroke-width=".9"/>';
    case 'nin': return '<path d="M13 19 Q11.5 4.5 24 4.5 Q36.5 4.5 35 19 L34.5 14.6 Q24 11.5 13.5 14.6Z" fill="'+c+'"/><path d="M13.5 12.6 Q24 9.6 34.5 12.6" fill="none" stroke="'+c2+'" stroke-width="2.4"/><path d="M34 12 L41 9 M34 13 L40 15" stroke="'+c2+'" stroke-width="2"/><path d="M14.5 20.5 Q24 18.5 33.5 20.5 Q33 27 24 27 Q15 27 14.5 20.5Z" fill="'+c+'"/>';
    case 'helm': return '<circle cx="24" cy="17" r="14" fill="rgba(170,215,255,.32)" stroke-width="2"/><path d="M15 10 Q18 5.5 23 5" fill="none" stroke="#fff" stroke-width="2"/><path d="M12 26 Q24 33 36 26" fill="none" stroke="#c9d1dc" stroke-width="3.4"/>';
    case 'knt': return '<path d="M12.5 23 Q11.5 3.5 24 3.5 Q36.5 3.5 35.5 23Z" fill="'+c+'"/><path d="M15.5 17 H32.5" stroke-width="2.6"/><path d="M24 4 V23" stroke="rgba(0,0,0,.2)" stroke-width="1.2"/><path d="M24 3.5 Q30 -5 36 -1 Q30 -1 27 4Z" fill="'+c2+'" stroke-width="1.2"/><circle cx="18" cy="21" r=".9" fill="#2b1d16" stroke="none"/><circle cx="30" cy="21" r=".9" fill="#2b1d16" stroke="none"/>';
    case 'halo': return '<ellipse cx="24" cy="0" rx="9" ry="2.8" fill="none" stroke="#fff3a0" stroke-width="4.4" opacity=".6"/><ellipse cx="24" cy="0" rx="9" ry="2.8" fill="none" stroke="'+c+'" stroke-width="2.2"/>';
    case 'santa': return '<path d="M14 13 Q16 2 27 3 Q35.5 5 39 16 L34 13Z" fill="'+c+'"/><path d="M13 11.6 Q24 8.6 35 11.6 L35 15.4 Q24 12.4 13 15.4Z" fill="#fff"/><circle cx="39" cy="17" r="3" fill="#fff"/>';
    case 'ant': return '<path d="M14.8 12 Q24 3.5 33.2 12" fill="none" stroke-width="2"/><path d="M17 8 L14 1 L10 2 M15.2 4 L12 -1 M31 8 L34 1 L38 2 M32.8 4 L36 -1" fill="none" stroke-width="4.4"/><path d="M17 8 L14 1 L10 2 M15.2 4 L12 -1 M31 8 L34 1 L38 2 M32.8 4 L36 -1" fill="none" stroke="'+c+'" stroke-width="2.4"/>';
    case 'jo': return '<path d="M13 16 Q13 4.5 24 4.5 Q35 4.5 35 16 Q30 11 24 11 Q18 11 13 16Z" fill="'+c+'"/><circle cx="24" cy="6.5" r="2" fill="#ffd23f" stroke-width="1"/><path d="M24 8.5 V13" stroke="'+c2+'" stroke-width="2"/><path d="M13.5 15 Q11 20 14 23 M34.5 15 Q37 20 34 23" fill="none" stroke="'+c2+'" stroke-width="1.8"/>';
  }
  return '';
}
function lkGlSvg(g){
  if(!g) return ''; var c=g.c||'#2a2c33';
  switch(g.k){
    case 'rd': return '<circle cx="20.4" cy="18" r="3.4" fill="rgba(255,255,255,.25)" stroke="'+c+'" stroke-width="1.3"/><circle cx="27.6" cy="18" r="3.4" fill="rgba(255,255,255,.25)" stroke="'+c+'" stroke-width="1.3"/><path d="M23.8 18 H24.2" stroke="'+c+'" stroke-width="1.3"/>';
    case 'sq': return '<rect x="16.4" y="15.6" width="7" height="5" rx="1" fill="rgba(255,255,255,.25)" stroke="'+c+'" stroke-width="1.3"/><rect x="24.6" y="15.6" width="7" height="5" rx="1" fill="rgba(255,255,255,.25)" stroke="'+c+'" stroke-width="1.3"/>';
    case 'sun': return '<path d="M15.5 16.5 H32.5" stroke-width="1.4"/><path d="M15.5 16.5 H22.5 Q22.5 21 19 21 Q15.5 21 15.5 16.5Z M25.5 16.5 H32.5 Q32.5 21 29 21 Q25.5 21 25.5 16.5Z" fill="'+c+'" stroke-width="1.1"/>';
    case 'heart': var ht=function(x){ return '<path d="M'+x+' 21 L'+(x-3.6)+' 17.4 Q'+(x-4.2)+' 14.2 '+(x-1.6)+' 14.6 Q'+x+' 15 '+x+' 16.4 Q'+x+' 15 '+(x+1.6)+' 14.6 Q'+(x+4.2)+' 14.2 '+(x+3.6)+' 17.4Z" fill="'+c+'" stroke-width="1"/>'; }; return ht(20.2)+ht(27.8)+'<path d="M23.6 16.4 H24.4" stroke-width="1.2"/>';
    case 'star': var sr=function(x){ return '<path d="M'+x+' 13.6 L'+(x+1.3)+' 16.5 L'+(x+4.2)+' 16.8 L'+(x+2)+' 18.8 L'+(x+2.7)+' 21.8 L'+x+' 20.2 L'+(x-2.7)+' 21.8 L'+(x-2)+' 18.8 L'+(x-4.2)+' 16.8 L'+(x-1.3)+' 16.5Z" fill="'+c+'" stroke-width="1"/>'; }; return sr(20.2)+sr(27.8);
    case 'mono': return '<circle cx="27.6" cy="18" r="3.6" fill="rgba(255,255,255,.3)" stroke="'+c+'" stroke-width="1.4"/><path d="M30.5 20 Q33 26 30 31" fill="none" stroke="'+c+'" stroke-width="1"/>';
    case 'patch': return '<path d="M15 12 L33.5 21" stroke-width="1.3"/><path d="M24.5 15.5 Q31 14.5 31 18.5 Q30 22 26 21.5 Q24 19 24.5 15.5Z" fill="'+c+'" stroke-width="1"/>';
    case 'nose': return '<circle cx="24" cy="21" r="2.8" fill="'+c+'" stroke-width="1.1"/><circle cx="23" cy="20" r=".8" fill="#fff" stroke="none"/>';
    case 'gog': return '<path d="M13.5 18 H34.5" stroke="'+c+'" stroke-width="2.4"/><rect x="16" y="15" width="7.4" height="6" rx="3" fill="rgba(120,200,255,.55)" stroke-width="1.3"/><rect x="24.6" y="15" width="7.4" height="6" rx="3" fill="rgba(120,200,255,.55)" stroke-width="1.3"/>';
  }
  return '';
}
function lkAcHead(a){
  if(!a) return '';
  if(a.k==='hs'||a.k==='mic') return '<path d="M13.5 18 Q13.5 4.5 24 4.5 Q34.5 4.5 34.5 18" fill="none" stroke-width="2.4"/><rect x="10.5" y="14.5" width="5" height="8" rx="2" fill="'+(a.c||'#2f3340')+'"/><rect x="32.5" y="14.5" width="5" height="8" rx="2" fill="'+(a.c||'#2f3340')+'"/>'+(a.k==='mic'?'<path d="M13 21 Q15 26 20 25.5" fill="none" stroke-width="1.6"/><circle cx="20.5" cy="25.4" r="1.7" fill="#9aa3ad" stroke-width="1"/>':'');
  return '';
}
/* 목·가슴 소품 (몸 좌표 46×76) */
function lkAcBody(a){
  if(!a) return ''; var c=a.c||'#e04848';
  switch(a.k){
    case 'star': return '<path d="M15 34.5 L16.1 37.2 L19 37.2 L16.7 39 L17.6 41.8 L15 40.1 L12.4 41.8 L13.3 39 L11 37.2 L13.9 37.2Z" fill="#ffd23f" stroke-width="1"/>';
    case 'sc': case 'cs': return '<path d="M11.5 29 Q23 36 34.5 29 L34.5 33.5 Q23 40 11.5 33.5Z" fill="'+c+'" stroke-width="1.2"/>'+(a.k==='sc'?'<path d="M27 34.5 L30.5 46 L25.5 46 L24.5 35.5Z" fill="'+c+'" stroke-width="1.2"/><path d="M26 44 H30" stroke="'+lkDk(c)+'" stroke-width="1.2"/>':'<path d="M23 35 L20 41 L26 41Z" fill="'+c+'" stroke-width="1"/>');
    case 'bt': return '<path d="M23 32.5 L17 29.5 L17 35.5Z M23 32.5 L29 29.5 L29 35.5Z" fill="'+c+'" stroke-width="1.1"/><circle cx="23" cy="32.5" r="1.6" fill="'+c+'" stroke-width="1"/>';
    case 'nk': var s='<path d="M15.5 30.5 Q23 40 30.5 30.5" fill="none" stroke="#e8e8f0" stroke-width="1"/>'; for(var i=0;i<7;i++){ var t=i/6, x=15.5+15*t, y=30.5+9.5*Math.sin(Math.PI*t)*0.9; s+='<circle cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="1.3" fill="'+(a.c||'#fff')+'" stroke-width=".6"/>'; } return s;
    case 'md': return '<path d="M18 30 L23 41 L28 30" fill="none" stroke="#e04848" stroke-width="2.6"/><circle cx="23" cy="44" r="4.2" fill="#ffd23f" stroke-width="1.2"/><path d="M23 41.8 L23.8 43.4 L25.4 43.5 L24.2 44.6 L24.6 46.2 L23 45.3 L21.4 46.2 L21.8 44.6 L20.6 43.5 L22.2 43.4Z" fill="#fff3a0" stroke="none"/>';
    case 'id': return '<path d="M17 30 L21 41 M29 30 L25 41" stroke="'+c+'" stroke-width="1.6"/><rect x="18.5" y="40" width="9" height="11" rx="1.5" fill="#fff" stroke-width="1.1"/><rect x="18.5" y="40" width="9" height="3" fill="'+c+'" stroke="none"/><circle cx="23" cy="46.5" r="1.8" fill="#ffcf9e" stroke="none"/>';
  }
  return '';
}
/* 가방 · 날개 (back: 몸 뒤에 그리는 것) */
function lkBagSvg(b,back){
  if(!b) return ''; var c=b.c||'#a0683d', dk=lkDk(c);
  var wing=function(f1,f2,shape){ var L;
    if(shape==='a') L='M12 36 Q-6 18 -14 30 Q-8 34 -12 40 Q-4 42 -6 48 Q4 46 12 42Z';
    else if(shape==='b') L='M12 38 Q-8 16 -12 32 Q-10 40 0 40 Q-10 46 -6 54 Q4 52 12 42Z';
    else L='M12 36 L-2 22 L-4 30 L-12 28 L-8 36 L-16 38 L-6 44 L-8 50 L12 42Z';
    var R=L.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g,function(m,x,y){ return (46-parseFloat(x))+' '+y; });
    return '<path d="'+L+'" fill="'+f1+'" stroke-width="1.3"/><path d="'+R+'" fill="'+(f2||f1)+'" stroke-width="1.3"/>'; };
  if(back){
    if(b.k==='wga') return wing('#fff','#fff','a')+'<path d="M2 32 Q-4 34 -8 37 M2 38 Q-2 40 -4 44 M44 32 Q50 34 54 37 M44 38 Q48 40 50 44" fill="none" stroke="#d5dbe6" stroke-width="1.2"/>';
    if(b.k==='wgd') return wing(c,c,'d');
    if(b.k==='wgb') return wing(c,b.c2||'#7fc4ff','b')+'<circle cx="-4" cy="32" r="2.2" fill="#fff" stroke="none" opacity=".8"/><circle cx="50" cy="32" r="2.2" fill="#fff" stroke="none" opacity=".8"/>';
    if(b.k==='bp') return '<rect x="3.5" y="31" width="39" height="22" rx="6" fill="'+c+'" stroke-width="1.3"/>';
    if(b.k==='cp') return '<rect x="4" y="18" width="38" height="36" rx="6" fill="'+c+'" stroke-width="1.3"/><rect x="6" y="11" width="34" height="8" rx="4" fill="#5fa8ff" stroke-width="1.3"/><path d="M14 11 V19 M32 11 V19" stroke-width="1"/>';
    return '';
  }
  switch(b.k){
    case 'cb': return '<path d="M34 30 L11 51" stroke-width="3.6"/><path d="M34 30 L11 51" stroke="'+c+'" stroke-width="2"/><rect x="4" y="48" width="13" height="10" rx="2" fill="'+c+'" stroke-width="1.2"/><path d="M4 51.5 H17" stroke="'+dk+'" stroke-width="1.2"/>';
    case 'bp': case 'cp': return '<path d="M13 30 V51 M33 30 V51" stroke-width="4.2"/><path d="M13 30 V51 M33 30 V51" stroke="'+(b.k==='cp'?lkDk(c,0.9):c)+'" stroke-width="2.6"/>';
    case 'bc': return '<path d="M40 57 Q43 53 46 57" fill="none" stroke-width="1.6"/><rect x="36" y="57" width="14" height="10" rx="1.6" fill="'+c+'" stroke-width="1.2"/><path d="M36 60.5 H50" stroke="'+dk+'" stroke-width="1"/><rect x="42" y="59.5" width="2.4" height="2.4" fill="#ffd23f" stroke-width=".6"/>';
    case 'bx': return '<rect x="34" y="49" width="15" height="12" rx="1" fill="'+c+'" stroke-width="1.2"/><path d="M41.5 49 V61" stroke="#f6e3bd" stroke-width="2.4"/>';
    case 'pch': return '<path d="M5 50 Q2 60 10 60 Q18 60 15 50 Q13 47 10 48 Q7 47 5 50Z" fill="'+c+'" stroke-width="1.2"/><path d="M6.5 50 Q10 52 13.5 50" fill="none" stroke="#ffd23f" stroke-width="1.6"/><circle cx="10" cy="55" r="1.6" fill="#ffd23f" stroke-width=".7"/>';
    case 'bsk': return '<path d="M38 53 Q43 45 48 53" fill="none" stroke="'+c+'" stroke-width="1.8"/><path d="M36 53 H50 L48 62 H38Z" fill="'+c+'" stroke-width="1.2"/><path d="M37 56 H49 M38 59 H48" stroke="'+lkDk(c)+'" stroke-width="1"/><circle cx="42" cy="51.5" r="2" fill="#ff5d6c" stroke-width=".8"/>';
    case 'tube': return '<ellipse cx="23" cy="56" rx="21" ry="6" fill="'+c+'" stroke-width="1.3"/><ellipse cx="23" cy="55" rx="12" ry="2.6" fill="rgba(0,0,0,.2)" stroke="none"/><path d="M7 53 L9 59 M23 50 V62 M39 53 L37 59" stroke="#fff" stroke-width="2.4"/>';
  }
  return '';
}
/* 펫 */
function lkPetSvg(k){
  var e=function(x,y){ return '<circle cx="'+x+'" cy="'+y+'" r="1.3" fill="'+AO+'" stroke="none"/>'; };
  switch(k){
    case 'chick': return svA(36,34,'<ellipse cx="18" cy="22" rx="11" ry="10" fill="#ffe14d"/><path d="M27 21 L33 23 L27 25Z" fill="#ff9a3d" stroke-width="1.2"/>'+e(22,18)+'<path d="M12 30 V33 M20 30 V33" stroke="#ff9a3d" stroke-width="2"/><path d="M16 11 Q18 6 20 11" fill="none" stroke-width="1.6"/>');
    case 'ham': return svA(40,32,'<ellipse cx="20" cy="20" rx="15" ry="10" fill="#f0b46a"/><ellipse cx="22" cy="23" rx="9" ry="6" fill="#fff4e0" stroke="none"/><circle cx="10" cy="11" r="3.4" fill="#f0b46a"/><circle cx="26" cy="10" r="3.4" fill="#f0b46a"/>'+e(13,17)+e(25,17)+'<circle cx="19" cy="20" r="1" fill="#ff8fa3" stroke="none"/>');
    case 'dog': return arDog();
    case 'cat': return AR_EV.cat();
    case 'rab': return svA(40,40,'<path d="M14 18 Q10 2 15 2 Q19 4 18 18Z M24 18 Q24 2 29 3 Q32 6 27 19Z" fill="#fff"/><path d="M15 14 Q13 6 15 5 M27 14 Q28 7 29 6" fill="none" stroke="#ffb3c7" stroke-width="2"/><ellipse cx="21" cy="28" rx="14" ry="10" fill="#fff"/>'+e(16,25)+e(26,25)+'<circle cx="21" cy="29" r="1.2" fill="#ff8fa3" stroke="none"/>');
    case 'pen': return svA(32,40,'<ellipse cx="16" cy="23" rx="11" ry="14" fill="#2f3340"/><ellipse cx="16" cy="26" rx="7" ry="10" fill="#fff" stroke="none"/>'+e(12,16)+e(20,16)+'<path d="M14 19 L18 19 L16 22Z" fill="#ffb02e" stroke-width="1"/><path d="M10 37 H14 M18 37 H22" stroke="#ffb02e" stroke-width="2.4"/>');
    case 'fox': return svA(48,36,'<path d="M34 24 Q46 20 44 8 Q40 18 32 18Z" fill="#ff8a3d"/><ellipse cx="24" cy="24" rx="12" ry="8" fill="#ff8a3d"/><path d="M6 18 L8 5 L13 11 L17 5 L19 18 Q12 24 6 18Z" fill="#ff8a3d"/><path d="M8 18 Q12 22 17 18 L12 20Z" fill="#fff" stroke="none"/>'+e(10,14)+e(16,14)+'<path d="M17 30 V34 M29 30 V34" stroke-width="2.4"/>');
    case 'pan': return svA(40,36,'<ellipse cx="20" cy="25" rx="14" ry="10" fill="#fff"/><circle cx="20" cy="14" r="10" fill="#fff"/><circle cx="12" cy="6" r="3.4" fill="#2f3340"/><circle cx="28" cy="6" r="3.4" fill="#2f3340"/><ellipse cx="16" cy="14" rx="2.6" ry="3.2" fill="#2f3340" stroke="none"/><ellipse cx="24" cy="14" rx="2.6" ry="3.2" fill="#2f3340" stroke="none"/><circle cx="16" cy="14" r="1" fill="#fff" stroke="none"/><circle cx="24" cy="14" r="1" fill="#fff" stroke="none"/><path d="M8 28 Q8 34 13 34 M32 28 Q32 34 27 34" fill="none" stroke="#2f3340" stroke-width="3.4"/>');
    case 'shiba': return svA(50,40,'<rect x="16" y="27" width="5" height="10" rx="2" fill="#e08a3c"/><rect x="34" y="27" width="5" height="10" rx="2" fill="#e08a3c"/><ellipse cx="28" cy="24" rx="15" ry="8" fill="#e8964a"/><path d="M42 20 Q50 16 46 10 Q44 16 40 17Z" fill="#e8964a"/><circle cx="12" cy="17" r="8.5" fill="#e8964a"/><path d="M6 11 L6 3 L11 8Z M14 8 L18 3 L18 11Z" fill="#e8964a"/><path d="M5 19 Q12 25 19 19 Q12 22 5 19Z" fill="#fff" stroke="none"/>'+e(9,16)+e(15,16)+'<circle cx="12" cy="20" r="1.2" fill="'+AO+'" stroke="none"/>');
    case 'robo': return svA(50,40,'<rect x="16" y="28" width="4" height="9" fill="#9aa3ad"/><rect x="34" y="28" width="4" height="9" fill="#9aa3ad"/><rect x="12" y="16" width="30" height="14" rx="5" fill="#dfe5ee"/><path d="M42 20 L48 14" stroke-width="2"/><circle cx="48" cy="13" r="2" fill="#ff5d6c" stroke-width="1"/><rect x="2" y="8" width="16" height="13" rx="4" fill="#dfe5ee"/><rect x="4" y="11" width="12" height="6" rx="3" fill="#2f3340" stroke-width="1"/><circle cx="7.5" cy="14" r="1.4" fill="#5fe0ff" stroke="none"/><circle cx="12.5" cy="14" r="1.4" fill="#5fe0ff" stroke="none"/><path d="M6 8 L5 3 M14 8 L15 3" stroke-width="1.6"/>');
    case 'drg': return svA(48,40,'<path d="M22 18 Q14 4 28 6 Q24 12 30 16Z" fill="#a6e36b"/><path d="M34 28 Q46 30 44 20 Q42 26 34 24Z" fill="#5fbf5a"/><ellipse cx="26" cy="27" rx="12" ry="9" fill="#5fbf5a"/><ellipse cx="26" cy="30" rx="7" ry="5" fill="#d8f5b0" stroke="none"/><circle cx="12" cy="18" r="8" fill="#5fbf5a"/><path d="M8 11 L7 6 L11 9Z M15 10 L17 5 L18 10Z" fill="#ffd23f" stroke-width="1"/>'+e(10,17)+e(15,17)+'<path d="M5 21 Q8 23 10 21" fill="none" stroke-width="1.2"/><path d="M20 35 V38 M31 35 V38" stroke-width="2.4"/>');
    case 'uni': return svA(50,44,'<rect x="16" y="30" width="4" height="12" rx="2" fill="#fff"/><rect x="32" y="30" width="4" height="12" rx="2" fill="#fff"/><ellipse cx="26" cy="27" rx="15" ry="8" fill="#fff"/><path d="M40 24 Q48 26 46 36 Q42 30 39 29Z" fill="#ff8fc3"/><path d="M14 26 L10 10 Q16 6 20 12 L20 24Z" fill="#fff"/><path d="M12 12 L13 2 L16 10Z" fill="#ffd23f" stroke-width="1.2"/><path d="M18 10 Q22 14 20 22 Q24 16 23 10Z" fill="#b48ae8" stroke-width="1"/>'+e(13,15));
    case 'rud': return svA(48,40,'<rect x="16" y="28" width="4" height="10" rx="2" fill="#8a5a3b"/><rect x="32" y="28" width="4" height="10" rx="2" fill="#8a5a3b"/><ellipse cx="27" cy="25" rx="14" ry="8" fill="#a8703f"/><circle cx="12" cy="18" r="8" fill="#a8703f"/><path d="M8 11 L5 3 L2 4 M6 6 L3 2 M15 10 L18 3 L22 4 M17 6 L20 1" fill="none" stroke="#7a4b2a" stroke-width="2.2"/><circle cx="5" cy="20" r="2.8" fill="#ff3b3b" stroke-width="1"/>'+e(11,16));
    case 'snow': return svA(36,44,'<circle cx="18" cy="31" r="11" fill="#fff"/><circle cx="18" cy="14" r="8" fill="#fff"/><path d="M12 8 H24 M14 8 V1 H22 V8" fill="#2f3340" stroke-width="1.6"/><path d="M18 15 L24 16 L18 17Z" fill="#ff8a3d" stroke-width="1"/>'+e(15,12)+e(21,12)+'<path d="M11 21 Q18 25 25 21" fill="none" stroke="#e04848" stroke-width="3"/><circle cx="18" cy="29" r="1.2" fill="'+AO+'" stroke="none"/><circle cx="18" cy="34" r="1.2" fill="'+AO+'" stroke="none"/>');
    case 'tig': return svA(48,38,'<rect x="16" y="27" width="5" height="9" rx="2" fill="#ff9a3d"/><rect x="32" y="27" width="5" height="9" rx="2" fill="#ff9a3d"/><ellipse cx="27" cy="23" rx="14" ry="8" fill="#ff9a3d"/><path d="M22 16 L24 22 M28 15 L29 22 M34 16 L33 22" stroke-width="1.8"/><path d="M40 20 Q48 16 46 8" fill="none" stroke="#ff9a3d" stroke-width="4"/><circle cx="12" cy="16" r="9" fill="#ff9a3d"/><circle cx="6" cy="8" r="3" fill="#ff9a3d"/><circle cx="18" cy="8" r="3" fill="#ff9a3d"/><path d="M9 21 Q12 24 15 21" fill="#fff" stroke-width="1"/>'+e(9,15)+e(15,15)+'<path d="M12 9 V12" stroke-width="1.4"/>');
  }
  return '';
}
/* 탈것 꾸미기 스티커 (탈것 그림 위에 겹쳐요) */
function lkVehSvg(k){
  switch(k){
    case 'star': return svA(64,48,'<path d="M24 14 L26 19 L31 19 L27 22 L29 27 L24 24 L19 27 L21 22 L17 19 L22 19Z" fill="#ffd23f" stroke-width="1.4"/><path d="M38 20 L39 22.5 L41.5 22.5 L39.5 24 L40.3 26.6 L38 25 L35.7 26.6 L36.5 24 L34.5 22.5 L37 22.5Z" fill="#fff3a0" stroke-width="1.2"/>');
    case 'heart': return svA(64,48,'<path d="M30 28 L23 21 Q21 16 25 15 Q28 15 30 18 Q32 15 35 15 Q39 16 37 21Z" fill="#ff5d8a" stroke-width="1.4"/><path d="M42 22 L39 19 Q38 17 40 16.6 Q41.4 16.6 42 18 Q42.6 16.6 44 16.6 Q46 17 45 19Z" fill="#ffb3c7" stroke-width="1"/>');
    case 'fire': return svA(64,48,'<path d="M14 30 Q20 22 18 14 Q26 20 26 26 Q30 20 28 12 Q38 20 34 30 Q42 26 40 18 Q48 26 42 32 Z" fill="#ff8a3d" stroke-width="1.4"/><path d="M22 30 Q26 26 25 22 Q30 26 30 30 Q34 28 34 24 Q38 28 35 31Z" fill="#ffd23f" stroke="none"/>');
    case 'bolt': return svA(64,48,'<path d="M30 10 L22 26 L29 26 L25 38 L38 20 L31 20 L35 10Z" fill="#ffd23f" stroke-width="1.4"/>');
    case 'ribbon': return svA(64,48,'<path d="M32 8 Q22 0 22 8 Q22 14 32 10 Q42 14 42 8 Q42 0 32 8Z" fill="#ff5d8a" stroke-width="1.4"/><path d="M32 10 L28 20 M32 10 L36 20" stroke="#ff5d8a" stroke-width="3"/><circle cx="32" cy="9" r="2.4" fill="#ff5d8a" stroke-width="1.2"/>');
    case 'flag': return svA(64,48,'<path d="M46 34 V-2" stroke-width="2"/><path d="M46 -2 L62 2 L58 7 L62 12 L46 12Z" fill="#22252c" stroke-width="1.4"/><circle cx="53" cy="5" r="2.4" fill="#fff" stroke="none"/>');
    case 'bal': return svA(64,48,'<path d="M48 30 Q46 18 40 8 M48 30 Q50 16 54 4 M48 30 Q52 20 60 12" fill="none" stroke-width="1.2"/><ellipse cx="40" cy="5" rx="5" ry="6" fill="#ff5d6c" stroke-width="1.3"/><ellipse cx="54" cy="0" rx="5" ry="6" fill="#ffd23f" stroke-width="1.3"/><ellipse cx="61" cy="8" rx="5" ry="6" fill="#5fa8ff" stroke-width="1.3"/>');
    case 'xmas': return svA(64,48,'<path d="M6 12 Q20 20 32 12 Q44 20 58 12" fill="none" stroke="#2f5d3a" stroke-width="1.6"/><circle cx="12" cy="15" r="2.4" fill="#ff5d6c" stroke-width="1"/><circle cx="22" cy="17" r="2.4" fill="#ffd23f" stroke-width="1"/><circle cx="32" cy="14" r="2.4" fill="#5fe0ff" stroke-width="1"/><circle cx="42" cy="17" r="2.4" fill="#5fbf5a" stroke-width="1"/><circle cx="52" cy="15" r="2.4" fill="#ff8fc3" stroke-width="1"/>');
  }
  return '';
}
/* 몸 겉에 겹치는 그림 세 장 (뒤 · 무늬 · 앞)과 머리 겹침 */
function lkOv(body,vb,w,h){ return '<svg class="mn-ov" viewBox="'+vb+'" width="'+w+'" height="'+h+'" aria-hidden="true" focusable="false" overflow="visible"><g stroke="'+AO+'" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round">'+body+'</g></svg>'; }
function lkManInner(){
  return '<i class="mn-pet"></i><div class="mn-b">'+
    '<i class="mn-ovw mn-bkl"></i>'+
    '<i class="mn-lg l"></i><i class="mn-lg r"></i><i class="mn-skt"></i><i class="mn-bd"><i class="mn-tie"></i></i>'+
    '<i class="mn-ovw mn-ptl"></i>'+
    '<i class="mn-ar l"></i><i class="mn-ar r"></i>'+
    '<i class="mn-ovw mn-frl"></i>'+
    '<i class="mn-hh"><i class="mn-hb"></i><i class="mn-hr"></i><i class="mn-ey"></i><i class="mn-bl"></i><i class="mn-mo"></i><i class="mn-ovh"></i></i>'+
    '</div><i class="mn-sh"></i>';
}
function lkSet1(el,html){ if(el&&el._h!==html){ el._h=html; el.innerHTML=html; } }
function lkApply(m,rk,L,tr){
  if(!m) return; var k=lkLook(rk,L,tr), i, t=k.top, b=k.bot, sh=k.sh;
  m.style.setProperty('--u',t.c); m.style.setProperty('--ua',t.arm||t.c); m.style.setProperty('--h','transparent'); m.style.setProperty('--t','transparent');
  m.style.setProperty('--sk',k.sk); m.style.setProperty('--hc',k.hair); m.style.setProperty('--gv',k.gv?k.gv.c:k.sk); m.style.setProperty('--pc',b.c);
  var cover=!!(k.hat&&LK_COVER[k.hat.k]);
  m.classList.toggle('cap',cover); m.classList.toggle('fe',k.fe); m.classList.toggle('lg',!!(LK_TK[t.k]||{}).long);
  m.classList.toggle('sk',b.k==='sk'); m.classList.toggle('ls',b.k==='ls'); m.classList.toggle('gvb',!!(k.gv&&k.gv.k==='box')); m.classList.toggle('gvg',!!(k.gv&&k.gv.glow));
  m.classList.toggle('nin',!!(k.hat&&(k.hat.k==='nin'||k.hat.k==='knt'))); m.classList.toggle('sp',!!t.sp); m.classList.toggle('tie',false);
  for(i=0;i<LK_HS.length;i++) m.classList.toggle('hs'+i,k.hs===i);
  var lgBg=b.k==='sr'?'linear-gradient('+b.c+' 0 45%,var(--sk) 45%)':(b.k==='sk'||b.k==='ls'?'linear-gradient('+b.c+' 0 10%,var(--sk) 10%)':(b.c2?'linear-gradient(90deg,'+b.c+' 0 60%,'+b.c2+' 60% 80%,'+b.c+' 80%)':b.c));
  var shH=sh.k==='bo'?9:(sh.k==='hi'?7:(sh.k==='sl'?3:5)), shBx='inset 0 -'+shH+'px 0 '+sh.c+(sh.k==='hi'&&sh.c2?',inset 0 -'+(shH-2)+'px 0 '+sh.c2+',inset 0 -'+(shH-3)+'px 0 '+sh.c:'')+(sh.k==='dr'?',inset 2px -6px 0 rgba(255,255,255,.18)':'')+',0 0 0 1.4px #2b1d16';
  m.querySelectorAll('.mn-lg').forEach(function(l){ l.style.background=lgBg; l.style.boxShadow=shBx; });
  var g=function(c){ return m.querySelector(c); }, bb=lkBagSvg(k.bag,true);
  lkSet1(g('.mn-bkl'),bb?lkOv(bb,'0 0 46 76',46,76):'');
  lkSet1(g('.mn-ptl'),lkOv(lkTopSvg(t),'0 0 46 76',46,76));
  var fr=lkAcBody(k.ac)+lkBagSvg(k.bag,false);
  lkSet1(g('.mn-frl'),fr?lkOv(fr,'0 0 46 76',46,76):'');
  var hd=lkGlSvg(k.gl)+lkHatSvg(k.hat)+lkAcHead(k.ac);
  lkSet1(g('.mn-ovh'),hd?lkOv(hd,'0 0 48 56',62.4,72.8):'');
  lkSet1(g('.mn-pet'),k.pt?lkPetSvg(k.pt.k):'');
  if(m.id==='cgMan') lkScene(k);
}
/* 메인 화면: 배경 · 탈것 꾸미기 */
function lkScene(k){
  k=k||lkLook(lkRank());
  var bx=$('#cgBgx'); if(bx){ var bk=k.bk?k.bk.k:''; if(bx.getAttribute('data-k')!==bk) bx.setAttribute('data-k',bk); }
  var ve=$('#cgVeh'); if(ve){
    var vk=k.vh?k.vh.k:''; if(ve.getAttribute('data-vx')!==vk){ ve.setAttribute('data-vx',vk);
      var x=ve.querySelector('.cg-vx'); if(!x){ x=document.createElement('i'); x.className='cg-vx'; x.setAttribute('aria-hidden','true'); ve.appendChild(x); }
      x.innerHTML=lkVehSvg(vk); }
  }
}
/* 만화·데이트·여행 그림 속 내 모습 (SVG 48×56) */
function lkArt(rk,L,tr){
  var k=lkLook(rk,L,tr), sk=k.sk, hc=k.hair, b=k.bot, sh=k.sh, t=k.top, s='', TR='translate(8.19 7.74) scale(.6875 .6087)';
  var back={2:'<path d="M13 15 Q12 27 15 29 L33 29 Q36 27 35 15Z" fill="'+hc+'"/>',3:'<path d="M13 14 Q10 32 13 40 L35 40 Q38 32 35 14Z" fill="'+hc+'"/>',4:'<path d="M33 12 Q44 14 41 30 Q37 23 33 19Z" fill="'+hc+'"/>',5:'<path d="M14 16 Q4 20 8 33 Q12 27 15 22Z M34 16 Q44 20 40 33 Q36 27 33 22Z" fill="'+hc+'"/>'}[k.hs]||'';
  var cover=k.hat&&LK_COVER[k.hat.k], bb=lkBagSvg(k.bag,true);
  if(bb) s+='<g transform="'+TR+'" stroke-width="1.6">'+bb+'</g>';
  if(!cover) s+=back;
  var shH=sh.k==='bo'?6:(sh.k==='hi'?5:(sh.k==='sl'?2:3.4));
  if(b.k==='ls') s+='<path d="M15 38 H33 L35 53 H13Z" fill="'+b.c+'"/>';
  else if(b.k==='sk') s+='<path d="M15 38 H33 L36 48 H12Z" fill="'+b.c+'"/><rect x="18" y="46" width="4" height="8" rx="2" fill="'+sk+'"/><rect x="26" y="46" width="4" height="8" rx="2" fill="'+sk+'"/>';
  else if(b.k==='sr') s+='<rect x="17" y="40" width="5" height="7" rx="2" fill="'+b.c+'"/><rect x="25" y="40" width="5" height="7" rx="2" fill="'+b.c+'"/><rect x="18" y="46" width="3.4" height="8" rx="1.6" fill="'+sk+'"/><rect x="26" y="46" width="3.4" height="8" rx="1.6" fill="'+sk+'"/>';
  else s+='<rect x="17" y="40" width="5" height="14" rx="2" fill="'+b.c+'"/><rect x="25" y="40" width="5" height="14" rx="2" fill="'+b.c+'"/>';
  s+='<rect x="16.5" y="'+(54-shH)+'" width="6" height="'+shH+'" rx="1.4" fill="'+sh.c+'"/><rect x="24.5" y="'+(54-shH)+'" width="6" height="'+shH+'" rx="1.4" fill="'+sh.c+'"/>';
  var lg=(LK_TK[t.k]||{}).long;
  s+='<g transform="'+TR+'" stroke-width="1.6"><rect x="7" y="30" width="32" height="'+(lg?42:29)+'" rx="9" fill="'+t.c+'" stroke-width="2.4"/>'+lkTopSvg(t)+lkAcBody(k.ac)+lkBagSvg(k.bag,false)+'</g>';
  s+='<circle cx="24" cy="17" r="10" fill="'+sk+'"/>';
  var front={0:'<path d="M14 15 Q15 6 24 6 Q34 6 34 14 Q28 10 20 12 Q16 13 14 15Z" fill="'+hc+'"/>',1:'<path d="M14 15 L13 7 L18 10 L20 3 L24 8 L28 2 L30 9 L35 6 L34 15 Q28 11 20 12Z" fill="'+hc+'"/>',
    6:'<path d="M15 13 Q16 7 24 7 Q32 7 33 13 Q28 10 24 10 Q19 10 15 13Z" fill="'+hc+'" opacity=".8"/>',7:'<path d="M13 16 Q11 8 17 6 Q20 2 25 4 Q30 2 32 6 Q37 8 35 16 Q30 11 24 11 Q18 11 13 16Z" fill="'+hc+'"/><circle cx="15" cy="9" r="3" fill="'+hc+'" stroke-width="1.2"/><circle cx="33" cy="9" r="3" fill="'+hc+'" stroke-width="1.2"/>'};
  if(!cover) s+=front[k.hs]||'<path d="M14 16 Q14 6 24 6 Q34 6 34 16 Q30 10 26 11 Q22 9 18 12 Q16 13 14 16Z" fill="'+hc+'"/>';
  s+='<circle cx="20" cy="18" r="1.4" fill="'+AO+'" stroke="none"/><circle cx="27" cy="18" r="1.4" fill="'+AO+'" stroke="none"/>';
  if(k.fe) s+='<path d="M18 16 L17 15 M29 16 L30 15" stroke-width="1.2"/><circle cx="17" cy="21" r="1.8" fill="#ff9aa8" stroke="none" opacity=".8"/><circle cx="31" cy="21" r="1.8" fill="#ff9aa8" stroke="none" opacity=".8"/>';
  s+='<g stroke-width="1.6">'+lkGlSvg(k.gl)+lkHatSvg(k.hat)+lkAcHead(k.ac)+'</g>';
  return svA(48,56,s);
}
var LK_CSS0=[
'.cg-man{--sk:#f4c8a0;--hc:#3a2a20;--ua:var(--u);--gv:var(--sk);--pc:#2b2f3a}',
'.cg-man .mn-hh{background:var(--sk)}.cg-man .mn-ar::after{background:var(--gv)}',
'.cg-man .mn-ar{background:#555;background:color-mix(in srgb,var(--ua) 84%,#000)}',
'.cg-man.gvb .mn-ar::after{width:11px;height:11px;left:-1.5px;bottom:-5px}',
'.cg-man.gvg .mn-ar::after{box-shadow:0 0 0 1.4px #2b1d16,0 0 6px 2px rgba(255,214,80,.85)}',
'.cg-man .mn-hh::before{display:none!important}',
'.cg-man .mn-cap,.cg-man .mn-ac,.cg-man .mn-cr,.cg-man .mn-bw,.cg-man .mn-tie{display:none!important}',
'.cg-man .mn-ovw{left:0;top:0;width:46px;height:76px;line-height:0;pointer-events:none}.cg-man .mn-bkl{z-index:-1}',
'.cg-man svg.mn-ov{position:absolute;left:0;top:0;overflow:visible}',
'.cg-man .mn-ovh{left:-18.2px;top:-9.1px;width:62.4px;height:72.8px;line-height:0;pointer-events:none;z-index:2}',
'.cg-man.nin .mn-mo{opacity:0}.cg-man.nin .mn-hh::after{opacity:0}',
'.cg-man.lg .mn-bd{bottom:4px;height:42px;border-radius:12px 12px 8px 8px}',
'.cg-man .mn-pet{left:-34px;bottom:-3px;font-size:26px;line-height:0;z-index:2;animation:lkPetB 1.6s ease-in-out infinite}',
'.cg-man .mn-pet:empty{display:none}',
'@keyframes lkPetB{0%,100%{transform:translateY(0)}45%{transform:translateY(-5px) rotate(-4deg)}60%{transform:translateY(0)}}',
'.cg-man .mn-hr{left:1px;top:-2px;width:24px;height:10px;border-radius:12px 12px 4px 4px;background:var(--hc)}',
'.cg-man.cap .mn-hr{display:none}',
'.cg-man .mn-hb{display:none;z-index:-1;background:var(--hc)}',
'.cg-man.hs1 .mn-hr{left:-1px;top:-7px;width:28px;height:15px;border-radius:0 0 4px 4px;clip-path:polygon(0 100%,4% 30%,18% 55%,28% 5%,42% 45%,55% 0,66% 45%,80% 10%,88% 50%,100% 25%,100% 100%)}',
'.cg-man.hs2 .mn-hr,.cg-man.hs3 .mn-hr,.cg-man.hs5 .mn-hr{left:0;top:-2px;width:26px;height:11px;border-radius:13px 13px 2px 6px}',
'.cg-man.hs2 .mn-hb{display:block;left:-4px;top:2px;width:34px;height:23px;border-radius:14px 14px 8px 8px}',
'.cg-man.hs3 .mn-hb{display:block;left:-6px;top:2px;width:38px;height:42px;border-radius:16px 16px 10px 10px}',
'.cg-man.hs4 .mn-hb{display:block;left:22px;top:3px;width:10px;height:22px;border-radius:50% 50% 45% 45%;transform:rotate(-14deg)}',
'.cg-man.hs5 .mn-hb{display:block;left:-7px;top:9px;width:9px;height:15px;border-radius:50%;box-shadow:31px 0 0 var(--hc)}',
'.cg-man.cap .mn-hb{display:none!important}',
'.cg-man.hs6 .mn-hr{left:3px;top:-1px;width:20px;height:6px;border-radius:10px 10px 3px 3px;opacity:.75}',
'.cg-man.hs7 .mn-hr{left:-1px;top:-4px;width:28px;height:12px;border-radius:14px 14px 6px 6px;box-shadow:-3px 4px 0 -1px var(--hc),3px 4px 0 -1px var(--hc),0 -3px 0 -1px var(--hc)}',
'.cg-man.fe .mn-ey::before{content:"";position:absolute;left:-1px;top:-2px;width:2px;height:2px;background:#2a2a2a;border-radius:1px;box-shadow:9px 0 0 #2a2a2a}',
'.cg-man .mn-bl{display:none;left:3px;top:15px;width:5px;height:3px;border-radius:50%;background:#ff9aa8;opacity:.75;box-shadow:15px 0 0 #ff9aa8}',
'.cg-man.fe .mn-bl{display:block}',
'.cg-man.sk .mn-lg,.cg-man.ls .mn-lg{width:7px}.cg-man.sk .mn-lg.l,.cg-man.ls .mn-lg.l{left:15px}.cg-man.sk .mn-lg.r,.cg-man.ls .mn-lg.r{left:24px}',
'.cg-man .mn-skt{display:none;left:9px;bottom:10px;width:28px;height:13px;background:var(--pc);clip-path:polygon(14% 0,86% 0,100% 100%,0 100%);border-radius:0 0 4px 4px}',
'.cg-man.sk .mn-skt{display:block}.cg-man.ls .mn-skt{display:block;bottom:3px;height:20px;left:8px;width:30px}',
/* 메인 화면 배경 */
'.cg-bgx{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .6s}',
'.cg-bgx[data-k]:not([data-k=""]){opacity:1}',
'.cg-bgx::before,.cg-bgx::after{content:"";position:absolute;inset:0}',
'.cg-bgx[data-k="snow"]::after,.cg-bgx[data-k="xmas"]::after{background-image:radial-gradient(circle,#fff 0 1.6px,transparent 2.2px),radial-gradient(circle,#fff 0 1.1px,transparent 1.6px);background-size:46px 52px,31px 37px;animation:lkFall 9s linear infinite}',
'.cg-bgx[data-k="xmas"]::before{background:repeating-linear-gradient(90deg,#ff5d6c 0 6px,transparent 6px 22px,#ffd23f 22px 28px,transparent 28px 44px,#5fe0ff 44px 50px,transparent 50px 66px) 0 6px/100% 6px no-repeat,linear-gradient(180deg,rgba(20,40,90,.28),transparent 60%)}',
'.cg-bgx[data-k="star"]::before{background:linear-gradient(180deg,rgba(18,22,70,.55),rgba(40,30,90,.2) 70%,transparent)}',
'.cg-bgx[data-k="star"]::after{background-image:radial-gradient(circle,#fff6c8 0 1.3px,transparent 2px),radial-gradient(circle,#fff 0 .9px,transparent 1.5px);background-size:53px 41px,29px 33px;animation:lkTw 2.4s ease-in-out infinite alternate}',
'.cg-bgx[data-k="leaf"]::after{background-image:radial-gradient(ellipse 4px 2.5px,#ff8a3d 90%,transparent),radial-gradient(ellipse 3px 2px,#e0524a 90%,transparent),radial-gradient(ellipse 3.5px 2.2px,#ffc93c 90%,transparent);background-size:71px 63px,53px 57px,61px 49px;animation:lkFall 11s linear infinite}',
'.cg-bgx[data-k="leaf"]::before{background:linear-gradient(180deg,rgba(255,150,60,.16),transparent)}',
'.cg-bgx[data-k="heart"]::after{background-image:radial-gradient(circle at 35% 40%,#ff7aa2 0 2px,transparent 2.4px),radial-gradient(circle at 65% 40%,#ff7aa2 0 2px,transparent 2.4px);background-size:58px 54px;animation:lkRise 10s linear infinite}',
'.cg-bgx[data-k="heart"]::before{background:linear-gradient(180deg,rgba(255,150,190,.2),transparent)}',
'.cg-bgx[data-k="sak"]::after{background-image:radial-gradient(ellipse 3.2px 2.2px,#ffb7d0 90%,transparent),radial-gradient(ellipse 2.6px 1.8px,#fff0f6 90%,transparent);background-size:47px 43px,37px 51px;animation:lkFallS 10s linear infinite}',
'.cg-bgx[data-k="sak"]::before{background:linear-gradient(180deg,rgba(255,190,220,.3),transparent 70%)}',
'.cg-bgx[data-k="rain"]::before{background:radial-gradient(circle at 50% 95%,transparent 38%,rgba(255,80,80,.38) 39%,rgba(255,170,60,.38) 42%,rgba(255,230,80,.38) 45%,rgba(90,210,120,.38) 48%,rgba(80,160,255,.38) 51%,rgba(150,100,255,.38) 54%,transparent 56%)}',
'.cg-bgx[data-k="sun"]::before{background:linear-gradient(180deg,rgba(255,120,80,.38),rgba(255,180,120,.22) 45%,rgba(120,80,180,.18))}',
'.cg-bgx[data-k="aur"]::before{background:linear-gradient(120deg,rgba(60,255,180,0),rgba(60,255,180,.35),rgba(120,120,255,.35),rgba(255,90,220,.25),rgba(60,255,180,0));background-size:300% 100%;animation:lkAur 9s ease-in-out infinite alternate}',
'.cg-bgx[data-k="aur"]::after{background:linear-gradient(180deg,rgba(10,20,60,.4),transparent 70%)}',
'.cg-bgx[data-k="gold"]::before{background:radial-gradient(circle at 70% 20%,rgba(255,220,100,.5),rgba(255,200,60,.15) 50%,transparent 75%)}',
'.cg-bgx[data-k="gold"]::after{background-image:radial-gradient(circle,#fff3a0 0 1.4px,transparent 2px);background-size:37px 43px;animation:lkRise 7s linear infinite}',
'.cg-bgx[data-k="fw"]::before{background:linear-gradient(180deg,rgba(15,15,50,.5),transparent 75%)}',
'.cg-bgx[data-k="fw"]::after{background-image:radial-gradient(circle,transparent 9px,#ff5d6c 10px,transparent 12px),radial-gradient(circle,transparent 7px,#ffd23f 8px,transparent 10px),radial-gradient(circle,transparent 8px,#5fe0ff 9px,transparent 11px);background-size:130px 110px,170px 140px,150px 120px;background-position:20px 30px,90px 10px,40px 60px;animation:lkFw 2.2s ease-out infinite}',
'.cg-bgx[data-k="ny"]::before{background:linear-gradient(180deg,rgba(255,90,90,.22),transparent 70%)}',
'.cg-bgx[data-k="ny"]::after{background-image:radial-gradient(circle,#ffd23f 0 2px,transparent 2.6px),radial-gradient(circle,#ff5d6c 0 1.6px,transparent 2.2px);background-size:63px 57px,47px 61px;animation:lkFall 12s linear infinite}',
'@keyframes lkFall{from{background-position:0 0,0 0,0 0}to{background-position:20px 300px,-15px 300px,10px 300px}}',
'@keyframes lkFallS{from{background-position:0 0,0 0}to{background-position:60px 300px,-40px 300px}}',
'@keyframes lkRise{from{background-position:0 300px}to{background-position:10px 0}}',
'@keyframes lkTw{from{opacity:.55}to{opacity:1}}',
'@keyframes lkAur{from{background-position:0 0}to{background-position:100% 0}}',
'@keyframes lkFw{0%{opacity:0;transform:scale(.6)}20%{opacity:1}100%{opacity:0;transform:scale(1.25)}}',
/* 탈것 꾸미기 */
'.cg-vx{position:absolute;left:50%;top:50%;width:1.33em;height:1em;transform:translate(-50%,-55%);line-height:0;pointer-events:none;z-index:2}',
'.cg-vx svg.ar{width:100%;height:100%}',
'.cg-veh[data-vx="neon"] .cg-veh-in{filter:drop-shadow(0 0 4px #39f6ff) drop-shadow(0 0 9px #ff4dd8)!important}',
'.cg-veh[data-vx="gold"] .cg-veh-in{filter:drop-shadow(0 0 5px #ffe066) drop-shadow(0 0 12px #ffb000)!important}',
'.cg-veh[data-vx="spark"]::before,.cg-veh[data-vx="rain"]::before{content:"";position:absolute;right:88%;top:34%;width:70px;height:16px;border-radius:8px;pointer-events:none}',
'.cg-veh[data-vx="rain"]::before{background:linear-gradient(180deg,#ff5d6c 0 16%,#ffb03b 16% 33%,#ffe14d 33% 50%,#5fd06a 50% 66%,#4fa3ff 66% 83%,#a77bff 83%);opacity:.85;-webkit-mask:linear-gradient(90deg,transparent,#000);mask:linear-gradient(90deg,transparent,#000)}',
'.cg-veh[data-vx="spark"]::before{background-image:radial-gradient(circle,#fff6b0 0 1.6px,transparent 2.2px);background-size:11px 8px;animation:lkSpk .6s linear infinite;-webkit-mask:linear-gradient(90deg,transparent,#000);mask:linear-gradient(90deg,transparent,#000)}',
'@keyframes lkSpk{to{background-position:-11px 0}}',
'@media (prefers-reduced-motion:reduce){.cg-bgx::before,.cg-bgx::after,.cg-man .mn-pet,.cg-veh::before{animation:none!important}}'
].join('\n');

/* ---------- 🛍️ 꾸미기 상점 · 옷장 · 세트 · 칭호 ----------
   값은 지금 직급의 시간당 수익에 맞춰요 (일반 0.4시간 · 고급 1.5시간 · 희귀 6시간 · 전설 24시간). 게임머니로만 사요.
   일반·고급은 언제든, 희귀·전설은 매일 바뀌는 '오늘의 상점'에서, 시즌 옷은 그 기간에만 팔아요.
   세트를 다 입으면 수익 +3~5%, 옷장 칭호 하나마다 +1% (모두 더하기, 전체 상한 안에서). */
var LK_POOL=null, LK_BC=null;
function lkDirty(){ LK_BC=null; }
function lkDayN(){ return Math.floor((Date.now()+9*3600e3)/86400e3); }
function lkMD(){ var d=new Date(Date.now()+9*3600e3); return (d.getUTCMonth()+1)*100+d.getUTCDate(); }
function lkSeaOn(sea){ var s=LK_SEA[sea]; if(!s) return false; var md=lkMD(); return md>=s.a&&md<=s.b; }
function lkSig(n){ if(n<100) return Math.max(10,Math.round(n/10)*10); var p=Math.pow(10,Math.floor(Math.log(n)/Math.LN10)-1); return Math.round(n/p)*p; }
function lkPrice(it,sale){ if(!it) return 0; var p=LK_GR[it.g].h*LK_U[Math.min(LK_U.length-1,lkRank())]; if(sale) p*=0.7; return lkSig(p); }
function lkPools(){
  if(LK_POOL) return LK_POOL; LK_POOL={1:[],2:[],3:[]};
  LK_ITEMS.forEach(function(it){ if(it.free||it.rk!=null||it.sea||it.g<1) return; LK_POOL[it.g].push(it.id); });
  var sd=20261213, rnd=function(){ sd=(sd*1103515245+12345)%2147483648; return sd/2147483648; };
  [1,2,3].forEach(function(g){ var a=LK_POOL[g]; for(var i=a.length-1;i>0;i--){ var j=Math.floor(rnd()*(i+1)), t=a[i]; a[i]=a[j]; a[j]=t; } });
  return LK_POOL;
}
/* 오늘의 상점: 고급 1 · 희귀 3 · 전설 2, 그중 하나는 30% 할인. 하루 한 번 무료로 새로 고칠 수 있어요 */
function lkToday(){
  var L=lkGet(), D=lkDayN(), dk=kstDay(); if(L.shop.d!==dk){ L.shop.d=dk; L.shop.r=0; }
  var salt=L.shop.r?1:0, P=lkPools(), out=[];
  [[1,1],[2,3],[3,2]].forEach(function(q){ var a=P[q[0]], n=a.length; for(var j=0;j<q[1];j++) out.push(a[((2*D+salt)*q[1]+j)%n]); });
  return {ids:out,sale:out[(D*5+salt*3)%out.length]};
}
function lkInToday(id){ return lkToday().ids.indexOf(id)>=0; }
function lkBuyable(it){ if(!it||it.free||it.rk!=null) return false; if(it.sea) return lkSeaOn(it.sea); if(it.g<=1) return true; return lkInToday(it.id); }
function lkWhy(it){ if(!it) return ''; if(it.rk!=null) return '🏅 '+CAREER[it.rk].n+' 승진 선물'; if(it.sea&&!lkSeaOn(it.sea)) return '🗓️ '+LK_SEA[it.sea].t+' 한정'; if(it.g>=2&&!lkInToday(it.id)) return '🗓️ 오늘의 상점에 나오면'; return ''; }
function lkOwnN(){ var n=0, o=lkGet().own; for(var k in o){ var it=LK_BY[k]; if(o[k]&&it&&!it.free&&it.rk==null) n++; } return n; }
var LK_TOTAL=0;
function lkTotal(){ if(!LK_TOTAL) LK_ITEMS.forEach(function(it){ if(!it.free&&it.rk==null) LK_TOTAL++; }); return LK_TOTAL; }
function lkTitleN(n){ n=n==null?lkOwnN():n; var c=0; LK_TITLE.forEach(function(t){ if(n>=t[0]) c++; }); return c; }
function lkTitle(){ var c=lkTitleN(); return c?LK_TITLE[c-1][1]:''; }
function lkSetOn(st,eq){ eq=eq||lkGet().eq; return st.slots.every(function(sl){ var it=LK_BY[eq[sl]]; return !!(it&&it.set===st.id); }); }
function lkSetGot(st){ var n=0, t=0; LK_ITEMS.forEach(function(it){ if(it.set===st.id){ t++; if(lkHas(it.id)) n++; } }); return [n,t]; }
function lkSetBonus(eq){ var b=0; LK_SETS.forEach(function(st){ if(lkSetOn(st,eq)) b+=LK_SETB[st.g]; }); return b; }
function lkBonus(){
  if(!S||!S.look) return 0;
  if(LK_BC&&LK_BC.L===S.look) return LK_BC.v;
  var L=lkGet(), v=lkSetBonus(L.eq)+0.01*lkTitleN();
  LK_BC={L:S.look,v:v}; return v;
}
function lkPct(v){ return '+'+Math.round(v*100)+'%'; }
/* 승진 선물: 새 직급 옷이 옷장에 들어와요 */
function lkPromo(rk){ if(rk>0&&CAREER[rk]&&LK_BY['rk'+rk]) setTimeout(function(){ banner('<b>🎁 승진 선물</b> · '+esc(CAREER[rk].n)+' 옷이 옷장에 들어왔어요','',2600); },1600); }
/* 아이콘 */
function lkIco(it){
  if(!it) return ''; var s=it.s, H;
  if(it.rk!=null){ var rt=lkRankTop(it.rk); return svA(46,40,'<g transform="translate(0 -24)" stroke-width="1.6"><rect x="1" y="31" width="8" height="22" rx="4" fill="'+(rt.arm||rt.c)+'"/><rect x="37" y="31" width="8" height="22" rx="4" fill="'+(rt.arm||rt.c)+'"/><rect x="7" y="30" width="32" height="29" rx="9" fill="'+rt.c+'" stroke-width="2"/>'+lkTopSvg(rt)+'</g>'); }
  if(s==='tp'){ H=(LK_TK[it.k]||{}).long?42:29; var arm=it.arm||it.c; return svA(46,H===42?52:40,'<g transform="translate(0 -24)" stroke-width="1.6"><rect x="1" y="31" width="8" height="22" rx="4" fill="'+arm+'"/><rect x="37" y="31" width="8" height="22" rx="4" fill="'+arm+'"/><rect x="7" y="30" width="32" height="'+H+'" rx="9" fill="'+it.c+'" stroke-width="2"/>'+lkTopSvg(it)+'</g>'); }
  if(s==='bt'){
    if(it.k==='sk') return svA(40,36,'<path d="M10 4 H30 L36 26 H4Z" fill="'+it.c+'"/><path d="M14 4 L12 26 M20 4 V26 M26 4 L28 26" stroke-width="1" opacity=".4"/>');
    if(it.k==='ls') return svA(40,40,'<path d="M11 3 H29 L34 37 H6Z" fill="'+it.c+'"/>');
    var sh=it.k==='sr'?20:34, c2=it.c2?'<path d="M10 4 V'+sh+' M30 4 V'+sh+'" stroke="'+it.c2+'" stroke-width="2.4"/>':'';
    return svA(40,38,'<path d="M8 3 H32 L31 '+sh+' H22 L20 12 L18 '+sh+' H9Z" fill="'+it.c+'"/>'+c2);
  }
  if(s==='sh'){ var tall=it.k==='bo'?10:(it.k==='hi'?6:0); return svA(44,30,'<path d="M6 '+(14-tall)+' H20 V16 Q30 16 38 20 Q41 24 38 26 H6Z" fill="'+it.c+'"/>'+(it.c2?'<path d="M6 22 H38" stroke="'+it.c2+'" stroke-width="2.4"/>':'')+'<path d="M6 26 H38" stroke-width="2.4"/>'+(it.k==='dr'?'<path d="M24 18 Q30 18 34 20" stroke="#fff" stroke-width="1.4" opacity=".6"/>':'')); }
  if(s==='ht'||s==='gl'||(s==='ac'&&(it.k==='hs'||it.k==='mic'))){
    var body=s==='ht'?lkHatSvg(it):(s==='gl'?lkGlSvg(it):lkAcHead(it));
    return svA(48,46,'<g transform="translate(0 13)" stroke-width="1.6"><circle cx="24" cy="17" r="10" fill="#f4c8a0" stroke-width="1.8"/>'+(s!=='ht'?'<path d="M14 15 Q15 6 24 6 Q34 6 34 14 Q28 10 20 12 Q16 13 14 15Z" fill="#3a2a20" stroke-width="1.4"/>':'')+'<circle cx="20.5" cy="18" r="1.1" fill="'+AO+'" stroke="none"/><circle cx="27.5" cy="18" r="1.1" fill="'+AO+'" stroke="none"/>'+body+'</g>');
  }
  if(s==='ac') return svA(46,30,'<g transform="translate(0 -26)" stroke-width="1.6"><path d="M7 59 V39 Q7 30 16 30 H30 Q39 30 39 39 V59Z" fill="#e9eef5" stroke-width="1.8"/>'+lkAcBody(it)+'</g>');
  if(s==='bg'){ var bb=lkBagSvg(it,true); return svA(80,44,'<g transform="translate(17 -22)" stroke-width="1.6">'+bb+'<rect x="7" y="30" width="32" height="29" rx="9" fill="#e9eef5" stroke-width="1.8"/>'+lkBagSvg(it,false)+'</g>'); }
  if(s==='gv') return svA(44,26,(it.k==='box'?'<circle cx="12" cy="13" r="10" fill="'+it.c+'"/><circle cx="32" cy="13" r="10" fill="'+it.c+'"/>':'<rect x="4" y="5" width="15" height="17" rx="7" fill="'+it.c+'"/><rect x="25" y="5" width="15" height="17" rx="7" fill="'+it.c+'"/>')+(it.glow?'<circle cx="22" cy="13" r="2" fill="#fff3a0" stroke="none"/>':''));
  if(s==='pt') return lkPetSvg(it.k);
  if(s==='vh'){ var v=lkVehSvg(it.k); if(v) return v;
    var fx={neon:['#39f6ff','#ff4dd8'],spark:['#fff6b0','#ffd23f'],rain:['#ff5d6c','#4fa3ff'],gold:['#ffe066','#ffb000']}[it.k]||['#fff','#ccc'];
    return svA(48,40,'<path d="M6 30 Q4 20 12 18 L18 10 H32 L38 18 Q44 20 42 30Z" fill="'+fx[0]+'"/><circle cx="14" cy="31" r="5" fill="#2f3340"/><circle cx="34" cy="31" r="5" fill="#2f3340"/><path d="M2 12 L6 14 M2 22 H6 M46 12 L42 14" stroke="'+fx[1]+'" stroke-width="2.4"/>'); }
  if(s==='bk') return '<span class="lk-bgi"><i class="cg-bgx" data-k="'+esc(it.k)+'"></i></span>';
  return '';
}
/* 사기 · 입기 */
function lkDef0(sl){ return sl==='tp'?'rank':(sl==='bt'?'b0':(sl==='sh'?'s0':'')); }
function lkEquip(id,quiet){
  var it=LK_BY[id], L=lkGet(); if(!it||!lkHas(id)) return false;
  L.eq[it.s]=(L.eq[it.s]===id&&!quiet)?lkDef0(it.s):id;
  lkDirty(); if(T.lkTry) delete T.lkTry[it.s];
  return true;
}
function lkBuy(id){
  var it=LK_BY[id], L=lkGet(); if(!it) return false;
  if(lkHas(id)) return lkEquip(id,true);
  if(!lkBuyable(it)){ toast(lkWhy(it)||'지금은 살 수 없어요'); sBad(); return false; }
  var td=lkToday(), p=lkPrice(it,td.sale===id);
  if(S.m<p){ toast('💸 '+won(p-S.m)+' 모자라요'); sBad(); return false; }
  var n0=lkOwnN(), t0=lkTitleN(n0);
  S.m-=p; L.own[id]=1; S.st.lkBuy=(S.st.lkBuy||0)+1; lkEquip(id,true);
  sCoin();
  var t1=lkTitleN(n0+1), msg='<b>🛍️ '+esc(it.n)+'</b> · '+won(p);
  if(t1>t0) msg='<b>🏷️ 새 칭호 「'+esc(LK_TITLE[t1-1][1])+'」</b> · 수익 +1%';
  else if(it.set){ var st=LK_SETBY[it.set], g=lkSetGot(st); if(g[0]===g[1]) msg='<b>✨ '+esc(st.n)+' 세트 완성!</b> · 다 입으면 수익 '+lkPct(LK_SETB[st.g]); }
  banner(msg,'',2000);
  return true;
}
function lkRefresh(){ var L=lkGet(); lkToday(); if(L.shop.r){ toast('오늘은 이미 새로 고쳤어요 · 내일 0시에 바뀌어요'); return false; } L.shop.r=1; sCoin(); toast('🔄 오늘의 상점을 새로 채웠어요'); return true; }
/* 창 */
function lkOpen(){
  var L=lkGet(); if(!L.seen||L.seenD!==kstDay()){ L.seen=1; L.seenD=kstDay(); save(); lkBadge(); }
  T.lkMode=T.lkMode||'shop'; T.lkSlot=T.lkSlot||'tp'; T.lkSel=''; T.lkTry={};
  queueModal('<div class="lk" id="lkBox">'+lkBody()+'</div>');
  setTimeout(function(){ lkPaint(true); },30);
}
function lkLeftDay(){ var n=Date.now()+9*3600e3; return 86400-Math.floor((n%86400e3)/1000); }
var LK_COIN='<svg class="lk-coin" viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="5" fill="#ffd23f" stroke="#b07a00" stroke-width="1.2"/><path d="M6 3.4v5.2" stroke="#b07a00" stroke-width="1.2" stroke-linecap="round"/></svg>';
function lkLockTxt(it){ if(it.rk!=null) return '승진 선물'; if(it.sea&&!lkSeaOn(it.sea)) return LK_SEA[it.sea].t+' 한정'; return '오늘의 상점'; }
function lkCard(it,o){
  o=o||{}; var L=lkGet(), has=lkHas(it.id), on=L.eq[it.s]===it.id, buy=!has&&lkBuyable(it), sale=o.sale===it.id, sel=T.lkSel===it.id;
  var tag=on?'<em class="lk-on">착용 중</em>':(has?'<em class="lk-own">보유</em>':(buy?'<em class="lk-pr'+(sale?' sale':'')+'">'+LK_COIN+fmt(lkPrice(it,sale))+'</em>':'<em class="lk-why">'+esc(lkLockTxt(it))+'</em>'));
  return '<button type="button" class="lk-c g'+it.g+(sel?' sel':'')+(on?' wear':'')+(!has&&!buy?' lk-lock':'')+'" data-cg="lkpick" data-k="'+esc(it.id)+'">'+(sale?'<b class="lk-sale">-30%</b>':'')+(has&&!on?'<b class="lk-chk" aria-hidden="true"></b>':'')+'<span class="lk-ic s-'+it.s+'">'+lkIco(it)+'</span><i>'+esc(lkNm(it))+'</i>'+tag+'</button>';
}
function lkSortList(list){ return list.slice().sort(function(a,b){ var A=lkHas(a.id)?0:(lkBuyable(a)?1:2), B=lkHas(b.id)?0:(lkBuyable(b)?1:2); return (A-B)||(a.g-b.g); }); }
function lkSlotTabs(){ return '<div class="lk-st2">'+LK_SLOT.map(function(s){ return '<button type="button" data-cg="lkslot" data-k="'+s[0]+'" class="'+(T.lkSlot===s[0]?'on':'')+'">'+esc(s[1])+'</button>'; }).join('')+'</div>'; }
function lkHead(t,meta,right){ return '<div class="lk-row"><em class="lk-sub">'+t+(meta?'<small>'+meta+'</small>':'')+'</em>'+(right||'')+'</div>'; }
function lkBody(){
  var L=lkGet(), md=T.lkMode, h='', on=lkOwnN(), sb=lkSetBonus(L.eq), tn=lkTitleN(on);
  h+='<div class="lk-top"><div class="lk-pv"><i class="cg-bgx" data-k=""></i><div class="lk-st"><div class="cg-man lk-m" aria-hidden="true">'+lkManInner()+'</div></div></div>'+
    '<div class="lk-side"><div class="lk-hd"><b class="lk-h">내 캐릭터</b>'+(tn?'<span class="lk-tt">'+esc(LK_TITLE[tn-1][1])+'</span>':'')+'</div>'+
    '<span class="lk-mn">'+LK_COIN+'<b id="lkMoney">'+won(S.m)+'</b></span>'+
    '<div class="lk-stat"><span><small>옷장</small><b>'+on+'</b><u>/'+lkTotal()+'</u></span><span><small>수익 보너스</small><b class="y">'+lkPct(sb+0.01*tn)+'</b></span></div>'+
    '<div class="lk-g"><button type="button" data-cg="lkset" data-k="g" data-v="0" class="'+(L.g===0?'on':'')+'">남자</button><button type="button" data-cg="lkset" data-k="g" data-v="1" class="'+(L.g===1?'on':'')+'">여자</button></div></div></div>';
  var modes=[['shop','상점'],['ward','옷장'],['hair','머리·얼굴'],['set','세트·칭호']];
  h+='<div class="lk-tabs"><i class="lk-ind" aria-hidden="true"></i>'+modes.map(function(t){ return '<button type="button" data-cg="lkmode" data-k="'+t[0]+'" class="'+(md===t[0]?'on':'')+'">'+t[1]+'</button>'; }).join('')+'</div><div class="lk-grid">';
  if(md==='shop'){
    var td=lkToday(), L2=lkGet();
    h+=lkHead('오늘의 상점',hms(lkLeftDay())+' 뒤 교체','<button type="button" class="lk-ref" data-cg="lkref"'+(L2.shop.r?' aria-disabled="true"':'')+'>'+(L2.shop.r?'내일 다시':'새로 고침 · 무료')+'</button>')+'<div class="lk-cards">';
    td.ids.forEach(function(id){ h+=lkCard(LK_BY[id],{sale:td.sale}); }); h+='</div>';
    var seas=[]; for(var k in LK_SEA) if(lkSeaOn(k)) seas.push(k);
    seas.forEach(function(k){ h+=lkHead(esc(LK_SEA[k].n)+' 한정','이 기간에만 팔아요')+'<div class="lk-cards">'; LK_ITEMS.forEach(function(it){ if(it.sea===k) h+=lkCard(it); }); h+='</div>'; });
    h+=lkHead('부위별 상점','')+lkSlotTabs()+'<div class="lk-cards">';
    lkSortList(LK_ITEMS.filter(function(it){ return it.s===T.lkSlot&&!it.free&&it.rk==null&&!(it.sea&&lkSeaOn(it.sea)); })).forEach(function(it){ h+=lkCard(it,{sale:td.sale}); });
    h+='</div>';
  } else if(md==='ward'){
    h+=lkSlotTabs()+'<div class="lk-cards">'; var sl=T.lkSlot;
    if(LK_RANKABLE[sl]) h+='<button type="button" class="lk-c lk-cx'+(L.eq[sl]==='rank'?' on1 wear':'')+'" data-cg="lkeqv" data-k="'+sl+'" data-v="rank"><span class="lk-ic">'+lkIco(LK_BY['rk'+Math.min(10,lkRank())])+'</span><i>직급 따라</i><em class="lk-own">승진하면 바뀜</em></button>';
    if(sl!=='tp'&&sl!=='bt'&&sl!=='sh') h+='<button type="button" class="lk-c lk-cx'+(L.eq[sl]===''?' on1 wear':'')+'" data-cg="lkeqv" data-k="'+sl+'" data-v=""><span class="lk-ic">'+svA(30,30,'<circle cx="15" cy="15" r="11" fill="#fff"/><path d="M7 23 L23 7" stroke="#e04848" stroke-width="3"/>')+'</span><i>없음</i><em class="lk-own">벗기</em></button>';
    var mine=LK_ITEMS.filter(function(it){ return it.s===sl&&lkHas(it.id); });
    mine.forEach(function(it){ h+=lkCard(it); });
    h+='</div>';
    if(mine.length<=1) h+='<p class="lk-note">아직 이 부위 옷이 적어요. 상점에서 골라 보세요.</p>';
    h+='<div class="lk-row2"><button type="button" class="lk-rnd" data-cg="lkrnd">내 옷으로 아무거나</button><button type="button" class="lk-rst" data-cg="lkrst">기본 모습</button></div>';
  } else if(md==='hair'){
    var btn=function(k,v,lab,on,sw){ return '<button type="button" data-cg="lkset" data-k="'+k+'" data-v="'+v+'" class="lk-o'+(on?' on':'')+'">'+(sw?'<i style="background:'+sw+'"></i>':'')+'<span>'+esc(lab)+'</span></button>'; };
    h+=lkHead('머리 모양','무료')+'<div class="lk-opts">'; LK_HS.forEach(function(n,i){ h+=btn('hs',i,n,L.hs===i); }); h+='</div>';
    h+=lkHead('머리 색','')+'<div class="lk-opts">'; LK_HC.forEach(function(c,i){ h+=btn('hc',i,c[1],L.hc===i,c[0]); }); h+='</div>';
    h+=lkHead('피부 톤','')+'<div class="lk-opts">'; LK_SK.forEach(function(c,i){ h+=btn('sk',i,['밝은','하얀','보통','구릿빛','진한'][i],L.sk===i,c); }); h+='</div>';
  } else {
    h+=lkHead('세트','다 입으면 수익 보너스');
    LK_SETS.forEach(function(st){ var g=lkSetGot(st), w=lkSetOn(st,L.eq), sea=st.sea?LK_SEA[st.sea]:null;
      h+='<button type="button" class="lk-set g'+st.g+(w?' on':'')+(g[0]===g[1]?' full':'')+'" data-cg="lksetw" data-k="'+esc(st.id)+'"><b>'+esc(st.n)+'</b><small><i class="lk-gd"></i>'+LK_GR[st.g].n+(sea?' · '+esc(sea.t)+' 한정':'')+(w?' · 입는 중':'')+'</small><u><s style="width:'+Math.round(100*g[0]/g[1])+'%"></s></u><i>'+g[0]+'/'+g[1]+'</i><em>'+lkPct(LK_SETB[st.g])+'</em></button>'; });
    h+=lkHead('옷장 칭호','하나마다 수익 +1%')+'<div class="lk-tis">';
    LK_TITLE.forEach(function(t){ var ok=on>=t[0]; h+='<div class="lk-ti'+(ok?' ok':'')+'"><b>'+esc(t[1])+'</b><i>'+(ok?'달성':Math.min(on,t[0])+'/'+t[0])+'</i></div>'; });
    h+='</div>';
  }
  h+='</div>'+(md==='shop'||md==='ward'?lkBar():'')+'<button type="button" class="cg-btn go" data-cg="close">다 됐어요</button>';
  return h;
}
function lkBar(){
  var it=LK_BY[T.lkSel]; if(!it) return '<div class="lk-bar lk-hint">'+(T.lkMode==='ward'?'카드를 누르면 바로 입어요':'카드를 누르면 미리 입어 볼 수 있어요')+'</div>';
  var L=lkGet(), has=lkHas(it.id), on=L.eq[it.s]===it.id, td=lkToday(), sale=td.sale===it.id, p=lkPrice(it,sale), st=it.set?LK_SETBY[it.set]:null, b;
  if(has) b='<button type="button" class="lk-bb eq" data-cg="lkeq" data-k="'+esc(it.id)+'">'+(on?'벗기':'입기')+'</button>';
  else if(lkBuyable(it)) b='<button type="button" class="lk-bb buy'+(S.m<p?' poor':'')+'" data-cg="lkbuy" data-k="'+esc(it.id)+'"><small>'+LK_COIN+won(p)+'</small><b>사기</b></button>';
  else b='<span class="lk-bb no">'+esc(it.rk!=null?(CAREER[it.rk]?CAREER[it.rk].n:'')+' 승진 선물':(it.sea&&!lkSeaOn(it.sea)?LK_SEA[it.sea].t+' 기간에 팔아요':'오늘의 상점에 나오면 살 수 있어요'))+'</span>';
  return '<div class="lk-bar g'+it.g+'"><span class="lk-ic s-'+it.s+'">'+lkIco(it)+'</span><span class="lk-bt"><b>'+esc(lkNm(it))+'</b><small><i class="lk-gd"></i>'+LK_GR[it.g].n+(st?' · '+esc(st.n)+' 세트':'')+(it.sea?' · '+esc(LK_SEA[it.sea].t)+' 한정':'')+'</small></span>'+b+'</div>';
}
function lkInd(b,anim){
  var tb=b.querySelector('.lk-tabs'), ind=tb&&tb.querySelector('.lk-ind'), on=tb&&tb.querySelector('button.on'); if(!ind||!on) return;
  var x=on.offsetLeft, w=on.offsetWidth, prev=T.lkIndX;
  tb.classList.add('rdy'); ind.style.width=w+'px'; ind.style.transform='translateX('+x+'px)';
  if(anim&&prev!=null&&prev!==x) mo(ind,{transform:['translateX('+prev+'px)','translateX('+x+'px)']},{type:'spring',stiffness:520,damping:34});
  T.lkIndX=x;
}
function lkPaint(redraw,how){
  var b=$('#lkBox'); if(!b) return;
  if(redraw!==true){ var sc=b.querySelector('.lk-grid'), st=sc?sc.scrollTop:0; b.innerHTML=lkBody(); var sc2=b.querySelector('.lk-grid'); if(sc2) sc2.scrollTop=st; }
  else T.lkIndX=null;
  lkInd(b,how==='mode');
  if(how==='mode'||how==='slot'||redraw===true){ var cs; if(how==='slot'){ var al=b.querySelectorAll('.lk-cards'), tg=T.lkMode==='ward'?al[0]:al[al.length-1]; cs=tg?tg.children:[]; } else cs=b.querySelectorAll('.lk-grid > *'); if(cs.length&&LIB.motion&&!reduced()){ try{ LIB.motion.animate(cs,{opacity:[0,1],y:[6,0]},{delay:LIB.motion.stagger?LIB.motion.stagger(0.012):0,duration:0.22,ease:'easeOut'}); }catch(e){} } }
  if(how==='pick'){ var br=b.querySelector('.lk-bar'); if(br) mo(br,{opacity:[0.4,1],y:[6,0]},{duration:0.2,ease:'easeOut'}); }
  var m=b.querySelector('.lk-m'), tr=T.lkTry||{}; lkApply(m,lkRank(),null,tr);
  var k=lkLook(lkRank(),null,tr), bx=b.querySelector('.lk-pv .cg-bgx'); if(bx) bx.setAttribute('data-k',k.bk?k.bk.k:'');
}
function lkAfter(){ save(); touch(true); lkDirty(); calc(); lkPaint(); manDress(true); lkPop(); }
function lkAct(a,t){
  var k=t.getAttribute('data-k')||'', it=LK_BY[k];
  if(a==='lkset') return lkSet(t);
  if(a==='lkmode'){ T.lkMode=k; T.lkSel=''; T.lkTry={}; sClick(); lkPaint(false,'mode'); var g=$('#lkBox .lk-grid'); if(g) g.scrollTop=0; return true; }
  if(a==='lkslot'){ T.lkSlot=k; sClick(); lkPaint(false,'slot'); return true; }
  if(a==='lkpick'){ if(!it) return false; T.lkTry={};
    if(T.lkMode==='ward'){ lkEquip(k); T.lkSel=k; sClick(); lkAfter(); return true; }
    T.lkSel=(T.lkSel===k)?'':k; if(T.lkSel&&!lkHas(k)) T.lkTry[it.s]=k; sClick(); lkPaint(false,'pick'); lkPop(); return true; }
  if(a==='lkbuy'){ if(!lkBuy(k)) return false; T.lkTry={}; lkAfter(); return true; }
  if(a==='lkeq'){ if(!lkEquip(k)) return false; sClick(); lkAfter(); return true; }
  if(a==='lkeqv'){ var L=lkGet(), v=t.getAttribute('data-v'); if(!(k in L.eq)) return false; if(v==='rank'&&!LK_RANKABLE[k]) return false; if(v===''&&(k==='tp'||k==='bt'||k==='sh')) return false; L.eq[k]=v; sClick(); lkAfter(); return true; }
  if(a==='lkref'){ if(!lkRefresh()) return false; T.lkSel=''; T.lkTry={}; lkPaint(); return true; }
  if(a==='lksetw'){ var st=LK_SETBY[k]; if(!st) return false; var L3=lkGet(), any=0, miss=[];
    LK_ITEMS.forEach(function(x){ if(x.set!==st.id) return; if(lkHas(x.id)){ if(!(LK_BY[L3.eq[x.s]]&&LK_BY[L3.eq[x.s]].set===st.id)){ L3.eq[x.s]=x.id; } any=1; } else miss.push(x); });
    if(!any){ toast('아직 이 세트 옷이 없어요'); return false; }
    if(miss.length) toast('빠진 옷 '+miss.length+'벌 · '+miss.map(function(x){ return x.n; }).slice(0,2).join(', '));
    sClick(); lkAfter(); return true; }
  if(a==='lkrnd'){ lkRnd(); return true; }
  if(a==='lkrst'){ lkRst(); return true; }
  return false;
}
function lkSet(t){
  var L=lkGet(), k=t.getAttribute('data-k'), v=parseInt(t.getAttribute('data-v'),10);
  if(!isFinite(v)) return false;
  var list={hs:LK_HS,hc:LK_HC,sk:LK_SK}[k];
  if(k==='g'){ if(v!==0&&v!==1) return false; if(L.g!==v){ L.g=v; if(v===1&&(L.hs===0||L.hs===1||L.hs===6)) L.hs=3; if(v===0&&(L.hs===3||L.hs===5)) L.hs=0; } }
  else { if(!list||v<0||v>=list.length) return false; L[k]=v; }
  sClick(); lkAfter();
  return true;
}
function lkRnd(){
  var L=lkGet(), pk=function(a){ return a[Math.floor(Math.random()*a.length)]; };
  L.hs=Math.floor(Math.random()*LK_HS.length); L.hc=Math.floor(Math.random()*LK_HC.length);
  LK_SLOT.forEach(function(s){ var sl=s[0], mine=LK_ITEMS.filter(function(it){ return it.s===sl&&lkHas(it.id); }).map(function(it){ return it.id; });
    if(LK_RANKABLE[sl]) mine.push('rank'); if(sl!=='tp'&&sl!=='bt'&&sl!=='sh') mine.push('','');
    if(mine.length) L.eq[sl]=pk(mine); });
  sCoin(); lkAfter();
}
function lkRst(){ var L=lkGet(); L.eq=lkEqDef(); sClick(); lkAfter(); }
function lkPop(){ var m=$('#lkBox .lk-m'); if(m&&!reduced()) an(m,{scale:[0.9,1.08,1],duration:360,ease:'outBack'}); }
function lkBadge(){ var b=$('.dk-look em'); if(!b) return; var L=lkGet(), dk=kstDay(); b.hidden=L.seenD===dk; }
function lkSeenToday(){ var L=lkGet(); L.seenD=kstDay(); lkBadge(); }
function lkBtnHTML(){ return '<button type="button" class="dk-look" data-cg="look" aria-label="내 캐릭터 꾸미기 상점"><span>'+svA(40,40,'<path d="M14 5 L4 11 L8 19 L12 17 V35 H28 V17 L32 19 L36 11 L26 5 Q20 10 14 5Z" fill="#ff8fc3"/><path d="M15 23 H25" stroke="#fff" stroke-width="2.4"/>')+'</span><b>꾸미기</b><em hidden>NEW</em></button>'; }
var LK_CSS=LK_CSS0+'\n'+[
'.cg-mbox:has(#lkBox){max-width:372px;padding:16px 14px 14px}',
'.lk{display:flex;flex-direction:column;gap:10px;text-align:left;color:#eef2f7}',
'.lk button{-webkit-tap-highlight-color:transparent}',
'.lk-top{display:flex;gap:12px;align-items:stretch}',
'.lk-pv{flex:0 0 106px;height:136px;border-radius:16px;background:radial-gradient(circle at 50% 30%,#fff6d8,#ffd98a 75%);border:1.5px solid rgba(255,255,255,.16);position:relative;overflow:hidden}',
'.lk-pv::after{content:"";position:absolute;left:0;right:0;bottom:0;height:20px;background:#c9b48c;border-top:2px solid rgba(43,29,22,.3)}',
'.lk-pv .cg-bgx{z-index:0}',
'.lk-st{position:absolute;left:58%;bottom:14px;width:46px;height:76px;transform:translateX(-50%) scale(1.42);transform-origin:50% 100%;z-index:1}',
'.lk-pv .cg-man{position:absolute;left:0!important;bottom:0!important;transform:none!important;scale:none!important;animation:none}',
'.lk-pv .cg-man .mn-pet{left:40px;bottom:-4px;font-size:18px;z-index:3}',
'.lk-side{flex:1;display:flex;flex-direction:column;gap:7px;min-width:0;padding-top:1px}',
'.lk-hd{display:flex;align-items:center;gap:6px;min-width:0}',
'.lk-h{font-size:15px;font-weight:900;color:#fff;white-space:nowrap}',
'.lk-tt{font-size:10px;font-weight:850;color:#ffd36a;background:rgba(255,210,63,.14);border-radius:6px;padding:2px 6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
'.lk-coin{width:1em;height:1em;flex:0 0 auto;vertical-align:-.12em}',
'.lk-mn{display:inline-flex;align-items:center;gap:6px;font-size:17px;font-weight:950;color:#fff;min-width:0;white-space:nowrap;overflow:hidden}.lk-mn b{overflow:hidden;text-overflow:ellipsis}',
'.lk-stat{display:flex;gap:16px}.lk-stat span{display:flex;flex-direction:column;line-height:1.2}.lk-stat small{font-size:9.5px;font-weight:750;color:rgba(255,255,255,.5)}',
'.lk-stat b{font-size:13.5px;font-weight:900;color:#fff}.lk-stat b.y{color:#ffd36a}.lk-stat u{text-decoration:none;font-size:10.5px;font-weight:750;color:rgba(255,255,255,.45);margin-left:1px}.lk-stat span:first-child b{display:inline}',
'.lk-stat span:first-child{flex-direction:row;flex-wrap:wrap;align-items:baseline;max-width:84px}.lk-stat span:first-child small{flex:0 0 100%}',
'.lk-g{display:flex;margin-top:auto;padding:3px;border-radius:11px;background:rgba(255,255,255,.07)}',
'.lk-g button{appearance:none;flex:1;padding:6px 4px;border:0;border-radius:8px;background:transparent;color:rgba(255,255,255,.7);font:inherit;font-size:12px;font-weight:850}',
'.lk-g button.on{background:#fff;color:'+AO+'}',
'.lk-tabs{position:relative;display:flex;padding:3px;border-radius:13px;background:rgba(255,255,255,.07)}',
'.lk-ind{position:absolute;top:3px;bottom:3px;left:0;width:0;border-radius:10px;background:#ffd23f;box-shadow:0 2px 8px rgba(255,190,40,.25)}',
'.lk-tabs button{appearance:none;position:relative;z-index:1;flex:1;padding:8px 0;border:0;border-radius:10px;background:transparent;color:rgba(255,255,255,.7);font:inherit;font-size:12.5px;font-weight:850;white-space:nowrap}',
'.lk-tabs button.on{color:'+AO+'}.lk-tabs:not(.rdy) button.on{background:#ffd23f}',
'.lk-grid{display:flex;flex-wrap:wrap;gap:8px;max-height:min(46vh,390px);overflow-y:auto;padding:1px 1px 6px;align-content:flex-start;overscroll-behavior:contain;scrollbar-width:none}.lk-grid::-webkit-scrollbar{display:none}',
'.lk-row{flex:0 0 100%;display:flex;align-items:center;gap:8px;margin-top:6px;min-height:24px}.lk-grid>.lk-row:first-child{margin-top:0}',
'.lk-sub{flex:1;min-width:0;font-style:normal;font-size:12.5px;font-weight:900;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lk-sub small{display:inline;font-size:10.5px;font-weight:700;color:rgba(255,255,255,.48);margin-left:6px}',
'.lk-ref{appearance:none;flex:0 0 auto;padding:5px 10px;border:0;border-radius:8px;background:rgba(80,210,140,.15);color:#86e3b0;font:inherit;font-size:10.5px;font-weight:850}.lk-ref[aria-disabled]{opacity:.45}',
'.lk-cards{flex:0 0 100%;display:grid;grid-template-columns:repeat(3,1fr);gap:7px}',
'.lk-c{appearance:none;position:relative;display:flex;flex-direction:column;align-items:stretch;gap:5px;padding:5px 5px 8px;border-radius:14px;border:1px solid rgba(255,255,255,.08);background:rgba(255,255,255,.05);color:#eef2f7;font:inherit;min-width:0;transition:transform .12s}',
'.lk-c:active{transform:scale(.97)}',
'.lk-c.g1,.lk-bar.g1,.lk-set.g1{--gc:#3fbf72;--gt:linear-gradient(#e6f7ec,#d5f0de)}.lk-c.g2,.lk-bar.g2,.lk-set.g2{--gc:#6f8bff;--gt:linear-gradient(#e9eeff,#d8e1ff)}.lk-c.g3,.lk-bar.g3,.lk-set.g3{--gc:#f0a92a;--gt:linear-gradient(#fff4d6,#ffe3a3)}',
'.lk-c.g2{border-color:rgba(111,139,255,.35)}.lk-c.g3{border-color:rgba(240,169,42,.55)}',
'.lk-c .lk-ic{position:relative;height:56px;border-radius:10px;background:var(--gt,linear-gradient(#f3f5f8,#e5e9ee));display:flex;align-items:center;justify-content:center;font-size:34px;line-height:0;overflow:hidden}',
'.lk-c .lk-ic svg.ar{max-width:60px;max-height:38px}',
'.lk-c.g3 .lk-ic::after{content:"";position:absolute;inset:0;background:linear-gradient(115deg,transparent 30%,rgba(255,255,255,.75) 45%,transparent 60%);background-size:250% 100%;animation:lkShine 3.2s ease-in-out infinite;pointer-events:none}',
'@keyframes lkShine{0%,60%{background-position:120% 0}100%{background-position:-60% 0}}',
'.lk-c>i{font-style:normal;font-size:11px;font-weight:800;line-height:1.25;text-align:center;word-break:keep-all;min-height:2.5em;display:flex;align-items:center;justify-content:center;color:#f1f3f7;padding:0 2px}',
'.lk-c>em{align-self:center;font-style:normal;font-size:10.5px;font-weight:900;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis;line-height:1.5}',
'.lk-pr{display:inline-flex;align-items:center;gap:3px;color:#ffd36a}.lk-pr.sale{color:#ff8f9a}',
'.lk-own{color:rgba(255,255,255,.5)}.lk-on{background:#ffd23f;color:'+AO+';border-radius:6px;padding:0 6px}.lk-why{color:rgba(255,255,255,.42);font-size:9.5px!important;font-weight:800!important}',
'.lk-c.sel{border-color:#ffd23f;box-shadow:0 0 0 1.5px #ffd23f}.lk-c.wear,.lk-c.on1{background:rgba(255,210,63,.1)}',
'.lk-c.lk-lock{opacity:.55}.lk-c.lk-lock .lk-ic{filter:saturate(.5)}',
'.lk-sale{position:absolute;top:9px;right:9px;z-index:2;font-size:9.5px;font-weight:950;background:#ff4d5e;color:#fff;border-radius:6px;padding:1px 5px;line-height:1.4}',
'.lk-chk{position:absolute;top:9px;left:9px;z-index:2;width:15px;height:15px;border-radius:50%;background:#2f9e5c;box-shadow:0 0 0 1.5px #fff}.lk-chk::after{content:"";position:absolute;left:5px;top:2.5px;width:3.5px;height:7px;border:solid #fff;border-width:0 2px 2px 0;transform:rotate(45deg)}',
'.lk-bgi{position:relative;display:block;width:48px;height:36px;border-radius:8px;overflow:hidden;background:linear-gradient(#7cc6ff,#cfeaff);border:1.5px solid '+AO+'}',
'.lk-st2{flex:0 0 100%;display:flex;gap:6px;overflow-x:auto;padding-bottom:2px;scrollbar-width:none;-webkit-mask-image:linear-gradient(90deg,#000 88%,transparent);mask-image:linear-gradient(90deg,#000 88%,transparent)}.lk-st2::-webkit-scrollbar{display:none}',
'.lk-st2 button,.lk-o{appearance:none;flex:0 0 auto;padding:6px 12px;border:0;border-radius:999px;background:rgba(255,255,255,.07);color:rgba(255,255,255,.75);font:inherit;font-size:11.5px;font-weight:800;white-space:nowrap}',
'.lk-st2 button.on,.lk-o.on{background:#fff;color:'+AO+'}',
'.lk-st2 button:last-child{margin-right:22px}',
'.lk-opts{flex:0 0 100%;display:flex;flex-wrap:wrap;gap:6px}',
'.lk-o{display:inline-flex;align-items:center;gap:6px;padding:7px 12px}.lk-o i{width:13px;height:13px;border-radius:50%;box-shadow:0 0 0 1.5px rgba(255,255,255,.6);flex:0 0 13px}.lk-o.on i{box-shadow:0 0 0 1.5px '+AO+'}',
'.lk-set{appearance:none;flex:0 0 100%;display:grid;grid-template-columns:1fr auto auto;grid-template-rows:auto auto;column-gap:10px;align-items:center;padding:9px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.08);background:rgba(255,255,255,.05);color:#eef2f7;font:inherit;text-align:left}',
'.lk-set.on{border-color:rgba(255,210,63,.55);background:rgba(255,210,63,.08)}',
'.lk-set>b{font-size:13px;font-weight:900;color:#fff}.lk-set>small{grid-column:1;font-size:10px;font-weight:750;color:rgba(255,255,255,.5)}',
'.lk-set>u{grid-row:1/3;grid-column:2;width:58px;height:6px;border-radius:3px;background:rgba(255,255,255,.1);overflow:hidden}.lk-set u s{display:block;height:100%;background:var(--gc)}',
'.lk-set>i{grid-row:1;grid-column:3;font-style:normal;font-size:11px;font-weight:850;text-align:right}.lk-set>em{grid-row:2;grid-column:3;font-style:normal;font-size:10.5px;font-weight:900;color:#ffd36a;text-align:right}',
'.lk-set.full>b::after{content:" ✓";color:#5fd38d}',
'.lk-tis{flex:0 0 100%;display:grid;grid-template-columns:1fr 1fr;gap:6px}',
'.lk-ti{display:flex;justify-content:space-between;align-items:center;gap:6px;padding:8px 10px;border-radius:10px;background:rgba(255,255,255,.05);font-size:11px;color:rgba(255,255,255,.45)}.lk-ti b{font-weight:850;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lk-ti i{font-style:normal;font-weight:800;font-size:10px;flex:0 0 auto}',
'.lk-ti.ok{background:rgba(255,210,63,.1);color:#ffd36a}',
'.lk-row2{display:flex;gap:7px;flex:0 0 100%;margin-top:2px}',
'.lk-rnd,.lk-rst{appearance:none;flex:1;padding:9px 4px;border:0;border-radius:12px;background:rgba(255,255,255,.08);color:#fff;font:inherit;font-size:12px;font-weight:850}',
'.lk-bar{display:flex;align-items:center;gap:10px;min-height:58px;padding:7px 8px 7px 7px;border-radius:14px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.07)}',
'.lk-bar.lk-hint{justify-content:center;color:rgba(255,255,255,.45);font-size:11.5px;font-weight:750;border-style:dashed;background:transparent}',
'.lk-bar .lk-ic{flex:0 0 48px;height:44px;border-radius:10px;background:var(--gt,linear-gradient(#f3f5f8,#e5e9ee));display:flex;align-items:center;justify-content:center;font-size:30px;line-height:0;overflow:hidden}.lk-bar .lk-ic svg.ar{max-width:42px;max-height:32px}.lk-bar .lk-bgi{width:40px;height:30px}',
'.lk-bt{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}.lk-bt b{font-size:13.5px;font-weight:900;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lk-bt small{font-size:10.5px;font-weight:750;color:rgba(255,255,255,.55);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
'.lk-gd{display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--gc,#8e98a3);margin-right:5px;vertical-align:1px}',
'.lk-bb{appearance:none;flex:0 0 auto;min-width:78px;padding:7px 12px;border:0;border-radius:12px;font:inherit;text-align:center;color:'+AO+';line-height:1.2}',
'.lk-bb.buy{display:flex;flex-direction:column;align-items:center;background:#ffd23f;box-shadow:0 3px 0 rgba(180,120,0,.55)}.lk-bb.buy small{display:inline-flex;align-items:center;gap:3px;font-size:10.5px;font-weight:900;color:#6b3f00!important;opacity:1}.lk-bb.buy b{font-size:14px;font-weight:950}',
'.lk-bb.buy.poor{background:rgba(255,255,255,.12);color:rgba(255,255,255,.6);box-shadow:none}',
'.lk-bb.eq{background:#fff;font-size:13px;font-weight:900;padding:10px 16px}',
'.lk-bb.no{border:1px dashed rgba(255,255,255,.25);background:transparent;color:rgba(255,255,255,.6);font-size:10.5px;font-weight:800;max-width:124px;white-space:normal;word-break:keep-all}',
'.lk-note{margin:0;font-size:11px;line-height:1.45;color:rgba(255,255,255,.5);flex:0 0 100%}',
'.dk-look{position:relative;appearance:none;display:flex;flex-direction:column;align-items:center;gap:1px;width:52px;padding:5px 0 4px;border-radius:14px;border:2px solid '+AO+';background:#fff6c8;color:'+AO+';font:inherit;box-shadow:0 3px 0 rgba(43,29,22,.4);pointer-events:auto}',
'.dk-look span{font-size:28px;line-height:0}.dk-look b{font-size:10px;font-weight:950}',
'.dk-look em{position:absolute;top:-7px;right:-8px;font-style:normal;font-size:8.5px;font-weight:950;background:#ff4d4f;color:#fff;border-radius:8px;padding:1px 4px;border:1.5px solid '+AO+';animation:znBl 1s ease-in-out infinite alternate}',
'.lk-bar.lk-hint{min-height:42px}',
'@media (max-height:720px){.lk{gap:8px}.lk-pv{flex-basis:90px;height:114px}.lk-st{transform:translateX(-50%) scale(1.2)}.lk-side{gap:4px}.lk-mn{font-size:15px}.lk-g button{padding:5px 4px}.lk-tabs button{padding:7px 0}.lk-grid{max-height:34vh}.lk-c .lk-ic{height:48px}}',
'@media (max-width:360px){.lk-pv{flex-basis:92px;height:124px}.lk-cards{gap:5px}.lk-c>i{font-size:10.5px}.lk-c .lk-ic{height:50px}.lk-stat{gap:10px}.lk-tabs button{font-size:11.5px}}',
'@media (prefers-reduced-motion:reduce){.dk-look em,.lk-c.g3 .lk-ic::after{animation:none}.lk-c{transition:none}}'

].join('\n');

/* ---------------- 우리 배송팀 (동료 2.0) · 게임머니로만, 보너스는 모두 더하기 ---------------- */
var TM_GR=[{n:'일반',c:'#9aa7b8',r:'C'},{n:'숙련',c:'#4ea5ff',r:'R'},{n:'에이스',c:'#b57cff',r:'E'},{n:'전설',c:'#ffc23a',r:'L'}];
var TM_HIRE=[0.6,2.5,10,40];
var TM_SH={d:'🌅 새벽조',m:'☀️ 주간조',n:'🌙 야간조'};
var TM_K={tap:{n:'터치 수익',v:[0.02,0.04,0.07,0.12]},cps:{n:'자동 수익',v:[0.02,0.04,0.07,0.12]},all:{n:'모든 수익',v:[0.01,0.02,0.035,0.06]},
  del:{n:'배송 완료 보너스',v:[0.03,0.06,0.1,0.16]},call:{n:'급한 콜·사건 보상',v:[0.04,0.08,0.13,0.2]},off:{n:'자리 비움 효율',v:[0.01,0.02,0.03,0.05]},
  peak:{n:'피크 타임',v:[1,2,3,5],u:'s'},combo:{n:'콤보 유지 시간',v:[40,80,130,200],u:'ms'},gold:{n:'황금 상자 확률',v:[0.05,0.1,0.18,0.3]}};
var TM_ST=[1,2,4,6];
var TM_BRF=[0.01,0.015,0.025,0.04];
var TM_P=[];
function tmP(id,n,g,k,sh,say,sk,L,s3,s5,t){ var p={id:id,n:n,g:g,k:k,sh:sh,say:say,sk:sk,L:L,s3:s3,s5:s5,t:t||'',st:TM_ST[g]}; TM_P.push(p); return p; }
tmP('bora','김보라',0,'tap','d','상자는 리듬이에요!','리듬 배송',{g:1,hs:4,hc:2,sk:1,eq:{tp:'t_hd_yel',ht:'h_cap_red'}},
  [[0,'기사님, 저 사실 드럼 쳤었어요.'],[1,'어쩐지 박자가 딱딱 맞더라!'],[0,'다음엔 분류장에서 공연할게요 ㅎㅎ']],
  [[0,'처음엔 금방 그만둘 줄 알았는데…'],[0,'기사님 덕분에 이 일이 좋아졌어요.'],[1,'우리 팀 박자는 네가 책임져!']]);
tmP('jun','이준호',0,'cps','m','제가 대신 다녀올게요','성실 근무',{g:0,hs:0,hc:1,sk:0,eq:{tp:'t_vest_yel',ht:'h_cap_blue'}},
  [[0,'저 원래 말수가 적어서 걱정했어요.'],[1,'말 대신 발로 일하잖아. 최고야.'],[0,'…감사합니다. 내일도 일찍 올게요.']],
  [[0,'기사님, 저 동생 학비 다 모았어요.'],[1,'진짜? 오늘 저녁은 내가 산다!'],[0,'이 팀에 온 게 제일 잘한 일이에요.']]);
tmP('mina','최민아',0,'off','n','밤에도 꼼꼼하게','야간 지킴이',{g:1,hs:2,hc:1,sk:2,eq:{tp:'t_pd_bk',gl:'g_rd'}},
  [[0,'밤 골목은 무섭지 않냐고요?'],[0,'별 보면서 다니면 하나도 안 무서워요.'],[1,'그 낭만, 나도 좀 나눠 줘.']],
  [[0,'기사님 자리 비운 사이 콜 다 받아 놨어요.'],[1,'역시 믿고 맡기는 민아!'],[0,'밤은 제 담당이니까요.']]);
tmP('sik','오재식',0,'del','m','어깨는 튼튼합니다','무거운 짐 담당',{g:0,hs:6,hc:0,sk:3,eq:{tp:'t_tee_bk',ac:'a_sc_red'}},
  [[0,'생수 6묶음? 한 번에 갑니다.'],[1,'허리 조심해, 재식아!'],[0,'헬스 3년 차의 자존심입니다!']],
  [[0,'형님, 저 대회 나가요. 응원 와 주실 거죠?'],[1,'팀 전원 플래카드 들고 간다!'],[0,'그럼 무조건 1등입니다!']]);
tmP('yuna','정유나',0,'combo','d','끊기지 않게, 착착!','연속 손놀림',{g:1,hs:5,hc:3,sk:1,eq:{tp:'t_mt_pink',ht:'h_bw_pink'}},
  [[0,'콤보 끊기면 저 잠 못 자요.'],[1,'그 집념이 무섭다 ㅋㅋ'],[0,'오늘 목표는 콤보 300이에요!']],
  [[0,'기사님 기록 깨 버렸어요. 화나셨어요?'],[1,'아니, 내 제자가 이겼는데 뭐!'],[0,'그럼 다음엔 둘이 같이 깨요!']]);
tmP('gu','박건우',0,'call','n','콜 들어오면 저요!','콜 낚아채기',{g:0,hs:1,hc:4,sk:0,eq:{tp:'t_leather',gl:'g_sun'}},
  [[0,'급한 콜은 심장이 뛰어서 좋아요.'],[1,'신호는 꼭 지키고!'],[0,'그건 기본이죠, 형!']],
  [[0,'예전엔 아무 데도 오래 못 붙어 있었는데…'],[0,'여긴 계속 있고 싶어요.'],[1,'건우 자리는 평생 비워 둘게.']]);
tmP('hye','윤혜진',1,'cps','m','동선만 잘 짜도 반은 끝','동선 설계',{g:1,hs:3,hc:0,sk:0,eq:{tp:'t_of',gl:'g_sq'}},
  [[0,'오늘 코스 다시 짰어요. 12분 단축!'],[1,'12분이면 커피 한 잔이네!'],[0,'그 커피는 기사님이 사시는 거죠?']],
  [[0,'제 동선표, 본사에서 쓰고 싶대요.'],[1,'우리 혜진이 이름 꼭 넣으라고 해!'],[0,'팀 이름으로 넣을게요. 같이 만든 거니까.']]);
tmP('tae','강태민',1,'tap','d','분류는 0.3초면 충분','분류 달인',{g:0,hs:1,hc:1,sk:2,eq:{tp:'t_spt',ht:'h_hb_red'}},
  [[0,'눈 감고도 지역 번호 다 외워요.'],[1,'진짜? 그럼 503호는?'],[0,'귤 할머니 댁이요. 그건 다 알아요 ㅋㅋ']],
  [[0,'새벽 분류 기록, 우리 팀이 1등 했어요!'],[1,'태민이 손이 다 했지.'],[0,'아뇨, 보라 박자 덕분이에요.']]);
tmP('seo','서다은',1,'gold','n','이 상자, 뭔가 반짝여요','황금 눈썰미',{g:1,hs:3,hc:5,sk:1,eq:{tp:'t_kn_pur',gl:'g_rd_gold'}},
  [[0,'황금 상자는 소리가 달라요. 짤랑.'],[1,'그걸 귀로 듣는다고?'],[0,'믿어 보세요. 오늘 하나 나와요.']],
  [[0,'기사님 운이 좋은 게 아니라…'],[0,'제가 옆에 있어서 그런 거예요 ㅎㅎ'],[1,'인정. 우리 팀 행운 담당!']]);
tmP('min','문성민',1,'call','m','단골은 제가 챙깁니다','단골 관리',{g:0,hs:0,hc:2,sk:3,eq:{tp:'t_sh_w',ac:'a_bt_bk'}},
  [[0,'303호 사장님이 기사님 안부 물으셨어요.'],[1,'성민이 덕분에 동네가 다 친구네.'],[0,'인사 한마디가 다음 콜이 되거든요.']],
  [[0,'단골 고객님들이 감사 편지를 모아 주셨어요.'],[1,'이건 액자에 걸자!'],[0,'제 인생 첫 상장 같아요.']]);
tmP('ara','한아라',1,'peak','d','피크 타임은 제 무대!','피크 지휘',{g:1,hs:4,hc:6,sk:0,eq:{tp:'t_varsity',ht:'h_cap_bk'}},
  [[0,'물량 몰릴 때 오히려 신나요.'],[1,'그때 네 목소리가 제일 크더라.'],[0,'"다들 3번 레인으로!" 이거요? ㅋㅋ']],
  [[0,'기사님, 저 나중에 팀장 해 보고 싶어요.'],[1,'벌써 반은 하고 있는데?'],[0,'그럼 기사님 밑에서 마저 배울게요.']]);
tmP('rex','류재혁',2,'all','n','밤길은 내 구역','야간 에이스',{g:0,hs:1,hc:1,sk:2,eq:{tp:'t_pd_bk',gl:'g_sun',ac:'a_hs'}},
  [[0,'이 동네 야간 배송, 원래 내가 1등이었지.'],[1,'지금은요?'],[0,'…지금은 우리 팀이 1등이지.']],
  [[0,'예전 회사에선 혼자였어.'],[0,'여기선 등 뒤가 든든하네.'],[1,'재혁 씨 등은 우리가 지킬게요.']]);
tmP('jin','신지안',2,'cps','d','반복은 기계한테','자동화 설계',{g:1,hs:2,hc:6,sk:1,eq:{tp:'t_dl',gl:'g_mono'}},
  [[0,'분류 레인에 센서 하나 달았어요.'],[1,'허락은… 받은 거죠?'],[0,'소장님이 대박이래요 ㅎㅎ']],
  [[0,'제가 만든 시스템, 이름 붙여도 돼요?'],[1,'당연하지. 뭐로 할 건데?'],[0,'"우리 팀 1호". 다 같이 만든 거니까요.']]);
tmP('hwa','백하윤',2,'tap','m','번개처럼 톡톡!','번개 손',{g:1,hs:4,hc:4,sk:0,eq:{tp:'t_sh_sky',ht:'h_bn_yel'}},
  [[0,'제 손가락 보이세요? 안 보이죠?'],[1,'진짜 안 보여 ㅋㅋ'],[0,'연습만 1년 했어요.']],
  [[0,'유나랑 둘이 콤보 대회 나가기로 했어요!'],[1,'우승하면 회식 쏜다!'],[0,'약속했어요, 팀장님!']]);
tmP('dok','독고철',2,'del','n','체력은 무한이다','무한 체력',{g:0,hs:6,hc:5,sk:4,eq:{tp:'t_stt',ac:'a_sc_grn'}},
  [[0,'이 나이에 아직 계단 20층 뛴다.'],[1,'철 선배는 진짜 철인이네요.'],[0,'허허, 비결은 아침 미역국이지.']],
  [[0,'젊은 친구들이 나를 선배라 불러 주니…'],[0,'다시 청춘 같구먼.'],[1,'선배는 우리 팀 기둥이에요.']]);
tmP('sol','남솔',2,'off','m','자리 비워도 걱정 마세요','원격 배차',{g:1,hs:0,hc:2,sk:2,eq:{tp:'t_kn_cream',gl:'g_rd',ac:'a_hs'}},
  [[0,'휴대폰 하나면 배차 다 돼요.'],[1,'그럼 나 잠깐 쉬어도…?'],[0,'딱 10분만이에요 ㅎㅎ']],
  [[0,'기사님 쉬는 시간 지키는 게 제 일이에요.'],[1,'솔 덕분에 잠을 다 자 보네.'],[0,'잘 쉬어야 잘 달리죠.']]);
tmP('ace','서윤',3,'all','m','배송에 늦음은 없다','전설의 코스',{g:1,hs:3,hc:1,sk:1,eq:{tp:'t_leather',gl:'g_star',ac:'a_md'}},
  [[0,'이 동네에 내 이름 아는 사람 많지?'],[1,'택배 기사라면 다 알죠.'],[0,'그 이름, 이제 너희 팀 거야.']],
  [[0,'은퇴하려던 참이었어.'],[0,'근데 이 팀 보니까 한 번 더 달리고 싶네.'],[1,'끝까지 같이 달려요, 선배.']],'전설의 퀵');
tmP('iron','우진',3,'cps','d','물량은 내가 막는다','강철 분류장',{g:0,hs:6,hc:1,sk:3,eq:{tp:'t_knt',ht:'h_knt'}},
  [[0,'30년 동안 분류장 하루도 안 빠졌다.'],[1,'그 기록, 우리가 이어 갈게요.'],[0,'좋다. 내일 새벽 4시.']],
  [[0,'내 장갑 받아라. 첫날부터 낀 거다.'],[1,'이걸 저한테요…?'],[0,'너라면 끝까지 갈 거다.']],'강철 반장');
tmP('luna','루나',3,'tap','n','달이 뜨면 빨라져요','달빛 질주',{g:1,hs:5,hc:7,sk:1,eq:{tp:'t_ang',ht:'h_ang'}},
  [[0,'달 밝은 밤엔 상자가 가벼워져요.'],[1,'그게 무슨 원리야?'],[0,'비밀이에요. 루나만 아는 ㅎㅎ']],
  [[0,'이 동네 밤하늘이 제일 예뻐요.'],[0,'그래서 계속 여기서 달릴래요.'],[1,'루나 자리는 언제나 여기야.']],'달빛 배달부');
tmP('sky','하늘',3,'gold','d','하늘에서 보면 다 보여요','하늘길 탐지',{g:0,hs:1,hc:3,sk:0,eq:{tp:'t_spc',ht:'h_spc'}},
  [[0,'드론으로 보면 황금 상자가 반짝여요.'],[1,'그건 반칙 아니야?'],[0,'능력이죠, 능력 ㅋㅋ']],
  [[0,'언젠가 달까지 배송 가는 게 꿈이에요.'],[1,'우리 회사가 그 꿈 태워 줄게.'],[0,'그때도 같은 팀이에요!']],'하늘길 조종사');
var TM_BY={}; TM_P.forEach(function(p){ TM_BY[p.id]=p; });
var TM_PR=[['bora','tae','새벽 리듬 듀오'],['jun','hye','성실 동선 콤비'],['mina','seo','밤의 눈'],['sik','dok','철벽 운반조'],['yuna','hwa','콤보 자매'],
  ['gu','min','콜 형제'],['ara','jin','새벽 지휘소'],['rex','luna','야간 질주'],['sol','ace','원격 레전드'],['iron','sky','하늘과 땅']];
var TM_PRB=0.03, TM_SYB=0.04, TM_BC=null, TM_LVMAX=10, TM_EQS=['tp','bt','sh','ht','gl','ac'];

function tmNorm(o){
  o=(o&&typeof o==='object')?o:{};
  var n=function(v,lo,hi){ v=Number(v); return isFinite(v)?Math.max(lo,Math.min(hi,v)):lo; }, dy=function(v){ return /^\d{4}-\d\d-\d\d$/.test(String(v||''))?String(v):''; };
  var r={own:{},team:[],br:[],bt:n(o.bt,0,9e15),d:dy(o.d),r:Math.floor(n(o.r,0,99)),ap:[],ms:dy(o.ms),st0:o.st0?1:0};
  var ow=(o.own&&typeof o.own==='object')?o.own:{};
  TM_P.forEach(function(p){
    var x=ow[p.id]; if(!x||typeof x!=='object') return;
    var e={}, xe=(x.eq&&typeof x.eq==='object')?x.eq:{};
    TM_EQS.forEach(function(s){ var v=xe[s]; if(typeof v==='string'&&LK_BY[v]&&LK_BY[v].s===s) e[s]=v; });
    r.own[p.id]={lv:Math.floor(n(x.lv,1,TM_LVMAX)),xp:Math.floor(n(x.xp,0,1e9)),a:Math.floor(n(x.a,0,100)),ck:dy(x.ck),td:dy(x.td),tn:Math.floor(n(x.tn,0,9)),s:Math.floor(n(x.s,0,3)),eq:e};
  });
  var seen={};
  (Array.isArray(o.br)?o.br:[]).forEach(function(id){ if(r.own[id]&&!seen[id]&&r.br.length<3){ seen[id]=1; r.br.push(id); } });
  (Array.isArray(o.team)?o.team:[]).forEach(function(id){ if(r.own[id]&&!seen[id]&&r.team.length<5){ seen[id]=1; r.team.push(id); } });
  if(Array.isArray(o.ap)) o.ap.slice(0,3).forEach(function(id){ if(TM_BY[id]) r.ap.push(id); });
  return r;
}
function tmS(){ if(!S.tm) S.tm=tmNorm(null); return S.tm; }
function tmRk(){ return Math.max(0,S.story|0); }
function tmOn(){ return !!S&&S.story>=1; }
function tmU(){ return LK_U[Math.min(10,lkRank())]; }
function tmR2(v){ if(v<100) return Math.max(1,Math.round(v)); var e=Math.pow(10,Math.floor(Math.log10(v))-1); return Math.round(v/e)*e; }
function tmSlots(){ var r=tmRk(); return 3+(r>=5?1:0)+(r>=8?1:0); }
function tmBrMax(){ var r=tmRk(); return r>=9?3:(r>=8?2:(r>=6?1:0)); }
function tmNeed(lv){ return Math.round(80*Math.pow(1.45,lv-1)); }
function tmLvM(lv){ return 1+0.08*(lv-1); }
function tmHearts(a){ return Math.floor(a/20); }
function tmVal(p,o){ return TM_K[p.k].v[p.g]*tmLvM(o.lv)*(o.a>=100?1.2:1); }
function tmName(p){ return (p.t?p.t+' ':'')+p.n; }
function tmDirty(){ TM_BC=null; }
function tmCalc(){
  var z=tmS(), b={}, k, sh={}, n=0, on={};
  for(k in TM_K) b[k]=0;
  z.team.forEach(function(id){ var p=TM_BY[id], o=z.own[id]; if(!p||!o) return; b[p.k]+=tmVal(p,o); sh[p.sh]=(sh[p.sh]||0)+1; on[id]=1; });
  var pr=[]; TM_PR.forEach(function(x){ if(on[x[0]]&&on[x[1]]){ pr.push(x[2]); b.all+=TM_PRB; } });
  var sy=''; for(k in sh) if(sh[k]>=3){ sy=k; b.all+=TM_SYB; break; }
  return {b:b,pr:pr,sy:sy,z:z};
}
function tmB(kind){
  if(!S||!S.tm||!S.tm.team.length) return 0;
  if(!TM_BC||TM_BC.z!==S.tm) TM_BC=tmCalc();
  return TM_BC.b[kind]||0;
}
function tmTxt(p,v){
  var K=TM_K[p.k];
  if(K.u==='s') return K.n+' +'+(Math.round(v*10)/10)+'초';
  if(K.u==='ms') return K.n+' +'+(v/1000).toFixed(2)+'초';
  return K.n+' +'+(Math.round(v*1000)/10)+'%';
}
function tmNew(){ return {lv:1,xp:0,a:0,ck:'',td:'',tn:0,s:0,eq:{}}; }
function tmEnsure(){
  var z=tmS();
  if(tmOn()&&!z.st0){ z.st0=1; if(!z.own.jun){ z.own.jun=tmNew(); if(z.team.length<tmSlots()) z.team.push('jun'); } tmDirty(); save(); paintTeamStage(); return true; }
  return false;
}
/* 면접: 하루 3명, 다시 부르기는 하루 5번 */
function tmW(){ var r=tmRk(); return r<2?[85,15,0,0]:(r<4?[60,32,8,0]:(r<6?[45,35,17,3]:(r<8?[35,35,22,8]:[28,34,26,12]))); }
function tmGen(){
  var z=tmS(), w=tmW(), out=[], tot=w[0]+w[1]+w[2]+w[3], tries=0;
  while(out.length<3&&tries<40){
    tries++;
    var x=Math.random()*tot, g=0; while(g<3&&x>=w[g]){ x-=w[g]; g++; }
    for(var gg=g;gg>=0;gg--){
      var pool=TM_P.filter(function(p){ return p.g===gg&&!z.own[p.id]&&out.indexOf(p.id)<0&&tmRk()>=p.st; });
      if(pool.length){ out.push(pool[Math.floor(Math.random()*pool.length)].id); break; }
    }
    if(gg<0) break;
  }
  z.ap=out;
}
function tmDay(){
  var z=tmS(), d=kstDay();
  if(z.d!==d){ z.d=d; z.r=0; tmGen(); save(); }
  z.ap=z.ap.filter(function(id){ return !z.own[id]; });
}
function tmHireC(p){ return tmR2(TM_HIRE[p.g]*tmU()); }
function tmRerollC(){ var z=tmS(); return z.r<1?0:tmR2(0.2*tmU()*z.r); }
function tmCoffeeC(){ return tmR2(0.03*tmU()); }
function tmPartyC(){ return tmR2(0.5*tmU()*Math.max(1,tmS().team.length)/3); }
function tmTrainC(o){ return tmR2(0.3*tmU()*Math.pow(1.3,o.lv-1)); }
function tmPay(c){ if(S.m<c) return false; S.m-=c; return true; }
function tmXp(id,x,quiet){
  var o=tmS().own[id], p=TM_BY[id]; if(!o||!p||o.lv>=TM_LVMAX) return false;
  o.xp+=x; var up=false;
  while(o.lv<TM_LVMAX&&o.xp>=tmNeed(o.lv)){ o.xp-=tmNeed(o.lv); o.lv++; up=true; }
  if(o.lv>=TM_LVMAX) o.xp=0;
  if(up){ tmDirty(); if(!quiet) banner('<b>📈 '+esc(p.n)+' Lv.'+o.lv+'</b><i>'+esc(tmTxt(p,tmVal(p,o)))+'</i>','',1500); }
  return up;
}
/* 배송 1건마다 팀 전원 경험치 +1 */
function tmDel(){
  if(!S||!S.tm||!S.tm.team.length) return;
  var up=false; S.tm.team.forEach(function(id){ if(tmXp(id,1)) up=true; });
  if(up) calc();
}
function tmLove(id,d){
  var o=tmS().own[id], p=TM_BY[id]; if(!o||!p) return;
  var b=o.a; o.a=Math.min(100,o.a+d);
  if(b<60&&o.a>=60&&!(o.s&1)){ o.s|=1; tmScene(p,0); }
  if(b<100&&o.a>=100&&!(o.s&2)){ o.s|=2; tmDirty(); tmScene(p,1); }
}
function tmFace(p,o,tr){
  var e={}, s;
  for(s in p.L.eq) e[s]=p.L.eq[s];
  if(o&&o.eq) for(s in o.eq) e[s]=o.eq[s];
  if(tr) for(s in tr) e[s]=tr[s];
  if(!e.bt) e.bt=p.L.g?'b2':'b1';
  return lkArt([1,3,5,8][p.g],{g:p.L.g,hs:p.L.hs,hc:p.L.hc,sk:p.L.sk,eq:e});
}
/* Read the existing active assignments, not the bench or branch staff. */
function paintTeamStage(){
  var stage=$('#cgTeamStage'); if(!stage||!S) return;
  var z=S.tm, ids=z&&z.own&&Array.isArray(z.team)?z.team.filter(function(id){return !!(TM_BY[id]&&z.own[id]);}).slice(0,5):[];
  var key=JSON.stringify(ids.map(function(id){return [id,z.own[id].eq||{}];}));
  if(stage.getAttribute('data-team-key')!==key){
    var lanes=[78,35,89,24,46], rows=[1,2,13,12,10];
    stage.setAttribute('data-team-key',key);
    stage.innerHTML=ids.map(function(id,i){
      var p=TM_BY[id];
      return '<span class="cg-team-stage-mate" data-team-id="'+id+'" style="--tm-lane:'+lanes[i]+'%;--tm-row:'+rows[i]+'px;--tm-delay:'+(-i*0.085).toFixed(3)+'s" title="'+esc(p.n)+'">'+tmFace(p,z.own[id])+'</span>';
    }).join('');
  }
  stage.hidden=!ids.length;
  petMood();
}
function tmScene(p,w){
  var ln=w?p.s5:p.s3;
  queueModal('<div class="tm-sc"><small>'+(w?'💖 마음이 통했어요':'💕 조금 더 가까워졌어요')+'</small><h3>'+esc(tmName(p))+'</h3>'+
    '<div class="tm-scl">'+ln.map(function(l){ return '<div class="tm-bb'+(l[0]?' me':'')+'">'+(l[0]?'':'<span class="tm-bf">'+tmFace(p,tmS().own[p.id])+'</span>')+'<p>'+esc(l[1])+'</p></div>'; }).join('')+'</div>'+
    (w?'<p class="tm-scn">마음 스킬이 열렸어요 · '+esc(p.sk)+' 효과 ×1.2</p>':'')+
    '<div class="cg-mo-row"><button type="button" class="cg-btn go" data-cg="close">좋아요</button></div></div>');
  try{ sReveal(w?'E':'R'); }catch(e){}
}
/* ---------- 동료 탭 ---------- */
function tmTabHTML(){
  var v=T.tmv||'team', h='<div class="tm-sub" role="tablist">';
  [['team','👥 우리 팀'],['hire','📝 면접'],['br','🏢 지점'],['card','🎁 인연 카드']].forEach(function(x){ h+='<button type="button" class="'+(v===x[0]?'on':'')+'" data-cg="tmv" data-k="'+x[0]+'">'+x[1]+(x[0]==='hire'&&tmOn()&&tmNewAp()?'<em>N</em>':'')+'</button>'; });
  h+='</div>';
  if(v==='card') return h+cardTabHTML();
  if(!tmOn()) return h+'<div class="tm-lock">🔒 신입 기사가 되면 나만의 배송팀을 꾸릴 수 있어요.</div>';
  tmEnsure(); tmDay();
  if(v==='hire') return h+tmHireHTML();
  if(v==='br') return h+tmBrHTML();
  return h+tmTeamHTML();
}
function tmNewAp(){ var z=S.tm; return !!z&&(z.d!==kstDay()||z.ap.some(function(id){ return !z.own[id]; }))&&T.tmSeenAp!==kstDay(); }
function tmCard(id,mode){
  var p=TM_BY[id], o=tmS().own[id], G=TM_GR[p.g], hz=tmHearts(o.a);
  return '<button type="button" class="tm-c g'+p.g+'" style="--gc:'+G.c+'" data-cg="tmopen" data-k="'+id+'"><span class="tm-f">'+tmFace(p,o)+'</span>'+
    '<em class="tm-g">'+G.n+'</em><b>'+esc(p.n)+'</b><i>Lv.'+o.lv+' · '+'💗'.repeat(hz)+'<span class="tm-h0">'+'♡'.repeat(5-hz)+'</span></i>'+
    '<u>'+esc(tmTxt(p,tmVal(p,o)))+'</u>'+(mode==='br'?'<s>🏢 지점장</s>':'')+'</button>';
}
function tmSum(){
  var c=TM_BC&&TM_BC.z===S.tm?TM_BC:(TM_BC=tmCalc()), b=c.b, out=[];
  ['all','cps','tap','del','call','off','gold','peak','combo'].forEach(function(k){ if(b[k]>0) out.push(tmTxt({k:k},b[k])); });
  return {t:out,c:c};
}
function tmTeamHTML(){
  var z=tmS(), sl=tmSlots(), sm=tmSum(), d=kstDay(), i;
  var h='<div class="tm-hd"><div><b>👥 배치 '+z.team.length+'/'+sl+'</b><i>'+(sm.t.length?esc(sm.t.join(' · ')):'동료를 배치하면 팀 보너스가 생겨요')+'</i>';
  if(sm.c.pr.length||sm.c.sy) h+='<i class="tm-syn">'+sm.c.pr.map(function(x){ return '🤝 '+esc(x); }).join(' ')+(sm.c.sy?' 🔥 '+TM_SH[sm.c.sy]+' 시너지':'')+'</i>';
  h+='</div><button type="button" class="cg-btn'+(z.ms!==d&&z.team.length?' go':'')+'" data-cg="tmparty"'+(z.ms===d||!z.team.length?' aria-disabled="true"':'')+'>🍻 회식<small>'+(z.ms===d?'오늘 완료':won(tmPartyC()))+'</small></button></div>';
  h+='<div class="tm-grid">';
  for(i=0;i<sl;i++) h+=z.team[i]?tmCard(z.team[i]):'<button type="button" class="tm-c tm-empty" data-cg="tmv" data-k="'+(tmBench().length?'team':'hire')+'"><span>＋</span><i>'+(tmBench().length?'아래 동료를 눌러 배치':'면접에서 새 동료 뽑기')+'</i></button>';
  if(sl<5) h+='<div class="tm-c tm-empty off"><span>🔒</span><i>'+(sl<4?'영업소 소장이 되면':'본부장이 되면')+' 자리 +1</i></div>';
  h+='</div>';
  var bn=tmBench();
  if(bn.length){ h+='<p class="tm-lb">대기 중인 동료 '+bn.length+'명</p><div class="tm-grid">'; bn.forEach(function(id){ h+=tmCard(id); }); h+='</div>'; }
  var own=Object.keys(z.own).length;
  h+='<p class="cg-note">만난 동료 '+own+'/'+TM_P.length+' · 배송할 때마다 배치된 동료가 경험치를 얻어요 · ☕ 커피와 🍻 회식으로 친해지면 이야기와 마음 스킬이 열려요<br>같은 조 3명이면 시너지 +'+Math.round(TM_SYB*100)+'%, 단짝 둘이 함께면 +'+Math.round(TM_PRB*100)+'% (모든 수익)</p>';
  return h;
}
function tmBench(){ var z=tmS(); return TM_P.map(function(p){ return p.id; }).filter(function(id){ return z.own[id]&&z.team.indexOf(id)<0&&z.br.indexOf(id)<0; }); }
function tmHireHTML(){
  var z=tmS(); T.tmSeenAp=kstDay();
  var h='<div class="tm-hd"><div><b>📝 오늘의 지원자</b><i>매일 새 지원자가 와요 · 다음 지원자까지 '+hms(lkLeftDay())+'<br>'+(tmRk()<6?'전설 동료는 지점장(직급)부터 지원해요':'전설 동료가 지원할 수도 있어요')+'</i></div>'+
    tmReBtn()+'</div>';
  if(!z.ap.length) h+='<div class="tm-lock">'+(Object.keys(z.own).length>=TM_P.filter(function(p){ return tmRk()>=p.st; }).length?'지금 만날 수 있는 동료를 모두 뽑았어요. 직급이 오르면 새 얼굴이 와요.':'오늘 지원자를 모두 만났어요. 내일 또 와요.')+'</div>';
  z.ap.forEach(function(id){
    var p=TM_BY[id], G=TM_GR[p.g], c=tmHireC(p);
    h+='<div class="tm-ap g'+p.g+'" style="--gc:'+G.c+'"><span class="tm-f">'+tmFace(p,null)+'</span><div><em class="tm-g">'+G.n+'</em><b>'+esc(tmName(p))+'</b><i>"'+esc(p.say)+'"</i>'+
      '<u>'+TM_SH[p.sh]+' · '+esc(p.sk)+': '+esc(tmTxt(p,TM_K[p.k].v[p.g]))+'</u></div>'+
      tmHireBtn(id,c)+'</div>';
  });
  h+='<p class="cg-note">계약금은 게임 안 정산금으로만 내요 · 뽑은 동료는 새 출발해도 그대로예요</p>';
  return h;
}
function tmReBtn(){ var z=tmS(), c=tmRerollC(), end=z.r>=5, ok=!end&&S.m>=c; return '<button type="button" class="cg-btn tm-hb'+(ok?' go':' poor')+'" data-cg="tmre"'+(ok?'':' aria-disabled="true"')+'>🔄 다시 부르기<small>'+(end?'오늘은 끝 · 내일 또':(c?won(c):'무료 1번'))+'</small>'+(!end&&!ok?'<em>'+won(c-S.m)+' 부족</em>':'')+'</button>'; }
function tmHireBtn(id,c){ var ok=S.m>=c; return '<button type="button" class="cg-btn tm-hb'+(ok?' go':' poor')+'" data-cg="tmhire" data-k="'+id+'" data-c="'+c+'"'+(ok?'':' aria-disabled="true"')+'>뽑기<small>'+won(c)+'</small>'+(ok?'':'<em>'+won(c-S.m)+' 부족</em>')+'</button>'; }
/* 동료 탭은 통째로 다시 그리지 않으니, 면접 버튼만 돈에 맞춰 0.5초마다 고쳐요 */
function tmLive(){
  if(T.tab!=='card'||T.tmv!=='hire') return;
  var rb=document.querySelector('#cgList [data-cg="tmre"]');
  if(rb){ var d0=document.createElement('div'); d0.innerHTML=tmReBtn(); if(rb.outerHTML!==d0.firstChild.outerHTML) rb.replaceWith(d0.firstChild); }
  var bs=document.querySelectorAll('#cgList [data-cg="tmhire"][data-c]');
  for(var i=0;i<bs.length;i++){ var b=bs[i], c=+b.getAttribute('data-c'), ok=S.m>=c, was=b.classList.contains('go');
    if(ok!==was||!ok){ var h=tmHireBtn(b.getAttribute('data-k'),c), d=document.createElement('div'); d.innerHTML=h; var nb=d.firstChild; if(b.outerHTML!==nb.outerHTML) b.replaceWith(nb); if(ok&&!was) mo(nb,{scale:[1,1.08,1]},{duration:0.3}); } }
}
function tmBrRate(){ var z=tmS(), f=0; z.br.forEach(function(id){ var p=TM_BY[id]; if(p) f+=TM_BRF[p.g]; }); return f; }
function tmBrAcc(){ var z=tmS(); if(!z.br.length||!z.bt) return 0; var sec=Math.min(12*3600,Math.max(0,(Date.now()-z.bt)/1000)); return C().cps*tmBrRate()*sec; }
function tmBrHTML(){
  var z=tmS(), mx=tmBrMax(), acc=tmBrAcc();
  var h='<div class="tm-hd"><div><b>🏢 내 지점 '+z.br.length+'/'+mx+'</b><i>'+(mx?'Lv.10에 💗4개 이상인 동료를 지점장으로 올릴 수 있어요. 지점은 자동 수익의 일부를 따로 모아요 (최대 12시간).':'직급이 지점장이 되면 동료를 지점장으로 올릴 수 있어요.')+'</i></div>'+
    '<button type="button" class="cg-btn'+(acc>0?' go':'')+'" data-cg="tmbr"'+(acc>0?'':' aria-disabled="true"')+'>정산 받기<small>'+won(acc)+'</small></button></div>';
  if(z.br.length){ h+='<div class="tm-grid">'; z.br.forEach(function(id){ h+=tmCard(id,'br'); }); h+='</div><p class="tm-lb">지점 수익: 자동 수익의 '+Math.round(tmBrRate()*100)+'%가 쌓여요</p>'; }
  var can=TM_P.filter(function(p){ var o=z.own[p.id]; return o&&z.br.indexOf(p.id)<0&&o.lv>=TM_LVMAX&&o.a>=80; });
  h+='<p class="tm-lb">승진할 수 있는 동료 '+can.length+'명</p>';
  if(can.length){ h+='<div class="tm-grid">'; can.forEach(function(p){ h+=tmCard(p.id); }); h+='</div>'; }
  h+='<p class="cg-note">지점 자리: 지점장 1 · 본부장 2 · 대표 3 · 지점장이 된 동료는 팀에서 빠지고, 등급에 따라 자동 수익의 1~4%를 모아요</p>';
  return h;
}
/* ---------- 동료 상세 ---------- */
function tmOpen(id){
  if(!TM_BY[id]||!tmS().own[id]) return false;
  T.tmSel=id; T.tmDv='info'; T.tmDs='tp';
  queueModal('<div class="tm-d" id="tmBox">'+tmDetail()+'</div>');
  return true;
}
function tmDetail(){
  var id=T.tmSel, p=TM_BY[id], z=tmS(), o=z.own[id]; if(!p||!o) return '';
  var G=TM_GR[p.g], hz=tmHearts(o.a), d=kstDay(), inT=z.team.indexOf(id)>=0, inB=z.br.indexOf(id)>=0;
  var h='<div class="tm-dh g'+p.g+'" style="--gc:'+G.c+'"><span class="tm-df">'+tmFace(p,o)+'</span><div><em class="tm-g">'+G.n+'</em><h3>'+esc(tmName(p))+'</h3><i>"'+esc(p.say)+'"</i><u>'+TM_SH[p.sh]+(inB?' · 🏢 지점장':(inT?' · 배치 중':' · 대기 중'))+'</u></div></div>';
  if(T.tmDv==='dress') return h+tmDressHTML(p,o);
  var need=tmNeed(o.lv), pc=o.lv>=TM_LVMAX?100:Math.round(o.xp/need*100);
  h+='<div class="tm-dk"><b>⚡ '+esc(p.sk)+'</b><span>'+esc(tmTxt(p,tmVal(p,o)))+'</span>'+(o.a>=100?'<em>💖 마음 스킬 ×1.2</em>':'<em class="off">💗5개면 마음 스킬 ×1.2</em>')+'</div>';
  h+='<div class="tm-bar"><span>Lv.'+o.lv+(o.lv>=TM_LVMAX?' (최대)':'')+'</span><div><i style="width:'+pc+'%"></i></div><small>'+(o.lv>=TM_LVMAX?'만렙':(fmt(o.xp)+'/'+fmt(need)+' 배송'))+'</small></div>';
  h+='<div class="tm-bar tm-lov"><span>'+'💗'.repeat(hz)+'<b>'+'♡'.repeat(5-hz)+'</b></span><div><i style="width:'+o.a+'%"></i></div><small>호감도 '+o.a+'/100</small></div>';
  var pr=null; TM_PR.forEach(function(x){ if(x[0]===id||x[1]===id) pr=x; });
  if(pr){ var mate=TM_BY[pr[0]===id?pr[1]:pr[0]]; h+='<p class="tm-pr">🤝 단짝 '+esc(mate.n)+' · "'+esc(pr[2])+'" 함께 배치하면 모든 수익 +'+Math.round(TM_PRB*100)+'%'+(z.own[mate.id]?'':' (아직 못 만났어요)')+'</p>'; }
  var tc=tmTrainC(o), cc=tmCoffeeC(), tl=o.td===d?o.tn:0;
  h+='<div class="tm-acts">';
  if(!inB) h+=inT?'<button type="button" class="cg-btn" data-cg="tmout" data-k="'+id+'">⬇️ 배치 빼기</button>':'<button type="button" class="cg-btn go" data-cg="tmin" data-k="'+id+'">⬆️ 팀에 배치</button>';
  h+='<button type="button" class="cg-btn'+(o.ck===d?'':' go')+'" data-cg="tmcof" data-k="'+id+'"'+(o.ck===d||o.a>=100?' aria-disabled="true"':'')+'>☕ 커피<small>'+(o.a>=100?'최고 호감':(o.ck===d?'내일 또':won(cc)+' · 💗+6'))+'</small></button>';
  h+='<button type="button" class="cg-btn" data-cg="tmtr" data-k="'+id+'"'+(o.lv>=TM_LVMAX||tl>=3?' aria-disabled="true"':'')+'>📚 교육<small>'+(o.lv>=TM_LVMAX?'만렙':(tl>=3?'오늘 3번 끝':won(tc)+' · 경험치 +60%'))+'</small></button>';
  h+='<button type="button" class="cg-btn" data-cg="tmdress" data-k="'+id+'">👔 옷 입히기</button>';
  if(!inB&&o.lv>=TM_LVMAX&&o.a>=80) h+='<button type="button" class="cg-btn go" data-cg="tmpro" data-k="'+id+'"'+(z.br.length>=tmBrMax()?' aria-disabled="true"':'')+'>🏢 지점장 승진<small>'+(tmBrMax()?(z.br.length>=tmBrMax()?'지점 자리가 꽉 찼어요':'자동 수익의 '+Math.round(TM_BRF[p.g]*100)+'% 모으기'):'직급 지점장부터')+'</small></button>';
  if(inB) h+='<button type="button" class="cg-btn" data-cg="tmdemo" data-k="'+id+'">↩️ 팀으로 복귀</button>';
  h+='</div>';
  if(o.s) h+='<div class="tm-rp">'+((o.s&1)?'<button type="button" data-cg="tmsc" data-k="'+id+'" data-i="0">📖 이야기 1</button>':'')+((o.s&2)?'<button type="button" data-cg="tmsc" data-k="'+id+'" data-i="1">📖 이야기 2</button>':'')+'</div>';
  h+='<div class="cg-mo-row"><button type="button" class="cg-btn" data-cg="close">닫기</button></div>';
  return h;
}
function tmDressHTML(p,o){
  var sl=T.tmDs||'tp', h='<div class="tm-dt">';
  [['tp','윗옷'],['bt','바지'],['sh','신발'],['ht','모자'],['gl','안경'],['ac','소품']].forEach(function(x){ h+='<button type="button" class="'+(sl===x[0]?'on':'')+'" data-cg="tmds" data-k="'+x[0]+'">'+x[1]+'</button>'; });
  h+='</div><div class="tm-dg"><button type="button" class="tm-it'+(!o.eq[sl]?' on':'')+'" data-cg="tmwear" data-k="">'+svA(30,30,'<circle cx="15" cy="15" r="11" fill="none"/><path d="M8 8 L22 22"/>')+'<i>기본</i></button>';
  var n=0;
  LK_ITEMS.forEach(function(it){
    if(it.s!==sl||it.rk!=null||!lkHas(it.id)) return; n++;
    h+='<button type="button" class="tm-it'+(o.eq[sl]===it.id?' on':'')+'" data-cg="tmwear" data-k="'+it.id+'" style="--gc:'+LK_GR[it.g].c+'">'+lkIco(it)+'<i>'+esc(lkNm(it))+'</i></button>';
  });
  h+='</div><p class="cg-note">'+(n?'꾸미기 상점에서 산 옷을 동료에게도 입힐 수 있어요':'꾸미기 상점에서 옷을 사면 동료에게도 입힐 수 있어요')+'</p>';
  h+='<div class="cg-mo-row"><button type="button" class="cg-btn go" data-cg="tmback">다 입혔어요</button></div>';
  return h;
}
function tmPaint(){ var b=$('#tmBox'); if(b) b.innerHTML=tmDetail(); if(T.tab==='card') renderList(true); }
function tmAfter(){ tmDirty(); calc(); save(); touch(true); paintTeamStage(); tmPaint(); }
function tmAct(a,t){
  var k=t.getAttribute('data-k')||'', z=tmS(), p=TM_BY[k], o=z.own[k], d=kstDay(), c;
  if(a==='tmv'){ T.tmv=k||'team'; sClick(); renderList(true); return true; }
  if(a==='tmopen'){ sClick(); return tmOpen(k); }
  if(a==='tmre'){
    if(z.r>=5) return false; c=tmRerollC(); if(!tmPay(c)) return false;
    z.r++; tmGen(); save(); touch(true); sCoin(); renderList(true); return true;
  }
  if(a==='tmhire'){
    if(!p||o||z.ap.indexOf(k)<0) return false; c=tmHireC(p); if(!tmPay(c)) return false;
    z.own[k]=tmNew(); z.ap=z.ap.filter(function(x){ return x!==k; });
    if(z.team.length<tmSlots()) z.team.push(k);
    tmDirty(); calc(); save(); touch(true); paintTeamStage(); renderList(true); tmReveal(p); return true;
  }
  if(a==='tmparty'){
    if(z.ms===d||!z.team.length) return false; c=tmPartyC(); if(!tmPay(c)) return false;
    z.ms=d; var tm=z.team.slice(); tm.forEach(function(id){ tmLove(id,12); });
    banner('<b>🍻 회식 완료!</b><i>배치된 동료 '+tm.length+'명 💗 +12</i>','',1800); sCoin(); tmAfter(); return true;
  }
  if(a==='tmbr'){ var v=tmBrAcc(); if(!(v>0)) return false; earn(v); z.bt=Date.now(); banner('<b>🏢 지점 정산</b><i>'+won(v)+'</i>','',1600); sCoin(); tmAfter(); return true; }
  if(a==='tmback'){ T.tmDv='info'; sClick(); tmPaint(); return true; }
  if(a==='tmds'){ T.tmDs=k; sClick(); tmPaint(); return true; }
  if(a==='tmwear'){
    var sl=T.tmDs||'tp'; T.tmSel=T.tmSel||'';
    var po=z.own[T.tmSel], it=LK_BY[k]; if(!po) return false;
    if(!k) delete po.eq[sl]; else { if(!it||it.s!==sl||!lkHas(k)) return false; po.eq[sl]=k; }
    sClick(); save(); tmPaint(); return true;
  }
  if(!p||!o) return false;
  if(a==='tmdress'){ T.tmDv='dress'; sClick(); tmPaint(); return true; }
  if(a==='tmin'){ if(z.team.indexOf(k)>=0||z.br.indexOf(k)>=0) return false; if(z.team.length>=tmSlots()){ toast('자리가 꽉 찼어요. 먼저 한 명을 빼 주세요'); return false; } z.team.push(k); sClick(); tmAfter(); return true; }
  if(a==='tmout'){ z.team=z.team.filter(function(x){ return x!==k; }); sClick(); tmAfter(); return true; }
  if(a==='tmcof'){ if(o.ck===d||o.a>=100) return false; c=tmCoffeeC(); if(!tmPay(c)) return false; o.ck=d; sCoin(); tmLove(k,6); tmAfter(); return true; }
  if(a==='tmtr'){
    var tl=o.td===d?o.tn:0; if(o.lv>=TM_LVMAX||tl>=3) return false; c=tmTrainC(o); if(!tmPay(c)) return false;
    o.td=d; o.tn=tl+1; tmXp(k,Math.ceil(tmNeed(o.lv)*0.6)); sCoin(); tmAfter(); return true;
  }
  if(a==='tmpro'){
    if(o.lv<TM_LVMAX||o.a<80||z.br.length>=tmBrMax()||z.br.indexOf(k)>=0) return false;
    if(!z.br.length) z.bt=Date.now();
    z.team=z.team.filter(function(x){ return x!==k; }); z.br.push(k);
    banner('<b>🏢 '+esc(p.n)+' 지점장 취임!</b><i>자동 수익의 '+Math.round(TM_BRF[p.g]*100)+'%를 지점에서 모아요</i>','',2200); sReveal(TM_GR[p.g].r); tmAfter(); return true;
  }
  if(a==='tmdemo'){ var acc=tmBrAcc(); if(acc>0){ earn(acc); } z.br=z.br.filter(function(x){ return x!==k; }); z.bt=z.br.length?Date.now():0; if(z.team.length<tmSlots()) z.team.push(k); sClick(); tmAfter(); return true; }
  if(a==='tmsc'){ tmScene(p,t.getAttribute('data-i')==='1'?1:0); return true; }
  return false;
}
function tmReveal(p){
  var G=TM_GR[p.g];
  queueModal('<div class="tm-rv g'+p.g+'" style="--gc:'+G.c+'"><small>새 동료 합류!</small><span class="tm-rvf" id="tmRvf">'+tmFace(p,tmS().own[p.id])+'</span><em class="tm-g">'+G.n+'</em><h3>'+esc(tmName(p))+'</h3><i>"'+esc(p.say)+'"</i><u>'+TM_SH[p.sh]+' · '+esc(p.sk)+'</u>'+
    '<div class="cg-mo-row"><button type="button" class="cg-btn" data-cg="tmopen" data-k="'+p.id+'">자세히</button><button type="button" class="cg-btn go" data-cg="close">반가워요</button></div></div>',function(box){
    var f=box.querySelector('#tmRvf'); sReveal(G.r);
    if(f&&!an(f,{scale:[0.4,1.1,1],rotate:[-8,4,0],duration:700,ease:'outBack'})) cssPop(f,'pop');
    if(p.g>=2){ var w=box.getBoundingClientRect().width; burst(w/2,120,p.g===3?22:12,p.g===3?['🌟','✨','👑','🎊']:['✨','⭐','🎉']); }
  });
}
var TM_CSS=[
'.tm-sub{display:flex;gap:6px;margin:0 0 10px;overflow-x:auto;scrollbar-width:none;padding:2px}.tm-sub::-webkit-scrollbar{display:none}',
'.tm-sub button{flex:none;position:relative;padding:7px 12px;border-radius:999px;border:2px solid rgba(43,29,22,.35);background:#fff;color:#6b5442;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer}',
'.tm-sub button.on{background:#ffd23f;color:#2b1d16;border-color:#2b1d16;box-shadow:0 2px 0 rgba(43,29,22,.3)}',
'.tm-sub em{position:absolute;top:-6px;right:-4px;min-width:16px;height:16px;padding:0 3px;border-radius:8px;background:#ff4d6d;color:#fff;font-style:normal;font-size:9.5px;line-height:16px;border:1.5px solid #fff}',
'.tm-lock{padding:20px 14px;border-radius:16px;background:#fff;border:2px dashed rgba(43,29,22,.3);text-align:center;font-size:13px;line-height:1.5;color:#6b5442;font-weight:700}',
'.tm-hd{display:flex;align-items:center;gap:10px;padding:11px 12px;border-radius:16px;background:linear-gradient(135deg,#fffaf0,#ffeec4);border:2px solid #2b1d16;box-shadow:0 3px 0 rgba(43,29,22,.25);margin-bottom:10px}',
'.tm-hd>div{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}.tm-hd b{font-size:14.5px;color:#2b1d16}.tm-hd i{font-style:normal;font-size:11px;line-height:1.45;color:#6b5442;font-weight:600}',
'.tm-hd i.tm-syn{color:#c2570c;font-weight:800}.tm-hd .cg-btn{flex:none;display:flex;flex-direction:column;align-items:center;gap:1px;min-width:86px}.tm-hd .cg-btn small{font-size:10px;font-weight:700;opacity:.85}',
'.tm-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}',
'.tm-c{--gc:#9aa7b8;position:relative;display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 5px 9px;border-radius:15px;border:2px solid #2b1d16;background:linear-gradient(180deg,color-mix(in srgb,var(--gc) 30%,#fff) 0,#fff 58%);box-shadow:0 3px 0 rgba(43,29,22,.25);color:#2b1d16;font:inherit;text-align:center;cursor:pointer;min-width:0}',
'.tm-c:active{transform:translateY(2px);box-shadow:0 1px 0 rgba(43,29,22,.25)}',
'.tm-c.g3{animation:tmShine 2.6s ease-in-out infinite}.tm-c.g2{border-color:color-mix(in srgb,var(--gc) 50%,#2b1d16)}',
'@keyframes tmShine{50%{box-shadow:0 3px 0 rgba(43,29,22,.25),0 0 16px color-mix(in srgb,var(--gc) 80%,transparent)}}',
'.tm-f{font-size:54px;line-height:0;height:54px;display:block}.tm-c .tm-g{font-style:normal;font-size:9.5px;font-weight:800;padding:1px 7px;border-radius:8px;background:var(--gc);color:#1b1d24;border:1.5px solid #2b1d16}',
'.tm-c b{font-size:12.5px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tm-c i{font-style:normal;font-size:10px;color:#6b5442;font-weight:700}.tm-h0{opacity:.45}',
'.tm-c u{text-decoration:none;font-size:10px;line-height:1.3;color:#1f8a4c;font-weight:800}.tm-c s{text-decoration:none;font-size:10px;color:#c2570c;font-weight:800}',
'.tm-empty{border-style:dashed;border-color:rgba(43,29,22,.35);background:rgba(255,255,255,.6);box-shadow:none;justify-content:center;min-height:118px}.tm-empty span{font-size:26px;color:#c2a27a}.tm-empty.off{cursor:default;opacity:.65}',
'.tm-lb{margin:12px 2px 6px;font-size:12px;font-weight:800;color:#6b5442}',
'.tm-ap{--gc:#9aa7b8;display:flex;align-items:center;gap:10px;padding:10px;margin-bottom:8px;border-radius:16px;border:2px solid #2b1d16;background:linear-gradient(90deg,color-mix(in srgb,var(--gc) 32%,#fff),#fff 60%);box-shadow:0 3px 0 rgba(43,29,22,.25);color:#2b1d16}',
'.tm-ap.g3{animation:tmShine 2.6s ease-in-out infinite}.tm-ap>div{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;align-items:flex-start}',
'.tm-ap .tm-g{font-style:normal;font-size:9.5px;font-weight:800;padding:1px 7px;border-radius:8px;background:var(--gc);color:#1b1d24;border:1.5px solid #2b1d16}.tm-ap b{font-size:14px}.tm-ap i{font-size:11px;color:#6b5442;font-weight:600}',
'.tm-ap u{text-decoration:none;font-size:10.5px;color:#1f8a4c;font-weight:800;line-height:1.35}.tm-ap .cg-btn{flex:none;display:flex;flex-direction:column;align-items:center;gap:1px}.tm-ap .cg-btn small{font-size:10px;font-weight:700}',
'.cg-sheet .cg-boxhd{border:2px solid #2b1d16;background:linear-gradient(135deg,#fffaf0,#ffeec4);box-shadow:0 3px 0 rgba(43,29,22,.25)}.cg-sheet .cg-boxhd b{color:#2b1d16}.cg-sheet .cg-boxhd i{color:#6b5442;font-weight:600}',
'.cg-sheet .cg-card{background:linear-gradient(180deg,color-mix(in srgb,var(--rc) 32%,#fff),#fff 62%);border:2px solid #2b1d16;color:#2b1d16;box-shadow:0 3px 0 rgba(43,29,22,.2)}.cg-sheet .cg-card i{color:#6b5442;font-weight:700}.cg-sheet .cg-card em{color:color-mix(in srgb,var(--rc) 70%,#2b1d16)}',
'.cg-sheet .cg-card.off{opacity:.6}',
'.tm-d,.tm-sc,.tm-rv{color:#eef2f7;text-align:left}',
'.tm-dh{--gc:#9aa7b8;display:flex;align-items:center;gap:12px;padding:10px;border-radius:18px;background:linear-gradient(165deg,color-mix(in srgb,var(--gc) 26%,transparent),rgba(255,255,255,.03));border:1px solid color-mix(in srgb,var(--gc) 60%,transparent)}',
'.tm-df{font-size:84px;line-height:0;height:84px}.tm-dh>div{display:flex;flex-direction:column;gap:3px;align-items:flex-start;min-width:0}.tm-dh h3{margin:0;font-size:17px;color:#fff}.tm-dh i{font-size:12px;color:rgba(238,242,247,.8)}.tm-dh u{text-decoration:none;font-size:11px;color:#ffd27a;font-weight:700}',
'.tm-g{font-style:normal;font-size:10px;font-weight:800;padding:1px 8px;border-radius:8px;background:var(--gc);color:#151821}',
'.tm-dk{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:10px 0 8px;font-size:12.5px}.tm-dk b{color:#fff}.tm-dk span{color:#9fe0a8;font-weight:800}.tm-dk em{font-style:normal;font-size:10.5px;color:#ff9ac0;font-weight:700}.tm-dk em.off{color:rgba(238,242,247,.5)}',
'.tm-bar{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:8px;margin:6px 0;font-size:11.5px;color:#fff}.tm-bar>div{height:8px;border-radius:5px;background:rgba(255,255,255,.12);overflow:hidden}',
'.tm-bar>div i{display:block;height:100%;border-radius:5px;background:linear-gradient(90deg,#5fb6ff,#7ef0c8)}.tm-bar.tm-lov>div i{background:linear-gradient(90deg,#ff7aa8,#ffb3cf)}.tm-bar small{font-size:10.5px;color:rgba(238,242,247,.7)}.tm-bar b{opacity:.4;font-weight:400}',
'.tm-pr{margin:8px 0;font-size:11.5px;line-height:1.45;color:#ffd27a}',
'.tm-acts{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:10px}.tm-acts .cg-btn{display:flex;flex-direction:column;align-items:center;gap:1px;padding-left:6px;padding-right:6px}.tm-acts .cg-btn small{font-size:10px;font-weight:600;opacity:.85}',
'.tm-rp{display:flex;gap:6px;margin-top:8px}.tm-rp button{flex:1;padding:7px;border-radius:12px;border:1px solid rgba(255,154,192,.4);background:rgba(255,154,192,.12);color:#ffd1e2;font:inherit;font-size:11.5px;font-weight:700;cursor:pointer}',
'.tm-dt{display:flex;gap:5px;margin:10px 0 8px;overflow-x:auto;scrollbar-width:none}.tm-dt button{flex:none;padding:6px 11px;border-radius:999px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.05);color:rgba(238,242,247,.8);font:inherit;font-size:12px;font-weight:700;cursor:pointer}.tm-dt button.on{background:#ffb35c;color:#2b1607;border-color:transparent}',
'.tm-dg{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;max-height:210px;overflow-y:auto;padding:2px}',
'.tm-it{--gc:#9aa7b8;display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 3px;border-radius:12px;border:1px solid color-mix(in srgb,var(--gc) 55%,transparent);background:rgba(255,255,255,.04);color:#eef2f7;font:inherit;cursor:pointer;min-width:0}',
'.tm-it .ar{font-size:30px}.tm-it i{font-style:normal;font-size:9.5px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tm-it.on{background:color-mix(in srgb,#ffb35c 30%,transparent);border-color:#ffb35c}',
'.tm-sc small,.tm-rv small{display:block;text-align:center;font-size:12px;color:#ff9ac0;font-weight:800}.tm-sc h3,.tm-rv h3{margin:2px 0 10px;text-align:center;font-size:17px;color:#fff}',
'.tm-scl{display:flex;flex-direction:column;gap:8px}.tm-bb{display:flex;align-items:flex-end;gap:6px}.tm-bb.me{justify-content:flex-end}',
'.tm-bf{font-size:36px;line-height:0;height:36px;flex:none}.tm-bb p{margin:0;max-width:78%;padding:8px 11px;border-radius:14px 14px 14px 4px;background:rgba(255,255,255,.1);font-size:13px;line-height:1.45}',
'.tm-bb.me p{border-radius:14px 14px 4px 14px;background:linear-gradient(135deg,#ffb35c,#ff7a45);color:#2b1607;font-weight:600}',
'.tm-ap .cg-btn.tm-hb{min-width:92px}.tm-hd .cg-btn.tm-hb{display:flex;flex-direction:column;align-items:center;gap:1px}.tm-hd .cg-btn.poor,.tm-ap .cg-btn.poor{opacity:1!important;background:#f4ede2;color:#6b4f3a;border:2px dashed rgba(43,29,22,.32);box-shadow:none}.tm-hd .cg-btn.poor small,.tm-ap .cg-btn.poor small{color:#6b4f3a;opacity:1}',
'.tm-hd .cg-btn:not(.go){opacity:1!important;background:#f4ede2;color:#6b4f3a;border:2px dashed rgba(43,29,22,.32);box-shadow:none}.tm-hd .cg-btn:not(.go) small{color:#6b4f3a;opacity:1}',
'.tm-hb em{font-style:normal;font-size:10px;font-weight:900;color:#c2253a;white-space:nowrap;margin-top:1px}',
'.tm-sc .cg-mo-row{margin-top:14px}.tm-acts .cg-btn.go small,.tm-hd .cg-btn.go small,.tm-ap .cg-btn.go small{color:#5a3412;opacity:1}',
'.tm-scn{margin:10px 0 0;text-align:center;font-size:12px;color:#ffd27a;font-weight:700}',
'.tm-rv{--gc:#9aa7b8;display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center}.tm-rvf{font-size:110px;line-height:0;height:110px;filter:drop-shadow(0 0 16px color-mix(in srgb,var(--gc) 70%,transparent))}',
'.tm-rv i{font-size:12.5px;color:rgba(238,242,247,.85)}.tm-rv u{text-decoration:none;font-size:11.5px;color:#9fe0a8;font-weight:700}'
].join('\n');

/* ---------- 살아 있는 배송 화면: 하늘·날씨·지나가는 차·행인·쉬는 동작·화면 이벤트 ---------- */
var LV_CAR=[['🚗','🛵','🚲','🚙','🚚','🛺'],['🚗','🚙','🚌','🚕','🛵','🚚'],['🚕','🚗','🚌','🏎️','🚓','🚐'],['🚛','🚚','🚜','🚛','🚐'],['🛸','🚀','☄️','🛰️']];
var LV_WALK=[['🚶','🚶‍♀️','🏃','🐕','👵','🧒'],['🚶‍♀️','🧑‍🦯','🐕','🏃‍♀️','👩‍👧','🛴'],['🧑‍💼','👩‍💼','🚶','🏃','🧑‍💻','🛴'],['👷','👷‍♀️','🧑‍🏭','🚶','🐕‍🦺'],['🧑‍🚀','👽','🤖','🧑‍🚀']];
var LV_BIRD=[['🐦','🕊️','🐦'],['🕊️','🐦','🦋'],['🐦','🕊️','🦅'],['🐦','🦅','🕊️'],['🌠','✨','💫']];
var LV_IDLE_SAY={
  phone:['콜 언제 뜨지…','배달 앱 확인 중','오늘 몇 건 했더라?','다음 주소가… 어디였지?'],
  wave:['손님 안녕하세요!','오늘도 화이팅!','좋은 하루 되세요!'],
  drink:['커피 한 잔의 여유 ☕','시원하다~','충전 완료!'],
  wake:['앗! 일하는 중이었어요!','안 졸았어요! 진짜로요!','깜짝이야!']
};
var TOD_NM={day:'낮',dusk:'노을',night:'밤',dawn:'새벽'};
var WX_NM={clear:'',rain:'🌧️ 비 · 우천 할증 터치 ×1.3',snow:'❄️ 눈 · 폭설 할증 터치 ×1.5'};

function lvSky(){ return '<div class="cg-sky" id="cgSky" aria-hidden="true"><i class="sk-sun" id="cgSun">'+arSun()+'</i><i class="sk-cl c1">'+arCloud()+'</i><i class="sk-cl c2">'+arCloud()+'</i><i class="sk-cl c3">'+arCloud()+'</i></div><div class="cg-tod" aria-hidden="true"></div><div class="cg-bgx" id="cgBgx" aria-hidden="true" data-k=""></div>'; }
function lvLayers(){ return '<div class="cg-life" id="cgLife" aria-hidden="true"></div>'; }
function lvTop(){ return '<div class="cg-wx" id="cgWx" aria-hidden="true"></div><div class="cg-lev" id="cgLev"></div><div class="cg-urg" id="cgUrg" hidden></div>'; }

function lvZone(){ return (S&&VEH[S.veh])?VEH[S.veh].sc:0; }
function lvSpace(){ return lvZone()===4; }
function lvPick(a){ return a[Math.floor(Math.random()*a.length)]; }
function lvRw(sec){ var c=C(); return Math.max(c.cps*sec*buffX('cps'),c.tap*sec*0.9,10*sec); }
/* 게임 속 하루: 6분에 한 바퀴 (낮 3분 · 노을 45초 · 밤 1분 30초 · 새벽 45초) */
function lvTod(now){
  if(lvSpace()) return 'night';
  if(T.todF) return T.todF;
  var t=((now/1000)%360+360)%360;
  return t<180?'day':(t<225?'dusk':(t<315?'night':'dawn'));
}
function wxTap(){ var w=T.wx||'clear'; return w==='rain'?1.3:(w==='snow'?1.5:1); }
function todCps(){ return T.tod==='night'?1.2:1; }
/* 첫 출근 보너스: 처음 시작한 3분 동안 터치·자동 수익 ×1.5 */
var NEWB_SEC=180;
function newbX(){ return S&&!S.rb&&S.st.play<NEWB_SEC?1.5:1; }
function tapBaseNow(){ return C().tap*wxTap()*newbX(); }
function tapNow(){ return tapBaseNow()*(buffX('tap')+(peakOn()?2:0))*(legacyHasGlove()?1.10:1); }
function cpsNow(){ return C().cps*csSummonX('auto')*buffX('cps')*(peakOn()?2:1)*todCps()*newbX(); }

function lvEl(cls,txt,parent){
  var p=parent||$('#cgLife'); if(!p) return null;
  var e=document.createElement('i'); e.className=cls; if(txt&&txt.charAt(0)==='<') e.innerHTML=txt; else e.textContent=txt; p.appendChild(e); return e;
}
function lvRm(e,ms){ setTimeout(function(){ if(e&&e.parentNode) e.parentNode.removeChild(e); },ms); }
function lvW(){ var sc=$('#cgScene'); return sc?sc.getBoundingClientRect().width:360; }

/* 지나가는 차 · 행인 · 새 */
function lvCar(){
  var z=lvZone(), e=lvEl('lv-car'+(Math.random()<0.5?' rt':''),arTraffic(z)); if(!e) return;
  var d=(z===4?5:3.2)+Math.random()*2.6; e.style.setProperty('--w',(lvW()+90)+'px'); e.style.animationDuration=d+'s';
  if(Math.random()<0.35) e.classList.add('far');
  lvRm(e,d*1000+200);
}
function lvWalk(){
  var z=lvZone(), e=lvEl('lv-walk'+(Math.random()<0.5?' rt':''),arWalker(z)); if(!e) return;
  var d=9+Math.random()*6; e.style.setProperty('--w',(lvW()+60)+'px'); e.style.animationDuration=d+'s';
  lvRm(e,d*1000+200);
}
function lvBird(){
  var z=lvZone(), n=z===4?1:1+Math.floor(Math.random()*3), i;
  for(i=0;i<n;i++){
    var e=lvEl('lv-bird',arBird(z)); if(!e) return;
    var d=7+Math.random()*4; e.style.setProperty('--w',(lvW()+60)+'px'); e.style.animationDuration=d+'s';
    e.style.top=(18+Math.random()*16+i*5)+'%'; e.style.animationDelay=(i*0.35)+'s';
    lvRm(e,d*1000+800);
  }
}

/* 날씨: 몇 분마다 바뀌어요. 비·눈 오는 동안은 터치 할증 */
function lvWeather(now,force){
  if(!force&&now<(T.wxNext||0)) return;
  T.wxNext=now+(100+Math.random()*120)*1000;
  var old=T.wx||'clear', r=Math.random(), nw;
  if(lvSpace()) nw='clear';
  else if(old!=='clear') nw='clear';
  else nw=r<0.5?'clear':(r<0.75?'snow':'rain');
  if(force&&nw!=='clear'&&Math.random()<0.7) nw='clear';
  T.wx=nw;
  var w=$('#cgWx'); if(w) w.className='cg-wx'+(nw==='clear'?'':' '+nw);
  var sc=$('#cgScene'); if(sc) sc.setAttribute('data-wx',nw);
  if(!force&&nw!==old){
    if(nw==='rain'){ banner('<b>🌧️ 비가 와요 · 우천 할증</b><i>비 그칠 때까지 터치 수익 ×1.3</i>','call',2200); manSay('비 온다! 할증이다!',1); }
    else if(nw==='snow'){ banner('<b>❄️ 함박눈 · 폭설 할증</b><i>눈 그칠 때까지 터치 수익 ×1.5</i>','call',2200); manSay('눈이다~ ⛄',1); }
    else manSay('날이 갰어요 ☀️');
  }
}
function lvPaintTod(now){
  var tod=lvTod(now); if(tod===T.tod) return;
  var old=T.tod; T.tod=tod;
  var sc=$('#cgScene'); if(sc) sc.setAttribute('data-tod',tod);
  var sun=$('#cgSun'); if(sun) sun.innerHTML=(tod==='night')?(lvSpace()?arPlanet():arMoon()):arSun();
  if(old&&tod==='night'&&!lvSpace()){ banner('<b>🌙 밤이 됐어요 · 야간 할증</b><i>밤 동안 자동 수익 ×1.2</i>','veh',2000); }
  if(old&&tod==='day'&&!lvSpace()) manSay('좋은 아침! ☀️');
}
function lvZoneTag(){
  var zp=$('#cgZone'); if(!zp) return;
  var t='📍 '+ZONES[lvZone()].n+(T.tod==='night'&&!lvSpace()?' · 🌙 야간 ×1.2':'')+(T.wx&&T.wx!=='clear'?' · '+(T.wx==='rain'?'🌧️ 터치 ×1.3':'❄️ 터치 ×1.5'):'');
  if(zp.textContent!==t) zp.textContent=t;
}

/* 표정 */
function lvFace(k,ms){
  var m=$('#cgMan'); if(!m) return;
  ['fx-happy','fx-sleep','fx-wow','fx-yawn'].forEach(function(c){ if(c!=='fx-'+k) m.classList.remove(c); });
  if(k) m.classList.add('fx-'+k);
  clearTimeout(T.faceT);
  if(k&&ms) T.faceT=setTimeout(function(){ var mm=$('#cgMan'); if(mm) mm.classList.remove('fx-'+k); },ms);
}

/* 손을 놓고 있으면 택배기사가 알아서 놀아요 */
var LV_IDLE={
  yawn:function(p){ lvFace('yawn',1400); limb('.mn-b',{scaleY:[1,1.08,1],duration:1200,ease:'inOutSine'}); limb('.mn-ar.l',{rotate:[0,-160,0],duration:1200}); limb('.mn-ar.r',{rotate:[0,160,0],duration:1200}); manSay('하아암~ 😪',1); },
  phone:function(p){ var e=prop('📱',p.x+14,p.y+22,'pr-s',{rotate:[-10,10,-10],duration:1600,ease:'inOutSine'},1700); limb('.mn-ar.r',{rotate:[0,-70,-70,0],duration:1700}); manSay(lvPick(LV_IDLE_SAY.phone),1); },
  stretch:function(p){ limb('.mn-ar.l',{rotate:[0,-175,-175,0],duration:1300,ease:'inOutQuad'}); limb('.mn-ar.r',{rotate:[0,175,175,0],duration:1300,ease:'inOutQuad'}); limb('.mn-b',{translateY:[0,-6,0],duration:1300}); manSay('으쌰~ 기지개!',1); },
  wave:function(p){ limb('.mn-ar.r',{rotate:[0,-150,-120,-150,-120,0],duration:1300}); lvFace('happy',1400); manSay(lvPick(LV_IDLE_SAY.wave),1); },
  drink:function(p){ prop(Math.random()<0.5?'☕':'🥤',p.x+12,p.y+18,'pr-s',{translateY:[0,-10,0],duration:1400},1500); limb('.mn-ar.r',{rotate:[0,-110,-110,0],duration:1500}); manSay(lvPick(LV_IDLE_SAY.drink),1); },
  dance:function(p){ limb('.mn-b',{rotate:[0,-12,12,-12,12,0],duration:1200}); var i; for(i=0;i<3;i++) prop(i%2?'♪':'♫',p.x-20+i*20,p.y,'pr-t',{translateY:[0,-30],opacity:[1,0],duration:1000,delay:i*200},1400); lvFace('happy',1300); manSay('룰루랄라~ 🎵',1); }
};
function lvIdle(now){
  var last=Math.max(T.comboAt||0,T.lvStart||0);
  var m=$('#cgMan'); if(!m) return;
  if(now-last<4500){ if(T.zz){ T.zz=false; m.classList.remove('zz'); lvFace(null); manSay(lvPick(LV_IDLE_SAY.wake),1); } return; }
  if(peakOn()) return;
  if(now-last>26000&&!T.zz){ T.zz=true; m.classList.add('zz'); lvFace('sleep'); manSay('Zzz… 💤',1); T.idleNext=now+2200; return; }
  if(now<(T.idleNext||0)) return;
  T.idleNext=now+3800+Math.random()*3200;
  var p=manPos(); if(!p) return;
  if(T.zz){ prop('💤',p.x+16,p.y+4,'pr-t',{translateY:[0,-34],translateX:[0,14],opacity:[1,0],duration:1600},1700); return; }
  var ks=Object.keys(LV_IDLE), k=lvPick(ks); if(k===T.idleLast) k=lvPick(ks); T.idleLast=k;
  try{ LV_IDLE[k](p); }catch(e){}
}

/* 화면 위 터치 이벤트 */
function lvBtn(cls,html,x,y){
  var p=$('#cgLev'); if(!p) return null;
  var b=document.createElement('button'); b.type='button'; b.className='lv '+cls; b.innerHTML=html;
  b.style.left=x+'px'; b.style.top=y+'px'; p.appendChild(b); return b;
}
function lvOnce(b,fn){
  var done=false;
  b.addEventListener('pointerdown',function(e){ e.stopPropagation(); e.preventDefault(); if(done) return; done=true; var tf=getComputedStyle(b).transform; b.style.transform=(tf&&tf!=='none')?tf:'translate(-50%,-50%)'; b.style.animation='cgLvGot .4s ease-out forwards'; b.classList.add('got'); try{ fn(b); }catch(err){} setTimeout(function(){ if(b.parentNode) b.parentNode.removeChild(b); },420); });
  b.addEventListener('click',function(e){ e.stopPropagation(); });
}
function lvGain(b,v,label){
  earn(v); var sc=$('#cgScene'), r=sc.getBoundingClientRect(), q=b.getBoundingClientRect(), x=q.left-r.left+q.width/2, y=q.top-r.top+q.height/2;
  floatText(x,y-14,label||('+'+won(v)),'tip big'); burst(x,y,8,['💵','🪙','✨']); sCoin(); vib(12);
  paintTop(true); save();
}
function lvBounds(){ var sc=$('#cgScene'); if(!sc) return null; var r=sc.getBoundingClientRect(), cs=getComputedStyle(ROOT); var ht=parseFloat(cs.getPropertyValue('--ht'))||150, hb=parseFloat(cs.getPropertyValue('--hb'))||190; if(!T.imm){ ht=40; hb=0; } return {w:r.width,h:r.height,top:ht,bot:r.height-hb,road:r.height-hb-58}; }
var LV_EVS={
  tip:function(B){
    var b=lvBtn('lv-tip',AR_EV.tip()+'<b>팁 봉투</b>',B.w*(0.15+Math.random()*0.6),B.top+30+Math.random()*Math.max(20,(B.road-B.top)*0.35)); if(!b) return;
    lvOnce(b,function(){ lvGain(b,lvRw(35)); manSay('팁 감사합니다! 🙇',1); lvFace('happy',1200); });
    lvRm(b,8500); manSay('어? 팁 봉투다!');
  },
  coins:function(B){
    banner('<b>🪙 동전 비!</b><i>떨어지는 동전을 눌러 주워요</i>','call',1600);
    var i; for(i=0;i<12;i++) (function(i){ setTimeout(function(){
      var b=lvBtn('lv-coin',AR_EV.coin(),B.w*(0.08+Math.random()*0.84),B.top); if(!b) return;
      b.style.setProperty('--fy',Math.max(60,B.road-B.top+20)+'px'); b.style.animationDuration=(2+Math.random()*0.8)+'s';
      lvOnce(b,function(){ lvGain(b,lvRw(4)); }); lvRm(b,3000);
    },i*330); })(i);
    lvFace('wow',1500);
  },
  cat:function(B){
    var b=lvBtn('lv-cat',AR_EV.cat(),0,B.road+6); if(!b) return;
    b.style.setProperty('--w',(B.w+80)+'px');
    manSay('앗! 고양이가 상자를 물고 가요! 😱',1); lvFace('wow',1600);
    lvOnce(b,function(){ var v=lvRw(45); lvGain(b,v,'상자 되찾음! +'+won(v)); if(Math.random()<0.25){ S.star+=1; floatText(B.w/2,B.top+40,'⭐ 별점 +1','tip'); } manSay('고마워 냥이야! 😸',1); });
    lvRm(b,7600);
  },
  balloon:function(B){
    var b=lvBtn('lv-bal',AR_EV.balloon()+'<i>'+arBox('c')+'</i>',B.w*(0.1+Math.random()*0.7),B.road-20); if(!b) return;
    b.style.setProperty('--fy',(-(B.road-B.top+40))+'px');
    lvOnce(b,function(){ if(Math.random()<0.35){ S.box+=1; lvGain(b,lvRw(10),'🎁 선물상자 +1'); renderTabs(); } else lvGain(b,lvRw(40)); });
    lvRm(b,9200); manSay('풍선 택배가 날아가요! 🎈');
  },
  vip:function(B){
    var right=Math.random()<0.5, b=lvBtn('lv-vip',AR_EV.vip()+'<b>VIP</b>',right?B.w*0.78:B.w*0.1,B.road-34); if(!b) return;
    lvOnce(b,function(){ S.star+=2; lvGain(b,lvRw(30),'VIP 팁 · ⭐+2'); manSay('VIP 손님 감사합니다! 🙇',1); });
    lvRm(b,7200); manSay('VIP 손님이 기다려요!');
  },
  gold:function(B){
    var b=lvBtn('lv-gold',AR_EV.gold(),0,B.road-6); if(!b) return;
    b.style.setProperty('--w',(B.w+100)+'px');
    lvOnce(b,function(){ var cur=T.buffs.tap; if(!(cur&&cur.x>3&&Date.now()<cur.until)) T.buffs.tap={x:3,until:Date.now()+12000}; banner('<b>✨ 황금 트럭 · 12초</b><i>터치 수익 ×3</i>','call',1800); lvGain(b,lvRw(15)); });
    lvRm(b,5200); manSay('황금 트럭이다! 잡아요!',1); lvFace('wow',1400);
  },
  urgent:function(B){
    T.urg={need:25,start:T.mt||0,until:Date.now()+9300,show:Date.now()+1300};
    banner('<b>🚨 급배송 요청!</b><i>8초 안에 상자를 25번 눌러요</i>','call',1200); sCall(); manSay('급배송이다! 달려요! 🏃',1); lvFace('wow',1200);
  }
};
function lvUrgTick(now){
  var u=T.urg, el=$('#cgUrg'); if(!el) return;
  if(!u){ if(!el.hidden) el.hidden=true; return; }
  var got=(T.mt||0)-u.start, left=Math.max(0,u.until-now);
  if(got>=u.need){
    T.urg=null; el.hidden=true; var v=lvRw(80), B=lvBounds()||{w:300,top:100};
    earn(v); floatText(B.w/2,B.top+70,'급배송 완료! +'+won(v),'tip big'); burst(B.w/2,B.top+80,14,['🚨','💵','⭐','✨']); sWin(); vib([10,30,10]);
    manSay('급배송 완료! 💨',1); lvFace('happy',1500); paintTop(true); save(); return;
  }
  if(left<=0){ T.urg=null; el.hidden=true; manSay('아깝다… 다음엔 꼭! 😣',1); return; }
  if(now<u.show){ if(!el.hidden) el.hidden=true; return; }
  el.hidden=false;
  var t='🚨 급배송 '+got+'/'+u.need+' · '+(left/1000).toFixed(1)+'초';
  if(el.textContent!==t) el.textContent=t;
}
function lvSpawnEv(now){
  if(now<(T.lvNext||0)) return;
  T.lvNext=now+(20+Math.random()*18)*1000;
  if(T.urg) return;
  var md=$('#cgModal'); if(md&&!md.hidden) return;
  var B=lvBounds(); if(!B||B.road-B.top<80) return;
  var tbl=[['tip',24],['coins',18],['cat',15],['balloon',14],['urgent',11],['vip',9],['gold',9]], sum=0, i; for(i=0;i<tbl.length;i++) sum+=tbl[i][1];
  var r=Math.random()*sum, k='tip'; for(i=0;i<tbl.length;i++){ r-=tbl[i][1]; if(r<=0){ k=tbl[i][0]; break; } }
  if(k===T.lvLast) k='tip'; T.lvLast=k;
  try{ LV_EVS[k](B); }catch(e){}
}

/* 메인 화면 바로 강화: 지금 가장 싼 장비·직원 한 단계 */
function quickPick(){
  if(!S) return null;
  /* 살 수 있는 것 중 가장 비싼(효과 큰) 것, 하나도 없으면 가장 싼 것 */
  var all=[], i, lv, c;
  for(i=0;i<EQUIP.length;i++){ lv=S.eq[i]||0; if(i>0&&(S.eq[i-1]||0)===0&&lv===0) break; c=costN(EQUIP[i].c0,EQUIP[i].g,lv,1); all.push({t:'eq',i:i,c:c,ic:EQUIP[i].ic,n:EQUIP[i].n+' Lv.'+(lv+1)}); }
  if(has('hire')) for(i=0;i<HELP.length;i++){ lv=S.hp[i]||0; if(i>0&&(S.hp[i-1]||0)===0&&lv===0) break; c=hpCost(i,lv,1); all.push({t:'hp',i:i,c:c,ic:HELP[i].ic,n:HELP[i].n+' '+(lv+1)+'명'}); }
  var best=null, cheap=null;
  all.forEach(function(o){ if(o.c<=S.m&&(!best||o.c>best.c)) best=o; if(!cheap||o.c<cheap.c) cheap=o; });
  best=best||cheap; if(best) best.can=S.m>=best.c;
  return best;
}
function quickChip(){
  if(!S||!((S.tut||0)>=4||S.st.dels>40)) return '';
  var q=quickPick(); if(!q) return '';
  return '<button type="button" class="cg-chip up'+(q.can?' hot':' no')+'" data-cg="qbuy" aria-label="'+esc(q.n)+' 사기">⚡ '+q.ic+' '+won(Math.ceil(q.c))+'</button>';
}
function quickBuy(){
  var q=quickPick(); if(!q||!q.can) return false;
  var save1=T.qty; T.qty=1;
  var ok=q.t==='eq'?buyEq(q.i,1):buyHp(q.i,1);
  T.qty=save1;
  if(ok){ var p=manPos(); if(p) prop('⬆️',p.x,p.y-6,'pr-t',{translateY:[0,-26],opacity:[1,0],duration:700},800); manAct('thumb',true); T.qH=''; paintQuick(true); }
  return ok;
}

function lvTick(now){
  if(!S) return;
  if(T.lvTk&&now-T.lvTk>3000){ T.lvStart=now; T.lvNext=Math.max(T.lvNext||0,now+12000); T.zz=false; var mz=$('#cgMan'); if(mz){ mz.classList.remove('zz'); } lvFace(null); }
  T.lvTk=now;
  if(!T.lvStart){ T.lvStart=now; T.lvNext=now+12000; T.carAt=now+1500; T.walkAt=now+4000; T.birdAt=now+6000; lvWeather(now,true); }
  lvPaintTod(now); lvWeather(now,false); lvZoneTag(); lvIdle(now); lvUrgTick(now);
  var m=$('#cgMan'); if(m){ var hp=peakOn()||(T.combo>=15&&now-(T.comboAt||0)<1500); if(hp!==!!T.lvHappy){ T.lvHappy=hp; m.classList.toggle('fx-glad',hp); } }
  if(reduced()) return;
  if(now>T.carAt){ T.carAt=now+(peakOn()?1800:4200)+Math.random()*5200; lvCar(); }
  if(now>T.walkAt){ T.walkAt=now+7000+Math.random()*7000; if(!lvSpace()||Math.random()<0.4) lvWalk(); }
  if(now>T.birdAt){ T.birdAt=now+12000+Math.random()*12000; lvBird(); }
  lvSpawnEv(now);
}

var LV_CSS=[
'.cg-sky{position:absolute;inset:0;pointer-events:none;z-index:0;overflow:hidden}',
'.cg-sky .sk-sun{position:absolute;right:9%;top:calc(var(--ht,40px) + 18px);font-size:44px;font-style:normal;filter:drop-shadow(0 0 18px rgba(255,220,120,.85));animation:cgSunB 6s ease-in-out infinite alternate;transition:opacity .6s}',
'.cg-sky .sk-cl{position:absolute;left:0;font-style:normal;font-size:38px;opacity:.85;animation:cgCloud 46s linear infinite;filter:drop-shadow(0 4px 6px rgba(0,0,0,.12))}',
'.cg-sky .c1{top:calc(var(--ht,40px) + 10px)}.cg-sky .c2{top:calc(var(--ht,40px) + 70px);font-size:28px;animation-duration:64s;animation-delay:-30s;opacity:.7}.cg-sky .c3{top:calc(var(--ht,40px) + 130px);font-size:46px;animation-duration:80s;animation-delay:-55s;opacity:.6}',
'@keyframes cgCloud{from{transform:translateX(-80px)}to{transform:translateX(110vw)}}',
'@keyframes cgSunB{from{transform:translateY(0) scale(1)}to{transform:translateY(-6px) scale(1.06)}}',
'.cg-scene[data-sc="4"] .sk-cl{display:none}',
'.cg-tod{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity 4s ease,background 4s ease}',
'.cg-scene[data-tod="dusk"] .cg-tod{opacity:1;background:linear-gradient(180deg,rgba(255,110,60,.32),rgba(150,40,110,.28) 60%,rgba(40,20,60,.2))}',
'.cg-scene[data-tod="night"] .cg-tod{opacity:1;background:linear-gradient(180deg,rgba(6,10,40,.72),rgba(18,20,60,.55) 60%,rgba(10,10,30,.45))}',
'.cg-scene[data-tod="dawn"] .cg-tod{opacity:1;background:linear-gradient(180deg,rgba(120,150,255,.28),rgba(255,180,160,.22))}',
'.cg-scene[data-sc="4"] .cg-tod{opacity:0}',
'.cg.imm .cg-wx{bottom:var(--hb,0px)}',
'.cg-scene[data-tod="dusk"] .sk-sun{filter:hue-rotate(-28deg) saturate(1.6) drop-shadow(0 0 24px rgba(255,110,50,.95));margin-top:70px}',
'.cg-scene[data-tod="dawn"] .sk-sun{filter:saturate(.8) drop-shadow(0 0 20px rgba(255,190,170,.9));margin-top:50px}',
'.cg-scene[data-tod="night"] .cg-stars{opacity:.9}',
'.cg-scene[data-tod="night"] .cg-city{filter:brightness(.7);background-image:radial-gradient(circle,rgba(255,230,140,.9) 0 1.5px,transparent 2px);background-size:14px 12px}',
'.cg-scene[data-tod="night"] .cg-deco i{filter:brightness(.75) drop-shadow(0 0 6px rgba(255,220,130,.5))}',
'.cg-life{position:absolute;inset:0;pointer-events:none;overflow:hidden}',
'.cg-life i{position:absolute;left:0;font-style:normal;will-change:transform}',
'.lv-car{bottom:calc(var(--hb,0px) + 14px);font-size:34px;animation:cgDriveL 4s linear forwards}',
'.lv-car.rt{animation-name:cgDriveR}.lv-car.far{bottom:calc(var(--hb,0px) + 50px);font-size:22px;opacity:.75}',
'.lv-walk{bottom:calc(var(--hb,0px) + 56px);font-size:24px;animation:cgDriveL 10s linear forwards}',
'.lv-walk.rt{animation-name:cgDriveR}',
'.lv-bird{font-size:20px;animation:cgBird 8s linear forwards}',
'@keyframes cgDriveL{from{transform:translateX(var(--w))}to{transform:translateX(-80px)}}',
'@keyframes cgDriveR{from{transform:translateX(-80px) scaleX(-1)}to{transform:translateX(var(--w)) scaleX(-1)}}',
'@keyframes cgBird{0%{transform:translate(var(--w),0)}25%{transform:translate(calc(var(--w)*.72),-10px)}50%{transform:translate(calc(var(--w)*.45),6px)}75%{transform:translate(calc(var(--w)*.2),-8px)}100%{transform:translate(-70px,0)}}',
'.cg-wx{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity 2s}',
'.cg-wx.rain{opacity:1;background:repeating-linear-gradient(105deg,rgba(210,225,255,0) 0 13px,rgba(210,225,255,.38) 13px 14px),linear-gradient(180deg,rgba(40,60,90,.25),rgba(40,60,90,.1));background-size:44px 64px,100% 100%;animation:cgRain .32s linear infinite}',
'.cg-wx.snow{opacity:1;background:radial-gradient(circle,#fff 0 2px,transparent 2.5px),radial-gradient(circle,rgba(255,255,255,.8) 0 1.4px,transparent 2px);background-size:60px 60px,38px 38px;animation:cgSnow 5s linear infinite}',
'@keyframes cgRain{from{background-position:0 0,0 0}to{background-position:-17px 64px,0 0}}',
'@keyframes cgSnow{from{background-position:0 0,10px 0}to{background-position:30px 240px,-10px 190px}}',
'.cg-scene[data-wx="snow"] .cg-road{box-shadow:inset 0 3px 0 rgba(255,255,255,.75)}',
'.cg-scene[data-wx="rain"] .cg-road{background-image:linear-gradient(180deg,rgba(150,190,255,.18),rgba(0,0,0,0))}',
'.cg-lev{position:absolute;inset:0;pointer-events:none;z-index:6}',
'.lv{position:absolute;pointer-events:auto;appearance:none;border:0;background:none;padding:6px;margin:0;color:#fff;font-size:34px;line-height:1;cursor:pointer;transform:translate(-50%,-50%);-webkit-tap-highlight-color:transparent;touch-action:manipulation;filter:drop-shadow(0 6px 10px rgba(0,0,0,.35))}',
'.lv b{display:block;margin-top:2px;font-size:11px;font-weight:900;padding:2px 6px;border-radius:999px;background:rgba(0,0,0,.55);white-space:nowrap}',
'.lv i{position:absolute;font-style:normal;font-size:.55em;right:-4px;bottom:2px}',
'.lv.got{animation:cgLvGot .4s ease-out forwards;pointer-events:none}',
'@keyframes cgLvGot{to{scale:1.8;opacity:0}}',
'.lv-tip{animation:cgLvBob 1s ease-in-out infinite alternate,cgLvIn .4s ease-out}',
'.lv-tip::before,.lv-vip::before{content:"";position:absolute;inset:-4px;border-radius:50%;background:radial-gradient(circle,rgba(255,230,120,.55),transparent 65%);z-index:-1;animation:cgLvGlow 1s ease-in-out infinite alternate}',
'@keyframes cgLvBob{from{margin-top:-6px}to{margin-top:6px}}',
'@keyframes cgLvIn{from{opacity:0;scale:.3}}',
'@keyframes cgLvGlow{from{opacity:.5;transform:scale(.9)}to{opacity:1;transform:scale(1.15)}}',
'.lv-coin{font-size:30px;animation:cgCoinF 2.4s linear forwards}',
'@keyframes cgCoinF{from{transform:translate(-50%,-50%) rotateY(0)}to{transform:translate(-50%,calc(-50% + var(--fy))) rotateY(720deg)}}',
'.lv-cat{font-size:36px;animation:cgCatRun 7.4s linear forwards}',
'@keyframes cgCatRun{from{transform:translate(calc(var(--w) - 50px),-50%)}to{transform:translate(-90px,-50%)}}',
'.lv-gold{font-size:44px;filter:drop-shadow(0 0 12px #ffd54a) drop-shadow(0 0 26px rgba(255,180,40,.8));animation:cgGoldRun 5s linear forwards}',
'@keyframes cgGoldRun{from{transform:translate(-90px,-50%) scaleX(-1)}to{transform:translate(var(--w),-50%) scaleX(-1)}}',
'.lv-gold i{right:auto;left:-6px;top:-6px}',
'.lv-bal{font-size:38px;animation:cgBalUp 9s ease-in forwards}',
'.lv-bal i{right:6px;bottom:-14px;font-size:.6em}',
'@keyframes cgBalUp{0%{transform:translate(-50%,-50%)}25%{transform:translate(calc(-50% + 18px),calc(-50% + var(--fy)*.25))}50%{transform:translate(calc(-50% - 14px),calc(-50% + var(--fy)*.5))}75%{transform:translate(calc(-50% + 12px),calc(-50% + var(--fy)*.75))}100%{transform:translate(-50%,calc(-50% + var(--fy)))}}',
'.lv-vip{font-size:40px;animation:cgLvIn .4s ease-out,cgVip .7s ease-in-out infinite alternate}',
'@keyframes cgVip{from{margin-top:0}to{margin-top:-5px}}',
'.cg-urg{position:absolute;left:50%;top:calc(var(--ht,40px) + 46px);transform:translateX(-50%);z-index:6;padding:7px 14px;border-radius:999px;background:linear-gradient(135deg,#ff3d54,#ff9a3d);color:#fff;font-weight:950;font-size:15px;white-space:nowrap;box-shadow:0 6px 20px rgba(255,60,60,.55);pointer-events:none;animation:cgRing .4s ease-in-out infinite alternate}',
'.cg-urg[hidden]{display:none}',
'.cg-zone{max-width:64%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
'.cg.imm .cg-man{scale:1.35}',
'.cg-man .mn-mo{top:18px;left:9px;width:8px;height:3px;border-radius:0 0 6px 6px;background:#8a3d2c;transition:all .15s}',
'.cg-man.fx-glad .mn-mo,.cg-man.fx-happy .mn-mo{top:17px;left:8px;width:10px;height:5px;border-radius:0 0 10px 10px;background:#a8402e}',
'.cg-man.fx-glad .mn-ey,.cg-man.fx-happy .mn-ey{height:2px;top:12px;border-radius:2px 2px 0 0}',
'.cg-man.fx-wow .mn-ey{width:4px;height:5px;top:10px;border-radius:50%}',
'.cg-man.fx-wow .mn-mo{left:10px;width:6px;height:6px;border-radius:50%;top:17px}',
'.cg-man.fx-yawn .mn-ey,.cg-man.fx-sleep .mn-ey{height:1.5px;top:13px}',
'.cg-man.fx-yawn .mn-mo{left:10px;width:7px;height:8px;border-radius:50%;top:16px}',
'.cg-man.fx-sleep .mn-mo{width:5px;left:11px;height:2px}',
'.cg-man.zz .mn-b{animation:cgZz 2.4s ease-in-out infinite}',
'@keyframes cgZz{0%,100%{transform:translateY(2px) rotate(-3deg)}50%{transform:translateY(4px) rotate(3deg)}}',
'.cg-chip.up{border-color:rgba(120,220,255,.6)}',
'.cg-chip.up.no{opacity:.62}',
'.cg.imm .cg-ft{font-size:22px}',
'.cg.imm .cg-ft.big{font-size:26px}',
'@media (prefers-reduced-motion:reduce){.cg-sky .sk-cl,.cg-sky .sk-sun,.cg-wx,.lv-tip,.lv-vip,.cg-urg,.cg-man.zz .mn-b{animation:none}}'
].join('\n');

/* ---------- 3판 손맛: 아래 고정 구매판 · 스킬 버튼 · 동전 날리기 · 길에서 일하는 직원들 ---------- */
var DK_SK=[
  {k:'rush',ic:'⚡',n:'연타 폭주',dur:10,cd:150,d:'10초 동안 자동으로 초당 12번 배송'},
  {k:'gold',ic:'💰',n:'황금 손',dur:20,cd:240,d:'20초 동안 터치 수익 ×3'}
];
function dkSkHTML(){
  return '<div class="dk-sk" id="dkSk">'+DK_SK.map(function(s){
    return '<button type="button" data-cg="sk" data-i="'+s.k+'" aria-label="'+s.n+'" hidden><span>'+(AR_SK[s.k]?AR_SK[s.k]():s.ic)+'</span><b>'+s.n+'</b><i></i><u></u></button>';
  }).join('')+znMapBtnHTML()+lkBtnHTML()+'</div><div class="dk-crew" id="dkCrew" aria-hidden="true"></div>';
}
function dkSkOn(){ return !!(S&&(S.tut>=4||S.st.dels>40)); }
function dkSk(k){ for(var i=0;i<DK_SK.length;i++) if(DK_SK[i].k===k) return DK_SK[i]; return null; }
function dkUse(k,btn){
  var s=dkSk(k); if(!s||!S||!dkSkOn()) return false;
  S.sk=S.sk||{}; T.skAct=T.skAct||{};
  var now=Date.now();
  if((S.sk[k]||0)>now){ toast(s.n+' · '+Math.ceil((S.sk[k]-now)/1000)+'초 뒤에 다시 쓸 수 있어요'); return false; }
  S.sk[k]=now+s.cd*1000; T.skAct[k]=now+s.dur*1000;
  if(k==='gold'){ buff('tap',3,s.dur); T.calcDirty=true; }
  else T.skRushAt=0;
  banner('<b>'+s.ic+' '+s.n+'!</b><i>'+s.d+'</i>','pk',1500);
  var sc=$('#cgScene');
  if(sc){ var r=sc.getBoundingClientRect(); burst(r.width/2,r.height*0.42,12,k==='gold'?['💰','🪙','✨']:['⚡','💨','📦']); shake(sc,4); }
  if(btn&&!an(btn,{scale:[0.8,1.15,1],duration:450,ease:'outBack'})) cssPop(btn,'pop');
  manSay(k==='gold'?['손끝이 반짝반짝!','오늘은 황금 손이다!'][Math.floor(Math.random()*2)]:['다다다다닥!','손이 안 보여요!'][Math.floor(Math.random()*2)],1);
  manAct('jump',true); sPeak(); vib([15,30,15]);
  save(); touch(true); dkPaintSk(now,true);
  return true;
}
function dkMs(ms){ var s=Math.ceil(ms/1000); return s<60?s+'초':Math.floor(s/60)+':'+('0'+(s%60)).slice(-2); }
function dkPaintSk(now,force){
  if(!force&&now-(T.skPaint||0)<200) return; T.skPaint=now;
  var w=$('#dkSk'); if(!w) return;
  var on=dkSkOn(); S.sk=S.sk||{}; T.skAct=T.skAct||{};
  var bs=w.children;
  for(var i=0;i<bs.length;i++){
    var b=bs[i], s=dkSk(b.getAttribute('data-i')); if(!s) continue;
    if(b.hidden===on) b.hidden=!on;
    if(!on) continue;
    var act=(T.skAct[s.k]||0)>now, cd=Math.max(0,(S.sk[s.k]||0)-now), p=act?0:Math.min(100,cd/(s.cd*1000)*100);
    b.classList.toggle('act',act); b.classList.toggle('rdy',!act&&cd<=0);
    b.style.setProperty('--p',p.toFixed(1)+'%');
    var u=b.querySelector('u'), tx=act?Math.ceil(((T.skAct[s.k]||0)-now)/1000)+'초':(cd>0?dkMs(cd):'');
    if(u&&u.textContent!==tx) u.textContent=tx;
  }
}
/* 동전이 위쪽 정산금 칸으로 날아가요 */
function dkCoin(x,y,n){
  if(!T.imm||reduced()) return;
  var now=Date.now(); if(now-(T.coinAt||0)<120||(T.coinN||0)>7) return; T.coinAt=now;
  var sc=$('#cgScene'), mv=$('#cgMoney'); if(!sc||!mv) return;
  var a=sc.getBoundingClientRect(), b=mv.getBoundingClientRect();
  var tx=b.left+Math.min(b.width,90)/2, ty=b.top+b.height/2;
  for(var i=0;i<(n||1);i++){
    var c=document.createElement('i'); c.className='dk-coin'; c.textContent='🪙';
    var sx=a.left+x+(Math.random()*30-15), sy=a.top+y+(Math.random()*20-10);
    c.style.left=sx+'px'; c.style.top=sy+'px';
    ROOT.appendChild(c); T.coinN=(T.coinN||0)+1;
    (function(c,dx,dy,mx){
      var fin=function(){ if(c.parentNode) c.parentNode.removeChild(c); T.coinN=Math.max(0,(T.coinN||1)-1); dkPulse(); };
      if(LIB.anime){
        try{ LIB.anime.animate(c,{x:[{to:mx,duration:180,ease:'outQuad'},{to:dx,duration:420,ease:'inQuad'}],y:[{to:-46-Math.random()*30,duration:180,ease:'outQuad'},{to:dy,duration:420,ease:'inBack'}],scale:[{to:1.25,duration:180},{to:0.55,duration:420}],onComplete:fin}); return; }catch(e){}
      }
      c.style.transition='transform .55s cubic-bezier(.5,-0.4,.7,1),opacity .55s'; requestAnimationFrame(function(){ c.style.transform='translate('+dx+'px,'+dy+'px) scale(.55)'; });
      setTimeout(fin,560);
    })(c,tx-sx,ty-sy,(Math.random()*60-30));
  }
}
function dkPulse(){
  var now=Date.now(); if(now-(T.pulseAt||0)<140) return; T.pulseAt=now;
  var mv=$('#cgMoney'); if(!mv) return;
  if(!mo(mv,{scale:[1.13,1]},{duration:0.22})) cssPop(mv,'pop');
}
function dkTick(now){
  if(!S) return;
  dkPaintSk(now,false); dkCrewTick(now);
  if(T.skAct&&(T.skAct.rush||0)>now&&!T.modalOpen){
    if(!T.skRushAt||now-T.skRushAt>=83){
      T.skRushAt=now;
      var sc=$('#cgScene');
      if(sc){ var r=sc.getBoundingClientRect(), bx=$('#cgBox'), q=bx?bx.getBoundingClientRect():null;
        var x=q?q.left-r.left+q.width/2:r.width/2, y=q?q.top-r.top+q.height/2:r.height*0.45;
        T.tapTimes=[]; doTap(x+(Math.random()*16-8),y+(Math.random()*10-5),false); }
    }
  }
}
/* 구매 버튼 길게 누르면 계속 사요 */
function dkHoldBind(){
  var lst=$('#cgList'); if(!lst||lst.dkHold) return; lst.dkHold=1;
  var tm=0, iv=0, rep=0;
  var stop=function(){ clearTimeout(tm); clearInterval(iv); tm=iv=0; if(rep){ T.hold=Date.now()+150; renderList(true); } };
  lst.addEventListener('pointerdown',function(e){
    var b=e.target&&e.target.closest?e.target.closest('.cg-buy[data-cg="eq"],.cg-buy[data-cg="hp"]'):null;
    if(!b) return;
    var a=b.getAttribute('data-cg'), i=parseInt(b.getAttribute('data-i'),10), k=b.closest('.cg-row').getAttribute('data-k');
    rep=0; clearTimeout(tm); clearInterval(iv);
    tm=setTimeout(function(){
      var gap=150, step=function(){
        var ok=a==='eq'?buyEq(i,T.qty):buyHp(i,T.qty);
        if(!ok){ stop(); return; }
        rep++; T.dkSkipClick=Date.now()+600;
        T.hold=0; renderList(true); T.hold=Date.now()+1500;
        var row=$('#cgList [data-k="'+k+'"]'), nb=row&&row.querySelector('.cg-buy');
        if(nb) cssPop(nb,'pop');
        if(rep%5===0&&gap>60){ gap-=30; clearInterval(iv); iv=setInterval(step,gap); }
      };
      step(); iv=setInterval(step,gap);
    },380);
  });
  window.addEventListener('pointerup',stop); window.addEventListener('pointercancel',stop);
  lst.addEventListener('click',function(e){ if(T.dkSkipClick&&Date.now()<T.dkSkipClick){ e.stopPropagation(); e.preventDefault(); T.dkSkipClick=0; } },true);
}
var DK_CSS=[
'.cg.imm{gap:4px;padding-top:calc(env(safe-area-inset-top,0px) + 6px)!important}',
'.cg.imm>.cg-bar{padding:4px 7px;gap:7px;border-radius:14px}',
'.cg.imm>.cg-bar .cg-ibtn{width:28px;height:28px;border-radius:9px;font-size:13px}',
'@media (max-width:600px),(pointer:coarse){.cg.imm>.cg-bar{gap:4px;padding-left:4px;padding-right:4px}.cg.imm>.cg-bar>.cg-ibtn{width:44px;height:44px;position:relative;isolation:isolate;border:0;background:transparent}.cg.imm>.cg-bar>.cg-ibtn::before{content:"";position:absolute;inset:8px;border:1px solid rgba(255,255,255,.14);background:rgba(0,0,0,.3);border-radius:9px;z-index:-1;pointer-events:none}.cg.imm>.cg-bar #cgAttDot{top:9px;right:9px}.cg.imm>.cg-bar .cg-money{gap:4px}.cg.imm>.cg-bar .cg-money .mv{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis}.cg.imm #cgSheet [data-cg="shclose"]{width:44px;height:44px}.cg.imm>.cg-bar>.cg-ibtn:focus-visible,.cg.imm #cgSheet [data-cg="shclose"]:focus-visible{outline:2px solid #ffd878;outline-offset:-2px}}',
'@media (max-width:350px){.cg.imm>.cg-bar .cg-money .mv{font-size:clamp(14px,5vw,18px)}.cg.imm>.cg-bar .cg-rates span{font-size:9px}}',
'.cg.imm>.cg-bar .vic{font-size:19px}',
'.cg.imm>.cg-bar .rk{gap:2px}.cg.imm>.cg-bar .rk b{font-size:13px}.cg.imm>.cg-bar .rk i{font-size:9.5px}.cg.imm>.cg-bar .rk u{height:3px}',
'.cg.imm>.cg-money{grid-template-columns:auto auto 1fr;grid-template-areas:"v r p";padding:4px 10px;border-radius:14px;column-gap:9px;min-height:36px;box-sizing:border-box}',
'.cg.imm>.cg-money>small{display:none}',
'.cg.imm>.cg-money>.mv{font-size:21px;margin:0;transform-origin:0 50%}',
'.cg.imm>.cg-money>.cg-rates{flex-direction:column;align-items:flex-start;gap:0;margin:0;flex-wrap:nowrap}',
'.cg.imm>.cg-money>.cg-rates>span{padding:0;background:none;font-size:10px;line-height:1.3;white-space:nowrap}',
'.cg.imm>.cg-money>.cg-pills{flex-direction:row;flex-wrap:nowrap;justify-content:flex-end;align-self:center;gap:3px}',
'.cg.imm>.cg-money>.cg-pills>span{padding:2px 5px;font-size:10px;white-space:nowrap}',
'.cg.imm>.cg-buffs{position:absolute;right:12px;left:auto;top:calc(var(--ht) + 6px);width:auto;max-width:48%;margin:0;justify-content:flex-end;flex-wrap:wrap;z-index:5;pointer-events:none}',
'.cg.imm>.cg-buffs .b{padding:2px 8px;font-size:10.5px;background:rgba(8,11,22,.7)}',
'.cg.imm .cg-zone{max-width:48%}',
'.dk-sk{top:calc(var(--ht,40px) + 34px)}',
'.cg.imm>.cg-rush{height:16px}',
'.cg.imm>.cg-rush span{font-size:10.5px!important;line-height:16px!important}',
'.cg.imm>.cg-goal{height:24px;border-radius:10px}.cg.imm>.cg-goal span{line-height:22px;font-size:11px}',
'.cg.imm>.cg-quick .cg-chip{padding:5px 9px;font-size:11px}',
'.cg.imm>.cg-tabs{order:5;padding:3px;border-radius:15px}',
'.cg.imm>.cg-tabs .cg-tab{padding:6px 6px;min-width:58px;font-size:12px}',
'.cg.imm>.cg-sheet.dock{order:4;position:relative;left:auto;right:auto;bottom:auto;z-index:3;height:clamp(160px,calc(33dvh - 40px),330px);max-height:none;border-radius:18px;border:1px solid rgba(255,255,255,.1);box-shadow:0 -6px 22px rgba(0,0,0,.35);background:linear-gradient(180deg,rgba(26,36,64,.97),rgba(13,19,36,.98));animation:none}',
'.cg.imm>.cg-sheet.dock .cg-sh-hd{display:none}',
'.cg.imm>.cg-sheet.dock[data-k="ms"] .cg-sh-hd{display:flex;padding:8px 10px 4px}',
'.cg.imm>.cg-sheet.dock[data-k="ms"] .cg-sh-hd .hd{display:none}',
'.cg.imm>.cg-sheet.dock .cg-sh-bd{flex:1;min-height:0;padding:8px 8px 10px;gap:6px}',
'.cg.imm>.cg-sheet.dock .cg-note{font-size:10px;opacity:.6}',
'.cg.imm .cg-row{padding:7px 8px;gap:9px;border-radius:14px}',
'.cg.imm .cg-row .ic{width:42px;height:42px;font-size:25px;display:flex;align-items:center;justify-content:center;border-radius:12px;background:rgba(255,255,255,.06);box-shadow:inset 0 -3px 0 rgba(0,0,0,.25)}',
'.cg.imm .cg-row.can .ic{background:rgba(127,240,200,.12)}',
'.cg.imm .cg-row .bd b{font-size:13.5px}',
'.cg.imm .cg-row .bd i{font-size:10.5px;line-height:1.4}',
'.cg.imm .cg-buy{min-width:94px;padding:8px 8px;font-size:13.5px;border-radius:13px;box-shadow:inset 0 -3px 0 rgba(0,0,0,.25);transition:transform .08s}',
'.cg.imm .cg-buy.on{box-shadow:inset 0 -3px 0 rgba(0,80,60,.35),0 0 0 0 rgba(127,240,200,.5);animation:dkCan 2s ease-in-out infinite}',
'.cg.imm .cg-buy:active{transform:translateY(2px) scale(.96)}',
'@keyframes dkCan{50%{box-shadow:inset 0 -3px 0 rgba(0,80,60,.35),0 0 0 4px rgba(127,240,200,.18)}}',
'.cg.imm .cg-hint{display:none}',
'.cg.imm .cg-man{scale:1.12}',
'.cg.imm .cg-ft:not(.tip):not(.cb):not(.dim):not(.del){color:#ffe46b}',
'.cg.imm .cg-ft{font-size:23px;letter-spacing:-.02em;text-shadow:0 2px 0 #6a3600,1px 0 0 #6a3600,-1px 0 0 #6a3600,0 -1px 0 #6a3600,0 5px 12px rgba(0,0,0,.45);animation:dkFt .85s cubic-bezier(.2,.8,.3,1) forwards}',
'.cg.imm .cg-ft.big{font-size:28px}',
'@keyframes dkFt{0%{opacity:0;transform:translate(-50%,-30%) scale(.5)}14%{opacity:1;transform:translate(-50%,-62%) scale(1.18)}28%{transform:translate(-50%,-72%) scale(1)}100%{opacity:0;transform:translate(-50%,-200%) scale(.92)}}',
'.dk-coin{position:fixed;z-index:60;font-style:normal;font-size:20px;line-height:1;margin:-10px 0 0 -10px;pointer-events:none;filter:drop-shadow(0 2px 3px rgba(0,0,0,.5))}',
'.dk-sk{position:absolute;left:10px;top:calc(var(--ht,40px) + 38px);z-index:6;display:flex;flex-direction:column;gap:9px}',
'.dk-sk button{appearance:none;position:relative;width:54px;height:54px;border-radius:17px;border:2px solid rgba(255,224,122,.45);background:radial-gradient(circle at 30% 22%,#44568c,#1b2444 70%);color:#fff;padding:0;box-shadow:0 6px 14px rgba(0,0,0,.45),inset 0 -4px 0 rgba(0,0,0,.3);overflow:hidden;touch-action:manipulation}',
'.dk-sk button[hidden]{display:none}',
'.dk-sk button span{position:absolute;left:0;right:0;top:6px;font-size:22px;line-height:1}',
'.dk-sk button b{position:absolute;left:0;right:0;bottom:4px;font-size:9px;font-weight:900;letter-spacing:-.04em;color:#ffe9a8}',
'.dk-sk button i{position:absolute;inset:0;background:conic-gradient(rgba(5,8,18,.7) var(--p,0%),transparent 0);pointer-events:none}',
'.dk-sk button u{position:absolute;left:0;right:0;top:16px;text-decoration:none;font-size:13px;font-weight:950;color:#fff;text-shadow:0 2px 4px #000;pointer-events:none}',
'.dk-sk button.rdy{border-color:#ffe07a;animation:dkRdy 1.5s ease-in-out infinite}',
'.dk-sk button.act{border-color:#ff9a4d;background:radial-gradient(circle at 30% 22%,#ff9a4d,#a83c12 75%);box-shadow:0 0 22px rgba(255,150,60,.85)}',
'.dk-sk button.act span{animation:dkBz .25s linear infinite}',
'@keyframes dkRdy{50%{box-shadow:0 0 0 4px rgba(255,224,122,.25),0 6px 14px rgba(0,0,0,.45)}}',
'@keyframes dkBz{50%{transform:translateY(-2px) rotate(-6deg)}}',
'.dk-crew{position:absolute;left:0;right:0;bottom:calc(var(--hb,190px) + 8px);height:40px;pointer-events:none;z-index:2}',
'.cg:not(.imm) .dk-crew{bottom:56px}',
'.dk-w{position:absolute;bottom:0;left:-40px;font-size:24px;animation:dkWalk 10s linear infinite}',
'.dk-w b{display:inline-block;animation:dkStep .42s ease-in-out infinite alternate}',
'.dk-w i{position:absolute;left:14px;top:-10px;font-size:15px;font-style:normal}',
'.dk-w.rv{animation-name:dkWalkR}.dk-w.rv b{transform:scaleX(-1)}',
'@keyframes dkWalk{from{left:-40px}to{left:calc(100% + 10px)}}',
'@keyframes dkWalkR{from{left:calc(100% + 10px)}to{left:-40px}}',
'@keyframes dkStep{to{transform:translateY(-3px)}}',
'.dk-w.rv b{animation-name:dkStepR}@keyframes dkStepR{from{transform:scaleX(-1)}to{transform:scaleX(-1) translateY(-3px)}}',
'@media (max-height:740px){.cg.imm>.cg-goal{display:none}.cg.imm>.cg-rush{height:16px}}',
'@media (prefers-reduced-motion:reduce){.dk-sk button.rdy,.dk-sk button.act span,.cg.imm .cg-buy.on{animation:none}}'
].join('\n');

function fresh(){
  var now=Date.now();
  return {v:VER,at:now,seen:now,rb:0,m:0,fame:0,star:0,eq:[],hp:[],veh:0,perk:{},ach:{},
    st:{taps:0,earnAll:0,earnRun:0,calls:0,peaks:0,buys:0,play:0,bestCps:0,days:0,hire:0,combo:0,dels:0,rushBest:0,events:0,boxes:0,golds:0,invWin:0,invNet:0,invNetAt:0},
    casino:csNorm(null),day:null,intro:0,att:{n:0,last:'',mo:0},box:0,col:{},tut:0,story:-1,co:'',logo:'',pity:0,rushAt:0,u2:1,home:0,bd:[],rentAcc:0,inv:{p:{},x:{},c:{},tr:{},mu:{}},zn:znNorm(null),love:lovNorm(null),look:lkDef(),tm:tmNorm(null),fam:fmNorm(null),trip:tpNorm(null),sp:spNorm(null),pet:petNorm(null),legacy:legacyNorm(null),rt:rtNorm(null),camp:cpNorm(null),alley:alNorm(null),field:fdNorm(null),f3:f3Norm(null),ev:EC_VER};
}
function fin(v,d){ v=Number(v); return isFinite(v)?v:d; }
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
  var signedNet=Number(o.st&&o.st.invNet);
  r.st.invNet=Number.isFinite(signedNet)?signedNet:0;
  if(o.day&&typeof o.day==='object'&&/^\d{4}-\d\d-\d\d$/.test(String(o.day.d||''))){
    r.day={d:String(o.day.d),streak:Math.max(1,Math.floor(Number(o.day.streak)||1)),att:o.day.att?1:0,bonus:o.day.bonus?1:0,ms:[]};
    if(Array.isArray(o.day.ms)) o.day.ms.slice(0,3).forEach(function(m){
      if(m&&typeof m==='object') r.day.ms.push({k:String(m.k||''),goal:Math.max(1,Number(m.goal)||1),p:Math.max(0,Number(m.p)||0),c:m.c?1:0});
    });
  }
  r.casino=csNorm(o.casino);
  r.awayReceipt=awayReceiptNorm(o.awayReceipt);
  /* 2판 항목 · 1판 저장에는 없어요 */
  var at=o.att&&typeof o.att==='object'?o.att:{};
  r.zn=znNorm(o.zn);
  r.love=lovNorm(o.love); r.fam=fmNorm(o.fam); r.trip=tpNorm(o.trip);
  r.mile=Math.max(0,Math.min(400,Math.floor(fin(o.mile,0))));
  r.cm={r:[],h:[]}; if(o.cm&&typeof o.cm==='object'&&Array.isArray(o.cm.h)) for(k=0;k<11;k++) if(o.cm.h[k]) r.cm.h[k]=1;
  r.sk={}; if(o.sk&&typeof o.sk==='object'){ ['rush','gold'].forEach(function(k){ var v=Number(o.sk[k])||0; if(v>0&&v<Date.now()+300000) r.sk[k]=v; }); }
  r.att={n:Math.max(0,Math.min(27,Math.floor(fin(at.n,0)))),last:/^\d{4}-\d\d-\d\d$/.test(String(at.last||''))?String(at.last):'',mo:Math.max(0,Math.min(999,Math.floor(fin(at.mo,0))))};
  var v1=!(Number(o.v)>=2);
  r.box=Math.max(0,Math.min(999,Math.floor(fin(o.box,0))));
  r.col={};
  if(o.col&&typeof o.col==='object') CARDS.forEach(function(c){ var n=Math.floor(fin(o.col[c.id],0)); if(n>0) r.col[c.id]=Math.min(5,n); });
  r.tut=isFinite(Number(o.tut))?Math.max(0,Math.min(COACH.length,Math.floor(Number(o.tut)))):(r.st.taps>150?COACH.length:0);
  r.story=isFinite(Number(o.story))?Math.max(-1,Math.min(CAREER.length-1,Math.floor(Number(o.story)))):(v1&&r.intro?careerOf(r.st.earnAll):-1);
  r.co=typeof o.co==='string'?o.co.replace(/[<>&"'`\\]/g,'').slice(0,12):'';
  r.logo=LOGOS.indexOf(o.logo)>=0?o.logo:'';
  r.pity=Math.max(0,Math.min(9,Math.floor(fin(o.pity,0))));
  r.rushAt=Math.max(0,Math.min(Date.now(),fin(o.rushAt,0)));
  r.u2=v1?(r.intro?0:1):(o.u2?1:0);
  r.home=Math.max(0,Math.min(HOMES.length-1,Math.floor(fin(o.home,0))));
  r.bd=[]; for(i=0;i<BLDG.length;i++) r.bd.push(Math.max(0,Math.floor(fin(o.bd&&o.bd[i],0))));
  r.rentAcc=Math.max(0,fin(o.rentAcc,0));
  var iv=o.inv&&typeof o.inv==='object'?o.inv:{};
  r.inv={p:{},x:{},c:{},tr:{},mu:{}};
  FUNDS.forEach(function(fd){
    var g=function(n){ return iv[n]&&typeof iv[n]==='object'?iv[n][fd.id]:undefined; };
    r.inv.p[fd.id]=Math.max(3,Math.min(1e6,fin(g('p'),100)));
    r.inv.x[fd.id]=Math.max(0,fin(g('x'),0));
    r.inv.c[fd.id]=Math.max(0,fin(g('c'),0));
    r.inv.tr[fd.id]=Math.max(-20,Math.min(20,fin(g('tr'),0)));
    r.inv.mu[fd.id]=Math.max(-1,Math.min(1,fin(g('mu'),0)));
  });
  r.look=lkNorm(o&&o.look);
  r.tm=tmNorm(o&&o.tm);
  r.sp=spNorm(o.sp);
  r.pet=petNorm(o.pet);
  r.legacy=legacyNorm(o.legacy);
  r.rt=rtNorm(o.rt);
  r.camp=cpNorm(o.camp);
  r.alley=alNorm(o.alley);
  r.field=fdNorm(o.field);
  r.f3=f3Norm(o.f3);
  ecMigrate(r,o);
  return r;
}

function calc(){
  var mc=multOf('cps'), mt=multOf('tap'), gm=1+Math.min(ECAP,ecBase()), base=0, i, tap=1;
  for(i=0;i<HELP.length;i++) base+=helperRate(i);
  for(i=0;i<EQUIP.length;i++){ var lv=S.eq[i]||0; if(lv) tap+=EQUIP[i].a*lv*msMul(lv); }
  var cps=base*mc;
  /* 경제 3판: 보너스는 모두 더해서 한 배율(mc 자동 · mt 터치)로, 상한 ×10 */
  T.cache={cps:cps,tap:tap*mt+cps*0.03,gm:gm,mc:mc,mt:mt,rent:rentBase()*gm};
  if(cps>S.st.bestCps) S.st.bestCps=cps;
  return T.cache;
}
function rankUp(r){ promote(r); }

function doTap(x,y,auto){
  var now=Date.now();
  if(!auto){
    T.tapTimes.push(now);
    while(T.tapTimes.length&&now-T.tapTimes[0]>1000) T.tapTimes.shift();
    if(T.tapTimes.length>30) return; /* 손가락으로는 불가능한 속도는 세지 않아요 */
  }
  if(auto){ var va=tapNow(); S.st.taps++; earn(va,true); msProg('tap',1); return; }
  if(now-T.comboAt<=comboWin()||now<T.keepUntil) T.combo++; else T.combo=1;
  T.comboAt=now; T.mt=(T.mt||0)+1;
  if(T.combo>S.st.combo) S.st.combo=T.combo;
  msProg('combo',T.combo);
  var v=tapNow()*comboMult()*csSummonTapX(), lastBox=!!(T.pc&&T.pc.got+1>=T.pc.need);
  S.st.taps++;
  T.tipN++;
  var tip=false;
  if(T.tipN>=50){ T.tipN=0; v+=tapBaseNow()*4; tip=true; }
  earn(v,true);
  msProg('tap',1);
  T.rushAt=now;
  if(!peakOn()){ T.rush=Math.min(1,T.rush+0.014*lovRushX()); if(T.rush>=1) startPeak(); }
  var sc=$('#cgScene');
  if(sc&&x==null){ var r=sc.getBoundingClientRect(); x=r.width/2; y=r.height*0.45; }
  T.tapShown=(T.tapShown||0)+v;
  if(!lastBox&&now-(T.tapFeedbackAt||0)>=210){
    T.tapFeedbackAt=now;floatText(x,y-10,'+'+fmt(T.tapShown),tip?'tip':(peakOn()?'pk':(T.combo>=50?'cb':'')));T.tapShown=0;
  }
  if(lastBox)T.tapShown=0;
  if(tip){ floatText(x,y-40,'단골 추가 팁!','tip big'); burst(x,y,8,['💵','🪙','✨']); sCoin(); vib(10); }
  else if(!lastBox&&now-(T.lastSoftTap||0)>=75){T.lastSoftTap=now;sDeliveryScan(false);}
  if(!lastBox){
    tapJuice(x,y);
    var box=$('#cgBox');
    if(box&&!reduced()&&typeof box.animate==='function'){
      if(T.boxBeat)T.boxBeat.cancel();
      T.boxBeat=box.animate([{scale:'1'},{scale:'.91'},{scale:'1'}],{duration:135,easing:'ease-out'});
    }
  }
  if(!(T.pc&&T.pc.got+1>=T.pc.need)) manAct();
  if(T.pc){
    T.pc.got++;
    if(T.pc.got>=T.pc.need) deliver(); else paintParcel(false);
  }
  spTally(now);
  paintCombo(); comboMilestone(T.combo);
}
function startPeak(){
  T.peakUntil=Date.now()+peakLen()*1000;
  T.rush=1;
  S.st.peaks++; msProg('peak',1);
  var sc=$('#cgScene'); if(sc) sc.classList.add('peak'); petMood();
  banner('<b>⚡ 피크 타임!</b><i>기본 터치 +2배 · 자동 수익 ×2 · '+peakLen()+'초</i>','pk',1600);
  var r=sc?sc.getBoundingClientRect():{width:300,height:200};
  burst(r.width/2,r.height/2,16,['⚡','📦','✨','💨']);
  flashScene(sc,'rgba(255,214,120,.75)',700);
  shake(sc,6); sPeak(); vib([20,40,20]);
  manSay(['피크 타임이다!!','불꽃 배송 간다!','다 비켜~!'][Math.floor(Math.random()*3)],1); manAct('jump',true);
  AU.fever=true;
  T.calcDirty=true;
}
function spawnCall(){
  var sc=$('#cgScene'), b=$('#cgCall'); if(!sc||!b) return;
  T.call={until:Date.now()+9000};
  b.style.left=(8+Math.random()*50)+'%'; b.style.top=(18+Math.random()*36)+'%';
  b.hidden=false;
  if(!an(b,{scale:[0,1.15,1],rotate:[-20,8,0],duration:600,ease:'outBack'})) cssPop(b,'pop');
  sCall(); vib(12);
}
function takeCall(){
  if(!T.call) return;
  T.call=null;
  var b=$('#cgCall'); if(b) b.hidden=true;
  S.st.calls++; msProg('call',1);
  var roll=Math.random(), c=C(), msg='', cb=1+cardB('call');
  if(roll<0.1){ S.star+=1; msg='<b>⭐ 별점 +1</b><i>고객이 별 다섯 개를 줬어요</i>'; }
  else if(roll<0.18){ S.box+=1; msg='<b>🎁 선물상자 +1</b><i>단골 고객의 깜짝 선물</i>'; }
  else if(roll<0.48){ var v=Math.max(c.cps*90,c.tap*60,50)*cb; earn(v); msg='<b>💵 '+won(v)+'</b><i>급한 콜 수수료</i>'; }
  else if(roll<0.75){ buff('cps',3,30*cb); msg='<b>🚀 새벽 특급 '+Math.round(30*cb)+'초</b><i>자동 수익 ×3</i>'; }
  else { buff('tap',4,15*cb); msg='<b>👆 팁 폭탄 '+Math.round(15*cb)+'초</b><i>기본 터치 수익 +3배 · 피크와 합산</i>'; }
  banner(msg,'call',2000);
  var sc=$('#cgScene'), r=sc?sc.getBoundingClientRect():{width:300,height:200};
  burst(r.width/2,r.height*0.4,12,['📞','💵','⭐','✨']);
  sWin(); vib(15); scheduleCall(); checkAch(); save(); paintQuick(true); renderTabs();
}

function genMissions(day){
  var seed=0, i; for(i=0;i<day.length;i++) seed=seed*31+day.charCodeAt(i);
  var cps=Math.max(1,C().cps), tap=C().tap;
  var pool=[
    {k:'tap',goal:[200,300,400][Math.floor(rnd(seed+1)*3)]},
    {k:'buy',goal:[10,15,20][Math.floor(rnd(seed+2)*3)]},
    {k:'del',goal:[25,40,60][Math.floor(rnd(seed+5)*3)]},
    {k:'combo',goal:[30,50,80][Math.floor(rnd(seed+6)*3)]},
    {k:'peak',goal:[1,2][Math.floor(rnd(seed+4)*2)]},
    {k:'earn',goal:Math.max(5000,Math.round(Math.max(cps*900,tap*400)))}
  ];
  if(has('call')) pool.push({k:'call',goal:[2,3][Math.floor(rnd(seed+3)*2)]});
  if(has('rush')) pool.push({k:'rush',goal:1});
  moMs(pool,seed);
  for(i=pool.length-1;i>0;i--){ var j=Math.floor(rnd(seed+10+i)*(i+1)); var t=pool[i]; pool[i]=pool[j]; pool[j]=t; }
  return pool.slice(0,3).map(function(m){ return {k:m.k,goal:m.goal,p:0,c:0}; });
}
function msLabel(m){
  return {tap:'상자 '+fmt(m.goal)+'번 두드리기',buy:'업그레이드 '+m.goal+'번 사기',call:'급한 콜 '+m.goal+'번 받기',
    peak:'피크 타임 '+m.goal+'번',earn:'정산금 '+won(m.goal)+' 벌기',del:'택배 '+m.goal+'개 배송 완료',combo:'콤보 '+m.goal+' 달성',rush:'분류 러시 한 판'}[m.k]||moMsLabel(m);
}
function msProg(k,v){
  if(!S||!S.day||!S.day.ms) return;
  var ch=false;
  S.day.ms.forEach(function(m){
    if(m.k!==k||m.p>=m.goal) return;
    var np=k==='combo'?Math.max(m.p,v||0):m.p+(v||1);
    np=Math.min(m.goal,np);
    if(np!==m.p){ m.p=np; ch=true; if(m.p>=m.goal){ T.msDone=true; sOK(6); } }
  });
  if(ch&&k!=='earn'&&k!=='combo') T.msDirty=true;
  if(ch&&(k==='earn'||k==='combo')&&Date.now()-T.earnMs>800){ T.earnMs=Date.now(); T.msDirty=true; }
}
function achVal(a){
  if(a.f){ try{ return a.f()||0; }catch(e){ return 0; } }
  if(a.k==='veh') return S.veh;
  if(a.k==='rb') return S.rb;
  if(a.k==='cards') return cardsOwned();
  return S.st[a.k]||0;
}
ACH.push(
  {id:'k1',n:'콤보 50',ic:'🔥',k:'combo',v:50,s:1},{id:'k2',n:'콤보 150',ic:'🔥',k:'combo',v:150,s:2},{id:'k3',n:'콤보 400',ic:'🔥',k:'combo',v:400,s:4},
  {id:'l1',n:'배송 완료 100개',ic:'📦',k:'dels',v:100,s:1},{id:'l2',n:'배송 완료 1,000개',ic:'📦',k:'dels',v:1000,s:2},{id:'l3',n:'배송 완료 1만 개',ic:'📦',k:'dels',v:1e4,s:5},
  {id:'s1',n:'분류 러시 20점',ic:'🎯',k:'rushBest',v:20,s:2},{id:'s2',n:'분류 러시 40점',ic:'🎯',k:'rushBest',v:40,s:4},
  {id:'g1',n:'동료 8명',ic:'🃏',k:'cards',v:8,s:2},{id:'g2',n:'동료 16명 전원',ic:'🃏',k:'cards',v:16,s:6},
  {id:'x1',n:'사건 해결 10번',ic:'🎲',k:'events',v:10,s:2},{id:'x2',n:'사건 해결 50번',ic:'🎲',k:'events',v:50,s:4}
);

function awayCap(){ return (2+(S.perk.off||0)+S.home)*3600; }
var AWAY_EXTRA_SEC=6*3600, AWAY_EXTRA_MULT=0.25;
function awayParts(el){
  var base=Math.min(el,awayCap()), extra=Math.min(AWAY_EXTRA_SEC,Math.max(0,el-base)), rate=awayRate();
  return {base:base,extra:extra,rate:rate,weightedSeconds:(base+extra*AWAY_EXTRA_MULT)*rate};
}
function awayRate(){ return Math.min(1,AWAY_BASE_RATE+0.06*(S.perk.offr||0)+cardB('off')); }
function awayReceiptNorm(r){
  if(!r||typeof r!=='object'||!Number.isFinite(+r.cash)||!(r.cash>0)||!Number.isFinite(+r.at)||!(r.at>0)) return null;
  var n=function(v,m){ v=Number(v); return Number.isFinite(v)?Math.max(0,Math.min(m,v)):0; };
  return {at:+r.at,cash:+r.cash,rent:n(r.rent,Number.MAX_VALUE),elapsed:n(r.elapsed,400*86400),
    used:n(r.used,400*86400),extra:n(r.extra,AWAY_EXTRA_SEC),rate:n(r.rate,1),count:Math.max(1,Math.floor(n(r.count,1000000)))};
}
function queueAwayReceipt(){
  if(!S||!S.awayReceipt||T.awayNotice||!T.entered) return;
  T.awayNotice=true;
  queueModal(function(){
    var r=S.awayReceipt;
    T.awayShown=r?r.at:0;
    if(!r) return '<div class="cg-mo-away"><p>이미 확인한 자리 비움 내역이에요.</p><button type="button" class="cg-btn go" data-cg="away">확인</button></div>';
    return '<div class="cg-mo-away"><div class="cg-mo-ic" id="cgAwIc">🌙</div><small>자리 비움 수익 · 지급 완료</small>'+
      '<h3><b id="cgAwV">'+won(r.cash)+'</b></h3>'+
      '<p>'+(r.count>1?'미확인 수익 '+fmt(r.count)+'건 합계<br>최근 자리 비움: ':'자리 비운 시간: ')+hms(r.elapsed)+'<br>기본 '+hms(Math.max(0,r.used-(r.extra||0)))+' · 효율 '+Math.round(r.rate*100)+'%'+(r.extra?'<br>추가 '+hms(r.extra)+' · 효율 '+Math.round(r.rate*AWAY_EXTRA_MULT*100)+'%':'')+
      (r.elapsed>r.used?'<br><em>최대 적립 시간까지만 반영했어요.</em>':'')+(r.rent>=1?('<br>🏢 월세도 '+won(r.rent)+' 쌓였어요'):'')+'</p>'+
      '<button type="button" class="cg-btn go" data-cg="away">확인</button></div>';
  },function(box){
    an(box.querySelector('#cgAwIc'),{translateY:[-14,0],rotate:[-20,0],duration:900,ease:'outElastic(1,.5)'});
    sCoin();
  });
}
function applyAway(silentUnder){
  var now=Date.now(), el=(now-S.seen)/1000;
  if(!(el>3)){ if(el>=0) S.seen=now; queueAwayReceipt(); return; }
  S.seen=now;
  if(el>86400*400) el=86400*400;
  var rent0=S.rentAcc;
  if(C().rent>0) S.rentAcc=Math.min(rentCap(),S.rentAcc+C().rent*el);
  var rentAdd=S.rentAcc-rent0;
  var parts=awayParts(el), use=parts.base+parts.extra, rate=parts.rate, v=C().cps*csSummonX('auto')*parts.weightedSeconds;
  if(v>0&&Number.isFinite(v)){
    if(el>=(silentUnder||60)){
      var prior=S.awayReceipt;
      S.awayReceipt={at:now,cash:v+(prior?prior.cash:0),rent:Math.max(0,rentAdd)+(prior?prior.rent:0),
        elapsed:el,used:use,extra:parts.extra,rate:rate,count:1+(prior?prior.count:0)};
    }
    earn(v);
  }
  // Persist the changed timestamps and the credited balance together, before displaying any UI.
  if((v>0&&Number.isFinite(v))||rentAdd>0) touch(true);
  queueAwayReceipt();
}

function rebirth(){
  if(!canRebirth()) return;
  var g=fameGain();
  S.fame+=g; S.rb+=1; S.star+=3;
  S.m=0; S.eq=EQUIP.map(function(){ return 0; }); S.hp=HELP.map(function(){ return 0; });
  S.veh=Math.min(VEH.length-1,S.perk.start||0); S.st.earnRun=0;
  S.sp.active=null; S.sp.updated=Date.now();
  if(S.rt.a){ S.rt.a=null; S.rt.updated=Date.now(); }
  if(S.field.run){ S.field.run=null; S.field.at=Date.now(); }
  if(S.f3.run){ S.f3.run=null; S.f3.at=Date.now(); }
  S.home=0; S.bd=BLDG.map(function(){ return 0; }); S.rentAcc=0;
  FUNDS.forEach(function(f){ S.inv.x[f.id]=0; S.inv.c[f.id]=0; });
  T.rush=0; T.peakUntil=0; T.buffs={cps:null,tap:null}; T.combo=0; AU.fever=false;
  calc(); checkAch(); save(); touch(true);
  closeModal();
  playRebirthFx(g);
  newParcel(true);
  setTab('eq'); paintAll();
}
function confirmRebirth(){
  var g=fameGain();
  queueModal('<div class="cg-mo-rb"><div class="cg-mo-ic">🌅</div><small>새 출발</small><h3>명성 +'+g+'</h3>'+
    '<p>정산금·장비·직원·차량·내 집·건물·투자가 처음으로 돌아가요.<br>대신 명성 1개마다 모든 수익 보너스에 +5%p가 영구히 더해져요. 다른 보너스와 합산되며 상한이 있어요.<br>'+
    '보유 동료·배송 짝꿍과 전설 운송장은 유지돼요.<br>지금 명성 '+S.fame+' → <b>'+(S.fame+g)+'</b> (명성 보너스 +'+((S.fame+g)*5)+'%p)<br>별점 ⭐ +3도 받아요. 승진·동료 카드·별점·상점·업적은 그대로예요.</p>'+
    '<div class="cg-mo-row"><button type="button" class="cg-btn" data-cg="close">더 달릴래요</button>'+
    '<button type="button" class="cg-btn go" data-cg="rbgo">새 출발하기</button></div></div>');
}
function intro(full){
  var el=$('#cgIntro'); if(!el) return;
  el.hidden=false;
  var title='택배기사 키우기'.split('').map(function(c){ return '<span class="ch">'+(c===' '?'&nbsp;':esc(c))+'</span>'; }).join('');
  el.innerHTML='<div class="cg-in-sky"></div><div class="cg-in-road"><i></i></div><div class="cg-in-truck" id="cgInTruck">🚚</div>'+
    '<div class="cg-in-boxes" id="cgInBoxes"><i>📦</i><i>💌</i><i>🎁</i></div>'+
    '<h2 class="cg-in-title" id="cgInTitle">'+title+'</h2>'+
    '<p class="cg-in-sub" id="cgInSub">수습 기사에서 회사 대표까지</p>'+
    (full?'<button type="button" class="cg-btn go cg-in-go" id="cgInGo" data-cg="introgo">첫 출근하기</button>':'');
  var done=function(){
    if(el.hidden) return;
    if(!an(el,{opacity:[1,0],duration:360,ease:'inQuad',onComplete:function(){ el.hidden=true; el.style.opacity=''; }})) el.hidden=true;
    T.introDone=true; afterIntro();
  };
  T.introEnd=done;
  if(LIB.anime&&!reduced()){
    an($('#cgInTruck'),{translateX:['-140%','0%'],duration:1100,ease:'outExpo'});
    an($$('#cgInBoxes i'),{translateY:[-120,0],opacity:[0,1],rotate:[-40,0],delay:stg(110,{start:500}),duration:700,ease:'outBounce'});
    an($$('#cgInTitle .ch'),{translateY:[40,0],opacity:[0,1],scale:[1.6,1],delay:stg(55,{start:800}),duration:650,ease:'outElastic(1,.7)'});
    an($('#cgInSub'),{opacity:[0,1],translateY:[10,0],delay:1500,duration:600,ease:'outQuad'});
    if(full) an($('#cgInGo'),{opacity:[0,1],scale:[0.7,1],delay:1800,duration:600,ease:'outBack'});
  }else{
    el.classList.add('css');
  }
  if(!full) setTimeout(done,1500);
}
function afterIntro(){
  if(!S.intro){ S.intro=1; save(); }
  var nd=checkDay(), firstShift=S.story<0;
  if(!firstShift&&careerOf(S.st.earnAll)>S.story) promote(careerOf(S.st.earnAll));
  if(!S.u2){ S.u2=1; S.box+=2; save(); touch(true); if(!firstShift) updateModal(); }
  /* First play starts at the parcel. The existing calendar dot stays claimable. */
  if(!firstShift&&(nd||!attToday())) attendModal();
  applyAway(60);
  paintMs(); paintAll();
  start();
  if(firstShift) tutTick();
}

function paintVeh(anim){
  csPaint();
  var v=VEH[S.veh], ic=$('#cgVeh'), sc=$('#cgScene'), top=$('#cgVehTop');
  if(ic){ var inn=ic.querySelector('.cg-veh-in'); if(inn&&inn.getAttribute('data-v')!==String(S.veh)){ inn.innerHTML=arVeh(S.veh); inn.setAttribute('data-v',String(S.veh)); } }
  if(top){ var lg=S.logo&&S.co?S.logo:''; if(top.textContent!==lg) top.textContent=lg; top.hidden=!lg; }
  var old=sc?sc.getAttribute('data-sc'):null;
  if(sc) sc.setAttribute('data-sc',String(v.sc));
  var dc=$('#cgDeco');
  if(dc){ var zk=AR_ZONE[v.sc]||AR_ZONE[0], row=zk.concat(zk).map(function(e){ return '<i>'+arDeco(e)+'</i>'; }).join(''); if(dc.getAttribute('data-z')!==String(v.sc)){ dc.innerHTML='<div>'+row+'</div>'; dc.setAttribute('data-z',String(v.sc)); } }
  var zp=$('#cgZone'); if(zp) zp.textContent='📍 '+ZONES[v.sc].n;
  AU.zone=v.sc;
  if(anim&&ic){ if(!an(ic,{translateX:['-160%','0%'],scale:[0.6,1.25,1],duration:1000,ease:'outExpo'})) cssPop(ic,'drive'); }
  if(anim&&old!==null&&old!==String(v.sc)){
    setTimeout(function(){ banner('<b>📍 새 구역 · '+esc(ZONES[v.sc].n)+'</b><i>배송지가 넓어지고 음악도 바뀌어요</i>','veh',2400); },900);
    flashScene(sc,'rgba(255,255,255,.8)',900);
  }
  try{ znPaintVeh(); }catch(e){}
}
function paintTop(force){
  var cps=cpsNow(), tap=tapNow()*csSummonTapX();
  var rk=careerOf(S.st.earnAll);rtCloseHUD();cpPaint();
  var set=function(id,t){ var e=$(id); if(e&&e.textContent!==t) e.textContent=t; };
  set('#cgMoney',won(S.m));
  set('#cgCps',won(cps));
  set('#cgTapV',won(tap));
  set('#cgStar',fmt(S.star));
  set('#cgFame',fmt(S.fame));
  set('#cgBoxN',fmt(S.box));
  set('#cgRank',(S.co&&rk>=unlockAt('ceo')?S.co+' ':'')+CAREER[rk].n);
  var dt=$('#cgAttDot'); if(dt){ var un=!attToday(); if(dt.hidden===un) dt.hidden=!un; }
  manDress(false);
  var rb=$('#cgRushBar'); paintProgress(rb,peakOn()?Math.max(0,(T.peakUntil-Date.now())/(peakLen()*1000)):T.rush);
  var rt=$('#cgRushTx'); if(rt){ var tt=peakOn()?('⚡ 피크 타임 '+Math.ceil((T.peakUntil-Date.now())/1000)+'초'):('피크 게이지 '+Math.floor(T.rush*100)+'% · 연타로 채워요'); if(rt.textContent!==tt) rt.textContent=tt; }
  var bf=$('#cgBuffs');
  if(bf){
    var h='';
    if(newbX()>1){ var nl=Math.max(0,Math.ceil(NEWB_SEC-S.st.play)); h+='<span class="b t">🐣 첫 출근 보너스 ×1.5 · '+Math.floor(nl/60)+':'+String(nl%60).padStart(2,'0')+'</span>'; T.newbOn=1; }
    else if(T.newbOn){ T.newbOn=0; toast('🐣 첫 출근 보너스 끝! 이제 진짜 실력이에요'); }
    if(buffX('cps')>1) h+='<span class="b c">🚀 자동 ×'+T.buffs.cps.x+' · '+Math.ceil((T.buffs.cps.until-Date.now())/1000)+'초</span>';
    if(buffX('tap')>1) h+='<span class="b t">👆 터치 ×'+T.buffs.tap.x+' · '+Math.ceil((T.buffs.tap.until-Date.now())/1000)+'초</span>';
    if(Date.now()<T.keepUntil) h+='<span class="b t">🐕 콤보 유지 · '+Math.ceil((T.keepUntil-Date.now())/1000)+'초</span>';
    h+=lovDayHTML();
    if(S.perk.auto) h+='<span class="b a">👆 자동 두드림 '+S.perk.auto+'/초</span>';
    if(bf.innerHTML!==h) bf.innerHTML=h;
  }
}
function renderList(force){
  var box=$('#cgList'); if(!box) return;
  var h='', i, c=C();
  var qr=$('#cgQty'), hideQty=!(T.tab==='eq'||T.tab==='hp'); if(qr&&qr.hidden!==hideQty) qr.hidden=hideQty;
  if(T.tab==='eq'){
    for(i=0;i<EQUIP.length;i++){
      var e=EQUIP[i], lv=S.eq[i]||0;
      if(i>0&&(S.eq[i-1]||0)===0&&lv===0){ h+=rowHTML({k:'e'+i,ic:'🔒',n:'???',d:'앞 장비를 먼저 사면 열려요',lock:true,btn:false}); break; }
      var n=T.qty==='max'?Math.max(1,maxN(e.c0,e.g,lv,S.m)):T.qty, cost=costN(e.c0,e.g,lv,n), each=e.a*msMul(lv)*c.mt;
      h+=rowHTML({k:'e'+i,ic:e.ic,n:e.n,lv:'Lv.'+lv,d:esc(e.d)+'<br>터치 +'+fmt(each)+' · 다음 ×1.5: Lv.'+msNext(lv),can:S.m>=cost,act:'eq',i:i,btn:'<small>'+qtyLabel(T.qty==='max'?n:T.qty)+'</small>'+won(cost)});
    }
  }else if(T.tab==='hp'){
    if(!has('hire')) h+=rowHTML({k:'hl',ic:'🔒',n:'직원 고용',d:esc(lockTxt('hire')),lock:true,btn:false});
    else for(i=0;i<HELP.length;i++){
      var hp=HELP[i], hl=S.hp[i]||0;
      if(i>0&&(S.hp[i-1]||0)===0&&hl===0){ h+=rowHTML({k:'h'+i,ic:'🔒',n:'???',d:'앞 직원을 먼저 뽑으면 열려요',lock:true,btn:false}); break; }
      var hn=T.qty==='max'?Math.max(1,hpMax(i,hl,S.m)):T.qty, hc=hpCost(i,hl,hn);
      var cm=c.mc, per=hp.r*msMul(hl)*cm, tot=helperRate(i)*cm;
      h+=rowHTML({k:'h'+i,ic:hp.ic,n:hp.n,lv:hl+'명',d:esc(hp.d)+(!hl&&hpFirstDiscount(i)?(' · 첫 고용 '+Math.round(hpFirstDiscount(i)*100)+'% 할인'):'')+'<br>1명당 초당 +'+fmt(per)+(hl?(' · 지금 '+fmt(tot)+'/초'):'')+' · 다음 ×1.5: '+msNext(hl)+'명',can:S.m>=hc,act:'hp',i:i,btn:'<small>'+qtyLabel(T.qty==='max'?hn:T.qty)+'</small>'+won(hc)});
    }
  }else if(T.tab==='veh'){
    if(!has('veh')) h+=rowHTML({k:'vl',ic:'🔒',n:'차량',d:esc(lockTxt('veh')),lock:true,btn:false});
    else{
      var cur=VEH[S.veh];
      h+='<div class="cg-vcur"><span class="ic">'+arVeh(S.veh)+'</span><span><small>지금 차량 · 📍 '+esc(ZONES[cur.sc].n)+'</small><b>'+esc(cur.n)+'</b><i>차량 보너스 모든 수익 +'+Math.round(vehB()*100)+'% · 보너스 합계 +'+Math.round(Math.min(ECAP,ecBonus('cps'))*100)+'% (최대 +'+ECAP*100+'%)</i></span></div>';
      for(i=S.veh+1;i<VEH.length&&i<=S.veh+3;i++){
        var v=VEH[i], nxt=i===S.veh+1;
        h+=rowHTML({k:'v'+i,ic:nxt?v.ic:'❔',n:nxt?v.n:'다음 차량',d:nxt?('자동 +' + fmt(vehDelta(v,'cps',c.cps)) + '원/초 · 터치 +' + fmt(vehDelta(v,'tap',c.tap-c.cps*0.03)+vehDelta(v,'cps',c.cps)*0.03) + '원/회'+(v.sc!==cur.sc?' · 새 구역 '+esc(ZONES[v.sc].n):' · 더 빨라져요')):'앞 차량을 사면 공개돼요',can:nxt&&S.m>=v.c,act:'veh',i:i,btn:nxt?won(v.c):false,lock:!nxt});
      }
      if(S.veh>=VEH.length-1) h+='<p class="cg-note">모든 차량을 모았어요. 이제 새 출발로 명성을 쌓아 보세요.</p>';
    }
  }else if(T.tab==='asset'){
    h+=has('home')?assetHTML():rowHTML({k:'al',ic:'🔒',n:'자산',d:esc(lockTxt('home')),lock:true,btn:false});
  }else if(T.tab==='card'){
    h+=tmTabHTML();
  }else if(T.tab==='shop'){
    h+='<div class="cg-shop-hd">⭐ 별점 <b>'+fmt(S.star)+'</b><i>출근·미션·업적·승진·급한 콜에서 모아요. 새 출발해도 그대로예요.</i></div>';
    h+=rowHTML({k:'pbox',ic:'🎁',n:'선물상자',lv:S.box?('보유 '+S.box):'',d:'열면 동료 카드가 나와요 · 10번 안에 영웅 이상 확정',can:S.star>=15,act:'buybox',i:0,btn:'⭐ 15'});
    PERKS.forEach(function(p){
      var lv=S.perk[p.id]||0, mx=lv>=p.max, cost=mx?0:p.cost(lv);
      h+=rowHTML({k:'p'+p.id,ic:p.ic,n:p.n,lv:p.max>=999?('Lv.'+lv):(lv+'/'+p.max),d:esc(p.d),can:!mx&&S.star>=cost,act:'perk',i:p.id,btn:mx?'완료':('⭐ '+cost)});
    });
  }else if(T.tab==='rec'){
    h+=bookHTML()+recHTML();
  }
  if(!force&&Date.now()<T.hold) return;
  if(force||box.getAttribute('data-tab')!==T.tab||T.listH!==h){
    T.listH=h;
    var sw=box.getAttribute('data-tab')!==T.tab;
    box.innerHTML=h; box.setAttribute('data-tab',T.tab);
    if(sw){
      var rows=box.children;
      if(LIB.motion&&!reduced()){ try{ LIB.motion.animate(rows,{opacity:[0,1],y:[10,0]},{delay:LIB.motion.stagger?LIB.motion.stagger(0.03):0,duration:0.26}); }catch(e){} }
      if(T.tab==='rec') recCount();
    }
    if(T.tut<COACH.length) T.coachKey='';
  }
  T.listAt=Date.now();
}
function recHTML(){
  var g=fameGain(), ok=canRebirth();
  var h='';
  var rk=careerOf(S.st.earnAll);
  h+='<div class="cg-career">';
  CAREER.forEach(function(c,i){ h+='<span class="'+(i<rk?'done':(i===rk?'now':''))+'"><b>'+(i<=rk?'✓':(i+1))+'</b><i>'+esc(c.n)+'</i></span>'; });
  h+='</div>';
  if(rk>=unlockAt('ceo')) h+='<div class="cg-rb on co"><div><b>'+esc((S.logo||'🏢')+' '+(S.co||'회사 이름을 정해 주세요'))+'</b><i>대표님의 회사예요</i></div><button type="button" class="cg-btn go" data-cg="co">'+(S.co?'이름 바꾸기':'이름 짓기')+'</button></div>';
  h+='<div class="cg-rb'+(ok?' on':'')+'"><div><b>🌅 새 출발</b><i>'+(ok?('지금 새 출발하면 명성 +'+g+' (합산 보너스 +'+(g*5)+'%p, 상한 적용)'):legacyStatus())+'</i></div>'+
    '<button type="button" class="cg-btn'+(ok?' go':'')+'" data-cg="legacy">'+(ok?'새 출발 보기':'조건 · 보상 보기')+'</button></div>';
  var st=S.st;
  var stats=[['💵','지금까지 번 돈',st.earnAll,won],['📦','배송 완료',st.dels,fmt],['🚚','특수 배송 완료',S.sp.total,fmt],['🗂️','특수 배송 도감',[1,2,4].filter(function(k){return S.sp.mask&k;}).length,function(n){return n+'/3';}],['🔥','최고 콤보',st.combo,fmt],['⚡','최고 초당 수익',st.bestCps,won],
    ['🧑‍🤝‍🧑','뽑은 직원',st.hire,fmt],['📞','받은 급한 콜',st.calls,fmt],['🎯','분류 러시 최고',st.rushBest,fmt],['🎲','해결한 사건',st.events,fmt],
    ['🃏','만난 동료',cardsOwned(),function(v){ return fmt(v)+'/'+CARDS.length; }],['📈','개편 후 누적 투자 순손익',st.invNet,won],
    ['🌅','새 출발',S.rb,fmt],['🏅','명성 보너스 (합산 상한 적용)',S.fame*5,function(v){ return '+'+fmt(v)+'%'; }],['📅','출근한 날',st.days,fmt],['⏱️','플레이 시간',st.play,function(v){ return hms(v); }]];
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
function setTab(t){
  for(var i=0;i<TABS.length;i++){ if(TABS[i][0]===t&&TABS[i][3]&&!has(TABS[i][3])){ toast('🔒 '+lockTxt(TABS[i][3])); sBad(); return; } }
  T.tab=t;
  renderTabs();
  var b=$('.cg-tab[data-tab="'+t+'"]');
  if(b){ mo(b,{scale:[0.92,1]},{type:'spring',stiffness:600,damping:22}); try{ b.scrollIntoView({inline:'center',block:'nearest'}); }catch(e){} }
  sClick();
  renderList(true);
}
function paintAll(){ calc(); paintVeh(false); paintTop(true); paintMs(); renderTabs(); renderList(true); paintQuick(true); paintGoal(); spPaint(Date.now()); paintTeamStage(); petPaint(); paintCombo(); if(T.pc) paintParcel(false); }

function loop(){
  if(!T.on||!S) return;
  /* 로비로 돌아가 화면에서 사라지면 멈추고, 다시 열 때 자리 비움 수익으로 계산해요 */
  if(!visible()){ stop(); if(T.imm) setImm(false); return; }
  var now=Date.now(), gap=(now-T.wall)/1000;
  T.wall=now;
  if(gap>5){ applyAway(60); return; }
  spPaint(now); manTick(now); mileCheck(); lvTick(now); dkTick(now); znTick(now);
  if(now-(T.layAt||0)>(T.layObs?1200:400)){ T.layAt=now; layoutImm(); }
  if(gap<=0) return;
  S.seen=now;
  S.st.play+=gap;
  var v=cpsNow()*gap;
  if(v>0) earn(v);
  if(C().rent>0) S.rentAcc=Math.min(rentCap(),S.rentAcc+C().rent*gap);
  if(S.perk.auto){ T.autoAcc+=S.perk.auto*gap; while(T.autoAcc>=1){ T.autoAcc-=1; doTap(null,null,true); } }
  if(T.combo&&now-T.comboAt>comboWin()&&now>T.keepUntil){
    if(T.combo>=20) floatText(($('#cgScene')||ROOT).getBoundingClientRect().width-70,40,'콤보 끝','dim');
    T.combo=0; paintCombo();
  }
  if(T.pc&&T.pc.p.fresh&&now-T.pcPaint>250) paintParcel(false);
  if(!peakOn()){
    if(T.peakUntil){ T.peakUntil=0; T.rush=0; AU.fever=false; var sc=$('#cgScene'); if(sc) sc.classList.remove('peak'); petMood(); }
    if(now-T.rushAt>1500) T.rush=Math.max(0,T.rush-0.06*gap);
  }
  if(T.call&&now>T.call.until){ T.call=null; var cb=$('#cgCall'); if(cb) cb.hidden=true; scheduleCall(); }
  if(has('call')&&!T.call&&T.callNext&&now>T.callNext&&!T.modalOpen&&!T.rg) spawnCall();
  if(has('event')){
    if(!T.evNext) scheduleEv();
    if(T.ev&&T.evUntil&&now>T.evUntil){ hideEv(); T.ev=null; scheduleEv(); }
    if(!T.ev&&now>T.evNext&&!T.modalOpen&&!T.rg) spawnEv();
  }
  if(has('inv')&&now-T.mkAt>4000) tickMarket();
  if(now-T.coachAt>400){ T.coachAt=now; tutTick(); }
  paintTop(false);
  paintQuick(false);
  paintGoal();
  if(T.msDirty) paintMs();
  if(now-T.listAt>500&&T.tab!=='rec'&&T.tab!=='card') renderList(false);
  else if(T.tab==='card'&&now-(T.tmLiveAt||0)>500){ T.tmLiveAt=now; tmLive(); }
  if(now-T.achAt>2000){ T.achAt=now; checkAch(); }
  if(now-T.saveAt>4000) save();
  touch(false);
}
function start(){
  if(T.on) return;
  T.on=true; T.wall=Date.now(); T.rushAt=0; petMood();
  clearInterval(T.timer); T.timer=setInterval(loop,100);
  if(!T.callNext) scheduleCall();
  if(!T.pc) newParcel(true);
  if(AU.unlocked&&SND.bgm) bgmStart();
}
function stop(){
  T.on=false; clearInterval(T.timer); T.timer=0;
  bgmStop(); AU.fever=false; petMood();
  if(S){ S.seen=Date.now(); save(); }
}
function onVis(){
  if(!ROOT||!T.mounted) return; petMood();
  if(document.hidden)csSlotSoundStop();
  if(!document.hidden&&T.modalOpen&&CS.tab==='park')csParkingTick();
  if(document.hidden){ if(T.on){ stop(); touch(true); } try{ if(AU.ctx&&AU.ctx.state==='running') AU.ctx.suspend(); }catch(e){} }
  else{
    try{ if(AU.ctx&&AU.ctx.state==='suspended'&&AU.unlocked) AU.ctx.resume(); }catch(e){}
    if(T.entered&&T.introDone&&visible()&&!T.on&&S.intro){ calc(); applyAway(60); start(); }
  }
}

/* 화면 전체를 밝히는 효과는 필터 대신 위에 얹은 빛 막으로 해요 (필터는 장면 전체를 다시 그려서 멈칫해요) */
function flashScene(sc,c,ms){
  if(!sc||reduced()) return;
  var f=document.createElement('i'); f.className='cg-flash'; f.style.background='radial-gradient(circle at 50% 45%,'+c+',rgba(255,255,255,0) 75%)'; sc.appendChild(f);
  if(!an(f,{opacity:[1,0],duration:ms,ease:'outExpo'})) f.style.opacity='0';
  setTimeout(function(){ if(f.parentNode) f.parentNode.removeChild(f); },ms+50);
}

/* ---------- 지역 화면: 지도에서 고르면 메인 화면이 통째로 바뀌어요. 각 지역은 저마다 놀이와 강화가 있고, 강화는 배송 수익으로 돌아와요 ---------- */
var ZN_LIST=[
  {k:'main',ic:'🚚',n:'배송 거리',d:'상자를 톡톡, 기본 배송',x:50,y:78,un:function(){ return true; },lk:''},
  {k:'street',ic:'🏙️',n:'내 건물 거리',d:'월세 걷고 세입자 챙기기',x:22,y:56,un:function(){ return has('home'); },lk:'정식 기사가 되면 열려요'},
  {k:'gar',ic:'🔧',n:'우리 차고',d:'세차하고 튜닝하기',x:78,y:57,un:function(){ return has('veh'); },lk:'정식 기사가 되면 열려요'},
  {k:'hub',ic:'🏭',n:'새벽 분류센터',d:'벨트 위 상자 골라 찍기',x:30,y:30,un:function(){ return !!ZN_IMPL.hub&&S.story>=3; },lk:'베테랑 기사가 되면 열려요'},
  {k:'race',ic:'🏁',n:'골목 배송 레이스',d:'25초 질주, 상자 줍기',x:72,y:30,un:function(){ return !!ZN_IMPL.race&&S.story>=4; },lk:'배송 팀장이 되면 열려요'},
  {k:'mkt',ic:'📈',n:'택배 거래소',d:'펀드 사고팔기',x:50,y:12,un:function(){ return has('inv'); },lk:'영업소 소장이 되면 열려요'}
];
function znDef(k){ for(var i=0;i<ZN_LIST.length;i++) if(ZN_LIST[i].k===k) return ZN_LIST[i]; return null; }
function znNorm(o){
  o=(o&&typeof o==='object')?o:{};
  var n=function(v,mx){ v=Math.floor(Number(v)||0); return Math.max(0,Math.min(mx,v)); };
  var g=o.gar||{}, h=o.hub||{}, r=o.race||{};
  var own=[1]; for(var i=1;i<ZN_PAINT.length;i++) own.push(Array.isArray(g.own)&&g.own[i]?1:0);
  return {
    gar:{eng:n(g.eng,15),tire:n(g.tire,15),bed:n(g.bed,10),paint:n(g.paint,ZN_PAINT.length-1),own:own,dirt:Math.max(0,Math.min(100,Number(g.dirt)||0)),wash:n(g.wash,1e7)},
    hub:{spd:n(h.spd,10),val:n(h.val,20),bot:n(h.bot,10),n:n(h.n,1e9),best:n(h.best,1e6),tk:Math.min(3,n(h.tk==null?3:h.tk,9)),tkAt:Math.max(0,Number(h.tkAt)||0)},
    race:{boost:n(r.boost,10),mag:n(r.mag,10),tank:n(r.tank,4),tk:Math.min(3+n(r.tank,4),n(r.tk==null?3:r.tk,9)),tkAt:Math.max(0,Number(r.tkAt)||0),best:n(r.best,9999),runs:n(r.runs,1e7)},
    seen:(o.seen&&typeof o.seen==='object')?(function(s){ var t={}; ZN_LIST.forEach(function(z){ if(s[z.k]) t[z.k]=1; }); return t; })(o.seen):{}
  };
}
function ZS(){ if(!S.zn) S.zn=znNorm(null); return S.zn; }
/* 강화 값: 지금 버는 속도에 맞춰 값이 정해져서 언제 사도 의미가 있어요 */
function znRef(){ var c=C(); return Math.max(40,c.cps*45+c.tap*30); }
function znCost(mul,lv,g){ return Math.ceil(znRef()*mul*Math.pow(g||1.55,lv)); }
/* 경제 3판: 지역·연애·가족·여행 보너스는 곱하지 않고 더해요 (합계는 econ.js의 상한 안에서) */
function znCpsB(){ var z=S&&S.zn; if(!z) return 0; return 0.04*z.gar.eng+0.05*z.hub.bot+(lovX('cps')-1)+(fmX('cps')-1)+(tpX('cps')-1); }
function znTapB(){ var z=S&&S.zn; if(!z) return 0; return 0.06*z.gar.tire+0.01*Math.min(50,Math.floor(z.race.best/5))+(lovX('tap')-1)+(fmX('tap')-1)+(tpX('tap')-1); }
function znCpsX(){ return 1+znCpsB(); }
function znTapX(){ return 1+znTapB(); }
function znPcX(){ var z=S&&S.zn; if(!z) return 1; return 1+Math.min(ECAP,0.1*z.gar.bed+(lovX('del')-1)+(fmX('del')-1)+(tpX('del')-1)); }
var ZN_PAINT=[
  {n:'기본',c:'#ffffff',f:''},{n:'민트',c:'#5fe0c0',f:'hue-rotate(140deg) saturate(1.2)'},{n:'핑크',c:'#ff8fc3',f:'hue-rotate(300deg) saturate(1.3)'},
  {n:'황금',c:'#ffd23f',f:'sepia(.6) saturate(2.4) hue-rotate(5deg) brightness(1.08)'},{n:'밤하늘',c:'#5f7dff',f:'hue-rotate(210deg) saturate(1.4) brightness(.9)'},{n:'무지개',c:'linear-gradient(90deg,#ff4d4f,#ffd23f,#5fbf5a,#3fc3e8,#b98cff)',f:'rb'}
];
function znPaintVeh(){
  var p=ZN_PAINT[(S.zn&&S.zn.gar.paint)||0], els=document.querySelectorAll('.cg-veh-in svg,.zg-car svg');
  for(var i=0;i<els.length;i++){ els[i].style.filter=(p.f&&p.f!=='rb')?p.f:''; els[i].classList.toggle('zrb',p.f==='rb'); }
}

/* ---------- 틀: 지도 · 화면 전환 · 매 프레임 ---------- */
function znMapBtnHTML(){ return '<button type="button" class="dk-map" data-cg="znmap" aria-label="지도 열기" hidden><span>'+znMapIcon()+'</span><b>지도</b><em class="dk-map-n" hidden>N</em></button>'; }
function znMapIcon(){ return svA(40,36,'<path d="M3 8 L14 3 L26 8 L37 3 V28 L26 33 L14 28 L3 33Z" fill="#fff6c8"/><path d="M14 3 V28 M26 8 V33" stroke-width="1.8"/><path d="M6 22 Q12 14 18 20 T32 12" fill="none" stroke="#ff5d6c" stroke-width="2.4" stroke-dasharray="3 3"/><circle cx="31" cy="12" r="3.4" fill="#ff5d6c"/>'); }
function znUnlocked(){ return ZN_LIST.filter(function(z){ return z.k!=='main'&&z.un(); }); }
function znNewCount(){ var z=ZS(); return znUnlocked().filter(function(d){ return !z.seen[d.k]; }).length; }
/* Preserve archived field shift data without exposing either retired game. */
function f3Norm(o){
 o=o&&typeof o==='object'?o:{};
 function c(v,l,h,d){return Math.min(h,Math.max(l,fin(v,d)));}
 var r=o.run,l=o.last,n=null,last=null;
 if(r&&Number.isInteger(r.step)&&r.step>=0&&r.step<(r.v===2?16:7)){
   n={step:r.step,x:c(r.x,-19,19,-6),z:c(r.z,-26,72,-22),yaw:c(r.yaw,-7,7,0),cx:c(r.cx,-19,19,-6),cz:c(r.cz,-26,72,-22),cyaw:c(r.cyaw,-7,7,0),e:c(r.e,0,100,100),active:c(r.active,0,150,0),base:c(r.base,1,Number.MAX_SAFE_INTEGER,1),veh:Math.floor(c(r.veh,0,VEH.length-1,0))};
   if(r.v===2){n.v=2;n.job=Math.floor(c(r.job,0,2,0));n.wrong=Math.floor(c(r.wrong,0,99,0));n.rests=Math.floor(c(r.rests,0,99,0));n.best=c(r.best,0,150,150);}
 }
 if(l)last={cash:c(l.cash,0,Number.MAX_SAFE_INTEGER,0),active:c(l.active,0,150,0),first:!!l.first,energy:c(l.energy,0,100,0),job:Math.floor(c(l.job,-1,2,-1)),grade:['S','A','B'].indexOf(l.grade)>=0?l.grade:''};
 return {run:n,last:last,done:Math.floor(c(o.done,0,1e9,0)),at:c(o.at,0,Number.MAX_SAFE_INTEGER,0),medals:[0,1,2].map(function(_,i){return Math.floor(c(o.medals&&o.medals[i],0,3,0));})};
}
var FD_CSS='.fd-launch{position:absolute;right:9px;top:8px;z-index:5;min-height:44px;padding:6px 9px;border:1px solid #ecc98f;border-radius:13px;background:#252944;color:#ffe3a0;font:inherit;font-size:12px;font-weight:850} .cg .fd-launch{position:absolute;right:calc(env(safe-area-inset-right,0px) + 8px);top:calc(var(--ht,110px) + 8px);min-height:44px;max-width:116px;z-index:6;padding:7px 8px;border:2px solid #ffe39c;border-radius:13px;color:#222238;background:#ffd77a;font:inherit;font-size:11px;font-weight:900;line-height:1.15;box-shadow:0 3px 0 #816c38}.cg .fd-launch[hidden]{display:none!important}.fd-btn:focus-visible,.fd-launch:focus-visible{outline:2px solid #fff1bc;outline-offset:2px}.fd-launch:disabled{opacity:.68;cursor:default}';
function fdNorm(v){
 v=v&&typeof v==='object'?v:{};
 function n(a,m){return Math.min(m,Math.max(0,Math.floor(fin(a,0))));}
 function clamp(a,min,max,d){return Math.max(min,Math.min(max,fin(a,d)));}
 var r=v.run,l=v.last,out=null,last=null;
 if(r&&Number.isInteger(r.stage)&&r.stage>=0&&r.stage<=6){
   out={stage:r.stage,x:clamp(r.x,7,93,20),y:clamp(r.y,8,92,72),energy:n(r.energy==null?100:r.energy,100),dock:n(r.dock,3),sort:n(r.sort,4),load:n(r.load,4),d:n(r.d,3),stairs:n(r.stairs,7),wrong:n(r.wrong,999),rests:n(r.rests,999),spent:n(r.spent,9999),vehicle:n(r.vehicle,VEH.length-1),quote:n(r.quote,Number.MAX_SAFE_INTEGER)};
   if(out.stage===2&&out.sort>=4)out.stage=3;
   if(out.stage===3&&out.load>=4)out.stage=4;
   if((out.stage===4||out.stage===5)&&out.d>=3)out.stage=6;
 }
 if(l&&typeof l==='object')last={wrong:n(l.wrong,999),rests:n(l.rests,999),energy:n(l.energy,100),spent:n(l.spent,9999),quote:n(l.quote,Number.MAX_SAFE_INTEGER)};
 return {run:out,last:last,shifts:n(v.shifts,1e9),at:n(v.at,Number.MAX_SAFE_INTEGER)};
}
/* Optional dispatch pilot: three batches in a single apartment course. */
var RT_PACK=[
  {n:'101동 생수 12박스',area:'푸른마을 · 계단동',ic:'💧',sub:'엘리베이터 점검일. 먼저 내릴 상자부터 생각해요.',cargo:['생수','문구 세트','의류'],first:0,gear:0,good:0,rule:'101동은 경비실 보관이 안 돼요. 세대 앞으로 직접 가져가야 해요.',pet:[0,4],end:'생수가 새는 줄 알았더니 신발이 울고 있었어요.'},
  {n:'102동 냉장 묶음',area:'푸른마을 · 무인함동',ic:'❄️',sub:'냉장 건 세 상자. 먼저 전달할 건 우유예요.',cargo:['냉장 우유','두부','의류'],first:0,gear:2,good:1,rule:'102동은 고객이 냉장 무인함을 지정했어요. 일반 보관함은 안 돼요.',pet:[2,3],end:'우유가 무사히 왔다는 메시지에 기사도 한숨 돌렸어요.'},
  {n:'103동 파손 주의',area:'푸른마을 · 송장 헷갈림 구역',ic:'🍷',sub:'103동과 108동 송장이 비슷해요. 유리컵을 먼저 내려요.',cargo:['유리컵','수건','세제'],first:0,gear:1,good:0,rule:'유리컵은 고객이 직접 수령하기로 했어요. 보관함에 맡기면 다시 전달해야 해요.',pet:[1,5],end:'컵은 무사했는데 고객이 내어 준 차가 벌써 식었어요.'}
,
  {n:'하린의 마지막 꽃다발',area:'모퉁이 꽃집 → 골목집 현관',ic:'💐',sub:'하린과 다시 묶은 꽃다발이에요. 첫 방문지에서 꽃다발부터 전달해요.',cargo:['다시 묶은 꽃다발','화분 받침','축하 카드'],first:0,gear:0,good:0,rule:'고객이 직접 받기로 했어요. 문 앞에 두지 말고 건네주세요.',pet:[],end:'손님이 꽃다발을 들고 사진을 찍었어요. 하린에게도 사진이 전해졌어요.'}
];
var RT_ROUTE=[
  {tag:'계단 운반',time:'약 20~35초',rate:1.12,accent:'#d3913f',wall:'#ffc77c',floor:'#c78969',code:'A–101',beats:['현관에서 상자 받기','계단 두 층 오르기','문 앞 인계 확인'],choice:['짐을 들기 전 고정할 곳은?',['카트 고정끈','공동현관 문손잡이','빈 상자 위'],0,'카트의 고정끈을 채워야 생수가 굴러가지 않아요.']},
  {tag:'냉장 인계',time:'약 20~40초',rate:1.17,accent:'#52b3bb',wall:'#95e0eb',floor:'#7293b4',code:'B–102',beats:['보냉함 온도 확인','지정 칸에 넣기','보관함 닫고 인계 확인'],choice:['송장에 🔹 냉장 표시가 있어요. 어디로 갈까요?',['일반 보관함','지정 냉장 무인함','경비실 선반'],1,'냉장 표시가 붙은 상자는 지정 냉장 칸으로 가요.']},
  {tag:'송장 대조',time:'약 25~45초',rate:1.22,accent:'#b785dc',wall:'#dabcff',floor:'#9182bb',code:'C–103',beats:['송장을 스캔하기','수취인 이름 대조','유리컵 직접 건네기'],choice:['유리컵 송장은 103동 · 804호. 어느 곳이 맞을까요?',['108동 · 804호','103동 · 840호','103동 · 804호'],2,'동과 호수가 모두 같은 송장을 골라야 해요.']},
  {tag:'이야기 특송',time:'약 20~35초',rate:1,accent:'#ed9ebe',wall:'#ffcbe1',floor:'#ab809d',code:'STORY',beats:['꽃다발 모양 확인','골목집 현관 도착','손님에게 꽃다발 전달'],choice:null}
];
var RT_GEAR=[
  {ic:'🛒',n:'핸드카트',d:'생수같이 무거운 짐 직접 배송에 유리'},
  {ic:'📟',n:'스캐너',d:'유리컵처럼 송장 확인이 필요한 배송에 유리'},
  {ic:'🧊',n:'보냉함',d:'냉장 물품을 맡기거나 재확인할 때 유리'}
];
var RT_CSS='.zn-mbox{max-height:100%;overflow:auto}.rt-map-wrap{padding:0 9px 2px}.zn-map .zn-x{min-width:44px;min-height:44px} .rt-veil{position:absolute;inset:0;z-index:58;display:flex;align-items:flex-end;justify-content:center;padding:calc(env(safe-area-inset-top,0px) + 8px) 7px calc(env(safe-area-inset-bottom,0px) + 7px);background:#0a1021c7;box-sizing:border-box}.rt-board{width:100%;max-width:520px;max-height:100%;box-sizing:border-box;overflow:auto;overscroll-behavior:contain;padding:13px;border:2px solid #e1cba7;border-radius:20px;background:#141f2e;color:#fdf1d7;box-shadow:0 15px 45px #0008;font:inherit}.rt-board:focus{outline:none}.rt-board h2{margin:3px 0 6px;font-size:21px;letter-spacing:-.04em}.rt-board p{margin:6px 0 10px;font-size:13px;line-height:1.47}.rt-board .rt-sub{font-size:11px;color:#aaceec;font-weight:800;letter-spacing:.02em}.rt-head{display:flex;justify-content:space-between;gap:6px;align-items:flex-start}.rt-head .rt-btn{flex:none;width:auto}.rt-btn{box-sizing:border-box;padding:8px;min-height:44px;width:100%;background:#25384a;border:1px solid #718891;color:#fff6e6;border-radius:11px;text-align:left;font:inherit;font-size:13px;font-weight:800;margin:0;line-height:1.23}.rt-btn small{display:block;font-weight:600;color:#d0dfec;margin-top:3px;font-size:11px}.rt-btn:focus-visible{outline:2px solid #ffdc78;outline-offset:2px}.rt-btn.hit{background:#ffdc78;border-color:#ffe9a8;color:#262215}.rt-btn.hit small{color:#4b4027}.rt-btn:disabled{opacity:.55}.rt-actions{display:grid;gap:6px;margin-top:7px}.rt-chip{padding:3px 6px;display:inline-block;color:#f8e0a4;background:#364258;border-radius:8px;font-size:11px}.rt-steps{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin:4px 0 10px}.rt-steps span{font-size:11px;text-align:center;line-height:24px;border-radius:9px;background:#243344;color:#c0c9db}.rt-steps .on{background:#fada78;color:#302819;font-weight:800}.rt-note{background:#233549;border-radius:10px;padding:8px}.rt-list{padding-left:18px;font-size:13px;line-height:1.5}.rt-map-btn{width:100%;min-height:44px;display:block;text-align:left;border:2px solid #563f2b;background:#ffe191;color:#392e24;border-radius:10px;padding:6px 10px;margin:4px 0;font:inherit;font-weight:900;font-size:13px}.rt-map-btn:focus-visible{outline:2px solid #2b5b8a;outline-offset:1px}';
var RT_DETAIL_CSS="\n.cg .cg-dispatch-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px;align-items:stretch}\n.cg #cgDispatch{appearance:none;cursor:pointer;min-height:44px;min-width:70px;padding:5px 9px;border:1px solid #bc7e25;border-radius:10px;background:linear-gradient(#fff1bb,#ffce71);box-shadow:inset 0 -2px 0 #be802d45;color:#392819;font:inherit;font-size:12px;font-weight:900}\n.cg #cgDispatch:focus-visible,.cg .rt-board button:focus-visible{outline:2px solid #ab5c19;outline-offset:2px}\n.cg .cg-pc-count{font-variant-numeric:tabular-nums;margin-left:3px;padding:1px 5px;border-radius:8px;background:#fff0b5;color:#332421}\n.cg .cg-pcb i{transition:transform .14s ease-out}\n.cg .cg-ship-mark{position:absolute;z-index:4;pointer-events:none;font-size:39px;line-height:0;animation:cgShipArc .48s cubic-bezier(.26,.62,.35,1) both}\n.cg .cg-ship-stamp{position:absolute;z-index:5;pointer-events:none;white-space:nowrap;font-size:9px;font-weight:950;letter-spacing:.03em;color:#11422c;background:#ddffda;border:1px solid #3b804b;border-radius:6px;padding:3px 5px;animation:cgShipStamp .68s ease-out both}\n@keyframes cgShipArc{0%{opacity:1;transform:translate(-50%,-50%) scale(.9)}44%{opacity:1;transform:translate(calc(var(--ship-dx)*.56 - 50%),calc(-50% - 25px)) rotate(6deg) scale(.87)}88%,100%{opacity:0;transform:translate(calc(var(--ship-dx) - 50%),-43%) rotate(13deg) scale(.38)}}\n@keyframes cgShipStamp{0%,54%{opacity:0;transform:translate(-50%,-35%) rotate(-9deg) scale(1.18)}65%,88%{opacity:1;transform:translate(-50%,-50%) rotate(-9deg) scale(1)}100%{opacity:0;transform:translate(-50%,-63%) rotate(-9deg) scale(.95)}}\n.cg .rt-veil{background:#100b22b8}\n.cg .rt-board{max-width:500px;background:#fff5de;color:#32243b;border:2px solid #51374d;border-radius:19px;overscroll-behavior:contain;box-shadow:0 12px 32px #131122a3}\n.cg .rt-head .rt-sub{color:#765331}.cg .rt-head{gap:5px;margin:1px 0 9px;align-items:flex-start}\n.cg .rt-head h2{font-size:clamp(16px,5vw,23px);letter-spacing:-.05em;margin:3px 0 0;line-height:1.1}\n.cg .rt-head-actions{flex:none;display:flex;gap:4px}\n.cg .rt-head .rt-btn{min-height:44px;min-width:44px;padding:3px 5px;font-weight:850;text-align:center}\n.cg .rt-intro{display:grid;gap:3px;background:#2b2341;color:#fff2d1;border-radius:11px;padding:10px 11px;margin:0 0 7px}\n.cg .rt-intro small{color:#f4dcad;line-height:1.35}\n.cg .rt-route-grid{display:grid;gap:6px;margin-bottom:6px}\n.cg .rt-route-card{appearance:none;cursor:pointer;min-width:0;display:grid;grid-template-columns:clamp(52px,18vw,78px) minmax(0,1fr) auto;align-items:center;gap:7px;padding:5px;background:#fffdf1;border:1px solid #806478;border-left:4px solid var(--rt-accent);border-radius:10px;color:#342542;text-align:left;font:inherit;min-height:65px;transition:transform .13s ease-out}\n.cg .rt-route-card:active,.cg .rt-final-work button:active{transform:translateY(1px)}\n.cg .rt-art{height:58px;overflow:hidden;border-radius:7px;background:#ab82a0}\n.cg .rt-art svg{display:block;width:100%;height:100%}\n.cg .rt-route-card .rt-art{height:48px}\n.cg .rt-card-copy{min-width:0;display:grid;gap:1px}\n.cg .rt-card-copy small,.cg .rt-card-copy span,.cg .rt-foot{font-size:10px;color:#63485c;line-height:1.24}\n.cg .rt-card-copy b{color:#2b2341;font-size:clamp(12px,3.9vw,15px);line-height:1.18}\n.cg .rt-card-cta{padding:4px 5px;border:1px solid var(--rt-accent);border-radius:7px;color:#423045;background:#fbecd1;font-size:10px;font-weight:900}\n.cg .rt-board .rt-steps{grid-template-columns:repeat(4,minmax(0,1fr));gap:3px}\n.cg .rt-board .rt-steps span{min-width:0;padding:4px 1px;white-space:nowrap;font-size:10px}\n.cg .rt-steps .done{background:#dcebd2;color:#245334}\n.cg .rt-load-tray{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;padding:6px;background:#332a44;border-radius:10px;margin-bottom:8px}\n.cg .rt-load-tray span{display:grid;gap:2px;padding:6px 3px;min-width:0;background:#4e415c;border:1px dashed #baacbd;color:#f0e2ec;text-align:center;border-radius:5px;font-size:11px}\n.cg .rt-load-tray span.filled{background:#ffe5ab;color:#3c303b;border:1px solid #e4af62}\n.cg .rt-load-tray small{font-size:9px}\n.cg .rt-verify{padding:8px;border:1px solid #bf9c73;background:#ffedcb;border-radius:10px}\n.cg .rt-verify>p{background:#fff8e6;color:#783828;border-radius:7px;padding:6px;line-height:1.3}\n.cg .rt-progress{display:flex;gap:3px;min-height:8px;margin:3px 0}\n.cg .rt-progress i{flex:1;background:#e3d3cd;border-radius:4px}\n.cg .rt-progress i.done{background:#45a078}\n.cg .rt-final-work button{min-height:54px;font-size:15px;color:#362649}\n.cg .rt-final-work button small{line-height:1.3}\n.cg .rt-foot{margin:10px 0 5px}\n.cg .rt-receipt{border:1px solid #b38e73;border-radius:11px;background:#fffdf0;padding:10px;margin-bottom:8px;box-shadow:0 3px 0 #6e4c3321}\n.cg .rt-receipt header{display:flex;align-items:center;justify-content:space-between;gap:6px;border-bottom:1px dashed #b79377;padding-bottom:7px}\n.cg .rt-receipt header div,.cg .rt-receipt .rt-totals>div{display:grid;gap:1px}\n.cg .rt-receipt header small,.cg .rt-receipt header span,.cg .rt-receipt .rt-totals small{font-size:10px;color:#684c60}\n.cg .rt-receipt header b{font-size:16px}\n.cg .rt-receipt mark{display:grid;place-items:center;width:39px;height:39px;flex:none;border:2px solid #8b4624;border-radius:50%;background:#ffebc1;color:#8b4624;font-size:22px;font-weight:950;transform:rotate(-8deg)}\n.cg .rt-totals{display:grid;grid-template-columns:3fr 2fr;gap:8px;padding:8px 0;font-size:11px}\n.cg .rt-totals b{color:#235b4a;font-size:15px;word-break:break-word}\n.cg .rt-receipt p{margin:8px 0 0;font-size:11px;color:#684a50}\n@media(prefers-reduced-motion:reduce){.cg .cg-ship-mark,.cg .cg-ship-stamp{display:none}.cg .cg-pcb i,.cg .rt-route-card{transition:none}}\n";
function rtNorm(v){
  v=v&&typeof v==='object'?v:{};
  function int(n,max){ return Math.max(0,Math.min(max,Math.floor(fin(n,0)))); }
  function id(n,max){ return Number.isInteger(n)&&n>=0&&n<=max?n:-1; }
  var a=v.a,l=v.last,active=null,last=null;
  if(a&&id(a.i,RT_PACK.length-1)>=0&&id(a.step,3)>=0){
    var order=[];
    if(Array.isArray(a.order)) a.order.slice(0,3).forEach(function(i){ if(id(i,2)>=0&&order.indexOf(i)<0) order.push(i); });
    var equip=id(a.e,2),way=id(a.w,1),stage=int(a.step,3);
    if(equip<0) stage=0;
    else if(order.length!==3) stage=Math.min(stage,1);
    else if(way<0) stage=Math.min(stage,2);
    active={i:a.i,step:stage,e:equip,order:order,w:way,check:!!a.check,work:int(a.work,9),seed:Math.max(1,int(a.seed,Number.MAX_SAFE_INTEGER)),pet:id(a.pet,5),v:a.v===2?2:0,verified:a.verified===true};
  }
  if(l&&id(l.i,RT_PACK.length-1)>=0){
    last={i:l.i,score:int(l.score,100),pack:int(l.pack,28),door:int(l.door,20),gear:int(l.gear,10),check:int(l.check,3),reward:int(l.reward,Number.MAX_SAFE_INTEGER),pet:id(l.pet,5),record:!!l.record,stamp:!!l.stamp,base:int(l.base,Number.MAX_SAFE_INTEGER),bonus:int(l.bonus,Number.MAX_SAFE_INTEGER)};
  }
  return {a:active,last:last,best:RT_PACK.map(function(_,i){return int(v.best&&v.best[i],100); }),vis:((Number(v.vis)||0)|0)&15,
    shots:((Number(v.shots)||0)|0)&15,runs:int(v.runs,1e9),updated:int(v.updated,Number.MAX_SAFE_INTEGER)};
}
function rtRoutes(){ return S&&S.rt; }
function rtFlower(){ var p=S&&S.alley&&S.alley.harin&&S.alley.harin.p; return !!(p&&p.length&&p[0]%3===0); }
function rtFlowerDone(){return !!(S&&S.rt&&(S.rt.vis&8));}
function rtEntry(i){return i!==3||rtFlower();}
function rtToHarin(){rtClose();znGo('love');T.loSel='harin';ZN_IMPL.love.draw();znPanel(true);return alOpen('harin');}
function rtRank(n){ return n>=94?'S':n>=82?'A':n>=72?'B':'C'; }
function rtQuote(){ var c=C(); return Math.min(Number.MAX_SAFE_INTEGER,Math.floor(Math.max(15,c.cps*8,c.tap*7))); }
function rtBase(i){return Math.min(Number.MAX_SAFE_INTEGER,Math.floor(rtQuote()*RT_ROUTE[i].rate));}
function rtPay(a,score){
  var base=a.seed, bonus=a.v===2?Math.floor(base*(score>=94?.2:score>=82?.1:0)):0;
  return {base:base,bonus:Math.min(Number.MAX_SAFE_INTEGER-base,bonus)};
}
function rtCloseHUD(){
  var b=$('#cgDispatch'), r=S&&S.rt;
  if(b&&r){var t=r.a?'이어하기':'배차판';if(b.textContent!==t)b.textContent=t;}
}
function rtWork(a){
  var p=RT_PACK[a.i], n=5+(a.order[2]!==p.first?2:0)+(a.w!==p.good?2:0)-(a.e===p.gear?2:0);
  return Math.max(3,n);
}
function rtPreview(a){
  var p=RT_PACK[a.i];
  var f={pack:a.order[2]===p.first?28:12,door:a.w===p.good?20:8,gear:a.e===p.gear?10:0,check:a.check?3:0};
  f.score=39+f.pack+f.door+f.gear+f.check;
  return f;
}
function rtSave(sync){ S.rt.updated=Date.now(); rtCloseHUD(); if(sync)touch(true); else save(); }
function rtBtn(a,txt,n,cls,note){
  return '<button type="button" class="rt-btn '+(cls||'')+'" data-cg="rt'+a+'"'+(n!=null?' data-i="'+n+'"':'')+'>'+txt+(note?'<small>'+note+'</small>':'')+'</button>';
}
function rtMapCard(){
  if(!rtRoutes()) return '';
  var o=S.rt;
  return '<button type="button" class="rt-map-btn" data-cg="rtopen">🚚 오늘의 배차판 · '+(o.a?'이어서 배송':'아파트 묶음 배송')+' →</button>';
}
function rtStreet(i,step){
  var d=RT_ROUTE[i], art=[
    '<path d="M28 50h35v-8h33v-9h34v-9h34" fill="none" stroke="#ffe7ad" stroke-width="5"/><path d="M157 28V10h22v18" fill="#fff4da"/><rect x="34" y="31" width="21" height="17" rx="2" fill="#ba7839"/>',
    '<rect x="76" y="13" width="69" height="39" rx="5" fill="#d9fcff"/><path d="M99 14v37m23-37v37m-45-20h68" stroke="#568794" stroke-width="2"/><circle cx="111" cy="22" r="4" fill="#63c6ca"/><path d="M42 29v18m-9-9h18m-15-6 12 12m0-12L36 44" stroke="#edffff" stroke-width="2"/>',
    '<rect x="80" y="12" width="55" height="42" rx="5" fill="#fff2dd" transform="rotate(-7 105 32)"/><path d="M87 32v11m5-11v11m6-11v11m4-11v11m8-11v11m4-11v11m5-11v11m4-11v11" stroke="#59476a" stroke-width="2"/><path d="M64 38h88" stroke="#fa7b9e" stroke-width="2"/>',
    '<path d="M102 51l-17-32h39l-9 32z" fill="#faf0d7"/><path d="M93 25q-8-20-15-12m23 12q-6-22 8-15m-4 15q13-20 19-11" fill="none" stroke="#b16a9d" stroke-width="5"/>'
  ][i];
  return '<div class="rt-art" aria-hidden="true"><svg viewBox="0 0 200 62" preserveAspectRatio="xMidYMid slice"><path fill="'+d.wall+'" d="M0 0h200v62H0z"/><path fill="'+d.floor+'" d="M0 52h200v10H0z"/><path d="M0 52h200" stroke="#fff9e2" opacity=".75"/>'+art+'<text x="9" y="13" fill="#302540" font-size="9" font-weight="800">'+d.code+'</text></svg></div>';
}
function rtChecklist(a){
  var n=rtWork(a), d=RT_ROUTE[a.i], work=Math.min(n,a.work), left=n-work;
  var goal=work>=n-1?'완료 도장 찍기':(work===0?d.beats[0]:work<n-1&&work===1?d.beats[1]:left===2?d.beats[2]:'남은 상자 옮기기');
  if(n===3)goal=d.beats[Math.min(2,work)]+(work===2?' · 도장':'');
  return {n:n,work:work,left:left,goal:goal};
}
function rtProgressMarkup(a){
  var c=rtChecklist(a);
  return '<div class="rt-progress" data-rt-progress role="progressbar" aria-label="배송 진행" aria-valuemin="0" aria-valuemax="'+c.n+'" aria-valuenow="'+c.work+'">'+
    Array.from({length:c.n},function(_,i){return '<i'+(i<c.work?' class="done"':'')+'></i>';}).join('')+'</div>'+
    rtBtn('tap','<b data-rt-work>'+c.goal+'</b>',null,'hit','<span data-rt-count>'+c.work+'/'+c.n+' 처리 · '+c.left+'단계 남음</span>');
}
function rtPanel(){
  var o=rtRoutes(), a=o.a, r=o.last, p=a&&RT_PACK[a.i], d=a&&RT_ROUTE[a.i];
  var h='<div class="rt-head"><div><span class="rt-sub">퀵플렉스 · '+(a?d.tag:'현장 배차')+'</span><h2 tabindex="-1">'+(a?p.n:T.rtReport&&r?'배송 완료 운송장':'오늘의 배차판')+'</h2></div><div class="rt-head-actions">'+rtBtn('map','지도')+rtBtn('exit','닫기')+'</div></div>';
  if(!a){
    if(r&&T.rtReport){
      var stamp=rtRank(r.score), record=r.record?'새 개인 최고 기록':(r.stamp?'첫 배송 도장':'배송 완료');
      h+='<article class="rt-receipt"><header><div><small>인계 완료 · '+RT_ROUTE[r.i].code+'</small><b>'+RT_PACK[r.i].n+'</b><span>'+record+'</span></div><mark aria-label="'+stamp+' 등급">'+stamp+'</mark></header>'+
        '<div class="rt-totals"><div>정산금<b>+'+won(r.reward)+'</b>'+(r.bonus?'<small>등급 보너스 +'+won(r.bonus)+'</small>':'')+'</div><div>배송 점수<b>'+r.score+'점</b><small>최고 '+o.best[r.i]+'점</small></div></div>'+
        '<ul class="rt-list"><li>기본 완료 39점</li><li>적재 '+r.pack+'/28 · '+(r.pack===28?'첫 상자를 맨 위에 실었어요':'첫 상자는 마지막에 실어 보세요')+'</li><li>인계 '+r.door+'/20 · '+(r.door===20?'고객 요청과 일치했어요':'현장 안내의 인계 장소를 확인해요')+'</li><li>장비 '+r.gear+'/10 · '+(r.gear?'맞는 장비를 골랐어요':RT_GEAR[RT_PACK[r.i].gear].n+'을 시험해 보세요')+' · 현장 확인 '+r.check+'/3</li></ul><p>'+RT_PACK[r.i].end+'</p></article>';
      if(r.pet>=0)h+='<p class="rt-note">📸 짝꿍 사진 · '+PETS[r.pet].n+'<br>'+PETS[r.pet].scene+'</p>';
      h+='<div class="rt-actions rt-report-actions">'+rtBtn('start','같은 배차 다시 하기',r.i,'hit')+rtBtn('list','다른 배차 보기')+(r.i===3?rtBtn('story','하린 이야기로 돌아가기'):'')+'</div>';
    }else{
      h+=cpCallout()+'<div class="rt-intro"><b>차고에서 현관까지, 내 손으로.</b><small>장비 하나를 고르고 출발하세요. 입장료 없음 · 중간 저장</small></div><div class="rt-route-grid">';
      RT_PACK.forEach(function(pack,i){
        if(!rtEntry(i))return;
        var q=RT_ROUTE[i],b=o.best[i];
        h+='<button type="button" class="rt-route-card" data-cg="rtstart" data-i="'+i+'" style="--rt-accent:'+q.accent+'">'+
          rtStreet(i,0)+'<div class="rt-card-copy"><small>'+q.tag+' · '+q.time+'</small><b>'+pack.n+'</b><span>기본 '+won(rtBase(i))+' · '+(b?'최고 '+rtRank(b)+' '+b+'점':'첫 배송')+'</span></div><span class="rt-card-cta">출발</span></button>';
      });
      h+='</div>'+(r?'<div class="rt-actions">'+rtBtn('last','최근 운송장 다시 보기')+'</div>':'');
    }
    return h;
  }
  h+='<div class="rt-steps">'+['장비','적재','현장','인계'].map(function(n,i){return '<span'+(i===a.step?' class="on" aria-current="step"':i<a.step?' class="done"':'')+'">'+(i<a.step?'✓':i+1)+' '+n+'</span>';}).join('')+'</div>'+
    (a.step<=2?rtStreet(a.i,a.step):'');
  if(a.step===0){
    h+='<p class="rt-note">'+p.sub+'<br><b>기본 정산 '+won(a.seed)+'</b>'+(a.v===2?' · S등급 +20%, A등급 +10%':'')+'</p><p>대여 장비 하나를 골라요.</p><div class="rt-actions">';
    RT_GEAR.forEach(function(x,i){h+=rtBtn('gear',x.ic+' '+x.n,i,'',x.d);});
    h+='</div>';
  }else if(a.step===1){
    h+='<p class="rt-note"><b>첫 전달: '+p.cargo[p.first]+'</b><br>트럭 문 쪽에 마지막으로 실은 상자부터 꺼내요.</p>'+
      '<div class="rt-load-tray" aria-label="트럭 적재 순서">'+[0,1,2].map(function(i){return '<span class="'+(a.order[i]!=null?'filled':'')+'"><small>'+(i===2?'문 쪽':(i+1)+'번')+'</small><b>'+(a.order[i]!=null?p.cargo[a.order[i]]:'빈칸')+'</b></span>';}).join('')+'</div><div class="rt-actions">';
    p.cargo.forEach(function(n,i){if(a.order.indexOf(i)<0)h+=rtBtn('load','📦 '+n,i);});
    if(a.order.length)h+=rtBtn('undo','마지막 상자 빼기');
    if(a.order.length===3)h+=rtBtn('arrive','아파트 도착',null,'hit',a.order[2]===p.first?'첫 상자를 바로 꺼낼 수 있어요':'지금 순서를 고쳐도 돼요');
    h+='</div>';
  }else if(a.step===2){
    h+='<p class="rt-note">'+(a.order[2]===p.first?'첫 상자가 문 쪽에 있어 바로 꺼냈어요.':'첫 상자가 안쪽에 있어 작업이 두 번 늘었어요.')+'</p><div class="rt-actions">';
    if(a.check)h+='<p class="rt-note">🛎️ '+p.rule+'</p>';
    else h+=rtBtn('check','현장 안내 확인',null,'hit','고객이 요청한 인계 장소를 알아봐요');
    h+=rtBtn('way','🚪 직접 전달',0)+rtBtn('way','📥 보관함으로',1)+'</div>';
  }else{
    h+='<p class="rt-note"><b>'+p.cargo[p.first]+'부터 배송</b><br>'+(a.w===p.good?'인계 방법이 맞아요.':'인계 요청이 맞지 않아 재방문 단계를 처리해요.')+'</p>';
    if(a.v===2&&d.choice&&!a.verified){
      h+='<div class="rt-verify"><b>'+d.choice[0]+'</b>'+(T.rtCheckNote?'<p role="status">'+d.choice[3]+'</p>':'')+'<div class="rt-actions">'+d.choice[1].map(function(k,i){return rtBtn('verify',k,i);}).join('')+'</div></div>';
    }else h+='<div class="rt-actions rt-final-work">'+rtProgressMarkup(a)+'</div>';
  }
  return h+'<footer class="rt-foot">닫아도 여기서 이어져요.</footer>'+(T.rtAbandon?'<div class="rt-actions"><p>지금 배차만 포기할까요? 지난 기록은 그대로예요.</p>'+rtBtn('drop','현재 배차 포기')+rtBtn('keep','계속 배송')+'</div>':'<div class="rt-actions">'+rtBtn('abandon','다른 배차로 바꾸기')+'</div>');
}
function rtUpdateWork(a){
  var root=$('#cgRoute'),c=rtChecklist(a),p=root&&root.querySelector('[data-rt-progress]');
  if(!p){rtDraw(false);return;}
  p.setAttribute('aria-valuenow',c.work);
  p.querySelectorAll('i').forEach(function(el,i){el.classList.toggle('done',i<c.work);});
  root.querySelector('[data-rt-work]').textContent=c.goal;
  root.querySelector('[data-rt-count]').textContent=c.work+'/'+c.n+' 처리 · '+c.left+'단계 남음';
}
function rtDraw(focus){
  var w=$('#cgRoute'), pane=w&&w.querySelector('.rt-board'); if(!pane) return;
  var move=focus!==false,y=pane.scrollTop;
  pane.innerHTML=rtPanel();
  if(move){pane.scrollTop=0;var hd=pane.querySelector('h2');if(hd) hd.focus({preventScroll:true});}
  else { pane.scrollTop=y; var b=pane.querySelector('[data-cg="rttap"]');if(b) b.focus({preventScroll:true}); }
}
function rtClose(){
  var w=$('#cgRoute');if(w){w.remove();T.rtReport=false;}
}
function rtOpen(){
  if(!rtRoutes())return false;
  var old=$('#cgZnMap');if(old)old.remove();
  if(T.zn) znClose();
  var w=$('#cgRoute');
  if(!w){
    w=document.createElement('div');w.className='rt-veil';w.id='cgRoute';
    w.innerHTML='<section class="rt-board" role="dialog" aria-modal="true" aria-label="아파트 배차판" tabindex="-1"></section>';
    w.addEventListener('keydown',function(e){
      if(e.key==='Escape'){e.preventDefault();rtAct('rtexit');return;}
      if(e.key!=='Tab')return;
      var b=w.querySelectorAll('button:not([disabled])'),a=document.activeElement;
      if(e.shiftKey&&(a===b[0]||a===w.querySelector('h2'))){e.preventDefault();b[b.length-1].focus();}
      else if(!e.shiftKey&&a===b[b.length-1]){e.preventDefault();b[0].focus();}
    });
    ROOT.appendChild(w);
  }
  T.rtReport=false;T.rtAbandon=false;T.rtCheckNote=false;rtDraw();return true;
}
function rtFinish(a){
  var o=S.rt,p=RT_PACK[a.i], f=rtPreview(a), prior=o.best[a.i], bit=1<<a.i;
  var pay=rtPay(a,f.score),first=!(o.vis&bit), pet=p.pet.indexOf(a.pet)>=0?a.pet:-1;
  o.vis|=bit; if(pet>=0)o.shots|=bit;
  o.best[a.i]=Math.max(prior,f.score);o.runs++;
  o.last={i:a.i,score:f.score,pack:f.pack,door:f.door,gear:f.gear,check:f.check,stamp:first,record:f.score>prior,reward:pay.base+pay.bonus,base:pay.base,bonus:pay.bonus,pet:pet};
  o.a=null;T.rtReport=true;
  earn(o.last.reward);rtSave(true);paintTop(true);sDeliveryScan(true);rtDraw();
}
function rtAct(action,raw){
  if(action==='rtopen')return rtOpen();
  var o=rtRoutes(), a=o&&o.a,i=raw==null?-1:Number(raw);
  if(!o||!$('#cgRoute'))return false;
  if(action==='rtexit'){if(a)rtSave(true);rtClose();var b=$('#cgDispatch');if(b)b.focus({preventScroll:true});return true;}
  if(action==='rtmap'){ if(a)rtSave(true); rtClose();znMap();return true;}
  if(action==='rtstory'&&!a&&rtFlower())return rtToHarin();
  if(action==='rtlist'||action==='rtlast'){if(a||(!o.last&&action==='rtlast'))return false;T.rtReport=action==='rtlast';rtDraw();return true;}
  var valid=Number.isInteger(i)&&i>=0&&i<=2;
  if(action==='rtstart'&&Number.isInteger(i)&&i>=0&&i<RT_PACK.length&&rtEntry(i)&&!a){ o.a={i:i,step:0,e:-1,order:[],w:-1,check:false,work:0,seed:rtBase(i),pet:S.pet.on,v:2,verified:false};T.rtReport=false;T.rtCheckNote=false; }
  else if(!a)return false;
  else if(action==='rtabandon'||action==='rtkeep'){T.rtAbandon=action==='rtabandon';rtDraw();return true;}
  else if(action==='rtdrop'&&T.rtAbandon){o.a=null;T.rtAbandon=false;rtSave(true);rtDraw();return true;}
  else if(action==='rtgear'&&a.step===0&&valid){a.e=i;a.step=1;}
  else if(action==='rtload'&&a.step===1&&valid&&a.order.indexOf(i)<0){a.order.push(i);}
  else if(action==='rtundo'&&a.step===1&&a.order.length){a.order.pop();}
  else if(action==='rtarrive'&&a.step===1&&a.order.length===3){a.step=2;}
  else if(action==='rtcheck'&&a.step===2){a.check=true;}
  else if(action==='rtway'&&a.step===2&&valid&&i<=1){a.w=i;a.step=3;}
  else if(action==='rtverify'&&a.step===3&&a.v===2&&!a.verified&&RT_ROUTE[a.i].choice&&valid){
    if(i!==RT_ROUTE[a.i].choice[2]){T.rtCheckNote=true;rtDraw(false);return true;}
    a.verified=true;T.rtCheckNote=false;sDeliveryScan(false);rtSave(false);rtDraw();return true;
  }
  else if(action==='rttap'&&a.step===3&&(a.v!==2||a.verified||!RT_ROUTE[a.i].choice)){
    a.work++;
    if(a.work>=rtWork(a)){rtFinish(a);return true;}
    sDeliveryScan(false);rtSave();rtUpdateWork(a);return true;
  }else return false;
  T.rtAbandon=false;sClick();rtSave(action==='rtstart');rtDraw();return true;
}

var CAMP_CSS="\n.cg .cp-entry{appearance:none;width:100%;display:grid;grid-template-columns:37px minmax(0,1fr) 12px;align-items:center;gap:8px;min-height:64px;padding:6px 9px;margin:0 0 8px;border:1px solid #ba9160;border-radius:11px;background:linear-gradient(110deg,#261f38,#3b303a);color:#fff1cd;font:inherit;text-align:left;cursor:pointer}\n.cg .cp-entry span:nth-child(2){min-width:0;display:grid;gap:1px}\n.cg .cp-emblem{border:1px solid #e7be77;color:#ffda91;display:grid;place-items:center;width:34px;height:34px;border-radius:8px;font:bold 22px system-ui;background:#342c44}\n.cg .cp-entry small,.cg .cp-entry em{font-style:normal;color:#f2d7aa;font-size:10px;line-height:1.3}\n.cg .cp-entry i{font-size:20px;color:#ffda91;font-style:normal}\n.cg .cp-board{background:#ffefcf}\n.cg .cp-kicker{font-size:10px;font-weight:850;letter-spacing:.02em;color:#6b4b48}\n.cg .cp-art{height:94px;position:relative;border-radius:9px;overflow:hidden;margin:0 0 8px;background:#241f37}\n.cg .cp-art svg{display:block;width:100%;height:100%}\n.cg .cp-art span{position:absolute;left:8px;top:7px;border:1px solid var(--cp-accent);border-radius:5px;padding:2px 5px;background:#262137;color:#fff1cf;font-size:10px;font-weight:800}\n.cg .cp-story,.cg .cp-prep,.cg .cp-talk{padding:9px 10px;margin:0 0 8px;border:1px solid #d6b899;border-radius:9px;background:#fffaf0;display:grid;gap:5px}\n.cg .cp-story p,.cg .cp-talk p,.cg .cp-hint,.cg .cp-confirm{margin:0;font-size:13px;line-height:1.5;color:#43314a;overflow-wrap:anywhere}\n.cg .cp-story small,.cg .cp-prep small,.cg .cp-talk small,.cg .cp-footer,.cg .cp-contracts small,.cg .cp-contracts span{font-size:10px;color:#714d55;line-height:1.35}\n.cg .cp-talk{border-left:3px solid #7c637f;margin-inline:0;background:#f5e9ef}\n.cg .cp-talk small{font-weight:900}\n.cg .cp-mile{display:grid;grid-template-columns:repeat(6,1fr);gap:4px}\n.cg .cp-mile i{display:grid;place-items:center;min-height:20px;border-radius:4px;font-size:10px;font-style:normal;background:#eee0d4;color:#684754}\n.cg .cp-mile i.done{background:#d9ead0;color:#235940;font-weight:900}\n.cg .cp-contracts button{display:grid;gap:2px}\n.cg .cp-contracts button:not(.hit) small,.cg .cp-contracts button:not(.hit) span{color:#ffebcd}\n.cg .cp-locked{display:flex;justify-content:space-between;align-items:center;gap:4px;padding:6px 8px;font-size:11px;color:#5f485e;background:#f0e1cc;border:1px dashed #b8a0a4;border-radius:7px}\n.cg .cp-buttons{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}\n.cg .cp-buttons .rt-btn{min-height:44px;padding:4px 2px;text-align:center;font-size:11px;min-width:0}\n.cg .cp-board .cp-support .rt-btn:not(.hit) small{color:#f9e6ca}\n.cg .cp-board button:disabled{opacity:.59;cursor:default}\n.cg .cp-trip{display:flex;justify-content:space-between;gap:5px;margin-bottom:8px;padding:7px 8px;border-radius:7px;color:#fff4d3;background:#302940;font-size:11px;font-weight:800}\n.cg .cp-board .cp-stops button b,.cg .cp-board .cp-choices button{font-size:13px}\n.cg .cp-board .cp-choices button{min-height:45px;line-height:1.3}\n.cg .cp-question{display:block;margin:8px 0 4px}\n.cg .cp-board .cp-hint,.cg .cp-board .cp-confirm,.cg .cp-reopened{margin:0 0 7px;border-radius:7px;padding:6px 8px;background:#ffe3b7;color:#634025;font-size:12px;line-height:1.4}\n.cg .cp-board .cp-confirm,.cg .cp-reopened{background:#dcecd5;color:#19513e}\n.cg .cp-receipt .cp-metrics{display:grid;grid-template-columns:1fr 1fr;padding:8px 0 0;font-size:11px;color:#564150}\n.cg .cp-metrics b{display:block;color:#265946;font-size:17px;overflow-wrap:anywhere}\n.cg .cp-door{margin:3px auto 7px;width:55px;height:66px;border:3px solid #513c58;border-radius:9px 9px 3px 3px;background:linear-gradient(90deg,#8d6470,#b87e73);display:flex;align-items:center;justify-content:flex-end;padding-right:8px;box-shadow:0 -4px 19px #faca846b}.cg .cp-door i{width:7px;height:7px;border-radius:50%;background:#ffe3a6;border:1px solid #5b3d51}.cg .cp-footer{margin:8px 0}\n.cg .cg-camp-sign{position:absolute;left:9%;bottom:24px;z-index:2;pointer-events:none;transform:rotate(-3deg);background:#332947;color:#ffe6a4;border:1px solid #e8be70;box-shadow:0 2px 0 #1c152d;border-radius:5px;padding:3px 5px;font-size:9px;font-weight:950;white-space:nowrap}\n.cg .cg-camp-sign[hidden]{display:none!important}\n.cg.imm .cg-camp-sign{bottom:calc(var(--hb,170px) + 35px)}\n";

var CAMP_JOBS=[
 {
  "title": "반품 롤테이너의 0번 송장",
  "loc": "새벽 차고 · 101동 계단",
  "tone": "amber",
  "focus": "짐 분리와 적재",
  "lead": "새벽 4시 12분. 반품 롤테이너 바닥에서 날짜가 20년 전인 운송장이 나왔다. 수취인은 박 반장. 배차 지도에는 없는 0번 노선이었다.",
  "brief": [
   "수습 기사",
   "반장님 이름인데요. 반품 찍기 전에 한 바퀴만 돌아볼게요."
  ],
  "end": [
   "박 반장",
   "이 글씨는 내 거야. 101동 경비실로 가 봐. 아직 서랍에 옛날 일지가 있을 거다."
  ],
  "tail": "발견한 단서 · 0번 송장",
  "stops": [
   [
    "A",
    "차고 반품대",
    "롤테이너 아래 젖은 종이에서 0번과 박 반장 이름만 남았어요.",
    [
     "내용을 따로 기록한다",
     "일반 반품 더미에 넣는다",
     "빈 송장으로 폐기한다"
    ],
    0,
    1,
    "바코드는 지워졌지만 이름과 번호를 옮겨 적으면 경비 일지와 대조할 수 있어요.",
    "0번 송장을 봉투에 보관했어요."
   ],
   [
    "B",
    "101동 계단실",
    "엘리베이터 점검 중이에요. 생수와 서류 상자를 함께 싣고 왔어요.",
    [
     "높게 쌓아 한 번에 든다",
     "생수부터 나눠 옮기고 서류는 분리한다",
     "생수를 계단 중간에 쌓아 둔다"
    ],
    1,
    0,
    "무거운 짐을 나누고, 젖으면 안 되는 서류를 따로 두면 다시 옮길 일이 없어요.",
    "생수를 문 앞까지 안전하게 넘겼어요."
   ],
   [
    "C",
    "경비실 야간 창구",
    "작은 나무 서랍에 0번 노선 기사가 남긴 메모가 있어요. 경비원이 수령 여부를 물어요.",
    [
     "고객이 받기 전에 완료 처리한다",
     "다음 근무자에게 말만 남긴다",
     "받는 사람과 확인하고 일지 사본을 챙긴다"
    ],
    2,
    1,
    "완료는 받을 사람이 확인한 뒤에 남겨요.",
    "일지에 102동 냉장 건과 05:58이 적혀 있었어요."
   ]
  ]
 },
 {
  "title": "냉장고의 05:58",
  "loc": "102동 · 지정 냉장함",
  "tone": "mint",
  "focus": "냉장 우선순위",
  "priority": 1,
  "lead": "05:58에 도착했어야 할 상자가 뒤늦게 반송됐다는 일지. 같은 집에서 오늘도 우유를 주문했다. 현관 메모엔 ‘아침 전에’ 네 글자만 남아 있다.",
  "brief": [
   "102동 고객",
   "우유는 그냥 오늘 먹을 거예요. 할머니는 예전엔 새벽 택배를 기다리셨죠."
  ],
  "end": [
   "민지",
   "일지엔 ‘완료’, 냉장함엔 기록 없음. 시각이 틀린 게 아니라 받는 사람이 없었던 거예요."
  ],
  "tail": "발견한 단서 · 05:58 냉장함 기록",
  "stops": [
   [
    "A",
    "102동 일반 보관함",
    "먼저 도착한 책 상자가 있어요. 우유도 같은 동이라 한 번에 넣으면 빠를 것 같아요.",
    [
     "우유와 책을 일반함에 넣는다",
     "우유만 따로 가져간다",
     "두 상자를 보관함 옆에 둔다"
    ],
    1,
    2,
    "냉장 표시가 붙은 상자는 일반함과 분리해요.",
    "책은 일반 보관함 기록에, 우유는 냉장 인계표에 남겼어요."
   ],
   [
    "B",
    "지정 냉장함",
    "파란 송장의 번호는 B-02예요. 옆에 불이 들어온 B-20도 있어요.",
    [
     "B-20",
     "일반 02",
     "파란 냉장 B-02"
    ],
    2,
    2,
    "같은 숫자가 있어도 차례와 냉장 표시까지 확인해요.",
    "우유가 지정 칸에 들어가고 실제 인계 시각이 찍혔어요."
   ],
   [
    "C",
    "102동 수취인 현관",
    "지난 일지를 누가 남겼는지 묻자 고객이 옛날 택배 문자를 보여줘요.",
    [
     "고객과 오늘 인계 기록을 확인한다",
     "옛날 기록을 오늘 받은 걸로 바꾼다",
     "내용을 보지 않고 돌아간다"
    ],
    0,
    1,
    "오늘 건은 오늘대로 남겨야 예전 기록과의 차이가 보여요.",
    "‘배송 완료’ 문자 아래 배달원이 지나간 시각이 달랐어요."
   ]
  ]
 },
 {
  "title": "103동이냐 108동이냐",
  "loc": "푸른마을 · 유리컵 회수",
  "tone": "violet",
  "focus": "송장과 실제 주소 대조",
  "lead": "두 동의 현관 타일과 호수가 똑같다. 유리컵 상자 하나가 엉뚱한 동으로 갔다. 그 문 앞에 오래된 0번 노선 스티커가 붙어 있다.",
  "brief": [
   "민지",
   "동 번호만 맞추고 끝내지 마요. 동이랑 호수, 고객 메모까지 한 줄이에요."
  ],
  "end": [
   "103동 고객",
   "그 집이 0번 노선 마지막 집이었어요. 멀어서 뺀 게 아니라 지도에서 사라졌죠."
  ],
  "tail": "발견한 단서 · 옛 구역 스티커",
  "stops": [
   [
    "A",
    "103동 분류 테이블",
    "유리컵 송장은 ‘103동 804호 / 직접 수령’이에요. 같은 804호 상자가 둘이에요.",
    [
     "108동 804호 문앞",
     "103동 840호 직접 수령",
     "103동 804호 직접 수령"
    ],
    2,
    1,
    "동·호수·수령 방법이 전부 같은 걸 고르세요.",
    "정확한 상자에 재인계 표식을 달았어요."
   ],
   [
    "B",
    "108동 804호",
    "원래 상자가 현관에 남아 있어요. 이 집의 수취인도 같은 성씨예요.",
    [
     "기존 오배송 기록을 취소하고 상자를 회수한다",
     "성씨가 같으니 두고 간다",
     "두 집 모두 완료로 올린다"
    ],
    0,
    1,
    "성씨가 같아도 주소가 다르면 다른 고객이에요.",
    "잘못 붙은 인계 기록을 닫고 유리컵을 회수했어요."
   ],
   [
    "C",
    "103동 804호",
    "고객이 집에 있다고 답했어요. 유리컵 손잡이 쪽이 눌린 흔적이 있어요.",
    [
     "문 앞에 놓고 사진만 남긴다",
     "상태를 고객과 함께 확인한 뒤 건넨다",
     "보관함에 넣고 퇴근한다"
    ],
    1,
    0,
    "파손 우려가 있는 건 직접 상태를 보여주고 합의한 방식으로 넘겨요.",
    "유리컵은 무사했어요. 고객이 폐쇄된 뒷골목을 가리켰어요."
   ]
  ],
  "must": true
 },
 {
  "title": "우산 아래 공동현관",
  "loc": "서문 골목 · 빗길 인계",
  "tone": "mint",
  "focus": "우천 우회와 두 팀의 협업",
  "priority": 0,
  "lead": "빗물이 불어나 차가 못 들어가는 골목. 길게 돌아가면 마지막 집을 놓친다. 민지는 차에 남아 연락을 받고, 기사는 앞으로 나선다.",
  "brief": [
   "민지",
   "내가 경비실에 연락할게요. 서문이 열리면 상자는 안 젖게 나눠서 와요."
  ],
  "end": [
   "경비원",
   "예전에는 서문으로 다들 다녔어. 비가 오면 반장이 직접 열쇠를 들고 내려왔지."
  ],
  "tail": "발견한 단서 · 서문 공동현관 열쇠",
  "stops": [
   [
    "A",
    "시장 입구 빗물 구간",
    "우비 상자와 종이 문구 상자가 있어요. 낮은 길은 물이 차고 위쪽 길은 돌아가요.",
    [
     "위쪽 마른 길로 문구를 먼저 옮긴다",
     "문구를 낮은 길 바닥에 두고 간다",
     "물이 찬 길로 차량을 밀어 넣는다"
    ],
    0,
    0,
    "수침 위험이 있는 길은 우회하고 젖기 쉬운 화물부터 보호해요.",
    "문구 상자에 빗물이 닿지 않았어요."
   ],
   [
    "B",
    "서문 공동현관",
    "공동현관 비밀번호가 바뀌었어요. 마침 민지가 경비실에서 회신을 받았어요.",
    [
     "아무 세대 버튼이나 연달아 누른다",
     "경비원에게 현재 안내를 확인한다",
     "공용 출입 정보를 공개 메모에 붙인다"
    ],
    1,
    1,
    "변경된 안내는 공식 창구에서 확인해야 해요.",
    "경비원 안내로 가장 가까운 인계 지점을 찾았어요."
   ],
   [
    "C",
    "우산 수리점 앞",
    "주인이 우산 수리하다 다친 손으로 상자 받으러 나와요. 원래 인계 위치는 안쪽 선반이에요.",
    [
     "비 맞는 길가에 내려 놓는다",
     "주인에게 무거운 상자를 들게 한다",
     "부탁한 안쪽 선반까지 같이 확인한다"
    ],
    2,
    2,
    "고객이 정한 곳까지 가면 젖지도 않고 무리하게 들 필요도 없어요.",
    "우산 수리점 주인이 예전 서문 열쇠를 건넸어요."
   ]
  ]
 },
 {
  "title": "차고에 남은 일지",
  "loc": "옛 분류장 · 근무 기록",
  "tone": "amber",
  "focus": "증거 순서와 기록 정정",
  "lead": "서문 열쇠로 연 옛 차고엔 밤마다 적어 온 기사들의 일지가 그대로 있다. 박 반장이 자신이 찍은 완료 도장을 들고 기다리고 있다.",
  "brief": [
   "박 반장",
   "그날 차부터 반납하라고 해서, 받는 사람도 못 보고 완료부터 눌렀어. 그 뒤로 내가 저 골목을 못 갔다."
  ],
  "end": [
   "수습 기사",
   "반장님 이름 지우러 온 게 아니에요. 이번에는 받을 사람한테 갈 때까지 같이 가요."
  ],
  "tail": "복구 준비 · 빈 주소 다시 등록",
  "stops": [
   [
    "A",
    "옛 차고 일지 선반",
    "일지의 완료 시각과 경비실 수취 시각이 달라요. 둘 중 하나를 지우면 깨끗해 보이지만 사실은 사라져요.",
    [
     "완료 숫자만 남긴다",
     "두 기록을 나란히 두고 차이를 표시한다",
     "불일치 페이지를 버린다"
    ],
    1,
    1,
    "기록의 차이를 남겨야 어디에서 인계가 끊겼는지 알 수 있어요.",
    "원본을 그대로 보존하고 차이를 정리했어요."
   ],
   [
    "B",
    "분류장 오래된 서랍",
    "발송처는 ‘우리 동네 책방’. 반송 상자에는 ‘서문 뒤쪽 작은 문’이라고 손으로 쓰여 있어요.",
    [
     "현재 지도에 없으니 반송",
     "첫 동 번호로 임의 배송",
     "책방 기록과 서문 지도를 대조"
    ],
    2,
    1,
    "현재 코드가 없을 땐 옛 주소와 도착 지점을 함께 맞춰 봐요.",
    "빠졌던 골목이 실제 주소와 이어졌어요."
   ],
   [
    "C",
    "박 반장의 작업대",
    "어떤 방식으로 새 노선을 열지 적는 칸이 있어요.",
    [
     "받는 사람 확인 후 완료를 원칙으로 남긴다",
     "일단 완료 숫자부터 맞춘다",
     "주소가 어려운 집을 제외한다"
    ],
    0,
    0,
    "처음의 문제를 반복하지 않으려면 완료 기준부터 바꿔야 해요.",
    "차고 벽에 ‘확인하고, 끝낸다’가 붙었어요."
   ]
  ],
  "must": true
 },
 {
  "title": "새벽 6시, 마지막 문",
  "loc": "0번 노선 · 서문 골목",
  "tone": "violet",
  "focus": "팀 합류와 첫 노선 재개통",
  "lead": "새벽 5시 47분. 0번 노선의 비어 있던 세 주소가 다시 잡혔다. 마지막 상자는 책방에서 보낸 작은 수첩. 오늘은 박 반장이 조수석에 탄다.",
  "brief": [
   "박 반장",
   "예전엔 내가 앞에서 재촉했지. 이번엔 네가 순서를 잡아. 나는 문을 열어 줄게."
  ],
  "end": [
   "서문 골목 고객",
   "이제 새벽 배달차 소리가 다시 들리겠네요. 다음부터는 우리 집도 지도에 있는 거죠?"
  ],
  "tail": "재개통 완료 · 0번 노선",
  "stops": [
   [
    "A",
    "서문 경비실",
    "노선이 열린 걸 확인하려면 옛 열쇠와 새 구역 번호를 맞춰야 해요.",
    [
     "예전 번호만 적고 떠난다",
     "새 번호만 먼저 완료한다",
     "열쇠 인계 기록과 새 구역 번호를 함께 남긴다"
    ],
    2,
    1,
    "예전 노선이 새 주소에 어떻게 이어지는지 기록해야 다음 기사도 찾아와요.",
    "서문 경비실에 새 노선표가 붙었어요."
   ],
   [
    "B",
    "비어 있던 첫 주소",
    "두 집의 상자가 남았어요. 민지가 가까운 집 인계를 맡겠다고 해요.",
    [
     "민지에게 가까운 집을 맡기고 나는 마지막 집으로 간다",
     "둘 다 혼자 가면서 완료부터 찍는다",
     "쉬운 집만 처리하고 끝낸다"
    ],
    0,
    0,
    "동료에게 가까운 인계를 맡기면 마지막 집도 지키고 빠진 집도 없어요.",
    "민지에게서 ‘인계 확인’ 회신이 도착했어요."
   ],
   [
    "C",
    "책방 수첩의 마지막 문",
    "초인종 아래 손글씨가 적혀 있어요. ‘초인종 대신 세 번 두드려 주세요.’ 박 반장이 잠깐 숨을 고른다.",
    [
     "초인종부터 누른다",
     "박 반장과 함께 세 번 두드리고 직접 건넨다",
     "문 앞에 놓고 바로 완료한다"
    ],
    1,
    2,
    "처음 못 만났던 그 집이에요. 요청한 방식으로 만나고, 받는 걸 확인해요.",
    "박 반장이 수첩을 두 손으로 건넸어요. 이번엔 받고 난 뒤에 도장을 찍었어요."
   ]
  ],
  "must": true
 }
];
var CAMP_PARTNERS=[
 {n:'혼자 운행',d:'원하는 순서로 직접 처리. 별도 지원은 없어요.'},
 {n:'민지 · 분류 지원',d:'스캐너 작업 한 곳을 도와요.'},
 {n:'경비실 · 현장 지원',d:'운반 작업 한 곳을 도와요.'}
];
var CAMP_PAPERS=[
 ['자료 대조표','실물 번호와 확인한 출처 기록','확인하지 않은 예상 번호만 기록','기록 없이 다음 주소로 이동'],
 ['냉장 인계표','실제로 넘긴 위치와 인계 시각 기록','예상 도착 시각을 인계 시각으로 기록','보관함 번호만 외우고 돌아가기'],
 ['오배송 정정표','원래 주소와 실제 인계 장소를 함께 기록','기존 주소를 덮어쓰고 원본 삭제','잘못 받은 사람도 완료로 표시'],
 ['우천 인계표','우회 경로와 안전하게 인계한 위치 기록','지나가지 않은 지름길로 기록','날씨만 써 두고 인계 기록은 생략'],
 ['기록 복원표','대조한 두 기록과 실제 확인 내역 보존','맞는 수치 하나만 남기고 이전 내역 삭제','추측한 한 줄로 일지 교체'],
 ['개통 운송장','수취 확인 후 실제 인계 장소에 도장','문 열기 전에 완료 도장','첫 수취인 이름을 비워 두고 마감']
];
function cpNorm(v){
  v=v&&typeof v==='object'?v:{};
  function n(k,m){return Math.min(m,Math.max(0,Math.floor(fin(k,0))));}
  var done=n(v.done,CAMP_JOBS.length), a=v.a,r=null,last=null;
  if(a&&Number.isInteger(a.i)&&a.i>=0&&a.i<CAMP_JOBS.length&&(a.i===done||a.i<done&&a.replay===true)){
    var order=Array.isArray(a.order)?a.order.filter(function(j,i,ar){return Number.isInteger(j)&&j>=0&&j<3&&ar.indexOf(j)===i;}).slice(0,3):[];
    var stage=n(a.stage,2), cur=Number.isInteger(a.cur)&&a.cur>=0&&a.cur<3&&order.indexOf(a.cur)<0?a.cur:-1;
    if(stage===2&&order.length!==3)stage=1;
    if(stage===0){order=[];cur=-1;}
    r={i:a.i,stage:stage,g:n(a.g,2),mate:n(a.mate,2),order:order,cur:cur,solved:cur>=0&&a.solved===true,
      misses:[0,1,2].map(function(k){return n(a.misses&&a.misses[k],12);}),
      papers:[0,1,2].map(function(k){return n(a.papers&&a.papers[k],12);}),
      base:n(a.base,Number.MAX_SAFE_INTEGER),rb:n(a.rb,1e9),knocks:n(a.knocks,3),replay:a.i<done};
  }
  var q=v.last;
  if(q&&Number.isInteger(q.i)&&q.i>=0&&q.i<done){
    last={i:q.i,score:n(q.score,100),job:n(q.job,60),gear:n(q.gear,15),order:n(q.order,10),docs:n(q.docs,15),cash:n(q.cash,Number.MAX_SAFE_INTEGER),replay:q.replay===true};
  }
  return {done:done,a:r,last:last,at:n(v.at,Number.MAX_SAFE_INTEGER),
    best:CAMP_JOBS.map(function(_,i){return n(v.best&&v.best[i],100);})};
}
function cpState(){return S&&S.camp;}
function cpSaved(sync){
  var o=cpState();o.at=Date.now();
  if(sync)touch(true);else save();
  cpPaint();
}
function cpPaint(){
  var o=cpState(), sign=$('#cgCampSign');if(!o||!sign)return;
  var on=o.done>=CAMP_JOBS.length;
  if(sign.hidden===on)sign.hidden=!on;
}
function cpCallout(){
  var o=cpState(),n=o?o.done:0;
  return '<button type="button" class="cp-entry" data-cg="cpopen"><span class="cp-emblem" aria-hidden="true">0</span><span><small>장기 캠페인 · 1장</small><b>마지막 노선</b><em>'+
    (n>=6?'0번 노선 재개통 · 운송장 보관함':o&&o.a?'중간 저장됨 · 이어서 운행':n+' / 6 의뢰 · 박 반장의 미배송')+'</em></span><i aria-hidden="true">›</i></button>';
}
function cpBtn(a,txt,i,c,disabled,extra){
  return '<button type="button" class="rt-btn '+(c||'')+'" data-cg="cp'+a+'"'+(i==null?'':' data-i="'+i+'"')+(disabled?' disabled':'')+(extra?' '+extra:'')+'>'+txt+'</button>';
}
function cpTalk(s){
  return '<blockquote class="cp-talk"><small>'+esc(s[0])+'</small><p>“'+esc(s[1])+'”</p></blockquote>';
}
function cpArt(j,lit){
  var tint=j.tone==='mint'?'#5abfb2':j.tone==='violet'?'#ad91df':'#f7bb70';
  return '<div class="cp-art" style="--cp-accent:'+tint+'" aria-hidden="true"><svg viewBox="0 0 320 94" preserveAspectRatio="xMidYMid slice">'+
    '<path fill="#241f37" d="M0 0h320v94H0z"/><circle cx="258" cy="27" r="14" fill="'+tint+'"/><path d="M0 49h38v-9h22v18h18V30h25v22h16V39h24v17h20V33h25v22h18V44h31v16h18V39h25v21h41v34H0z" fill="#3b3855"/>'+
    '<path d="M0 73h320v21H0z" fill="#171927"/><path d="M0 83h320" stroke="'+tint+'" stroke-width="1.5" stroke-dasharray="15 10"/><path d="M36 69h50V45H36zM82 69h27l-5-12H86" fill="'+tint+'" stroke="#1c2031" stroke-width="2"/><circle cx="52" cy="71" r="6" fill="#191b2d"/><circle cx="97" cy="71" r="6" fill="#191b2d"/>'+
    '<path d="M216 70V47h76v23" fill="#292b42" stroke="'+tint+'"/><path d="M225 52h11v9h-11zm19 0h11v9h-11zm19 0h11v9h-11z" fill="'+(lit?'#ffdc86':'#544964')+'"/><path d="M287 70V44m-9 0h18" stroke="'+tint+'" stroke-width="2"/></svg><span>'+ (lit?'0번 노선 · 개통':'0번 노선 · 조사 기록')+'</span></div>';
}
function cpPaper(a){
  var p=CAMP_PAPERS[a.i], shift=(a.i+a.cur)%3;
  return {n:p[0],correct:shift,choices:[0,1,2].map(function(i){return p[1+(i-shift+3)%3];})};
}
function cpAllowed(a,i){
  if(a.order.indexOf(i)>=0)return false;
  var j=CAMP_JOBS[a.i];
  return !j.must||i===a.order.length;
}
function cpDoor(a){return a.i===5&&a.cur===2&&a.solved;}
function cpPrepared(a){
  var j=CAMP_JOBS[a.i], score=0,used=false,r=[];
  j.stops.forEach(function(s,i){
    if(s[5]===a.g){score+=5;r[i]='준비한 '+RT_GEAR[a.g].n+'로 처리';}
    else if(!used&&((a.mate===1&&s[5]===1)||(a.mate===2&&s[5]===0))){used=true;score+=5;r[i]=CAMP_PARTNERS[a.mate].n;}
    else r[i]='기본 장비로 처리'; 
  });
  return {score:score,labels:r};
}
function cpScore(a){
  var j=CAMP_JOBS[a.i], f={job:0,gear:cpPrepared(a).score,order:j.priority==null||a.order[0]===j.priority?10:4,docs:0};
  a.order.forEach(function(i){f.job+=Math.max(10,20-a.misses[i]*5);f.docs+=Math.max(1,5-a.papers[i]*2);});
  f.score=f.job+f.gear+f.order+f.docs;return f;
}
function cpQuote(i){
  return Math.min(Math.floor(Number.MAX_SAFE_INTEGER/2),Math.floor(rtQuote()*(2.8+i*.3)));
}
function cpDraw(){
  var o=cpState(), a=o.a, view=T.cpView,w=$('#cgCampaign'), b=w&&w.querySelector('.cp-board');
  if(!b)return;
  var j=CAMP_JOBS[a?a.i:Math.min(o.done,5)], h='<header class="rt-head"><div><small class="cp-kicker">새벽 배송 기록 · 제1장</small><h2 tabindex="-1">'+(a?esc(j.title):'마지막 노선')+'</h2></div>'+cpBtn('x','닫기')+'</header>';
  if(!a&&view==='receipt'&&o.last){
    var r=o.last, m=CAMP_JOBS[r.i], medal=rtRank(r.score);
    h+=cpArt(m,o.done===6)+'<article class="rt-receipt cp-receipt"><header><div><small>'+esc(m.tail)+'</small><b>'+esc(m.title)+'</b><span>'+(r.replay?'복습 운행 · 보상 재지급 없음':'운송장에 저장 완료')+'</span></div><mark>'+medal+'</mark></header>'+
      '<div class="cp-metrics"><div>정산<b>'+(r.replay?'복습':('+'+won(r.cash)))+'</b></div><div>운행 점수<b>'+r.score+'점</b></div></div><p>현장 '+r.job+'/60 · 장비 '+r.gear+'/15 · 동선 '+r.order+'/10 · 기록 '+r.docs+'/15</p></article>'+
      cpTalk(m.end)+(o.done===6?'<p class="cp-reopened">0번 노선 재개통! 지도에 서문 복구 구간이 표시되고 메인 차고에 개통 간판이 생겼어요.</p>':'')+
      '<div class="rt-actions">'+cpBtn('list',r.replay||o.done===6?'운송장 보관함':'다음 의뢰 보기',null,'hit')+'</div>';
  }else if(!a){
    h+=cpArt(j,o.done===6)+'<div class="cp-story"><b>'+(o.done===6?'박 반장의 미배송 · 1장 완료':'박 반장의 미배송')+'</b><p>'+
      (o.done===6?'0번 노선은 지금도 운행 중이에요. 지난 의뢰를 복습해 최고 기록에 도전할 수 있어요.':'박 반장 앞으로 온 오래된 송장 한 장. 세 사람이 도착을 확인할 때까지, 이 노선은 끝난 게 아니에요.')+'</p>'+
      '<div class="cp-mile">'+CAMP_JOBS.map(function(_,i){return '<i'+(i<o.done?' class="done"':'')+'>'+(i+1)+'</i>';}).join('')+'</div><small>'+o.done+'/6 의뢰 완료 · 출석이나 입장료 없음</small></div><div class="rt-actions cp-contracts">';
    CAMP_JOBS.forEach(function(m,i){
      if(i>o.done){h+='<div class="cp-locked"><b>의뢰 '+(i+1)+'</b><small>앞 의뢰를 마치면 열려요</small></div>';return;}
      h+=cpBtn('start','<small>'+esc(m.loc)+' · '+esc(m.focus)+'</small><b>'+esc(m.title)+'</b><span>'+
        (i<o.done?'복습 · 최고 '+o.best[i]+'점':'새 의뢰 · 인계 3곳')+'</span>',i,i===o.done?'hit':'');
    });
    h+='</div>'+(o.last?'<div class="rt-actions">'+cpBtn('receipt','최근 운송장 다시 보기')+'</div>':'');
  }else if(a.stage===0){
    h+=cpArt(j,false)+'<div class="cp-story"><small>의뢰 '+(a.i+1)+' / 6 · '+esc(j.loc)+'</small><p>'+esc(j.lead)+'</p></div>'+cpTalk(j.brief)+
      '<section class="cp-prep"><b>장비 1개 대여 <small>게임 장비는 그대로예요</small></b><div class="cp-buttons">'+RT_GEAR.map(function(g,i){return cpBtn('gear',g.ic+' '+esc(g.n),i,a.g===i?'hit':'',false,'aria-pressed="'+(a.g===i)+'"');}).join('')+
      '</div><b>현장 지원 <small>준비가 부족한 운반 또는 분류 1곳을 보완</small></b><div class="rt-actions cp-support">'+CAMP_PARTNERS.map(function(m,i){return cpBtn('mate','<b>'+esc(m.n)+'</b><small>'+esc(m.d)+'</small>',i,a.mate===i?'hit':'',false,'aria-pressed="'+(a.mate===i)+'"');}).join('')+
      '</div><div class="rt-actions">'+cpBtn('go',a.replay?'복습 운행 시작':'출발 · 기본 '+won(a.base),null,'hit')+'</div></section>';
  }else if(a.stage===2){
    h+='<div class="cp-story"><b>세 곳 모두 인계했어요</b><p>'+esc(j.tail)+'</p><small>점수는 운송장에 남아요. 고친 실수가 있어도 다음 이야기가 열려요.</small></div>'+
      '<div class="rt-actions">'+cpBtn('finish','완료 도장 찍기',null,'hit')+'</div>';
  }else{
    h+='<div class="cp-trip"><span>'+a.order.length+' / 3 인계 완료</span><span>'+esc(j.loc)+'</span></div>';
    if(a.cur<0){
      h+='<p class="rt-note">'+(j.priority!=null&&!a.order.length?'급한 곳부터 들르면 동선 점수가 올라가요.':'다음 인계 지점을 선택하세요.')+'</p><div class="rt-actions cp-stops">';
      j.stops.forEach(function(st,i){var passed=a.order.indexOf(i)>=0,ok=cpAllowed(a,i);
        h+=cpBtn('visit','<b>'+st[0]+' · '+esc(st[1])+'</b><small>'+(passed?'인계 완료':!ok?'앞 지점 기록 후 열림':i===j.priority?'우선 인계 지점':'현장에 도착')+'</small>',i,'',!ok);});
      h+='</div>';
    }else{
      var st=j.stops[a.cur], paper=cpPaper(a);
      h+='<div class="cp-story"><small>'+st[0]+' 지점 · '+esc(cpPrepared(a).labels[a.cur])+'</small><b>'+esc(st[1])+'</b><p>'+esc(st[2])+'</p></div>';
      if(!a.solved){
        if(T.cpHint)h+='<p class="cp-hint" role="status">'+esc(st[6])+'</p>';
        h+='<div class="rt-actions cp-choices">'+st[3].map(function(n,i){return cpBtn('answer',esc(n),i);}).join('')+'</div>';
      }else if(cpDoor(a)&&a.knocks<3){
        h+=cpTalk(['박 반장','그래. 같이 왔으니까, 너랑 나랑 한 번씩. 마지막은 받는 분한테 들리게.'])+
          '<div class="cp-door" aria-hidden="true"><i></i></div><div class="rt-actions">'+cpBtn('knock','문 두드리기 · '+a.knocks+'/3',null,'hit')+'</div>';
      }else{
        h+='<p class="cp-confirm">✓ '+esc(st[7])+'</p><b class="cp-question">'+esc(paper.n)+'에 무엇을 남길까요?</b>'+
          (T.cpHint?'<p class="cp-hint" role="status">실제로 확인하고 전달한 내용을 기록해요.</p>':'')+
          '<div class="rt-actions cp-choices">'+paper.choices.map(function(n,i){return cpBtn('paper',esc(n),i,'');}).join('')+'</div>';
      }
    }
  }
  if(a)h+='<footer class="cp-footer">닫아도 선택과 인계 기록이 저장돼요.</footer>'+(a.replay?'<div class="rt-actions">'+cpBtn('endpractice','복습 종료',null,'')+'</div>':'');
  var el=document.activeElement, last=el&&b.contains(el)?el.getAttribute('data-cg'):null, n=el&&el.getAttribute('data-i'), y=b.scrollTop;
  b.innerHTML=h;
  var keep=last&&Array.from(b.querySelectorAll('[data-cg]')).find(function(x){return !x.disabled&&x.getAttribute('data-cg')===last&&x.getAttribute('data-i')===n;});
  if(keep){b.scrollTop=y;keep.focus({preventScroll:true});}
  else{b.scrollTop=0;b.querySelector('h2').focus({preventScroll:true});}
}
function cpClose(restore){
  var w=$('#cgCampaign');if(!w)return;
  w.remove();T.cpHint=false;
  if(!restore)return;
  if(T.cpBack==='map')znMap();else rtOpen();
  var source=$('.cp-entry');if(source)source.focus({preventScroll:true});
}
function cpOpen(){
  if(!cpState()||T.modalOpen)return false;
  T.cpBack=$('#cgZnMap')?'map':'dispatch';
  if($('#cgRoute'))rtClose();
  var map=$('#cgZnMap');if(map)map.remove();
  if(!$('#cgCampaign')){
    var w=document.createElement('div');w.className='rt-veil cp-veil';w.id='cgCampaign';
    w.innerHTML='<section class="rt-board cp-board" role="dialog" aria-modal="true" aria-label="마지막 노선"></section>';
    w.addEventListener('keydown',function(e){
      if(e.key==='Escape'){e.preventDefault();cpClose(true);return;}
      if(e.key!=='Tab')return;
      var b=w.querySelectorAll('button:not([disabled])'),a=document.activeElement;
      if(e.shiftKey&&(a===b[0]||a===w.querySelector('h2'))){e.preventDefault();b[b.length-1].focus();}
      else if(!e.shiftKey&&a===b[b.length-1]){e.preventDefault();b[0].focus();}
    });
    ROOT.appendChild(w);
  }
  T.cpView='list';T.cpHint=false;cpDraw();return true;
}
function cpAct(key,raw){
  if(key==='cpopen')return cpOpen();
  var o=cpState(),a=o&&o.a,i=raw==null?-1:Number(raw);
  if(!o||!$('#cgCampaign'))return false;
  if(key==='cpx'){cpClose(true);return true;}
  if(key==='cpendpractice'&&a&&a.replay){o.a=null;T.cpHint=false;T.cpView='list';cpSaved(true);cpDraw();return true;}
  if(!a&&(key==='cplist'||key==='cpreceipt')){T.cpView=key==='cpreceipt'?'receipt':'list';cpDraw();return true;}
  var valid=Number.isInteger(i)&&i>=0&&i<3;
  if(key==='cpstart'&&!a&&Number.isInteger(i)&&i>=0&&i<CAMP_JOBS.length&&i<=o.done){
    o.a={i:i,stage:0,g:0,mate:0,order:[],cur:-1,solved:false,misses:[0,0,0],papers:[0,0,0],base:i<o.done?0:cpQuote(i),rb:S.rb,knocks:0,replay:i<o.done};
  }else if(!a)return false;
  else if(key==='cpgear'&&a.stage===0&&valid)a.g=i;
  else if(key==='cpmate'&&a.stage===0&&valid)a.mate=i;
  else if(key==='cpgo'&&a.stage===0)a.stage=1;
  else if(key==='cpvisit'&&a.stage===1&&a.cur<0&&valid&&cpAllowed(a,i)){a.cur=i;a.solved=false;}
  else if(key==='cpanswer'&&a.stage===1&&a.cur>=0&&!a.solved&&valid){
    if(i===CAMP_JOBS[a.i].stops[a.cur][4]){a.solved=true;T.cpHint=false;}
    else{a.misses[a.cur]=Math.min(12,a.misses[a.cur]+1);T.cpHint=true;cpSaved(false);cpDraw();return true;}
  }else if(key==='cpknock'&&a.stage===1&&cpDoor(a)&&a.knocks<3){
    a.knocks++;noise(.06,{ft:'lowpass',fq:580,v:.085});tone(134,.09,{w:'sine',v:.11,to:67});
  }else if(key==='cppaper'&&a.stage===1&&a.cur>=0&&a.solved&&valid&&(!cpDoor(a)||a.knocks===3)){
    if(i!==cpPaper(a).correct){a.papers[a.cur]=Math.min(12,a.papers[a.cur]+1);T.cpHint=true;cpSaved(false);cpDraw();return true;}
    a.order.push(a.cur);a.cur=-1;a.solved=false;T.cpHint=false;
    if(a.order.length===3)a.stage=2;
    sDeliveryScan(false);
  }else if(key==='cpfinish'&&a.stage===2&&a.order.length===3){
    var f=cpScore(a), first=!a.replay&&a.i===o.done, cash=first?Math.floor((a.rb===S.rb?a.base:Math.min(a.base,cpQuote(a.i)))*(1+(f.score>=94?.2:f.score>=82?.1:0))):0;
    if(first)o.done++;
    o.best[a.i]=Math.max(f.score,o.best[a.i]);
    o.last={i:a.i,score:f.score,job:f.job,gear:f.gear,order:f.order,docs:f.docs,cash:cash,replay:!first};
    o.a=null;T.cpView='receipt';if(cash)earn(cash);
    cpSaved(true);paintTop(true);sDeliveryScan(true);cpDraw();return true;
  }else return false;
  T.cpHint=false;cpSaved(key==='cpstart'||key==='cppaper');cpDraw();return true;
}

function znMap(){
  var z=ZS(), old=$('#cgZnMap'); if(old) old.parentNode.removeChild(old);
  var w=document.createElement('div'); w.className='zn-map'; w.id='cgZnMap';
  var roads='<path d="M50 72 L17 74 L17 47 L17 20 L50 10 L83 20 L83 47 L83 74 Z M17 47 L83 47 M50 72 L50 10" fill="none" stroke="#c9b48a" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M50 72 L17 74 L17 47 L17 20 L50 10 L83 20 L83 47 L83 74 Z M17 47 L83 47 M50 72 L50 10" fill="none" stroke="#fff6e0" stroke-width="1.2" stroke-dasharray="2 2.5"/>';
  var deco='<path d="M0 44 Q20 40 34 46 T70 44 T100 40 V48 Q80 52 66 50 T30 54 T0 52Z" fill="#8fd0ff" stroke="'+AO+'" stroke-width=".6"/>';
  var h='<div class="zn-mbox"><div class="zn-mhd"><b>🗺️ 택배 지도</b><small>가고 싶은 곳을 눌러요</small><button type="button" class="zn-x" data-cg="znmapx" aria-label="지도 닫기">✕</button></div>'+
    '<div class="rt-map-wrap">'+rtMapCard()+cpCallout()+'</div><div class="zn-mart"><svg class="zn-mbg" viewBox="0 0 100 90" preserveAspectRatio="none" aria-hidden="true">'+deco+roads+(cpState()&&cpState().done>=6?'<path d="M17 47Q34 59 50 72" fill="none" stroke="#a45428" stroke-width="4"/><path d="M17 47Q34 59 50 72" fill="none" stroke="#ffd26b" stroke-width="2" stroke-dasharray="3 2"/>':'')+'</svg>';
  ZN_LIST.forEach(function(d){
    var on=d.un(), cur=(T.zn||'main')===d.k, nw=on&&d.k!=='main'&&!z.seen[d.k];
    h+='<button type="button" class="zn-pin'+(on?'':' lk')+(cur?' cur':'')+'" style="left:clamp(50px,'+d.x+'%,calc(100% - 50px));top:'+d.y+'%" data-cg="zngo" data-k="'+d.k+'"'+(on?'':' aria-disabled="true"')+'>'+
      '<span class="zn-pi">'+(on?znPinArt(d.k):AR_TAB.lock())+'</span><b>'+esc(d.n)+'</b><i>'+esc(on?d.d:(d.k!=='main'&&!ZN_IMPL[d.k]?'곧 열려요':d.lk))+'</i>'+(nw?'<em>NEW</em>':'')+(cur?'<u>지금 여기</u>':'')+'</button>';
  });
  h+='</div></div>';
  w.innerHTML=h; ROOT.appendChild(w);
  if(!reduced()) an(w.querySelectorAll('.zn-pin'),{scale:[0,1],opacity:[0,1],delay:typeof anStagger==='function'?anStagger(50):0,duration:420,ease:'outBack'});
  sClick();
}
function znPinArt(k){
  if(k==='main') return arVeh(Math.min(S.veh,9));
  if(k==='street') return AR_BLDG[2]();
  if(k==='gar') return znWrench();
  if(k==='hub') return AR_DECO.wh();
  if(k==='race') return znFlag();
  if(k==='mkt') return znChartIc();
  if(k==='love') return lovPin();
  if(k==='fam') return fmPin();
  if(k==='trip') return tpPin();
  return '';
}
function znWrench(){ return svA(48,48,'<path d="M30 6 A10 10 0 0 0 20 20 L6 34 Q4 40 10 42 L24 28 A10 10 0 0 0 40 16 L34 20 L28 16 L30 6Z" fill="#c9d1dc"/><circle cx="9" cy="39" r="2" fill="'+AO+'"/>'); }
function znFlag(){ var s=''; for(var r=0;r<4;r++) for(var c=0;c<5;c++) if((r+c)%2) s+='<rect x="'+(12+c*6)+'" y="'+(6+r*6)+'" width="6" height="6" fill="'+AO+'" stroke="none"/>'; return svA(48,48,'<path d="M10 4 V46" stroke-width="3"/><rect x="12" y="6" width="30" height="24" fill="#fff"/>'+s); }
function znChartIc(){ return svA(48,48,'<rect x="4" y="6" width="40" height="34" rx="4" fill="#1f2a44"/><path d="M8 32 L16 26 L22 29 L30 16 L38 20" fill="none" stroke="#4fe0a5" stroke-width="3"/><path d="M16 44 H32" stroke-width="3"/>'); }
function znGo(k){
  var d=znDef(k); if(!d) return false;
  var mp=$('#cgZnMap'); if(mp) mp.parentNode.removeChild(mp);
  if(!d.un()){ toast('🔒 '+d.lk); sBad(); return false; }
  if(k==='main'){ znClose(); return true; }
  ZS().seen[k]=1; save();
  T.zn=k; T.znT0=Date.now();
  var el=$('#cgZn');
  if(!el){ el=document.createElement('div'); el.className='zn'; el.id='cgZn'; ROOT.appendChild(el); el.addEventListener('pointerdown',znDown); }
  el.setAttribute('data-z',k); el.hidden=false;
  el.innerHTML='<div class="zn-hd"><button type="button" class="zn-back" data-cg="zngo" data-k="main" aria-label="배송 거리로 돌아가기">◀ 배송</button><div class="zn-strip">'+
    ZN_LIST.filter(function(z){ return z.k!=='main'&&z.un(); }).map(function(z){ return '<button type="button" class="zn-tb'+(z.k===k?' on':'')+'" data-cg="zngo" data-k="'+z.k+'" aria-label="'+esc(z.n)+'"><span>'+z.ic+'</span></button>'; }).join('')+
    '<button type="button" class="zn-tb mp" data-cg="znmap" aria-label="지도"><span>🗺️</span></button></div></div>'+
    '<div class="zn-sc" id="znSc"></div><div class="zn-info" id="znInfo"></div><div class="zn-pn" id="znPn"></div>';
  znLayout();
  ZN_IMPL[k].open();
  znPanel(true);
  if(!reduced()) an(el.querySelector('.zn-sc'),{opacity:[0,1],scale:[1.06,1],duration:380,ease:'outQuad'});
  try{ noise(0.16,{v:0.05,fq:1600}); tone(hz(28),0.08,{w:'sine',v:0.04}); }catch(e){} dkMapPaint(true);
  return true;
}
function znClose(){
  var k=T.zn; T.zn=null;
  var el=$('#cgZn'); if(el){ el.hidden=true; el.innerHTML=''; }
  if(k&&ZN_IMPL[k]&&ZN_IMPL[k].close) ZN_IMPL[k].close();
  renderList(true); paintTop(true); dkMapPaint(true);
}
function znLayout(){
  var el=$('#cgZn'); if(!el||el.hidden) return;
  var bar=$('.cg-bar'), rt=ROOT.getBoundingClientRect(), t=bar?bar.getBoundingClientRect().bottom-rt.top:0;
  el.style.top=Math.max(0,Math.round(t))+'px';
}
function znPanel(force){
  var k=T.zn; if(!k) return;
  var pn=$('#znPn'), inf=$('#znInfo'); if(!pn) return;
  var h=ZN_IMPL[k].panel(), ih=ZN_IMPL[k].info();
  if(force||T.znPH!==h){ T.znPH=h; pn.innerHTML=h; }
  if(inf&&inf.innerHTML!==ih) inf.innerHTML=ih;
}
function znDown(e){
  var k=T.zn; if(!k) return;
  var sc=e.target.closest&&e.target.closest('#znSc'); if(!sc) return;
  if(e.target.closest('button')&&!e.target.closest('.zt')) return;
  ZN_IMPL[k].tap(e,sc);
}
function znAct(t){
  var k=T.zn, a=t.getAttribute('data-a'); if(!k||!a) return false;
  var ok=ZN_IMPL[k].act(a,t);
  if(ok){ sBuy(); save(); touch(true); paintTop(true); calc(); znPanel(true); }
  else { sBad(); if(!reduced()) mo(t,{x:[0,-5,5,-3,0]},{duration:0.3}); }
  return ok;
}
function dkMapPaint(force){
  lkBadge(); var b=document.querySelector('.dk-map'); if(!b) return;
  var on=znUnlocked().length>0||(S&&S.st.dels>=8);
  if(b.hidden===on) b.hidden=!on;
  var n=on?znNewCount():0, em=b.querySelector('em');
  if(em){ if(em.hidden!==!n) em.hidden=!n; if(n&&em.textContent!=='NEW') em.textContent='NEW'; }
  if(on&&n&&!T.znHinted){ T.znHinted=1; setTimeout(function(){ if(!T.zn) banner('<b>🗺️ 새 지역이 열렸어요</b><i>왼쪽 지도 버튼을 눌러 가 봐요</i>','veh',2400); },900); }
}
function znTick(now){
  if(!S) return;
  var z=ZS(), dt=Math.min(0.25,(now-(T.znAt||now))/1000); T.znAt=now;
  /* 차는 달리는 동안 조금씩 더러워져요 */
  if(has('veh')) z.gar.dirt=Math.min(100,z.gar.dirt+dt*0.06);
  if(now-(T.znMp||0)>1000){ T.znMp=now; dkMapPaint(); znRaceTk(now); }
  try{ lovTick(now); moTick(now); }catch(e){}
  var k=T.zn; if(!k) return;
  if(now-(T.znLay||0)>500){ T.znLay=now; znLayout(); }
  ZN_IMPL[k].tick(now,dt);
  if(now-(T.znPn||0)>400){ T.znPn=now; znPanel(false); }
}
function znRow(o){
  /* o: {ic, n, d, lv, mx, cost, a, btn} */
  var max=o.mx!=null&&o.lv>=o.mx, can=!max&&o.cost!=null&&S.m>=o.cost;
  return '<div class="zr'+(can?' can':'')+'"><span class="zr-ic">'+o.ic+'</span><div class="zr-tx"><b>'+esc(o.n)+(o.lv!=null?' <small>Lv '+o.lv+(o.mx!=null?'/'+o.mx:'')+'</small>':'')+'</b><i>'+o.d+'</i></div>'+
    (max?'<span class="zr-max">최고</span>':'<button type="button" class="zr-b" data-cg="znact" data-a="'+o.a+'"'+(can?'':' aria-disabled="true"')+'>'+(o.btn||'강화')+'<small>'+(o.cost!=null?won(o.cost):'')+'</small></button>')+'</div>';
}
function znPop(sc,x,y,txt,cls){
  var e=document.createElement('i'); e.className='zpop'+(cls?' '+cls:''); e.textContent=txt; e.style.left=x+'px'; e.style.top=y+'px'; sc.appendChild(e);
  setTimeout(function(){ if(e.parentNode) e.parentNode.removeChild(e); },900);
}
function znXY(e,sc){ var r=sc.getBoundingClientRect(); return [e.clientX-r.left,e.clientY-r.top,r]; }
function znGain(v,sc,x,y,big){ v=Math.max(1,v); earn(v); znPop(sc,x,y,'+'+fmt(v),big?'big':''); if(big){ sCoin(); setTimeout(sCoin,80); } else sTap(10); paintTop(false); }

var ZN_IMPL={};

/* ---------- 🏙️ 내 건물 거리 ---------- */
ZN_IMPL.street={
  open:function(){ T.zsEv=null; T.zsEvAt=Date.now()+8000; this.draw(); },
  close:function(){},
  draw:function(){
    var sc=$('#znSc'); if(!sc) return;
    var h='<div class="zs-sky"><span class="zs-sun">'+arSun()+'</span><span class="zs-cl">'+arCloud()+'</span></div><div class="zs-road"></div><div class="zs-grid">';
    h+='<button type="button" class="zt zs-lot home" data-l="h"><span class="zs-art">'+(S.home>0&&AR_HOME[Math.min(S.home,7)]?AR_HOME[Math.min(S.home,7)]():AR_DECO.house())+'</span><b>'+esc(HOMES[S.home].n)+'</b></button>';
    for(var i=0;i<BLDG.length;i++){
      var lv=S.bd[i]||0;
      h+='<button type="button" class="zt zs-lot'+(lv?' own':' sale')+'" data-l="'+i+'"><span class="zs-art">'+(lv?AR_BLDG[i]():arLot())+'</span>'+
        (lv?'<em class="zs-lv">Lv'+lv+'</em><span class="zs-coin">'+AR_EV.coin()+'</span>':'<em class="zs-pr">'+won(costAt(BLDG[i].c0,BLDG[i].g,0))+'</em>')+
        '<b>'+esc(BLDG[i].n)+'</b><i class="zs-ev" hidden></i></button>';
    }
    h+='</div><div class="zs-walk"><span>'+arWalker()+'</span></div>';
    sc.innerHTML=h; T.zsKey=this.key();
  },
  key:function(){ return S.home+'|'+S.bd.join(','); },
  tick:function(now){
    var sc=$('#znSc'); if(!sc) return;
    if(this.key()!==T.zsKey) this.draw();
    var full=rentCap()>0?S.rentAcc/rentCap():0;
    sc.classList.toggle('rf',full>0.15);
    var cs=sc.querySelectorAll('.zs-coin');
    for(var i=0;i<cs.length;i++){ var o=String(Math.min(1,0.25+full).toFixed(2)); if(cs[i].style.opacity!==o) cs[i].style.opacity=o; }
    /* 세입자 이벤트 */
    var own=[]; for(var j=0;j<BLDG.length;j++) if(S.bd[j]) own.push(j);
    if(!T.zsEv&&own.length&&now>T.zsEvAt){
      var b=own[Math.floor(Math.random()*own.length)], ks=MO_TEN, kk=ks[Math.floor(Math.random()*ks.length)];
      T.zsEv={b:b,ic:kk[0],n:kk[1],k:kk[2],until:now+12000};
      var el=sc.querySelector('.zs-lot[data-l="'+b+'"] .zs-ev'); if(el){ el.textContent=kk[0]; el.hidden=false; if(!reduced()) an(el,{scale:[0,1.3,1],duration:500,ease:'outBack'}); }
      sTalk();
    }
    if(T.zsEv&&now>T.zsEv.until){ var e2=sc.querySelector('.zs-lot[data-l="'+T.zsEv.b+'"] .zs-ev'); if(e2) e2.hidden=true; T.zsEv=null; T.zsEvAt=now+20000+Math.random()*20000; }
  },
  tap:function(e,sc){
    var lot=e.target.closest('.zs-lot'); if(!lot) return;
    var l=lot.getAttribute('data-l'), p=znXY(e,sc);
    if(!reduced()) an(lot,{scale:[0.92,1.06,1],duration:320,ease:'outBack'});
    if(l==='h'){ if(buyHome()){ this.draw(); } else if(S.home+1<HOMES.length) toast('🏠 '+HOMES[S.home+1].n+' · '+won(HOMES[S.home+1].c)); return; }
    var i=+l;
    if(T.zsEv&&T.zsEv.b===i){
      moTenant(T.zsEv,sc,p[0],p[1]);
      var ev=lot.querySelector('.zs-ev'); if(ev) ev.hidden=true; T.zsEv=null; T.zsEvAt=Date.now()+20000+Math.random()*20000; return;
    }
    if(S.bd[i]){
      if(S.rentAcc>=1){ var r=S.rentAcc; collectRent(); znPop(sc,p[0],p[1]-20,'월세 +'+fmt(r),'big'); if(!reduced()) burst(p[0],p[1],8,['🪙','💵','✨']); }
      else { znPop(sc,p[0],p[1]-20,'월세가 아직 쌓이는 중','dim'); }
    } else {
      if(buyBd(i)){ banner('<b>'+esc(BLDG[i].n)+' 매입!</b><i>거리에 내 건물이 하나 더 생겼어요</i>','veh',1800); this.draw(); }
      else toast(BLDG[i].ic+' '+BLDG[i].n+' · '+won(costAt(BLDG[i].c0,BLDG[i].g,0)));
    }
  },
  info:function(){ return '<b>🏙️ 내 건물 거리</b><span>월세 초당 '+won(C().rent)+' · 쌓인 월세 '+won(S.rentAcc)+'</span>'; },
  panel:function(){
    var h='', nx=S.home+1;
    h+=znRow({ic:AR_TAB.asset(),n:'내 집 · '+HOMES[S.home].n,d:'한 단계마다 터치 수익 +25%, 쉬는 시간 보관 +1시간',lv:S.home,mx:HOMES.length-1,cost:nx<HOMES.length?HOMES[nx].c:null,a:'home',btn:'이사'});
    for(var i=0;i<BLDG.length;i++){ var b=BLDG[i], lv=S.bd[i]||0; if(i>0&&!(S.bd[i-1]>0)&&!lv){ h+='<div class="zr lk"><span class="zr-ic">'+AR_TAB.lock()+'</span><div class="zr-tx"><b>다음 매물</b><i>앞 건물을 사면 보여요</i></div></div>'; break; }
      h+=znRow({ic:(lv?AR_BLDG[i]():arLot()),n:b.n,d:'월세 초당 '+won(b.r*(lv+1)*C().gm)+(lv?' (지금 '+won(b.r*lv*C().gm)+')':''),lv:lv,cost:costAt(b.c0,b.g,lv),a:'bd'+i,btn:lv?'증축':'매입'}); }
    return h;
  },
  act:function(a){ if(a==='home') return buyHome(); if(a.indexOf('bd')===0) return buyBd(+a.slice(2)); return false; }
};

/* ---------- 🔧 우리 차고 ---------- */
ZN_IMPL.gar={
  open:function(){ this.draw(); },
  close:function(){ znPaintVeh(); },
  draw:function(){
    var sc=$('#znSc'); if(!sc) return;
    var tools='<span class="zg-tl">'+svA(120,40,'<rect x="2" y="2" width="116" height="36" rx="4" fill="#c9a16b"/><path d="M14 8 V32 M10 8 H18" stroke-width="2.4"/><circle cx="34" cy="20" r="8" fill="#c9d1dc"/><path d="M52 8 L60 32 M60 8 L52 32" stroke-width="2.4"/><rect x="72" y="10" width="10" height="20" rx="2" fill="#ff6b6b"/><path d="M94 8 Q104 20 94 32" fill="none" stroke-width="3"/>')+'</span>';
    sc.innerHTML='<div class="zg-wall">'+tools+'<span class="zg-lamp"></span></div><div class="zg-floor"></div><div class="zg-lift"></div>'+
      '<button type="button" class="zt zg-car" aria-label="차 닦기"><span class="zg-v">'+arVeh(Math.min(S.veh,9))+'</span><span class="zg-dirt"></span></button>'+
      '<div class="zg-meter"><b>반짝 지수</b><span><i id="zgBar"></i></span><em id="zgPct"></em></div><div class="zg-man">'+arPerson({shirt:'#2f7de1',pants:'#2f3340',cap:'#ff6b6b'})+'</div>';
    T.zgV=S.veh; znPaintVeh(); this.paint();
  },
  paint:function(){
    var z=ZS().gar, d=$('#znSc .zg-dirt'), b=$('#zgBar'), p=$('#zgPct');
    if(d) d.style.opacity=(z.dirt/100*0.95).toFixed(2);
    if(b) b.style.width=(100-z.dirt).toFixed(0)+'%';
    if(p) p.textContent=Math.round(100-z.dirt)+'%';
  },
  tick:function(){ if(S.veh!==T.zgV) this.draw(); this.paint(); },
  tap:function(e,sc){
    var car=e.target.closest('.zg-car'); if(!car) return;
    var z=ZS().gar, p=znXY(e,sc), was=z.dirt;
    z.dirt=Math.max(0,z.dirt-7); z.wash++;
    for(var i=0;i<3;i++) znPop(sc,p[0]+(Math.random()*50-25),p[1]+(Math.random()*30-15),['🫧','💧','✨'][i],'bub');
    if(!reduced()) an(car.querySelector('.zg-v'),{rotate:[0,-3,3,0],translateY:[0,-4,0],duration:260});
    sTap(5); vib(6);
    if(was>0&&z.dirt<=0){
      var v=znRef()*(0.6+was/100*1.4);
      znGain(v,sc,p[0],p[1]-40,true); banner('<b>✨ 반짝반짝!</b><i>깨끗한 차로 손님들이 기분 좋아해요 · '+won(v)+'</i>','ach',1600);
      if(!reduced()) burst(p[0],p[1],10,['✨','⭐','🫧']);
      manSay('차가 번쩍번쩍!',1);
    }
    this.paint();
  },
  info:function(){ var z=ZS().gar; return '<b>🔧 우리 차고</b><span>자동 +'+Math.round(4*z.eng)+'% · 터치 +'+Math.round(6*z.tire)+'% · 상자 +'+Math.round(10*z.bed)+'%</span>'; },
  panel:function(){
    var z=ZS().gar, h='';
    h+=znRow({ic:svA(40,40,'<rect x="6" y="12" width="28" height="20" rx="3" fill="#9aa5b8"/><rect x="12" y="6" width="16" height="7" fill="#c9d1dc"/><circle cx="20" cy="22" r="5" fill="#ff8a5c"/>'),n:'엔진 튜닝',d:'자동 수익 +4%',lv:z.eng,mx:15,cost:znCost(3,z.eng),a:'eng'});
    h+=znRow({ic:svA(40,40,'<circle cx="20" cy="20" r="16" fill="#2f3340"/><circle cx="20" cy="20" r="7" fill="#c9d1dc"/><path d="M20 4 V10 M20 30 V36 M4 20 H10 M30 20 H36" stroke="#5a6070" stroke-width="2"/>'),n:'타이어 교체',d:'터치 수익 +6%',lv:z.tire,mx:15,cost:znCost(2.5,z.tire),a:'tire'});
    h+=znRow({ic:arBox('c'),n:'적재함 확장',d:'택배 상자 보상 +10%',lv:z.bed,mx:10,cost:znCost(2,z.bed,1.6),a:'bed'});
    h+='<div class="zr-hd">🎨 도색 · 배송 화면 차에도 적용돼요</div><div class="zg-pal">';
    ZN_PAINT.forEach(function(p,i){ var own=z.own[i], cur=z.paint===i, c=znCost(4,i,1.8);
      h+='<button type="button" class="zg-pc'+(cur?' on':'')+'" data-cg="znact" data-a="pt'+i+'"'+(own||S.m>=c?'':' aria-disabled="true"')+'><i style="background:'+p.c+'"></i><b>'+esc(p.n)+'</b><small>'+(cur?'사용 중':(own?'바르기':won(c)))+'</small></button>'; });
    return h+'</div>';
  },
  act:function(a){
    var z=ZS().gar, c;
    if(a==='eng'||a==='tire'||a==='bed'){
      var mx={eng:15,tire:15,bed:10}[a], mul={eng:3,tire:2.5,bed:2}[a]; if(z[a]>=mx) return false;
      c=znCost(mul,z[a],a==='bed'?1.6:1.55); if(S.m<c) return false;
      S.m-=c; z[a]++; T.calcDirty=true; calc();
      var sc=$('#znSc'); if(sc){ var r=sc.getBoundingClientRect(); znPop(sc,r.width/2,r.height*0.35,a==='eng'?'부릉부릉!':(a==='tire'?'쫀득한 접지!':'더 많이 싣자!'),'big'); }
      if(!reduced()) an($('#znSc .zg-car'),{translateY:[0,-12,0],duration:420,ease:'outBack'});
      return true;
    }
    if(a.indexOf('pt')===0){
      var i=+a.slice(2); if(!ZN_PAINT[i]) return false;
      if(!z.own[i]){ c=znCost(4,i,1.8); if(S.m<c) return false; S.m-=c; z.own[i]=1; banner('<b>🎨 '+ZN_PAINT[i].n+' 도색 완료</b><i>배송 거리의 차도 새 옷을 입었어요</i>','veh',1600); }
      z.paint=i; znPaintVeh(); return true;
    }
    return false;
  }
};

/* ---------- 📈 택배 거래소 ---------- */
ZN_IMPL.mkt={
  open:function(){ if(!T.znFund) T.znFund=FUNDS[0].id; seedHist(); this.draw(); },
  close:function(){},
  draw:function(){
    var sc=$('#znSc'); if(!sc) return;
    sc.innerHTML='<div class="zm-board"><div class="zm-tabs">'+FUNDS.map(function(f){ return '<button type="button" class="zt zm-ft" data-f="'+f.id+'">'+f.ic+'</button>'; }).join('')+'</div>'+
      '<div class="zm-hd"><b id="zmN"></b><span id="zmP"></span></div><div class="zm-ch" id="zmCh"></div></div><div class="zm-tk"><span id="zmNews"></span></div>'+
      '<div class="zm-tr"><span class="zm-man">'+arPerson({shirt:'#22252c',pants:'#22252c',tie:'#e5b53a',hair:'#1f1a17'})+'</span><p class="zm-say" id="zmSay"></p></div>';
    T.zmKey=''; this.paint();
  },
  paint:function(){
    var f=fundById(T.znFund)||FUNDS[0], hs=T.hist[f.id]||[S.inv.p[f.id]||100], key=f.id+'|'+T.mkAt;
    if(key===T.zmKey) return; T.zmKey=key;
    var p=S.inv.p[f.id]||100, p0=hs[0]||p, ch=(p/p0-1)*100, up=ch>=0;
    var n=$('#zmN'), pp=$('#zmP'), c=$('#zmCh'), nw=$('#zmNews'), sy=$('#zmSay');
    if(n) n.textContent=f.ic+' '+f.n;
    if(pp){ pp.textContent=p.toFixed(1)+' ('+(up?'+':'')+ch.toFixed(1)+'%)'; pp.className=up?'up':'dn'; }
    if(c){
      var mn=Math.min.apply(null,hs), mx=Math.max.apply(null,hs), d=mx-mn||1, W=300, H=110;
      var pts=hs.map(function(v,i){ return (i/(hs.length-1||1)*W).toFixed(1)+','+(H-6-(v-mn)/d*(H-14)).toFixed(1); });
      var col=up?'#4fe0a5':'#ff6b7d', last=pts[pts.length-1].split(',');
      c.innerHTML='<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none" aria-hidden="true"><path d="M0 '+H+' L'+pts.join(' L')+' L'+W+' '+H+'Z" fill="'+col+'" opacity=".18"/><polyline points="'+pts.join(' ')+'" fill="none" stroke="'+col+'" stroke-width="3" stroke-linejoin="round"/><circle cx="'+last[0]+'" cy="'+last[1]+'" r="5" fill="'+col+'" stroke="#fff" stroke-width="2"/></svg>';
    }
    var tabs=document.querySelectorAll('.zm-ft'); for(var i=0;i<tabs.length;i++) tabs[i].classList.toggle('on',tabs[i].getAttribute('data-f')===f.id);
    if(nw&&T.news&&nw.textContent!==T.news) nw.textContent=T.news;
    if(nw&&!T.news) nw.textContent='📰 시장은 오늘도 출렁출렁, 귀를 기울여 봐요';
    var tv=0,tc=0; FUNDS.forEach(function(g){ tv+=(S.inv.x[g.id]||0)*(S.inv.p[g.id]||100); tc+=S.inv.c[g.id]||0; });
    if(sy){ var t=tc<=0?'오늘은 뭘 살까…':(tv>=tc*1.1?'가즈아아!':(tv>=tc?'조금 올랐다 ㅎㅎ':(tv>=tc*0.9?'존버는 승리한다…':'괜찮아… 아직 안 팔았어'))); if(sy.textContent!==t){ sy.textContent=t; if(!reduced()) an(sy,{scale:[0.7,1],duration:300,ease:'outBack'}); } }
  },
  tick:function(){ this.paint(); },
  tap:function(e){ var b=e.target.closest('.zm-ft'); if(b){ T.znFund=b.getAttribute('data-f'); T.zmKey=''; this.paint(); T.znPH=''; znPanel(true); sClick(); } },
  info:function(){ var tv=0,tc=0; FUNDS.forEach(function(g){ tv+=(S.inv.x[g.id]||0)*(S.inv.p[g.id]||100); tc+=S.inv.c[g.id]||0; }); return '<b>📈 택배 거래소</b><span>'+(tc>0?('평가 '+won(tv)+' · '+(tv>=tc?'+':'')+((tv/tc-1)*100).toFixed(1)+'%'):'펀드를 사서 오를 때 팔아요')+'</span>'; },
  panel:function(){
    var h='';
    FUNDS.forEach(function(f){
      var p=S.inv.p[f.id]||100, x=S.inv.x[f.id]||0, cb=S.inv.c[f.id]||0, v=x*p, pl=cb>0?(v/cb-1)*100:0;
      h+='<div class="zr zm-r'+(f.id===T.znFund?' sel':'')+'"><span class="zr-ic zm-ic">'+f.ic+'</span><div class="zr-tx"><b>'+esc(f.n)+' <small>'+p.toFixed(1)+'</small></b><i>'+(x>0?('보유 '+won(v)+' <em class="'+(pl>=0?'up':'dn')+'">'+(pl>=0?'+':'')+pl.toFixed(1)+'%</em>'):esc(f.d))+'</i></div>'+
        '<div class="zm-bs"><button type="button" class="zr-b sm" data-cg="znact" data-a="b10'+f.id+'">10%<small>사기</small></button><button type="button" class="zr-b sm" data-cg="znact" data-a="b50'+f.id+'">50%<small>사기</small></button>'+
        '<button type="button" class="zr-b sm sell" data-cg="znact" data-a="s'+f.id+'"'+(x>0?'':' aria-disabled="true"')+'>전부<small>팔기</small></button></div></div>';
    });
    return h;
  },
  act:function(a){
    if(a.indexOf('b10')===0) return fundBuy(a.slice(3),0.1);
    if(a.indexOf('b50')===0) return fundBuy(a.slice(3),0.5);
    if(a.charAt(0)==='s') return fundSell(a.slice(1));
    return false;
  }
};

/* 2차에서 채울 지역은 아래 파일에서 덮어써요 */

var ZN_CSS=[
'.dk-map{position:relative;appearance:none;display:flex;flex-direction:column;align-items:center;gap:1px;width:52px;padding:5px 0 4px;border-radius:14px;border:2px solid '+AO+';background:#fff6c8;color:'+AO+';font:inherit;box-shadow:0 3px 0 rgba(43,29,22,.4);pointer-events:auto}',
'.dk-map span{font-size:28px;line-height:0}.dk-map b{font-size:10px;font-weight:950}',
'.dk-map em{position:absolute;top:-7px;right:-8px;font-style:normal;font-size:8.5px;font-weight:950;background:#ff4d4f;color:#fff;border-radius:8px;padding:1px 4px;border:1.5px solid '+AO+';animation:znBl 1s ease-in-out infinite alternate}',
'@keyframes znBl{to{transform:scale(1.15)}}',
'.zn-map{position:absolute;inset:0;z-index:46;background:rgba(20,16,12,.55);display:flex;align-items:center;justify-content:center;padding:12px}',
'.zn-mbox{width:min(100%,430px);border-radius:20px;background:#fff6e0;border:3px solid '+AO+';box-shadow:0 6px 0 rgba(43,29,22,.45);overflow:hidden;color:'+AO+'}',
'.zn-mhd{display:flex;align-items:baseline;gap:8px;padding:10px 12px 6px}.zn-mhd b{font-size:16px;font-weight:950}.zn-mhd small{font-size:11px;opacity:.75}',
'.zn-x{appearance:none;margin-left:auto;width:32px;height:32px;border-radius:50%;border:2px solid '+AO+';background:#fff;color:'+AO+';font-weight:950;font-size:14px}',
'.zn-mart{position:relative;height:min(62dvh,440px);margin:0 8px 10px;border-radius:14px;border:2px solid '+AO+';background:#bfe3a8;overflow:hidden}',
'.zn-mbg{position:absolute;inset:0;width:100%;height:100%}',
'.zn-pin{appearance:none;position:absolute;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:1px;width:96px;padding:6px 4px 5px;border-radius:14px;border:2px solid '+AO+';background:#fff;color:'+AO+';font:inherit;box-shadow:0 3px 0 rgba(43,29,22,.4)}',
'.zn-pin .zn-pi{font-size:34px;line-height:0}.zn-pin b{font-size:11px;font-weight:950;white-space:nowrap}.zn-pin i{font-style:normal;font-size:8.5px;font-weight:750;opacity:.8;line-height:1.2;text-align:center}',
'.zn-pin.lk{background:#e5dfd2;opacity:.8}.zn-pin.lk .zn-pi{font-size:22px}',
'.zn-pin.cur{background:#fff1a8;box-shadow:0 0 0 3px #ffd23f,0 3px 0 rgba(43,29,22,.4)}',
'.zn-pin em{position:absolute;top:-7px;right:-6px;font-style:normal;font-size:8.5px;font-weight:950;background:#ff4d4f;color:#fff;border-radius:8px;padding:1px 4px}',
'.zn-pin u{position:absolute;bottom:-9px;text-decoration:none;font-size:8.5px;font-weight:950;background:'+AO+';color:#fff;border-radius:6px;padding:1px 5px}',
'.zn{position:absolute;left:0;right:0;bottom:0;top:0;z-index:44;display:flex;flex-direction:column;background:#fff6e0;color:'+AO+';overflow:hidden}',
'.zn[hidden]{display:none}',
'.zn-hd{flex:none;display:flex;align-items:center;gap:6px;padding:5px 8px;border-bottom:2px solid '+AO+';background:#ffe6a8}',
'.zn-back{appearance:none;flex:none;padding:6px 10px;border-radius:12px;border:2px solid '+AO+';background:#fff;color:'+AO+';font:inherit;font-size:12px;font-weight:950;box-shadow:0 2px 0 rgba(43,29,22,.4)}',
'.zn-strip{display:flex;gap:5px;overflow-x:auto;scrollbar-width:none;flex:1;justify-content:flex-end}.zn-strip::-webkit-scrollbar{display:none}',
'.zn-tb{appearance:none;flex:none;width:38px;height:34px;border-radius:11px;border:2px solid '+AO+';background:#fff;font:inherit;font-size:19px;line-height:1;padding:0}',
'.zn-tb.on{background:#ffd23f;transform:translateY(1px);box-shadow:inset 0 -3px 0 rgba(43,29,22,.25)}',
'.zn-sc{position:relative;flex:0 0 49%;overflow:hidden;touch-action:manipulation;user-select:none;-webkit-user-select:none;border-bottom:2px solid '+AO+'}',
'.zn-info{flex:none;display:flex;align-items:baseline;gap:8px;padding:6px 12px;background:#fff1c8;border-bottom:1.5px solid rgba(43,29,22,.25)}.zn-info b{font-size:13px;font-weight:950;white-space:nowrap}.zn-info span{font-size:11px;font-weight:800;opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
'.zn-pn{flex:1;min-height:0;overflow-y:auto;padding:8px 10px calc(10px + env(safe-area-inset-bottom));-webkit-overflow-scrolling:touch}',
'.zr{display:flex;align-items:center;gap:8px;padding:7px 8px;margin-bottom:6px;border-radius:14px;border:2px solid '+AO+';background:#fff}',
'.zr.can{background:#fffbe8}.zr.lk{background:#ece6da;opacity:.8}.zr.sel{box-shadow:0 0 0 2px #ffd23f}',
'.zr-ic{flex:none;width:40px;height:38px;display:flex;align-items:center;justify-content:center;font-size:32px;line-height:0;border-radius:10px;background:#fff1c8;border:1.5px solid rgba(43,29,22,.3)}',
'.zr-tx{flex:1;min-width:0}.zr-tx b{display:block;font-size:12.5px;font-weight:950}.zr-tx b small{font-size:10px;opacity:.7}.zr-tx i{display:block;font-style:normal;font-size:10.5px;font-weight:750;opacity:.8;line-height:1.3}',
'.zr-tx em{font-style:normal;font-weight:950}.up{color:#16a06b}.dn{color:#e0462f}',
'.zr-b{appearance:none;flex:none;display:flex;flex-direction:column;align-items:center;min-width:72px;padding:5px 6px;border-radius:12px;border:2px solid '+AO+';background:#ffd23f;color:'+AO+';font:inherit;font-size:12px;font-weight:950;box-shadow:0 3px 0 rgba(43,29,22,.4)}',
'.zr-b small{font-size:9.5px;font-weight:850}.zr-b[aria-disabled="true"]{background:#e5dfd2;color:#8a7a68;box-shadow:none}',
'.zr-b:active{transform:translateY(2px);box-shadow:0 1px 0 rgba(43,29,22,.4)}',
'.zr-b.sm{min-width:44px;padding:4px 3px;font-size:11px}.zr-b.sell{background:#ff9a8a}',
'.zm-bs{display:flex;gap:4px}',
'.zr-max{flex:none;font-size:11px;font-weight:950;padding:4px 8px;border-radius:10px;background:#5fbf5a;color:#fff;border:2px solid '+AO+'}',
'.zr-hd{font-size:11.5px;font-weight:950;margin:8px 2px 6px}',
'.zpop{position:absolute;transform:translate(-50%,-50%);font-style:normal;font-weight:950;font-size:15px;color:#fff;-webkit-text-stroke:3px '+AO+';paint-order:stroke;pointer-events:none;animation:zPop .9s ease-out forwards;white-space:nowrap;z-index:5}',
'.zpop.big{font-size:20px;color:#ffd23f}.zpop.dim{font-size:12px;color:#fff;-webkit-text-stroke:2.5px '+AO+'}.zpop.bub{font-size:22px;-webkit-text-stroke:0;animation:zBub .9s ease-out forwards}',
'@keyframes zPop{0%{opacity:0;transform:translate(-50%,-30%) scale(.6)}15%{opacity:1;transform:translate(-50%,-60%) scale(1.15)}100%{opacity:0;transform:translate(-50%,-180%) scale(1)}}',
'@keyframes zBub{0%{opacity:0;transform:translate(-50%,-50%) scale(.4)}20%{opacity:1}100%{opacity:0;transform:translate(-50%,-260%) scale(1.3)}}',
/* 건물 거리 */
'.zn[data-z="street"] .zn-sc{background:linear-gradient(#9fd8ff,#d8f0ff 55%,#cfe7b8 55%)}',
'.zs-sky{position:absolute;inset:0;pointer-events:none}.zs-sun{position:absolute;left:6%;top:4%;font-size:40px;line-height:0}.zs-cl{position:absolute;right:8%;top:6%;font-size:30px;line-height:0;animation:znCl 14s linear infinite alternate}',
'@keyframes znCl{to{transform:translateX(-40px)}}',
'.zs-road{position:absolute;left:0;right:0;bottom:0;height:16%;background:#5c6270;border-top:2px solid '+AO+'}.zs-road::after{content:"";position:absolute;left:0;right:0;top:45%;height:3px;background:repeating-linear-gradient(90deg,#ffd23f 0 18px,transparent 18px 34px)}',
'.zs-grid{position:absolute;left:4px;right:4px;top:10%;bottom:16%;display:grid;grid-template-columns:repeat(4,1fr);grid-template-rows:1fr 1fr;gap:2px 4px;align-items:end}',
'.zs-lot{appearance:none;position:relative;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;padding:0;border:0;background:none;color:'+AO+';font:inherit}',
'.zs-art{font-size:min(15vw,62px);line-height:0}.zs-lot b{font-size:8.5px;font-weight:900;background:rgba(255,246,224,.92);border:1.5px solid '+AO+';border-radius:6px;padding:0 3px;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}',
'.zs-lot.sale .zs-art{opacity:.85}.zs-pr{position:absolute;top:2px;font-style:normal;font-size:8.5px;font-weight:950;background:#fff;border:1.5px solid '+AO+';border-radius:6px;padding:0 3px}',
'.zs-lv{position:absolute;top:0;left:2px;font-style:normal;font-size:8.5px;font-weight:950;background:#ffd23f;border:1.5px solid '+AO+';border-radius:6px;padding:0 3px}',
'.zs-coin{position:absolute;top:-2px;right:4px;font-size:18px;line-height:0;opacity:.3;transition:opacity .4s}',
'.zn-sc.rf .zs-coin{animation:znCoin 1s ease-in-out infinite alternate}@keyframes znCoin{to{transform:translateY(-5px) scale(1.1)}}',
'.zs-ev{position:absolute;top:18%;left:50%;margin-left:-16px;width:32px;height:32px;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:18px;background:#fff;border:2px solid '+AO+';border-radius:50%;animation:znBl .6s ease-in-out infinite alternate}',
'.zs-ev[hidden]{display:none}',
'.zs-walk{position:absolute;bottom:4%;left:0;font-size:30px;line-height:0;animation:znWalk 16s linear infinite;pointer-events:none}@keyframes znWalk{from{transform:translateX(-40px)}to{transform:translateX(110vw)}}',
/* 차고 */
'.zn[data-z="gar"] .zn-sc{background:#d9dde4}',
'.zg-wall{position:absolute;left:0;right:0;top:0;height:62%;background:repeating-linear-gradient(90deg,#c6ccd6 0 38px,#bcc3ce 38px 40px)}',
'.zg-tl{position:absolute;left:8%;top:12%;font-size:34px;line-height:0}.zg-lamp{position:absolute;right:12%;top:0;width:40px;height:16px;background:#ffd23f;border:2px solid '+AO+';border-top:0;border-radius:0 0 20px 20px;box-shadow:0 16px 40px rgba(255,230,120,.8)}',
'.zg-floor{position:absolute;left:0;right:0;bottom:0;height:38%;background:#8b919c;border-top:2px solid '+AO+'}',
'.zg-lift{position:absolute;left:22%;right:22%;bottom:16%;height:8px;background:#ffb02e;border:2px solid '+AO+';border-radius:4px}',
'.zg-car{appearance:none;position:absolute;left:50%;bottom:19%;transform:translateX(-50%);padding:0;border:0;background:none}',
'.zg-v{display:block;font-size:min(30vw,128px);line-height:0}',
'.zg-dirt{position:absolute;inset:8% 6% 20%;pointer-events:none;background:radial-gradient(circle at 20% 40%,#7a5a3a 0 7%,transparent 8%),radial-gradient(circle at 55% 30%,#7a5a3a 0 6%,transparent 7%),radial-gradient(circle at 75% 60%,#6a4a2a 0 8%,transparent 9%),radial-gradient(circle at 38% 70%,#7a5a3a 0 5%,transparent 6%),radial-gradient(circle at 88% 35%,#7a5a3a 0 4%,transparent 5%)}',
'.zg-meter{position:absolute;left:8px;top:8px;display:flex;align-items:center;gap:5px;padding:4px 8px;border-radius:12px;background:#fff6e0;border:2px solid '+AO+';font-size:10px;font-weight:950}',
'.zg-meter span{width:70px;height:8px;border-radius:5px;background:#e9dcc0;border:1.5px solid '+AO+';overflow:hidden}.zg-meter i{display:block;height:100%;background:linear-gradient(90deg,#3fc3e8,#5fe0c0)}.zg-meter em{font-style:normal}',
'.zg-man{position:absolute;right:6%;bottom:14%;font-size:52px;line-height:0}',
'.zg-pal{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}',
'.zg-pc{appearance:none;display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 2px;border-radius:12px;border:2px solid '+AO+';background:#fff;color:'+AO+';font:inherit}',
'.zg-pc i{width:28px;height:18px;border-radius:6px;border:1.5px solid '+AO+'}.zg-pc b{font-size:11px;font-weight:950}.zg-pc small{font-size:9.5px;font-weight:800;opacity:.8}',
'.zg-pc.on{background:#fff1a8;box-shadow:0 0 0 2px #ffd23f}.zg-pc[aria-disabled="true"]{opacity:.55}',
'svg.zrb{filter:hue-rotate(200deg) saturate(1.8) brightness(1.1)}',
/* 거래소 */
'.zn[data-z="mkt"] .zn-sc{background:#111a2e}',
'.zm-board{position:absolute;left:8px;right:8px;top:8px;bottom:30%;border-radius:12px;border:2px solid #3a4a6a;background:#1a2440;padding:6px 8px;display:flex;flex-direction:column;color:#e8eefc}',
'.zm-tabs{display:flex;gap:4px}.zm-ft{appearance:none;width:34px;height:26px;border-radius:8px;border:1.5px solid #3a4a6a;background:#22304f;font-size:15px;padding:0}.zm-ft.on{background:#ffd23f;border-color:'+AO+'}',
'.zm-hd{display:flex;align-items:baseline;gap:8px;margin:4px 0 2px}.zm-hd b{font-size:12px;font-weight:950}.zm-hd span{margin-left:auto;font-size:14px;font-weight:950}.zm-hd .up{color:#4fe0a5}.zm-hd .dn{color:#ff6b7d}',
'.zm-ch{flex:1;min-height:0}.zm-ch svg{width:100%;height:100%;display:block}',
'.zm-tk{position:absolute;left:0;right:0;bottom:22%;height:20px;overflow:hidden;background:#ffd23f;border-top:2px solid '+AO+';border-bottom:2px solid '+AO+';color:'+AO+';font-size:11px;font-weight:950;line-height:16px;white-space:nowrap}',
'.zm-tk span{display:inline-block;padding-left:100%;animation:znTk 12s linear infinite}@keyframes znTk{to{transform:translateX(-100%)}}',
'.zm-tr{position:absolute;left:10px;bottom:0;display:flex;align-items:flex-end;gap:6px}.zm-man{font-size:46px;line-height:0}',
'.zm-say{margin:0 0 30px;padding:4px 8px;background:#fff;border:2px solid '+AO+';border-radius:10px;color:'+AO+';font-size:11px;font-weight:900}',
'.zm-ic{font-size:24px}',
'@media (prefers-reduced-motion:reduce){.zs-walk,.zs-cl,.zm-tk span,svg.zrb,.dk-map em{animation:none}}'
].join('\n');

/* ---------- 🏭 새벽 분류센터: 벨트 위 상자를 눌러 분류해요. 파손품은 그냥 보내야 해요 ---------- */
/* 경제 3판: 분류센터는 근무표(🎟️)로 한 번에 45초씩 일해요. 30분마다 1장, 최대 3장 */
var ZH_SHIFT=45000, ZH_TK_MS=1800000;
function znHubTk(now){
  if(!S||!S.zn) return; var z=ZS().hub; now=now||Date.now();
  if(z.tk>=3){ z.tkAt=now; return; }
  if(!z.tkAt) z.tkAt=now;
  var k=Math.floor((now-z.tkAt)/ZH_TK_MS); if(k>0){ z.tk=Math.min(3,z.tk+k); z.tkAt+=k*ZH_TK_MS; if(z.tk>=3) z.tkAt=now; }
}
function zhLeft(){ var z=ZS().hub; return lovLeft(Math.max(0,ZH_TK_MS-(Date.now()-z.tkAt))); }
function zhDur(){ return 4.6/(1+0.07*ZS().hub.spd); }
function zhGap(){ return 0.8/(1+0.08*ZS().hub.spd); }
function zhVal(){ return znRef()*0.035*(1+0.15*ZS().hub.val)*lovX('hub')*(lovDayIs('hub')?1.3:1); }
function zhBot(){ var v=svA(60,70,'<rect x="22" y="52" width="16" height="14" rx="2" fill="#5a6070"/><path d="M30 52 V30 L46 18" fill="none" stroke="#ffb02e" stroke-width="6" stroke-linecap="round"/><circle cx="30" cy="30" r="5" fill="#c9d1dc"/><path d="M46 18 L54 12 M46 18 L54 24" stroke-width="3" stroke-linecap="round"/><circle cx="26" cy="58" r="2" fill="#4fe0a5" stroke="none"/>'); return v; }
ZN_IMPL.hub={
  open:function(){ znHubTk(); T.zh={bx:[],at:0,combo:0,botAt:Date.now()+2500,id:0,end:0,got:0}; this.draw(); },
  close:function(){ var h=T.zh; if(h) h.bx.forEach(function(o){ if(o.anim){ o.anim.onfinish=null; o.anim.cancel(); } }); T.zh=null; },
  draw:function(){
    var sc=$('#znSc'); if(!sc) return; var z=ZS().hub;
    var shelf=''; for(var i=0;i<6;i++) shelf+='<i>'+arBox(i%3===2?'f':'c')+'</i>';
    sc.innerHTML='<div class="zh-wall"><div class="zh-shelf">'+shelf+'</div><span class="zh-sign">분류 A-3</span><span class="zh-clock" id="zhClk"></span></div>'+
      '<div class="zh-belt"><div class="zh-band"></div><div class="zh-roll"></div></div><div class="zh-lane" id="zhLane"></div>'+
      '<div class="zh-cage l"><b>서울</b></div><div class="zh-cage r"><b>지방</b></div>'+
      '<div class="zh-bot'+(z.bot?'':' off')+'" id="zhBot">'+zhBot()+'</div>'+
      '<div class="zh-cb" id="zhCb"></div><div class="zh-man">'+arPerson({shirt:'#ff9a3c',pants:'#2f3340',cap:'#2f7de1'})+'</div><div class="zx-mid" id="zhMid"></div>';
    sc.querySelector('.zh-band').style.animationDuration=(zhDur()/4).toFixed(2)+'s';
    if(!T.zh||!T.zh.end) this.idle(); this.paint();
  },
  idle:function(done){
    var m=$('#zhMid'), z=ZS().hub; if(!m) return; znHubTk();
    m.innerHTML='<div class="zx-card"><b>'+(done?'🏭 근무 끝!':'🏭 새벽 근무')+'</b>'+(done?'<strong>+'+won(done)+'</strong>':'<i>한 번에 '+(ZH_SHIFT/1000)+'초 동안 분류해요<br>⚠️ 파손품은 그냥 보내기</i>')+
      '<button type="button" class="zx-go" data-cg="znact" data-a="go"'+(z.tk>0?'':' aria-disabled="true"')+'>'+(done?'한 번 더':'근무 시작')+' <small>🎟️ '+z.tk+'/3</small></button>'+
      (z.tk>0?'':'<i class="zx-wait">다음 근무표까지 '+zhLeft()+'</i>')+'</div>';
    m.hidden=false;
  },
  paint:function(){
    var c=$('#zhCb'), h=T.zh; if(!c||!h) return;
    var t=h.combo>=3?('<b>'+h.combo+'</b> 연속 분류 · ×'+(1+Math.min(60,h.combo)*0.02).toFixed(2)):'';
    if(c.innerHTML!==t) c.innerHTML=t; c.hidden=!t;
    var k=$('#zhClk'); if(k){ var s=h.end?('⏱ '+Math.max(0,Math.ceil((h.end-Date.now())/1000))+'초'):(function(){ var d=new Date(); return ('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2); })(); if(k.textContent!==s) k.textContent=s; }
  },
  spawn:function(now){
    var lane=$('#zhLane'), h=T.zh; if(!lane||!h) return;
    var r=Math.random(), kind=r<0.06?'g':(r<0.085?'h':(r<0.11?'b':(r<0.25?'x':(r<0.34?'f':'c'))));
    var el=document.createElement('button'); el.type='button'; el.className='zt zh-bx k'+kind; el.setAttribute('aria-label',kind==='x'?'파손 상자':'택배 상자');
    el.innerHTML=arBox(kind==='x'||kind==='b'?'c':(kind==='h'?'v':kind))+(kind==='x'?'<em>⚠️</em>':'')+(kind==='g'?'<em>✨</em>':'')+(kind==='h'?'<em>💗</em>':'')+(kind==='b'?'<em>⚡</em>':'');
    var dur=zhDur(), W=lane.clientWidth||300; el.style.top=(Math.random()*10-5)+'px';
    var o={id:++h.id,el:el,k:kind,t0:now,dur:dur*1000}; el.setAttribute('data-id',o.id);
    lane.appendChild(el); h.bx.push(o);
    if(el.animate){ o.anim=el.animate([{transform:'translateX(-70px)'},{transform:'translateX('+(W+10)+'px)'}],{duration:dur*1000,easing:'linear',fill:'forwards'}); o.anim.onfinish=function(){ ZN_IMPL.hub.miss(o); }; }
    else { el.style.transform='translateX('+(W/2)+'px)'; setTimeout(function(){ ZN_IMPL.hub.miss(o); },dur*1000); }
  },
  rm:function(o){ var h=T.zh; if(!h) return; var i=h.bx.indexOf(o); if(i>=0) h.bx.splice(i,1); },
  miss:function(o){
    var h=T.zh; if(!h||h.bx.indexOf(o)<0) return; this.rm(o); if(o.el.parentNode) o.el.parentNode.removeChild(o.el);
    var sc=$('#znSc'); if(!sc) return; var r=sc.getBoundingClientRect();
    if(o.k==='x'){ znPop(sc,r.width-40,r.height*0.42,'잘 걸렀어요 👍','dim'); return; }
    if(h.combo>=5) znPop(sc,r.width-50,r.height*0.42,'놓쳤어요','dim');
    h.combo=0; this.paint();
  },
  sort:function(o,sc,x,y,bot){
    var h=T.zh, z=ZS().hub; this.rm(o);
    var el=o.el;
    var rr=el.getBoundingClientRect(), rs=sc.getBoundingClientRect();
    if(o.anim){ o.anim.onfinish=null; o.anim.cancel(); } el.style.transform='none'; el.style.left=(rr.left-rs.left)+'px'; el.style.top=(rr.top-rs.top)+'px'; el.classList.add('fly'); sc.appendChild(el);
    var toL=(rr.left-rs.left)<rs.width/2;
    if(!reduced()) an(el,{translateX:[0,(toL?rs.width*0.12:rs.width*0.85)-(rr.left-rs.left)],translateY:[0,rs.height*0.78-(rr.top-rs.top)],scale:[1,0.55],rotate:[0,toL?-30:30],duration:420,ease:'inQuad'});
    setTimeout(function(){ if(el.parentNode) el.parentNode.removeChild(el); },reduced()?0:430);
    h.combo++; z.n++; if(h.combo>z.best) z.best=h.combo;
    if(o.k==='b') h.combo+=3;
    var v=zhVal()*(1+Math.min(60,h.combo)*0.02)*(o.k==='g'?6:(o.k==='b'?4:(o.k==='h'?3:(o.k==='f'?1.6:1))));
    if(o.k==='h'&&S.love){ var mt=LOV_CH.filter(function(ch){ return S.love.c[ch.k]&&S.love.c[ch.k].m; }); if(mt.length){ var mc=mt[Math.floor(Math.random()*mt.length)]; lovGain(mc.k,1); znPop(sc,x,y-46,'💗 '+mc.n,''); } }
    if(o.k==='b') znPop(sc,x,y-46,'⚡ 콤보 +3','');
    if(!bot) msProg('hub',1);
    h.got+=v; znGain(v,sc,x,y-20,o.k==='g');
    if(o.k==='g'&&!reduced()) burst(x,y,8,['✨','⭐']);
    if(!bot){ if(h.combo%25===0){ sCombo(h.combo); banner('<b>📦 '+h.combo+'연속 분류!</b><i>센터장님이 엄지를 들었어요</i>','ach',1300); } vib(5); }
    this.paint();
  },
  tick:function(now){
    var h=T.zh; if(!h) return;
    if(!h.end){ var m=$('#zhMid'); if(m&&!m.hidden&&ZS().hub.tk<=0){ var w=m.querySelector('.zx-wait'); if(w) w.textContent='다음 근무표까지 '+zhLeft(); } return; }
    if(now>=h.end){ var g=h.got; h.end=0; h.combo=0; h.bx.slice().forEach(function(o){ if(o.anim){ o.anim.onfinish=null; o.anim.cancel(); } if(o.el.parentNode) o.el.parentNode.removeChild(o.el); }); h.bx=[]; this.idle(g||1); this.paint(); return; }
    var gap=zhGap()*1000; if(now-h.at>gap){ h.at=now; this.spawn(now); }
    var z=ZS().hub;
    if(z.bot&&now>h.botAt){
      h.botAt=now+Math.max(900,6000/z.bot);
      var sc=$('#znSc'), best=null, i, p;
      for(i=0;i<h.bx.length;i++){ if(h.bx[i].k==='x') continue; p=(now-h.bx[i].t0)/h.bx[i].dur; if(p>0.55&&p<0.95&&(!best||h.bx[i].t0<best.t0)) best=h.bx[i]; }
      if(best&&sc){ var b=$('#zhBot'); if(b&&!reduced()) an(b,{rotate:[0,-18,0],duration:360}); var rr=best.el.getBoundingClientRect(), rs=sc.getBoundingClientRect(); this.sort(best,sc,rr.left-rs.left+20,rr.top-rs.top,true); }
    }
    this.paint();
  },
  tap:function(e,sc){
    if(e.target.closest('.zx-go')) return;
    var b=e.target.closest('.zh-bx'); if(!b) return;
    var h=T.zh, id=+b.getAttribute('data-id'), o=null, i; if(!h) return;
    for(i=0;i<h.bx.length;i++) if(h.bx[i].id===id) o=h.bx[i]; if(!o) return;
    var p=znXY(e,sc);
    if(o.k==='x'){
      this.rm(o); if(o.anim){ o.anim.onfinish=null; o.anim.pause(); } b.classList.add('bad'); setTimeout(function(){ if(b.parentNode) b.parentNode.removeChild(b); },350);
      h.combo=0; znPop(sc,p[0],p[1]-30,'앗, 파손품이에요!','dim'); sBad(); vib([10,40,10]);
      if(!reduced()) an(sc,{translateX:[0,-6,6,-3,0],duration:260});
      this.paint(); return;
    }
    sTap(h.combo); this.sort(o,sc,p[0],p[1],false);
  },
  info:function(){ var z=ZS().hub; znHubTk(); return '<b>🏭 새벽 분류센터</b><span>🎟️ '+z.tk+'/3 · 분류 '+fmt(z.n)+'개 · 최고 '+z.best+'연속'+(z.bot?' · 로봇 '+z.bot+'대':'')+'</span>'; },
  panel:function(){
    var z=ZS().hub, h='';
    h+='<div class="zr-tip">근무표 1장으로 '+(ZH_SHIFT/1000)+'초 동안 일해요. 상자를 눌러 분류하고 ⚠️ 파손품은 그냥 보내요.</div>';
    h+=znRow({ic:'🎟️',n:'근무표 바로 받기',d:'30분마다 1장씩 저절로 차요',lv:null,cost:z.tk>=3?null:znCost(1.5,0),a:'tk',btn:'받기'});
    h+=znRow({ic:svA(40,40,'<rect x="4" y="16" width="32" height="10" rx="5" fill="#5a6070"/><circle cx="10" cy="21" r="3" fill="#c9d1dc"/><circle cx="20" cy="21" r="3" fill="#c9d1dc"/><circle cx="30" cy="21" r="3" fill="#c9d1dc"/><path d="M8 10 H30 M24 6 L30 10 L24 14" stroke-width="2.4" fill="none"/>'),n:'벨트 속도',d:'상자가 더 많이 와요',lv:z.spd,mx:10,cost:znCost(2.2,z.spd),a:'spd'});
    h+=znRow({ic:arBox('g'),n:'운임 협상',d:'분류할 때 받는 돈 +15%',lv:z.val,mx:20,cost:znCost(2,z.val,1.45),a:'val'});
    h+=znRow({ic:zhBot(),n:'분류 로봇',d:'알아서 분류하고, 배송 거리 자동 수익 +5%',lv:z.bot,mx:10,cost:znCost(4,z.bot,1.7),a:'bot'});
    return h;
  },
  act:function(a){
    var z=ZS().hub, h=T.zh;
    if(a==='go'){ znHubTk(); if(!h||h.end||z.tk<=0) return false; if(z.tk>=3) z.tkAt=Date.now(); z.tk--; h.end=Date.now()+ZH_SHIFT; h.got=0; h.combo=0; h.at=0; h.botAt=Date.now()+1500; var m=$('#zhMid'); if(m){ m.hidden=true; m.innerHTML=''; } return true; }
    if(a==='tk'){ znHubTk(); if(z.tk>=3) return false; var c0=znCost(1.5,0); if(S.m<c0) return false; S.m-=c0; z.tk++; if(h&&!h.end) this.idle(); return true; }
    var mx={spd:10,val:20,bot:10}[a]; if(mx==null||z[a]>=mx) return false;
    var c=znCost({spd:2.2,val:2,bot:4}[a],z[a],{spd:1.55,val:1.45,bot:1.7}[a]); if(S.m<c) return false;
    S.m-=c; z[a]++; T.calcDirty=true; calc();
    var sc=$('#znSc'); if(sc){ var r=sc.getBoundingClientRect(); znPop(sc,r.width/2,r.height*0.3,a==='spd'?'벨트가 빨라져요!':(a==='val'?'운임 올랐어요!':'로봇 출근!'),'big'); }
    if(a==='spd'||a==='bot') this.draw();
    return true;
  }
};

/* ---------- 🏁 골목 배송 레이스: 25초 동안 3차선을 오가며 상자를 줍고 장애물은 피해요 ---------- */
var ZX_SEC=25, ZX_TK_MS=1800000;
function zxMaxTk(){ return 3+ZS().race.tank; }
function znRaceTk(now){
  if(!S||!S.zn) return; var r=ZS().race, mx=zxMaxTk(); now=now||Date.now();
  if(r.tk>=mx){ r.tkAt=now; return; }
  if(!r.tkAt) r.tkAt=now;
  var k=Math.floor((now-r.tkAt)/ZX_TK_MS); if(k>0){ r.tk=Math.min(mx,r.tk+k); r.tkAt+=k*ZX_TK_MS; if(r.tk>=mx) r.tkAt=now; }
}
function zxVan(){ return svA(40,64,'<rect x="6" y="6" width="28" height="54" rx="8" fill="#ffd23f"/><rect x="10" y="10" width="20" height="12" rx="3" fill="#8fd0ff"/><rect x="10" y="26" width="20" height="28" rx="2" fill="#fff4c2"/><path d="M14 34 H26 M14 40 H26 M14 46 H26" stroke-width="1.6"/><rect x="2" y="14" width="5" height="10" rx="2" fill="#2f3340"/><rect x="33" y="14" width="5" height="10" rx="2" fill="#2f3340"/><rect x="2" y="42" width="5" height="10" rx="2" fill="#2f3340"/><rect x="33" y="42" width="5" height="10" rx="2" fill="#2f3340"/>'); }
function zxCar(c){ return svA(40,64,'<rect x="7" y="6" width="26" height="52" rx="9" fill="'+c+'"/><rect x="11" y="14" width="18" height="10" rx="3" fill="#2f3a52"/><rect x="11" y="38" width="18" height="9" rx="3" fill="#2f3a52"/>'); }
function zxCone(){ return svA(40,40,'<path d="M20 4 L30 34 H10Z" fill="#ff7a2e"/><path d="M15 20 H25 M13 27 H27" stroke="#fff" stroke-width="3"/><rect x="6" y="33" width="28" height="4" rx="2" fill="#5a6070"/>'); }
ZN_IMPL.race={
  open:function(){ znRaceTk(); this.draw(); },
  close:function(){ this.stop(true); },
  draw:function(){
    var sc=$('#znSc'); if(!sc) return;
    sc.innerHTML='<div class="zx-side l"></div><div class="zx-side r"></div><div class="zx-road"><div class="zx-lines"><i></i><i></i></div></div><div class="zx-objs" id="zxObjs"></div>'+
      '<div class="zx-van" id="zxVan">'+zxVan()+'</div><div class="zx-hud" id="zxHud"></div><div class="zx-mid" id="zxMid"></div>';
    this.lane=1; this.place(); this.idle();
  },
  idle:function(){
    var m=$('#zxMid'), r=ZS().race; if(!m) return;
    m.innerHTML='<div class="zx-card"><b>🏁 골목 배송 레이스</b><i>왼쪽·오른쪽을 눌러 차선을 바꿔요<br>📦 줍고 🚧 피하기 · '+ZX_SEC+'초</i>'+
      '<button type="button" class="zx-go" data-cg="znact" data-a="go"'+(r.tk>0?'':' aria-disabled="true"')+'>출발! <small>🎟️ '+r.tk+'/'+zxMaxTk()+'</small></button>'+
      (r.tk>0?'':'<i class="zx-wait">다음 티켓까지 '+this.left()+'</i>')+(r.best?'<em>최고 기록 '+r.best+'개</em>':'')+'</div>';
    m.hidden=false; var hd=$('#zxHud'); if(hd) hd.innerHTML='';
  },
  left:function(){ var r=ZS().race, ms=Math.max(0,ZX_TK_MS-(Date.now()-r.tkAt)); return lovLeft(ms); },
  place:function(){ var v=$('#zxVan'); if(v) v.style.left=(20+this.lane*30)+'%'; },
  go:function(){
    var r=ZS().race; znRaceTk(); if(T.zx||r.tk<=0) return false;
    if(r.tk>=zxMaxTk()) r.tkAt=Date.now();
    r.tk--; r.runs++;
    var m=$('#zxMid'); if(m){ m.hidden=true; m.innerHTML=''; }
    var self=this, sc=$('#znSc'); if(sc) sc.classList.add('run');
    T.zx={t0:performance.now()+1500,last:0,objs:[],spawn:0,score:0,hit:0,raf:0,end:0,cd:3};
    this.count(3);
    T.zx.raf=requestAnimationFrame(function f(t){ if(!T.zx) return; self.frame(t); if(T.zx&&!T.zx.end) T.zx.raf=requestAnimationFrame(f); });
    return true;
  },
  count:function(n){
    var m=$('#zxMid'); if(!m||!T.zx) return;
    m.hidden=false; m.innerHTML='<div class="zx-cd">'+(n>0?n:'GO!')+'</div>'; sCount(n<=0);
    if(!reduced()) an(m.firstChild,{scale:[1.8,1],opacity:[0,1],duration:300,ease:'outBack'});
    var self=this; if(n>0) setTimeout(function(){ self.count(n-1); },500); else setTimeout(function(){ if(T.zx&&!T.zx.end){ m.hidden=true; m.innerHTML=''; } },400);
  },
  frame:function(t){
    var x=T.zx, objs=$('#zxObjs'), sc=$('#znSc'); if(!objs||!sc){ this.stop(true); return; }
    var dt=x.last?Math.min(0.05,(t-x.last)/1000):0; x.last=t;
    var el=(t-x.t0)/1000; if(el<0){ this.hud(ZX_SEC); return; }
    var left=ZX_SEC-el-x.hit*3+(x.bonus||0); if(x.inv&&performance.now()>x.inv){ x.inv=0; var iv=$('#zxVan'); if(iv) iv.classList.remove('inv'); } if(left<=0){ this.finish(); return; }
    var H=sc.clientHeight, spd=H*(0.55+el*0.022), z=ZS().race;
    x.spawn-=dt; if(x.spawn<=0){ x.spawn=Math.max(0.32,0.62-el*0.008); this.add(objs,H); }
    var vanY=H-78, i, o;
    for(i=x.objs.length-1;i>=0;i--){
      o=x.objs[i]; o.y+=spd*dt;
      if(o.k==='p'||o.k==='g'){ var pull=Math.abs(o.l-this.lane)===1&&o.y>vanY-120&&o.mag; if(pull){ o.l=this.lane; o.el.style.left=(20+o.l*30)+'%'; } }
      o.el.style.transform='translate(-50%,'+o.y.toFixed(1)+'px)';
      if(o.l===this.lane&&o.y>vanY-34&&o.y<vanY+40){ this.hitObj(o,sc,vanY); x.objs.splice(i,1); o.el.parentNode&&o.el.parentNode.removeChild(o.el); continue; }
      if(o.y>H+40){ x.objs.splice(i,1); o.el.parentNode&&o.el.parentNode.removeChild(o.el); }
    }
    this.hud(left);
  },
  add:function(objs,H){
    var x=T.zx, z=ZS().race, r=Math.random(), k=r<0.07?'g':(r<0.095?'s':(r<0.12?'t':(r<0.55?'p':(r<0.8?'c':'v')))), l=Math.floor(Math.random()*3);
    var e=document.createElement('i'); e.className='zx-o k'+k; e.style.left=(20+l*30)+'%';
    e.innerHTML=k==='s'?'<b class="zx-pu">⭐</b>':k==='t'?'<b class="zx-pu">⏱️</b>':k==='p'?arBox('c'):(k==='g'?arBox('g'):(k==='c'?zxCone():zxCar(['#ff5d6c','#5f7dff','#5fbf5a'][Math.floor(Math.random()*3)])));
    objs.appendChild(e);
    x.objs.push({el:e,k:k,l:l,y:-50,mag:Math.random()<0.1*z.mag});
  },
  hitObj:function(o,sc,vanY){
    var x=T.zx, w=sc.clientWidth, px=w*(0.2+this.lane*0.3);
    if(o.k==='s'){ x.inv=performance.now()+4000; znPop(sc,px,vanY-30,'⭐ 4초 무적!','big'); sCoin(); vib(6); var vv=$('#zxVan'); if(vv) vv.classList.add('inv'); return; }
    if(o.k==='t'){ x.bonus=(x.bonus||0)+2; znPop(sc,px,vanY-30,'⏱️ +2초','big'); sCoin(); vib(6); return; }
    if(x.inv&&performance.now()<x.inv&&o.k!=='p'&&o.k!=='g'){ x.score+=1; znPop(sc,px,vanY-40,'💥 쾅! +1📦','big'); sTap(x.score); return; }
    if(o.k==='p'||o.k==='g'){ var n=o.k==='g'?5:1; x.score+=n; znPop(sc,px,vanY-30,'+'+n+'📦',o.k==='g'?'big':''); sTap(x.score); vib(4); }
    else { x.hit++; znPop(sc,px,vanY-40,'쿵! -3초','dim'); sBad(); vib([20,30,20]); var v=$('#zxVan'); if(v&&!reduced()) an(v,{rotate:[0,-14,10,0],duration:360}); if(!reduced()) an(sc,{translateX:[0,-7,7,-3,0],duration:280}); }
  },
  hud:function(left){
    var h=$('#zxHud'), x=T.zx; if(!h||!x) return;
    var s='<span>⏱️ <b>'+Math.max(0,Math.ceil(left))+'</b>초</span><span>📦 <b>'+x.score+'</b></span>';
    if(h.innerHTML!==s) h.innerHTML=s;
  },
  finish:function(){
    var x=T.zx; if(!x||x.end) return; x.end=1;
    var z=ZS().race, sc=$('#znSc'), nb=x.score>z.best;
    var v=znRef()*0.22*Math.max(1,x.score)*(1+0.1*z.boost)*(lovDayIs('race')?1.5:1); msProg('race',1); var iv2=$('#zxVan'); if(iv2) iv2.classList.remove('inv');
    earn(v); if(nb) z.best=x.score; T.calcDirty=true; calc(); save(); touch(true); paintTop(true);
    var self=this; setTimeout(function(){
      self.clear(); if(sc) sc.classList.remove('run');
      var m=$('#zxMid'); if(!m) return; m.hidden=false;
      m.innerHTML='<div class="zx-card"><b>'+(nb?'🏆 새 기록!':'🏁 도착!')+'</b><i>상자 '+x.score+'개 · 부딪힘 '+x.hit+'번</i><strong>+'+won(v)+'</strong>'+(nb?'<em>최고 기록이 오르면 터치 수익도 올라가요</em>':'')+
        '<button type="button" class="zx-go" data-cg="znact" data-a="go"'+(z.tk>0?'':' aria-disabled="true"')+'>한 판 더 <small>🎟️ '+z.tk+'/'+zxMaxTk()+'</small></button></div>';
      if(!reduced()) an(m.firstChild,{scale:[0.7,1],opacity:[0,1],duration:420,ease:'outBack'});
      sWin(); if(nb&&!reduced()&&sc){ var r=sc.getBoundingClientRect(); burst(r.width/2,r.height*0.4,12,['🏆','✨','📦']); }
      T.zx=null; znPanel(true);
    },500);
  },
  clear:function(){ var o=$('#zxObjs'); if(o) o.innerHTML=''; },
  stop:function(silent){ var x=T.zx; if(!x) return; cancelAnimationFrame(x.raf); x.end=1; T.zx=null; this.clear(); },
  tick:function(){ if(!T.zx){ var m=$('#zxMid'); if(m&&!m.hidden&&ZS().race.tk<=0){ var w=m.querySelector('.zx-wait'); if(w) w.textContent='다음 티켓까지 '+this.left(); } } },
  tap:function(e,sc){
    if(e.target.closest('.zx-go')) return;
    if(!T.zx||T.zx.end) return;
    var p=znXY(e,sc); this.lane=Math.max(0,Math.min(2,this.lane+(p[0]<p[2].width/2?-1:1))); this.place(); sClick();
  },
  info:function(){ var z=ZS().race; return '<b>🏁 골목 배송 레이스</b><span>🎟️ '+z.tk+'/'+zxMaxTk()+' · 최고 '+z.best+'개 · 터치 +'+Math.min(50,Math.floor(z.best/5))+'%</span>'; },
  panel:function(){
    var z=ZS().race, h='';
    if(T.zx) return '<div class="zr-tip">달리는 중이에요. 화면 왼쪽·오른쪽을 눌러 차선을 바꿔요.</div>';
    h+=znRow({ic:'🎟️',n:'티켓 바로 충전',d:'30분마다 1장씩 저절로 차요',lv:null,cost:z.tk>=zxMaxTk()?null:znCost(1.5,0),a:'tk',btn:'충전'});
    h+=znRow({ic:svA(40,40,'<path d="M8 28 Q20 4 32 28" fill="none" stroke="#ff7a2e" stroke-width="5"/><path d="M14 30 L20 18 L26 30" fill="#ffd23f"/>'),n:'부스터 엔진',d:'레이스 보상 +10%',lv:z.boost,mx:10,cost:znCost(2.4,z.boost),a:'boost'});
    h+=znRow({ic:svA(40,40,'<path d="M10 8 V22 A10 10 0 0 0 30 22 V8 H24 V22 A4 4 0 0 1 16 22 V8Z" fill="#ff5d6c"/><rect x="10" y="6" width="6" height="5" fill="#c9d1dc"/><rect x="24" y="6" width="6" height="5" fill="#c9d1dc"/>'),n:'상자 자석',d:'옆 차선 상자를 끌어와요 +10%',lv:z.mag,mx:10,cost:znCost(2.2,z.mag),a:'mag'});
    h+=znRow({ic:svA(40,40,'<rect x="10" y="8" width="20" height="26" rx="3" fill="#5fbf5a"/><rect x="14" y="4" width="8" height="6" fill="#5a6070"/><path d="M16 22 H24 M20 18 V26" stroke="#fff" stroke-width="3"/>'),n:'예비 연료통',d:'티켓 최대 +1장',lv:z.tank,mx:4,cost:znCost(5,z.tank,2),a:'tank'});
    return h;
  },
  act:function(a){
    var z=ZS().race, c;
    if(a==='go') return this.go();
    if(a==='tk'){ if(z.tk>=zxMaxTk()) return false; c=znCost(1.5,0); if(S.m<c) return false; S.m-=c; z.tk++; if(!T.zx) this.idle(); return true; }
    var mx={boost:10,mag:10,tank:4}[a]; if(mx==null||z[a]>=mx) return false;
    c=znCost({boost:2.4,mag:2.2,tank:5}[a],z[a],a==='tank'?2:1.55); if(S.m<c) return false;
    S.m-=c; z[a]++; if(a==='tank') z.tk++; if(!T.zx) this.idle();
    return true;
  }
};
var AO2='#2b1d16';
var ZN_CSS2=[
'.zr-tip{font-size:11px;font-weight:800;padding:6px 9px;margin-bottom:6px;border-radius:10px;background:#fff1c8;border:1.5px dashed rgba(43,29,22,.35)}',
/* 분류센터 */
'.zn[data-z="hub"] .zn-sc{background:#4a4f5c}',
'.zh-wall{position:absolute;left:0;right:0;top:0;height:46%;background:linear-gradient(#3b404c,#4a505e);border-bottom:3px solid '+AO2+'}',
'.zh-shelf{position:absolute;left:4%;right:30%;top:14%;display:flex;gap:2px;padding:4px 6px 2px;border-bottom:5px solid #c9a16b;font-size:26px;line-height:0;opacity:.85}',
'.zh-sign{position:absolute;right:6%;top:12%;padding:3px 8px;border-radius:6px;background:#ffd23f;color:'+AO2+';font-size:11px;font-weight:950;border:2px solid '+AO2+'}',
'.zh-clock{position:absolute;right:6%;top:38%;padding:2px 7px;border-radius:6px;background:#111;color:#ff5d6c;font:900 13px ui-monospace,Menlo,monospace;letter-spacing:1px}',
'.zh-belt{position:absolute;left:-4%;right:-4%;top:46%;height:62px;margin-top:-6px;background:#2f3340;border:3px solid '+AO2+';border-radius:10px;overflow:hidden}',
'.zh-band{position:absolute;left:0;top:6px;bottom:6px;width:200%;background:repeating-linear-gradient(90deg,#3d4250 0 22px,#353a47 22px 26px);animation:zhBand 1.2s linear infinite}',
'@keyframes zhBand{from{transform:translateX(-52px)}to{transform:translateX(0)}}',
'.zh-roll{position:absolute;left:0;right:0;bottom:-2px;height:8px;background:repeating-linear-gradient(90deg,#9aa5b8 0 8px,#5a6070 8px 16px)}',
'.zh-lane{position:absolute;left:0;right:0;top:46%;height:56px;margin-top:-2px}',
'.zh-bx{appearance:none;position:absolute;left:0;top:0;width:58px;height:58px;padding:0;border:0;background:none;font-size:52px;line-height:0;touch-action:manipulation;-webkit-tap-highlight-color:transparent}',
'.zh-bx em{position:absolute;left:50%;top:-4px;transform:translateX(-50%);font-style:normal;font-size:18px;line-height:1}',
'.zh-bx.kx svg{opacity:.9}.zh-bx.kx::after{content:"";position:absolute;left:12px;right:12px;top:24px;height:6px;background:#e0462f;border-radius:3px;transform:rotate(-14deg)}',
'.zh-bx.bad{opacity:.35;transform:scale(.8)!important;transition:opacity .3s}',
'.zh-bx.fly{pointer-events:none;z-index:6}',
'.zh-cage{position:absolute;bottom:4%;width:30%;height:26%;border:3px solid '+AO2+';border-radius:8px;background:repeating-linear-gradient(90deg,rgba(255,255,255,.25) 0 2px,transparent 2px 10px),#5b6372}',
'.zh-cage.l{left:5%}.zh-cage.r{right:5%}',
'.zh-cage b{position:absolute;left:50%;top:-12px;transform:translateX(-50%);padding:1px 8px;border-radius:7px;background:#fff6e0;color:'+AO2+';font-size:10.5px;font-weight:950;border:2px solid '+AO2+';white-space:nowrap}',
'.zh-bot{position:absolute;right:2%;top:16%;font-size:58px;line-height:0;transform-origin:50% 90%}.zh-bot.off{display:none}',
'.zh-man{position:absolute;left:44%;bottom:3%;font-size:46px;line-height:0}',
'.zh-cb{position:absolute;left:50%;top:6px;transform:translateX(-50%);padding:3px 10px;border-radius:12px;background:#ffd23f;color:'+AO2+';font-size:11px;font-weight:900;border:2px solid '+AO2+';white-space:nowrap}.zh-cb b{font-size:14px}',
/* 레이스 */
'.zn[data-z="race"] .zn-sc{background:#5fbf5a}',
'.zx-side{position:absolute;top:0;bottom:0;width:8%;background:repeating-linear-gradient(#4aa046 0 18px,#57b052 18px 36px)}.zx-side.l{left:0}.zx-side.r{right:0}',
'.zx-road{position:absolute;top:0;bottom:0;left:8%;right:8%;background:#4b505c;border-left:4px solid #fff;border-right:4px solid #fff;overflow:hidden}',
'.zx-lines{position:absolute;left:0;right:0;top:-80px;bottom:0}.zx-lines i{position:absolute;top:0;bottom:0;width:4px;margin-left:-2px;background:repeating-linear-gradient(rgba(255,255,255,.8) 0 26px,transparent 26px 40px)}.zx-lines i:first-child{left:33.3%}.zx-lines i+i{left:66.6%}',
'.zn-sc.run .zx-lines{animation:zxLn .35s linear infinite}@keyframes zxLn{to{transform:translateY(40px)}}',
'.zx-objs{position:absolute;inset:0;pointer-events:none}',
'.zx-o{position:absolute;top:0;font-size:40px;line-height:0;font-style:normal;will-change:transform}.zx-o.kv{font-size:52px}',
'.zx-van{position:absolute;bottom:14px;transform:translateX(-50%);font-size:58px;line-height:0;transition:left .12s ease-out;z-index:3}',
'.zx-hud{position:absolute;left:50%;top:6px;transform:translateX(-50%);display:flex;gap:8px;z-index:4}.zx-hud span{padding:3px 10px;border-radius:12px;background:rgba(255,246,224,.95);color:'+AO2+';font-size:12px;font-weight:850;border:2px solid '+AO2+'}.zx-hud b{font-size:15px}',
'.zx-mid{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;z-index:5;pointer-events:none}',
'.zx-card{pointer-events:auto;display:flex;flex-direction:column;align-items:center;gap:5px;max-width:84%;padding:12px 16px;border-radius:16px;background:#fff6e0;color:'+AO2+';border:3px solid '+AO2+';box-shadow:0 5px 0 rgba(43,29,22,.35);text-align:center}',
'.zx-card b{font-size:16px;font-weight:950}.zx-card i{font-style:normal;font-size:11.5px;font-weight:750;line-height:1.45}.zx-card em{font-style:normal;font-size:10.5px;font-weight:850;color:#a0581d}.zx-card strong{font-size:20px;font-weight:950;color:#16a06b}',
'.zx-go{appearance:none;display:flex;align-items:center;gap:6px;margin-top:3px;padding:8px 22px;border-radius:14px;background:#ff7a2e;color:#fff;font-size:16px;font-weight:950;border:2.5px solid '+AO2+';box-shadow:0 4px 0 '+AO2+'}',
'.zx-go small{font-size:11px;font-weight:850}.zx-go:active{transform:translateY(3px);box-shadow:0 1px 0 '+AO2+'}.zx-go[aria-disabled="true"]{background:#cfc6b4;color:#7a6c5a}',
'.zx-cd{font-size:64px;font-weight:950;color:#fff;-webkit-text-stroke:5px '+AO2+';paint-order:stroke fill}'
].join('\n');

/* ---------- 💕 데이트 골목: 동네 사람을 만나고, 선물하고, 데이트해서 호감도를 올려요. 사이가 깊어질수록 배송에 힘이 붙어요 (사람·대사·그림 모두 이 게임만의 것) ---------- */
var LOV_LV=[0,15,35,60,100], LOV_LN=['처음 만남','아는 사이','친구','썸','연인'], LOV_B=[0,0.03,0.06,0.12,0.2], LOV_PK=[0,1,2,3,5];
var LOV_G=[
  {k:'coffee',ic:'☕',n:'따뜻한 캔커피',m:0.6},
  {k:'cake',ic:'🍰',n:'조각 케이크',m:1.5},
  {k:'flower',ic:'💐',n:'작은 꽃다발',m:3},
  {k:'book',ic:'📚',n:'요즘 인기 소설',m:5}
];
var LOV_CH=[
  {k:'harin',n:'하린',job:'모퉁이 꽃집 사장',st:2,bk:'cps',bn:'자동 수익',c:'#ff8fc3',p:{coffee:1,cake:1,flower:2,book:0},
    lk:{skin:'#f4c8a0',shirt:'#ffb3d1',pants:'#6b4a7a',hair:'#3a2a20'},hx:'<path d="M14 14 Q12 30 16 38 L20 30 Q16 24 17 15Z M34 14 Q36 30 32 38 L28 30 Q32 24 31 15Z" fill="#3a2a20"/><circle cx="31" cy="9" r="2.6" fill="#ffd23f" stroke-width="1.2"/>',
    meet:[['harin','어머, 꽃 상자가 떨어질 뻔했는데 잡아 주셨네요!'],['me','괜찮아요? 안까지 들어 드릴게요.'],['harin','고마워요. 하린이에요. 자주 봐요, 기사님.']],
    hi:[['어서 오세요. 꽃 보러 오셨어요?','택배 기사님이시구나. 늘 바빠 보이시던데.'],['오늘은 프리지어가 예쁘게 폈어요.','기사님 오토바이 소리, 이제 멀리서도 알아요.'],['점심은 드셨어요? 아직이면 같이 먹어요.','기사님 덕분에 꽃 배달 걱정이 없어요.'],['오늘 안 오시나 계속 문 쪽만 봤어요.','이 꽃은 팔 거 아니에요. 기사님 거예요.'],['오늘도 무사히 돌아와요. 기다릴게요.','우리 가게 앞이 제일 좋은 쉼터죠?']],
    dt:[
      {pl:'🌸 강변 꽃길 산책',q:'꽃 중에 뭐가 제일 좋아요? 맞혀 보세요.',o:[['하린 씨가 고른 꽃이면 다 좋아요.',2,'그런 대답은 반칙이에요.'],['장미요! 제일 유명하잖아요.',1,'흔하지만 예쁘죠, 장미.'],['꽃은 금방 시들어서 별로예요.',0,'아… 그렇구나.']]},
      {pl:'🍜 골목 칼국수집',q:'저 사실 매운 거 잘 못 먹어요. 기사님은요?',o:[['그럼 순한 맛으로 같이 먹어요.',2,'배려해 주는 거 다 보여요.'],['전 제일 매운 걸로 할게요!',1,'용감하시네요. 한 입만요?'],['매운 것도 못 먹어요?',0,'조금 서운해요.']]},
      {pl:'🌙 꽃집 마감 정리',q:'마감 정리, 도와줄래요? 금방 끝나요.',o:[['물론이죠. 화분부터 옮길게요.',2,'같이 하니까 하나도 안 힘들어요.'],['옆에서 응원할게요!',1,'응원은… 고마워요.'],['피곤해서 먼저 갈게요.',0,'아, 네… 조심히 가요.']]}
    ]},
  {k:'seojun',n:'서준',job:'편의점 야간 점장',st:2,bk:'tap',bn:'터치 수익',c:'#5fa8ff',p:{coffee:2,cake:1,flower:0,book:1},
    lk:{skin:'#f4c8a0',shirt:'#5fa8ff',pants:'#2f3340',hair:'#1f1a17'},hx:'<path d="M15 12 L19 5 L22 11 L26 4 L28 11 L33 7 L33 14Z" fill="#1f1a17"/><rect x="21" y="30" width="7" height="4" rx="1" fill="#fff" stroke-width="1.2"/>',
    meet:[['seojun','기사님! 택배 받으러 나왔다가 문이 잠겼어요…'],['me','같이 열쇠 찾아 드릴게요.'],['seojun','은인이네요. 서준이에요. 컵라면은 제가 쏩니다!']],
    hi:[['어서 오세요~ 삼각김밥 1+1이에요.','새벽에도 일하세요? 우리 동지네요.'],['기사님 의자 하나 놔뒀어요. 쉬다 가요.','오늘 몇 개 배송했어요? 난 컵라면 50개 팔았어요.'],['새벽 3시 편의점 친구, 이제 공식이에요.','이 도시락 새 거예요. 드시고 가요.'],['기사님 오는 시간 맞춰서 핫바 데워 놨어요.','요즘 기사님 생각하다 계산을 틀렸어요.'],['퇴근하면 같이 해 뜨는 거 보러 가요.','내 가게 VIP 1호는 평생 기사님이에요.']],
    dt:[
      {pl:'🌅 새벽 해돋이',q:'해 뜨는 거 같이 보네요. 무슨 소원 빌래요?',o:[['오늘 같은 날이 자주 오기를.',2,'저도 그 소원 할래요.'],['복권 1등이요!',1,'ㅋㅋ 당첨되면 반반!'],['소원 같은 건 안 믿어요.',0,'에이, 분위기 깨지 마요.']]},
      {pl:'🎮 동네 오락실',q:'인형 뽑기 대결! 지는 사람이 라면 사기?',o:[['좋아요, 진심으로 갑니다.',2,'그 눈빛 뭐예요, 설레게.'],['일부러 져 줄게요.',1,'봐주는 거 다 티 나요.'],['돈 아까워요, 그냥 가요.',0,'알겠어요…']]},
      {pl:'🏪 신상 꿀조합 시식',q:'내가 만든 꿀조합이에요. 먹어 봐요!',o:[['이거 정식 메뉴로 팔아요!',2,'진짜요? 기사님 이름 붙일게요!'],['음, 독특한 맛이네요.',1,'솔직해서 좋네요.'],['이게 뭐예요, 으악.',0,'상처받았어요…']]}
    ]},
  {k:'yuna',n:'유나',job:'골목 카페 바리스타',st:3,bk:'del',bn:'배송 보상',c:'#ffd23f',p:{coffee:0,cake:2,flower:1,book:1},
    lk:{skin:'#f4c8a0',shirt:'#ffe08a',pants:'#7a5a3c',hair:'#8a5a3b'},hx:'<circle cx="35" cy="11" r="5.4" fill="#8a5a3b"/><path d="M16 30 H32 V40 H16Z" fill="#7a5a3c" stroke-width="1.6"/>',
    meet:[['yuna','앗! 원두 상자 기다렸어요! 기사님 최고!'],['me','무거우니까 안까지 옮겨 드릴게요.'],['yuna','저 유나예요! 다음엔 커피 공짜예요!']],
    hi:[['안녕하세요! 첫 손님은 샷 추가 서비스!','상자 많네요! 커피 한 잔 하고 가요!'],['기사님 단골 메뉴 외웠어요. 아아 연하게!','오늘 라떼 그림은 택배 상자 모양이에요!'],['쉬는 날 뭐 해요? 저 원두 사러 가는데!','기사님 웃는 거 보면 손님들도 웃어요.'],['이 하트 라떼는 기사님한테만 그려요.','오늘 마감하고 잠깐 산책할래요?'],['메뉴판에 기사님 이름 붙였어요!','오늘도 힘내요. 제 응원 한 샷 추가!']],
    dt:[
      {pl:'☕ 원두 시장 구경',q:'이 원두 향 맡아 봐요! 어떤 느낌이에요?',o:[['유나 씨 웃음처럼 상큼해요.',2,'뭐예요~ 얼굴 빨개졌잖아요!'],['고소하네요.',1,'오, 코 좋으시네요!'],['커피는 다 똑같던데요.',0,'에엥… 다 달라요!']]},
      {pl:'🎡 놀이공원 관람차',q:'꼭대기예요! 무서워요?',o:[['옆에 있으니까 하나도 안 무서워요.',2,'…저도요.'],['살짝 무서워요, 하하.',1,'귀엽다, 손 잡아 줄게요.'],['빨리 내리고 싶어요.',0,'그럼 다음엔 회전목마 타요.']]},
      {pl:'🎨 라떼 그림 수업',q:'기사님도 그려 봐요! 뭐 그릴 거예요?',o:[['유나 씨 얼굴이요.',2,'못생기게 그리면 안 돼요!'],['택배 상자요!',1,'역시 기사님답다!'],['그냥 마실래요.',0,'흥, 재미없어.']]}
    ]},
  {k:'taeo',n:'태오',job:'동네 체육관 코치',st:4,bk:'peak',bn:'피크 시간',c:'#5fbf5a',p:{coffee:1,cake:0,flower:1,book:2},
    lk:{skin:'#e9b48a',shirt:'#5fbf5a',pants:'#22252c',hair:'#3a2a20'},hx:'<path d="M14 12 H34" stroke="#ff5d6c" stroke-width="3.4"/><path d="M8 30 Q12 26 14 32 M40 30 Q36 26 34 32" fill="none" stroke-width="2.4"/>',
    meet:[['taeo','상자 드는 자세 좋은데요? 운동하세요?'],['me','배송이 곧 운동이죠, 하하.'],['taeo','태오예요. 체육관 코치! 언제든 놀러 와요.']],
    hi:[['오, 그 팔! 상자 많이 드는 분이죠?','허리 조심해요. 무릎 굽혀서 드는 거 알죠?'],['스트레칭 3분만 같이 해요. 배송이 달라져요!','계단 몇 층 올랐어요? 오늘 운동 끝이네!'],['이번 주말 동네 마라톤, 같이 뛸래요?','기사님은 제 최고의 회원이에요. 진짜로.'],['운동 말고, 그냥 얼굴 보고 싶어서 왔어요.','기사님 걸음에 맞춰 뛰는 게 제일 좋아요.'],['평생 같이 뛰어요. 오르막도 내리막도.','오늘 배송 끝나면 저녁 사 줄게요.']],
    dt:[
      {pl:'🏃 강변 달리기',q:'5킬로 남았어요! 힘들면 걸을까요?',o:[['끝까지 같이 뛰어요!',2,'역시! 제 짝꿍답네요.'],['조금만 쉬었다 가요.',1,'좋아요, 쉬는 것도 운동!'],['택시 타고 가요.',0,'택시는 반칙이에요.']]},
      {pl:'🧗 실내 클라이밍',q:'제가 밑에서 잡아 줄게요. 믿죠?',o:[['태오 씨니까 믿어요.',2,'그 말 들으니까 힘이 나요.'],['조금 무섭지만 해 볼게요.',1,'용기 좋아요!'],['높은 데 무서워서 안 할래요.',0,'아, 그럼 구경해요.']]},
      {pl:'🍳 건강 요리 교실',q:'닭가슴살 요리, 맛 어때요?',o:[['태오 씨가 해 줘서 제일 맛있어요.',2,'매일 해 줄 수도 있는데.'],['담백하고 좋네요.',1,'건강한 맛이죠!'],['소스 좀 더 주세요…',0,'칼로리… 아니, 알겠어요.']]}
    ]}
];
/* 매일 바뀌는 동네 소식: 날짜마다 하나, 모두에게 같아요 */
var LOV_DAY=[
  {k:'love',ic:'💘',n:'데이트하기 좋은 날',d:'호감도 ×1.5'},
  {k:'rush',ic:'📦',n:'택배 대란',d:'피크 게이지 1.5배 빨리'},
  {k:'sale',ic:'🛍️',n:'선물 할인의 날',d:'선물·데이트 30% 할인'},
  {k:'night',ic:'🌙',n:'야간 수당',d:'자동 수익 +15%'},
  {k:'fit',ic:'💪',n:'컨디션 최고',d:'터치 수익 +15%'},
  {k:'tip',ic:'🚚',n:'배송비 오른 날',d:'배송 보상 +20%'}
];
var LOV_HI_CD=90000, LOV_G_CD=45000, LOV_D_CD=480000;
/* 경제 3판: 한 사람에게 하루 인사 3번(인사의 날 5번) · 선물 2번 · 데이트 1번 */
var LOV_G_MAX=2, LOV_D_MAX=1;
function lovHiMax(){ return lovDayIs('hi')?5:3; }
function lovQ(c){ var d=kstDay(); if(!c.q||c.q.d!==d) c.q={d:d,h:0,g:0,t:0}; return c.q; }
ZN_LIST.push({k:'love',ic:'💕',n:'데이트 골목',d:'만나고 선물하고 데이트',x:14,y:84,un:function(){ return S.story>=2; },lk:'정식 기사가 되면 열려요'});

function lovNorm(o){
  o=(o&&typeof o==='object')?o:{};
  var c=(o.c&&typeof o.c==='object')?o.c:{}, r={c:{},enc:Math.max(0,Number(o.enc)||0)};
  LOV_CH.forEach(function(ch){
    var x=(c[ch.k]&&typeof c[ch.k]==='object')?c[ch.k]:{}, n=function(v,mx){ v=Number(v); return isFinite(v)?Math.max(0,Math.min(mx,v)):0; };
    r.c[ch.k]={m:x.m?1:0,a:n(x.a,100),hi:n(x.hi,9e15),g:n(x.g,9e15),d:n(x.d,9e15),dn:Math.floor(n(x.dn,1e7)),mm:Math.floor(n(x.mm,32767)),ab:x.ab?1:0,l:typeof x.l==='string'?x.l.slice(0,10):'',q:(x.q&&typeof x.q==='object'&&typeof x.q.d==='string')?{d:x.q.d.slice(0,10),h:Math.floor(n(x.q.h,9)),g:Math.floor(n(x.q.g,9)),t:Math.floor(n(x.q.t,9))}:null,gk:(x.gk&&typeof x.gk==='object')?(function(s){ var t={}; LOV_G.forEach(function(g){ if(s[g.k]) t[g.k]=1; }); return t; })(x.gk):{}};
  });
  return r;
}
function LV(){ if(!S.love) S.love=lovNorm(null); return S.love; }
function lovCh(k){ for(var i=0;i<LOV_CH.length;i++) if(LOV_CH[i].k===k) return LOV_CH[i]; return null; }
function lovLv(a){ var l=0; for(var i=0;i<LOV_LV.length;i++) if(a>=LOV_LV[i]) l=i; return l; }
function lovOpen(ch){ return S.story>=ch.st; }
function lovDay(){ var now=Date.now(); if(T.loDayV&&now-T.loDayAt<30000) return T.loDayV; var d=kstDay(), h=0; for(var i=0;i<d.length;i++) h=(h*31+d.charCodeAt(i))%9973; T.loDayAt=now; T.loDayV=LOV_DAY[h%LOV_DAY.length]; return T.loDayV; }
function lovDayIs(k){ return !!S&&lovDay().k===k; }
function lovX(kind){
  if(!S||!S.love) return 1;
  var x=0; LOV_CH.forEach(function(ch){ var c=S.love.c[ch.k]; if(c&&c.m&&ch.bk===kind) x+=LOV_B[lovLv(c.a)]+(S.fam&&S.fam.sp===ch.k?0.1:0); });
  if(kind==='cps'&&lovDayIs('night')) x+=0.15;
  if(kind==='tap'&&lovDayIs('fit')) x+=0.15;
  if(kind==='del'&&lovDayIs('tip')) x+=0.2;
  return 1+x;
}
function lovPeak(){ if(!S||!S.love) return 0; var c=S.love.c.taeo; return c&&c.m?LOV_PK[lovLv(c.a)]+(S.fam&&S.fam.sp==='taeo'?2:0):0; }
function lovHiLine(ch,l){ var a=ch.hi[l]; return a[Math.floor(Math.random()*a.length)]; }
function lovRushX(){ return lovDayIs('rush')?1.5:1; }
function lovPrice(m){ return Math.ceil(znRef()*m*(lovDayIs('sale')?0.7:1)); }
function lovGain(k,v){ var c=LV().c[k], b=lovLv(c.a); v=Math.round(v*(lovDayIs('love')?1.5:1)); c.a=Math.min(100,c.a+v); var a=lovLv(c.a); if(a>b) setTimeout(function(){ lovLvUp(k,a); },350); return v; }
function lovLvUp(k,l){
  var ch=lovCh(k); if(!ch) return;
  var bt=ch.bk==='peak'?('피크 시간 +'+LOV_PK[l]+'초'):(ch.bn+' +'+Math.round(LOV_B[l]*100)+'%');
  banner('<b>💕 '+esc(ch.n)+'와(과) '+LOV_LN[l]+'!</b><i>'+bt+(l===2?' · 데이트가 열렸어요':'')+(l===4?' · 매일 도시락을 받아요':'')+'</i>','ach',2400);
  sWin(); vib([10,30,10]);
  var sc=$('#znSc'); if(sc&&T.zn==='love'){ var r=sc.getBoundingClientRect(); burst(r.width/2,r.height*0.4,14,['💕','💗','✨']); }
}
function lovArt(ch,big){
  var s=arPerson(ch.lk).replace('</g></svg>',ch.hx+'</g></svg>');
  return big?s.replace('height="1em"','height="1em" class="lo-big"'):s;
}
function lovSilhouette(){ return svA(48,56,'<rect x="17" y="40" width="5" height="14" rx="2" fill="#8a7f9a"/><rect x="25" y="40" width="5" height="14" rx="2" fill="#8a7f9a"/><path d="M13 42 Q13 26 24 26 Q35 26 35 42Z" fill="#8a7f9a"/><circle cx="24" cy="17" r="10" fill="#8a7f9a"/><path d="M21 15 Q21 11 24 11 Q28 11 27 15 Q26 17 24 18 V20" fill="none" stroke="#fff" stroke-width="2.4"/><circle cx="24" cy="23" r="1.2" fill="#fff" stroke="none"/>'); }
function lovPin(){ return svA(48,48,'<path d="M24 42 C8 30 4 18 10 11 C16 4 22 8 24 13 C26 8 32 4 38 11 C44 18 40 30 24 42Z" fill="#ff6b9a"/><path d="M14 16 Q16 12 20 12" fill="none" stroke="#fff" stroke-width="2.4"/>'); }
function lovHearts(a){ var l=lovLv(a), h=''; for(var i=1;i<5;i++) h+='<i class="'+(l>=i?'on':'')+'">'+(l>=i?'♥':'♡')+'</i>'; return h; }
function lovBonusTxt(ch,l){ return ch.bk==='peak'?('피크 시간 +'+LOV_PK[l]+'초'):(ch.bn+' +'+Math.round(LOV_B[l]*100)+'%'); }
function lovDayHTML(){ if(!S||S.story<1) return ''; var d=lovDay(); return '<span class="b a">'+d.ic+' 오늘: '+esc(d.d)+'</span>'; }
function lovLeft(ms){ var s=Math.max(0,Math.ceil(ms/1000)); return s>=60?(Math.floor(s/60)+'분 '+String(s%60).padStart(2,'0')+'초'):(s+'초'); }

/* 동네에서 우연히 마주치기: 배송 거리에서 가끔 */
function lovTick(now){
  if(!S||T.zn||T.modalOpen||S.story<2) return;
  var z=LV(), met=LOV_CH.filter(function(ch){ var c=z.c[ch.k]; return c.m&&lovOpen(ch); });
  if(!met.length) return;
  if(!T.loEncAt) T.loEncAt=now+150000+Math.random()*90000;
  if(now<T.loEncAt) return;
  T.loEncAt=now+300000+Math.random()*180000;
  var ch=met[Math.floor(Math.random()*met.length)], c=z.c[ch.k], l=lovLv(c.a), ln=lovHiLine(ch,l);
  var v=Math.max(10,znRef()*0.4), g=lovGain(ch.k,2); earn(v);
  banner('<b>'+esc(ch.n)+'와(과) 마주쳤어요</b><i>“'+esc(ln)+'” · 💕+'+g+' · +'+won(v)+'</i>','call',2600);
  sTalk(); save();
}

/* Alley anthology, canonical chapters and independent memory replays. */
var AL_DATA={"harin":[["비에 젖은 마지막 꽃다발","마감 10분 전, 마지막 배송 꽃다발이 빗물에 젖었다. 하린이 젖은 포장지를 들고 묻는다. “이대로 보내면 받는 분이 먼저 울겠죠?”",["남은 꽃으로 같이 다시 묶는다","수령인에게 먼저 연락한다","오늘은 하린에게 맡기고 먼저 퇴근한다"],["둘이 남은 프리지어를 묶었다. 하린은 제일 짧은 줄기를 배송차 컵홀더에 꽂아 줬다.","받는 분은 늦어도 괜찮다고 했다. 하린은 “제가 사과할 줄만 알았지, 기다려 달라는 말은 못 했거든요” 하고 웃었다.","밤이 깊어 꽃다발 사진 한 장이 왔다. ‘기사님 없는 동안 제 손가락까지 리본으로 묶었어요.’"],"빗물 자국이 남은 리본","내일은 카드에 적힌 이름을 찾게 된다."],["이름 없는 꽃 주문","며칠째 이름 없이 놓이는 주문 카드. 꽃은 한 송이, 받는 이는 늘 ‘그 사람’. 하린은 카드 뒷면에 연필 자국이 있다고 한다.",["오래된 단골 수첩을 살핀다","주문하러 온 사람에게 직접 물어본다","이름 대신 새 카드를 끼워 준다"],["수첩의 같은 글씨 아래 ‘자기한테 보내는 꽃’이라고 적혀 있었다. 하린은 앨범에 제목을 써 둔다.","손님은 생각보다 쉽게 대답했다. “잘 버틴 내 이름을 쓰기가 부끄러워서요.” 돌아오는 길, 하린은 네가 먼저 물어본 덕이라고 했다.","카드가 돌아왔다. 새 종이에 ‘월요일을 버틴 나에게’라고 쓰여 있었다. 이번엔 이름 대신 날짜를 기억하기로 했다."],"이름 대신 적힌 월요일","꽃집이 닫힌 뒤에도 켜져 있던 불."],["꽃집 불은 아직 켜져 있어","배송이 끝났는데 꽃집 불이 켜져 있다. 하린이 머그컵 두 개를 내놓는다. “오늘은 배달 아니어도 와도 돼요.”",["“일이 없어도 같이 있고 싶어요.”","“오래 볼 좋은 친구가 되고 싶어요.”","“오늘은 그냥 여기서 차 한 잔만 해요.”"],["하린이 ‘배송 아님’이라고 쓴 손팻말을 뒤집었다. 다음 약속엔 송장 대신 네 이름이 적혔다.","두 사람은 서로에게 구하기 어려운 꽃과 늦은 밤 간식을 부탁할 수 있는 제일 편한 단골이 됐다.","둘은 식어 가는 차를 마시며 창밖을 봤다. 뭐라 이름 붙이지 않아도 이 밤은 좋았다."],"송장 없는 밤",""]],"seojun":[["새벽 두 시의 분실물","편의점 계산대 아래에서 왼쪽 작업장갑과 2:07 영수증이 나온다. 서준이 말했다. “잃어버린 것도 배달 되나요?”",["영수증으로 마지막 손님을 떠올린다","문 앞에 분실물 상자를 만든다","장갑에 붙은 파란 실을 살핀다"],["2:07에는 컵라면 세 개를 사는 경비 아저씨가 온다. 서준은 영수증을 반듯하게 접어 힌트를 표시한다.","분실물 상자에 장갑 대신 오른쪽 양말이 하나 더 생겼다. 서준은 ‘보관료: 웃긴 이야기 한 개’라며 팻말을 만든다.","파란 실은 새벽 경비 조끼에 붙은 실과 닮아 있었다. 그날부터 서준은 네 옷 단추가 어디로 가는지도 궁금해했다."],"왼쪽 장갑과 2:07","내일 누군가 장갑 대신 오래된 열쇠를 찾는다."],["열리지 않는 서랍","경비 아저씨가 열쇠를 찾으러 왔다. 집 열쇠는 아니고 오래된 사물함 열쇠란다. 서준이 계산대 옆 스크래치를 가리킨다.",["사물함이 어디인지 직접 확인한다","아저씨와 앉아 쓰임새부터 듣는다","편의점 지도에 열쇠의 이동 경로를 그린다"],["열쇠는 전 직장 사물함 것이었다. 사물함은 없어졌지만, 아저씨는 네 덕에 그때 일하던 사람들 이름을 다시 떠올렸다.","사물함 열쇠는 지난날을 버리지 못해서 남겨둔 물건이었다. 서준은 봉투에 ‘가져가도, 여기 두고 가도 됨’이라고 적었다.","지도엔 편의점과 경비실, 네 배송차가 그려졌다. 빈 쪽엔 아저씨가 다니던 오래된 공장이 새로 들어섰다."],"열쇠가 돌아온 자리","폐점 음악이 흐르기 전에 서준이 말을 건다."],["불 끄기 5분 전","편의점 유리창에 새벽이 비친다. 서준이 컵라면 뚜껑을 누르며 말한다. “이제 일 말고도 같이 아침 먹을까요?”",["“이번엔 손님 말고 데이트하러 올게요.”","“새벽 단골 자리 하나만 비워줘요.”","“오늘은 컵라면 다 익을 때까지만요.”"],["서준이 전자레인지 타이머를 껐다. “좋아요. 이번엔 교대표에 먼저 써둘게요.”","계산대 앞에 새 자리가 생겼다. 둘은 이야기 한 개만 있으면 앉을 수 있는 오래가는 단골이 됐다.","컵라면이 다 익어도 아무도 자리를 뜨지 않았다. 편의점 밖 첫 버스가 지나갔다."],"두 개의 컵라면",""]],"yuna":[["아이스 아메리카노 12잔","유나가 말한다. “분명 12잔인데 하나는 따뜻해요. 그 한 잔 주인이 아까부터 기다린대요.”",["컵 라벨의 손글씨를 비교한다","주문 메모를 시간 순서로 펼친다","기다리는 사람에게 먼저 물어본다"],["유난히 큰 글씨로 ‘얼음 X’라고 쓴 라벨을 찾았다. 유나는 네 이름도 그 글씨체로 써 보며 웃었다.","따뜻한 잔은 제일 늦게 추가된 주문이었다. 유나가 네 배송 순서표에 커피 점을 하나 찍었다.","손님은 얼음 없는 걸 부탁한 사람의 동료였다. 유나는 다음날부터 주문서에 ‘직접 확인한 것’에만 동그라미를 친다."],"얼음 없는 한 잔","유나가 메뉴 이름을 지어 달라고 한다."],["이름 없는 새벽 메뉴","유나가 달지 않은 커피를 하나 만들어 내놓는다. “매일 배송차 세우는 곳이 여기잖아요. 이름 하나 붙여줘요.”",["‘첫차 전 한 잔’이라 짓는다","‘분실물 영수증’이라 짓는다","이름 대신 둘만 아는 표시를 그린다"],["첫차 손님들이 그 메뉴를 묻기 시작했다. 유나는 네 출근보다 한 발 빨리 칠판을 돌려놓는다.","메뉴 이름을 본 첫 손님이 “제가 잃어버렸나요?” 하고 물었다. 유나는 웃음을 참느라 뒤돌아섰다.","메뉴판에는 이름 대신 작은 상자가 생겼다. 둘은 간판에 숨어 있는 그림을 발견할 때마다 서로 눈을 마주쳤다."],"첫 메뉴판","닫힌 문 뒤에서 새 메뉴 시음회가 열린다."],["휴무일의 시음회","카페는 휴무인데 문이 열려 있다. 유나는 주문 번호 없이 컵을 내민다. “오늘은 정산 안 해요. 당신 취향만 볼 거예요.”",["“다음 시음회는 데이트라고 써 둘까요?”","“이 메뉴는 제일 친한 친구 전용이에요.”","“아직 이름 붙이기엔 아까워요.”"],["메뉴판 맨 아래 아주 작게 ‘예약: 두 사람’이 생겼다. 유나는 그걸 비밀이라고 하지 않았다.","새벽 메뉴는 친구끼리 한 주씩 번갈아 고르기로 했다. 이날의 첫 손님은 둘뿐이었다.","둘은 이름 없는 컵에 각자 한 모금씩 남겨뒀다. 다음에 와서 맛을 비교하자는 약속만 했다."],"주문 번호 없는 컵",""]],"taeo":[["빗길 릴레이","골목 운동회가 비 때문에 멈췄다. 태오가 상자를 내려놓으며 묻는다. “오늘 완주라는 게 꼭 결승선 밟는 걸까요?”",["비 안 맞는 복도에 작은 코스를 만든다","경기 대신 응원 현수막을 같이 만든다","다 같이 편의점에 들르자고 제안한다"],["복도 코스에는 10미터뿐이었지만 아이들 이름을 전부 불러줄 수 있었다. 태오는 가장 늦게 온 아이에게 먼저 축하했다.","반쯤 젖은 현수막에 ‘당신 속도로’가 남았다. 태오는 씻어 말린 종이를 체육관에 붙인다.","편의점 컵라면 보관대가 시상대가 됐다. 태오는 기록표 뒷면에 사람별로 먹은 맛을 적었다."],"젖은 릴레이 기록표","다음번엔 태오가 경기를 못 끝낸 이유를 말한다."],["멈춘 스톱워치","태오의 오래된 스톱워치가 00:19에 멈춰 있다. “고장 난 건 아닌데 안 돌려요. 아직 그날에 잠깐 남아 있거든요.”",["뛰지 말고 한 바퀴만 걷자고 한다","그날 무슨 일이 있었는지 들어 본다","스톱워치에 오늘 날짜 스티커를 붙인다"],["둘은 폐타이어 옆에서 돌아왔다. 기록은 없었지만 태오는 “끝까지 걸었네요” 하고 말한다.","태오는 한때 제일 늦게 온 사람을 기억 못 했다고 했다. 그 뒤로 마지막 사람 이름부터 적는다고 털어놨다.","날짜 스티커를 붙였는데 시간은 그대로다. 태오는 괜히 멈춰 있던 시계가 달라 보인다고 했다."],"19초에서 멈춘 시계","아침 운동이 끝나면 새 코스 하나를 건넨다."],["출발선 없는 코스","태오가 지도에 선을 그린다. 집결지도 규칙도 없다. “오늘은 제 코스 말고, 같이 정해 줄래요?”",["“다음 코스는 둘이 데이트할 곳으로.”","“같이 걷는 좋은 친구로 남고 싶어요.”","“오늘은 목적지 없이 한 바퀴만.”"],["태오는 결승선을 지우고 아침 식사 장소를 동그라미 쳤다. 첫 데이트 코스는 아주 느렸다.","체육관 뒤문에는 반쯤 지워진 코스가 남았다. 둘은 바쁜 날에도 한 바퀴 걸을 수 있는 친구가 됐다.","지도는 아직 빈칸이 많다. 둘은 다음에 만나면 거기에 선을 하나씩 더 그리기로 했다."],"빈칸이 남은 둘의 지도",""]],"home":[["둘의 퇴근 시간","식탁에 접시가 두 개. 배우자가 묻는다. “오늘 식은 밥 데워 먹을까요, 아니면 내일은 진짜 같이 먹을 시간을 정할까요?”",["퇴근 직후 10분을 같이 쓰기로 한다","쉬는 날 느린 아침을 약속한다","오늘은 피곤하니 밥 대신 이야기만 한다"],["달력엔 ‘퇴근하고 10분’만 남았다. 그날부터 누가 먼저 와도 식탁 불 하나를 남겨둔다.","냉장고에 ‘느린 아침’ 쪽지가 붙었다. 메뉴보다 늦잠이 먼저라고 적혀 있다.","젓가락은 그대로였지만 오늘 힘들었다는 얘기를 끝까지 했다. 그게 저녁 대신 남았다."],"식탁에 남은 불 하나","다음날 집으로 배송 오류 한 건이 찾아온다."],["우리 집에 온 엉뚱한 상자","아침에 이상한 상자 하나. 아이가 있으면 먼저 다가와 이름표를 들여다보고, 둘만 사는 집이라면 배우자가 상자를 이리저리 돌린다.",["이웃에게 돌려주며 인사를 건넨다","비슷한 동·호수부터 다시 확인한다","열지 않고 보낸 사람에게 메모를 남긴다"],["이웃은 받자마자 귤 두 개를 건넸다. 그날부터 문 앞을 지날 때 작은 인사가 하나 늘었다.","동이 아니라 건물 입구가 달랐다. 집에 돌아오니 문패에 새 야광 스티커가 붙어 있었다.","저녁에 짧은 답장이 왔다. ‘설명 다 안 했는데 기다려주셔서 고마워요.’ 메모 옆에 작은 귤 그림이 그려졌다."],"우리 집 야광 문패","다음 쉬는 날에는 아무 일정도 없다."],["아무것도 안 하는 휴일","배우자가 빈 달력을 가리킨다. “여길 일정으로 채우지 말고, 우리 이야기 하나만 넣으면 어때요?”",["동네에서 우리 집까지 사진을 찍으며 걷는다","주방에서 각자 엉뚱한 메뉴를 만든다","소파에 둘러앉아 지나간 장면을 다시 본다"],["사진 가장자리에 날짜와 손 그림자가 남았다. 눈에 잘 띄지 않는 구석부터 기억하기로 했다.","맛은 둘째 치고 그릇 이름만은 근사했다. 레시피 옆에 ‘다시 할지는 나중에’라고 써 뒀다.","일도 출석도 없는 날이라 앨범을 천천히 넘겼다. 내일도 즐거울 순 있지만 오늘을 다시 만들 필요는 없었다."],"아무 일정도 없던 날",""]],"minji":[["새벽 네 시의 오분류","벨트가 멈춘 뒤에도 상자 하나가 남았다. 민지가 뒤집어 읽는다. “A-8이 아니라 B-8이네. 오늘도 마지막 한 개가 제일 중요하죠.”",["끝 조부터 차례로 되짚는다","민지와 송장을 다시 소리 내 읽는다","잘못 실린 차에 먼저 연락한다"],["끝 조 종이컵 옆에서 빠진 스티커를 찾았다. 민지는 그 자리를 조용히 색칠해 둔다.","둘이 동시에 B를 읽고 피식 웃었다. 다음번부터 헷갈리는 코드엔 네가 읽던 억양으로 표시한다.","차가 나오기 직전에 전화를 받았다. 민지는 ‘빠른 사람’ 대신 ‘전화 받는 사람’이 해결했다고 기록했다."],"뒤집힌 B-8 송장","다음 새벽, 알림이 모두 꺼진다."],["조용한 컨베이어","잠깐 정전. 벨트 소리가 사라지자 민지가 다른 사람들은 집에 보내고 둘이 막바지 상자만 정리하자고 한다.",["휴대폰 불빛으로 송장을 비춘다","우선 긴급 배송 카드만 따로 뺀다","손을 놓고 따뜻한 차부터 따른다"],["송장 위에 동그란 빛만 움직였다. 민지는 “벨트 소리 없으니 내가 일하는 사람인 게 좀 낯설다”고 했다.","긴급 상자와 내일 상자를 처음으로 나눠 놨다. 민지는 네가 놓아둔 컵 쪽에도 ‘오늘 처리’ 스티커를 붙였다.","종이컵이 미지근해질 무렵 불이 돌아왔다. 민지는 전원을 켜기 전에 컵부터 비웠다."],"벨트가 조용했던 새벽","마지막 상자에 민지가 직접 주소를 적는다."],["송장 없는 약속","민지가 주소 대신 ‘퇴근 뒤, 강 건너’가 적힌 종이를 건넨다. “여기 가려면 차 안 타도 되는데, 같이 갈래요?”",["“이번 배차는 데이트로 적어요.”","“친구랑 아무 말 없이 걸어도 좋죠.”","“일단 강까지 가 보고 정할래요.”"],["민지가 약속 옆에 출고 완료 도장을 찍었다. 둘은 막차 시간이 지나도록 천천히 걸었다.","둘만의 퇴근 코스에는 차 번호도, 물량도 없다. 그게 오래갈 수 있는 친구 약속이 됐다.","강 앞에서 한참 서 있었다. 오늘은 목적지까지 왔다는 것만으로 충분했다."],"강 건너로 적힌 송장",""]]}, AL_LINK={"harin":[["차량 컵홀더에서 짧은 프리지어가 흔들린다.","하린이 가게 문에 ‘늦어도 먼저 연락’이라고 써 붙였다.","꽃다발 사진 아래에 밤새 남았던 리본이 걸려 있다."],["하린이 단골 수첩에서 ‘자기한테 보내는 꽃’에 밑줄을 그었다.","아까 그 손님은 제 이름을 넣은 첫 카드를 다시 주문했다.","하린이 ‘월요일을 버틴 나에게’라고 새 컵에 써 줬다."]],"seojun":[["서준은 2:07 영수증을 아직 책갈피로 쓴다.","분실물 상자는 이제 계산대에서 제일 붐비는 자리다.","파란 실을 묶어 둔 못 아래로 열쇠 자국이 보인다."],["아저씨가 사물함 대신 편의점 옆 의자에 앉아 아침을 기다린다.","서준이 ‘두고 가도 됨’ 봉투를 새것으로 갈아 끼웠다.","지도에 표시된 공장 옆에 서준이 우리 둘 자리를 그려 놨다."]],"yuna":[["라벨 글씨가 웃기게 크다. 유나가 네 이름도 그만하게 써 줬다.","메모 옆에 찍어 둔 커피 점이 오늘 주문서에도 이어진다.","유나가 오늘의 첫 동그라미를 네 빈 컵에 그린다."],["첫차가 지나자 유나가 칠판의 메뉴를 창밖으로 돌려놓는다.","새 손님은 메뉴를 찾고 있는지 영수증을 찾고 있는지 아직 모른다.","칠판 귀퉁이 작은 상자에 유나가 바퀴 두 개를 더 그렸다."]],"taeo":[["복도 코스 마지막 점 위로 아주 작은 박수가 그려져 있다.","말려 둔 ‘당신 속도로’ 글씨가 벽 가장 잘 보이는 데로 올라왔다.","편의점 사장님이 그날의 컵라면 명단을 테이프로 붙였다."],["지난번 천천히 걸은 길에 태오가 쉬어갈 점을 찍어 뒀다.","태오의 새 기록표엔 마지막 사람 이름이 맨 위에 적혀 있다.","스톱워치 날짜 스티커 옆에 오늘 날짜가 하나 더 붙었다."]],"minji":[["민지가 끝 조 컵 옆 색칠을 보며 B-8을 다시 읽었다.","벨트 옆의 ‘비’ 글자 밑에 말풍선이 그려져 있다.","오늘 기록표에도 ‘전화 받은 기사님’이 가장 먼저 적혀 있다."],["민지가 손전등에 지난번 송장 번호를 붙여 두었다.","‘오늘 처리’ 스티커가 새 종이컵에 먼저 붙어 있다.","둘의 종이컵은 전원을 켜기 전에 오늘도 비어 있다."]],"home":[["식탁 불은 오늘도 하나 켜져 있다.","냉장고의 ‘느린 아침’ 쪽지는 아직 떼지 않았다.","젓가락 대신 어젯밤 못 끝낸 얘기를 먼저 꺼낸다."],["이웃이 오늘도 문고리에 귤 봉지를 하나 걸어 두었다.","새 야광 문패가 오후 해를 받아 반짝인다.","냉장고 귤 그림 밑에 새 감사 메모가 생겼다."]]};
var AL_CSS='.al-veil{position:absolute;inset:0;z-index:59;background:#141124d9;display:flex;align-items:flex-end;justify-content:center;padding:calc(env(safe-area-inset-top,0px) + 8px) 7px calc(env(safe-area-inset-bottom,0px) + 7px);box-sizing:border-box}.al-sheet{color:#f8e9e6;background:#281e36;border:2px solid #a0759c;border-radius:20px;box-sizing:border-box;width:100%;max-width:520px;max-height:100%;overflow:auto;overscroll-behavior:contain;padding:13px 13px 16px}.al-sheet h2{margin:4px 0;font-size:20px;line-height:1.25}.al-sheet p{font-size:13px;line-height:1.57;margin:8px 0}.al-sheet .al-small{color:#f2bada;font-size:11px;font-weight:800}.al-head{display:flex;gap:8px;align-items:flex-start;justify-content:space-between}.al-head .al-btn{flex:none;width:auto}.al-stack{display:grid;gap:7px;margin-top:9px}.al-btn{border-radius:10px;border:1px solid #b88aab;background:#493550;color:#fcf2e9;min-height:44px;padding:8px;width:100%;font:inherit;font-size:13px;text-align:left;line-height:1.3;box-sizing:border-box}.al-btn small{display:block;margin-top:2px;color:#efd4e1;font-size:11px}.al-btn:disabled{opacity:.57}.al-btn.hot{background:#f4c0d9;color:#352232;font-weight:900}.al-btn:focus-visible{outline:2px solid #ffdd91;outline-offset:2px}.al-note{background:#3d2d45;border-radius:10px;padding:8px}.al-hero{display:flex;gap:10px;align-items:center}.al-face{font-size:48px;line-height:1;display:block;flex:none}.al-face svg{height:1em!important;width:1em!important}.al-gate{margin:3px 0 6px}.al-gate>.al-btn{background:#663d69;color:#fff5e7}.al-gate>.al-btn small{color:#ffe1ed}.al-gate>.al-btn+.al-btn{margin-top:5px;background:#362b40;color:white}.al-gate>.al-btn.alt{min-height:44px}.al-episode{padding:8px;border:1px solid #745675;border-radius:10px}.al-episode b{display:block;margin-bottom:5px}.al-opts{display:flex;flex-wrap:wrap;gap:4px}.al-opts span{font-size:10px;color:#f0c8df}.al-cast{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:3px;margin:5px 0}.al-cast .al-btn{padding:5px 2px;text-align:center;font-size:11px;min-width:0}.al-cast .al-btn.hot{background:#f4c0d9}';
var AL_KEYS=['harin','seojun','yuna','taeo','minji','home'];
function alNorm(o){
  var out={};o=o&&typeof o==='object'?o:{};
  AL_KEYS.forEach(function(k){
    var v=o[k]||{}, seq=[];
    if(Array.isArray(v.p))for(var i=0;i<3&&i<v.p.length;i++){
      var n=v.p[i]; if(!Number.isInteger(n)||n<0||n>8)break;seq.push(n);
    }
    out[k]={p:seq,m:((Number(v.m)||0)|0)&511,at:Math.max(0,Math.min(Number.MAX_SAFE_INTEGER,fin(v.at,0)))};
  });
  return out;
}
function alBond(k){var p=S.fam&&S.fam.sp;return p?(p===k?1:2):0;}
function alTitle(k){return k==='home'?'둘의 집, 우리 가족':lovCh(k).n;}
function alAllowed(k){if(k==='home')return !!(S.fam&&S.fam.sp);var ch=lovCh(k);return !!(ch&&lovOpen(ch));}
function alBtn(a,txt,i,cls,sub,off){return '<button type="button" class="al-btn '+(cls||'')+'" data-cg="al'+a+'"'+(i!=null?' data-i="'+i+'"':'')+(off?' disabled':'')+'>'+txt+(sub?'<small>'+sub+'</small>':'')+'</button>';}
function alGate(kind,k){
  if(!alAllowed(k))return '';
  var c=S.alley[k], p=c.p.length, legacy=kind==='home'?T.alHomeOld:T.alLoveOld;
  return '<div class="al-gate">'+alBtn('open',k==='home'?'🏠 우리 집 이야기':'🌙 막차 전 10분',null,'hot',(p<3?'다음 화 · '+AL_DATA[k][p][0]:'완결 · 다른 선택은 회상에서'))+alBtn('legacy',legacy?'기존 메뉴 접기':(k==='home'?'가족 돌보기·꾸미기':'인사·선물·기존 데이트'),null,'alt')+'</div>';
}
function alEnding(n){
  var bond=Math.floor(n/3),ch=n%3;
  if(bond===1)return ['같이 맞는 내일','오래된 친구 같은 우리','아직 뜨거운 찻잔'][ch];
  if(bond===2)return ['서로를 응원하는 사이','이 골목의 가장 편한 친구','다음에 또 볼 사이'][ch];
  return ['연인 · 다음에도 같이','친구 · 오래 보자','열린 결말 · 또 만나요'][ch];
}
function alChoice(k,e,j,b){
  if(k==='home'||e!==2||b===0)return AL_DATA[k][e][2][j];
  return (b===1?['“우리 다음 쉬는 날도 같이 보내요.”','“친구처럼 웃을 때가 참 좋아요.”','“오늘은 둘이 이대로 좀 더 있어요.”']:['“서로 하는 일을 응원해요.”','“앞으로도 좋은 친구로 지내요.”','“오늘은 이대로 함께 쉬어요.”'])[j];
}
function alResult(k,e,j,b){
  if(k==='home'||e!==2||b===0)return AL_DATA[k][e][3][j];
  if(b===1)return ['배우자가 다음 쉬는 날을 달력에 같이 표시했다. 돌아가는 길, 어느 쪽이 먼저랄 것도 없이 걷는 속도를 맞췄다.','“그때도 그렇게 웃었잖아요.” 배우자가 처음 알던 날 이야기를 꺼냈다. 집까지 두어 번 더 웃었다.','조금 더 있다가 가기로 했다. 나중에 생각해도 그날 떠오르는 건 말이 아니라 나란히 있던 시간이었다.'][j];
  return ['“우리 각자 가는 길에 응원이 필요하면 말해요.” 그 약속 덕분에 골목은 전보다 편한 곳이 됐다.','둘은 앞으로도 새벽에 마주치면 따뜻한 걸 나눠 먹는 친구가 되기로 했다.','서두르지 않고 앉아 있었다. 집으로 돌아갈 때는 각자의 내일을 안부처럼 물었다.'][j];
}
function alCanPropose(k){
  var o=S.alley[k];return k!=='home'&&alBond(k)===0&&o.p.length===3&&o.p[2]===0;
}
function alPanel(v){
  var k=v.k,o=S.alley[k], tracks=AL_DATA[k], p=o.p.length;
  if(!alAllowed(k))return '<div class="al-head"><h2 tabindex="-1">지금은 돌아갈 시간</h2>'+alBtn('close','닫기')+'</div>';
  var ch=k==='home'?lovCh(S.fam.sp):lovCh(k), fam=k==='home';
  var h='<div class="al-head"><div><span class="al-small">'+(fam?'가족 앨범':'데이트 골목 · 막차 전 10분')+'</span><h2 tabindex="-1">'+esc(alTitle(k))+'</h2></div>'+alBtn('close','닫기')+'</div>';
  if(v.view==='menu'){
    if(!fam)h+='<div class="al-cast" aria-label="등장인물">'+AL_KEYS.slice(0,5).map(function(key,i){return alBtn('switch',esc(lovCh(key).n),i,key===k?'hot':'',null,!alAllowed(key));}).join('')+'</div>';
    h+='<div class="al-hero"><span class="al-face" aria-hidden="true">'+lovArt(ch)+'</span><p>'+esc(fam?(ch.n+'와(과) 보내는 집에서의 세 편'+(S.fam.kids.length?' · '+S.fam.kids.map(function(x){return x.n;}).join(', ')+'의 가족 앨범':'')):ch.job)+'<br>'+p+'/3편 · 시간 제한 없음</p></div>';
    if(p<3)h+=alBtn('next',(p+1)+'화 · '+tracks[p][0],p,'hot','무료 · 선택은 중간에 나가도 기억해요');
    else h+='<p class="al-note"><b>'+esc(fam?'우리 집 이야기 완결':alEnding(o.p[2]))+'</b></p>';
    if(alCanPropose(k))h+='<div class="al-stack">'+alBtn('proposal','💍 함께 살자고 말하기',null,'','실제 결혼은 다음 화면에서 확인해요.')+'</div>';
    else if(!fam&&alBond(k)===1)h+='<div class="al-stack">'+alBtn('house','🏠 우리 집 이야기')+'</div>';
    if(k==='harin'&&rtFlower()&&!rtFlowerDone())h+='<div class="al-stack">'+alBtn('flower','💐 마지막 꽃다발 배달',null,'','선택 배차 · 건너뛰어도 다음 화는 열려요.')+'</div>';
    if(p)h+='<div class="al-stack">'+alBtn('album','📸 앨범과 다른 선택',null,'','회상은 본편·호감도·결혼을 바꾸지 않아요.')+'</div>';
  }else if(v.view==='album'){
    h+='<p>본편에서 남긴 사진과 가능한 다른 장면이에요.</p><div class="al-stack">';
    tracks.forEach(function(ep,i){
      if(i>=p){h+='<div class="al-episode"><b>🔒 '+(i+1)+'화 사진</b><span class="al-small">본편을 끝내면 열려요</span></div>';return;}
      var n=0;for(var j=0;j<3;j++)if(o.m&(1<<(i*3+j)))n++;
      h+='<div class="al-episode"><b>📷 '+ep[4]+'</b>'+alBtn('replay','다른 선택 보기',i,'',n+'/3 장면 발견')+'</div>';
    });
    h+='</div><div class="al-stack">'+alBtn('menu','이야기 목록')+'</div>';
  }else if(v.view==='proposal'){
    h+='<p class="al-note">'+esc(ch.n)+'에게 “오늘이 특별해서가 아니라, 평범한 날도 같이 보내고 싶어요”라고 말해요.</p><p>확인하면 게임에서 결혼하고 지도에 우리 집이 열려요. 기존 가족이나 저장 기록을 덮어쓰지 않아요.</p><div class="al-stack">'+alBtn('wed','결혼하기',null,'hot',null,!alCanPropose(k))+alBtn('menu','아직은 지금대로')+'</div>';
  }else{
    var i=v.ep, ep=tracks[i], b=v.replay?Math.floor(o.p[i]/3):alBond(k), cb=i?AL_LINK[k][i-1][o.p[i-1]%3]:'';
    if(k==='harin'&&i>0&&!v.replay&&rtFlowerDone())cb+=(i===1?' 하린이 손님이 찍은 사진을 꺼냈다. “그날 우리 다시 묶은 꽃, 이렇게 받으셨대요.”':' 꽃다발을 받은 손님 사진이 계산대에 기대 있다. 하린은 신발까지 젖었던 배달 이야기를 하며 웃는다.');
    h+='<p class="al-small">'+(v.replay?'회상 · 본편은 그대로':'본편')+' · '+(i+1)+'화</p><p><b>'+ep[0]+'</b></p>';
    if(cb)h+='<p class="al-note">'+esc(cb)+'</p>';
    if(v.view==='answer'){
      h+='<p class="al-note">'+esc(alResult(k,i,v.val,v.bond))+'</p><p class="al-small">📷 '+ep[4]+'</p>';
      if(!v.replay&&ep[5])h+='<p><b>다음 화</b> · '+ep[5]+'</p>';
      if(k==='harin'&&i===0&&!v.replay&&v.val===0&&!rtFlowerDone())h+='<div class="al-stack">'+alBtn('flower','💐 이 꽃다발 배달하기',null,'','선택 배차 · 바로 다음 화로 가도 돼요.')+'</div>';
      h+='<div class="al-stack">'+(v.replay?alBtn('replay','이 장면의 다른 선택',i,'hot')+alBtn('album','앨범으로'):p<3?alBtn('next','다음 화 이어 보기',p,'hot')+alBtn('menu','오늘은 여기까지'):alBtn('menu','엔딩과 다음 이야기',null,'hot'))+'</div>';
    }else{
      h+='<p>'+ep[1]+'</p><div class="al-stack">';
      for(var j=0;j<3;j++)h+=alBtn('choose',esc(alChoice(k,i,j,b)),j);
      h+=(v.replay?alBtn('album','앨범으로'):alBtn('menu','잠깐 나가기'))+'</div>';
    }
  }
  return h;
}
function alDraw(){
  var w=$('#cgAlley'),a=w&&w.querySelector('.al-sheet');if(!a||!T.al)return;
  a.innerHTML=alPanel(T.al);a.scrollTop=0;var h=a.querySelector('h2');if(h)h.focus({preventScroll:true});
}
function alClose(){var w=$('#cgAlley');if(w)w.remove();T.al=null;}
function alOpen(k){
  if(!alAllowed(k))return false;
  var w=$('#cgAlley');if(!w){w=document.createElement('div');w.id='cgAlley';w.className='al-veil';w.innerHTML='<section class="al-sheet" role="dialog" aria-modal="true" aria-label="막차 전 10분"></section>';ROOT.appendChild(w);}
  T.al={k:k,view:'menu'};alDraw();return true;
}
function alAct(a,raw){
  var v=T.al,k=T.zn==='fam'?'home':T.loSel;
  if(a==='alopen')return alOpen(k);
  if(a==='allegacy'){if(T.zn==='fam')T.alHomeOld=!T.alHomeOld;else if(T.zn==='love')T.alLoveOld=!T.alLoveOld;else return false;znPanel(true);return true;}
  if(!v||!$('#cgAlley'))return false;
  k=v.k;var o=S.alley[k],i=raw==null?-1:Number(raw),ep=o.p.length;
  if(a==='alclose'){alClose();znPanel(true);return true;}
  if(!alAllowed(k))return false;
  if(a==='alswitch'&&v.view==='menu'&&k!=='home'&&Number.isInteger(i)&&i>=0&&i<5&&alAllowed(AL_KEYS[i])){ T.loSel=AL_KEYS[i];T.loDlg=null;T.loDate=null;T.loPick=null;return alOpen(T.loSel); }
  if(a==='alhouse'){if(alBond(k)!==1)return false;alClose();znGo('fam');return alOpen('home');}
  if(a==='alflower'&&k==='harin'&&rtFlower()&&!rtFlowerDone()){
    alClose();rtOpen();
    if(!S.rt.a)rtAct('rtstart',3);
    else if(S.rt.a.i!==3)toast('진행 중인 배차를 마치거나 바꾸면 꽃다발 배달을 시작할 수 있어요.');
    return true;
  }
  if(a==='almenu'||a==='alalbum'){v.view=a==='almenu'?'menu':'album';}
  else if(a==='alproposal'&&alCanPropose(k))v.view='proposal';
  else if(a==='alwed'&&v.view==='proposal'&&alCanPropose(k)){fmWed(k);touch(true);alClose();znGo('fam');return alOpen('home');}
  else if((a==='alnext'&&Number.isInteger(i)&&i===ep&&i<3)||(a==='alreplay'&&Number.isInteger(i)&&i>=0&&i<ep)){
    v.ep=i;v.view='scene';v.replay=a==='alreplay';
  }else if(a==='alchoose'&&v.view==='scene'&&Number.isInteger(i)&&i>=0&&i<3&&(v.replay?v.ep<ep:v.ep===ep)){
    var b=v.replay?Math.floor(o.p[v.ep]/3):alBond(k);
    o.m|=1<<(v.ep*3+i);
    if(!v.replay){
      o.p.push(i+b*3);
      if(k!=='home'){
        var c=LV().c[k];
        c.m=1;c.dn++;msProg('date',1);
        c.a=Math.max(c.a,v.ep===0?15:v.ep===1?35:b===0&&i===0?100:35);
        T.calcDirty=true;calc();paintTop(true);checkAch();
      }
    }
    if(!v.replay)o.at=Date.now();v.val=i;v.bond=b;v.view='answer';touch(true);sWin();
  }else return false;
  alDraw();return true;
}

ZN_IMPL.love={
  open:function(){
    var z=LV();
    if(!T.loSel||!lovCh(T.loSel)||!lovOpen(lovCh(T.loSel))){ var f=LOV_CH.filter(function(ch){ return lovOpen(ch); }); T.loSel=f.length?f[0].k:'harin'; }
    T.loDlg=null; T.loDate=null; T.loPick=null; this.draw();
  },
  close:function(){ T.loDlg=null; T.loDate=null; T.loPick=null; },
  key:function(){ var z=LV(); return S.story+'|'+LOV_CH.map(function(ch){ var c=z.c[ch.k]; return c.m+':'+lovLv(c.a); }).join(',')+'|'+T.loSel; },
  draw:function(){
    var sc=$('#znSc'); if(!sc) return;
    var z=LV(), h='<div class="lo-sky"><span class="lo-sun">'+arSun()+'</span><span class="lo-cl">'+arCloud()+'</span></div>';
    h+='<div class="lo-shops"><span class="lo-sh fl"><b>꽃집</b></span><span class="lo-sh cv"><b>편의점</b></span><span class="lo-sh cf"><b>카페</b></span><span class="lo-sh gy"><b>체육관</b></span><span class="lo-sh hb"><b>분류장</b></span></div><div class="lo-walk"></div><div class="lo-row">';
    LOV_CH.forEach(function(ch){
      var c=z.c[ch.k], on=lovOpen(ch), sel=T.loSel===ch.k;
      h+='<button type="button" class="zt lo-ch'+(sel?' sel':'')+(on?'':' lk')+(on&&!c.m?' nw':'')+'" data-k="'+ch.k+'" style="--lc:'+ch.c+'">'+
        '<span class="lo-art">'+(on&&c.m?lovArt(ch):lovSilhouette())+'</span>'+
        '<b>'+(on&&c.m?esc(ch.n):(on?'누구지?':'???'))+'</b>'+
        (on&&c.m?'<span class="lo-hs">'+lovHearts(c.a)+'</span>':(on?'<em>NEW</em>':''))+'</button>';
    });
    h+='</div><div class="lo-ov" id="loOv" hidden></div>';
    sc.innerHTML=h; T.loKey=this.key(); this.ov();
  },
  ov:function(){
    var o=$('#loOv'); if(!o) return;
    var d=T.loDlg, dt=T.loDate, h='';
    if(!d&&!dt&&T.loPick){
      var pc=lovCh(T.loPick), cc=pc&&LV().c[pc.k], pl=cc?lovLv(cc.a):0;
      if(pc) h='<div class="lo-card"><span class="lo-pt">'+lovArt(pc)+'</span><div class="lo-tx"><b>'+esc(pc.n)+'</b><i>어디 갈까요? 멀리 갈수록 보상과 💕가 커져요.</i></div><div class="lo-picks">'+
        LOV_PL.map(function(p,i){ var ok=pl>=p.lv, pr=lovPrice(p.m); return '<button type="button" class="lo-pk" data-cg="znact" data-a="dp'+i+'"'+(ok&&S.m>=pr?'':' aria-disabled="true"')+'><b>'+p.ic+' '+esc(p.n)+'</b><i>'+(ok?won(pr)+' · 보상 ×'+p.x:LOV_LN[p.lv]+'부터')+'</i></button>'; }).join('')+
        '<button type="button" class="lo-pk" data-cg="znact" data-a="dpx"><b>↩️ 다음에</b><i>무료</i></button></div></div>';
    }
    if(d){
      var ln=d.lines[d.i], who=ln[0]==='me'?null:lovCh(ln[0]);
      h='<div class="lo-card"><span class="lo-pt">'+(who?lovArt(who):cmChar('me',Math.max(0,S.story)))+'</span><div class="lo-tx"><b>'+(who?esc(who.n):'나')+'</b><i>'+esc(ln[1])+'</i></div><button type="button" class="lo-nx" data-cg="znact" data-a="dnext">'+(d.i+1<d.lines.length?'다음 ▶':'좋아요!')+'</button></div>';
    } else if(dt){
      var ch=lovCh(dt.k), s=dt.s;
      if(dt.mg){
        h='<div class="lo-card dt"><small class="lo-pl">'+esc(s.pl)+'</small><span class="lo-pt">'+lovArt(ch)+'</span><div class="lo-tx"><b>'+esc(ch.n)+'</b><i>'+esc(s.q)+'</i></div><div class="lo-mg"><u></u><s></s><i></i></div><button type="button" class="lo-nx" data-cg="znact" data-a="dmg">집게 내리기!</button></div>';
      } else if(dt.r==null){
        h='<div class="lo-card dt"><small class="lo-pl">'+esc(s.pl)+'</small><span class="lo-pt">'+lovArt(ch)+'</span><div class="lo-tx"><b>'+esc(ch.n)+'</b><i>'+esc(s.q)+'</i></div><div class="lo-ops">'+
          dt.ord.map(function(i){ return '<button type="button" class="lo-op" data-cg="znact" data-a="dc'+i+'">'+esc(s.o[i][0])+'</button>'; }).join('')+'</div></div>';
      } else {
        var oc=s.o[dt.r];
        h='<div class="lo-card dt r'+oc[1]+'"><small class="lo-pl">'+esc(s.pl)+'</small><span class="lo-pt">'+lovArt(ch)+'</span><div class="lo-tx"><b>'+esc(ch.n)+'</b><i>'+esc(oc[2])+'</i></div>'+
          '<div class="lo-res"><strong>'+['💧 아쉬운 데이트','🙂 괜찮은 데이트','💖 최고의 데이트!'][oc[1]]+'</strong><span>💕 +'+dt.g+(dt.v?' · +'+won(dt.v):'')+(dt.bf?' · '+dt.bf:'')+'</span></div>'+
          '<button type="button" class="lo-nx" data-cg="znact" data-a="dend">돌아가기</button></div>';
      }
    }
    o.hidden=!h; if(o.innerHTML!==h){ o.innerHTML=h; if(h&&!reduced()) an(o.firstChild,{scale:[0.85,1],opacity:[0,1],duration:300,ease:'outBack'}); }
  },
  tick:function(now){
    if(this.key()!==T.loKey) this.draw();
  },
  tap:function(e,sc){
    var b=e.target.closest('.lo-ch'); if(!b||T.loDlg||T.loDate||T.loPick) return;
    var ch=lovCh(b.getAttribute('data-k')); if(!ch) return;
    if(!reduced()) an(b,{scale:[0.9,1.08,1],duration:320,ease:'outBack'});
    if(!lovOpen(ch)){ toast('🔒 '+CAREER[ch.st].n+'(으)로 승진하면 만나요'); sBad(); return; }
    T.loSel=ch.k; sClick();
    var c=LV().c[ch.k];
    if(!c.m){ T.loDlg={k:ch.k,lines:ch.meet,i:0,meet:1}; this.ov(); sTalk(); }
    else {
      var p=znXY(e,sc), l=lovLv(c.a); znPop(sc,p[0],p[1]-30,'💗','big');
      if(Math.random()<0.5){ T.loDlg={k:ch.k,lines:[[ch.k,lovHiLine(ch,l)]],i:0}; this.ov(); sTalk(); }
    }
    this.draw(); znPanel(true);
  },
  info:function(){
    var z=LV(), met=LOV_CH.filter(function(ch){ return z.c[ch.k].m; }).length, d=lovDay();
    return '<b>💕 데이트 골목</b><span>만난 사람 '+met+'/'+LOV_CH.length+' · 오늘 '+d.ic+' '+esc(d.n)+'</span>';
  },
  row:function(ic,n,d,a,btn,sub,can){
    return '<div class="zr'+(can?' can':'')+'"><span class="zr-ic">'+ic+'</span><div class="zr-tx"><b>'+esc(n)+'</b><i>'+d+'</i></div><button type="button" class="zr-b" data-cg="znact" data-a="'+a+'"'+(can?'':' aria-disabled="true"')+'>'+btn+'<small>'+sub+'</small></button></div>';
  },
  panel:function(){
    var ch=lovCh(T.loSel); if(!ch) return '';
    var c=LV().c[ch.k], now=Date.now(), h='';
    if(!lovOpen(ch)) return '<div class="zr-tip">'+esc(CAREER[ch.st].n)+'(으)로 승진하면 이 동네에서 새 사람을 만나요.</div>';
    h+=alGate('love',ch.k);
    if(!T.alLoveOld) return h;
    if(!c.m) return h+'<div class="zr-tip">위에서 <b>누구지?</b>를 눌러 먼저 인사해 봐요.</div>'+this.row('👋','처음 만나기',esc(ch.job)+'에게 말을 걸어요','meet','만나기','무료',true);
    var l=lovLv(c.a), nx=l<4?LOV_LV[l+1]:100, pv=LOV_LV[l], pc=l<4?Math.round((c.a-pv)/(nx-pv)*100):100;
    h+='<div class="lo-hd" style="--lc:'+ch.c+'"><span class="lo-pt">'+lovArt(ch)+'</span><div><b>'+esc(ch.n)+' <small>'+esc(ch.job)+'</small></b><span class="lo-lvn">'+(S.fam&&S.fam.sp===ch.k?'💍 배우자':LOV_LN[l])+' <span class="lo-hs">'+lovHearts(c.a)+'</span></span>'+
      '<span class="lo-bar"><i style="width:'+pc+'%"></i></span><em>'+(l<4?('다음 단계까지 💕 '+Math.ceil(nx-c.a)):'최고 단계예요')+' · 지금 보너스 '+lovBonusTxt(ch,l)+'</em></div></div>';
    var q=lovQ(c), hm=lovHiMax(), hq=q.h<hm, hcd=lovHiCd(), hi=hq&&now-c.hi>=hcd;
    h+=this.row('👋','인사하기','💕 +3 · 오늘 '+q.h+'/'+hm+'번','hi','인사',!hq?'내일 또':(hi?'무료':lovLeft(hcd-(now-c.hi))),hi);
    var gq=q.g<LOV_G_MAX, gOk=gq&&now-c.g>=LOV_G_CD;
    h+='<div class="zr-tip">🎁 선물은 하루 '+LOV_G_MAX+'번 · 오늘 '+q.g+'/'+LOV_G_MAX+'</div>';
    LOV_G.forEach(function(g,i){
      var pr=lovPrice(g.m), kn=c.gk[g.k], pf=ch.p[g.k], tag=kn?(pf===2?' <span class="lo-pf l">제일 좋아해요</span>':(pf===1?' <span class="lo-pf">좋아해요</span>':' <span class="lo-pf m">그저 그래요</span>')):' <span class="lo-pf q">반응은 줘 봐야 알아요</span>';
      h+=ZN_IMPL.love.row(g.ic,g.n,'선물하기'+tag,'g'+i,'선물',!gq?'내일 또':(gOk?won(pr):lovLeft(LOV_G_CD-(now-c.g))),gOk&&S.m>=pr);
    });
    if(l<2) h+=this.row('🎟️','데이트','친구가 되면 열려요 (💕 '+LOV_LV[2]+')','date','잠김','',false);
    else { var dq=q.t<LOV_D_MAX, dOk=dq&&now-c.d>=LOV_D_CD, dp=lovPrice(LOV_PL[0].m); h+=this.row('🎟️','데이트','하루 1번 · 장소 '+LOV_PL.filter(function(p){ return l>=p.lv; }).length+'곳 · 고른 말에 따라 💕와 보상이 달라져요 · '+c.dn+'번 함','date','장소 고르기',!dq?'내일 또':(dOk?(won(dp)+'부터'):lovLeft(LOV_D_CD-(now-c.d))),dOk&&S.m>=dp); }
    var alb=lovAlbum(ch,c), an=alb.filter(function(x){ return x.on; }).length;
    h+='<div class="zr-tip">📸 <b>추억 앨범 '+an+'/'+alb.length+'</b> · 좋은 데이트를 하면 채워져요'+(c.ab?' · 완성!':' · 다 채우면 ⭐ +5')+'</div><div class="lo-alb">'+alb.map(function(x){ return '<span class="'+(x.on?'on':'')+'">'+x.ic+' '+esc(x.n)+'</span>'; }).join('')+'</div>';
    var fm=S.fam||{};
    if(l>=4&&!fm.sp){ var pp=lovPrice(40), pOk=c.dn>=5; h+=this.row('💍','프러포즈',pOk?'반지를 준비해서 마음을 전해요 · 결혼하면 보너스 +10%p와 우리 집이 생겨요':('데이트를 5번 하면 열려요 (지금 '+c.dn+'번)'),'prop','프러포즈',won(pp),pOk&&S.m>=pp); }
    else if(fm.sp===ch.k) h+=this.row('🏡','우리 집 가기','결혼한 지 '+fmDays()+'일째 · 신혼 생활과 아이들','home','가기','',true);
    else if(fm.sp&&l>=4) h+='<div class="zr-tip">'+esc((lovCh(fm.sp)||{}).n||'')+'와(과) 결혼했어요. '+esc(ch.n)+'와(과)는 좋은 친구로 지내요.</div>';
    if(l>=4){ var lOk=c.l!==kstDay(); h+=this.row('🍱','연인 도시락','하루 한 번 · 정성 가득 응원','lunch','받기',lOk?'오늘 것':'내일 또',lOk); }
    return h;
  },
  act:function(a){
    var ch=lovCh(T.loSel); if(!ch||!lovOpen(ch)) return false;
    var z=LV(), c=z.c[ch.k], now=Date.now(), sc=$('#znSc'), r=sc?sc.getBoundingClientRect():{width:300,height:200}, g, v;
    if(a==='dnext'){
      var d=T.loDlg; if(!d) return false; d.i++;
      if(d.i>=d.lines.length){ T.loDlg=null; if(d.wed){ fmWed(ch.k); this.draw(); } if(d.meet){ c.m=1; c.a=Math.max(c.a,5); banner('<b>💕 '+esc(ch.n)+'와(과) 처음 만났어요</b><i>'+esc(ch.job)+' · 인사하고 선물하며 친해져요</i>','ach',2200); sWin(); this.draw(); } }
      else sTalk();
      this.ov(); return true;
    }
    if(a==='meet'){ if(c.m) return false; T.loDlg={k:ch.k,lines:ch.meet,i:0,meet:1}; this.ov(); sTalk(); return true; }
    if(!c.m) return false;
    if(a==='hi'){
      if(now-c.hi<lovHiCd()||lovQ(c).h>=lovHiMax()) return false; c.hi=now; lovQ(c).h++; g=lovGain(ch.k,3);
      T.loDlg={k:ch.k,lines:[[ch.k,lovHiLine(ch,lovLv(c.a))]],i:0}; this.ov();
      znPop(sc,r.width/2,r.height*0.35,'💕 +'+g,'big'); sTalk(); this.draw(); return true;
    }
    if(a.charAt(0)==='g'&&a.length===2){
      var gi=+a.charAt(1), gf=LOV_G[gi]; if(!gf||now-c.g<LOV_G_CD||lovQ(c).g>=LOV_G_MAX) return false;
      var pr=lovPrice(gf.m); if(S.m<pr) return false;
      S.m-=pr; c.g=now; lovQ(c).g++; var pf=ch.p[gf.k]; c.gk[gf.k]=1; msProg('gift',1);
      g=lovGain(ch.k,[2,5,10][pf]+gi);
      var say=pf===2?'이거 제가 제일 좋아하는 거예요! 어떻게 알았어요?':(pf===1?'와, 고마워요. 잘 쓸게요!':'아… 마음만 받을게요. 고마워요.');
      T.loDlg={k:ch.k,lines:[[ch.k,say]],i:0}; this.ov();
      znPop(sc,r.width/2,r.height*0.35,(pf===2?'💖 ':'💕 ')+'+'+g,'big'); if(pf===2) burst(r.width/2,r.height*0.4,10,['💖','✨','💕']);
      this.draw(); return true;
    }
    if(a==='date'){
      if(lovLv(c.a)<2||now-c.d<LOV_D_CD||lovQ(c).t>=LOV_D_MAX||T.loDate) return false;
      T.loDlg=null; T.loPick=ch.k; this.ov(); sClick(); return true;
    }
    if(a==='dpx'){ T.loPick=null; this.ov(); return true; }
    if(a.indexOf('dp')===0){
      var pi=+a.slice(2), pl=LOV_PL[pi]; if(!pl||T.loPick!==ch.k||lovLv(c.a)<pl.lv||now-c.d<LOV_D_CD||lovQ(c).t>=LOV_D_MAX) return false;
      var pc=lovPrice(pl.m); if(S.m<pc) return false;
      S.m-=pc; c.d=now; lovQ(c).t++; T.loPick=null;
      var sc2, bit;
      if(pi===0){ var n=c.dn%ch.dt.length; sc2=ch.dt[n]; bit=n; }
      else if(pl.mg){ sc2={pl:pl.ic+' '+pl.n,q:'인형 뽑기 한 판! 분홍 칸에서 멈추면 대성공이에요.',o:[]}; bit=9+pi; }
      else { var q=pl.sc[Math.floor(Math.random()*pl.sc.length)]; sc2={pl:pl.ic+' '+pl.n,q:q.q,o:q.o}; bit=9+pi; }
      T.loDate={k:ch.k,s:sc2,ord:[0,1,2].sort(function(){ return Math.random()-0.5; }),r:null,x:pl.x,bit:bit,pi:pi,mg:pl.mg?1:0,t0:performance.now()};
      this.ov(); sTalk(); return true;
    }
    if(a==='dmg'){
      var dm=T.loDate; if(!dm||!dm.mg||dm.r!=null||dm.k!==ch.k) return false;
      var ph=((performance.now()-dm.t0)/900)%2, pos=3+94*(ph<1?ph:2-ph), sco=Math.abs(pos-50)<=10?2:(Math.abs(pos-50)<=25?1:0);
      dm.s={pl:dm.s.pl,q:dm.s.q,o:[['',sco,LOV_PL[dm.pi].rp[sco]]]}; dm.mg=0;
      return this.act('dc0');
    }
    if(a==='prop'){
      if(lovLv(c.a)<4||(S.fam&&S.fam.sp)||c.dn<5) return false;
      var rp=lovPrice(40); if(S.m<rp) return false; S.m-=rp;
      T.loDlg={k:ch.k,lines:LOV_PROP[ch.k]||[['me','결혼해 줄래요?'],[ch.k,'네!']],i:0,wed:1}; this.ov(); sTalk(); return true;
    }
    if(a==='home'){ if(!S.fam||S.fam.sp!==ch.k) return false; setTimeout(function(){ znGo('fam'); },0); return true; }
    if(a.indexOf('dc')===0){
      var dt=T.loDate; if(!dt||dt.r!=null||dt.k!==ch.k) return false;
      var oi=+a.slice(2), s=dt.s.o[oi]; if(!s) return false;
      dt.r=oi; c.dn++; msProg('date',1);
      dt.g=lovGain(ch.k,[2,8,15][s[1]]+(s[1]?(dt.pi||0)*2:0));
      dt.v=s[1]?Math.max(20,znRef()*(s[1]===2?2.4:1)*(dt.x||1)):0; if(dt.v) earn(dt.v);
      if(s[1]>=1&&dt.bit!=null) c.mm|=(1<<dt.bit);
      if(!c.ab){ var al=lovAlbum(ch,c); if(al.every(function(x){ return x.on; })){ c.ab=1; S.star+=5; setTimeout(function(){ banner('<b>📸 '+esc(ch.n)+'와(과)의 추억 앨범 완성!</b><i>⭐ +5</i>','ach',2400); sWin(); },900); } }
      if(s[1]===2){ var bk=ch.bk==='tap'?'tap':'cps'; T.buffs[bk]={x:2,until:now+60000}; dt.bf=(bk==='tap'?'👆 터치':'🚀 자동')+' ×2 · 60초'; burst(r.width/2,r.height*0.4,16,['💖','💕','✨','💗']); sWin(); }
      else if(s[1]===1) sCoin(); else sBad();
      this.ov(); return true;
    }
    if(a==='dend'){ if(!T.loDate) return false; T.loDate=null; this.ov(); this.draw(); return true; }
    if(a==='lunch'){
      if(lovLv(c.a)<4||c.l===kstDay()) return false; c.l=kstDay();
      v=Math.max(50,znRef()*6); earn(v); lovGain(ch.k,1);
      T.loDlg={k:ch.k,lines:[[ch.k,'오늘 도시락이에요. 다 먹고 힘내요!']],i:0}; this.ov();
      znPop(sc,r.width/2,r.height*0.35,'🍱 +'+fmt(v),'big'); burst(r.width/2,r.height*0.4,12,['🍱','💕','🪙']); return true;
    }
    return false;
  }
};

var LOV_CSS=[
'.zn[data-z="love"] .zn-sc{background:linear-gradient(#ffd6e6,#ffeef4 46%,#f3d9b8 46%,#ead0aa)}',
'.lo-sky{position:absolute;inset:0 0 54% 0;pointer-events:none}.lo-sun{position:absolute;right:8%;top:6%;font-size:34px;line-height:0}.lo-cl{position:absolute;left:10%;top:12%;font-size:34px;line-height:0;opacity:.9}',
'.lo-shops{position:absolute;left:3%;right:3%;top:16%;height:32%;display:flex;gap:4px;pointer-events:none}',
'.lo-sh{flex:1;position:relative;border:2.5px solid #2b1d16;border-bottom:0;border-radius:8px 8px 0 0;background:#fff6e0}',
'.lo-sh::before{content:"";position:absolute;left:-3px;right:-3px;top:-2px;height:28%;border:2.5px solid #2b1d16;border-radius:6px;background:repeating-linear-gradient(90deg,var(--aw) 0 9px,#fff 9px 18px)}',
'.lo-sh::after{content:"";position:absolute;left:24%;right:24%;bottom:0;height:38%;border:2px solid #2b1d16;border-bottom:0;border-radius:4px 4px 0 0;background:#9fd8ff}',
'.lo-sh b{position:absolute;left:50%;top:34%;transform:translateX(-50%);font-size:10px;font-weight:950;color:#2b1d16;white-space:nowrap}',
'.lo-sh.fl{--aw:#ff8fc3}.lo-sh.cv{--aw:#5fa8ff}.lo-sh.cf{--aw:#e0a85c}.lo-sh.gy{--aw:#5fbf5a}.lo-sh.hb{--aw:#b98cff}',
'.lo-walk{position:absolute;left:0;right:0;top:48%;height:6px;background:#c9a77a;border-top:2px solid #2b1d16}',
'.lo-row{position:absolute;left:2%;right:2%;bottom:4%;top:50%;display:flex;align-items:flex-end;justify-content:space-around;gap:2px}',
'.lo-ch{appearance:none;position:relative;flex:1;max-width:20%;display:flex;flex-direction:column;align-items:center;gap:1px;padding:2px 0 4px;border:0;background:none;color:#2b1d16;touch-action:manipulation;-webkit-tap-highlight-color:transparent}',
'.lo-ch .lo-art{font-size:56px;line-height:0;position:relative}',
'.lo-ch .lo-art::after{content:"";position:absolute;left:18%;right:18%;bottom:-2px;height:8px;border-radius:50%;background:radial-gradient(rgba(43,29,22,.32),transparent 70%)}',
'.lo-ch.sel .lo-art::before{content:"";position:absolute;left:50%;top:50%;width:76px;height:76px;margin:-38px 0 0 -38px;border-radius:50%;background:radial-gradient(color-mix(in srgb,var(--lc) 55%,transparent),transparent 70%)}',
'.lo-ch b{font-size:11.5px;font-weight:950;padding:1px 8px;border-radius:9px;background:#fff;border:2px solid #2b1d16;white-space:nowrap}',
'.lo-ch.sel b{background:var(--lc)}',
'.lo-ch.lk{opacity:.6}.lo-ch em{position:absolute;top:0;right:8%;padding:0 5px;border-radius:7px;background:#ff5d6c;color:#fff;font-size:9.5px;font-weight:950;font-style:normal;border:1.5px solid #2b1d16}',
'.lo-ch.nw .lo-art{animation:loBob 1.2s ease-in-out infinite}@keyframes loBob{50%{transform:translateY(-4px)}}',
'.lo-hs{display:inline-flex;gap:0;font-size:11px;line-height:1;letter-spacing:-1px}.lo-hs i{font-style:normal;color:#c9a7b4}.lo-hs i.on{color:#ff4d7d}',
'.lo-ov{position:absolute;inset:0;z-index:6;display:flex;align-items:center;justify-content:center;padding:8px;background:rgba(43,29,22,.28)}',
'.lo-card{position:relative;display:flex;flex-wrap:wrap;align-items:center;gap:8px;width:min(340px,94%);padding:10px 12px;border-radius:16px;background:#fff6e0;color:#2b1d16;border:3px solid #2b1d16;box-shadow:0 5px 0 rgba(43,29,22,.35)}',
'.lo-card .lo-pt{flex:none;font-size:56px;line-height:0}',
'.lo-tx{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}.lo-tx b{font-size:13px;font-weight:950}.lo-tx i{font-style:normal;font-size:13px;font-weight:750;line-height:1.45}',
'.lo-nx{appearance:none;margin-left:auto;padding:6px 14px;border-radius:12px;background:#ff6b9a;color:#fff;font-size:13px;font-weight:950;border:2.5px solid #2b1d16;box-shadow:0 3px 0 #2b1d16}.lo-nx:active{transform:translateY(2px);box-shadow:0 1px 0 #2b1d16}',
'.lo-pl{position:absolute;left:12px;top:-11px;padding:1px 9px;border-radius:9px;background:#ff6b9a;color:#fff;font-size:10.5px;font-weight:950;border:2px solid #2b1d16}',
'.lo-ops{flex:1 0 100%;display:flex;flex-direction:column;gap:5px}',
'.lo-op{appearance:none;text-align:left;padding:7px 10px;border-radius:11px;background:#fff;color:#2b1d16;font-size:12.5px;font-weight:850;border:2px solid #2b1d16;box-shadow:0 2px 0 #2b1d16}.lo-op:active{transform:translateY(2px);box-shadow:none;background:#ffe3ee}',
'.lo-res{flex:1 0 100%;display:flex;flex-direction:column;align-items:center;gap:2px;padding:5px;border-radius:10px;background:#fff}.lo-res strong{font-size:15px;font-weight:950}.lo-res span{font-size:11.5px;font-weight:850;color:#a0581d;text-align:center}',
'.lo-card.r2 .lo-res{background:#ffe3ee}.lo-card.r0 .lo-res{background:#eef0f4}',
'.lo-hd{display:flex;gap:8px;align-items:center;padding:7px 9px;margin-bottom:6px;border-radius:14px;border:2px solid #2b1d16;background:color-mix(in srgb,var(--lc) 22%,#fff)}',
'.lo-hd .lo-pt{flex:none;font-size:46px;line-height:0}.lo-hd>div{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}',
'.lo-hd b{font-size:14px;font-weight:950}.lo-hd b small{font-size:10.5px;font-weight:800;opacity:.7}.lo-lvn{font-size:11.5px;font-weight:900;display:flex;gap:6px;align-items:center}',
'.lo-bar{display:block;height:8px;border-radius:5px;background:#fff;border:1.5px solid #2b1d16;overflow:hidden}.lo-bar i{display:block;height:100%;background:linear-gradient(90deg,#ff8fb4,#ff4d7d)}',
'.lo-hd em{font-style:normal;font-size:10.5px;font-weight:800;opacity:.8}',
'.lo-pf{display:inline-block;margin-left:3px;padding:0 5px;border-radius:6px;font-size:9.5px;font-weight:900;background:#fff1c8;border:1px solid rgba(43,29,22,.3)}.lo-pf.l{background:#ffd0df}.lo-pf.m{background:#eef0f4}.lo-pf.q{background:#f4f0ff}'
].join('\n');

/* ---------- 🎁 할 거리 더하기: 택배 종류, 길거리 사건, 동료, 업적, 세입자 일, 도색, 펀드, 동네 소식, 데이트 골목 사람·대사·선물·데이트 (모두 이 게임만의 것) ---------- */

/* 택배 종류 */
PARCELS.push(
  {id:'i',ic:'🧊',n:'냉동 아이스박스',need:[5,7],x:1.6,w:6,fresh:4},
  {id:'p',ic:'🦴',n:'반려동물 간식',need:[3,5],x:1.1,w:7},
  {id:'d',ic:'📜',n:'등기 서류',need:[4,4],x:1.8,w:4},
  {id:'k',ic:'🎂',n:'생일 케이크',need:[6,8],x:2.2,w:4,fresh:5}
);

/* 동료 카드 */
CARDS.push(
  {id:'baker',r:'C',ic:'🥐',n:'새벽 빵집 제빵사',b:'del',v:0.08},
  {id:'guard',r:'C',ic:'💂',n:'아파트 경비 아저씨',b:'off',v:0.03},
  {id:'mech',r:'R',ic:'🧑‍🏭',n:'단골 정비소 사장',b:'cps',v:0.1},
  {id:'twin',r:'R',ic:'👯',n:'쌍둥이 알바생',b:'combo',v:150},
  {id:'owl',r:'E',ic:'🦉',n:'밤샘 배차 부엉이',b:'call',v:0.5},
  {id:'sun',r:'L',ic:'☀️',n:'첫차의 태양',b:'peak',v:4}
);

/* 길거리 사건 */
EVENTS.push(
  {ic:'🎈',t:'꼬마가 풍선을 놓쳤어요',d:'가로수에 걸려서 울먹이고 있어요.',
    a:{l:'🪜 사다리 빌려서 꺼내 주기',s:function(){ return '⭐ 별점 +1 · '+won(evBase()*0.6); },f:function(){ var v=evBase()*0.6; S.star+=1; earn(v); return ['🎈 꼬마가 활짝 웃어요','⭐ +1 · 엄마가 고맙다며 '+won(v)]; }},
    b:{l:'🎁 새 풍선 사 주기',s:function(){ return '정산금 '+won(evBase()*0.3)+' · 40초 동안 터치 수익 ×3'; },cost:function(){ return evBase()*0.3; },f:function(){ buff('tap',3,40); return ['🎁 새 풍선이 더 커요','기분이 좋아져서 40초 동안 터치 ×3']; }}},
  {ic:'🐈',t:'상자 안에서 야옹 소리가?',d:'빈 상자에 아기 고양이가 들어가 있어요.',
    a:{l:'🧤 조심히 꺼내 주기',s:function(){ return '50% 확률로 🎁 선물상자'; },f:function(){ if(Math.random()<0.5){ S.box+=1; return ['🐈 엄마 고양이가 왔어요','근처 가게 사장님이 선물상자를 줬어요']; } var v=evBase()*1.2; earn(v); return ['🐈 무사히 구조!','동네 사람들이 모아 준 '+won(v)]; }},
    b:{l:'📸 같이 사진 찍기',s:function(){ return '피크 게이지 +50%'; },f:function(){ addRush(0.5); return ['📸 동네 인기 사진','힘이 솟아서 피크 게이지 +50%']; }}},
  {ic:'🔋',t:'전동 카트 배터리가 깜빡여요',d:'아직 배송할 곳이 열 군데나 남았어요.',
    a:{l:'🔌 편의점에서 충전하기',s:function(){ return '정산금 '+won(evBase()*0.3)+' · 60초 동안 자동 수익 ×2'; },cost:function(){ return evBase()*0.3; },f:function(){ buff('cps',2,60); return ['🔌 완충!','60초 동안 자동 수익 ×2']; }},
    b:{l:'🛒 손수레로 밀고 가기',s:function(){ return '15초 동안 터치 수익 ×5'; },f:function(){ buff('tap',5,15); return ['🛒 근육이 불타요','15초 동안 터치 ×5, 연타하세요!']; }}},
  {ic:'🧾',t:'착불 택배인데 잔돈이 없대요',d:'고객님이 지갑을 뒤적이고 있어요.',
    a:{l:'🙂 다음에 주셔도 돼요',s:function(){ return '⭐ 별점 +1 · 30초 동안 콤보가 안 끊겨요'; },f:function(){ S.star+=1; T.keepUntil=Date.now()+30000; return ['🙂 따뜻한 기사님','⭐ +1 · 기분 좋게 30초 동안 콤보 유지']; }},
    b:{l:'🏧 근처 현금인출기까지 같이 가기',s:function(){ return '확정 '+won(evBase()*1.2); },f:function(){ var v=evBase()*1.2; earn(v); return ['🏧 깔끔하게 정산','수고비까지 '+won(v)]; }}},
  {ic:'🎉',t:'오늘은 동네 축제 날!',d:'골목마다 부스가 가득해요.',
    a:{l:'🎪 부스 배송 맡기',s:function(){ return '30초 동안 터치 ×3, 자동 수익 ×2'; },f:function(){ buff('tap',3,30); buff('cps',2,30); return ['🎪 축제 배송왕','30초 동안 터치 ×3, 자동 ×2']; }},
    b:{l:'🍢 잠깐 구경하기',s:function(){ return '데이트 골목 사람들과 친해져요'; },f:function(){ var z=S.love, n=0; if(z) LOV_CH.forEach(function(ch){ if(z.c[ch.k]&&z.c[ch.k].m){ lovGain(ch.k,3); n++; } }); if(!n){ S.star+=1; return ['🍢 어묵 하나 먹고 출발','⭐ +1']; } return ['🍢 아는 얼굴이 가득','만난 사람 모두와 💕 +3']; }}},
  {ic:'📮',t:'503호 할머니가 편지를 부탁해요',d:'"손주한테 보내는 거라 꼭 오늘 가야 해요."',
    a:{l:'🏤 우체국까지 직접 가기',s:function(){ return '⭐ 별점 +2'; },f:function(){ S.star+=2; return ['🏤 오늘 안에 접수 완료','⭐ +2 · 할머니가 귤을 한 봉지 주셨어요 🍊']; }},
    b:{l:'📷 사진으로 찍어 보내 드리기',s:function(){ return won(evBase()*0.8)+' · 30초 동안 콤보 유지'; },f:function(){ var v=evBase()*0.8; earn(v); T.keepUntil=Date.now()+30000; return ['📷 손주가 바로 답장했어요',won(v)+' · 30초 동안 콤보 유지']; }}},
  {ic:'🌙',t:'한밤의 긴급 배송 요청',d:'"내일 아침 발표 자료예요. 꼭 부탁드려요!"',need:'call',
    a:{l:'🌙 받기',s:function(){ return '80% 확률로 '+won(evBase()*3.5); },f:function(){ if(Math.random()<0.8){ var v=evBase()*3.5; earn(v); return ['🌙 시간 안에 도착!','감사 인사와 함께 '+won(v)]; } var w=evBase()*0.5; earn(w); return ['🌧️ 길이 미끄러웠어요','조금 늦었지만 '+won(w)+' 받았어요']; }},
    b:{l:'😴 오늘은 쉬기',s:function(){ return '피크 게이지 +25%'; },f:function(){ addRush(0.25); return ['😴 푹 잤어요','개운해서 피크 게이지 +25%']; }}},
  {ic:'🏆',t:'동네 기사 대회 초대장',d:'"분류 실력을 겨뤄 봅시다!"',need:'rush',
    a:{l:'🏆 참가하기',s:function(){ return '분류 러시 시작 · 보상 ×1.5'; },f:function(){ setTimeout(function(){ startRush(1.5); },350); return null; }},
    b:{l:'👀 구경만 하기',s:function(){ return '30초 동안 자동 수익 ×2'; },f:function(){ buff('cps',2,30); return ['👀 좋은 걸 배웠어요','30초 동안 자동 수익 ×2']; }}}
);

/* 세입자 일: [아이콘, 이름, 보상 종류] c 정산금 · s 별점 · b 정산금+자동 수익 · g 선물상자 */
var MO_TEN=[['🔧','수리 요청','c'],['🎂','세입자 생일','c'],['📦','택배 왔어요','c'],['🐱','고양이 구조','s'],['💡','복도 전등이 나갔어요','c'],['🚰','수도가 새요','b'],['🌱','옥상 텃밭 수확','b'],['🍡','이사 떡 돌리기','g'],['🔑','열쇠를 잃어버렸대요','s']];
function moTenant(ev,sc,x,y){
  var v=Math.max(C().rent*90,znRef()*0.8), t=ev.k||'c', msg;
  if(t==='s'){ S.star+=1; v*=0.5; msg='⭐ +1과 '+won(v); }
  else if(t==='b'){ buff('cps',2,30); msg=won(v)+' · 30초 동안 자동 ×2'; }
  else if(t==='g'&&Math.random()<0.25){ S.box+=1; v*=0.3; msg='🎁 선물상자와 '+won(v); }
  else { if(t==='g') v*=1.3; msg=won(v); }
  znGain(v,sc,x,y-20,true);
  banner('<b>'+ev.ic+' '+esc(ev.n)+' 해결!</b><i>세입자분이 고맙다며 '+msg+'</i>','ach',1700);
  msProg('tenant',1);
}

/* 차고 도색 (기존 순서는 그대로, 뒤에 더해요) */
ZN_PAINT.push(
  {n:'벚꽃',c:'#ffc0d9',f:'hue-rotate(320deg) saturate(.8) brightness(1.12)'},
  {n:'숲속',c:'#3f9a5a',f:'hue-rotate(90deg) saturate(1.1) brightness(.92)'},
  {n:'은하수',c:'linear-gradient(90deg,#1b1640,#5f3dc4,#00d2ff)',f:'hue-rotate(250deg) saturate(1.6) brightness(.85)'}
);

/* 택배 거래소 */
FUNDS.push(
  {id:'evt',ic:'🔋',n:'전기 화물차 펀드',vol:0.035,dr:0.0002,d:'충전소가 늘면 같이 올라요'},
  {id:'lunch',ic:'🍱',n:'도시락 체인 배당주',vol:0.016,dr:0.00014,d:'점심시간처럼 꾸준해요'}
);
NEWS.push(
  ['evt',1,'🔋 전기 화물차 보조금 확대! 충전 펀드 상승'],['evt',-1,'🪫 배터리 원료값 급등에 전기 화물차 펀드 하락'],
  ['lunch',1,'🍱 직장인 점심 도시락 열풍! 배당주 상승'],['lunch',-1,'🥗 샐러드 유행에 도시락 체인 주춤'],
  ['tan',1,'🍊 감귤 초콜릿 대박 상품 등극, 귤농장 펀드 웃음'],['coin',1,'🪙 택배코인으로 붕어빵 결제 가능? 코인 들썩']
);

/* 동네 소식 */
LOV_DAY.push(
  {k:'race',ic:'🏁',n:'레이스 축제',d:'레이스 보상 ×1.5'},
  {k:'hub',ic:'🏭',n:'분류센터 특근',d:'분류 수익 +30%'},
  {k:'rent',ic:'🏙️',n:'월세 받는 날',d:'월세 +25%'},
  {k:'ev',ic:'🎲',n:'사건 많은 날',d:'사건 보상 +40%'},
  {k:'cmb',ic:'🔥',n:'손이 풀린 날',d:'콤보 유지 시간 +0.3초'},
  {k:'hi',ic:'👋',n:'인사의 날',d:'인사 대기 시간 절반'}
);
function lovHiCd(){ return lovDayIs('hi')?LOV_HI_CD/2:LOV_HI_CD; }

/* 선물 두 가지 더 */
LOV_G.push({k:'choco',ic:'🍫',n:'수제 초콜릿',m:0.9},{k:'ear',ic:'🎧',n:'무선 이어폰',m:8});
LOV_G.sort(function(a,b){ return a.m-b.m; });

/* 다섯 번째 사람: 분류장 민지 */
LOV_CH.push({k:'minji',n:'민지',job:'새벽 분류장 선배',st:3,bk:'hub',bn:'분류 수익',c:'#b98cff',p:{coffee:1,cake:2,flower:0,book:1},
  lk:{skin:'#f4c8a0',shirt:'#c9b2ff',pants:'#3a4158',hair:'#5a3a24'},hx:'<path d="M33 10 Q42 14 38 28 Q36 20 32 15Z" fill="#5a3a24"/><rect x="13" y="30" width="9" height="7" rx="1.5" fill="#cf9150" stroke-width="1.4"/>',
  meet:[['minji','어, 처음 분류 가르쳐 준 거 기억나? 요즘 잘한다고 소문났던데.'],['me','다 선배 덕분이죠.'],['minji','말은 잘해! 퇴근하고 떡볶이 어때? 내가 살게.']],
  hi:[['오늘 레인 몇 번 맡았어? 난 3번!','상자 테이프 또 잘 안 뜯기지? 요령 알려 줄게.'],['분류 끝나고 자판기 커피 한 잔 해.','요즘 새벽 공기 좋다, 그치?'],['너랑 같은 조 되면 시간이 빨리 가.','오늘 바코드 찍는 소리 리듬 타더라, ㅋㅋ'],['…사실 일부러 같은 조 신청했어.','해 뜨는 거 보면서 같이 퇴근하자.'],['내 레인 옆자리는 평생 네 거야.','오늘도 무사히 끝내고 아침 먹으러 가자.']],
  dt:[
    {pl:'🌄 새벽 퇴근길 산책',q:'밤새 일하고 보는 해, 어때?',o:[['너랑 보니까 더 예쁜 것 같아.',2,'…아침부터 그런 말 하기야?'],['졸려서 눈이 감겨.',1,'ㅋㅋ 그럼 빨리 들어가 자.'],['그냥 해네.',0,'감성이 하나도 없네.']]},
    {pl:'🍢 포장마차 떡볶이',q:'떡볶이 국물에 튀김 찍어 먹는 거, 찬성?',o:[['무조건 찬성! 김말이부터.',2,'역시 우리 통한다니까.'],['순대가 더 좋은데.',1,'그럼 순대도 시키자.'],['밀가루는 안 먹어.',0,'아… 어묵 국물이라도.']]},
    {pl:'🏷️ 분류 대결 연습',q:'누가 더 빨리 분류하나 내기할래?',o:[['진 사람이 아침밥 사기!',2,'좋아, 각오해!'],['선배한테 어떻게 이겨요.',1,'해 보기 전에 포기하지 마.'],['쉬는 날까지 일 얘기는 싫어.',0,'…그래, 미안.']]},
    {pl:'🎳 볼링장',q:'스트라이크 치면 소원 하나 들어주기?',o:[['좋아, 소원 벌써 정했어.',2,'뭔데? 궁금해 죽겠네.'],['거터만 안 나면 다행이야.',1,'자세 잡아 줄게.'],['볼링은 손목 아파.',0,'그럼 구경해…']]},
    {pl:'🌌 옥상 별 보기',q:'저 별자리 알아? 난 하나도 몰라.',o:[['우리가 이름 지어 주자.',2,'그럼 저건 ‘택배자리’ 할래.'],['북두칠성 같은데.',1,'오, 아는 척 성공.'],['추운데 내려가자.',0,'조금만 더 있자니까…']]}
  ]});

/* 인사 대사 한 줄씩 더 (단계마다) */
var MO_HI={
  harin:['오늘 기사님 오시는 길에 해바라기 폈죠?','오늘은 꽃말 하나 알려 드릴까요?','같이 가게 문 닫고 산책해요.','기사님 오는 소리만 들어도 웃음이 나요.','오늘 저녁은 제가 만들게요.'],
  seojun:['새로 들어온 젤리, 맛 좀 봐 줄래요?','기사님 몫으로 우유 하나 빼 뒀어요.','요즘 손님들이 기사님 안부를 물어요.','계산대 뒤에 기사님 사진 붙여도 돼요?','우리 가게 불은 기사님 올 때까지 켜 둘게요.'],
  yuna:['오늘의 원두는 고소한 맛이에요!','기사님 컵에 이름 써 뒀어요.','새 메뉴 시음단 1호 해 줄래요?','오늘 거품이 하트 모양으로만 나와요.','마감 후 카페는 우리 둘만의 공간이에요.'],
  taeo:['오늘 계단 몇 개 올랐는지 맞혀 볼까요?','물 많이 마셔요. 제 물통 반 줄게요.','주말에 등산 어때요? 경치 좋아요.','오늘따라 운동이 하나도 안 힘드네요.','운동보다 기사님이 더 좋아요.'],
  minji:['오늘 첫 상자는 내가 찍었다!','레인 막히면 소리쳐. 바로 갈게.','너 오늘 분류 기록 깼더라? 대박.','쉬는 시간마다 너 찾게 돼.','오늘 퇴근길도 같이 가는 거지?']
};
LOV_CH.forEach(function(ch){ var a=MO_HI[ch.k]; if(a) for(var i=0;i<5;i++) ch.hi[i].push(a[i]); });

/* 동네 데이트 두 가지 더 (사람마다) */
var MO_DT={
  harin:[
    {pl:'🌷 꽃시장 새벽 구경',q:'꽃 한 다발 직접 골라 볼래요?',o:[['하린 씨 닮은 분홍 튤립이요.',2,'…저 그 꽃 제일 좋아해요.'],['제일 큰 걸로 할게요!',1,'통 크시네요, 하하.'],['꽃 고르는 건 어려워요.',0,'그럼 제가 골라 드릴게요.']]},
    {pl:'🖼️ 동네 사진 전시',q:'이 사진 속 골목, 어디 같아요?',o:[['우리가 처음 만난 꽃집 앞이네요.',2,'기억하고 있었어요?'],['제 배송 구역 같아요.',1,'역시 길은 다 아시네요.'],['다 비슷해 보여요.',0,'자세히 보면 달라요…']]}
  ],
  seojun:[
    {pl:'🍜 새벽 라면 맛집 탐방',q:'라면에 뭐 넣어 먹어요?',o:[['서준 씨가 넣는 대로요.',2,'그럼 비밀 레시피 공개할게요.'],['치즈 한 장!',1,'오, 아는 사람이네.'],['라면은 몸에 안 좋아요.',0,'…오늘만 봐줘요.']]},
    {pl:'🎤 동전 노래방',q:'듀엣곡 하나 할래요?',o:[['좋아요, 화음은 제가 맡을게요.',2,'점수 100점 나오면 소원 들어주기!'],['박수 담당 할게요.',1,'박수도 리듬 타야 해요.'],['노래는 진짜 못해요.',0,'그럼 탬버린이라도…']]}
  ],
  yuna:[
    {pl:'🧁 디저트 카페 투어',q:'디저트 딱 하나만 고른다면?',o:[['유나 씨가 만든 거요.',2,'에이, 그럼 매일 만들어야겠네!'],['딸기 케이크요.',1,'봄 맛이죠!'],['단 거 안 좋아해요.',0,'헉, 그럼 왜 왔어요…']]},
    {pl:'📻 레코드 가게',q:'카페에 틀 노래 하나 골라 줘요!',o:[['둘이 처음 들은 그 노래요.',2,'…그거 매일 틀게요.'],['신나는 노래요!',1,'손님들 춤추겠다!'],['아무 노래나요.',0,'성의 없어요~']]}
  ],
  taeo:[
    {pl:'🚴 자전거 도로 질주',q:'다음 다리까지 경주할래요?',o:[['져도 웃으면서 갈게요!',2,'그 마음가짐 최고예요.'],['천천히 풍경 보면서 가요.',1,'그것도 좋네요.'],['다리 아파서 못 해요.',0,'그럼 제가 끌어 줄까요?']]},
    {pl:'🏸 공원 배드민턴',q:'몇 번 넘기는지 세어 볼까요?',o:[['백 번 채울 때까지요!',2,'좋아요, 오늘 안 끝나겠다!'],['열 번만 넘겨도 성공이요.',1,'목표는 소박하게!'],['바람 불어서 안 돼요.',0,'바람 탓은 반칙이에요.']]}
  ]
};
LOV_CH.forEach(function(ch){ var a=MO_DT[ch.k]; if(a) a.forEach(function(d){ ch.dt.push(d); }); });

/* 선물 취향 (새 선물과 민지까지 모두 정해 둬요) */
var MO_PF={harin:{choco:1,ear:0},seojun:{choco:1,ear:2},yuna:{choco:2,ear:1},taeo:{choco:0,ear:2},minji:{choco:1,ear:2}};
LOV_CH.forEach(function(ch){ var p=MO_PF[ch.k]||{}; LOV_G.forEach(function(g){ if(ch.p[g.k]==null) ch.p[g.k]=p[g.k]!=null?p[g.k]:1; }); });

/* 데이트 장소: 동네는 사람마다 다른 이야기, 나머지는 장소마다 이야기 · 놀이공원은 인형 뽑기 */
var LOV_PL=[
  {ic:'🏘️',n:'동네 데이트',lv:2,m:2.5,x:1},
  {ic:'🎬',n:'영화관',lv:2,m:3.5,x:1.4,sc:[
    {q:'공포 영화랑 로맨스 영화, 뭐 볼까요?',o:[['보고 싶은 거 봐요. 옆에 있으면 다 재밌어요.',2,'그럼 둘 다 볼까요? 하하.'],['팝콘 큰 걸로 사고 공포 영화!',1,'무서우면 팔 잡아도 돼요?'],['아무거나요, 졸릴 것 같아요.',0,'…잠들면 깨울게요.']]},
    {q:'영화 끝났어요. 어땠어요?',o:[['마지막 장면에서 같이 웃은 게 제일 좋았어요.',2,'저도 그 순간이 제일 좋았어요.'],['음악이 좋더라고요.',1,'맞아요, 귀에 계속 남아요.'],['솔직히 지루했어요.',0,'그래도 끝까지 봐 줘서 고마워요.']]},
    {q:'팝콘 마지막 한 알 남았어요.',o:[['반으로 나눠 먹어요.',2,'팝콘을 어떻게 나눠요, 귀엽게.'],['가위바위보로 정해요!',1,'좋아요, 진 사람이 음료수!'],['제가 먹을게요.',0,'아… 네.']]}]},
  {ic:'🌉',n:'강변 피크닉',lv:3,m:4.5,x:1.8,sc:[
    {q:'돗자리 어디에 펼까요?',o:[['노을 잘 보이는 저기요.',2,'센스 최고예요. 노을 같이 봐요.'],['편의점 가까운 데요.',1,'라면 먹기 딱이네요.'],['그냥 서서 있다 가요.',0,'벌써 가려고요?']]},
    {q:'2인용 자전거 같이 탈래요?',o:[['앞자리는 제가 맡을게요.',2,'든든하다. 꽉 잡을게요.'],['따로 한 대씩 타요.',1,'경주하는 거예요?'],['다리 아파서 패스요.',0,'그럼 저 혼자 한 바퀴만…']]},
    {q:'강바람이 좀 쌀쌀하네요.',o:[['제 겉옷 덮어요.',2,'따뜻하다… 고마워요.'],['따뜻한 거 사 올게요.',1,'빨리 와요, 기다릴게요.'],['그러니까 두껍게 입지 그랬어요.',0,'…맞는 말이긴 한데요.']]}]},
  {ic:'🎡',n:'놀이공원',lv:3,m:6,x:2.4,mg:1,rp:['아깝다! 다음엔 꼭 뽑아요.','집게에 걸렸다 떨어졌어요! 그래도 재밌었어요.','진짜 뽑았어요! 이 인형 평생 간직할게요.']},
  {ic:'🌊',n:'바닷가 당일치기',lv:4,m:9,x:3.6,sc:[
    {q:'파도 소리 좋다. 무슨 생각해요?',o:[['다음에도 같이 오고 싶다는 생각이요.',2,'저도요. 약속해요.'],['배고프다는 생각이요.',1,'바다 앞 국숫집 가요!'],['차 막힐 걱정이요.',0,'지금은 걱정 내려놔요.']]},
    {q:'모래사장에 이름 쓸래요?',o:[['둘 이름을 크게 쓸게요.',2,'파도가 지워도 기억할게요.'],['택배 상자 그림 그릴래요.',1,'역시 일 생각뿐이네요, 하하.'],['손에 모래 묻는 거 싫어요.',0,'그럼 저 혼자 쓸게요.']]},
    {q:'돌아가는 길, 졸려요…',o:[['어깨 빌려줄게요. 푹 자요.',2,'…고마워요. 오늘 최고였어요.'],['노래 틀어 줄게요.',1,'좋아하는 노래네요.'],['저도 졸려요.',0,'둘 다 자면 안 되는데…']]}]}
];
/* 추억 앨범: 동네 데이트 5가지 + 다른 장소 4곳 */
function lovAlbum(ch,c){
  var it=ch.dt.map(function(d,i){ return {ic:d.pl.split(' ')[0],n:d.pl.slice(d.pl.indexOf(' ')+1),on:!!(c.mm&(1<<i))}; });
  for(var i=1;i<LOV_PL.length;i++) it.push({ic:LOV_PL[i].ic,n:LOV_PL[i].n,on:!!(c.mm&(1<<(9+i)))});
  return it;
}
/* 프러포즈 대사 */
var LOV_PROP={
  harin:[['me','하린 씨, 이 꽃은 제가 준비했어요. 그리고… 이것도요.'],['harin','반지…? 기사님, 지금 우는 거 아니죠?'],['harin','네. 평생 제 꽃집 앞에서 쉬어 가요.']],
  seojun:[['me','서준 씨, 새벽 3시 말고 평생을 같이 있고 싶어요.'],['seojun','…계산대에서 이런 말 들을 줄은 몰랐네요.'],['seojun','좋아요. 우리 가게 VIP 말고, 우리 집 가족 해요.']],
  yuna:[['me','유나 씨, 이 반지 받아 줄래요? 커피보다 따뜻하게 지켜 줄게요.'],['yuna','잠깐만요, 라떼 그림보다 떨려서 손이…'],['yuna','네! 백 번이고 네!']],
  taeo:[['me','태오 씨, 오르막도 내리막도 같이 뛰어 줄래요?'],['taeo','…지금 제 심박수 최고 기록이에요.'],['taeo','당연하죠. 결승선까지 같이 가요.']],
  minji:[['me','선배, 아니 민지야. 내 옆 레인 말고 내 옆자리에 평생 있어 줄래?'],['minji','…야, 분류장에서 프러포즈하는 사람이 어딨어.'],['minji','근데 좋아. 진짜 좋아.']]
};

/* 하루 미션 */
function moMs(pool,seed){
  if(has('event')) pool.push({k:'ev',goal:2});
  if(S.story>=3&&ZN_IMPL.hub) pool.push({k:'hub',goal:[30,50,80][Math.floor(rnd(seed+21)*3)]});
  if(S.story>=4&&ZN_IMPL.race) pool.push({k:'race',goal:2});
  if(S.love&&LOV_CH.some(function(ch){ return S.love.c[ch.k]&&S.love.c[ch.k].m; })) pool.push({k:'gift',goal:2},{k:'date',goal:1});
  if(S.bd&&S.bd.some(function(v){ return v>0; })) pool.push({k:'tenant',goal:2});
  if(S.fam&&S.fam.sp) pool.push({k:'fam',goal:3});
  if(S.trip&&S.story>=2) pool.push({k:'trip',goal:1});
}
function moMsLabel(m){
  return {ev:'구역 사건 '+m.goal+'번 해결',hub:'분류센터 상자 '+m.goal+'개 분류',race:'배송 레이스 '+m.goal+'판',gift:'데이트 골목 선물 '+m.goal+'번',date:'데이트 '+m.goal+'번',
    tenant:'세입자 부탁 '+m.goal+'번 들어주기',fam:'우리 집 가족 챙기기 '+m.goal+'번',trip:'여행 '+m.goal+'번 다녀오기'}[m.k]||m.k;
}

/* 업적 */
function moMet(){ var z=S.love; if(!z) return 0; return LOV_CH.filter(function(ch){ return z.c[ch.k]&&z.c[ch.k].m; }).length; }
function moLovers(){ var z=S.love; if(!z) return 0; return LOV_CH.filter(function(ch){ return z.c[ch.k]&&lovLv(z.c[ch.k].a)>=4; }).length; }
function moDates(){ var z=S.love, s=0; if(z) LOV_CH.forEach(function(ch){ if(z.c[ch.k]) s+=z.c[ch.k].dn; }); return s; }
ACH.forEach(function(a){ if(a.id==='g2'){ a.n='동료 '+CARDS.length+'명 전원'; a.v=CARDS.length; } });
ACH.push(
  {id:'lv1',n:'첫 인연',ic:'💕',v:1,s:1,f:moMet},{id:'lv2',n:'골목의 인기인',ic:'💕',v:5,s:3,f:moMet},
  {id:'lv3',n:'첫 연인',ic:'💖',v:1,s:3,f:moLovers},
  {id:'dt1',n:'데이트 10번',ic:'🎟️',v:10,s:2,f:moDates},{id:'dt2',n:'데이트 40번',ic:'🎟️',v:40,s:4,f:moDates},
  {id:'zh1',n:'분류 500개',ic:'🏭',v:500,s:2,f:function(){ return S.zn?S.zn.hub.n:0; }},{id:'zh2',n:'분류 5,000개',ic:'🏭',v:5000,s:4,f:function(){ return S.zn?S.zn.hub.n:0; }},
  {id:'rc1',n:'레이스 상자 30개',ic:'🏁',v:30,s:2,f:function(){ return S.zn?S.zn.race.best:0; }},{id:'rc2',n:'레이스 상자 60개',ic:'🏁',v:60,s:4,f:function(){ return S.zn?S.zn.race.best:0; }},
  {id:'mp1',n:'모든 지역 가 보기',ic:'🗺️',v:ZN_LIST.length-1,s:3,f:function(){ var s=S.zn&&S.zn.seen, n=0; if(s) ZN_LIST.forEach(function(z){ if(s[z.k]) n++; }); return n; }}
);

/* 전체 틱: 여행 귀가 확인 */
function moTick(now){ try{ if(typeof tpTick==='function') tpTick(now); }catch(e){} }

var MO_CSS=[
'.lo-alb{display:flex;flex-wrap:wrap;gap:3px;margin:2px 0 6px}.lo-alb span{display:inline-flex;align-items:center;gap:2px;padding:1px 6px;border-radius:8px;font-size:10px;font-weight:850;border:1.5px dashed rgba(43,29,22,.35);background:#fff;opacity:.55}',
'.lo-alb span.on{opacity:1;border-style:solid;background:#ffe3ee}',
'.lo-picks{flex:1 0 100%;display:grid;grid-template-columns:1fr 1fr;gap:5px}',
'.lo-pk{appearance:none;display:flex;flex-direction:column;align-items:flex-start;gap:1px;padding:6px 8px;border-radius:11px;background:#fff;color:#2b1d16;border:2px solid #2b1d16;box-shadow:0 2px 0 #2b1d16;font:inherit;text-align:left}',
'.lo-pk b{font-size:12.5px;font-weight:950}.lo-pk i{font-style:normal;font-size:10.5px;font-weight:800;opacity:.75}.lo-pk[aria-disabled="true"]{opacity:.45}.lo-pk:active{transform:translateY(2px);box-shadow:none}',
'.lo-mg{position:relative;flex:1 0 100%;height:26px;border-radius:13px;background:#fff;border:2px solid #2b1d16;overflow:hidden}',
'.lo-mg u{position:absolute;left:25%;right:25%;top:0;bottom:0;background:#ffe3a8}.lo-mg s{position:absolute;left:40%;right:40%;top:0;bottom:0;background:#ff9fbf}',
'.lo-mg i{position:absolute;top:2px;bottom:2px;width:10px;margin-left:-5px;border-radius:5px;background:#2b1d16;animation:loMk .9s linear infinite alternate}@keyframes loMk{from{left:3%}to{left:97%}}',
'.lo-mgt{flex:1 0 100%;text-align:center;font-size:12px;font-weight:900}',
'.zx-pu{display:block;font-size:30px;font-style:normal;line-height:1}',
'.zx-van.inv::before{content:"";position:absolute;left:50%;top:50%;width:90px;height:90px;margin:-45px 0 0 -45px;border-radius:50%;background:radial-gradient(rgba(255,210,63,.75),transparent 68%);pointer-events:none}'
].join('\n');

/* ---------- 🏡 우리 집: 결혼하면 열려요. 신혼 아침밥, 집 꾸미기, 기념일, 그리고 아이들이 아기부터 어른까지 자라요 (모두 이 게임만의 것) ---------- */
var FM_DEC=[
  {ic:'🪴',n:'창가 화분'},{ic:'🛋️',n:'푹신한 소파'},{ic:'📺',n:'거실 큰 TV'},{ic:'📚',n:'원목 책장'},{ic:'🎹',n:'작은 피아노'},{ic:'🐠',n:'열대어 어항'}
];
var FM_AN=[1,3,7,14,30,50,100];
/* 경제 3판: 아이는 실제 날짜로 자라요. 1시간마다 성장 +1, 돌봄은 하루 횟수가 있어요 (매일 챙기면 약 9일, 안 챙겨도 약 25일에 어른) */
var FM_KS=[{n:'아기',x:0,b:0},{n:'꼬마',x:60,b:0},{n:'초등학생',x:180,b:0.02},{n:'중학생',x:360,b:0.05},{n:'어른',x:600,b:0.1}];
var FM_KQ={c:3,p:2,s:1,g:1};
function fmQ(k){ var d=kstDay(); if(!k.q||k.q.d!==d) k.q={d:d,c:0,p:0,s:0,g:0}; return k.q; }
var FM_KN={b:['도담','하람','시우','이안','다온'],g:['하늘','소이','다인','봄이','라희']};
var FM_KC=[['#ffd6a8','#9fd8ff'],['#ffe08a','#ffb3d1'],['#b8f08f','#c9b2ff']];
var FM_KL=[
  {c:['(꺄르르) 손가락을 꼭 잡았어요!','(새근새근) 금방 잠들었어요.','우유를 다 먹고 트림까지 했어요.'],p:['딸랑이 소리에 활짝 웃어요.','까꿍! 하니까 발을 동동 굴러요.','처음으로 엄마 아빠를 따라 옹알이했어요.']},
  {c:['혼자 신발 신었어! 칭찬해 줘!','양치 다 했어요, 아~ 해 봐요.','오늘 어린이집에서 그림 그렸어!'],p:['택배 상자로 기차 만들었어요! 칙칙폭폭!','숨바꼭질! 나 어디 있게?','블록으로 우리 집 지었어!']},
  {c:['받아쓰기 100점 맞았어요!','준비물 챙겨 줘서 고마워요.','오늘 친구랑 싸웠는데 화해했어요.'],p:['자전거 두 발로 탔어요! 손 놔도 돼요!','배드민턴 대결해요. 이번엔 내가 이긴다!','종이비행기 누가 더 멀리 날리나 해요!']},
  {c:['오늘 발표 잘했어요. 떨렸는데 괜찮았어요.','시험 끝! 떡볶이 먹으러 가요.','진로 고민인데… 택배 회사 대표도 멋있는 것 같아요.'],p:['같이 게임 한 판 해요. 봐주지 마요!','동네 한 바퀴 뛰어요. 이제 내가 더 빨라요.','요리 해 볼게요. 계란말이는 자신 있어요.']},
  {c:['오늘은 제가 저녁 살게요. 첫 월급이에요!','회사 일 많이 배우고 있어요.','어렸을 때 택배 상자 기차, 아직 기억나요.'],p:['주말에 같이 낚시 가요.','회사 배송 동선, 제가 한번 짜 봤어요.','가족사진 새로 찍어요. 제가 예약할게요.']}
];
var FM_SPL={
  harin:['오늘 식탁에 꽃 새로 꽂았어요. 봤어요?','당신 오토바이 소리 들리면 아직도 설레요.','주말엔 꽃시장 같이 가요.'],
  seojun:['야식은 내가 맡을게. 오늘은 우동!','당신 퇴근 시간에 맞춰 불 켜 놨어.','이번 주말엔 늦잠 자자.'],
  yuna:['아침 커피 내렸어요. 오늘도 하트 그렸어요!','우리 집 거실이 제일 좋은 카페예요.','저녁에 같이 산책 나가요.'],
  taeo:['오늘도 스트레칭 같이 해요. 허리 지켜야죠.','당신이랑 뛰는 아침이 제일 좋아요.','건강 도시락 싸 놨어요. 꼭 먹어요.'],
  minji:['오늘 분류장 얘기 들어 줄래? 웃긴 일 있었어.','퇴근길에 붕어빵 사 왔어. 아직 따뜻해.','우리 집 정리는 내가 분류 실력으로 끝냈지.']
};
ZN_LIST.push({k:'fam',ic:'🏡',n:'우리 집',d:'신혼 생활과 아이들',x:86,y:84,un:function(){ return !!(S.fam&&S.fam.sp); },lk:'데이트 골목에서 결혼하면 열려요'});

function fmNorm(o){
  o=(o&&typeof o==='object')?o:{};
  var n=function(v,mx){ v=Number(v); return isFinite(v)?Math.max(0,Math.min(mx,v)):0; };
  var sp=typeof o.sp==='string'&&lovCh(o.sp)?o.sp:'';
  var kids=[]; if(sp&&Array.isArray(o.kids)) o.kids.slice(0,2).forEach(function(k){ if(!k||typeof k!=='object') return;
    kids.push({n:typeof k.n==='string'?k.n.slice(0,8):'아가',g:k.g==='g'?'g':'b',b:n(k.b,9e15)||Date.now(),xp:Math.floor(n(k.xp,1e6)),c:n(k.c,9e15),p:n(k.p,9e15),gf:n(k.gf,9e15),sd:n(k.sd,9e15),ms:Math.floor(n(k.ms,4)),hl:typeof k.hl==='string'?k.hl.slice(0,10):'',q:(k.q&&typeof k.q==='object'&&typeof k.q.d==='string')?{d:k.q.d.slice(0,10),c:Math.floor(n(k.q.c,9)),p:Math.floor(n(k.q.p,9)),s:Math.floor(n(k.q.s,9)),g:Math.floor(n(k.q.g,9))}:null}); });
  return {sp:sp,wd:sp?(n(o.wd,9e15)||Date.now()):0,hm:Math.floor(n(o.hm,FM_DEC.length)),bf:typeof o.bf==='string'?o.bf.slice(0,10):'',an:Math.floor(n(o.an,FM_AN.length)),hp:n(o.hp,100),tk:n(o.tk,9e15),kids:kids};
}
function FM(){ if(!S.fam) S.fam=fmNorm(null); return S.fam; }
function fmDays(){ var f=S&&S.fam; return f&&f.sp?Math.floor((Date.now()-f.wd)/864e5)+1:0; }
function fmKxp(k){ return k.xp+Math.max(0,Math.floor((Date.now()-k.b)/36e5)); }
function fmKst(k){ var x=fmKxp(k), s=0; for(var i=0;i<FM_KS.length;i++) if(x>=FM_KS[i].x) s=i; return s; }
function fmX(kind){
  var f=S&&S.fam; if(!f||!f.sp) return 1;
  if(kind==='cps') return 1+0.04*f.hm;
  if(kind==='del'){ var x=0; f.kids.forEach(function(k){ x+=FM_KS[fmKst(k)].b; }); return 1+x; }
  return 1;
}
function fmHp(v){ var f=FM(); f.hp=Math.min(100,f.hp+v); }
function fmPin(){ return svA(48,48,'<path d="M6 24 L24 8 L42 24" fill="none" stroke-width="3"/><rect x="11" y="22" width="26" height="20" fill="#ffd6a8"/><rect x="20" y="30" width="8" height="12" fill="#c98a45"/><path d="M24 20 C19 16 18 13 20 12 C22 11 24 13 24 14 C24 13 26 11 28 12 C30 13 29 16 24 20Z" fill="#ff6b9a" stroke-width="1.4"/>'); }
function fmBaby(c){ return svA(48,40,'<ellipse cx="24" cy="28" rx="17" ry="10" fill="'+c+'"/><circle cx="24" cy="16" r="10" fill="#f4c8a0"/><path d="M15 14 Q24 2 33 14" fill="'+c+'"/><circle cx="20" cy="17" r="1.3" fill="'+AO+'" stroke="none"/><circle cx="28" cy="17" r="1.3" fill="'+AO+'" stroke="none"/><path d="M21 21 Q24 23 27 21" fill="none" stroke-width="1.6"/>'); }
function fmKidArt(k,i){
  var s=fmKst(k), col=FM_KC[i%FM_KC.length][k.g==='g'?1:0];
  if(s===0) return fmBaby(col);
  return arPerson({skin:'#f4c8a0',shirt:col,pants:s>=3?'#3a4158':'#6b8fd6',hair:i?'#5a3a24':'#3a2a20'});
}
function fmWed(k){
  var f=FM(), ch=lovCh(k); if(f.sp||!ch) return;
  f.sp=k; f.wd=Date.now(); f.hp=30;
  var v=Math.max(100,znRef()*30); earn(v); S.star+=5;
  T.calcDirty=true;
  banner('<b>💒 '+esc(ch.n)+'와(과) 결혼했어요!</b><i>⭐ +5 · 축의금 +'+won(v)+' · 지도에 🏡 우리 집이 생겼어요</i>','ach',3200);
  sWin(); setTimeout(sWin,260); vib([20,40,20,40,60]);
  var sc=$('#znSc'); if(sc){ var r=sc.getBoundingClientRect(); burst(r.width/2,r.height*0.4,22,['💒','💐','💖','🎉','✨']); }
  save(); checkAch();
}
function fmCheckKids(){
  var f=S&&S.fam; if(!f||!f.sp) return;
  f.kids.forEach(function(k){
    var s=fmKst(k); if(s<=k.ms) return;
    k.ms=s; var v=Math.max(50,znRef()*8*s); earn(v); S.star+=s;
    banner('<b>🎈 '+esc(k.n)+'이(가) '+FM_KS[s].n+'(이)가 됐어요!</b><i>⭐ +'+s+' · 축하 용돈 +'+won(v)+(FM_KS[s].b?' · 배송 보상 +'+Math.round(FM_KS[s].b*100)+'%':'')+'</i>','ach',2800);
    sWin(); save(); checkAch();
  });
}

ZN_IMPL.fam={
  open:function(){ T.fmSel=-1; T.fmSay=null; fmCheckKids(); this.draw(); },
  close:function(){ T.fmSay=null; },
  key:function(){ var f=FM(); return f.sp+'|'+f.hm+'|'+f.kids.map(function(k){ return fmKst(k); }).join(',')+'|'+T.fmSel; },
  draw:function(){
    var sc=$('#znSc'); if(!sc) return;
    var f=FM(), sp=lovCh(f.sp); if(!sp) return;
    var h='<div class="fm-wall"><span class="fm-win"><i>'+arSun()+'</i></span><span class="fm-frame">💒</span></div><div class="fm-floor"></div><div class="fm-dec">';
    FM_DEC.forEach(function(d,i){ if(i<f.hm) h+='<span class="fm-d d'+i+'">'+d.ic+'</span>'; });
    h+='</div><div class="fm-fam"><button type="button" class="zt fm-p sp'+(T.fmSel===-1?' sel':'')+'" data-i="-1" style="--lc:'+sp.c+'"><span class="fm-art">'+lovArt(sp)+'</span><b>'+esc(sp.n)+'</b></button>';
    f.kids.forEach(function(k,i){ var s=fmKst(k); h+='<button type="button" class="zt fm-p k s'+s+(T.fmSel===i?' sel':'')+'" data-i="'+i+'"><span class="fm-art">'+fmKidArt(k,i)+'</span><b>'+esc(k.n)+'</b></button>'; });
    h+='</div><div class="fm-say" id="fmSay" hidden></div>';
    sc.innerHTML=h; T.fmKey=this.key(); this.say();
  },
  say:function(){ var e=$('#fmSay'); if(!e) return; var t=T.fmSay&&Date.now()<T.fmSay.u?T.fmSay.t:''; if(e.textContent!==t){ e.textContent=t; if(t&&!reduced()) an(e,{scale:[0.8,1],opacity:[0,1],duration:260,ease:'outBack'}); } e.hidden=!t; },
  speak:function(t){ T.fmSay={t:t,u:Date.now()+3600}; this.say(); sTalk(); },
  tick:function(now){
    if(now-(T.fmCk||0)>2000){ T.fmCk=now; fmCheckKids(); }
    if(this.key()!==T.fmKey) this.draw(); else this.say();
  },
  tap:function(e,sc){
    var b=e.target.closest('.fm-p'); if(!b) return;
    var i=+b.getAttribute('data-i'), f=FM(), p=znXY(e,sc);
    if(!reduced()) an(b,{scale:[0.9,1.08,1],duration:320,ease:'outBack'});
    T.fmSel=i; znPop(sc,p[0],p[1]-30,'💗','big');
    if(i<0){ var ls=FM_SPL[f.sp]||['고마워요.']; this.speak(ls[Math.floor(Math.random()*ls.length)]); }
    else { var k=f.kids[i]; if(k){ var a=FM_KL[fmKst(k)].c; this.speak(k.n+': '+a[Math.floor(Math.random()*a.length)]); } }
    this.draw(); znPanel(true);
  },
  info:function(){ var f=FM(), sp=lovCh(f.sp); return '<b>🏡 우리 집</b><span>'+(sp?esc(sp.n)+'와(과) 결혼 '+fmDays()+'일째':'')+' · 가족 행복 '+Math.round(f.hp)+'/100</span>'; },
  panel:function(){
    var f=FM(), sp=lovCh(f.sp), now=Date.now(), R=ZN_IMPL.love.row, h='';
    if(!sp) return '<div class="zr-tip">데이트 골목에서 연인이 되고 프러포즈하면 우리 집이 생겨요.</div>';
    h+=alGate('home','home');
    if(!T.alHomeOld) return h;
    h+='<div class="fm-hp"><b>가족 행복</b><span class="lo-bar"><i style="width:'+Math.round(f.hp)+'%"></i></span><em>'+(f.kids.length<2?(f.hp>=100?'아기를 맞을 준비가 됐어요!':'100이 되면 아기가 찾아와요'):'아이 둘과 함께 행복해요')+'</em></div>';
    if(f.hp>=100&&f.kids.length<2&&f.hm>=1) h+=R('👶','아기 맞이하기','우리 가족에게 새 식구가 와요','baby','맞이하기','무료',true);
    else if(f.hp>=100&&f.kids.length<2) h+='<div class="zr-tip">집 꾸미기를 하나 이상 하면 아기를 맞을 수 있어요.</div>';
    var bfOk=f.bf!==kstDay(); h+=R('🍳','신혼 아침밥','하루 한 번 · 행복 +20','bf','먹기',bfOk?'오늘 것':'내일 또',bfOk);
    var tOk=now-f.tk>=90000; h+=R('☕',esc(sp.n)+'와(과) 이야기','행복 +6 · 짧게 쉬어 가기','talk','이야기',tOk?'무료':lovLeft(90000-(now-f.tk)),tOk);
    var ad=f.an<FM_AN.length?FM_AN[f.an]:0, aOk=ad&&fmDays()-1>=ad;
    h+=ad?R('💍','결혼 '+ad+'일 기념일',aOk?'축하해요! ⭐ +2와 선물, 행복 +30':('D-'+(ad-(fmDays()-1))+' · 그날이 오면 ⭐ +2와 선물'),'anni','축하',aOk?'오늘':'D-'+(ad-(fmDays()-1)),aOk):'<div class="zr-tip">💍 기념일을 모두 챙겼어요. 앞으로도 행복하게!</div>';
    if(f.hm<FM_DEC.length){ var d=FM_DEC[f.hm], dc=znCost(18,f.hm,2.1); h+=R(d.ic,'집 꾸미기: '+d.n,'자동 수익 +4%씩 · 행복 +15 · 지금 +'+(f.hm*4)+'%','dec','들이기',won(dc),S.m>=dc); }
    else h+='<div class="zr-tip">🏠 집 꾸미기 완성 · 자동 수익 +'+(f.hm*4)+'%</div>';
    f.kids.forEach(function(k,i){
      var s=fmKst(k), x=fmKxp(k), nx=s<4?FM_KS[s+1].x:x, pv=FM_KS[s].x, pc=s<4?Math.round((x-pv)/(nx-pv)*100):100, col=FM_KC[i%FM_KC.length][k.g==='g'?1:0];
      h+='<div class="lo-hd fm-kh" style="--lc:'+col+'"><span class="lo-pt">'+fmKidArt(k,i)+'</span><div><b>'+esc(k.n)+' <small>'+FM_KS[s].n+'</small></b><span class="lo-bar"><i style="width:'+pc+'%"></i></span><em>'+(s<4?('다음 단계까지 '+Math.max(0,nx-x)+' · 1시간마다 1씩 자라요'):'다 컸어요 · 가게를 도와줘요')+(FM_KS[s].b?' · 배송 보상 +'+Math.round(FM_KS[s].b*100)+'%':'')+'</em></div></div>';
      var kq=fmQ(k), ql=function(t){ return kq[t]<FM_KQ[t]; }, qt=function(t){ return ' · 오늘 '+kq[t]+'/'+FM_KQ[t]; };
      var cOk=ql('c')&&now-k.c>=60000; h+=R('🍼',s===0?'우유 먹이기':(s<3?'씻기고 재우기':'고민 들어 주기'),'성장 +4'+qt('c'),'kc'+i,'돌보기',!ql('c')?'내일 또':(cOk?'무료':lovLeft(60000-(now-k.c))),cOk);
      var pOk=ql('p')&&now-k.p>=180000; h+=R('🧸','놀아 주기','성장 +6'+qt('p'),'kp'+i,'놀기',!ql('p')?'내일 또':(pOk?'무료':lovLeft(180000-(now-k.p))),pOk);
      if(s>=2){ var sOk=ql('s')&&now-k.sd>=300000; h+=R('📖','숙제 봐 주기','성장 +8'+qt('s'),'ks'+i,'봐 주기',!ql('s')?'내일 또':(sOk?'무료':lovLeft(300000-(now-k.sd))),sOk); }
      var gp=lovPrice(1.2*(s+1)), gOk=ql('g')&&now-k.gf>=240000; h+=R('🎁',['딸랑이 선물','장난감 선물','새 운동화 선물','태블릿 선물','넥타이 선물'][s],'성장 +10'+qt('g'),'kg'+i,'선물',!ql('g')?'내일 또':(gOk?won(gp):lovLeft(240000-(now-k.gf))),gOk&&S.m>=gp);
      if(s>=4){ var hOk=k.hl!==kstDay(); h+=R('🏢','가게 돕기','하루 한 번 · 다 큰 아이가 일손을 보태요','kh'+i,'받기',hOk?'오늘 것':'내일 또',hOk); }
    });
    h+=R('💕','데이트하러 가기','결혼해도 데이트 골목에서 함께 데이트해요','date','가기','',true);
    return h;
  },
  act:function(a){
    var f=FM(), sp=lovCh(f.sp), now=Date.now(), sc=$('#znSc'), r=sc?sc.getBoundingClientRect():{width:300,height:200}, v; if(!sp) return false;
    var pop=function(t){ znPop(sc,r.width/2,r.height*0.32,t,'big'); };
    if(a==='bf'){ if(f.bf===kstDay()) return false; f.bf=kstDay(); fmHp(20); v=Math.max(50,znRef()*5); earn(v); this.speak(sp.n+': 오늘 아침은 계란말이예요. 든든하게 먹고 가요!'); pop('🍳 +'+fmt(v)); msProg('fam',1); return true; }
    if(a==='talk'){ if(now-f.tk<90000) return false; f.tk=now; fmHp(6); var ls=FM_SPL[f.sp]||['고마워요.']; this.speak(sp.n+': '+ls[Math.floor(Math.random()*ls.length)]); pop('💗 행복 +6'); msProg('fam',1); return true; }
    if(a==='anni'){ var ad=FM_AN[f.an]; if(!ad||fmDays()-1<ad) return false; f.an++; fmHp(30); S.star+=2; v=Math.max(80,znRef()*20); earn(v); banner('<b>💍 결혼 '+ad+'일 축하해요!</b><i>⭐ +2 · '+esc(sp.n)+'의 선물 +'+won(v)+'</i>','ach',2600); sWin(); burst(r.width/2,r.height*0.4,16,['💍','💐','🎉']); msProg('fam',1); return true; }
    if(a==='dec'){ if(f.hm>=FM_DEC.length) return false; var dc=znCost(18,f.hm,2.1); if(S.m<dc) return false; S.m-=dc; f.hm++; fmHp(15); T.calcDirty=true; pop(FM_DEC[f.hm-1].ic+' 들였어요!'); this.draw(); return true; }
    if(a==='baby'){
      if(f.hp<100||f.kids.length>=2||f.hm<1) return false;
      var g=Math.random()<0.5?'b':'g', used=f.kids.map(function(k){ return k.n; }), pool=FM_KN[g].filter(function(x){ return used.indexOf(x)<0; }), nm=pool[Math.floor(Math.random()*pool.length)];
      f.kids.push({n:nm,g:g,b:now,xp:0,c:0,p:0,gf:0,sd:0,ms:0,hl:''}); f.hp=0;
      banner('<b>👶 '+esc(nm)+'이(가) 태어났어요!</b><i>'+esc(sp.n)+': 우리 아기, 눈이 당신 닮았어요.</i>','ach',3200);
      sWin(); setTimeout(sWin,240); vib([20,40,20]); burst(r.width/2,r.height*0.4,18,['👶','🍼','💖','✨']); T.fmSel=f.kids.length-1; this.draw(); save(); checkAch(); return true;
    }
    if(a==='date'){ T.loSel=f.sp; setTimeout(function(){ znGo('love'); },0); return true; }
    var m=/^k([cpsgh])(\d)$/.exec(a); if(!m) return false;
    var k=f.kids[+m[2]]; if(!k) return false; var s=fmKst(k), t=m[1], L=FM_KL[s];
    var kq2=fmQ(k);
    if(t==='c'){ if(now-k.c<60000||kq2.c>=FM_KQ.c) return false; kq2.c++; k.c=now; k.xp+=4; this.speak(k.n+': '+L.c[Math.floor(Math.random()*L.c.length)]); pop('🍼 성장 +4'); }
    else if(t==='p'){ if(now-k.p<180000||kq2.p>=FM_KQ.p) return false; kq2.p++; k.p=now; k.xp+=6; this.speak(k.n+': '+L.p[Math.floor(Math.random()*L.p.length)]); pop('🧸 성장 +6'); burst(r.width/2,r.height*0.45,8,['🧸','💗','⭐']); }
    else if(t==='s'){ if(s<2||now-k.sd<300000||kq2.s>=FM_KQ.s) return false; kq2.s++; k.sd=now; k.xp+=8; this.speak(k.n+': '+['이 문제 드디어 풀었어요!','설명 들으니까 이해됐어요.','내일 시험 자신 있어요!'][Math.floor(Math.random()*3)]); pop('📖 성장 +8'); }
    else if(t==='g'){ var gp=lovPrice(1.2*(s+1)); if(now-k.gf<240000||kq2.g>=FM_KQ.g||S.m<gp) return false; kq2.g++; S.m-=gp; k.gf=now; k.xp+=10; this.speak(k.n+': '+['(방긋) 우와아!','이거 갖고 싶었어요!','고마워요, 진짜 아껴 쓸게요!','센스 최고예요!','회사에 매고 갈게요!'][s]); pop('🎁 성장 +10'); }
    else if(t==='h'){ if(s<4||k.hl===kstDay()) return false; k.hl=kstDay(); v=Math.max(60,znRef()*8); earn(v); this.speak(k.n+': 오늘 배송 동선은 제가 짰어요. 퇴근 일찍 해요!'); pop('🏢 +'+fmt(v)); }
    msProg('fam',1); fmCheckKids(); this.draw(); return true;
  }
};

var FM_CSS=[
'.zn[data-z="fam"] .zn-sc{background:linear-gradient(#fff1dc,#ffe6c4 58%,#c9925c 58%,#b8804c)}',
'.fm-wall{position:absolute;inset:0 0 42% 0;pointer-events:none}',
'.fm-win{position:absolute;left:8%;top:12%;width:26%;height:48%;border:3px solid #2b1d16;border-radius:8px;background:linear-gradient(#9fd8ff,#d8f1ff);overflow:hidden}.fm-win i{position:absolute;right:8%;top:8%;font-size:26px;line-height:0}',
'.fm-win::after{content:"";position:absolute;left:50%;top:0;bottom:0;border-left:3px solid #2b1d16}',
'.fm-frame{position:absolute;right:12%;top:14%;padding:4px 8px;border:3px solid #a0581d;border-radius:6px;background:#fff6e0;font-size:22px}',
'.fm-floor{position:absolute;left:0;right:0;top:58%;height:4px;background:#2b1d16;opacity:.5}',
'.fm-dec{position:absolute;inset:0;pointer-events:none}.fm-d{position:absolute;font-size:30px;line-height:1}',
'.fm-d.d0{left:36%;top:38%}.fm-d.d1{left:4%;top:58%;font-size:44px}.fm-d.d2{right:30%;top:30%}.fm-d.d3{right:3%;top:44%;font-size:38px}.fm-d.d4{left:44%;top:60%}.fm-d.d5{right:4%;top:24%}',
'.fm-fam{position:absolute;left:4%;right:4%;bottom:4%;top:46%;display:flex;align-items:flex-end;justify-content:center;gap:6px}',
'.fm-p{appearance:none;position:relative;display:flex;flex-direction:column;align-items:center;gap:1px;padding:0 0 4px;border:0;background:none;color:#2b1d16;touch-action:manipulation;-webkit-tap-highlight-color:transparent}',
'.fm-p .fm-art{font-size:62px;line-height:0;position:relative}.fm-p.k.s0 .fm-art{font-size:30px}.fm-p.k.s1 .fm-art{font-size:34px}.fm-p.k.s2 .fm-art{font-size:42px}.fm-p.k.s3 .fm-art{font-size:50px}.fm-p.k.s4 .fm-art{font-size:58px}',
'.fm-p b{font-size:11px;font-weight:950;padding:1px 7px;border-radius:9px;background:#fff;border:2px solid #2b1d16;white-space:nowrap}.fm-p.sel b{background:#ffd0df}',
'.fm-say{position:absolute;left:50%;top:6%;transform:translateX(-50%);max-width:88%;padding:6px 11px;border-radius:13px;background:#fff;border:2.5px solid #2b1d16;font-size:12.5px;font-weight:850;color:#2b1d16;text-align:center;z-index:4;box-shadow:0 3px 0 rgba(43,29,22,.3)}',
'.fm-hp{display:flex;flex-direction:column;gap:3px;padding:7px 9px;margin-bottom:6px;border-radius:13px;border:2px solid #2b1d16;background:#fff1dc}.fm-hp b{font-size:12.5px;font-weight:950}.fm-hp em{font-style:normal;font-size:10.5px;font-weight:800;opacity:.8}',
'.fm-kh{margin-top:6px}'
].join('\n');

/* ---------- ✈️ 여행사: 혼자, 둘이, 가족과 여행을 떠나요. 여행지마다 기념품을 모으고, 여행 중엔 작은 사건이 생겨요. 다 모은 여행지는 영원한 보너스를 줘요 (모두 이 게임만의 것) ---------- */
var TP_D=[
  {k:'gn',ic:'🌊',n:'동해 바닷가',st:2,m:6,min:60,bg:['#7fd3ff','#fff1c8'],sv:[['🐚','조개껍데기 병'],['☕','바다 원두 한 봉'],['🦑','오징어 열쇠고리']],ln:'파도 소리 들으며 걷는 모래사장'},
  {k:'bs',ic:'🌉',n:'항구 도시 야경',st:3,m:12,min:120,bg:['#2b3a7a','#ff9f6b'],sv:[['🍢','어묵 꼬치 자석'],['🎆','불꽃 엽서'],['🦀','꽃게 인형']],ln:'다리 불빛이 바다에 비치는 밤'},
  {k:'jj',ic:'🍊',n:'감귤 섬',st:4,m:30,min:180,bg:['#9fe08a','#ffd27a'],sv:[['🍊','감귤 초콜릿'],['🗿','돌 할아버지 미니어처'],['🐴','조랑말 인형']],ln:'돌담길 따라 귤 향기 가득'},
  {k:'tk',ic:'🏮',n:'등불 골목 도시',st:5,m:80,min:240,bg:['#ff8f8f','#ffe3a8'],sv:[['🍡','경단 키링'],['🎐','바람 풍경'],['🚃','꼬마 전철 모형']],ln:'등불이 줄지어 켜지는 좁은 골목'},
  {k:'pr',ic:'🖼️',n:'미술관의 도시',st:6,m:220,min:360,bg:['#b9a8ff','#ffe9f3'],sv:[['🖼️','명화 엽서'],['🥖','긴 빵 쿠션'],['🔮','탑 스노볼']],ln:'강가 노천카페와 오래된 미술관'},
  {k:'sw',ic:'🏔️',n:'눈 덮인 산마을',st:7,m:600,min:480,bg:['#cfe8ff','#ffffff'],sv:[['🧀','치즈 냄비 세트'],['⛷️','스키 배지'],['🔔','소방울']],ln:'창밖으로 하얀 봉우리가 보이는 오두막'}
];
var TP_W=[{k:'solo',ic:'🎒',n:'혼자 떠나기',x:1},{k:'duo',ic:'💑',n:'배우자와 둘이',x:1.6},{k:'fam',ic:'👨‍👩‍👧',n:'온 가족이 함께',x:2.2}];
var TP_EV=[
  {t:'길에서 지도를 든 여행자를 만났어요',a:['🗺️ 길 알려 주기','⭐ 별점 +1',function(){ S.star+=1; return '⭐ +1 · 고맙다며 손 흔들어 줬어요'; }],b:['📸 사진 찍어 주기','기념품 찾을 확률 업',function(){ T.tpLuck=1; return '돌아올 때 새 기념품을 꼭 찾아요'; }]},
  {t:'시장에서 할머니가 맛보기를 권해요',a:['😋 맛보고 사기','정산금 조금 · 행복 +10',function(){ var v=Math.min(S.m,znRef()*0.5); S.m-=v; if(S.fam&&S.fam.sp) fmHp(10); return won(v)+' 쓰고 배부르게 먹었어요'; }],b:['🙏 감사 인사만','⭐ 별점 +1',function(){ S.star+=1; return '⭐ +1 · 덤으로 사탕을 받았어요'; }]},
  {t:'갑자기 비가 와요',a:['☔ 카페에서 쉬기','돌아가면 자동 수익 ×2 · 2분',function(){ T.tpBuff='cps'; return '푹 쉬어서 돌아가면 자동 수익 ×2'; }],b:['🌧️ 비 맞으며 걷기','돌아가면 터치 ×3 · 1분',function(){ T.tpBuff='tap'; return '신나게 걸어서 돌아가면 터치 ×3'; }]},
  {t:'숙소 주인이 특별한 방을 보여 줘요',a:['🌅 바다 보이는 방','정산금 조금 · 행복 +15',function(){ var v=Math.min(S.m,znRef()*1); S.m-=v; if(S.fam&&S.fam.sp) fmHp(15); return won(v)+' · 창밖 풍경이 최고예요'; }],b:['🛏️ 원래 방도 좋아요','정산금 받기',function(){ var v=znRef()*1.2; earn(v); return '아낀 돈 +'+won(v); }]},
  {t:'거리 공연이 한창이에요',a:['👏 끝까지 보기','⭐ 별점 +1',function(){ S.star+=1; return '⭐ +1 · 앵콜까지 들었어요'; }],b:['💃 같이 춤추기','돌아가면 터치 ×3 · 1분',function(){ T.tpBuff='tap'; return '박수갈채! 돌아가면 터치 ×3'; }]},
  {t:'기념품 가게에서 뽑기 기계를 발견했어요',a:['🎰 한 판 하기','기념품 찾을 확률 업',function(){ T.tpLuck=1; return '돌아올 때 새 기념품을 꼭 찾아요'; }],b:['🚶 그냥 지나가기','정산금 받기',function(){ var v=znRef()*0.8; earn(v); return '아낀 돈 +'+won(v); }]}
];
ZN_LIST.push({k:'trip',ic:'✈️',n:'여행사',d:'여행 떠나고 기념품 모으기',x:86,y:12,un:function(){ return S.story>=2; },lk:'정식 기사가 되면 열려요'});

/* 지역이 아홉 곳이 되어 지도 자리를 3줄로 다시 놓아요 */
(function(){ var P={hub:[17,22],mkt:[50,11],race:[83,22],street:[17,52],trip:[50,45],gar:[83,52],love:[17,82],main:[50,80],fam:[83,82]}; ZN_LIST.forEach(function(z){ var p=P[z.k]; if(p){ z.x=p[0]; z.y=p[1]; } }); })();
function tpNorm(o){
  o=(o&&typeof o==='object')?o:{};
  var n=function(v,mx){ v=Number(v); return isFinite(v)?Math.max(0,Math.min(mx,v)):0; };
  var sv={}, s0=(o.sv&&typeof o.sv==='object')?o.sv:{};
  TP_D.forEach(function(d){ sv[d.k]=Math.floor(n(s0[d.k],7)); });
  var on=null, q=o.on;
  if(q&&typeof q==='object'&&tpDef(q.d)){ on={d:q.d,w:TP_W.some(function(w){ return w.k===q.w; })?q.w:'solo',t0:n(q.t0,9e15),t1:n(q.t1,9e15),ev:Math.min(TP_EV.length-1,Math.floor(n(q.ev,99))),ed:q.ed?1:0}; }
  return {on:on,sv:sv,n:Math.floor(n(o.n,1e7))};
}
function TPS(){ if(!S.trip) S.trip=tpNorm(null); return S.trip; }
/* 경제 3판: 여행은 실제로 몇 시간 걸려요 */
function tpHr(m){ return m>=60?(Math.round(m/60*10)/10)+'시간':m+'분'; }
function tpDef(k){ for(var i=0;i<TP_D.length;i++) if(TP_D[i].k===k) return TP_D[i]; return null; }
function tpBits(v){ var c=0; while(v){ c+=v&1; v>>=1; } return c; }
function tpSets(){ var t=S&&S.trip; if(!t) return 0; var s=0; TP_D.forEach(function(d){ if(t.sv[d.k]===7) s++; }); return s; }
function tpSouv(){ var t=S&&S.trip; if(!t) return 0; var s=0; TP_D.forEach(function(d){ s+=tpBits(t.sv[d.k]||0); }); return s; }
function tpX(kind){
  if(!S||!S.trip) return 1;
  if(kind==='cps'||kind==='tap') return 1+0.03*tpSets();
  if(kind==='del') return 1+0.01*tpSouv();
  return 1;
}
function tpWOk(w){ var f=S.fam; if(w==='duo') return !!(f&&f.sp); if(w==='fam') return !!(f&&f.sp&&f.kids.length); return true; }
function tpCost(d,w){ var x=1; TP_W.forEach(function(t){ if(t.k===w) x=t.x; }); return Math.ceil(znRef()*d.m*x); }
function tpPin(){ return svA(48,48,'<path d="M6 30 L42 14 Q46 13 45 17 L30 28 L26 42 L22 40 L22 31 L10 35Z" fill="#9fd8ff"/><path d="M18 22 L26 19" stroke-width="2"/>'); }
function tpLeft(ms){ var m=Math.max(0,Math.ceil(ms/60000)); return m>=60?(Math.floor(m/60)+'시간 '+(m%60)+'분'):lovLeft(ms); }
function tpTick(now){
  var t=S&&S.trip; if(!t||!t.on) return;
  if(now>=t.on.t1) tpReturn();
}
function tpReturn(){
  var t=TPS(), o=t.on; if(!o) return; var d=tpDef(o.d); t.on=null; if(!d) return;
  t.n++; msProg('trip',1);
  var have=t.sv[d.k]||0, miss=[0,1,2].filter(function(i){ return !(have&(1<<i)); }), got;
  if(miss.length&&(T.tpLuck||Math.random()<0.7)) got=miss[Math.floor(Math.random()*miss.length)]; else got=Math.floor(Math.random()*3);
  var nw=!(have&(1<<got)); t.sv[d.k]=have|(1<<got); T.tpLuck=0;
  var ex='';
  if(o.w==='duo'||o.w==='fam'){ fmHp(30); ex+=' · 가족 행복 +30'; }
  if(o.w==='fam'&&S.fam){ S.fam.kids.forEach(function(k){ k.xp+=20; }); ex+=' · 아이들 성장 +20'; fmCheckKids(); }
  var bk=T.tpBuff||(o.w==='solo'?'cps':'tap'); T.tpBuff=null;
  if(bk==='tap') buff('tap',3,60); else buff('cps',2,120);
  var full=t.sv[d.k]===7&&nw;
  T.calcDirty=true;
  T.tpLast={d:d.k,i:got,nw:nw,full:full,bk:bk,ex:ex};
  banner('<b>✈️ '+esc(d.n)+'에서 돌아왔어요</b><i>'+d.sv[got][0]+' '+esc(d.sv[got][1])+(nw?' (새 기념품!)':'')+' · '+(bk==='tap'?'터치 ×3 · 1분':'자동 수익 ×2 · 2분')+ex+'</i>','ach',3200);
  if(full) setTimeout(function(){ banner('<b>🧳 '+esc(d.n)+' 기념품 완성!</b><i>터치·자동 수익 영원히 +3%</i>','ach',2600); sWin(); },1600);
  sWin(); save(); checkAch(); if(T.zn==='trip'){ ZN_IMPL.trip.draw(); znPanel(true); }
}

ZN_IMPL.trip={
  open:function(){ var t=TPS(); if(!T.tpSel||!tpDef(T.tpSel)) T.tpSel=t.on?t.on.d:TP_D[0].k; this.draw(); },
  close:function(){},
  key:function(){ var t=TPS(); return S.story+'|'+(t.on?t.on.d+t.on.ed:'-')+'|'+T.tpSel+'|'+JSON.stringify(t.sv); },
  draw:function(){
    var sc=$('#znSc'); if(!sc) return;
    var t=TPS(), h;
    if(t.on){
      var d=tpDef(t.on.d), f=S.fam, ppl=cmChar('me',Math.max(0,S.story));
      if((t.on.w==='duo'||t.on.w==='fam')&&f&&lovCh(f.sp)) ppl+=lovArt(lovCh(f.sp));
      if(t.on.w==='fam'&&f) f.kids.forEach(function(k,i){ ppl+='<span class="tp-kid s'+fmKst(k)+'">'+fmKidArt(k,i)+'</span>'; });
      h='<div class="tp-pc" style="--a:'+d.bg[0]+';--b:'+d.bg[1]+'"><span class="tp-big">'+d.ic+'</span><b class="tp-ttl">'+esc(d.n)+'</b><i class="tp-ln">'+esc(d.ln)+'</i><span class="tp-ppl">'+ppl+'</span>'+
        '<span class="tp-pr"><i id="tpBar"></i></span><em class="tp-left" id="tpLeft"></em>'+(t.on.ed?'':'<button type="button" class="zt tp-evb">✨ 여행 사건!</button>')+'</div>';
    } else {
      h='<div class="tp-board"><b class="tp-bh">🛫 출발 안내판</b><div class="tp-grid">'+TP_D.map(function(d){ var on=S.story>=d.st, c=tpBits(t.sv[d.k]||0);
        return '<button type="button" class="zt tp-t'+(on?'':' lk')+(T.tpSel===d.k?' sel':'')+'" data-k="'+d.k+'" style="--a:'+d.bg[0]+'"><span>'+(on?d.ic:'🔒')+'</span><b>'+esc(on?d.n:'???')+'</b><i>'+(on?('🎁 '+c+'/3'):(CAREER[d.st].n+'부터'))+'</i></button>'; }).join('')+'</div></div>';
    }
    sc.innerHTML=h; T.tpKey=this.key(); this.paint();
  },
  paint:function(){
    var t=TPS(); if(!t.on) return; var b=$('#tpBar'), l=$('#tpLeft'), now=Date.now(), p=Math.min(1,(now-t.on.t0)/Math.max(1,t.on.t1-t.on.t0));
    if(b) b.style.width=(p*100).toFixed(1)+'%';
    if(l){ var s='돌아오기까지 '+tpLeft(t.on.t1-now); if(l.textContent!==s) l.textContent=s; }
  },
  tick:function(now){ if(this.key()!==T.tpKey) this.draw(); else if(now-(T.tpPt||0)>500){ T.tpPt=now; this.paint(); } },
  tap:function(e,sc){
    var t=TPS();
    if(t.on){ var eb=e.target.closest('.tp-evb'); if(eb&&!t.on.ed){ T.tpEvOpen=1; sTalk(); znPanel(true); if(!reduced()) an(eb,{scale:[0.9,1.1,1],duration:300,ease:'outBack'}); } return; }
    var b=e.target.closest('.tp-t'); if(!b) return; var d=tpDef(b.getAttribute('data-k')); if(!d) return;
    if(S.story<d.st){ toast('🔒 '+CAREER[d.st].n+'(으)로 승진하면 갈 수 있어요'); sBad(); return; }
    T.tpSel=d.k; sClick(); if(!reduced()) an(b,{scale:[0.92,1.06,1],duration:300,ease:'outBack'}); this.draw(); znPanel(true);
  },
  info:function(){ var t=TPS(); return '<b>✈️ 여행사</b><span>다녀온 여행 '+t.n+'번 · 기념품 '+tpSouv()+'/'+(TP_D.length*3)+' · 완성 보너스 +'+(tpSets()*3)+'%</span>'; },
  panel:function(){
    var t=TPS(), R=ZN_IMPL.love.row, h='';
    if(t.on){
      var d=tpDef(t.on.d), w=TP_W.filter(function(x){ return x.k===t.on.w; })[0]||TP_W[0];
      h+='<div class="zr-tip">'+w.ic+' <b>'+esc(d.n)+'</b> 여행 중이에요. 배송은 직원들이 계속해요. 돌아오면 기념품과 보너스를 받아요.</div>';
      if(!t.on.ed){ var ev=TP_EV[t.on.ev];
        if(T.tpEvOpen){ h+='<div class="zr-tip">✨ <b>'+esc(ev.t)+'</b></div>'+R('🅰️',ev.a[0],ev.a[1],'ea','고르기','',true)+R('🅱️',ev.b[0],ev.b[1],'eb','고르기','',true); }
        else h+='<div class="zr-tip">위의 <b>✨ 여행 사건</b>을 눌러 봐요.</div>';
      }
      h+=R('🏠','일찍 돌아오기','기념품은 받지만 여행 사건은 사라져요','back','돌아오기','',true);
    } else {
      var d2=tpDef(T.tpSel)||TP_D[0], on=S.story>=d2.st, have=t.sv[d2.k]||0;
      h+='<div class="lo-hd" style="--lc:'+d2.bg[0]+'"><span class="lo-pt tp-hic">'+d2.ic+'</span><div><b>'+esc(d2.n)+' <small>'+d2.min+'분 여행</small></b><em>'+esc(d2.ln)+'</em><span class="tp-sv">'+d2.sv.map(function(s,i){ return '<span class="'+(have&(1<<i)?'on':'')+'">'+(have&(1<<i)?s[0]+' '+esc(s[1]):'❔ ???')+'</span>'; }).join('')+'</span><em>'+(have===7?'완성! 터치·자동 수익 +3%':'세 개 다 모으면 터치·자동 수익 영원히 +3%')+'</em></div></div>';
      if(!on) return h+'<div class="zr-tip">'+esc(CAREER[d2.st].n)+'(으)로 승진하면 갈 수 있어요.</div>';
      TP_W.forEach(function(w){
        var ok=tpWOk(w.k), c=tpCost(d2,w.k);
        var dsc=w.k==='solo'?'돌아오면 자동 수익 ×2 · 2분':(w.k==='duo'?'돌아오면 터치 ×3 · 가족 행복 +30':'돌아오면 터치 ×3 · 행복 +30 · 아이들 성장 +20');
        h+=R(w.ic,w.n,ok?dsc:(w.k==='duo'?'결혼하면 함께 갈 수 있어요':'아이가 생기면 함께 갈 수 있어요'),'go_'+w.k,'떠나기',ok?won(c):'잠김',ok&&S.m>=c);
      });
    }
    return h;
  },
  act:function(a){
    var t=TPS(), now=Date.now(), sc=$('#znSc'), r=sc?sc.getBoundingClientRect():{width:300,height:200};
    if(a.indexOf('go_')===0){
      if(t.on) return false; var w=a.slice(3), d=tpDef(T.tpSel); if(!d||S.story<d.st||!tpWOk(w)) return false;
      var c=tpCost(d,w); if(S.m<c) return false; S.m-=c;
      t.on={d:d.k,w:w,t0:now,t1:now+d.min*60000,ev:Math.floor(Math.random()*TP_EV.length),ed:0}; T.tpEvOpen=0; T.tpLuck=0; T.tpBuff=null;
      banner('<b>✈️ '+esc(d.n)+'(으)로 출발!</b><i>'+tpHr(d.min)+' 뒤 돌아와요 · 다른 화면에 있어도 괜찮아요</i>','veh',2200);
      burst(r.width/2,r.height*0.4,12,['✈️','🧳','✨']); this.draw(); return true;
    }
    if(!t.on) return false;
    if(a==='ea'||a==='eb'){
      if(t.on.ed||!T.tpEvOpen) return false; var ev=TP_EV[t.on.ev], o=a==='ea'?ev.a:ev.b; t.on.ed=1; T.tpEvOpen=0;
      var res=o[2](); banner('<b>✨ '+esc(o[0])+'</b><i>'+esc(res)+'</i>','call',2400); this.draw(); return true;
    }
    if(a==='back'){ t.on.t1=now; tpReturn(); return true; }
    return false;
  }
};

var TP_CSS=[
'.zn-mart .zn-pin{width:88px;transform:none;translate:-50% -50%}',
'.zn[data-z="trip"] .zn-sc{background:linear-gradient(#cfe8ff,#eef6ff 60%,#d9dee8 60%,#c7ced9)}',
'.tp-board{position:absolute;inset:6% 4% 6%;display:flex;flex-direction:column;gap:6px;padding:8px;border-radius:14px;background:#1f2a44;border:3px solid #2b1d16;color:#fff}',
'.tp-bh{font-size:12.5px;font-weight:950;color:#ffd23f;letter-spacing:.5px}',
'.tp-grid{flex:1;display:grid;grid-template-columns:repeat(3,1fr);gap:5px}',
'.tp-t{appearance:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;border-radius:10px;border:2px solid #3a4a6a;background:#2a3858;color:#fff;font:inherit;padding:2px;touch-action:manipulation}',
'.tp-t span{font-size:24px;line-height:1.1}.tp-t b{font-size:10.5px;font-weight:900;white-space:nowrap}.tp-t i{font-style:normal;font-size:9.5px;font-weight:800;opacity:.75}',
'.tp-t.sel{background:var(--a);color:#2b1d16;border-color:#ffd23f}.tp-t.lk{opacity:.5}',
'.tp-pc{position:absolute;inset:5% 4% 5%;border-radius:14px;border:3px solid #2b1d16;background:linear-gradient(var(--a),var(--b));overflow:hidden}',
'.tp-big{position:absolute;right:6%;top:6%;font-size:46px;line-height:1}',
'.tp-ttl{position:absolute;left:8px;top:8px;padding:1px 9px;border-radius:9px;background:#fff;border:2px solid #2b1d16;font-size:12px;font-weight:950;color:#2b1d16}',
'.tp-ln{position:absolute;left:8px;top:34px;max-width:62%;font-style:normal;font-size:11px;font-weight:850;color:#2b1d16;background:rgba(255,255,255,.75);padding:1px 6px;border-radius:7px}',
'.tp-ppl{position:absolute;left:0;right:0;bottom:30px;display:flex;justify-content:center;align-items:flex-end;gap:2px;font-size:54px;line-height:0}',
'.tp-kid{line-height:0}.tp-kid.s0{font-size:26px}.tp-kid.s1{font-size:30px}.tp-kid.s2{font-size:36px}.tp-kid.s3{font-size:44px}.tp-kid.s4{font-size:50px}',
'.tp-pr{position:absolute;left:8px;right:8px;bottom:8px;height:9px;border-radius:5px;background:#fff;border:1.5px solid #2b1d16;overflow:hidden}.tp-pr i{display:block;height:100%;width:0;background:linear-gradient(90deg,#5fa8ff,#ffd23f)}',
'.tp-left{position:absolute;right:10px;bottom:19px;font-style:normal;font-size:10.5px;font-weight:900;color:#2b1d16;background:rgba(255,255,255,.8);padding:0 6px;border-radius:6px}',
'.tp-evb{appearance:none;position:absolute;left:0;right:0;margin:0 auto;width:max-content;top:40%;padding:6px 12px;border-radius:14px;background:#ff6b9a;color:#fff;font:inherit;font-size:13px;font-weight:950;border:2.5px solid #2b1d16;box-shadow:0 3px 0 #2b1d16;animation:loBob 1.2s ease-in-out infinite}',
'.tp-hic{font-size:40px!important;line-height:1!important}',
'.tp-sv{display:flex;flex-wrap:wrap;gap:3px}.tp-sv span{padding:0 6px;border-radius:7px;font-size:10px;font-weight:850;background:#fff;border:1.5px dashed rgba(43,29,22,.35);opacity:.6}.tp-sv span.on{opacity:1;border-style:solid;background:#fff1c8}'
].join('\n');

/* ---------------- 경제 3판 (v-36): 한 곡선 · 합산 배율 · 엔딩까지 약 4주 ----------------
   - 모든 수익 보너스는 서로 곱하지 않고 더해요. 합계 상한은 +900% (최대 ×10).
   - 가격·직원 수익·승진 기준은 하루 3번 10분 플레이 + 자리 비움 모델로 맞췄어요 (27일째 엔딩).
   - 예전 저장(ev 없음)은 불러올 때 한 번만 지금 곡선에 맞게 부드럽게 줄여요. */
var EC_VER=2, ECAP=9, EC_MSF=1.5;
var EC_T={"CT":[0,300,50000,13000000,120000000,390000000,1500000000,6100000000,28000000000,160000000000,1200000000000],"HP":[[40,1.15,0.8],[320,1.15,2.8],[2600,1.15,9.8],[140000,1.15,34.3],[8800000,1.15,210],[70000000,1.15,720],[560000000,1.15,2500],[4500000000,1.15,8800],[36000000000,1.15,31000],[290000000000,1.15,110000],[2300000000000,1.15,380000]],"EQ":[[10,1.17,1],[80,1.17,3.5],[70000,1.17,12.3],[3500000,1.17,42.9],[51000000,1.17,150],[400000000,1.17,530],[3200000000,1.17,1800],[26000000000,1.17,6400]],"VEH":[[0,0],[72000,0.3],[3600000,0.3],[52000000,0.4],[150000000,0.4],[380000000,0.5],[800000000,0.6],[1800000000,0.7],[4700000000,0.8],[14000000000,1]],"HOMES":[0,1400000,42000000,170000000,480000000,1200000000,3300000000,12000000000],"BLDG":[[48000000,1.2,420],[120000000,1.2,530],[200000000,1.2,860],[390000000,1.2,1700],[860000000,1.2,3800],[2300000000,1.2,9900],[6800000000,1.2,30000]],"LV":[[[1,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0],0,0],[[7,1,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0],0,0],[[32,26,0,0,0,0,0,0],[19,9,1,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0],0,0],[[63,55,12,0,0,0,0,0],[48,42,35,8,0,0,0,0,0,0,0],[0,0,0,0,0,0,0],1,1],[[75,67,25,4,0,0,0,0],[64,58,51,22,0,0,0,0,0,0,0],[0,0,0,0,0,0,0],2,1],[[75,69,30,11,0,0,0,0],[64,58,52,28,6,0,0,0,0,0,0],[0,0,0,0,0,0,0],2,2],[[81,75,36,16,3,0,0,0],[70,64,58,35,13,3,0,0,0,0,0],[0,0,0,0,0,0,0],3,2],[[85,80,42,22,10,1,0,0],[76,70,64,41,18,10,0,0,0,0,0],[0,0,0,0,0,0,0],5,3],[[91,86,48,27,15,7,0,0],[82,76,70,47,25,16,6,0,0,0,0],[4,2,1,0,0,0,0],7,5],[[93,88,53,33,20,13,5,0],[84,78,72,53,32,22,13,5,0,0,0],[6,6,6,5,5,2,1],8,6],[[104,96,61,41,30,17,11,6],[93,87,81,62,42,32,19,13,5,0,0],[13,13,13,13,11,6,6],9,7]]};
(function(){
  EC_T.HP.forEach(function(v,i){ if(HELP[i]){ HELP[i].c0=v[0]; HELP[i].g=v[1]; HELP[i].r=v[2]; } });
  EC_T.EQ.forEach(function(v,i){ if(EQUIP[i]){ EQUIP[i].c0=v[0]; EQUIP[i].g=v[1]; EQUIP[i].a=v[2]; } });
  EC_T.VEH.forEach(function(v,i){ if(VEH[i]){ VEH[i].c=v[0]; VEH[i].x=v[1]; } });
  EC_T.HOMES.forEach(function(v,i){ if(HOMES[i]) HOMES[i].c=v; });
  EC_T.BLDG.forEach(function(v,i){ if(BLDG[i]){ BLDG[i].c0=v[0]; BLDG[i].g=v[1]; BLDG[i].r=v[2]; } });
  EC_T.CT.forEach(function(v,i){ if(CAREER[i]) CAREER[i].t=v; });
  PERKS.forEach(function(p){ if(p.id==='boost') p.d='모든 수익 +10% (보너스 합계 상한 안에서)'; });
})();
function msMul(lv){ return Math.pow(EC_MSF,msCount(lv)); }
function helperRate(i){ var lv=S.hp[i]||0; return lv?HELP[i].r*lv*msMul(lv):0; }
function vehB(){ var b=0; for(var i=1;i<=S.veh;i++) b+=VEH[i].x; return b; }
function vehMult(){ return 1+vehB(); }
function vehDelta(v,kind,current){
  var b=ecBonus(kind), m=1+Math.min(ECAP,b);
  return Math.max(0,current*((1+Math.min(ECAP,b+v.x))/m-1));
}
function ecBase(){ return vehB()+0.05*S.fame+0.02*achN()+0.1*(S.perk.boost||0)+cardB('all')+0.05*Math.min(12,S.att.mo)+lkBonus(); }
function ecBonus(kind){
  var b=ecBase();
  if(kind==='cps') b+=cardB('cps')+znCpsB();
  else if(kind==='tap') b+=cardB('tap')+0.25*S.home+znTapB();
  return b;
}
function multOf(kind){ return 1+Math.min(ECAP,ecBonus(kind)); }
function globalMult(){ return multOf('cps'); }
function fameGain(){ var e=S.st.earnRun, t=CAREER[CAREER.length-1].t; if(e<legacyTarget()) return 0; return Math.floor(Math.sqrt(e/t)*6); }
function canRebirth(){ return S.story>=CAREER.length-1&&fameGain()>0; }
function buyVeh(){
  var nx=S.veh+1; if(nx>=VEH.length) return false;
  var v=VEH[nx]; if(S.m<v.c) return false;
  S.m-=v.c; S.veh=nx; S.st.buys++; msProg('buy',1);
  calc(); paintVeh(true); afterBuy('');
  banner('<b>'+v.ic+' '+esc(v.n)+'</b><i>모든 수익 +'+Math.round(v.x*100)+'% · 새 무대가 열렸어요</i>','veh',2400);
  return true;
}
/* 예전 저장을 지금 곡선에 맞추기: 승진 단계는 그대로, 레벨·돈·누적은 그 단계에서 보통 가질 만큼으로 */
function ecIncome(r){
  var cps=0, i, tap=1, b=0;
  for(i=0;i<HELP.length;i++){ var l=r.hp[i]||0; if(l) cps+=HELP[i].r*l*Math.pow(EC_MSF,msCount(l)); }
  for(i=0;i<EQUIP.length;i++){ var q=r.eq[i]||0; if(q) tap+=EQUIP[i].a*q*Math.pow(EC_MSF,msCount(q)); }
  for(i=1;i<=r.veh;i++) b+=VEH[i].x;
  b=1+Math.min(ECAP,b); return {cps:cps*b,tap:tap*b};
}
function ecMigrate(r,o){
  if(o&&Number(o.ev)>=EC_VER){ r.ev=EC_VER; return; }
  r.ev=EC_VER;
  if(!o) return;
  var sy=Math.max(0,Math.min(CAREER.length-1,Math.floor(Number(r.story)||0))), L=EC_T.LV[Math.min(EC_T.LV.length-1,sy)], i, slack=function(v){ return Math.ceil(v*1.1)+2; };
  if(sy===0&&!(r.st.earnAll>0)) return;
  for(i=0;i<r.eq.length;i++) r.eq[i]=Math.min(r.eq[i],slack(L[0][i]||0));
  for(i=0;i<r.hp.length;i++) r.hp[i]=Math.min(r.hp[i],slack(L[1][i]||0));
  for(i=0;i<r.bd.length;i++) r.bd[i]=Math.min(r.bd[i],L[2][i]?slack(L[2][i]):0);
  r.veh=Math.min(r.veh,Math.min(VEH.length-1,L[3]+1));
  r.home=Math.min(r.home,Math.min(HOMES.length-1,L[4]+1));
  var lo=CAREER[sy].t, hi=sy+1<CAREER.length?CAREER[sy+1].t:CAREER[sy].t*2;
  if(r.st.earnAll>=hi) r.st.earnAll=lo+(hi-lo)*0.3;
  r.st.earnRun=Math.min(r.st.earnRun,r.st.earnAll);
  var inc=ecIncome(r), cap=Math.max(1000,(inc.cps+inc.tap*3)*7200);
  r.m=Math.min(r.m,cap);
  r.st.bestCps=Math.min(r.st.bestCps||0,inc.cps);
  r.rentAcc=Math.min(r.rentAcc||0,cap*0.2);
  var tv=0; for(var k in r.inv.x) tv+=(r.inv.x[k]||0)*(r.inv.p[k]||100);
  if(tv>cap){ var f=cap/tv; for(var k2 in r.inv.x){ r.inv.x[k2]*=f; r.inv.c[k2]=(r.inv.c[k2]||0)*f; } }
  r.fame=Math.min(r.fame,20);
  r.ecMig=1;
}

/* ---------- 손맛과 화면 통일: 누른 자리 물결·상자 조각, 아래 판을 배송 화면처럼 밝은 종이 느낌으로 ---------- */
T.ringN=0;
function tapJuice(x,y){
  if(reduced()) return;
  var sc=$('#cgScene'); if(!sc) return;
  if(T.ringN<5){
    var r=document.createElement('i'); r.className='cg-ring'+(peakOn()?' pk':(T.combo>=30?' cb':'')); r.style.left=x+'px'; r.style.top=y+'px';
    sc.appendChild(r); T.ringN++;
    setTimeout(function(){ if(r.parentNode) r.parentNode.removeChild(r); T.ringN=Math.max(0,T.ringN-1); },380);
  }
}
var PL_INK='#2b1d16';
var PL_CSS=[
'.cg-ring{position:absolute;width:56px;height:56px;margin:-28px 0 0 -28px;border-radius:50%;border:3px solid rgba(255,255,255,.95);pointer-events:none;z-index:6;font-style:normal;animation:plRing .36s ease-out forwards}',
'.cg-ring.cb{border-color:#ffd23f}.cg-ring.pk{border-color:#ff8a3c;border-width:4px}',
'@keyframes plRing{from{transform:scale(.35);opacity:1}to{transform:scale(1.5);opacity:0}}',
'.cg-chip2{position:absolute;width:9px;height:7px;margin:-4px 0 0 -4px;border-radius:2px;pointer-events:none;z-index:6;font-style:normal;border:1.5px solid '+PL_INK+'}',
'.cg-chip2.c0{background:#f0bf76}.cg-chip2.c1{background:#cf9150}.cg-chip2.c2{background:#fff4c2}',
'.cg-box.flash{animation:plFlash .16s ease-out}',
'@keyframes plFlash{0%{opacity:.55}100%{opacity:1}}',
/* 아래 판: 종이 + 굵은 테두리 */
'.cg.imm .cg-tabs{background:#ffe9b8;border-top:3px solid '+PL_INK+';box-shadow:none}',
'.cg.imm .cg-tab{color:#6b5442}.cg.imm .cg-tab.on{background:#ffd23f;color:'+PL_INK+';border-radius:12px;box-shadow:inset 0 -3px 0 rgba(43,29,22,.25)}',
'.cg.imm .cg-tab b,.cg.imm .cg-tab span{color:inherit}',
'.cg.imm .cg-sheet.dock{background:#fff6e0;border-top:3px solid '+PL_INK+';color:'+PL_INK+'}',
'.cg.imm .cg-sheet.dock .cg-q{background:#fff;color:#6b5442;border:2px solid rgba(43,29,22,.35)}',
'.cg.imm .cg-sheet.dock .cg-q.on{background:#ffd23f;color:'+PL_INK+';border-color:'+PL_INK+'}',
'.cg.imm .cg-sheet.dock .cg-row{background:#fff;border:2px solid '+PL_INK+';box-shadow:0 3px 0 rgba(43,29,22,.25)}',
'.cg.imm .cg-sheet.dock .cg-row.can{background:#fffdf3}',
'.cg.imm .cg-sheet.dock .cg-row.lock{background:#efe7d6;border-color:rgba(43,29,22,.4);box-shadow:none}',
'.cg.imm .cg-sheet.dock .cg-row .ic{border:1.5px solid rgba(43,29,22,.3)}',
'.cg.imm .cg-sheet.dock .cg-row .bd b{color:'+PL_INK+'}.cg.imm .cg-sheet.dock .cg-row .bd b em{color:#c4561c}',
'.cg.imm .cg-sheet.dock .cg-row .bd i{color:#6b5442}',
'.cg.imm .cg-sheet.dock .cg-buy{background:#e5dfd2;color:#8a7a68;border:2px solid rgba(43,29,22,.45);box-shadow:none}',
'.cg.imm .cg-sheet.dock .cg-buy.on{background:linear-gradient(#ffb347,#ff8a3c);color:#fff;border:2.5px solid '+PL_INK+';box-shadow:0 4px 0 '+PL_INK+';text-shadow:0 1px 0 rgba(43,29,22,.5)}',
'.cg.imm .cg-sheet.dock .cg-buy.on:active{transform:translateY(3px);box-shadow:0 1px 0 '+PL_INK+'}',
'.cg.imm .cg-rush{background:rgba(43,29,22,.25);border:2px solid '+PL_INK+'}'
].join('\n');

/* ---------------- 그리기 ---------------- */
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
function qtyLabel(n){ return n==='max'?'MAX':('×'+n); }
function recCount(){
  if(!T.recStats) return;
  T.recStats.forEach(function(s,i){
    var el=$('[data-cnt="'+i+'"]'); if(el&&s[2]>0) countUp(el,0,s[2],900,s[3]);
  });
}
function setQty(q){
  T.qty=q;
  $$('.cg-q').forEach(function(b){ var on=String(b.getAttribute('data-q'))===String(q); b.classList.toggle('on',on); if(on) mo(b,{scale:[0.9,1]},{type:'spring',stiffness:600,damping:22}); });
  renderList(true);
}
/* ---------------- 루프 ---------------- */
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

var CSS2=[
'html.cg-lock,html.cg-lock body{overflow:hidden!important;overscroll-behavior:none}',
'.cg-ph{display:block;height:0;margin:0;padding:0}',
'.cg.imm{position:fixed;inset:0;width:100%;height:100%;height:100dvh;max-width:none;margin:0;border-radius:0;border:0;box-sizing:border-box;z-index:9000;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;gap:9px;',
'  padding:calc(env(safe-area-inset-top,0px) + 10px) calc(env(safe-area-inset-right,0px) + 12px) calc(env(safe-area-inset-bottom,0px) + 90px) calc(env(safe-area-inset-left,0px) + 12px);',
'  background:radial-gradient(120% 60% at 50% 0%,#1d2a4d 0%,#0c1222 55%,#070a14 100%)}',
'.cg.imm>*{flex:none;width:100%;max-width:560px;margin-left:auto;margin-right:auto}',
'.cg.imm>.cg-modal,.cg.imm>.cg-intro,.cg.imm>.cg-rg{max-width:none;margin:0}',
'.cg.imm>.cg-coach{width:calc(100% - 24px);max-width:520px;margin:0 auto}',
'.cg.imm .cg-intro{position:fixed;inset:0;border-radius:0;z-index:95;min-height:0}',
'.cg.imm .cg-scene{height:clamp(230px,36vh,310px)}',
'.cg.imm{overflow:hidden!important;overscroll-behavior:none;touch-action:manipulation;gap:7px;padding-bottom:calc(env(safe-area-inset-bottom,0px) + 8px)!important;padding-top:calc(env(safe-area-inset-top,0px) + 8px)!important;--ht:170px;--hb:200px;background:#0c1222}',
'.cg.imm>.cg-bar,.cg.imm>.cg-money,.cg.imm>.cg-buffs,.cg.imm>.cg-rush,.cg.imm>.cg-quick,.cg.imm>.cg-goal,.cg.imm>.cg-tabs{position:relative;z-index:2}',
'.cg.imm>.cg-bar,.cg.imm>.cg-money,.cg.imm>.cg-buffs{order:-1}',
'.cg.imm>.cg-bar{background:rgba(8,11,22,.62);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}',
'.cg.imm>.cg-money{display:grid;grid-template-columns:1fr auto;grid-template-areas:"l p" "v p" "r r";align-items:center;column-gap:8px;row-gap:2px;padding:8px 12px;text-align:left;background:rgba(8,11,22,.62);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}',
'.cg.imm>.cg-money>small{grid-area:l;font-size:10.5px}',
'.cg.imm>.cg-money>.mv{grid-area:v;font-size:27px;line-height:1.1}',
'.cg.imm>.cg-money>.cg-rates{grid-area:r;justify-content:flex-start;margin:2px 0 0;gap:6px}',
'.cg.imm>.cg-money>.cg-rates>span{padding:3px 8px;font-size:11px}',
'.cg.imm>.cg-money>.cg-pills{grid-area:p;flex-direction:column;align-items:stretch;gap:3px;margin:0}',
'.cg.imm>.cg-money>.cg-pills>span{padding:2px 8px;font-size:11px;text-align:left}',
'.cg.imm>.cg-scene{position:absolute;inset:0;width:auto;max-width:none;height:auto!important;margin:0;border-radius:0;border:0;box-shadow:none;z-index:0;order:0}',
'.cg.imm>.cg-scene.peak{box-shadow:inset 0 0 0 3px rgba(255,190,60,.8),inset 0 0 60px rgba(255,140,40,.5)}',
'.cg.imm>.cg-rush{margin-top:auto}',
'.cg.imm>.cg-ms,.cg.imm>.cg-qty,.cg.imm>.cg-list,.cg.imm>.cg-note{display:none}',
'.cg.imm>.cg-tabs{position:relative;top:auto;background:rgba(8,11,22,.86)}',
'.cg.imm>.cg-tabs{z-index:43}','.cg.imm .cg-sheet{border-radius:22px 22px 0 0;box-shadow:0 -14px 40px rgba(0,0,0,.55)}',
'.cg.imm>.cg-quick{min-height:0}',
'.cg.imm .cg-zone{top:calc(var(--ht) + 6px)}',
'.cg.imm .cg-combo{top:calc(var(--ht) + 6px)}',
'.cg.imm .cg-fever{top:calc(var(--ht) + 36px)}',
'.cg.imm .cg-pctag{top:calc((var(--ht) + 100% - var(--hb)) / 2 - 76px)}',
'.cg.imm .cg-box{top:calc((var(--ht) + 100% - var(--hb)) / 2 - 10px)}',
'.cg.imm #cgBox.cg-hl{position:absolute}',
'.cg.imm>.cg-coach{pointer-events:none}.cg.imm>.cg-coach button{pointer-events:auto}',
'.cg.imm .cg-pcb{top:calc((var(--ht) + 100% - var(--hb)) / 2 + 40px)}',
'.cg.imm .cg-ban{top:calc(var(--ht) + 54px);margin-top:0}',
'.cg.imm .cg-hint{bottom:calc(var(--hb) + 64px)}',
'.cg.imm .cg-road{height:calc(58px + var(--hb))}',
'.cg.imm .cg-veh{bottom:calc(var(--hb) + 30px)}',
'.cg.imm .cg-man{bottom:calc(var(--hb) + 22px);transform:scale(1.12)}',
'.cg.imm .cg-deco,.cg.imm .cg-city{bottom:calc(var(--hb) + 56px)}',
'.cg.imm>.cg-coach{top:calc(var(--ht) + 6px);bottom:auto}',
'.cg-shbg{position:fixed;inset:0;z-index:40;background:rgba(0,0,0,.42)}',
'.cg-sheet{position:fixed;left:0;right:0;bottom:var(--tbh,0px);margin:0 auto;width:100%;max-width:560px;z-index:41;max-height:min(72dvh,640px);display:flex;flex-direction:column;border-radius:22px 22px 0 0;background:linear-gradient(180deg,#18223d,#0e1426);border:1px solid rgba(255,255,255,.12);border-bottom:0;box-shadow:0 -14px 40px rgba(0,0,0,.55)}',
'.cg-sheet[hidden],.cg-shbg[hidden]{display:none}',
'.cg-sheet.up{animation:cgShUp .28s cubic-bezier(.2,.9,.3,1)}',
'@keyframes cgShUp{from{transform:translateY(100%)}}',
'.cg-sh-hd{position:relative;display:flex;align-items:center;justify-content:space-between;padding:14px 14px 8px;flex:none}',
'.cg-sh-hd .hd{position:absolute;left:50%;top:6px;width:38px;height:4px;margin-left:-19px;border-radius:4px;background:rgba(255,255,255,.25)}',
'.cg-sh-hd b{font-size:15px;font-weight:900}',
'.cg-sh-bd>*{flex:none}',
'.cg-sh-bd{overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:0 12px calc(env(safe-area-inset-bottom,0px) + 14px);display:flex;flex-direction:column;gap:8px}',
'.cg-sheet[data-k="ms"] .cg-qty,.cg-sheet[data-k="ms"] .cg-list,.cg-sheet[data-k="ms"] .cg-note{display:none}',
'.cg-sheet[data-k="tab"] .cg-ms{display:none}',
'.cg-tab.msb{color:#ffe08a}',
'.cg-tab em{position:absolute;top:2px;right:4px;min-width:15px;height:15px;padding:0 4px;border-radius:8px;background:#ff4d4f;color:#fff;font-size:9.5px;font-style:normal;line-height:15px;font-weight:900}',
'.cg-bar{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:18px;background:linear-gradient(135deg,rgba(255,214,120,.13),rgba(255,255,255,.04));border:1px solid rgba(255,214,120,.25)}',
'.cg-ibtn{appearance:none;flex:none;width:36px;height:36px;border-radius:12px;border:1px solid rgba(255,255,255,.14);background:rgba(0,0,0,.3);color:#eef2f7;font-size:16px;font-weight:900;display:flex;align-items:center;justify-content:center;padding:0}',
'.cg-bar .vic{font-size:30px;line-height:1;flex:none;filter:drop-shadow(0 4px 10px rgba(0,0,0,.5))}',
'.cg-bar .rk{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}',
'.cg-bar .rk b{font-size:16px;font-weight:950;letter-spacing:-.03em;color:#ffe08a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
'.cg-bar .rk i{font-style:normal;font-size:10.5px;color:rgba(238,242,247,.62);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
'.cg-bar .rk u{display:block;height:4px;border-radius:9px;background:rgba(255,255,255,.1);overflow:hidden}',
'.cg-bar .rk s{display:block;height:100%;transform-origin:0 50%;transform:scaleX(0);background:linear-gradient(90deg,#ffb84d,#ffe28a);transition:transform .3s}',
'.cg-pills{display:flex;justify-content:center;gap:6px;margin-top:7px}',
'.cg-pills span{font-size:12px;font-weight:850;padding:4px 9px;border-radius:999px;background:rgba(0,0,0,.28);border:1px solid rgba(255,255,255,.1)}',
'.cg-scene{height:230px}',
'.cg-deco{position:absolute;left:0;right:0;bottom:56px;height:46px;overflow:hidden;pointer-events:none;opacity:.9}',
'.cg-deco>div{display:flex;width:max-content;animation:cgDeco 26s linear infinite}',
'.cg-deco i{font-style:normal;font-size:30px;width:58px;text-align:center;filter:drop-shadow(0 3px 4px rgba(0,0,0,.35))}',
'.cg-scene.peak .cg-deco>div{animation-duration:7s}',
'@keyframes cgDeco{to{transform:translateX(-50%)}}',
'.cg-zone{position:absolute;left:10px;top:9px;z-index:2;font-size:10.5px;font-weight:850;padding:4px 8px;border-radius:999px;background:rgba(0,0,0,.35);color:rgba(255,255,255,.88);pointer-events:none}',
'.cg-hint{top:auto;bottom:6px;z-index:2}',
'.cg-box{top:50%}',
'.cg-box.gold .cg-box-in{filter:drop-shadow(0 0 18px rgba(255,210,80,.95))}',
'.cg-box.vip .cg-box-in{filter:drop-shadow(0 0 16px rgba(120,220,255,.95))}',
'.cg-box.gold::before,.cg-box.vip::before{content:"";position:absolute;left:50%;top:50%;width:150px;height:150px;margin:-75px 0 0 -75px;border-radius:50%;z-index:-1;background:conic-gradient(from 0deg,rgba(255,220,100,.0),rgba(255,220,100,.45),rgba(255,220,100,0),rgba(255,220,100,.45),rgba(255,220,100,0));animation:cgSpin 3s linear infinite}',
'.cg-box.vip::before{background:conic-gradient(from 0deg,rgba(120,220,255,0),rgba(120,220,255,.45),rgba(120,220,255,0),rgba(120,220,255,.45),rgba(120,220,255,0))}',
'@keyframes cgSpin{to{transform:rotate(360deg)}}',
'.cg-box.drop .cg-box-in{animation:cgDrop .4s cubic-bezier(.2,1.4,.4,1)}',
'@keyframes cgDrop{from{transform:translateY(-60px) scale(.5);opacity:0}}',
'.cg-pctag{position:absolute;left:50%;top:calc(50% - 66px);transform:translateX(-50%);z-index:2;max-width:92%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:11px;font-weight:750;padding:4px 10px;border-radius:999px;background:rgba(5,8,16,.62);color:rgba(255,255,255,.85);pointer-events:none;border:1px solid rgba(255,255,255,.12)}',
'.cg-pctag b{color:#ffe08a}.cg-pctag em{font-style:normal;color:#7ff0c8;font-weight:900}',
'.cg-pcb{position:absolute;left:50%;top:calc(50% + 48px);width:120px;margin-left:-60px;height:7px;border-radius:9px;background:rgba(0,0,0,.4);overflow:hidden;z-index:2;pointer-events:none;border:1px solid rgba(255,255,255,.15)}',
'.cg-pcb i{display:block;height:100%;transform-origin:0 50%;transform:scaleX(0);background:linear-gradient(90deg,#7ff0c8,#ffe07a);transition:transform .08s}',
'.cg-combo{position:absolute;right:10px;top:9px;z-index:3;display:flex;align-items:baseline;gap:4px;padding:4px 10px;border-radius:12px;background:rgba(0,0,0,.42);font-size:11px;font-weight:850;color:#fff;pointer-events:none;border:1px solid rgba(255,255,255,.15)}',
'.cg-combo b{font-size:20px;font-weight:950;letter-spacing:-.04em}',
'.cg-combo i{font-style:normal;font-size:10.5px;color:#7ff0c8}',
'.cg-combo.c1{border-color:#ffd54a;color:#ffe9a0}.cg-combo.c2{border-color:#ff8a3d;color:#ffc59e;box-shadow:0 0 16px rgba(255,138,61,.5)}',
'.cg-combo.c3{border-color:#ff4d6d;color:#fff;background:linear-gradient(135deg,rgba(255,77,109,.6),rgba(255,180,60,.5));box-shadow:0 0 22px rgba(255,77,109,.7)}',
'.cg-ft.del{color:#ffe08a;font-size:19px}.cg-ft.cb{color:#ffb38a}.cg-ft.dim{color:rgba(255,255,255,.6);font-size:13px}',
'.cg-ghost{position:absolute;font-style:normal;font-size:60px;transform:translate(-50%,-50%);pointer-events:none}',
'.cg-ghost.css{animation:cgGhost .5s ease-in forwards}',
'@keyframes cgGhost{to{opacity:0;transform:translate(120px,-60px) scale(.5) rotate(30deg)}}',
'.shk{animation:cgShk .32s}@keyframes cgShk{25%{transform:translateX(-6px)}50%{transform:translateX(6px)}75%{transform:translateX(-3px)}}',
'.cg-ev{position:absolute;z-index:4;appearance:none;border:2px solid #b48cff;border-radius:16px;padding:7px 10px;background:linear-gradient(135deg,#7a5cff,#ff6fb5);color:#fff;font-weight:900;font-size:20px;box-shadow:0 8px 24px rgba(160,100,255,.55);animation:cgRing .6s ease-in-out infinite alternate}',
'.cg-ev b{display:block;font-size:11px}',
'.cg-mbox{flex:none;max-height:calc(100dvh - 32px);overflow-x:hidden;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}',
'.cg-evm{display:flex;flex-direction:column;align-items:center}',
'.cg-rush{height:24px}',
'.cg-quick{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding:1px}.cg-quick::-webkit-scrollbar{display:none}.cg-quick[hidden]{display:none}',
'.cg-chip{appearance:none;flex:none;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);color:#eef2f7;font-weight:850;font-size:12px;padding:7px 11px;border-radius:999px;white-space:nowrap}',
'.cg-chip.hot{border-color:rgba(255,214,120,.6);background:linear-gradient(135deg,rgba(255,214,120,.25),rgba(255,140,80,.15));color:#ffe7a3;animation:cgGlow 1.6s ease-in-out infinite}',
'@keyframes cgGlow{50%{box-shadow:0 0 14px rgba(255,200,90,.45)}}',
'.cg-goal{appearance:none;position:relative;display:block;text-align:left;height:34px;border-radius:13px;border:1px solid rgba(127,240,200,.25);background:rgba(127,240,200,.05);color:#eef2f7;overflow:hidden;padding:0}',
'.cg-goal[hidden]{display:none}',
'.cg-goal i{position:absolute;inset:0;transform-origin:0 50%;transform:scaleX(0);background:linear-gradient(90deg,rgba(127,240,200,.22),rgba(255,224,122,.28));transition:transform .3s}',
'.cg-goal span{position:relative;display:block;padding:0 12px;line-height:32px;font-size:12px;font-weight:850;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
'.cg-goal.ready{border-color:#7ff0c8;animation:cgGlow 1.4s ease-in-out infinite}',
'.cg-tabs{display:flex;overflow-x:auto;scrollbar-width:none;grid-template-columns:none}.cg-tabs::-webkit-scrollbar{display:none}',
'.cg-tab{flex:1 0 auto;min-width:62px;padding:8px 8px;position:relative;white-space:nowrap}',
'.cg-tab.lk{opacity:.45}',
'.cg-tab em{position:absolute;right:3px;top:2px;font-style:normal;font-size:9px;font-weight:900;min-width:15px;height:15px;line-height:15px;border-radius:9px;background:#ff5d6c;color:#fff;padding:0 3px}',
'.cg-sec-hd{display:flex;flex-direction:column;gap:2px;margin-top:6px}.cg-sec-hd b{font-size:14px}.cg-sec-hd i{font-style:normal;font-size:11px;color:rgba(238,242,247,.55)}',
'.cg-vcur.home{background:linear-gradient(135deg,rgba(255,179,138,.13),rgba(255,255,255,.03));border-color:rgba(255,179,138,.3)}.cg-vcur.home i{color:#ffc9a8}',
'.cg-rent{display:flex;gap:10px;align-items:center;padding:11px 12px;border-radius:16px;background:rgba(127,240,200,.06);border:1px solid rgba(127,240,200,.25)}',
'.cg-rent>div{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}.cg-rent b{font-size:14px}.cg-rent i{font-style:normal;font-size:11px;color:rgba(238,242,247,.6)}',
'.cg-rent u{display:block;height:5px;border-radius:9px;background:rgba(255,255,255,.08);overflow:hidden}.cg-rent s{display:block;height:100%;transform-origin:0 50%;background:linear-gradient(90deg,#4fd1a5,#ffd54a)}',
'.cg-news{padding:9px 11px;border-radius:13px;background:rgba(255,255,255,.04);border:1px dashed rgba(255,255,255,.15);font-size:12px;font-weight:750}',
'.cg-fund{padding:10px 11px;border-radius:16px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);display:flex;flex-direction:column;gap:7px}',
'.cg-fund-top{display:flex;align-items:center;gap:8px}.cg-fund-top .ic{font-size:26px;flex:none}',
'.cg-fund-top .bd{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}.cg-fund-top .bd b{font-size:13px}.cg-fund-top .bd i{font-style:normal;font-size:10.5px;color:rgba(238,242,247,.55)}',
'.cg-fund-top .pr{display:flex;flex-direction:column;align-items:flex-end;flex:none}.cg-fund-top .pr b{font-size:14px}.cg-fund-top .pr i{font-style:normal;font-size:10.5px;font-weight:850}',
'.up{color:#4fe0a5}.dn{color:#ff6b7d}.cg-hold{font-size:11.5px;font-weight:750;color:rgba(238,242,247,.8)}.cg-hold em{font-style:normal;font-weight:900}',
'.cg-spark{flex:none}',
'.cg-fund-bt{display:flex;gap:5px}.cg-fund-bt .cg-q{flex:1;padding:6px 4px}.cg-q.sell.on{border-color:rgba(255,179,138,.6);color:#ffc9a8;background:rgba(255,179,138,.1)}',
'.cg-boxhd{display:flex;align-items:center;gap:10px;padding:12px;border-radius:16px;background:linear-gradient(135deg,rgba(255,214,120,.15),rgba(255,255,255,.03));border:1px solid rgba(255,214,120,.3)}',
'.cg-boxhd>div{flex:1;display:flex;flex-direction:column;gap:3px}.cg-boxhd b{font-size:15px}.cg-boxhd i{font-style:normal;font-size:11px;line-height:1.45;color:rgba(238,242,247,.6)}',
'.cg-cards{display:grid;grid-template-columns:repeat(2,1fr);gap:7px}',
'.cg-card{--rc:#b8c4d6;padding:10px 9px;border-radius:15px;background:linear-gradient(160deg,color-mix(in srgb,var(--rc) 18%,transparent),rgba(255,255,255,.03));border:1px solid color-mix(in srgb,var(--rc) 55%,transparent);display:flex;flex-direction:column;gap:2px;align-items:center;text-align:center}',
'.cg-card span{font-size:30px;line-height:1.1}.cg-card b{font-size:12px;font-weight:900}.cg-card em{font-style:normal;font-size:10px;font-weight:850;color:var(--rc)}.cg-card i{font-style:normal;font-size:10.5px;color:rgba(238,242,247,.7)}',
'.cg-card.off{opacity:.45;filter:grayscale(.7)}',
'.r-C{--rc:#b8c4d6}.r-R{--rc:#5fb0ff}.r-E{--rc:#c48bff}.r-L{--rc:#ffcf4a}',
'.cg-gacha{display:flex;flex-direction:column;align-items:center;gap:10px}',
'.cg-gb{font-size:96px;line-height:1.1;margin:10px 0}',
'.cg-gcard{--rc:#b8c4d6;width:200px;padding:16px 12px;border-radius:20px;display:flex;flex-direction:column;align-items:center;gap:4px;background:linear-gradient(160deg,color-mix(in srgb,var(--rc) 30%,#141a2a),#0f1420);border:2px solid var(--rc);box-shadow:0 0 30px color-mix(in srgb,var(--rc) 50%,transparent)}',
'.cg-gcard[hidden]{display:none}.cg-gcard .ic{font-size:64px;line-height:1.1}.cg-gcard .rr{font-style:normal;font-size:11px;font-weight:950;color:var(--rc);letter-spacing:.1em}',
'.cg-gcard b{font-size:17px;font-weight:950}.cg-gcard i{font-style:normal;font-size:12px;color:rgba(238,242,247,.8)}.cg-gcard u{text-decoration:none;font-size:11px;font-weight:850;color:#7ff0c8;margin-top:2px}',
'.cg-gacha .cg-mo-row{width:100%}.cg-gacha .cg-mo-row[hidden]{display:none}',
'.cg-gacha.r-L .cg-gcard{animation:cgLeg 1.6s ease-in-out infinite}@keyframes cgLeg{50%{box-shadow:0 0 50px rgba(255,207,74,.8)}}',
'.cg-ev-list{display:flex;flex-direction:column;gap:8px;text-align:left}',
'.cg-ev-ch{appearance:none;display:flex;flex-direction:column;gap:3px;padding:11px 12px;border-radius:14px;border:1px solid rgba(255,214,120,.3);background:rgba(255,214,120,.06);color:#eef2f7;text-align:left}',
'.cg-ev-ch b{font-size:14px;font-weight:900}.cg-ev-ch i{font-style:normal;font-size:11.5px;color:rgba(238,242,247,.7)}.cg-ev-ch.no{opacity:.5}',
'.cg-rg{position:fixed;inset:0;z-index:85;display:flex;flex-direction:column;gap:10px;padding:calc(env(safe-area-inset-top,0px) + 14px) 14px calc(env(safe-area-inset-bottom,0px) + 18px);background:radial-gradient(120% 70% at 50% 10%,#23305a,#0a0e1a 70%);color:#eef2f7}',
'.cg-rg[hidden]{display:none}',
'.cg-rg>*{width:100%;max-width:520px;margin-left:auto;margin-right:auto}',
'.cg-rg-top{display:flex;align-items:center;gap:10px}.cg-rg-top b{flex:1;font-size:16px}.cg-rg-top span{font-size:13px;font-weight:800}.cg-rg-top em{font-style:normal;font-size:22px;font-weight:950;color:#ffe08a}',
'.cg-x{appearance:none;width:36px;height:36px;border-radius:12px;border:1px solid rgba(255,255,255,.15);background:rgba(0,0,0,.3);color:#fff;font-size:15px}',
'.cg-rg-time{height:10px;border-radius:9px;background:rgba(255,255,255,.08);overflow:hidden}',
'.cg-rg-time i{display:block;height:100%;transform-origin:0 50%;background:linear-gradient(90deg,#7ff0c8,#ffe07a)}.cg-rg-time i.low{background:linear-gradient(90deg,#ff5d6c,#ffb36b)}',
'.cg-rg-msg{text-align:center;font-size:13px;font-weight:800;color:rgba(238,242,247,.75);min-height:20px}.cg-rg-msg.ok{color:#7ff0c8}.cg-rg-msg.bad{color:#ff8a96}.cg-rg-msg.hard{color:#ffe08a}',
'.cg-rg-belt{position:relative;flex:1;min-height:200px;display:flex;align-items:center;justify-content:center;border-radius:24px;background:repeating-linear-gradient(90deg,rgba(255,255,255,.04) 0 30px,rgba(255,255,255,.07) 30px 60px);border:1px solid rgba(255,255,255,.1)}',
'.cg-rg-card{position:relative;display:flex;flex-direction:column;align-items:center;gap:4px}',
'.cg-rg-card .ic{font-size:96px;line-height:1}',
'.cg-rg-card .tag{position:absolute;top:30px;left:50%;transform:translateX(-50%);min-width:46px;padding:4px 10px;border-radius:10px;font-size:26px;font-weight:950;color:#fff;background:#3a3f4a;border:2px solid #fff;text-align:center;text-shadow:0 1px 3px rgba(0,0,0,.5)}',
'.cg-rg-card i{font-style:normal;font-size:12px;color:rgba(238,242,247,.7)}',
'.cg-rg-card.ghost{position:absolute;pointer-events:none}',
'.cg-rg-cd{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:72px;font-weight:950;color:#ffe08a;pointer-events:none;text-shadow:0 6px 20px rgba(0,0,0,.5)}',
'.cg-rg-lanes{display:grid;grid-template-columns:repeat(3,1fr);gap:9px}',
'.cg-rg-lane{appearance:none;height:96px;border-radius:20px;border:2px solid var(--c);background:color-mix(in srgb,var(--c) 22%,#111827);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;touch-action:manipulation}',
'.cg-rg-lane b{font-size:32px;font-weight:950}.cg-rg-lane i{font-style:normal;font-size:12px;font-weight:800;opacity:.85}',
'.cg-rg-lane:active{transform:scale(.96)}',
'.cg-rg-res{margin:auto;width:100%;max-width:340px;text-align:center;padding:22px 18px;border-radius:24px;background:linear-gradient(180deg,#1a2133,#0f1420);border:1px solid rgba(255,214,120,.3)}',
'.cg-rg-res small{display:block;font-size:12px;color:rgba(238,242,247,.6);font-weight:800}.cg-rg-res h3{margin:4px 0;font-size:30px;color:#ffe7a3}',
'.cg-rg-res p{font-size:12.5px;color:rgba(238,242,247,.75);margin:0 0 12px}.cg-rg-res p em{font-style:normal;color:#7ff0c8;font-weight:900}',
'.cg-rg-rw{display:flex;flex-direction:column;gap:3px;padding:10px;border-radius:14px;background:rgba(255,255,255,.05);margin-bottom:12px}.cg-rg-rw span{font-size:11px;color:rgba(238,242,247,.6)}.cg-rg-rw b{font-size:20px;color:#7ff0c8}.cg-rg-rw i{font-style:normal;font-size:11px;color:#ffe08a}',
'.cg-rg-res .cg-btn{width:100%}',
'.cg-story{text-align:left}.cg-st-hd{text-align:center;position:relative}',
'.cg-st-rw{position:absolute;right:0;top:0;font-size:11px;font-weight:900;padding:3px 8px;border-radius:999px;background:rgba(255,214,120,.18);color:#ffe7a3}',
'.cg-st-body{min-height:118px;margin:6px 0 14px}',
'.cg-say{display:flex;gap:10px;align-items:flex-start}',
'.cg-say .who{flex:none;display:flex;flex-direction:column;align-items:center;gap:2px;width:62px}',
'.cg-say .who i{font-style:normal;font-size:40px;line-height:1;width:56px;height:56px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:color-mix(in srgb,var(--c) 22%,transparent);border:2px solid var(--c)}',
'.cg-say .who b{font-size:10.5px;color:var(--c);white-space:nowrap}',
'.cg-say p{flex:1;margin:0;padding:11px 12px;border-radius:4px 16px 16px 16px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.1);font-size:13.5px;line-height:1.6;color:#eef2f7;min-height:62px}',
'.cg-unl{display:flex;flex-direction:column;align-items:center;gap:5px;text-align:center}',
'.cg-unl small{margin-top:6px}.cg-unl b{font-size:15px;padding:6px 12px;border-radius:12px;background:rgba(127,240,200,.1);border:1px solid rgba(127,240,200,.35);color:#bff7e2}.cg-unl em{font-style:normal;font-size:12.5px;color:rgba(238,242,247,.8)}',
'.cg-co input{width:100%;margin:6px 0 10px;padding:12px;border-radius:13px;border:1px solid rgba(255,214,120,.4);background:rgba(0,0,0,.35);color:#fff;font-size:16px;font-weight:800;text-align:center;-webkit-user-select:text;user-select:text}',
'.cg-logos{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-bottom:12px}',
'.cg-logos button{appearance:none;height:42px;border-radius:12px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.05);font-size:22px}',
'.cg-logos button.on{border-color:#ffd54a;background:rgba(255,214,120,.18)}',
'.cg-rb.co{border-color:rgba(255,214,120,.5);background:linear-gradient(135deg,rgba(255,214,120,.14),rgba(255,255,255,.03))}',
'.cg-career{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;padding-bottom:2px}.cg-career::-webkit-scrollbar{display:none}',
'.cg-career span{flex:none;display:flex;flex-direction:column;align-items:center;gap:3px;width:62px;padding:7px 2px;border-radius:12px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.07);opacity:.55}',
'.cg-career span b{width:22px;height:22px;line-height:22px;border-radius:50%;background:rgba(255,255,255,.08);font-size:11px;text-align:center}',
'.cg-career span i{font-style:normal;font-size:10px;text-align:center;line-height:1.25}',
'.cg-career span.done{opacity:.8}.cg-career span.done b{background:#4fd1a5;color:#08130e}',
'.cg-career span.now{opacity:1;border-color:#ffd54a;background:rgba(255,214,120,.12)}.cg-career span.now b{background:#ffd54a;color:#1a1204}',
'.cg-set{text-align:center}.cg-set h3{margin-bottom:12px}',
'.cg-sw,.cg-rng{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 4px;font-size:14px;font-weight:800;border-bottom:1px solid rgba(255,255,255,.07)}',
'.cg-sw input{position:absolute;opacity:0;width:1px;height:1px}',
'.cg-sw i{position:relative;width:48px;height:28px;border-radius:999px;background:rgba(255,255,255,.15);transition:background .2s;flex:none}',
'.cg-sw i::after{content:"";position:absolute;left:3px;top:3px;width:22px;height:22px;border-radius:50%;background:#fff;transition:transform .2s}',
'.cg-sw input:checked+i{background:#4fd1a5}.cg-sw input:checked+i::after{transform:translateX(20px)}',
'.cg-rng input{flex:1;max-width:170px;accent-color:#ffd54a}',
'.cg-set p{margin-top:12px}',
'.cg-coach{position:fixed;left:0;right:0;margin:0 auto;bottom:calc(env(safe-area-inset-bottom,0px) + 14px);z-index:60;width:calc(100% - 24px);max-width:520px;display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:18px;background:rgba(18,24,40,.95);border:1px solid rgba(255,143,195,.5);box-shadow:0 14px 40px rgba(0,0,0,.55);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}',
'.cg-coach[hidden]{display:none}.cg-coach .who{font-size:30px;flex:none}',
'.cg-coach p{flex:1;margin:0;font-size:13px;font-weight:800;line-height:1.45}.cg-coach p small{display:block;font-size:10.5px;color:#ff8fc3;font-weight:850}',
'.cg-coach button{appearance:none;flex:none;border:0;background:transparent;color:rgba(238,242,247,.55);font-size:11px;font-weight:800;padding:6px}',
'.cg-coach.pop{animation:cgPop .4s}',
'.cg-hl{position:relative;z-index:7;animation:cgHl 1.1s ease-in-out infinite;border-radius:14px}',
'@keyframes cgHl{50%{box-shadow:0 0 0 4px rgba(255,143,195,.75),0 0 24px rgba(255,143,195,.6)}}',
'.cg-up{text-align:left;padding:10px 12px;border-radius:14px;background:rgba(255,255,255,.05)}',
'.cg-in-sky{position:absolute;inset:0;background-image:radial-gradient(1.5px 1.5px at 20% 30%,#fff,transparent),radial-gradient(1px 1px at 60% 20%,#fff,transparent),radial-gradient(1.5px 1.5px at 80% 50%,#fff,transparent),radial-gradient(1px 1px at 35% 60%,#fff,transparent),radial-gradient(1px 1px at 90% 15%,#fff,transparent);opacity:.7}',
'@media (prefers-reduced-motion:reduce){.cg-deco>div,.cg-chip.hot,.cg-goal.ready,.cg-hl,.cg-ev,.cg-box.gold::before,.cg-box.vip::before{animation:none}}',
'.cg-attb{position:relative}',
'#cgAttDot{position:absolute;top:3px;right:3px;width:9px;height:9px;border-radius:50%;background:#ff4d4f;box-shadow:0 0 0 2px #121620;animation:cgDotP 1.6s ease-in-out infinite}',
'@keyframes cgDotP{50%{transform:scale(1.25)}}',
'.cg-attm-hd small{display:block;font-size:12px;font-weight:800;opacity:.65}',
'.cg-attb-grid{display:flex;flex-direction:column;gap:5px;margin:10px 0 8px}',
'.cg-attw{display:grid;grid-template-columns:30px repeat(7,minmax(0,1fr));gap:4px;align-items:center}',
'.cg-attw .wl{font-size:10px;font-weight:900;opacity:.55;text-align:left;white-space:nowrap}',
'.cg-attc{position:relative;aspect-ratio:1/1;min-width:0;border-radius:10px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.09);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;overflow:visible}',
'.cg-attc b{font-size:9px;font-weight:800;opacity:.55;line-height:1}',
'.cg-attc i{font-style:normal;font-size:15px;line-height:1}',
'.cg-attc.big{background:rgba(255,207,74,.12);border-color:rgba(255,207,74,.38)}',
'.cg-attc.last{background:linear-gradient(135deg,rgba(255,207,74,.32),rgba(255,120,80,.26));border-color:#ffcf4a}',
'.cg-attc.got{background:rgba(70,220,150,.15);border-color:rgba(70,220,150,.42)}',
'.cg-attc.got i{font-size:12px}',
'.cg-attc.now{border-color:#ffcf4a;box-shadow:0 0 0 2px rgba(255,207,74,.55);animation:cgAttP 1.1s ease-in-out infinite;z-index:1}',
'@keyframes cgAttP{50%{box-shadow:0 0 0 5px rgba(255,207,74,.12);transform:scale(1.07)}}',
'.cg-stamp{position:absolute;left:50%;top:50%;margin:-9px 0 0 -16px;width:32px;text-align:center;font-style:normal;font-size:10px;font-weight:900;color:#ff5a5a;border:2px solid #ff5a5a;border-radius:6px;padding:1px 0;background:rgba(18,20,30,.75);transform:rotate(-12deg);pointer-events:none}',
'.cg-attm p{font-size:13px;line-height:1.55;margin:4px 0 12px}',
'.cg-attm p em{display:block;margin-top:6px;font-size:11.5px;font-style:normal;opacity:.7}',
'.cg-attgot{color:#ffcf4a;font-size:15px}',
'@media (prefers-reduced-motion:reduce){.cg-attc.now,#cgAttDot{animation:none}}',
'.cg-man{position:absolute;left:64%;bottom:20px;width:46px;height:76px;z-index:1;pointer-events:none;transform-origin:50% 100%;--u:#7d8590;--h:transparent;--t:transparent}',
'.cg-man .mn-b{position:absolute;inset:0;transform-origin:50% 100%;animation:cgMnBob 1.1s ease-in-out infinite}',
'@keyframes cgMnBob{50%{transform:translateY(-2px) scaleY(1.02)}}',
'.cg-man i{position:absolute;display:block;font-style:normal}',
'.cg-man .mn-sh{left:4px;right:4px;bottom:-3px;height:7px;border-radius:50%;background:rgba(0,0,0,.35);filter:blur(1px)}',
'.cg-man .mn-lg{bottom:0;width:9px;height:20px;border-radius:4px 4px 5px 5px;background:#2b2f3a;transform-origin:50% 2px;box-shadow:inset 0 -5px 0 #14161c}',
'.cg-man .mn-lg.l{left:13px}.cg-man .mn-lg.r{left:24px}',
'.cg-man .mn-bd{left:7px;bottom:17px;width:32px;height:29px;border-radius:12px 12px 7px 7px;background:var(--u);box-shadow:inset 0 -6px 0 rgba(0,0,0,.18),inset 0 3px 0 rgba(255,255,255,.18)}',
'.cg-man .mn-tie{display:none;left:13px;top:2px;width:6px;height:18px;background:var(--t);clip-path:polygon(20% 0,80% 0,65% 20%,100% 85%,50% 100%,0 85%,35% 20%)}',
'.cg-man.tie .mn-tie{display:block}',
'.cg-man .mn-ar{bottom:22px;width:8px;height:23px;border-radius:5px;background:var(--u);filter:brightness(.82);transform-origin:50% 3px}',
'.cg-man .mn-ar::after{content:"";position:absolute;left:0;bottom:-3px;width:8px;height:8px;border-radius:50%;background:#f4c8a0}',
'.cg-man .mn-ar.l{left:1px;transform:rotate(8deg)}.cg-man .mn-ar.r{left:37px;transform:rotate(-8deg)}',
'.cg-man .mn-hh{left:10px;bottom:44px;width:26px;height:26px;border-radius:50%;background:#f4c8a0;box-shadow:inset -3px -3px 0 rgba(0,0,0,.08)}',
'.cg-man .mn-ey{top:11px;left:7px;width:3px;height:4px;border-radius:2px;background:#2a2a2a;box-shadow:9px 0 0 #2a2a2a}',
'.cg-man .mn-hh::after{content:"";position:absolute;left:9px;top:17px;width:8px;height:3px;border-radius:0 0 6px 6px;border:2px solid #b5574b;border-top:0}',
'.cg-man .mn-cap{display:none;left:-2px;top:-3px;width:30px;height:12px;border-radius:14px 14px 3px 3px;background:var(--h)}',
'.cg-man .mn-cap::after{content:"";position:absolute;right:-7px;bottom:0;width:12px;height:4px;border-radius:3px;background:var(--h);filter:brightness(.8)}',
'.cg-man.cap .mn-cap{display:block}',
'.cg-man:not(.cap) .mn-hh::before{content:"";position:absolute;left:1px;top:-2px;width:24px;height:10px;border-radius:12px 12px 4px 4px;background:#3a2a20}',
'.cg-man .mn-ac{font-size:14px;line-height:1}',
'.cg-man .mn-ac[data-a="top"]{top:-15px;left:5px}',
'.cg-man .mn-ac[data-a="eye"]{top:5px;left:2px;font-size:20px}',
'.cg-man .mn-ac[data-a="head"]{top:-6px;left:2px;font-size:22px}',
'.cg-man .mn-ac[data-a="chest"]{top:31px;left:3px;font-size:10px}',
'.cg-man.sp .mn-hh{box-shadow:0 0 0 5px rgba(190,230,255,.45),0 0 14px rgba(120,200,255,.8)}',
'.cg-man.mn-tap .mn-b{animation:cgMnTap .18s ease-out}',
'@keyframes cgMnTap{40%{transform:scaleY(.9) scaleX(1.06)}}',
'.cg-man.mn-spin{animation:cgMnSpin .8s ease-out}',
'@keyframes cgMnSpin{50%{transform:scale(1.4) rotate(180deg)}}',
'.cg-prop{position:absolute;font-style:normal;font-size:22px;line-height:1;pointer-events:none;z-index:4;transform-origin:50% 50%;margin:-11px 0 0 -11px;filter:drop-shadow(0 2px 3px rgba(0,0,0,.4))}',
'.cg-prop.pr-m{font-size:16px;margin:-8px 0 0 -8px}',
'.cg-prop.pr-c{font-size:30px;margin:-15px 0 0 -15px}',
'.cg-prop.pr-t{font-size:12px;font-weight:900;color:#fff;margin:0;white-space:nowrap;text-shadow:0 1px 3px rgba(0,0,0,.8)}',
'.cg-prop.pr-flash{width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:50%;background:#fff}',
'.cg-prop.pr-scan::after{content:"";position:absolute;left:18px;top:8px;width:26px;height:2px;background:#ff3b3b;box-shadow:0 0 6px #ff3b3b}',
'.cg-prop.css{animation:cgPropF .6s ease-out forwards}',
'@keyframes cgPropF{from{opacity:1}to{opacity:0;transform:translateY(-16px)}}',
'.cg-say{position:absolute;margin:0;transform-origin:50% 100%;translate:-50% -100%;white-space:nowrap;font-size:11.5px;font-weight:850;color:#1b1f2a;background:#fff;padding:5px 9px;border-radius:12px;box-shadow:0 4px 12px rgba(0,0,0,.35);z-index:5;filter:none}',
'.cg-say::after{content:"";position:absolute;left:50%;bottom:-5px;margin-left:-5px;border:5px solid transparent;border-bottom:0;border-top-color:#fff}',
'.cg-say.sm{font-size:10.5px;padding:4px 8px}',
'.cg-fever{position:absolute;left:50%;top:34px;transform:translateX(-50%);z-index:3;display:none;font-size:20px;font-weight:950;letter-spacing:3px;color:#fff3b0;text-shadow:0 0 10px #ff9a2a,0 0 22px #ff5a1f,0 2px 0 #b8400f;pointer-events:none;font-style:italic}',
'.cg-scene.peak .cg-fever{display:block;animation:cgFev .5s ease-in-out infinite alternate}',
'@keyframes cgFev{from{transform:translateX(-50%) scale(1)}to{transform:translateX(-50%) scale(1.12)}}',
'.cg-scene.peak::after{content:"";position:absolute;inset:0;z-index:0;pointer-events:none;background:repeating-linear-gradient(100deg,rgba(255,255,255,0) 0 46px,rgba(255,236,170,.22) 46px 49px),radial-gradient(90% 70% at 50% 45%,rgba(255,190,60,.28),rgba(255,90,30,.12) 60%,rgba(0,0,0,0) 80%);background-size:200px 100%,100% 100%;animation:cgSpd .22s linear infinite;mix-blend-mode:screen}',
'@keyframes cgSpd{to{background-position:-200px 0,0 0}}',
'.cg-scene.peak{box-shadow:0 0 0 2px rgba(255,190,60,.8),0 0 30px rgba(255,140,40,.55)}',
'.cg-scene.peak .cg-man .mn-b{animation:cgMnRun .22s ease-in-out infinite}',
'@keyframes cgMnRun{50%{transform:translateY(-4px) rotate(-6deg)}}',
'.cg-scene.peak .cg-man .mn-lg.l{animation:cgLegA .22s linear infinite alternate}',
'.cg-scene.peak .cg-man .mn-lg.r{animation:cgLegB .22s linear infinite alternate}',
'@keyframes cgLegA{from{transform:rotate(30deg)}to{transform:rotate(-30deg)}}',
'@keyframes cgLegB{from{transform:rotate(-30deg)}to{transform:rotate(30deg)}}',
/* 피크 때 필터는 매 프레임 다시 그려져서 연타하면 멈췄어요. 가벼운 빛 원으로 바꿨어요 */
'.cg.imm>.cg-bar,.cg-ban{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}',
'.cg-ban{background:rgba(10,12,20,.9)}',
/* 기사 몸 테두리(겹친 그림자 4개)와 상자 그림자가 누를 때마다 다시 그려져 끊겼어요. 부위별 테두리와 글자 그림자로 바꿨어요 */
'.cg-box,.cg-box-in,.cg-man .mn-b,.cg-man .mn-ar,.cg-man .mn-sh,.cg-man .mn-cap::after{filter:none!important}',
'.cg-box-in::before{content:"";position:absolute;left:10%;right:10%;bottom:-.1em;height:.16em;border-radius:50%;background:radial-gradient(ellipse at center,rgba(0,0,0,.45) 0,rgba(0,0,0,.22) 50%,rgba(0,0,0,0) 72%);z-index:-1}',
'.cg-box.gold .cg-box-in::after,.cg-box.vip .cg-box-in::after{content:"";position:absolute;left:-12%;right:-12%;top:-12%;bottom:-12%;border-radius:50%;background:radial-gradient(circle,rgba(255,215,90,.75) 0,rgba(255,210,80,.3) 45%,rgba(255,210,80,0) 70%);z-index:-1}',
'.cg-box.vip .cg-box-in::after{background:radial-gradient(circle,rgba(140,225,255,.75) 0,rgba(120,220,255,.3) 45%,rgba(120,220,255,0) 70%)}',
'.cg.imm .cg-ft{text-shadow:0 2px 0 #6a3600,1px 0 0 #6a3600,-1px 0 0 #6a3600,0 -1px 0 #6a3600,0 4px 0 rgba(0,0,0,.25)}',
'.cg-ft{text-shadow:0 2px 0 rgba(0,0,0,.55),1px 0 0 rgba(0,0,0,.4),-1px 0 0 rgba(0,0,0,.4)}',
'.cg-prop{text-shadow:0 1px 0 rgba(0,0,0,.6)}',
'.cg-man .mn-lg{box-shadow:inset 0 -5px 0 #14161c,0 0 0 1.4px #2b1d16}',
'.cg-man .mn-bd{box-shadow:inset 0 -6px 0 rgba(0,0,0,.18),inset 0 3px 0 rgba(255,255,255,.18),0 0 0 1.4px #2b1d16}',
'.cg-man .mn-ar{background:#555;background:color-mix(in srgb,var(--u) 82%,#000);box-shadow:0 0 0 1.4px #2b1d16}',
'.cg-man .mn-ar::after{box-shadow:0 0 0 1.4px #2b1d16}',
'.cg-man .mn-hh{box-shadow:inset -3px -3px 0 rgba(0,0,0,.08),0 0 0 1.4px #2b1d16}',
'.cg-man.sp .mn-hh{box-shadow:0 0 0 1.4px #2b1d16,0 0 0 5px rgba(190,230,255,.45),0 0 14px rgba(120,200,255,.8)}',
'.cg-man .mn-sh{background:radial-gradient(ellipse at center,rgba(0,0,0,.38) 0,rgba(0,0,0,.25) 50%,rgba(0,0,0,0) 72%)}',
'.cg-man .mn-cap::after{background:#444;background:color-mix(in srgb,var(--h) 80%,#000)}',

/* 움직이는 이모지의 필터 그림자도 매 프레임 다시 그려져요. 같은 모양의 글자 그림자로 바꿨어요 */
'.lv,.lv-gold,.cg-deco i,.cg-town .tw,.cg-sky .sk-sun,.cg-sky .sk-cl,.cg-veh{filter:none!important}',
'.lv{text-shadow:0 6px 10px rgba(0,0,0,.45)}',
'.lv-gold{text-shadow:0 0 10px #ffd54a,0 0 22px rgba(255,180,40,.8)}',
'.cg-scene[data-tod="night"] .cg-town .tw{opacity:.85}',
'.cg-sky .sk-sun::before{content:"";position:absolute;left:50%;top:50%;width:190%;height:190%;margin:-95% 0 0 -95%;border-radius:50%;background:radial-gradient(circle,rgba(255,225,130,.8) 0,rgba(255,220,120,.35) 40%,rgba(255,220,120,0) 70%);z-index:-1}',
'.cg-scene[data-tod="dusk"] .sk-sun::before{background:radial-gradient(circle,rgba(255,130,60,.9) 0,rgba(255,110,50,.4) 40%,rgba(255,110,50,0) 70%)}',
'.cg-scene[data-tod="dawn"] .sk-sun::before{background:radial-gradient(circle,rgba(255,200,180,.85) 0,rgba(255,190,170,.38) 40%,rgba(255,190,170,0) 70%)}',
'.cg-flash{position:absolute;inset:0;z-index:7;pointer-events:none;font-style:normal}',
'.dk-coin{filter:none!important;text-shadow:0 2px 0 rgba(0,0,0,.35)}',
'.cg-veh::after{content:"";position:absolute;left:12%;right:12%;bottom:-5px;height:10px;border-radius:50%;background:radial-gradient(ellipse at center,rgba(0,0,0,.42) 0,rgba(0,0,0,.2) 50%,rgba(0,0,0,0) 72%);z-index:-1}',
'.cg.imm{-webkit-touch-callout:none}',
'.cg-scene.peak .cg-man::after{content:"🔥";position:absolute;left:8px;bottom:-12px;font-size:22px;animation:cgFlame .2s linear infinite alternate}',
'.cg-scene.peak .cg-box::before{content:"";position:absolute;left:50%;top:50%;width:150%;height:150%;margin:-75% 0 0 -75%;border-radius:50%;background:radial-gradient(circle,rgba(255,190,60,.75) 0,rgba(255,110,40,.35) 45%,rgba(255,80,30,0) 70%);z-index:-1;pointer-events:none}',
'.cg-scene.peak .cg-box::after{content:"🔥";position:absolute;left:50%;bottom:-20px;font-size:34px;margin-left:-17px;animation:cgFlame .25s linear infinite alternate;z-index:-1}',
'@keyframes cgFlame{from{transform:scale(1) translateY(0)}to{transform:scale(1.2,1.35) translateY(-3px)}}',
'@media (prefers-reduced-motion:reduce){.cg-man .mn-b,.cg-scene.peak::after,.cg-scene.peak .cg-fever,.cg-scene.peak .cg-man .mn-lg,.cg-scene.peak .cg-man::after,.cg-scene.peak .cg-box::after{animation:none}}'
].join('\n');

function html(){
  return '<div class="cg" id="cgRoot">'+
    '<div class="cg-bar"><button type="button" class="cg-ibtn" data-cg="exit" aria-label="게임 나가기">✕</button>'+
      '<div class="cg-money"><b class="mv" id="cgMoney">0원</b>'+
      '<div class="cg-rates"><span>초당 <b id="cgCps">0원</b></span><span>터치 <b id="cgTapV">1원</b></span></div></div>'+
      '<div class="cg-pills"><span title="별점">⭐<b id="cgStar">0</b></span><span title="명성">🏅<b id="cgFame">0</b></span><span title="선물상자">🎁<b id="cgBoxN">0</b></span></div>'+
      '<button type="button" class="cg-ibtn cg-attb" data-cg="attopen" aria-label="출석체크">📅<i id="cgAttDot" hidden></i></button>'+
      '<button type="button" class="cg-ibtn" data-cg="set" aria-label="소리 설정">'+((SND.sfx||SND.bgm)?'⚙️':'🔇')+'</button></div>'+
    '<div class="cg-hud" id="cgHud"><button type="button" class="hd-rk cg-goal-card" id="cgGoal" data-cg="goal"><span class="vic" id="cgVehTop" hidden></span><span class="rk"><b id="cgRank">수습 기사</b><i class="goal-text"></i><u><s class="goal-fill"></s></u></span><span class="cg-zone" id="cgZone"></span></button>'+
      '<div class="cg-activities" id="cgActivities" hidden><button type="button" class="cg-sp" id="cgSpecial" data-cg="spopen" hidden></button>'+
      '<button type="button" class="cg-pet-open" id="cgPetOpen" data-cg="petopen" hidden></button></div>'+
      '<div class="cg-dispatch-row"><button type="button" class="cg-legacy-hud" id="cgLegacy" data-cg="legacy"><b>🌅 전설 운송장</b><small>조건과 보상 보기</small></button><button type="button" id="cgDispatch" data-cg="rtopen" aria-haspopup="dialog">배차판</button></div>'+
      '<div class="cg-buffs" id="cgBuffs"></div></div>'+
    '<div class="cg-scene" id="cgScene" data-sc="0" role="button" tabindex="0" aria-label="택배 상자를 눌러 배송하기">'+
      lvSky()+'<div class="cg-stars"></div><div class="cg-city"></div><div class="cg-deco" id="cgDeco"></div><div class="cg-town" id="cgTown" aria-hidden="true"></div><div class="cg-road"><i></i></div>'+lvLayers()+
      '<span class="cg-camp-sign" id="cgCampSign" hidden>◆ 0번 노선 개통</span><span class="cg-legacy-place" id="cgLegacyPlace" aria-hidden="true"></span><div class="cg-veh" id="cgVeh"><span class="cg-veh-in">🚶</span></div><div class="cg-team-scene" id="cgTeamStage" aria-hidden="true" hidden></div>'+manHTML()+'<div class="cg-fever">FEVER</div>'+
      lvTop()+
      '<div class="cg-combo" id="cgCombo" hidden></div>'+
      '<div class="cg-pctag" id="cgPcTag"></div>'+
      '<div class="cg-box" id="cgBox"><span class="cg-box-in">📦</span></div>'+
      '<div class="cg-pcb"><i id="cgPcBar"></i></div>'+
    '<div class="cg-rush" id="cgRushWrap"><i id="cgRushBar"></i><span id="cgRushTx">피크 게이지 0%</span></div>'+
      '<div class="cg-hint" id="cgHint">상자를 톡톡 눌러 배송해요 · 연타하면 콤보!</div>'+
      '<div class="cg-fx" id="cgFx"></div><div class="cg-pet-sprite" id="cgPetSprite" aria-hidden="true" hidden></div><div class="cg-summon" id="cgSummon" aria-hidden="true" hidden></div>'+
      '<button type="button" class="cg-call" id="cgCall" data-cg="call" hidden>📞<b>급한 콜!</b></button>'+
      '<button type="button" class="cg-ev" id="cgEv" data-cg="ev" hidden></button>'+
      '<div class="cg-ban" id="cgBan" hidden></div>'+dkSkHTML()+
    '</div>'+
    '<button type="button" id="cgFieldLaunch" class="fd-launch cs-launch" data-cg="csopen" aria-haspopup="dialog">🎲 카지노</button>'+
    '<div class="cg-tabs" id="cgTabs" role="tablist" aria-label="성장 메뉴"></div>'+
    '<div class="cg-shbg" id="cgShBg" data-cg="shclose" hidden></div>'+
    '<div class="cg-sheet" id="cgSheet" hidden><div class="cg-sh-hd"><i class="hd"></i><b id="cgShT"></b><button type="button" class="cg-ibtn" data-cg="shclose" aria-label="닫기">✕</button></div><div class="cg-sh-bd" id="cgShBd">'+
    '<div class="cg-quick" id="cgQuick" aria-label="분류 러시 및 바로가기" hidden></div><div class="cg-ms" id="cgMs"></div>'+
    '<div class="cg-qty" id="cgQty"><button type="button" class="cg-q on" data-q="1">×1</button><button type="button" class="cg-q" data-q="10">×10</button><button type="button" class="cg-q" data-q="100">×100</button><button type="button" class="cg-q" data-q="max">MAX</button></div>'+
    '<div class="cg-list" id="cgList"></div>'+
    '<p class="cg-note">게임 정산금·별점·명성·투자는 이 게임 안에서만 쓰는 점수예요. 퀵플렉스 EXP나 실제 돈과는 관계없어요.</p>'+
    '</div></div>'+
    '<div class="cg-coach" id="cgCoach" hidden></div>'+
    '<div class="cg-modal" id="cgModal" hidden><div class="cg-mbox" id="cgModalBox"></div></div>'+
    '<div class="cg-rg" id="cgRg" hidden></div>'+
    '<div class="cg-intro" id="cgIntro" hidden></div>'+
  '</div>';
}

function bind(){
  var sc=$('#cgScene');
  ROOT.addEventListener('pointerdown',function(){ auUnlock(); },true);
  sc.addEventListener('pointerdown',function(e){
    if(e.target&&e.target.closest&&e.target.closest('.cg-call,.cg-ev,.lv,.dk-sk,.dk-map,.dk-look')) return;
    if(e.pointerType==='mouse'&&e.button!==0) return;
    var r=sc.getBoundingClientRect();
    doTap(e.clientX-r.left,e.clientY-r.top,false); dkCoin(e.clientX-r.left,e.clientY-r.top,1);
    var h=$('#cgHint'); if(h&&S.st.taps>30&&!h.hidden){ h.hidden=true; }
  });
  var lst=$('#cgList');
  lst.addEventListener('pointerdown',function(){ T.hold=Date.now()+1500; });
  lst.addEventListener('pointerup',function(){ T.hold=Date.now()+250; });
  lst.addEventListener('pointercancel',function(){ T.hold=0; });
  dkHoldBind();
  sc.addEventListener('keydown',function(e){ if(e.key===' '||e.key==='Enter'){ e.preventDefault(); doTap(null,null,false); } });
  var onIn=function(e){ var t=e.target; if(t&&t.getAttribute&&t.getAttribute('data-set')) onSet(t); };
  ROOT.addEventListener('input',onIn); ROOT.addEventListener('change',onIn);
  ROOT.addEventListener('keydown',function(e){ if(e.target&&e.target.id==='cgCoIn'&&e.key==='Enter'){ e.preventDefault(); coSave(); } });
  ROOT.addEventListener('click',function(e){
    var t=e.target&&e.target.closest?e.target.closest('[data-cg],[data-tab],[data-q]'):null;
    if(!t||!ROOT.contains(t)) return;
    if(t.hasAttribute('data-tab')){ var tb=t.getAttribute('data-tab'); if(T.sheet==='tab'&&T.tab===tb) sheetClose(); else { setTab(tb); if(T.tab===tb) sheetOpen('tab'); } return; }
    if(t.hasAttribute('data-q')&&!t.hasAttribute('data-cg')){ var q=t.getAttribute('data-q'); setQty(q==='max'?'max':parseInt(q,10)); sClick(); return; }
    var a=t.getAttribute('data-cg'), i=t.getAttribute('data-i');
    if(t.getAttribute('aria-disabled')==='true'&&a!=='rb'){ mo(t,{x:[0,-5,5,-3,0]},{duration:0.3}); sBad(); return; }
    var ok=true;
    if(a==='eq') ok=buyEq(parseInt(i,10),T.qty);
    else if(a==='hp') ok=buyHp(parseInt(i,10),T.qty);
    else if(a==='veh') ok=buyVeh();
    else if(a==='perk') ok=buyPerk(i);
    else if(a==='home') ok=buyHome();
    else if(a==='bd') ok=buyBd(parseInt(i,10));
    else if(a==='rent') ok=collectRent();
    else if(a==='qbuy') ok=quickBuy();
    else if(a==='sk') ok=dkUse(i,t);
    else if(a==='ivb') ok=fundBuy(i,parseFloat(t.getAttribute('data-f'))||0.25);
    else if(a==='ivs') ok=fundSell(i);
    else if(a==='buybox'){ if(S.star>=15){ S.star-=15; S.box+=1; afterBuy('🎁 선물상자 +1 · 동료 탭에서 열어요'); renderTabs(); } else ok=false; }
    else if(a==='call') takeCall();
    else if(a==='ev') openEv();
    else if(a==='evc') chooseEv(i,t);
    else if(a==='rush'){ if(rushLeft()>0){ toast('다음 분류 러시까지 '+hms(rushLeft()/1000)); ok=false; } else startRush(); }
    else if(a==='lane') rgPick(parseInt(i,10),t);
    else if(a==='rgquit'){ if(T.rg&&T.rg.on) rgEnd(); else rgClose(); }
    else if(a==='rgdone') rgClose();
    else if(a==='box') openBox();
    else if(a==='boxagain'){ closeModal(); openBox(); }
    else if(a==='gobox'){ setTab('card'); sheetOpen('tab'); }
    else if(a==='goinv'){ setTab('asset'); sheetOpen('tab'); }
    else if(a==='goal'){ var g=t.getAttribute('data-go'); if(g){ setTab(g); if(T.tab===g) sheetOpen('tab'); } }
    else if(a==='legacy'||a.slice(0,2)==='lg') ok=legacyAct(a,Number(i));
    else if(a.slice(0,2)==='cs') ok=csAct(a,i);
    else if(a.slice(0,3)==='pet') ok=petAct(a,Number(i));
    else if(a==='spopen') ok=spOpen();
    else if(a==='spstart') ok=spStart(Number(i),t.getAttribute('data-mode'));
    else if(a==='shclose') sheetClose();
    else if(a==='sheet'){ if(T.sheet===t.getAttribute('data-k')) sheetClose(); else sheetOpen(t.getAttribute('data-k')); }
    else if(a==='tutskip'){ S.tut=COACH.length; save(); clearHl(); var co=$('#cgCoach'); if(co) co.hidden=true; renderTabs(); toast('수습 교육을 건너뛰었어요'); }
    else if(a==='tutbox'){ closeModal(); setTab('card'); openBox(); }
    else if(a==='stnext') stNext();
    else if(a==='cmnext') cmNext();
    else if(a==='cmall') cmNext(true);
    else if(a==='cmplay') cmPlay(t.getAttribute('data-i'));
    else if(a.slice(0,2)==='al') ok=alAct(a,i);
    else if(a.slice(0,2)==='rt') ok=rtAct(a,i);
    else if(a.slice(0,2)==='cp') ok=cpAct(a,i);
    else if(a==='znmap') znMap();
    else if(a==='look') lkOpen();
    else if(a.slice(0,2)==='lk') ok=lkAct(a,t);
    else if(a.slice(0,2)==='tm') ok=tmAct(a,t);
    else if(a==='znmapx'){ var zm=$('#cgZnMap'); if(zm) zm.remove(); }
    else if(a==='zngo') znGo(t.getAttribute('data-k'));
    else if(a==='znact') znAct(t);
    else if(a==='stskip'){ var s=T.st; if(s){ if(s.i<s.lines.length){ clearInterval(s.typing); s.typing=0; s.i=s.lines.length; stRender(); } else stEnd(); } }
    else if(a==='co') companyModal();
    else if(a==='logo'){ T.logoPick=i; $$('.cg-logos button').forEach(function(b){ b.classList.toggle('on',b.getAttribute('data-i')===i); }); sClick(); }
    else if(a==='cosave') coSave();
    else if(a==='exit'){ exitGame(); return; }
    else if(a==='set') settingsModal();
    else if(a==='close'){ sClick(); closeModal(); }
    else if(a==='away'){ if(S.awayReceipt&&S.awayReceipt.at===T.awayShown){ S.awayReceipt=null; save(); } T.awayNotice=false; T.awayShown=0; queueAwayReceipt(); closeModal(); }
    else if(a==='att') attClaim(t);
    else if(a==='attopen') attendModal();
    else if(a==='attdone'){ closeModal(); paintAll(); }
    else if(a==='ms'){ var m=S.day&&S.day.ms[parseInt(i,10)]; if(m&&m.p>=m.goal&&!m.c){ m.c=1; S.star+=2; sWin(); save(); touch(true); paintMs(); paintTop(true); toast('⭐ 별점 +2'); } }
    else if(a==='msb'){ if(S.day&&!S.day.bonus&&S.day.ms.every(function(x){ return x.c; })){ S.day.bonus=1; S.star+=3; S.box+=1; sLevel(); save(); touch(true); paintMs(); paintTop(true); renderTabs(); banner('<b>🎁 오늘 미션 완료!</b><i>⭐ +3 · 선물상자 +1</i>','ach',1800); } }
    else if(a==='rb'){ if(canRebirth()) confirmRebirth(); else toast('마지막 승진(우주 물류 대표) 뒤에 새 출발이 열려요'); }
    else if(a==='rbgo') rebirth();
    else if(a==='introgo'){ auUnlock(); if(T.introEnd) T.introEnd(); }
    if(ok===false){ mo(t,{x:[0,-5,5,-3,0]},{duration:0.3}); sBad(); }
    else if(t.classList.contains('cg-buy')) mo(t,{scale:[0.9,1.06,1]},{type:'spring',stiffness:700,damping:18});
  });
}

function mount(sec,api){
  API=api||{};
  if(!document.getElementById('cgStyle')){ var st=document.createElement('style'); st.id='cgStyle'; st.textContent=CSS+'\n'+CSS2+'\n'+LV_CSS+'\n'+DK_CSS+'\n'+AR_CSS+'\n'+AR_CSS2+'\n'+CREW_CSS+'\n'+TOWN_CSS+'\n'+CM_CSS+'\n'+CB_CSS+'\n'+ZN_CSS+'\n'+ZN_CSS2+'\n'+PL_CSS+'\n'+LOV_CSS+'\n'+MO_CSS+'\n'+FM_CSS+'\n'+TP_CSS+'\n'+LK_CSS+'\n'+TM_CSS+'\n'+SP_CSS+'\n'+(PET_CSS+'\n'+PET_WALK_CSS)+'\n'+TEAM_STAGE_CSS+'\n'+LEGACY_CSS+'\n'+CG_LAYOUT_CSS+'\n'+RT_CSS+RT_DETAIL_CSS+CAMP_CSS+'\n'+AL_CSS+'\n'+FD_CSS+'\n'+CS_CSS+'\n'+CS_FX_CSS+'\n'+CS_BACC_CSS+CS_DETAIL_CSS+CS_SUMMON_CSS+'\n.cg .cs-summon-stat{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:2px 6px;padding:4px 6px;margin:2px 0 4px;border-left:2px solid var(--summon);border-radius:3px;background:#171524;color:#f6edff;font-size:10px}.cg .cs-summon-stat strong{font-size:12px;color:var(--summon);white-space:nowrap}'; document.head.appendChild(st); }
  sec.innerHTML=html();
  ROOT=sec.querySelector('#cgRoot');
  S=load(); T.rank=careerOf(S.st.earnAll);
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
  S=load(); T.rank=careerOf(S.st.earnAll);
  setImm(true);
  if(!T.pc) newParcel(false);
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
  try{ cpClose(false); alClose(); rtClose(); znClose(true); var zm=$('#cgZnMap'); if(zm) zm.remove(); }catch(e){}
  if(T.rg){ clearInterval(T.rg.iv); T.rg=null; var rg=$('#cgRg'); if(rg){ rg.hidden=true; rg.innerHTML=''; } }
  if(T.st){ clearInterval(T.st.typing); T.st=null; }
  hideEv(); T.ev=null;
  stop();
  closeModalNow();
  clearHl(); var co=$('#cgCoach'); if(co) co.hidden=true; T.coachKey='';
  try{ if(S){ save(); if(API.rank) API.rank(); } }catch(e){}
  setImm(false);
  touch(true);
}
function closeSheetNow(){ var s=$('#cgSheet'), b=$('#cgShBg'); if(s) s.hidden=true; if(b) b.hidden=true; T.sheet=null; }
function closeModalNow(){ csPause(); closeSheetNow(); var m=$('#cgModal'); if(m) m.hidden=true; T.modalOpen=false; T.modalQ=[]; T.storyQ=false; T.awayNotice=false; T.awayShown=0; }
function flush(){ if(S&&T.mounted){ if(T.on) S.seen=Date.now(); save(); } }
function reload(){
  if(!T.mounted) return;
  S=load(); T.rank=careerOf(S.st.earnAll); calc();
  if(T.entered){ paintAll(); if($('#cgRoute'))rtDraw(); if($('#cgCampaign'))cpDraw(); }
}
window.QFCourier={mount:mount,enter:enter,leave:leave,flush:flush,reload:reload,_t:{S:function(){ return S; },T:T,calc:calc,fmt:fmt,costN:costN,maxN:maxN,EQUIP:EQUIP,HELP:HELP,VEH:VEH,CAREER:CAREER,norm:norm,cm:function(k,i){ if(k==='s') storyModal(i); else cmOpen(k,i); },cardB:cardB,has:has,lv:function(k){ var B=lvBounds(); if(B&&LV_EVS[k]) LV_EVS[k](B); },wx:function(w){ T.wx=w==='clear'?'rain':'clear'; T.wxNext=0; var o=Math.random; Math.random=function(){ return w==='rain'?0.9:(w==='snow'?0.6:0.1); }; try{ lvWeather(Date.now(),false); }finally{ Math.random=o; } },tod:function(t){ T.todF=t||null; },ev:function(){ spawnEv(); openEv(); },evc:function(k){ var b=document.querySelector('#cgModalBox [data-cg="evc"][data-i="'+(k||'b')+'"]'); if(b) b.click(); },box:function(){ S.box=(S.box||0)+1; openBox(); }}};
})();
