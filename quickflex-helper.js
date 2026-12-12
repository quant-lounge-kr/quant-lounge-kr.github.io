/* 퀵플렉스 도우미 캐릭터 · 채팅 (v2026.12.12-12)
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

  /* ---------------- 답변 자료 ----------------
     g: 앱 '어플 사용방법' 항목 id → 그 단계·팁·바로가기를 그대로 써요 (앱 안내가 바뀌면 같이 바뀜)
     say: 첫 문장, st: 단계(직접 쓴 것), tip, acts: [버튼 글자, 동작 키]
     동작 키: 앱 사용방법의 바로가기(today, preset, backup, stats, car …) + home, more, yest, guide:id */
  var FAQ=[
    {id:'input',q:'정산 입력은 어떻게 해요?',kw:['정산입력','입력','건수','배송기록','기록하','넣어','넣는','넣지','적어','적는','프레시백','반품','어제기록','오늘기록','몇건'],
      say:'홈 달력에서 <b>날짜를 누르면</b> 입력 칸이 열려요. 폰으로 앱을 열면 <b>오늘 칸</b>이 바로 열리고요.',g:'input'},
    {id:'total',cover:['pay'],q:'이번 달 합계는 어디서 봐요?',kw:['합계','이번달','총수입','얼마벌','번돈','벌었','수입','총액','총합','한달','월수입','지난달'],
      say:'<b>홈 맨 위 큰 숫자</b>가 이번 달(정산 기간) 총수입이에요.',
      st:['<b>총수입 · 순수익</b> 버튼으로 지출을 뺀 금액도 볼 수 있어요','그 아래 <b>총 배송 · 근무일 · 일평균</b>과 <b>이번 주</b> 누적이 나와요','맨 위 <b>‹ ›</b> 화살표로 지난달도 봐요','<b>💰 예상 급여</b>를 누르면 남은 근무일까지 계산한 이번 달 예상 금액이 떠요'],
      tip:'세금 뗀 <b>실수령액</b>은 아래 <b>통계</b> 탭에서 공제율(3.3% 등)을 고르면 보여요.',acts:[['홈으로','home'],['통계 탭 열기','stats']]},
    {id:'backup',cover:['backup','cloud'],q:'백업은 어떻게 해요?',kw:['백업','복원','폰바꾸','폰바꿈','폰변경','기기변경','새폰','옮기','날아','잃어','지워질','안전하게','보관'],
      say:'기록을 지키는 방법은 세 가지예요. 하나만 해 둬도 든든해요.',
      st:['<b>로그인</b>: 더보기 맨 위 프로필에서 로그인하면 계정에 자동 저장되고, 다른 폰에서도 날짜별로 합쳐져요','<b>백업 파일</b>: 더보기 → 데이터 관리 → <b>백업 파일 저장 · 복원</b> (아이폰은 <b>파일에 저장</b>을 골라요)','<b>클라우드 백업 코드</b>: 로그인 없이 코드와 PIN으로 새 폰에 옮겨요'],
      tip:'영수증 사진은 <b>이 폰에만</b> 저장돼요. 폰을 바꾸기 전에 1년 세금 정리의 <b>모아 보내기</b>로 따로 받아 두세요.',
      acts:[['백업 파일 열기','backup'],['로그인하기','login'],['백업 코드','cloud']]},
    {id:'work',q:'근무시간은 어떻게 넣어요?',kw:['근무시간','출근','퇴근','업무시작','업무종료','타이머','시급','몇시간','일한시간','시간입력'],
      say:'두 가지 방법이 있어요.',
      st:['홈의 <b>▶ 업무 시작</b>을 출근할 때 누르고, 퇴근할 때 <b>■ 업무 종료</b>를 누르면 그날 근무시간이 자동으로 들어가요','자정을 넘겨 일했으면 어느 날짜에 넣을지 물어봐요','직접 넣으려면 날짜 칸의 <b>근무 시간</b>에서 6·8·10시간 버튼이나 <b>−/+</b>(30분씩)','근무시간을 넣으면 <b>실질 시급</b>이 나와요'],
      tip:'매일 같은 시간이면 더보기 → 정산 설정 → <b>기본 근무시간</b>을 정해 두세요.',acts:[['오늘 칸 열기','today'],['홈으로','home']]},
    {id:'setup',cover:['setup'],q:'처음엔 뭐부터 해요?',kw:['처음','시작','뭐부터','설정','초보','처음사용','어떻게써','사용법','쓰는법'],
      say:'처음엔 이 세 가지만 하면 돼요.',
      st:['<b>홈 화면에 추가</b>: 아이폰은 사파리 아래 공유 → 홈 화면에 추가','<b>단가 · 정산 기간 맞추기</b>: 더보기 → 정산 설정','<b>오늘 건수 입력</b>: 홈 달력에서 날짜를 눌러요'],
      acts:[['단가 설정','preset'],['정산 기간','period'],['사용방법 전체','guide:']]},
    {id:'preset',q:'단가는 어디서 바꿔요?',kw:['단가','프리셋','건당','단가변경','단가수정','가격','일괄','한꺼번에','지난날짜'],
      say:'더보기 → 정산 설정 → <b>단가 프리셋 관리</b>에서 바꿔요.',
      st:['일반·프레시백·반품처럼 단가별로 이름과 금액을 넣어요','단가를 바꿔도 <b>이미 넣은 날짜 금액은 그대로</b>예요','지난 날짜까지 바꾸려면 같은 화면의 <b>📅 기간 단가 한꺼번에 바꾸기</b> (미리 보기 · 되돌리기 있어요)'],
      acts:[['단가 설정 열기','preset']]},
    {id:'period',q:'정산 기간은 어떻게 맞춰요?',kw:['정산기간','정산일','마감일','입금일','26일','25일','기간설정','말일','정산주기'],
      say:'더보기 → 정산 설정 → <b>정산 기간 설정</b>에서 회사 정산일에 맞춰요.',
      st:['시작일 · 마감일(예: 26일~25일)과 입금일을 골라요','달력 위 <b>정산 기간 ↔ 1일~말일</b> 버튼으로 달력 보는 방식을 바꿀 수 있어요'],
      acts:[['정산 기간 열기','period']]},
    {id:'rest',q:'휴무는 어떻게 표시해요?',kw:['휴무','쉬는날','쉰날','쉬어','휴일','고정휴무','연차'],g:'rest'},
    {id:'goal',q:'목표 금액은 어떻게 정해요?',kw:['목표','예상급여','하루몇개','페이스','남은근무일','목표금액'],g:'pay'},
    {id:'net',cover:['stats'],q:'실수령액은 어떻게 봐요?',kw:['실수령','세금뗀','공제','33','3.3','떼고','세후','통계','요일별','월별','차트','그래프수입'],
      say:'아래 <b>통계</b> 탭에서 봐요.',
      st:['기간은 <b>1일 · 7일 · 30일 · 1년 · 전체</b> 중에서 골라요','공제율 <b>3.3% · 10% · 직접입력</b>을 고르면 실수령 예상이 나와요','<b>월별 추이 · 요일별 수입 · 단가별 비중 · 걸음수</b>도 같은 화면에 있어요','그래프의 점을 누르면 그날 자세히 보여요'],
      acts:[['통계 탭 열기','stats']]},
    {id:'weekday',q:'요일별로 얼마 버는지 봐요',kw:['요일','무슨요일','주말','평일'],
      say:'통계 탭의 <b>요일별 수입</b>에서 요일마다 하루 평균을 봐요. <b>수입 · 건수</b> 버튼으로 바꿔 볼 수 있어요.',acts:[['통계 탭 열기','stats']]},
    {id:'tax',cover:['tax'],q:'5월 세금 정리는 어떻게 해요?',kw:['종합소득세','종소세','5월','환급','세금신고','홈택스','원천징수','세무사','경비율','장부','세금정리'],g:'refund',
      tip2:'1년 표는 더보기 → 데이터 관리 → <b>1년 세금 정리</b>에서 <b>파일 저장</b>으로 받아요.'},
    {id:'csv',q:'엑셀로 받고 싶어요',kw:['엑셀','csv','내보내','표로','파일로받','다운로드'],
      say:'두 가지가 있어요.',
      st:['이번 달 기록: 홈 달력 아래 <b>CSV 복사</b> → 엑셀이나 구글 시트에 붙여넣기','1년 기록: 더보기 → 데이터 관리 → <b>1년 세금 정리</b> → <b>파일 저장</b>','차량 운행일지는 차량관리 탭에서 <b>운행기록부 파일로 저장</b>'],
      acts:[['1년 세금 정리','tax']]},
    {id:'fuel',q:'주유비는 어떻게 넣어요?',kw:['주유','기름','주유비','기름값','정비','수리','세차','차량지출','차량비'],g:'fuel'},
    {id:'carcare',q:'엔진오일 교체 알림 받기',kw:['엔진오일','오일','타이어','소모품','교체','주행거리','계기판','브레이크','km'],g:'carcare'},
    {id:'carfe',q:'연비는 어떻게 나와요?',kw:['연비','리터','km/l','kml','기름얼마'],g:'carfe'},
    {id:'cardate',q:'보험 만기 알림 받기',kw:['보험만기','만기','정기검사','자동차세','검사일','갱신'],g:'cardate'},
    {id:'trip',q:'운행일지 쓰는 법',kw:['운행일지','운행기록','업무용','출퇴근거리'],g:'trip'},
    {id:'steps',q:'걸음수는 어떻게 넣어요?',kw:['걸음','걸음수','만보','만보기','단축어','건강앱','활동량'],
      say:'날짜 칸의 <b>👟 걸음수</b>에 넣어요.',
      st:['숫자를 직접 넣거나, 걸음수를 복사해 두고 <b>📋 붙여넣기</b>','아이폰은 <b>단축어</b>를 한 번 만들어 두면 퇴근 때 한 번 눌러 복사돼요 (칸 옆 <b>📖 아이폰 사용설명서</b>에 그림으로 나와요)','모인 걸음수는 <b>통계</b> 탭에서 한 달 합계와 하루 평균으로 보여요'],
      acts:[['오늘 칸 열기','today']]},
    {id:'insp',cover:['safety'],q:'일상점검은 어디서 해요?',kw:['일상점검','점검','운수종사자','차량점검','출발전'],
      say:'더보기 → 기타 → <b>운수종사자 일상점검</b>에서 해요.',
      st:['항목을 확인하고 저장하면 달력에 점이 찍혀요 (초록=점검, 빨강=불량)','점검을 안 한 날은 홈에 알림이 떠요 (점검 화면에서 끌 수 있어요)'],
      acts:[['일상점검 열기','insp']]},
    {id:'safety',q:'사고 났을 때 연락처',kw:['사고','긴급출동','견인','보험사','119','소장님','캠프','단축전화','전화'],g:'safety'},
    {id:'receipt',q:'정산 영수증 · 정산서 비교',kw:['정산영수증','정산서','쿠팡','비교','누락','빠진','안맞','틀려'],g:'receipt'},
    {id:'evd',q:'영수증 사진 붙이기',kw:['영수증사진','사진','증빙','첨부','카메라','앨범'],g:'evd'},
    {id:'expense',q:'그날 지출은 어떻게 넣어요?',kw:['지출','식비','톨비','통행료','밥값','경비','비용'],g:'memo'},
    {id:'memo',q:'메모는 어디에 적어요?',kw:['메모','태그','대타','조기퇴근','가구수','가구'],g:'memo'},
    {id:'login',q:'로그인하면 뭐가 좋아요?',kw:['로그인','회원가입','동기화','계정','두대','여러기기','아이디','비밀번호'],g:'login'},
    {id:'install',q:'홈 화면에 앱처럼 꺼내기',kw:['홈화면','설치','앱처럼','아이콘','바탕화면','앱으로','다운'],g:'home'},
    {id:'offline',q:'인터넷 없이도 돼요?',kw:['오프라인','인터넷','데이터없','와이파이','지하','터널','안열'],g:'offline'},
    {id:'update',q:'새 버전은 어떻게 받아요?',kw:['업데이트','새버전','버전','새로고침'],g:'update'},
    {id:'font',q:'글자를 크게 하고 싶어요',kw:['글자','글씨','크게','작아','안보여','노안','확대'],g:'font'},
    {id:'weather',q:'날씨 지역 바꾸기',kw:['날씨','기온','지역','동네','비와','눈와'],g:'weather'},
    {id:'calc',q:'간이 손익 계산기',kw:['계산기','손익','계산해'],g:'calc'},
    {id:'reset',q:'기록을 다 지우고 싶어요',kw:['전체삭제','초기화','리셋','다지우','처음부터','지우고싶'],g:'reset'},
    {id:'delday',q:'잘못 넣은 기록 고치기',kw:['잘못','수정','고치','틀렸','삭제','지우기','빼기'],
      say:'달력에서 그 <b>날짜를 눌러</b> 같은 칸에서 고치면 돼요.',
      st:['건수는 숫자를 바꾸거나 빠른 버튼으로 맞추고, 단가 줄은 옆의 지우기로 빼요','근무시간은 <b>지우기</b> 버튼, 메모도 <b>지우기</b>로 비워요','✕로 닫으면 바로 저장돼요'],
      acts:[['오늘 칸 열기','today']]},
    {id:'game',q:'미니게임 · 로또는 어디 있어요?',kw:['게임','미니게임','로또','새벽질주','달리기','순위','랭킹','선물상자'],g:'game'},
    {id:'level',q:'EXP · 레벨은 어떻게 올려요?',kw:['exp','레벨','경험치','등급','칭호','선물','성실왕'],g:'level'},
    {id:'chat',q:'실시간 채팅은 어떻게 써요?',kw:['채팅','수다방','게시판','공지','퇴근인증','신고','차단','닉네임'],g:'chat'},
    {id:'yongcha',q:'용차문의는 어떻게 해요?',kw:['용차','용차문의','대타구','대신','구해요','할게요'],
      say:'아래 <b>실시간 채팅</b> 탭의 <b>용차문의</b>에서 글을 올려요.',
      st:['<b>🙋 구해요</b>(대신 뛰어 줄 사람 찾기) 또는 <b>🚚 할게요</b>(대신 뛸 수 있어요)를 골라요','날짜 · 지역 · 내용과 연락 방법을 적어 올려요','끝난 글은 마감하거나 지울 수 있어요'],
      tip:'고객 주소·전화번호는 올리지 마세요.',acts:[['채팅 열기','lounge']]},
    {id:'fortune',q:'오늘의 운세 · 노래',kw:['운세','사주','띠','별자리','노래','음악','bgm'],g:'fortune'},
    {id:'privacy',q:'내 기록은 어디에 저장돼요?',kw:['개인정보','어디저장','저장위치','보안','누가봐','서버'],
      say:'정산 기록은 기본적으로 <b>이 폰에만</b> 저장돼요.',
      st:['로그인하면 내 계정에도 저장돼서 다른 기기와 합쳐져요','영수증 사진은 로그인해도 이 폰에만 있어요','자세한 내용은 더보기 → <b>개인정보 처리방침</b>'],
      acts:[['더보기 열기','more']]}
  ];
  var FAQ_MAP={}; FAQ.forEach(function(f){ FAQ_MAP[f.id]=f; });

  /* 화면별 첫 인사와 추천 질문 */
  var TAB_CHIPS={
    home:['input','total','work','backup','delday'],
    stats:['net','weekday','tax','csv','steps'],
    car:['fuel','carcare','carfe','cardate','trip'],
    more:['preset','period','backup','font','login'],
    lounge:['chat','yongcha','game','level']
  };
  var TAB_NAME={home:'홈',stats:'통계',car:'차량관리',lounge:'실시간 채팅',more:'더보기'};
  function greeting(t,inf){
    var g;
    if(t==='stats') g='<b>통계</b> 화면이네요. 위에서 기간을 고르고, 공제율을 고르면 세금 뗀 실수령액이 보여요. 궁금한 걸 눌러 보세요.';
    else if(t==='car') g='<b>차량관리</b> 화면이에요. 주유·정비를 적어 두면 그날 지출에 자동으로 들어가고, 교체할 때가 되면 알려 줘요.';
    else if(t==='more') g='<b>더보기</b>에는 단가·정산 기간 설정, 백업, 어플 사용방법이 모여 있어요. 무엇을 찾으세요?';
    else if(t==='lounge') g='<b>실시간 채팅</b>에서는 동료들과 이야기하고, 용차문의도 올릴 수 있어요.';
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
  function allEntries(){
    var out=FAQ.slice(), used={};
    FAQ.forEach(function(f){ if(f.g) used[f.g]=1; (f.cover||[]).forEach(function(c){ used[c]=1; }); });
    topics().list.forEach(function(t){
      if(used[t.id]) return;
      out.push({id:'hg:'+t.id,q:strip(t.t),kw:String(t.kw||'').split(/\s+/).filter(function(w){ return w.length>=2; }),g:t.id,auto:1});
    });
    return out;
  }
  function score(e,qn,toks){
    var s=0;
    (e.kw||[]).forEach(function(k){ var kn=norm(k); if(kn.length>=2&&qn.indexOf(kn)>=0) s+=Math.min(kn.length,6)+1; });
    if(norm(e.q)===qn) s+=50;
    if(e.auto) s*=.85;
    /* 낱말이 질문 제목·안내에 들어 있으면 조금 더 */
    var hay=norm(e.q+' '+(e.say||'')+' '+(e.st||[]).join(' '));
    var t=e.g&&topics().map[e.g];
    if(t) hay+=norm(t.t+' '+t.s+' '+strip((t.st||[]).join(' ')));
    toks.forEach(function(w){ if(w.length>=2&&hay.indexOf(w)>=0) s+=.8; });
    return s;
  }
  var STOP={'어떻게':1,'어디서':1,'어디':1,'뭐야':1,'뭐에요':1,'뭐예요':1,'해요':1,'하나요':1,'있어요':1,'알려줘':1,'알려주세요':1,'좀':1,'는':1,'은':1,'이거':1,'그거':1,'하는법':1,'방법':1,'어떻게해':1,'어떻게해요':1,'돼요':1,'되나요':1};
  function find(q){
    var qn=norm(q); if(!qn) return [];
    var toks=String(q).toLowerCase().split(/[\s,.?!~]+/).map(norm).filter(function(w){ return w.length>=2&&!STOP[w]; });
    var res=allEntries().map(function(e){ return {e:e,s:score(e,qn,toks)}; }).filter(function(r){ return r.s>=2.6; });
    res.sort(function(a,b){ return b.s-a.s; });
    return res;
  }
  function entryAnswer(e){
    var t=e.g?topics().map[e.g]:null;
    var html='', acts=[];
    var say=e.say||(t?esc(t.s)+(/[.!?요]$/.test(t.s)?'':'.'):'');
    if(say) html+='<p>'+say+'</p>';
    var st=e.st||(t&&t.st)||[];
    if(st.length) html+='<ol>'+st.map(function(x){ return '<li>'+x+'</li>'; }).join('')+'</ol>';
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
    $('.qfh-setb',p).addEventListener('click',function(){ toggleSettings(); });
    ui.inp.addEventListener('input',function(){ ui.send.disabled=!ui.inp.value.trim(); });
    ui.form.addEventListener('submit',function(e){
      e.preventDefault();
      var q=ui.inp.value.trim(); if(!q||busy) return;
      ui.inp.value=''; ui.send.disabled=true;
      userSay(q); respond(q);
    });
    ui.chips.addEventListener('click',function(e){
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
  function findAuto(id){ var t=topics().map[String(id).replace(/^hg:/,'')]; return t?{id:'hg:'+t.id,q:strip(t.t),g:t.id,auto:1}:null; }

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
    var h=''; var seen={};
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
      '<button type="button" class="qfh-srow" data-s="guide"><span><b>어플 사용방법 전체 보기</b><small>모든 기능 안내를 검색하고 펼쳐 볼 수 있어요</small></span></button>'+
      '<p class="qfh-note">도우미는 이 앱 안에 준비된 안내로 답해요. 질문과 기록은 어디에도 보내지 않아요.</p>';
    ui.panel.appendChild(set);
    var m=mo(set,{opacity:[0,1],y:[10,0]},{duration:.2});
    set.addEventListener('click',function(e){
      var b=e.target.closest&&e.target.closest('[data-s]'); if(!b) return;
      var k=b.getAttribute('data-s');
      if(k==='nudge'){ S.nudge=!S.nudge; saveS(); if(!S.nudge) hideBubble(); paintSettings(); }
      else if(k==='clear'){ ui.msgs.innerHTML=''; asked={}; toggleSettings(false); greet(); }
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
