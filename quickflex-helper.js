/* 퀵플렉스 도우미 캐릭터 · 채팅 (v2026.12.12-18)
   - quickflex.html 이 첫 화면을 다 그린 뒤 한가할 때 이 파일을 불러와요 (첫 화면 속도에 영향 없음)
   - 오른쪽 아래 동그란 택배상자 캐릭터 → 누르면 채팅창. 자주 묻는 질문 버튼 + 직접 입력
   - 답은 이 파일 안에 준비해 둔 안내(+ 앱의 '어플 사용방법' 내용)로 만들어요. 돈 안 들고, 인터넷 없이도 돼요
   - 캐릭터 움직임(깜빡임·웃음·갸웃)은 Anime.js, 채팅창·버튼 움직임은 Motion. 둘 다 앱이 이미 쓰는 것을 같이 써요
   - 기록 내용은 어디에도 보내지 않아요. 이 기기에 저장하는 건 도우미 설정(알림 켜기/끄기 등)뿐이에요

   나중에 진짜 AI를 붙이려면:
     window.qfHelper.setBackend(function(q, ctx, local){ return Promise<{text, acts?}|null> })
   q = 질문, ctx = {tab, info}, local = 준비된 안내로 찾은 답 (sure=true면 백엔드를 부르지 않아요).
   백엔드가 null을 주거나 실패·지연(8초)되면 준비된 안내로 답해요. */
(function(){
  'use strict';
  if(window.__qfHelperBooted) return;
  window.__qfHelperBooted=1;
  var API=window.qfHelperApi;
  if(!API) return;
  var VER=String(API.ver||'');
  var LS_KEY='quickflex.helper.v1';
  var doc=document, body=doc.body;

  /* ---------------- 설정 (이 기기에만) ---------------- */
  var S={nudge:true,intro:0,opened:0,nudgeDay:''};
  try{ var o=JSON.parse(localStorage.getItem(LS_KEY)||'{}')||{}; for(var k in S) if(o[k]!==undefined) S[k]=o[k]; }catch(e){}
  function saveS(){ try{ localStorage.setItem(LS_KEY,JSON.stringify(S)); }catch(e){} }

  /* ---------------- 작은 도우미 함수 ---------------- */
  function $(sel,root){ return (root||doc).querySelector(sel); }
  function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function norm(s){ return String(s||'').toLowerCase().replace(/[^0-9a-z가-힣ㄱ-ㅎㅏ-ㅣ]/g,''); }
  function el(tag,cls,html){ var e=doc.createElement(tag); if(cls) e.className=cls; if(html!=null) e.innerHTML=html; return e; }
  function reduced(){ try{ return !!API.reduced(); }catch(e){ return false; } }
  function info(){ try{ return API.info()||{}; }catch(e){ return {}; } }
  function tab(){ try{ return API.tab()||'home'; }catch(e){ return 'home'; } }
  function dayDiff(a,b){ /* 'YYYY-MM-DD' 두 날짜 사이 일 수 */
    var pa=String(a).split('-'), pb=String(b).split('-');
    var da=new Date(+pa[0],+pa[1]-1,+pa[2]), db=new Date(+pb[0],+pb[1]-1,+pb[2]);
    return Math.round((db-da)/86400000);
  }

  /* ---------------- 움직임 라이브러리 (앱과 같은 것을 같이 씀) ---------------- */
  var LIB={anime:null,motion:null};
  function libs(){
    var p; try{ p=API.libs(); }catch(e){ p=null; }
    return Promise.resolve(p).then(function(L){ if(L){ LIB.anime=L.anime||null; LIB.motion=L.motion||null; } return LIB; },function(){ return LIB; });
  }
  function M(){ return (!reduced()&&LIB.motion)?LIB.motion:null; }
  function A(){ return (!reduced()&&LIB.anime)?LIB.anime:null; }
  function done(ctl,ms){
    return new Promise(function(res){
      var fin=false; function end(){ if(!fin){ fin=true; res(); } }
      try{ var p=ctl&&(ctl.finished||(typeof ctl.then==='function'?ctl:null)); if(p) Promise.resolve(p).then(end,end); else end(); }catch(e){ end(); }
      setTimeout(end,ms||600);
    });
  }
  function mo(elm,kf,opt){ var m=M(); if(!m||!elm) return null; try{ return m.animate(elm,kf,opt); }catch(e){ return null; } }

  /* ---------------- 캐릭터 (택배상자) ---------------- */
  var chSeq=0;
  function charSvg(){
    var id='qfhG'+(++chSeq);
    return '<svg class="qfh-ch" viewBox="0 0 64 64" aria-hidden="true" focusable="false">'+
      '<defs><linearGradient id="'+id+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e7b06f"/><stop offset="1" stop-color="#c98a47"/></linearGradient></defs>'+
      '<g class="qfh-body">'+
        '<rect x="9" y="17" width="46" height="38" rx="8" fill="url(#'+id+')"/>'+
        '<rect x="6.5" y="11" width="51" height="12.5" rx="5" fill="#d99a56"/>'+
        '<path d="M9 26.5h46" stroke="#9c6430" stroke-opacity=".28" stroke-width="1.4"/>'+
        '<rect x="28.5" y="11" width="7" height="16" rx="1.5" fill="#f7dcae" fill-opacity=".92"/>'+
        '<rect x="42" y="46" width="8.5" height="5" rx="1.2" fill="#fff" fill-opacity=".72"/>'+
        '<ellipse cx="17.5" cy="43" rx="3.2" ry="1.9" fill="#ff8a73" fill-opacity=".55"/>'+
        '<ellipse cx="46.5" cy="43" rx="3.2" ry="1.9" fill="#ff8a73" fill-opacity=".55"/>'+
        '<g class="qfh-eye"><ellipse cx="24" cy="36.5" rx="3.5" ry="4.3" fill="#2a1a0e"/><circle class="qfh-pup" cx="25.3" cy="34.8" r="1.25" fill="#fff"/></g>'+
        '<g class="qfh-eye"><ellipse cx="40" cy="36.5" rx="3.5" ry="4.3" fill="#2a1a0e"/><circle class="qfh-pup" cx="41.3" cy="34.8" r="1.25" fill="#fff"/></g>'+
        '<path class="qfh-happy" d="M20.3 37.6q3.7-4.8 7.4 0M36.3 37.6q3.7-4.8 7.4 0" stroke="#2a1a0e" stroke-width="2.4" stroke-linecap="round" fill="none"/>'+
        '<path class="qfh-mouth" d="M28.6 43.4q3.4 2.9 6.8 0" stroke="#2a1a0e" stroke-width="2.2" stroke-linecap="round" fill="none"/>'+
        '<path class="qfh-smile" d="M26.6 42.4Q32 50.4 37.4 42.4Z" fill="#3a1f12"/>'+
      '</g></svg>';
  }
  var chars=[]; /* {svg, blinkT} */
  function addChar(host){
    host.innerHTML=charSvg();
    var c={svg:host.querySelector('svg'),blinkT:0};
    chars.push(c);
    if(!A()) c.svg.classList.add('css-blink');
    return c;
  }
  function blink(c){
    var a=A(); if(!a||!c.svg.isConnected) return;
    if(c.svg.classList.contains('is-happy')) return;
    try{ a.animate(c.svg.querySelectorAll('.qfh-eye'),{scaleY:[1,.1,1],duration:230,ease:'inOutQuad'}); }catch(e){}
  }
  function blinkLoop(c){
    clearTimeout(c.blinkT);
    c.blinkT=setTimeout(function(){
      if(!doc.hidden&&c.svg.getBoundingClientRect().width>0){ blink(c); if(Math.random()<.22) setTimeout(function(){ blink(c); },300); }
      blinkLoop(c);
    },2400+Math.random()*3800);
  }
  function happy(c){
    if(!c) return;
    var s=c.svg; s.classList.add('is-happy');
    var a=A();
    if(a){ try{ a.animate(s.querySelector('.qfh-body'),{scale:[1,1.13,.97,1],translateY:[0,-3,0],duration:620,ease:'outQuad'}); }catch(e){} }
    clearTimeout(c.hT); c.hT=setTimeout(function(){ s.classList.remove('is-happy'); },1500);
  }
  function think(c,on){
    if(!c) return;
    var s=c.svg, g=s.querySelector('.qfh-body');
    s.classList.toggle('is-think',!!on);
    if(c.tilt){ try{ c.tilt.pause(); }catch(e){} c.tilt=null; }
    s.classList.remove('css-think');
    if(!on){ if(A()){ try{ A().animate(g,{rotate:0,duration:260,ease:'outQuad'}); }catch(e){} } else g.style.transform=''; return; }
    var a=A();
    if(a){ try{ c.tilt=a.animate(g,{rotate:[0,-11,7,-4,0],duration:1250,ease:'inOutSine',loop:true}); }catch(e){ c.tilt=null; } }
    else if(!reduced()) s.classList.add('css-think');
  }
  function hop(c){
    var a=A(); if(!a||!c) return;
    try{ a.animate(c.svg.querySelector('.qfh-body'),{translateY:[0,-6,0,-2,0],rotate:[0,-6,4,0],duration:760,ease:'outQuad'}); }catch(e){}
  }

  /* ---------------- 답변 자료 (v2026.12.12-18 · 분류별) ----------------
     c: 분류 (CATS), q: 질문, kw: 알아듣는 말(비슷한 말·줄임말·자주 틀리는 말까지)
     g: 앱 '어플 사용방법' 항목 id → 그 단계·팁·바로가기를 그대로 써요 (say/st/tip/acts를 주면 그걸 먼저 써요)
     acts: [버튼 글자, 동작 키] · 동작 키: 앱 사용방법 바로가기(today, preset, backup …) + home, more, yest, guide:id, lg:구역(chat·board·notice·yc·jb), privacy, theme */
  var CATS=[
    ['start','🚀','처음 · 설정'],
    ['daily','📦','매일 입력'],
    ['money','💰','수입 · 세금'],
    ['car','🚗','차량'],
    ['safe','💾','백업 · 계정'],
    ['talk','💬','채팅 · 용차 · 구인'],
    ['fun','🎮','게임 · 운세'],
    ['help','🔧','앱 사용']
  ];
  var CAT_OF_GUIDE={start:'start',daily:'daily',money:'money',car:'car',safe:'safe',fun:'fun',help:'help'};
  var FAQ=[
    /* ===== 🚀 처음 · 설정 ===== */
    {id:'setup',c:'start',cover:['setup'],q:'처음엔 뭐부터 해요?',kw:['처음','시작','뭐부터','첫사용','초보','처음사용','어떻게써','어떻게쓰','사용법','쓰는법','사용방법','시작하는법','입문','가입하고'],
      say:'처음엔 이 세 가지만 하면 돼요.',
      st:['<b>홈 화면에 추가</b>: 아이콘 하나로 앱처럼 열려요','<b>단가 · 정산 기간 맞추기</b>: 더보기 → 정산 설정','<b>오늘 건수 입력</b>: 홈 달력에서 날짜를 눌러요'],
      acts:[['단가 설정','preset'],['정산 기간','period'],['사용방법 전체','guide:']]},
    {id:'install',c:'start',q:'홈 화면에 앱처럼 꺼내기',kw:['홈화면','설치','앱처럼','아이콘','바탕화면','앱으로','다운','다운로드','앱설치','앱스토어','플레이스토어','깔기','깔아','어플설치'],g:'home',
      tip:'앱스토어에 따로 올라가 있지 않아요. 홈 화면에 추가하면 앱처럼 써요.'},
    {id:'free',c:'start',q:'돈 내야 해요?',kw:['무료','무료인','유료','돈들어','공짜','돈내','요금','결제','구독','비용들','돈드','가격얼마'],
      say:'아니요, 퀵플렉스 안에는 <b>돈을 내는 기능이 없어요</b>. 가입하지 않아도 정산·백업·채팅을 다 쓸 수 있어요.',
      tip:'게임의 EXP·당첨금은 앱 안 점수예요. 실제 돈이 아니에요.'},
    {id:'preset',c:'start',q:'단가는 어디서 바꿔요?',kw:['단가','프리셋','건당','단가변경','단가수정','단가바꾸','가격','건당얼마','일반단가','프레시백단가','반품단가','단가추가'],
      say:'더보기 → 정산 설정 → <b>단가 프리셋 관리</b>에서 바꿔요.',
      st:['일반·프레시백·반품처럼 단가별로 이름과 금액을 넣어요','단가를 바꿔도 <b>이미 넣은 날짜 금액은 그대로</b>예요','지난 날짜까지 바꾸려면 아래 <b>지난 날짜 단가 한꺼번에 고치기</b>를 봐 주세요'],
      acts:[['단가 설정 열기','preset']]},
    {id:'bulk',c:'start',q:'지난 날짜 단가까지 바꾸고 싶어요',kw:['일괄','한꺼번에','지난날짜','소급','단가인상','단가올랐','단가내렸','옛날단가','예전단가','기간단가','전부바꾸'],g:'bulk'},
    {id:'period',c:'start',q:'정산 기간은 어떻게 맞춰요?',kw:['정산기간','정산일','마감일','입금일','26일','25일','기간설정','말일','정산주기','월급날','언제들어','정산날'],
      say:'더보기 → 정산 설정 → <b>정산 기간 설정</b>에서 회사 정산일에 맞춰요.',
      st:['시작일 · 마감일(예: 26일~25일)과 돈 들어오는 날(말일 · 같은 달도 가능)을 골라요','홈 숫자와 예상 급여가 이 기간으로 계산돼요'],
      acts:[['정산 기간 열기','period']]},
    {id:'calview',c:'start',q:'달력을 1일~말일로 보고 싶어요',kw:['1일부터','말일까지','달력보기','달력바꾸','달력방식','한달단위','월단위','정산기간보기'],
      say:'달력 위 <b>정산 기간 ↔ 1일~말일</b> 버튼을 누르면 달력 보는 방식이 바뀌어요.',
      tip:'보는 방식만 바뀌고 기록은 그대로예요.',acts:[['홈으로','home']]},
    {id:'goal',c:'start',q:'목표 금액은 어떻게 정해요?',kw:['목표','목표금액','월목표','목표바꾸','하루몇개','페이스','남은근무일','하루목표'],g:'pay'},
    {id:'quickbtn',c:'start',q:'빠른 버튼 숫자를 바꾸고 싶어요',kw:['빠른버튼','+10','+50','버튼값','버튼숫자','플러스버튼','숫자버튼'],
      say:'날짜 칸의 일반 배송 줄 아래 <b>빠른 버튼 값 바꾸기</b>에서 내 습관에 맞게 바꿔요.',acts:[['오늘 칸 열기','today']]},
    {id:'deftime',c:'start',q:'기본 근무시간 정하기',kw:['기본근무','기본시간','매일같은시간','근무시간기본','고정근무'],
      say:'더보기 → 정산 설정 → <b>기본 근무시간</b>에서 정해요. 매일 같은 시간이면 한 번만 정해 두면 돼요.',acts:[['더보기 열기','more']]},

    /* ===== 📦 매일 입력 ===== */
    {id:'input',c:'daily',q:'정산 입력은 어떻게 해요?',kw:['정산입력','입력','건수','배송기록','기록하','넣어','넣는','넣지','적어','적는','프레시백','반품','오늘기록','몇건','배송입력','물량입력','저장안','저장어떻게'],
      say:'홈 달력에서 <b>날짜를 누르면</b> 입력 칸이 열려요. 폰으로 앱을 열면 <b>오늘 칸</b>이 바로 열리고요.',g:'input'},
    {id:'yestcopy',c:'daily',q:'어제랑 똑같이 넣고 싶어요',kw:['어제기록','어제랑','어제처럼','똑같이','복사','가져오기','어제거','같은구성'],
      say:'날짜 칸의 <b>⚡ 어제 기록 가져오기</b>를 누르면 어제와 같은 구성이 한 번에 들어가요. 숫자만 조금 고치면 끝이에요.',acts:[['오늘 칸 열기','today']]},
    {id:'past',c:'daily',q:'지난 날짜를 넣고 싶어요',kw:['지난주','지난날짜','지난날','지난달','예전날짜','밀린','빠뜨린','깜빡','전날','며칠전','과거','옛날기록'],
      say:'홈 달력에서 그 <b>날짜를 누르면</b> 같은 입력 칸이 열려요. 지난달은 맨 위 <b>‹</b> 화살표로 넘어가요.',acts:[['어제 칸 열기','yest'],['홈으로','home']]},
    {id:'delday',c:'daily',q:'잘못 넣은 기록 고치기',kw:['잘못','수정','고치','틀렸','잘못넣','지우기','빼기','취소','되돌리','실수'],
      say:'달력에서 그 <b>날짜를 눌러</b> 같은 칸에서 고치면 돼요.',
      st:['건수는 숫자를 바꾸거나 빠른 버튼으로 맞추고, 단가 줄은 옆의 지우기로 빼요','근무시간·메모도 <b>지우기</b>로 비워요','✕로 닫으면 바로 저장돼요'],
      acts:[['오늘 칸 열기','today']]},
    {id:'work',c:'daily',cover:['work'],q:'근무시간은 어떻게 넣어요?',kw:['근무시간','출근','퇴근','업무시작','업무종료','타이머','몇시간','일한시간','시간입력','스톱워치','새벽배송','자정'],
      say:'두 가지 방법이 있어요.',
      st:['홈의 <b>▶ 업무 시작</b>을 출근할 때, <b>■ 업무 종료</b>를 퇴근할 때 누르면 그날 근무시간이 자동으로 들어가요','자정을 넘겨 일했으면 어느 날짜에 넣을지 물어봐요','직접 넣으려면 날짜 칸의 <b>근무 시간</b>에서 6·8·10시간 버튼이나 <b>−/+</b>(30분씩)'],
      tip:'잘못 눌렀으면 <b>잘못 눌렀어요</b>로 취소해요.',acts:[['오늘 칸 열기','today'],['홈으로','work']]},
    {id:'expense',c:'daily',q:'그날 지출은 어떻게 넣어요?',kw:['지출','식비','톨비','통행료','밥값','경비','비용','간식','주차비','지출입력'],
      say:'날짜 칸에서 <b>＋ 지출 추가</b>를 눌러 식비·톨비 같은 그날 지출을 넣어요.',
      st:['넣은 지출은 홈의 <b>순수익</b>과 통계에서 빠져요','주유·정비는 <b>차량관리</b> 탭에 적으면 자동으로 들어가요'],acts:[['오늘 칸 열기','today']]},
    {id:'memo',c:'daily',q:'메모는 어디에 적어요?',kw:['메모','태그','대타','조기퇴근','적어둘','기록남기'],g:'memo'},
    {id:'house',c:'daily',q:'가구수는 뭐예요?',kw:['가구수','가구','세대수','집수'],
      say:'<b>🏠 가구수</b>는 몇 집에 배송했는지 남기는 기록용이에요. <b>돈 계산에는 안 들어가요</b>.',acts:[['오늘 칸 열기','today']]},
    {id:'rest',c:'daily',q:'휴무는 어떻게 표시해요?',kw:['휴무','쉬는날','쉰날','쉬어','휴일','고정휴무','연차','쉼','휴가','휴무지정'],g:'rest'},
    {id:'steps',c:'daily',cover:['steps'],q:'걸음수는 어떻게 넣어요?',kw:['걸음','걸음수','만보','만보기','건강앱','활동량','몇걸음','운동량'],
      say:'날짜 칸 근무시간 아래 <b>👟 걸음수</b>에 넣어요.',
      st:['숫자를 직접 넣어도 되고, 복사해 두고 <b>📋 붙여넣기</b>를 눌러도 돼요','아이폰은 <b>단축어</b>를 한 번 만들어 두면 퇴근 때 한 번 눌러 복사돼요','모인 걸음수는 <b>통계</b> 탭에서 합계 · 하루 평균 · 1건당 걸음으로 보여요'],
      acts:[['아이폰 사용설명서','steps'],['오늘 칸 열기','today']]},
    {id:'stepsios',c:'daily',q:'아이폰 걸음수 단축어 만들기',kw:['단축어','shortcuts','아이폰걸음','건강샘플','단축어만들'],
      say:'날짜 칸 걸음수 옆 <b>📖 아이폰 사용설명서</b>에 그림으로 순서대로 나와요.',
      st:['단축어 앱에서 <b>건강 샘플 찾기</b>: 유형 <b>걸음</b> · 시작 날짜 <b>오늘</b> · 그룹화 <b>일</b>','이름을 <b>퀵플렉스 걸음수</b>로 하고, 한 번 눌러 건강 데이터 <b>허용</b>','퇴근 뒤 단축어 누르기 → 퀵플렉스 날짜 칸에서 <b>📋 붙여넣기</b>'],
      tip:'어렵다면 건강 앱 숫자를 보고 직접 써도 똑같아요.',acts:[['사용설명서 보기','steps']]},
    {id:'stepsfix',c:'daily',q:'걸음수가 안 들어가요',kw:['걸음수0','0으로','0보','안올라','안 올라','걸음수가없','걸음0','걸음안','붙여넣기안','숫자가달라','걸음이상','걸음두배','복사된내용'],
      say:'이럴 때가 많아요.',
      st:['<b>복사된 내용에 걸음수가 없어요</b>가 뜨면: 퀵플렉스에 오기 전에 단축어를 먼저 눌러요','<b>0이거나 너무 적으면</b>: 아이폰 설정 → 건강 → 데이터 접근 및 기기 → 단축어에서 <b>걸음</b>을 켜요','<b>건강 앱과 다르면</b>: 단축어의 <b>그룹화 기준 · 일</b>을 빠뜨렸는지 봐요 (시계와 폰이 두 번 더해질 수 있어요)'],
      acts:[['사용설명서 보기','steps']]},
    {id:'stepsgal',c:'daily',q:'갤럭시는 걸음수 어떻게 넣어요?',kw:['갤럭시','삼성헬스','안드로이드','삼성','갤럭시걸음'],
      say:'갤럭시는 <b>삼성 헬스</b>에서 오늘 걸음 숫자를 보고 날짜 칸 <b>👟 걸음수</b>에 직접 써요.',
      tip:'걸음 숫자를 복사했다면 <b>📋 붙여넣기</b>도 돼요.',acts:[['오늘 칸 열기','today']]},
    {id:'insp',c:'daily',cover:['safety'],q:'일상점검은 어디서 해요?',kw:['일상점검','점검','운수종사자','차량점검','출발전','점검표','점검알림'],
      say:'더보기 → 기타 → <b>운수종사자 일상점검</b>에서 해요.',
      st:['항목을 확인하고 저장하면 달력에 점이 찍혀요 (초록=점검, 빨강=불량)','점검을 안 한 날은 홈에 알림 줄이 떠요. <b>✕</b>는 오늘만 숨기고, 완전히 끄려면 점검 화면에서 꺼요'],
      acts:[['일상점검 열기','insp']]},
    {id:'calc',c:'daily',q:'간이 손익 계산기',kw:['계산기','손익','계산해','얼마남','남는돈'],g:'calc'},

    /* ===== 💰 수입 · 세금 ===== */
    {id:'total',c:'money',cover:['pay'],q:'이번 달 합계는 어디서 봐요?',kw:['합계','이번달','총수입','얼마벌','번돈','벌었','수입','총액','총합','한달','월수입','지난달','이번달얼마'],
      say:'<b>홈 맨 위 큰 숫자</b>가 이번 정산 기간 총수입이에요.',
      st:['<b>총수입 · 순수익</b> 버튼으로 지출을 뺀 금액도 봐요','그 아래 <b>배송 · 근무일 · 일평균</b>이 나와요. 프레시백과 반품은 따로 세요','맨 위 <b>‹ ›</b> 화살표로 지난달도 봐요'],
      tip:'세금 뗀 <b>실수령액</b>은 <b>통계</b> 탭에서 봐요.',acts:[['홈으로','home'],['통계 탭 열기','stats']]},
    {id:'expect',c:'money',q:'이번 달 예상 급여는요?',kw:['예상급여','예상','얼마받','월급얼마','이번달예상','예상수입','급여예상'],
      say:'홈의 <b>💰 예상 급여</b>를 누르면 이번 정산 기간 예상 총수입이 떠요.',
      st:['지금까지 번 돈 + 일평균 × 남은 근무일로 계산해요','<b>남은 근무일</b>을 −/+로 내 일정에 맞추면 더 정확해요','휴무를 표시해 두면 남은 근무일이 자동으로 맞아요'],
      tip:'세금 떼기 전 금액이에요.',acts:[['홈으로','home']]},
    {id:'net',c:'money',cover:['stats'],q:'실수령액은 어떻게 봐요?',kw:['실수령','세금뗀','공제','33','3.3','떼고','세후','실제받는','손에쥐','통장에'],
      say:'아래 <b>통계</b> 탭에서 공제율을 고르면 보여요.',
      st:['공제율 <b>3.3% · 10% · 직접입력</b> 중에서 골라요','기간은 <b>1일 · 7일 · 30일 · 1년 · 전체</b>','<b>총수입 ↔ 순수익</b>으로 지출을 뺀 금액도 봐요'],
      acts:[['통계 탭 열기','stats']]},
    {id:'netvs',c:'money',q:'총수입이랑 순수익은 뭐가 달라요?',kw:['순수익','총수입차이','순이익','순수익뭐','지출뺀','남은돈'],
      say:'<b>총수입</b>은 배송으로 번 돈 전체, <b>순수익</b>은 거기서 그날 지출과 주유·정비비를 뺀 돈이에요.',
      tip:'둘 다 세금 떼기 전이에요. 세금은 통계 탭 공제율로 봐요.',acts:[['통계 탭 열기','stats']]},
    {id:'weekday',c:'money',q:'요일별로 얼마 버는지 봐요',kw:['요일','무슨요일','주말','평일','요일별'],
      say:'통계 탭의 <b>요일별 수입</b>에서 요일마다 하루 평균을 봐요. <b>수입 · 건수</b> 버튼으로 바꿔 볼 수 있어요.',acts:[['통계 탭 열기','stats']]},
    {id:'chart',c:'money',q:'통계 그래프 보는 법',kw:['그래프','차트','월별','추이','단가별','비중','통계보는'],
      say:'통계 탭에 <b>월별 추이 · 요일별 수입 · 단가별 비중 · 걸음수</b>가 차례로 있어요.',
      tip:'그래프의 점이나 막대를 누르면 그날 숫자가 자세히 나와요.',acts:[['통계 탭 열기','stats']]},
    {id:'hourly',c:'money',q:'시급은 어떻게 나와요?',kw:['시급','시급얼마','시간당','실질시급','시간당얼마'],
      say:'날짜 칸에 <b>근무시간</b>을 넣으면 그날 번 돈을 시간으로 나눈 <b>실질 시급</b>이 나와요.',
      tip:'근무시간을 안 넣은 날은 시급이 안 나와요.',acts:[['오늘 칸 열기','today']]},
    {id:'tax',c:'money',cover:['tax','refund'],q:'5월 세금 환급은 얼마예요?',kw:['종합소득세','종소세','5월','환급','환급금','돌려받','세금신고','홈택스','원천징수','경비율','장부','세금정리','세금'],g:'tax'},
    {id:'taxyear',c:'money',q:'1년 수입 정리표 받기',kw:['1년','연간','일년','작년','세무사','연말','1년정리','연간수입'],g:'tax'},
    {id:'csv',c:'money',q:'엑셀로 받고 싶어요',kw:['엑셀','csv','내보내','표로','파일로받','구글시트','스프레드'],
      say:'두 가지가 있어요.',
      st:['이번 달 기록: 홈 달력 아래 <b>CSV 복사</b> → 엑셀이나 구글 시트에 붙여넣기','1년 기록: 더보기 → 데이터 관리 → <b>세금 계산</b> → <b>CSV 파일 저장</b>','차량 운행일지는 차량관리 탭에서 <b>운행기록부 파일로 저장</b>'],
      acts:[['세금 계산 열기','tax']]},
    {id:'receipt',c:'money',q:'정산 영수증 만들기',kw:['정산영수증','영수증만들','이미지저장','공유하기','월말영수증'],g:'receipt'},
    {id:'cmp',c:'money',q:'쿠팡 정산서랑 금액이 안 맞아요',kw:['정산서','쿠팡','비교','누락','빠진','안맞','틀려','금액다름','덜들어','적게들어','정산서비교'],
      say:'더보기 → 기타 → <b>AI 정산서 비교</b>에서 쿠팡 정산서 숫자와 내 기록을 맞대 봐요.',
      st:['비교할 정산 기간을 고르고','정산서의 일반·프레시백·반품 건수와 세전·세후 총액을 넣거나, 정산서 글을 <b>📋 붙여넣기</b>하면 자동으로 읽어요','빠진 건수와 금액 차이가 나와요'],
      tip:'차이가 나면 <b>단가</b>와 <b>정산 기간</b>이 회사와 같은지 먼저 봐 주세요.',acts:[['정산서 비교 열기','cmp'],['단가 설정','preset']]},
    {id:'evd',c:'money',q:'영수증 사진 붙이기',kw:['영수증사진','사진','증빙','첨부','카메라','앨범','사진붙'],g:'evd'},

    /* ===== 🚗 차량 ===== */
    {id:'fuel',c:'car',q:'주유비는 어떻게 넣어요?',kw:['주유','기름','주유비','기름값','정비','수리','세차','차량지출','차량비','경유','휘발유','전기충전'],g:'fuel'},
    {id:'fueldup',c:'car',q:'주유비가 두 번 빠진 것 같아요',kw:['주유비두번','기름값두번','두번','중복','두번빠','이중','겹쳐','두번계산'],
      say:'차량관리 탭에 적은 주유·정비비는 <b>그날 지출에 자동으로</b> 들어가요. 날짜 칸 지출에도 같은 걸 적었다면 한쪽을 지워 주세요.',
      tip:'따로 보고 싶으면 더보기 → 정산 설정 → <b>주유·정비비를 지출에 넣기</b>를 <b>빼기</b>로 바꿔요.',acts:[['지출 포함 설정','carnet'],['차량관리 열기','car']]},
    {id:'carcare',c:'car',q:'엔진오일 교체 알림 받기',kw:['엔진오일','오일','타이어','소모품','교체','주행거리','계기판','브레이크','km','미션오일','필터'],g:'carcare'},
    {id:'carfe',c:'car',q:'연비는 어떻게 나와요?',kw:['연비','리터','km/l','kml','기름얼마','기름먹','연비계산'],g:'carfe'},
    {id:'cardate',c:'car',q:'보험 만기 알림 받기',kw:['보험만기','만기','정기검사','자동차세','검사일','갱신','차검사'],g:'cardate'},
    {id:'trip',c:'car',q:'운행일지 쓰는 법',kw:['운행일지','운행기록','업무용','출퇴근거리','운행기록부'],g:'trip'},
    {id:'safety',c:'car',q:'사고 났을 때 연락처',kw:['사고','긴급출동','견인','보험사','119','소장님','캠프','단축전화','배터리방전','펑크'],g:'safety'},

    /* ===== 💾 백업 · 계정 ===== */
    {id:'backup',c:'safe',cover:['backup','cloud'],q:'백업은 어떻게 해요?',kw:['백업','복원','날아','잃어','지워질','안전하게','보관','백업방법','데이터보관'],
      say:'기록을 지키는 방법은 세 가지예요. 하나만 해 둬도 든든해요.',
      st:['<b>로그인</b>: 계정에 자동 저장되고, 다른 폰과 날짜별로 합쳐져요','<b>백업 파일</b>: 더보기 → 데이터 관리 → <b>백업 파일 저장 · 복원</b> (아이폰은 <b>파일에 저장</b>)','<b>클라우드 백업 코드</b>: 로그인 없이 코드와 PIN으로 옮겨요'],
      tip:'영수증 사진은 <b>이 폰에만</b> 있어요. 세금 계산 화면의 <b>모아 보내기</b>로 따로 받아 두세요.',
      acts:[['백업 파일 열기','backup'],['로그인하기','login'],['백업 코드','cloud']]},
    {id:'newphone',c:'safe',q:'폰을 바꾸면 기록은요?',kw:['폰바꾸','폰바꿈','폰변경','기기변경','새폰','옮기','이사','기변','핸드폰바꾸','휴대폰바꾸','아이폰으로','갤럭시로'],
      say:'바꾸기 <b>전에</b> 하나만 해 두면 새 폰에서 그대로 이어서 써요.',
      st:['<b>가장 쉬움</b>: 옛 폰에서 로그인 → 새 폰에서 같은 계정으로 로그인','<b>로그인 없이</b>: 백업 파일 저장 → 새 폰에서 <b>파일 열기</b>로 복원','또는 클라우드 백업 코드 + PIN'],
      tip:'영수증 사진은 옮겨지지 않아요. 세금 계산 화면에서 <b>모아 보내기</b>로 먼저 저장해 두세요.',acts:[['로그인하기','login'],['백업 파일 열기','backup']]},
    {id:'login',c:'safe',cover:['login'],q:'로그인하면 뭐가 좋아요?',kw:['로그인','회원가입','가입','계정','동기화','두대','여러기기','로그인해야','꼭가입'],
      say:'로그인은 <b>선택</b>이에요. 안 해도 다 쓸 수 있고, 하면 기록이 계정에 저장돼서 다른 기기에서도 불러와요.',
      st:['더보기 맨 위 프로필 → <b>🔐 로그인 / 회원가입</b>','로그인하면 +500 EXP, 처음 가입하면 +5,000 EXP 축하 보너스','EXP 선물을 보내려면 로그인해야 해요'],
      acts:[['로그인하기','login']]},
    {id:'sync',c:'safe',q:'두 기기 기록은 어떻게 합쳐져요?',kw:['합쳐','병합','덮어','기기두개','태블릿','동기화안','동기화언제','같은날','충돌'],
      say:'로그인하면 이 기기 기록과 계정 기록이 <b>날짜별로 합쳐져요</b>. 지워지는 기록은 없어요.',
      st:['같은 날을 두 기기에서 고치면 <b>더 나중에 고친 쪽</b>이 남아요','앱을 다시 열거나 인터넷이 다시 연결되면 자동으로 맞춰요','처음 로그인할 때 계정에 기록이 있으면 <b>가져오기(병합)</b>나 <b>이 기기 기록 올리기</b>를 골라요'],
      acts:[['로그인하기','login']]},
    {id:'idlogin',c:'safe',q:'아이디로 가입해도 돼요?',kw:['아이디','이메일없','이메일로','아이디가입','quickflex.app','아이디뭐'],
      say:'돼요. 아이디로 가입하면 뒤에 <b>@quickflex.app</b>이 자동으로 붙어요. 이메일로 가입했다면 이메일 그대로 넣으면 돼요.',
      tip:'비밀번호 찾기 메일은 <b>이메일로 가입한 계정만</b> 받을 수 있어요. 아이디 가입이면 비밀번호를 꼭 따로 적어 두세요.',acts:[['로그인하기','login']]},
    {id:'pw',c:'safe',q:'비밀번호를 잊어버렸어요',kw:['비밀번호','비번','패스워드','잊어','까먹','분실','재설정','로그인안돼','로그인이안'],
      say:'로그인 화면의 <b>비밀번호 찾기 (재설정 메일 받기)</b>를 누르면 가입한 이메일로 재설정 메일이 가요.',
      st:['메일이 안 보이면 <b>스팸함</b>도 확인해요','아이디(@quickflex.app)로 가입한 계정은 메일을 받을 수 없어요. 이럴 땐 <b>공지·문의</b>로 관리자에게 남겨 주세요'],
      acts:[['로그인 화면','login'],['관리자에게 문의','lg:notice']]},
    {id:'logout',c:'safe',q:'로그아웃하면 기록이 지워져요?',kw:['로그아웃','탈퇴하면','로그아웃하면','계정나가'],
      say:'아니요. 로그아웃해도 기록은 <b>이 기기에 그대로</b> 있어요.',acts:[['더보기 열기','more']]},
    {id:'delacct',c:'safe',q:'회원 탈퇴는 어떻게 해요?',kw:['탈퇴','회원탈퇴','계정삭제','회원삭제','정보삭제','개인정보삭제'],
      say:'계정과 동기화 기록 삭제는 <b>공지·문의</b>에서 관리자에게 요청해 주세요. 요청하면 지체 없이 지워요.',
      tip:'이 폰의 기록까지 지우려면 더보기 → 데이터 관리 → <b>정산 기록 전체 삭제</b>예요.',acts:[['관리자에게 문의','lg:notice']]},
    {id:'cloud',c:'safe',q:'클라우드 백업 코드는 뭐예요?',kw:['클라우드','백업코드','코드','pin','핀번호'],g:'cloud'},
    {id:'offline',c:'safe',q:'인터넷 없이도 돼요?',kw:['오프라인','인터넷','데이터없','와이파이','지하','터널','안열','데이터안','신호'],g:'offline'},
    {id:'privacy',c:'safe',q:'내 기록은 어디에 저장돼요?',kw:['개인정보','어디저장','저장위치','보안','누가봐','서버','정보수집','안전해','유출','정산내역누가'],
      say:'정산 기록은 기본적으로 <b>이 폰에만</b> 저장되고, 서버로 보내지 않아요.',
      st:['로그인해 동기화를 고르면 그때만 내 계정에 저장돼요','영수증 사진은 로그인해도 이 폰에만 있어요','채팅을 쓰면 불량 이용자 차단용 정보(IP 앞 2자리 등)만 90일 보관해요'],
      acts:[['개인정보 처리방침','privacy']]},
    {id:'reset',c:'safe',q:'기록을 다 지우고 싶어요',kw:['전체삭제','초기화','리셋','다지우','처음부터','지우고싶','싹지우'],g:'reset'},

    /* ===== 💬 채팅 · 용차 · 구인 ===== */
    {id:'chat',c:'talk',cover:['chat'],q:'실시간 채팅은 어떻게 써요?',kw:['채팅','수다방','실시간','대화','톡','채팅방','말걸'],
      say:'아래 <b>실시간 채팅</b> 탭에서 동료들과 이야기해요. 로그인 없이 <b>닉네임</b>만 정하면 돼요.',
      st:['처음 들어갈 때 개인정보 수집·이용에 동의해요 (불량 이용자 차단용)','위쪽에서 <b>채팅 · 게시판 · 공지·문의 · 용차문의 · 구인공고</b>를 골라요','도배 방지로 글은 5초에 한 번씩 보낼 수 있어요'],
      acts:[['채팅 열기','lg:chat']]},
    {id:'nick',c:'talk',q:'닉네임은 어떻게 바꿔요?',kw:['닉네임','별명','이름바꾸','닉변','대화명','이름변경'],
      say:'실시간 채팅 위쪽 <b>닉네임</b>을 눌러 바꿔요. 로그인 없이 <b>1~12자</b>로 정해요.',acts:[['채팅 열기','lg:chat']]},
    {id:'cert',c:'talk',q:'퇴근인증은 뭐예요?',kw:['퇴근인증','인증','퇴근','오늘몇명'],
      say:'채팅이나 게시판에 글을 쓸 때 <b>🏁 퇴근인증</b>을 고르면 오늘 건수·시간 배지가 붙어요. <b>금액은 안 보여요</b>.',
      tip:'채팅 위에 오늘 몇 명이 퇴근 인증했는지 나와요.',acts:[['채팅 열기','lg:chat']]},
    {id:'vote',c:'talk',q:'오늘 물량 투표는 뭐예요?',kw:['물량','오늘물량','투표','많음','적음','보통'],
      say:'채팅 위 <b>오늘 물량</b>에서 🔥많음 · 📦보통 · 🍃적음 중 하나를 누르면 다른 기사님들 체감과 같이 보여요.',acts:[['채팅 열기','lg:chat']]},
    {id:'board',c:'talk',q:'게시판은 어떻게 써요?',kw:['게시판','글쓰기','꿀팁','질문글','자유글','댓글','게시글'],
      say:'실시간 채팅 탭 → <b>📋 게시판</b>에서 <b>+ 글쓰기</b>를 눌러요.',
      st:['종류는 <b>🏁 퇴근인증 · 💡 꿀팁 · ❓ 질문 · 💬 자유</b>','내 글은 내가 지울 수 있어요'],acts:[['게시판 열기','lg:board']]},
    {id:'report',c:'talk',q:'욕설 · 광고하는 사람 신고하기',kw:['신고','차단','욕설','광고글','사기','비방','도배','불쾌','이상한사람'],
      say:'그 글이나 메시지의 <b>신고</b>를 누르고 이유(욕설·비방, 도배·홍보, 사기·금전 요구, 기타)를 골라요. 다시 보기 싫으면 <b>차단</b>해요.',
      tip:'돈을 먼저 보내 달라는 글은 사기일 수 있어요. 바로 신고해 주세요.',acts:[['채팅 열기','lg:chat']]},
    {id:'unblock',c:'talk',q:'차단을 풀고 싶어요',kw:['차단해제','차단풀','차단취소','차단목록'],
      say:'실시간 채팅 탭 → <b>📢 공지·문의</b> 아래쪽 <b>내가 차단한 회원</b>에서 풀 수 있어요.',acts:[['공지·문의 열기','lg:notice']]},
    {id:'blocked',c:'talk',q:'글쓰기가 막혔어요',kw:['글쓰기제한','글이안써','막혔','못써','제한되','글쓰기안돼','전송안'],
      say:'<b>관리자에 의해 글쓰기가 제한되었어요</b>가 보이면 관리자가 막은 상태예요. 글은 계속 읽을 수 있어요.',
      st:['잘못 막힌 것 같으면 <b>공지·문의</b>로 남겨 주세요','<b>○초 뒤에 다시 보낼 수 있어요</b>는 도배 방지라 잠깐 기다리면 돼요'],acts:[['관리자에게 문의','lg:notice']]},
    {id:'inquiry',c:'talk',q:'건의하거나 오류를 알리고 싶어요',kw:['건의','오류','버그','문의','관리자','고쳐주','개선','요청','불편','에러','개발자'],
      say:'실시간 채팅 탭 → <b>📢 공지·문의</b>의 <b>관리자에게 문의</b>에서 보내요.',
      st:['카테고리: <b>💡 기능 건의 · 🐞 오류 신고 · 🚨 채팅 신고 · ✍️ 기타</b>','보낸 문의는 <b>📨 내 문의</b>에서 다시 볼 수 있어요'],acts:[['문의하러 가기','lg:notice']]},
    {id:'notice',c:'talk',q:'공지사항은 어디서 봐요?',kw:['공지','공지어디','공지사항','새소식','알림공지'],
      say:'실시간 채팅 탭 → <b>📢 공지·문의</b> 맨 위에 공지사항이 있어요. 새 공지가 있으면 점이 떠요.',acts:[['공지 보기','lg:notice']]},
    {id:'yongcha',c:'talk',q:'용차문의는 어떻게 해요?',kw:['용차','용차문의','대타구','대신뛰','대신해','구해요','할게요','대타','용차구','용차뛰'],
      say:'실시간 채팅 탭 → <b>🚚 용차문의</b>에서 <b>+ 용차 글</b>을 눌러요.',
      st:['<b>🙋 용차 구해요</b> 또는 <b>🚚 대신 뛸게요</b>를 골라요','날짜 · 지역 · 내용 · 연락 방법을 적어 등록','일이 끝나면 <b>마감</b>하거나 지워요'],
      tip:'연락 방법은 누구나 볼 수 있어요. 개인 전화번호보다 <b>오픈채팅</b>을 권해요.',acts:[['용차문의 열기','lg:yc']]},
    {id:'ycsafe',c:'talk',q:'용차 거래는 안전한가요?',kw:['용차안전','보증','믿어도','용차사기','거래안전','책임'],
      say:'용차 약속은 <b>당사자끼리</b> 확인해야 해요. 퀵플렉스는 용차 연결을 보증하지 않아요.',
      st:['만나기 전 날짜·구역·금액을 메시지로 남겨 두세요','고객 주소·전화번호는 글에 올리지 마세요','이상한 글은 <b>신고</b>해 주세요'],acts:[['용차문의 열기','lg:yc']]},
    {id:'bsearch',c:'talk',q:'용차·구인 글은 어떻게 찾아요?',kw:['검색','찾기','글찾','지역검색','날짜검색','차량검색','용차검색','구인검색','공고찾','필터'],
      say:'<b>용차문의</b>나 <b>구인공고</b> 위 <b>🔍 검색</b> 칸에 적으면 바로 걸러져요.',
      st:['띄어 쓰면 낱말이 <b>모두</b> 들어간 글만 보여요 (예: 강남 1톤)','아래 <b>빠른 찾기</b> 칩으로 날짜·지역·차량을 한 번에 골라요','찾은 낱말은 형광펜으로 보이고, 마지막 검색은 기억돼요'],acts:[['용차문의 열기','lg:yc'],['구인공고 열기','lg:jb']]},
    {id:'job',c:'talk',q:'구인공고는 어디서 봐요?',kw:['구인','구인공고','일자리','채용','모집','기사모집','알바','취업','구직','라우트구','자리있'],
      say:'실시간 채팅 탭 → <b>💼 택배기사 구인공고</b>에서 봐요.',
      st:['위 <b>🔍 검색</b> 칸에 지역·라우트·차량을 적으면 바로 걸러져요','<b>⏰ 마감 임박</b>으로 곧 마감되는 공고만 볼 수 있어요','공고를 누르면 지역·라우트·근무·급여·차량 조건과 연락 방법이 나와요'],
      tip:'공고는 이용자가 직접 쓴 글이에요. 업체·급여·조건은 계약 전에 꼭 직접 확인하세요.',acts:[['구인공고 열기','lg:jb']]},
    {id:'jobpost',c:'talk',q:'구인공고는 어떻게 올려요?',kw:['공고올리','공고쓰','구인올리','기사구해','사람구해','공고등록','구인글'],
      say:'구인공고 화면에서 <b>+ 공고 올리기</b>를 눌러요.',
      st:['제목 · 지역·캠프 · 근무 요일·시간 · 연락 방법을 적어요 (라우트·급여·차량 조건은 선택)','<b>모집 마감일</b>은 오늘부터 60일 안으로 골라요. 지나면 목록에서 자동으로 내려가요','내 공고는 <b>내 공고</b>에서 마감·삭제해요'],
      tip:'로그인해서 쓴 공고만 나중에 <b>수정</b>할 수 있어요.',acts:[['구인공고 열기','lg:jb']]},
    {id:'ad',c:'talk',q:'광고를 넣고 싶어요',kw:['광고','광고문의','광고하고','홍보','광고비','배너','우리가게','광고신청','광고자리'],
      say:'<b>용차문의</b>나 <b>구인공고</b> 위 배너의 <b>이 자리 광고 문의</b>를 누르면 문의 칸이 열려요. 원하는 내용을 남기면 관리자가 연락해요.',
      st:['배너가 꽉 차서 그 버튼이 안 보이면 <b>공지·문의</b>에서 <b>✍️ 기타</b>로 남겨요','배너는 두 곳에 따로 있고, 곳마다 최대 5개가 돌아가며 보여요. 조건과 기간은 관리자와 정해요'],acts:[['광고 문의하기','lg:notice']]},
    {id:'rank',c:'talk',q:'랭킹은 어디서 봐요?',kw:['랭킹','순위','1등','등수','순위표'],
      say:'실시간 채팅 위쪽 <b>🏆 랭킹</b>을 누르면 순위가 나와요. 미니게임 라운지에서는 게임별 순위도 봐요.',
      tip:'랭킹에서 닉네임을 누르면 EXP 선물을 보낼 수 있어요 (로그인한 사람끼리).',acts:[['채팅 열기','lg:chat']]},

    /* ===== 🎮 게임 · 운세 ===== */
    {id:'game',c:'fun',q:'미니게임은 어디 있어요?',kw:['게임','미니게임','놀거리','라운지','엔터','심심','놀이'],g:'game'},
    {id:'giftbox',c:'fun',q:'홈의 선물상자는 뭐예요?',kw:['선물상자','상자','리본','물음표','???'],
      say:'홈 위쪽 흔들리는 <b>선물상자</b>는 <b>미니게임 라운지</b> 입구예요. 누르면 열려요.',acts:[['미니게임 열기','game']]},
    {id:'lotto',c:'fun',q:'로또추첨은 어떻게 해요?',kw:['로또','번호','추첨','자동번호','행운번호','645','번호뽑기'],
      say:'미니게임 라운지 → <b>🎱 로또추첨</b>에서 번호를 뽑아요. 번호 뽑기는 <b>무료</b>예요.',
      st:['<b>자동 · 수동·반자동 · 운세 행운수</b> 중에서 골라요','EXP로 <b>이번 주 응모</b>를 하면 토요일 실제 당첨번호로 자동 채점돼요'],
      tip:'EXP로 하는 게임이에요. 실제 로또 구매가 아니에요.',acts:[['미니게임 열기','game']]},
    {id:'lottoexp',c:'fun',q:'로또 응모 · 당첨 EXP는요?',kw:['로또','응모','당첨','1게임','로또exp','당첨금','등수별','몇등'],
      say:'<b>1게임 1,000 EXP</b>로 이번 주 회차에 응모해요 (한 회차 최대 30게임).',
      st:['토요일 추첨 뒤 실제 당첨번호로 채점돼요','4등 50,000 · 5등 5,000 EXP는 고정, 1~3등은 실제 로또 규칙으로 계산해요'],acts:[['미니게임 열기','game']]},
    {id:'dawn',c:'fun',q:'두 번째 새벽은 어떤 게임이에요?',kw:['두번째새벽','새벽질주','회귀','1998','인생게임','주식게임','달리기게임'],g:'dawn'},
    {id:'courier',c:'fun',q:'택배기사 키우기는 뭐예요?',kw:['택배기사키우기','키우기','방치형','클리커','장비','직원','키우는게임','성장게임'],
      say:'미니게임 라운지의 <b>🚚 택배기사 키우기</b>는 터치로 배송하고, 장비·직원·차량을 사서 키우는 <b>방치형 게임</b>이에요.',
      st:['화면을 누를수록 정산금이 쌓이고, 직원을 뽑으면 자동으로 벌어요','게이지가 차면 <b>⚡ 피크 타임</b> (터치 ×5 · 자동 수익 ×2)','껐다 켜도 이어지고, 로그인하면 다른 기기와도 합쳐져요'],
      tip:'게임 정산금·별점·명성은 게임 안 점수예요. EXP나 실제 돈과 관계없어요.',acts:[['미니게임 열기','game']]},
    {id:'courieraway',c:'fun',q:'게임을 꺼 둔 동안에도 벌어요?',kw:['자리비움','꺼둔동안','방치수익','오프라인수익','꺼놔도','안해도'],
      say:'네. 택배기사 키우기를 다시 열면 <b>자리 비운 동안</b> 직원들이 번 돈을 받아요.',
      st:['처음엔 최대 <b>2시간</b>, 효율 <b>50%</b>까지 쌓여요','상점의 <b>🌙 야간 근무 · 🛌 숙면 보너스</b>로 늘릴 수 있어요'],acts:[['미니게임 열기','game']]},
    {id:'courierrb',c:'fun',q:'새 출발 · 명성은 뭐예요?',kw:['새출발','명성','환생','리셋게임','처음으로','프레스티지'],
      say:'<b>🌅 새 출발</b>을 하면 정산금·장비·직원·차량이 처음으로 돌아가는 대신 <b>명성</b>을 받아요.',
      st:['명성 1개마다 모든 수익이 영구히 <b>+5%</b>','별점 ⭐ +3도 받고, 별점·상점·업적은 그대로예요'],acts:[['미니게임 열기','game']]},
    {id:'level',c:'fun',q:'EXP · 레벨은 어떻게 올려요?',kw:['exp','레벨','경험치','등급','칭호','티어','레벨업','lv'],g:'level'},
    {id:'gift',c:'fun',q:'EXP 선물은 어떻게 보내요?',kw:['선물','exp선물','선물보내','exp주기','exp보내'],
      say:'미니게임 라운지 위 <b>🎁 EXP 선물</b>에서 보내요. 랭킹에서 닉네임을 눌러도 돼요.',
      st:['<b>로그인한 사람끼리</b>만 주고받아요','하루 50,000 EXP까지 보낼 수 있어요'],acts:[['미니게임 열기','game'],['로그인하기','login']]},
    {id:'fortune',c:'fun',q:'오늘의 운세는 어디서 봐요?',kw:['운세','오늘운세','띠','별자리','운','행운'],g:'fortune'},
    {id:'saju',c:'fun',q:'사주풀이는 어떻게 봐요?',kw:['사주','사주풀이','팔자','오행','재물운','궁합','일주'],g:'saju'},
    {id:'daewoon',c:'fun',q:'대운은 어떻게 봐요?',kw:['대운','10년운','십년','큰흐름','대운수'],
      say:'사주풀이 안 <b>🧭 대운</b>에서 10년마다 바뀌는 큰 흐름과 지금 대운을 봐요.',
      st:['대운은 <b>성별</b>에 따라 흐름이 달라서, 운세 생일 입력에서 성별을 넣어야 보여요','안 넣었으면 <b>성별 넣고 대운 보기</b>를 눌러요'],acts:[['사주풀이 보기','saju']]},
    {id:'music',c:'fun',q:'노래는 어떻게 켜요?',kw:['노래','음악','bgm','배경음악','소리','끄기','시끄러','셔플'],
      say:'화면 맨 위 <b>🎵</b>를 누르면 노래가 나오고, 한 번 더 누르면 꺼져요. 목록에서 곡을 고르거나 <b>셔플</b>로 바꿀 수 있어요.',acts:[['노래 켜기','music']]},

    /* ===== 🔧 앱 사용 ===== */
    {id:'update',c:'help',q:'새 버전은 어떻게 받아요?',kw:['업데이트','새버전','버전','최신'],g:'update'},
    {id:'updfix',c:'help',q:'업데이트 알림이 안 떠요',kw:['업데이트가안','업데이트안','업데이트실패','업데이트를못','알림안떠','새기능이안','안바뀌','예전화면','반영안','새로고침'],
      say:'앱을 <b>완전히 닫았다가</b> 다시 열면 새 버전을 확인해요.',
      st:['아이폰: 화면 아래에서 위로 쓸어 올려 퀵플렉스를 위로 밀어 닫기','다시 열고 잠깐 기다리면 위에 <b>새 버전이 나왔어요</b>가 떠요','업데이트해도 기록은 그대로예요'],acts:[]},
    {id:'font',c:'help',q:'글자를 크게 하고 싶어요',kw:['글자','글씨','크게','작아','안보여','노안','확대','글자크기'],g:'font'},
    {id:'theme',c:'help',q:'밝은 화면으로 바꾸고 싶어요',kw:['다크모드','라이트모드','밝게','어둡게','테마','검은화면','하얀화면','눈부셔','야간모드'],
      say:'화면 맨 위 <b>🌙 / ☀️</b> 버튼을 누르면 어두운 화면과 밝은 화면이 바뀌어요.',acts:[['지금 바꾸기','theme']]},
    {id:'weather',c:'help',q:'날씨 지역 바꾸기',kw:['날씨','기온','지역','동네','비와','눈와','날씨지역'],g:'weather'},
    {id:'guideall',c:'help',q:'모든 기능 안내를 보고 싶어요',kw:['전체안내','모든기능','기능목록','사용설명서','매뉴얼','도움말','설명서'],
      say:'더보기의 <b>어플 사용방법</b>에 모든 기능이 분류별로 모여 있어요. 검색도 돼요.',acts:[['사용방법 열기','guide:']]},
    {id:'helpernudge',c:'help',q:'도우미 알림 말풍선 끄기',kw:['말풍선','도우미알림','알림끄','잔소리','도우미끄','캐릭터끄'],
      say:'채팅창 위 <b>⚙</b> → <b>입력 알림 말풍선</b>을 끄면 돼요. 채팅창에 <b>알림 꺼줘</b>라고 적어도 꺼져요.',acts:[['지금 끄기','fn:nudgeOff']]},
    {id:'terms',c:'help',q:'이용약관은 어디서 봐요?',kw:['약관','이용약관','규칙','운영기준'],
      say:'더보기 맨 아래 <b>서비스 이용약관</b>에서 봐요. 개인정보 처리방침도 같은 곳에 있어요.',acts:[['더보기 열기','more'],['개인정보 처리방침','privacy']]}
  ];
  var FAQ_MAP={}; FAQ.forEach(function(f){ FAQ_MAP[f.id]=f; });

  /* 화면별 첫 인사와 추천 질문 */
  var TAB_CHIPS={
    home:['input','total','expect','work','backup'],
    stats:['net','netvs','weekday','tax','csv'],
    car:['fuel','carcare','carfe','cardate','trip'],
    more:['preset','period','backup','newphone','login'],
    lounge:['yongcha','job','chat','inquiry','ad']
  };
  var TAB_NAME={home:'홈',stats:'통계',car:'차량관리',lounge:'실시간 채팅',more:'더보기'};
  function greeting(t,inf){
    var g;
    if(t==='stats') g='<b>통계</b> 화면이네요. 위에서 기간을 고르고, 공제율을 고르면 세금 뗀 실수령액이 보여요. 궁금한 걸 눌러 보세요.';
    else if(t==='car') g='<b>차량관리</b> 화면이에요. 주유·정비를 적어 두면 그날 지출에 자동으로 들어가고, 교체할 때가 되면 알려 줘요.';
    else if(t==='more') g='<b>더보기</b>에는 단가·정산 기간 설정, 백업, 어플 사용방법이 모여 있어요. 무엇을 찾으세요?';
    else if(t==='lounge') g='<b>실시간 채팅</b>에서는 동료들과 이야기하고, <b>용차문의</b>와 <b>구인공고</b>도 올릴 수 있어요.';
    else if(!inf.days) g='안녕하세요! 저는 퀵플렉스 도우미예요 📦<br>처음이라면 <b>단가</b>와 <b>정산 기간</b>만 맞추면 바로 쓸 수 있어요.';
    else if(!inf.todayCount&&!inf.restToday) g='안녕하세요! 오늘 배송은 홈 달력에서 <b>오늘 날짜</b>를 눌러 넣으면 돼요. 무엇을 도와드릴까요?';
    else g='오늘도 고생 많으셨어요! 궁금한 걸 눌러 보거나 직접 물어보세요.';
    return g;
  }
  function chipsFor(t,inf){
    var c=(TAB_CHIPS[t]||TAB_CHIPS.home).slice();
    if(t==='home'&&!inf.days) c=['setup','input','install','backup','total'];
    return c;
  }

  /* ---------------- 답 찾기 (준비된 안내) ---------------- */
  var topicsCache=null;
  function topics(){
    if(topicsCache) return topicsCache;
    var t=[]; try{ t=API.topics()||[]; }catch(e){}
    var m={}; t.forEach(function(x){ if(x&&x.id) m[x.id]=x; });
    topicsCache={list:t,map:m};
    return topicsCache;
  }
  function strip(h){ return String(h||'').replace(/<[^>]+>/g,''); }
  /* 앱 안내 항목에 FAQ가 없으면 그것도 답으로 쓸 수 있게 */
  var entriesCache=null;
  function allEntries(){
    if(entriesCache) return entriesCache;
    var out=FAQ.slice(), used={};
    FAQ.forEach(function(f){ if(f.g) used[f.g]=1; (f.cover||[]).forEach(function(c){ used[c]=1; }); });
    topics().list.forEach(function(t){
      if(used[t.id]) return;
      out.push({id:'hg:'+t.id,c:CAT_OF_GUIDE[t.cat]||'help',q:strip(t.t),kw:String(t.kw||'').split(/\s+/).filter(function(w){ return w.length>=2; }),g:t.id,auto:1});
    });
    entriesCache=out;
    return out;
  }
  /* 오타도 알아듣게: 한글을 자모로 풀어서 한두 글자 틀린 것까지 맞춰 봐요 (예: 백섭 → 백업, 운행일찌 → 운행일지) */
  var jamoCache={};
  function jamo(s){
    if(jamoCache[s]) return jamoCache[s];
    var o='';
    for(var i=0;i<s.length;i++){
      var c=s.charCodeAt(i)-0xAC00;
      if(c>=0&&c<11172){ o+=String.fromCharCode(0x1100+Math.floor(c/588),0x1161+Math.floor((c%588)/28)); if(c%28) o+=String.fromCharCode(0x11A7+c%28); }
      else o+=s.charAt(i);
    }
    return (jamoCache[s]=o);
  }
  function lev(a,b,max){
    if(Math.abs(a.length-b.length)>max) return max+1;
    var prev=[],cur,i,j;
    for(j=0;j<=b.length;j++) prev[j]=j;
    for(i=1;i<=a.length;i++){
      cur=[i]; var lo=i;
      for(j=1;j<=b.length;j++){
        cur[j]=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(a.charAt(i-1)===b.charAt(j-1)?0:1));
        if(cur[j]<lo) lo=cur[j];
      }
      if(lo>max) return max+1;
      prev=cur;
    }
    return prev[b.length];
  }
  function fuzzyHit(kn,qn){
    var L=kn.length; if(L<2||qn.length<2) return false;
    var kj=jamo(kn), max=kj.length>=7?2:1;
    for(var w=Math.max(2,L-1);w<=L+1;w++){
      for(var i=0;i+w<=qn.length;i++){
        /* 두 글자 낱말은 첫 글자가 같을 때만(백섭→백업 O, 자역→지역 X) */
        if(L===2&&qn.charAt(i)!==kn.charAt(0)) continue;
        if(lev(kj,jamo(qn.substr(i,w)),max)<=max) return true;
      }
    }
    return false;
  }
  function score(e,qn,toks,fz){
    var s=0;
    (e.kw||[]).forEach(function(k){ var kn=norm(k); if(kn.length<2) return; if(qn.indexOf(kn)>=0) s+=Math.min(kn.length,6)+1; else if(fz&&fuzzyHit(kn,qn)) s+=(Math.min(kn.length,6)+1)*.7; });
    if(norm(e.q)===qn) s+=50;
    if(e.auto) s*=.85;
    /* 낱말이 질문 제목·안내에 들어 있으면 조금 더 */
    var hay=norm(e.q+' '+(e.say||'')+' '+(e.st||[]).join(' '));
    var t=e.g&&topics().map[e.g];
    if(t) hay+=norm(t.t+' '+t.s+' '+strip((t.st||[]).concat(t.more||[]).join(' ')));
    toks.forEach(function(w){ if(w.length>=2&&hay.indexOf(w)>=0) s+=.8; });
    return s;
  }
  var STOP={'어떻게':1,'어디서':1,'어디':1,'뭐야':1,'뭐에요':1,'뭐예요':1,'해요':1,'하나요':1,'있어요':1,'알려줘':1,'알려주세요':1,'좀':1,'는':1,'은':1,'이거':1,'그거':1,'하는법':1,'방법':1,'어떻게해':1,'어떻게해요':1,'돼요':1,'되나요':1,'어케':1,'어케해':1,'어떡해':1,'뭐임':1,'머임':1,'알려':1};
  function find(q){
    var qn=norm(q); if(!qn) return [];
    var toks=String(q).toLowerCase().split(/[\s,.?!~]+/).map(norm).filter(function(w){ return w.length>=2&&!STOP[w]; });
    var res=allEntries().map(function(e){ return {e:e,s:score(e,qn,toks)}; }).filter(function(r){ return r.s>=2.6; });
    res.sort(function(a,b){ return b.s-a.s; });
    /* 딱 맞는 게 없으면 오타까지 봐 줘요 */
    if(!res.length||res[0].s<4){
      var fr=allEntries().map(function(e){ return {e:e,s:score(e,qn,toks,1)}; }).filter(function(r){ return r.s>=2; });
      fr.sort(function(a,b){ return b.s-a.s; });
      if(fr.length&&(!res.length||fr[0].s>res[0].s)) res=fr;
    }
    return res;
  }
  function entryAnswer(e){
    var t=e.g?topics().map[e.g]:null;
    var html='', acts=[];
    var say=e.say||(t?esc(t.s)+(/[.!?요]$/.test(t.s)?'':'.'):'');
    if(say) html+='<p>'+say+'</p>';
    /* 앱 안내를 그대로 쓸 때만 위치와 '더 알아 두기'도 붙여요 */
    var own=t&&!e.say&&!e.st?t:null;
    if(own&&own.at) html+='<p>위치: <b>'+esc(own.at)+'</b></p>';
    var st=e.st||(t&&t.st)||[];
    if(st.length) html+='<ol>'+st.map(function(x){ return '<li>'+x+'</li>'; }).join('')+'</ol>';
    if(own&&own.more&&own.more.length) html+='<ul>'+own.more.map(function(x){ return '<li>'+x+'</li>'; }).join('')+'</ul>';
    var tip=e.tip||(t&&t.tip)||'';
    if(tip) html+='<p class="qfh-tip">💡 '+tip+'</p>';
    if(e.tip2) html+='<p class="qfh-tip">💡 '+e.tip2+'</p>';
    (e.acts||(t&&t.go)||[]).forEach(function(g){ acts.push({t:g[0],go:g[1]}); });
    if(t&&!e.acts) acts.push({t:'사용방법에서 보기',go:'guide:'+t.id,sub:1});
    return {html:html,acts:acts,mood:'happy',sure:true,id:e.id};
  }

  function smallTalk(q){
    var n=norm(q);
    if(/^(안녕|하이|헬로|hi|hello|ㅎㅇ|반가)/.test(n)) return {html:'<p>안녕하세요! 퀵플렉스 쓰다가 궁금한 게 생기면 언제든 물어보세요 😊</p>',mood:'happy',sure:true,chips:1};
    if(/(고마|감사|땡큐|thank|thx|ㄱㅅ|최고|굿|좋아요|좋네)/.test(n)) return {html:'<p>천만에요! 오늘도 안전 운전하세요 🚚</p>',mood:'happy',sure:true};
    if(/(알림|말풍선|잔소리)(꺼|끄|그만|싫|빼|없애|안보)/.test(n)) return {fn:'nudgeOff'};
    if(/(알림|말풍선)(켜|다시|보여)/.test(n)) return {fn:'nudgeOn'};
    if(/(누구|이름이|넌뭐|너뭐|너는뭐|정체)/.test(n)) return {html:'<p>저는 퀵플렉스 사용법을 알려 주는 택배상자 도우미예요 📦</p><p>지금은 미리 준비한 안내로 답해요. 그래서 인터넷이 없어도 되고, 내 기록을 어디로 보내지도 않아요.</p>',mood:'happy',sure:true};
    if(/(ai|인공지능|gpt|챗지피티|클로드|claude|사람이야|로봇)/.test(n)) return {html:'<p>지금은 진짜 AI가 아니라, 퀵플렉스 기능에 맞춰 <b>미리 준비한 안내</b>로 답하고 있어요. 그래서 비용도 없고 인터넷 없이도 돼요.</p>',mood:'happy',sure:true};
    if(/^(ㅋ+|ㅎ+|ㅠ+|ㅜ+|헐|와)$/.test(n)) return {html:'<p>😄 궁금한 게 있으면 편하게 물어보세요!</p>',mood:'happy',sure:true,chips:1};
    if(/(힘들|피곤|지쳐|졸려|배고파)/.test(n)) return {html:'<p>오늘도 정말 고생 많으셨어요. 기록은 짧게 넣고 푹 쉬세요 🙏</p>',mood:'happy',sure:true};
    return null;
  }

  function localAnswer(q){
    var st=smallTalk(q); if(st) return st;
    var r=find(q);
    if(r.length){
      var a=entryAnswer(r[0].e);
      if(r[1]&&r[1].s>=r[0].s*.72&&r[1].e.id!==r[0].e.id) a.also=r[1].e;
      a.sure=r[0].s>=4;
      return a;
    }
    return {html:'<p>음… 그건 아직 제가 잘 몰라요 😅</p><p>다른 말로 물어보거나, 아래 버튼으로 찾아보세요. 동료들에게 물어보는 것도 좋아요.</p>',
      acts:[{t:'어플 사용방법 열기',go:'guide:'},{t:'채팅에서 물어보기',go:'lounge',sub:1}],mood:'sorry',sure:false,chips:1};
  }

  /* 답을 만드는 곳: 지금은 준비된 안내만. 나중에 setBackend로 AI를 붙일 수 있어요 */
  var BRAIN={backend:null};
  function ask(q){
    var ctx={tab:tab(),info:info(),ver:VER};
    var local=localAnswer(q);
    if(!BRAIN.backend||local.sure||local.fn) return Promise.resolve(local);
    return new Promise(function(res){
      var fin=false; function give(a){ if(!fin){ fin=true; res(a); } }
      setTimeout(function(){ give(local); },8000);
      try{
        Promise.resolve(BRAIN.backend(q,ctx,local)).then(function(r){
          if(r&&(r.text||r.html)){
            give({html:r.html?String(r.html):'<p>'+esc(r.text).replace(/\n/g,'<br>')+'</p>',acts:Array.isArray(r.acts)?r.acts:[],mood:'happy',sure:true});
          }else give(local);
        },function(){ give(local); });
      }catch(e){ give(local); }
    });
  }

  /* ---------------- 화면 만들기 ---------------- */
  var ui={};
  var IC_X='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  var IC_SET='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';
  var IC_LIB='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H10a2 2 0 0 1 2 2v14a1.5 1.5 0 0 0-1.5-1.5h-5A1.5 1.5 0 0 1 4 17Z"/><path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H14a2 2 0 0 0-2 2v14a1.5 1.5 0 0 1 1.5-1.5h5A1.5 1.5 0 0 0 20 17Z"/></svg>';
  var IC_SEARCH='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/></svg>';
  var IC_SEND='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';

  function build(){
    var fab=el('button','qfh-fab');
    fab.type='button'; fab.setAttribute('aria-label','도우미에게 사용법 물어보기'); fab.setAttribute('aria-haspopup','dialog');
    var fh=el('span'); fab.appendChild(fh); fab.appendChild(el('i','qfh-dot'));
    ui.fab=fab; ui.fabCh=addChar(fh);
    if(!S.opened) fab.classList.add('has-dot');

    var scrim=el('div','qfh-scrim'); scrim.hidden=true; ui.scrim=scrim;

    var p=el('section','qfh-panel'); p.hidden=true;
    p.setAttribute('role','dialog'); p.setAttribute('aria-label','퀵플렉스 도우미');
    p.innerHTML='<div class="qfh-hd"><span class="qfh-av"></span><span class="qfh-ttl"><b>퀵플렉스 도우미</b><span class="qfh-sub">사용법을 바로 알려드려요</span></span>'+
      '<button type="button" class="qfh-ib qfh-libb" aria-label="자주 묻는 질문 전체 보기">'+IC_LIB+'</button>'+
      '<button type="button" class="qfh-ib qfh-setb" aria-label="도우미 설정">'+IC_SET+'</button>'+
      '<button type="button" class="qfh-ib qfh-x" aria-label="닫기">'+IC_X+'</button></div>'+
      '<div class="qfh-msgs" aria-live="polite"></div><div class="qfh-chips"></div>'+
      '<form class="qfh-in" autocomplete="off"><input type="text" enterkeyhint="send" maxlength="120" placeholder="궁금한 걸 적어 보세요" aria-label="질문 입력"><button type="submit" class="qfh-send" aria-label="보내기" disabled>'+IC_SEND+'</button></form>';
    ui.panel=p; ui.msgs=$('.qfh-msgs',p); ui.chips=$('.qfh-chips',p); ui.form=$('.qfh-in',p); ui.inp=$('input',ui.form); ui.send=$('.qfh-send',p);
    ui.avCh=addChar($('.qfh-av',p));

    var bub=el('div','qfh-bub'); bub.hidden=true; bub.setAttribute('role','status'); ui.bub=bub;

    body.appendChild(fab); body.appendChild(bub); body.appendChild(scrim); body.appendChild(p);

    fab.addEventListener('click',function(){ openPanel(); });
    scrim.addEventListener('click',function(){ closePanel(); });
    $('.qfh-x',p).addEventListener('click',function(){ closePanel(); });
    $('.qfh-setb',p).addEventListener('click',function(){ toggleLib(false); toggleSettings(); });
    $('.qfh-libb',p).addEventListener('click',function(){ toggleSettings(false); toggleLib(); });
    ui.inp.addEventListener('input',function(){ ui.send.disabled=!ui.inp.value.trim(); });
    ui.form.addEventListener('submit',function(e){
      e.preventDefault();
      var q=ui.inp.value.trim(); if(!q||busy) return;
      ui.inp.value=''; ui.send.disabled=true;
      userSay(q); respond(q);
    });
    ui.chips.addEventListener('click',function(e){
      if(e.target.closest&&e.target.closest('button[data-lib]')){ toggleSettings(false); toggleLib(true); return; }
      var b=e.target.closest&&e.target.closest('button[data-q]'); if(!b||busy) return;
      var f=FAQ_MAP[b.getAttribute('data-q')]||findAuto(b.getAttribute('data-q'));
      if(!f) return;
      userSay(f.q); respondEntry(f);
    });
    ui.msgs.addEventListener('click',function(e){
      var b=e.target.closest&&e.target.closest('button[data-act]'); if(!b) return;
      runAct(b.getAttribute('data-act'));
    });
    doc.addEventListener('keydown',function(e){ if(e.key==='Escape'&&isOpen()) closePanel(); });
    if(window.visualViewport){
      var vv=window.visualViewport, fit=function(){ fitKeyboard(); };
      vv.addEventListener('resize',fit); vv.addEventListener('scroll',fit);
    }
  }
  function findAuto(id){ var t=topics().map[String(id).replace(/^hg:/,'')]; if(!t) return null; var hit=null; allEntries().forEach(function(x){ if(x.id==='hg:'+t.id) hit=x; }); return hit||{id:'hg:'+t.id,q:strip(t.t),g:t.id,auto:1}; }

  /* 키보드가 올라오면 채팅창을 키보드 위로 */
  function fitKeyboard(){
    var p=ui.panel; if(!p||p.hidden) return;
    var vv=window.visualViewport; if(!vv) return;
    var kb=window.innerHeight-vv.height-vv.offsetTop;
    if(kb>120&&doc.activeElement===ui.inp){
      p.style.bottom=(kb+8)+'px';
      p.style.height=Math.max(220,Math.min(580,vv.height-16))+'px';
      p.style.top='auto';
    }else{ p.style.bottom=''; p.style.height=''; }
  }

  /* ---------------- 대화 ---------------- */
  var busy=false, greetTab='', firstOpen=true;
  function scrollEnd(){ var m=ui.msgs; try{ m.scrollTo({top:m.scrollHeight,behavior:reduced()?'auto':'smooth'}); }catch(e){ m.scrollTop=m.scrollHeight; } }
  function addRow(row){
    ui.msgs.appendChild(row);
    var c=mo(row,{opacity:[0,1],y:[8,0]},{duration:.24,ease:'easeOut'});
    if(!c&&row.animate&&!reduced()){ try{ row.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:220,easing:'ease-out'}); }catch(e){} }
    scrollEnd();
    while(ui.msgs.children.length>60) ui.msgs.removeChild(ui.msgs.firstChild);
  }
  function botRow(html,acts){
    var row=el('div','qfh-row');
    var mini=el('span','qfh-mini'); mini.innerHTML=charSvg(); row.appendChild(mini);
    var m=el('div','qfh-msg',html);
    if(acts&&acts.length){
      var a=el('div','qfh-acts');
      acts.forEach(function(x){
        var key=x.go!=null?x.go:(x.fn?('fn:'+x.fn):(x.ask?('ask:'+x.ask):''));
        if(!key) return;
        var b=el('button',x.sub?'sub':''); b.type='button'; b.setAttribute('data-act',key); b.textContent=x.t; a.appendChild(b);
      });
      if(a.children.length) m.appendChild(a);
    }
    row.appendChild(m);
    return row;
  }
  function botSay(html,acts){ addRow(botRow(html,acts)); }
  function userSay(t){ var row=el('div','qfh-row me'); row.appendChild(el('div','qfh-msg',esc(t))); addRow(row); }
  function setChips(ids){
    var h='<button type="button" class="lib" data-lib="1">📚 전체 질문 '+allEntries().length+'개</button>'; var seen={};
    (ids||[]).forEach(function(id){
      if(seen[id]) return; seen[id]=1;
      var f=FAQ_MAP[id]||findAuto(id); if(!f) return;
      h+='<button type="button" data-q="'+esc(f.id)+'">'+esc(f.q)+'</button>';
    });
    ui.chips.innerHTML=h; ui.chips.scrollLeft=0;
    var m=M(); if(m&&h){ try{ m.animate(ui.chips.querySelectorAll('button'),{opacity:[0,1],y:[6,0]},{duration:.22,delay:m.stagger?m.stagger(.04):0}); }catch(e){} }
  }
  var asked={};
  function nextChips(lastId){
    var t=tab(), base=chipsFor(t,info());
    return base.filter(function(id){ return id!==lastId&&!asked[id]; }).concat(base.filter(function(id){ return id!==lastId&&asked[id]; })).slice(0,5);
  }
  function typing(){
    var row=el('div','qfh-row');
    var mini=el('span','qfh-mini'); mini.innerHTML=charSvg(); row.appendChild(mini);
    row.appendChild(el('div','qfh-msg','<span class="qfh-typing" aria-label="생각 중"><i></i><i></i><i></i></span>'));
    addRow(row); return row;
  }
  function deliver(a,typRow){
    if(typRow&&typRow.parentNode) typRow.parentNode.removeChild(typRow);
    think(ui.avCh,false);
    if(a.fn){ runAct('fn:'+a.fn); busy=false; return; }
    var acts=(a.acts||[]).slice();
    botSay(a.html,acts);
    if(a.also) botSay('<p>혹시 이걸 찾으셨나요?</p>',[{t:a.also.q,ask:a.also.id,sub:1}]);
    if(a.mood==='happy') happy(ui.avCh);
    if(a.id) asked[a.id]=1;
    setChips(a.chips?chipsFor(tab(),info()):nextChips(a.id));
    busy=false;
  }
  function respond(q){
    busy=true;
    var typ=typing(); think(ui.avCh,true);
    var t0=Date.now();
    ask(q).then(function(a){
      var wait=Math.max(0,(reduced()?150:520+Math.min(500,(a.html||'').length))-(Date.now()-t0));
      setTimeout(function(){ deliver(a,typ); },wait);
    });
  }
  function respondEntry(f){
    busy=true;
    var typ=typing(); think(ui.avCh,true);
    setTimeout(function(){ deliver(entryAnswer(f),typ); },reduced()?120:560);
  }
  function greet(){
    var t=tab(), inf=info();
    greetTab=t;
    botSay('<p>'+greeting(t,inf)+'</p>');
    setChips(chipsFor(t,inf));
  }

  /* ---------------- 버튼 동작 ---------------- */
  function runAct(key){
    key=String(key||'');
    if(key.indexOf('ask:')===0){
      var f=FAQ_MAP[key.slice(4)]||findAuto(key.slice(4)); if(!f||busy) return;
      userSay(f.q); respondEntry(f); return;
    }
    if(key==='fn:nudgeOff'){ S.nudge=false; saveS(); hideBubble(); botSay('<p>알겠어요. 이제 입력 알림 말풍선은 띄우지 않을게요. 다시 켜려면 위 ⚙에서 켜면 돼요.</p>'); happy(ui.avCh); paintSettings(); return; }
    if(key==='fn:nudgeOn'){ S.nudge=true; saveS(); botSay('<p>입력 알림 말풍선을 다시 켰어요. 기록이 며칠 비면 살짝 알려 드릴게요.</p>'); happy(ui.avCh); paintSettings(); return; }
    /* 앱 화면으로 이동하는 동작: 채팅창을 닫고 실행 */
    closePanel(true).then(function(){
      setTimeout(function(){
        try{
          if(key.indexOf('guide:')===0) API.guide(key.slice(6));
          else if(key==='yest'){ var i=info(); if(i.yest) API.openDay(i.yest); }
          else API.go(key);
        }catch(e){}
      },40);
    });
  }

  /* ---------------- 📚 자주 묻는 질문 전체 (분류 · 검색) ---------------- */
  var LIB_ST={cat:'all',q:''};
  function libList(){
    var all=allEntries(), q=LIB_ST.q.trim(), out=[];
    if(q){
      var qn=norm(q), seen={};
      /* 질문 글자에 그대로 들어 있으면 먼저, 그다음 알아듣는 말·오타까지 */
      all.forEach(function(e){ if(norm(e.q).indexOf(qn)>=0){ seen[e.id]=1; out.push(e); } });
      find(q).forEach(function(r){ if(!seen[r.e.id]){ seen[r.e.id]=1; out.push(r.e); } });
      return {flat:out};
    }
    var groups=[];
    CATS.forEach(function(c){
      if(LIB_ST.cat!=='all'&&LIB_ST.cat!==c[0]) return;
      var items=all.filter(function(e){ return (e.c||'help')===c[0]; });
      if(items.length) groups.push({c:c,items:items});
    });
    return {groups:groups};
  }
  function libItem(e){ return '<button type="button" class="qfh-li" data-q="'+esc(e.id)+'">'+esc(e.q)+'<i aria-hidden="true">›</i></button>'; }
  function paintLib(){
    var box=$('.qfh-lib',ui.panel); if(!box) return;
    var r=libList(), h='';
    if(r.flat){
      h=r.flat.length?('<p class="qfh-lg">찾은 질문 '+r.flat.length+'개</p>'+r.flat.slice(0,40).map(libItem).join('')):
        '<div class="qfh-lempty">🤔 맞는 질문이 없어요.<br>다른 말로 찾거나, 채팅창에 그대로 물어보세요.<button type="button" class="qfh-lask">이대로 물어보기</button></div>';
    }else{
      r.groups.forEach(function(g){ h+='<p class="qfh-lg">'+g.c[1]+' '+esc(g.c[2])+' <span>'+g.items.length+'</span></p>'+g.items.map(libItem).join(''); });
    }
    var list=$('.qfh-ll',box); list.innerHTML=h; list.scrollTop=0;
    Array.prototype.forEach.call(box.querySelectorAll('.qfh-lcat button'),function(b){
      var on=b.getAttribute('data-c')===LIB_ST.cat; b.classList.toggle('on',on); b.setAttribute('aria-pressed',on?'true':'false');
    });
    $('.qfh-lcat',box).classList.toggle('dim',!!LIB_ST.q.trim());
  }
  function toggleLib(force){
    var box=$('.qfh-lib',ui.panel);
    var show=(force===undefined)?!box:!!force;
    if(!show){ if(box) box.parentNode.removeChild(box); return; }
    if(box) return;
    var n=allEntries().length;
    box=el('div','qfh-lib');
    var cats='<button type="button" data-c="all">전체</button>'+CATS.map(function(c){ return '<button type="button" data-c="'+c[0]+'">'+c[1]+' '+esc(c[2])+'</button>'; }).join('');
    box.innerHTML='<div class="qfh-lhd"><b>자주 묻는 질문 <span>'+n+'개</span></b><button type="button" class="qfh-lx">대화로</button></div>'+
      '<label class="qfh-ls">'+IC_SEARCH+'<input type="search" enterkeyhint="search" maxlength="40" placeholder="예: 백업, 용차, 걸음수" aria-label="질문 검색"></label>'+
      '<div class="qfh-lcat" role="group" aria-label="분류">'+cats+'</div><div class="qfh-ll"></div>';
    ui.panel.appendChild(box);
    var inp=$('input',box);
    inp.value=LIB_ST.q;
    mo(box,{opacity:[0,1],y:[10,0]},{duration:.2});
    inp.addEventListener('input',function(){ LIB_ST.q=inp.value; paintLib(); });
    inp.addEventListener('keydown',function(e){ if(e.key==='Enter'){ e.preventDefault(); try{ inp.blur(); }catch(x){} } });
    box.addEventListener('click',function(e){
      var t=e.target;
      if(t.closest('.qfh-lx')){ toggleLib(false); return; }
      var c=t.closest('.qfh-lcat button');
      if(c){ LIB_ST.cat=c.getAttribute('data-c'); LIB_ST.q=''; inp.value=''; paintLib(); try{ c.scrollIntoView({block:'nearest',inline:'center',behavior:reduced()?'auto':'smooth'}); }catch(x){} return; }
      if(t.closest('.qfh-lask')){ var q=inp.value.trim(); if(!q||busy) return; toggleLib(false); userSay(q); respond(q); return; }
      var b=t.closest('.qfh-li'); if(!b||busy) return;
      var id=b.getAttribute('data-q'), f=FAQ_MAP[id]||findAuto(id); if(!f) return;
      toggleLib(false); userSay(f.q); respondEntry(f);
    });
    paintLib();
    var m=M(); if(m){ try{ m.animate(box.querySelectorAll('.qfh-li'),{opacity:[0,1],x:[8,0]},{duration:.2,delay:m.stagger?m.stagger(.012):0}); }catch(e){} }
  }

  /* ---------------- 설정 ---------------- */
  function toggleSettings(force){
    var set=$('.qfh-set',ui.panel);
    var show=(force===undefined)?!set:!!force;
    if(!show){ if(set) set.parentNode.removeChild(set); return; }
    if(set) return;
    set=el('div','qfh-set');
    set.innerHTML='<h4>도우미 설정</h4>'+
      '<button type="button" class="qfh-srow" role="switch" data-s="nudge"><span><b>입력 알림 말풍선</b><small>기록이 이틀 넘게 비면 홈에서 하루 한 번 살짝 알려 줘요</small></span><i class="qfh-sw"></i></button>'+
      '<button type="button" class="qfh-srow" data-s="clear"><span><b>대화 처음부터</b><small>지금까지의 대화를 지우고 다시 시작해요</small></span></button>'+
      '<button type="button" class="qfh-srow" data-s="lib"><span><b>자주 묻는 질문 전체 보기</b><small>분류별로 보거나 검색해서 바로 답을 봐요</small></span></button>'+
      '<button type="button" class="qfh-srow" data-s="guide"><span><b>어플 사용방법 전체 보기</b><small>모든 기능 안내를 검색하고 펼쳐 볼 수 있어요</small></span></button>'+
      '<p class="qfh-note">도우미는 이 앱 안에 준비된 안내로 답해요. 질문과 기록은 어디에도 보내지 않아요.</p>';
    ui.panel.appendChild(set);
    var m=mo(set,{opacity:[0,1],y:[10,0]},{duration:.2});
    set.addEventListener('click',function(e){
      var b=e.target.closest&&e.target.closest('[data-s]'); if(!b) return;
      var k=b.getAttribute('data-s');
      if(k==='nudge'){ S.nudge=!S.nudge; saveS(); if(!S.nudge) hideBubble(); paintSettings(); }
      else if(k==='clear'){ ui.msgs.innerHTML=''; asked={}; toggleSettings(false); greet(); }
      else if(k==='lib'){ toggleSettings(false); toggleLib(true); }
      else if(k==='guide'){ runAct('guide:'); }
    });
    paintSettings();
  }
  function paintSettings(){
    var r=ui.panel&&$('.qfh-srow[data-s="nudge"]',ui.panel);
    if(r) r.setAttribute('aria-checked',S.nudge?'true':'false');
  }

  /* ---------------- 열기 · 닫기 ---------------- */
  function isOpen(){ return ui.panel&&!ui.panel.hidden; }
  function openPanel(){
    if(isOpen()) return;
    hideBubble();
    var p=ui.panel, sc=ui.scrim;
    if(!S.opened){ S.opened=1; saveS(); ui.fab.classList.remove('has-dot'); }
    if(firstOpen){ firstOpen=false; greet(); }
    else if(tab()!==greetTab){ greet(); }
    toggleSettings(false);
    sc.hidden=false; p.hidden=false; body.classList.add('qfh-open');
    p.style.bottom=''; p.style.height='';
    requestAnimationFrame(function(){ sc.classList.add('show'); });
    var c=mo(p,{opacity:[0,1],scale:[.32,1],x:[10,0],y:[18,0]},{type:'spring',stiffness:420,damping:32});
    if(!c){
      p.classList.add('anim-css','pre'); void p.offsetWidth; p.classList.remove('pre');
      setTimeout(function(){ p.classList.remove('anim-css'); },320);
    }
    happy(ui.avCh);
    setTimeout(scrollEnd,30);
  }
  function closePanel(quick){
    if(!isOpen()) return Promise.resolve();
    var p=ui.panel, sc=ui.scrim;
    try{ ui.inp.blur(); }catch(e){}
    sc.classList.remove('show');
    var c=quick?null:mo(p,{opacity:0,scale:.32,x:10,y:18},{duration:.2,ease:[.4,0,1,1]});
    var fin=function(){
      p.hidden=true; sc.hidden=true; p.style.transform=''; p.style.opacity='';
      body.classList.remove('qfh-open');
      think(ui.avCh,false);
      /* 상자 버튼이 '쏙' 다시 나와요 */
      var f=ui.fab;
      var pc=mo(f,{scale:[.6,1.12,1]},{duration:.42,ease:'easeOut'});
      if(pc) done(pc,600).then(function(){ f.style.transform=''; f.style.opacity=''; });
      if(!quick) setTimeout(function(){ happy(ui.fabCh); },120);
    };
    if(c) return done(c,320).then(fin);
    if(!quick&&!reduced()){
      p.classList.add('anim-css'); p.classList.add('pre');
      return new Promise(function(r){ setTimeout(function(){ p.classList.remove('anim-css','pre'); fin(); r(); },230); });
    }
    fin(); return Promise.resolve();
  }

  /* ---------------- 말풍선 알림 ---------------- */
  var bubT=0;
  function fabVisible(){
    if(!ui.fab||ui.fab.hidden||isOpen()) return false;
    if(body.matches('.sheet-open,.locked,.lg-open,.ent-open')) return false;
    var r=ui.fab.getBoundingClientRect();
    if(!r.width) return false;
    /* 다른 화면(게임 등)이 위를 덮고 있으면 띄우지 않아요 */
    try{ var top=doc.elementFromPoint(r.left+r.width/2,r.top+r.height/2); if(top&&!ui.fab.contains(top)) return false; }catch(e){}
    return true;
  }
  function showBubble(text,acts){
    var b=ui.bub;
    b.innerHTML='<button type="button" class="qfh-bub-x" aria-label="닫기">✕</button><p>'+text+'</p><div class="qfh-bub-acts"></div>';
    var box=$('.qfh-bub-acts',b);
    (acts||[]).forEach(function(a){ var x=el('button',a.pri?'pri':''); x.type='button'; x.textContent=a.t; x.addEventListener('click',function(){ hideBubble(); a.fn(); }); box.appendChild(x); });
    $('.qfh-bub-x',b).addEventListener('click',function(){ hideBubble(); });
    b.hidden=false;
    var c=mo(b,{opacity:[0,1],scale:[.6,1],y:[10,0]},{type:'spring',stiffness:460,damping:28});
    if(!c&&b.animate&&!reduced()){ try{ b.animate([{opacity:0,transform:'scale(.7)'},{opacity:1,transform:'none'}],{duration:220,easing:'ease-out'}); }catch(e){} }
    hop(ui.fabCh);
    clearTimeout(bubT); bubT=setTimeout(hideBubble,16000);
  }
  function hideBubble(){
    clearTimeout(bubT);
    var b=ui.bub; if(!b||b.hidden) return;
    var c=mo(b,{opacity:0,scale:.7},{duration:.16});
    if(c) done(c,240).then(function(){ b.hidden=true; b.style.transform=''; b.style.opacity=''; });
    else b.hidden=true;
  }
  function nudgeCheck(){
    if(doc.hidden||!fabVisible()||!ui.bub.hidden) return;
    if(tab()!=='home') return;
    var inf=info(); if(!inf.today) return;
    if(S.nudgeDay===inf.today) return;
    if(!S.intro){
      S.intro=1; S.nudgeDay=inf.today; saveS();
      showBubble('안녕하세요! 사용법이 궁금하면 저를 눌러 물어보세요 📦',[{t:'물어보기',pri:1,fn:openPanel}]);
      return;
    }
    if(!S.nudge) return;
    if(!inf.days||!inf.last) return;
    var gap=dayDiff(inf.last,inf.today);
    if(gap<2||inf.restYest||inf.yestCount>0) return;
    S.nudgeDay=inf.today; saveS();
    var txt=gap>=3?(gap-1)+'일째 기록이 비어 있어요.<br>어제 배송 입력할까요?':'어제 배송 입력할까요?';
    showBubble(txt,[
      {t:'입력하기',pri:1,fn:function(){ try{ API.openDay(inf.yest); }catch(e){} }},
      {t:'괜찮아요',fn:function(){}}
    ]);
  }

  /* ---------------- 시작 ---------------- */
  function start(){
    build();
    body.classList.add('qfh-on');
    var c=mo(ui.fab,{scale:[0,1.1,1],opacity:[0,1]},{duration:.5,ease:'easeOut'});
    if(c) done(c,700).then(function(){ ui.fab.style.transform=''; ui.fab.style.opacity=''; });
    libs().then(function(){ if(A()) chars.forEach(function(ch){ ch.svg.classList.remove('css-blink'); }); });
    blinkLoop(ui.fabCh); blinkLoop(ui.avCh);
    setTimeout(nudgeCheck,4500);
    setInterval(nudgeCheck,20000);
    doc.addEventListener('visibilitychange',function(){ if(!doc.hidden) setTimeout(nudgeCheck,2500); });
  }

  window.qfHelper={
    open:function(){ openPanel(); },
    close:function(){ return closePanel(); },
    ask:function(q){ openPanel(); setTimeout(function(){ if(!busy){ userSay(String(q)); respond(String(q)); } },380); },
    setBackend:function(fn){ BRAIN.backend=(typeof fn==='function')?fn:null; },
    answer:function(q){ return ask(String(q||'')); },
    faq:function(){ return allEntries().map(function(e){ return {id:e.id,c:e.c,q:e.q}; }); },
    lib:function(on){ openPanel(); setTimeout(function(){ toggleSettings(false); toggleLib(on!==false); },380); },
    _find:function(q){ return find(String(q||'')).slice(0,3).map(function(r){ return [r.e.id,Math.round(r.s*10)/10]; }); },
    _nudgeCheck:function(){ nudgeCheck(); }
  };

  /* CSS를 먼저 받고, 움직임 라이브러리가 준비되면(또는 3초 뒤) 버튼을 보여 줘요 */
  var css=doc.createElement('link'); css.rel='stylesheet'; css.href='quickflex-helper.css?v='+encodeURIComponent(VER);
  var cssOk=new Promise(function(res,rej){ css.onload=res; css.onerror=rej; setTimeout(rej,8000); });
  doc.head.appendChild(css);
  cssOk.then(function(){
    var lp=libs();
    return Promise.race([lp,new Promise(function(r){ setTimeout(r,3000); })]);
  }).then(start,function(){ /* CSS를 못 받으면 버튼을 띄우지 않아요 */ });
})();
