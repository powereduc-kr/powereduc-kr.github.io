/* =========================================================
   파워교육컨설팅 — 서바이벌 퀴즈배틀
   ① 개인전 관문 통과 서바이벌
   ② 카훗형 실시간 단체전 (PeerJS P2P / 봇 연습 / Firebase 훅)
   ========================================================= */
(function () {
  'use strict';

  /* =========================================================
     0. 실시간 연결 설정
     ---------------------------------------------------------
     기본값은 PeerJS(WebRTC P2P)입니다. 방장의 6자리 PIN이 Peer ID가 되어
     참가자가 PIN만 입력하면 바로 연결됩니다. 별도 서버·가입이 필요 없습니다.

     [Firebase Realtime Database로 바꾸고 싶을 때]
     아래 FIREBASE_CONFIG 를 채우고 createFirebaseTransport() 를 사용하면
     같은 메시지 규약(send/onData) 그대로 Firebase 경로로 주고받습니다.
     프로젝트 → Realtime Database → 규칙에서 아래처럼 테스트용으로 열 수 있습니다.
       { "rules": { "rooms": { "$pin": { ".read": true, ".write": true } } } }
     (공개 배포 시에는 인증 규칙과 만료 시간을 반드시 함께 설정하세요.)
     ========================================================= */
  var PEER_PREFIX = 'pecsv-';
  var PEER_CDN = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';

  // 서로 다른 통신망(집·학교·휴대폰 데이터)에서도 붙기 쉽도록 STUN을 함께 씁니다.
  var PEER_CONFIG = {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:stun.cloudflare.com:3478' }
    ]
  };

  // Firebase를 쓰려면 아래 객체를 실제 값으로 채우세요. (기본 null = PeerJS 사용)
  var FIREBASE_CONFIG = null;
  /*
  var FIREBASE_CONFIG = {
    apiKey: '...',
    authDomain: '....firebaseapp.com',
    databaseURL: 'https://....firebaseio.com',
    projectId: '...',
    appId: '...'
  };
  */

  /* =========================================================
     1. 과목과 규칙
     ========================================================= */
  var Q_TIME = 15;        // 문항당 제한 시간(초)
  var PASS_LINE = 4;      // 라운드 통과 기준(5항 중)
  var PER_ROUND = 5;      // 라운드 문항 수

  var SUBJECTS = [
    { id: 'medical',  mark: '의', name: '의료 심화',        tag: '해부 · 생리 · 면역 · 의학 기초' },
    { id: 'korean',   mark: '국', name: '국어',             tag: '문해력 · 어휘 · 사자성어 · 맞춤법' },
    { id: 'math',     mark: '수', name: '수학',             tag: '수리 추론 · 도형 · 확률 · 퍼즐' },
    { id: 'english',  mark: '영', name: '영어',             tag: '수능 · TOSEL 어휘 · 실전 표현' },
    { id: 'science',  mark: '과', name: '과탐',             tag: '물리 · 화학 · 생명 · 지구과학' },
    { id: 'social',   mark: '사', name: '사탐',             tag: '한국사 · 세계지리 · 사회문화' },
    { id: 'arts',     mark: '예', name: '음·미·체 & 상식',   tag: '예술 · 음악 · 체육 규칙 · 교양' },
    { id: 'all',      mark: '종', name: '전과목 종합',       tag: '8개 분야에서 골고루 출제' }
  ];

  /* =========================================================
     2. 문제 은행 — 분야별 15문항 (총 105문항)
     ========================================================= */
  var BANK = {
    medical: [
      { q: '심장에서 벽이 가장 두꺼운 방은?', o: ['좌심실', '우심실', '좌심방', '우심방'], a: 0,
        e: '좌심실은 온몸으로 혈액을 내보내야 하므로 압력이 가장 높고, 그만큼 벽이 두껍습니다.' },
      { q: '적혈구 속에서 산소를 운반하는 단백질은?', o: ['헤모글로빈', '인슐린', '콜라겐', '펩신'], a: 0,
        e: '헤모글로빈은 철 이온과 결합해 허파에서 받은 산소를 온몸의 세포로 운반합니다.' },
      { q: '인체에서 가장 긴 뼈는?', o: ['넙다리뼈(대퇴골)', '정강뼈', '위팔뼈', '척추뼈'], a: 0,
        e: '넙다리뼈는 인체에서 가장 길고 튼튼한 뼈로, 허벅지에서 무릎까지 이어집니다.' },
      { q: '인슐린을 분비해 혈당을 낮추는 기관은?', o: ['이자(췌장)', '간', '콩팥', '부신'], a: 0,
        e: '이자의 랑게르한스섬에서 인슐린이 나와 혈액 속 포도당을 세포 안으로 들여보냅니다.' },
      { q: '항체를 만들어 체액성 면역을 담당하는 세포는?', o: ['B림프구', '적혈구', '혈소판', '신경세포'], a: 0,
        e: 'B림프구가 형질세포로 변해 항체를 만들고, 항원을 표적으로 삼아 무력화합니다.' },
      { q: '폐포에서 산소와 이산화탄소가 교환되는 원리는?', o: ['확산', '여과', '삼투', '능동수송'], a: 0,
        e: '기체는 농도가 높은 곳에서 낮은 곳으로 스스로 퍼지는 확산으로 폐포와 모세혈관 사이를 오갑니다.' },
      { q: '콩팥에서 오줌을 만드는 기능 단위는?', o: ['네프론', '신우', '요관', '부신'], a: 0,
        e: '네프론은 사구체와 세뇨관으로 이루어져 혈액을 걸러 오줌을 만드는 콩팥의 기본 단위입니다.' },
      { q: '부교감신경이 활성화될 때 나타나는 변화는?', o: ['심박수 감소', '동공 확대', '소화 억제', '혈압 상승'], a: 0,
        e: '부교감신경은 몸을 쉬게 하는 쪽으로 작용해 심박수를 낮추고 소화를 돕습니다.' },
      { q: '수축기 혈압이란 무엇인가?', o: ['심실이 수축할 때 동맥에 걸리는 최고 압력', '심실이 이완할 때의 최저 압력', '심방이 수축할 때의 압력', '모세혈관에 걸리는 압력'], a: 0,
        e: '심장이 수축해 피를 내보낼 때 동맥 벽에 걸리는 압력이 수축기 혈압(최고 혈압)입니다.' },
      { q: '체온과 갈증, 수분 균형을 조절하는 중추는?', o: ['시상하부', '소뇌', '연수', '대뇌겉질'], a: 0,
        e: '시상하부는 체온·갈증·수분·호르몬 분비를 조절하는 몸속 항상성의 중추입니다.' },
      { q: 'O형 혈액을 A형인 사람에게 수혈할 수 없는 까닭은?', o: ['O형 혈청의 항A 항체가 A형 적혈구를 공격하기 때문', 'A형 혈청의 항B 항체가 O형 적혈구를 공격하기 때문', 'O형 적혈구에 A 항원이 있기 때문', 'A형 적혈구에 항원이 없기 때문'], a: 0,
        e: 'O형은 적혈구에 A·B 항원이 없지만 혈청에 항A·항B 항체가 있어, A형 적혈구를 응집시킬 수 있습니다.' },
      { q: '뼈를 단단하게 만드는 무기질의 주성분은?', o: ['칼슘과 인', '나트륨과 칼륨', '철과 아연', '마그네슘과 염소'], a: 0,
        e: '뼈의 무기질은 인산칼슘이 주성분으로, 칼슘과 인이 결합해 단단한 뼈대를 이룹니다.' },
      { q: '들이마신 공기가 지나가는 순서로 옳은 것은?', o: ['코 → 기관 → 기관지 → 세기관지 → 폐포', '코 → 식도 → 기관 → 폐포', '코 → 후두 → 식도 → 폐포', '입 → 기관 → 위 → 폐포'], a: 0,
        e: '공기는 코와 인두·후두를 지나 기관, 기관지, 세기관지를 거쳐 폐포에서 혈액과 기체를 교환합니다.' },
      { q: '세포독성 T세포의 역할은?', o: ['바이러스에 감염된 세포를 직접 공격한다', '항체를 만들어 분비한다', '산소를 운반한다', '혈액을 응고시킨다'], a: 0,
        e: '세포독성 T세포는 감염된 세포나 암세포를 찾아 직접 파괴하는 세포성 면역의 주역입니다.' },
      { q: '혈액 응고에 관여하는 세포 조각은?', o: ['혈소판', '적혈구', '백혈구', '림프구'], a: 0,
        e: '혈소판이 손상된 혈관 벽에 달라붙어 응고 반응을 시작해 피를 멈추게 합니다.' }
    ],

    korean: [
      { q: "'견물생심(見物生心)'의 뜻은?", o: ['물건을 보면 갖고 싶은 마음이 생긴다', '남의 물건에는 관심이 없다', '물건을 오래 보면 정이 든다', '눈으로 본 것만 믿는다'], a: 0,
        e: '좋은 물건을 눈으로 보면 자연히 가지고 싶은 마음이 생긴다는 뜻입니다.' },
      { q: "맞춤법이 올바른 것은?", o: ['금세', '금새', '금쎄', '금세이'], a: 0,
        e: "'금시에'가 줄어든 말은 '금세'입니다. '금새'는 잘못된 표기입니다." },
      { q: '"그건 안 ( )"에 들어갈 올바른 표기는?', o: ['돼', '되', '되요', '되여'], a: 0,
        e: "'되어'의 준말이 '돼'입니다. '안 되어'가 줄어 '안 돼'가 됩니다." },
      { q: '윗사람이 서류를 승인하는 일을 뜻하는 말은?', o: ['결재', '결제', '결정', '결의'], a: 0,
        e: '서류를 검토해 승인하는 것은 결재, 돈을 내는 것은 결제입니다.' },
      { q: "속담 '빈 수레가 요란하다'의 뜻은?", o: ['실속 없는 사람이 더 떠들어 댄다', '조용한 사람이 일을 잘한다', '준비가 없으면 실패한다', '많이 가진 사람이 아낀다'], a: 0,
        e: '속이 비어 있을수록 소리가 크듯, 실속 없는 사람이 더 요란하게 군다는 뜻입니다.' },
      { q: "'새옹지마(塞翁之馬)'가 뜻하는 것은?", o: ['인생의 길흉화복은 예측하기 어렵다', '말은 주인을 알아본다', '변경에 사는 사람은 강하다', '복은 멀리서 온다'], a: 0,
        e: '변방 노인의 말 이야기에서 나온 말로, 좋고 나쁜 일은 미리 알 수 없다는 뜻입니다.' },
      { q: '맞춤법이 올바른 문장은?', o: ['오랜만에 만났다', '오랫만에 만났다', '오래만에 만났다', '오랜만에요 만났다'], a: 0,
        e: "'오래간만'이 줄어 '오랜만'이 되었습니다. '오랫만'은 잘못된 표기입니다." },
      { q: '다음 중 맞춤법이 틀린 것은?', o: ['왠일', '웬일', '웬 떡이냐', '웬일인지'], a: 0,
        e: "'웬일'이 표준어입니다. '왠'은 '왜인지'가 줄어들 때만 씁니다." },
      { q: '다음 중 표준어가 아닌 것은?', o: ['역활', '역할', '근거', '설거지'], a: 0,
        e: "'역할(役割)'이 표준어이며 '역활'은 잘못된 표기입니다." },
      { q: '"그의 발언은 논점을 흐렸다"에서 \'흐리다\'의 뜻은?', o: ['분명하지 않게 만들다', '물로 씻어 내다', '기분을 좋게 하다', '소리를 크게 내다'], a: 0,
        e: '여기서 흐리다는 중심이 뚜렷하지 않게 뒤섞는다는 뜻으로 쓰였습니다.' },
      { q: "'어안이 벙벙하다'의 뜻은?", o: ['너무 놀라 말이 나오지 않는다', '눈이 침침해 잘 보이지 않는다', '화가 나 얼굴이 붉다', '어리둥절해 웃음이 난다'], a: 0,
        e: '어안이 벙벙하다는 뜻밖의 일로 어이없고 얼떨떨한 상태를 이릅니다.' },
      { q: "'오십보백보(五十步百步)'의 뜻은?", o: ['정도의 차이는 있으나 본질적으로 같다', '조금 나은 편이 훨씬 낫다', '백 걸음은 오십 걸음의 두 배다', '도망치는 것이 이기는 것이다'], a: 0,
        e: '오십 걸음 도망친 사람이 백 걸음 도망친 사람을 비웃는다는 데서, 결국 매한가지라는 뜻입니다.' },
      { q: "'며칠'과 '몇일' 중 올바른 표기는?", o: ['며칠', '몇일', '몃일', '며질'], a: 0,
        e: "'며칠'이 표준어입니다. '몇일'로 적는 것은 잘못입니다." },
      { q: "'설겆이'의 올바른 표기는?", o: ['설거지', '설겆이', '설걷이', '설거이'], a: 0,
        e: '그릇을 씻는 일은 \'설거지\'가 맞습니다. \'설겆이\'는 옛 표기입니다.' },
      { q: '글의 주제를 파악할 때 가장 중요한 것은?', o: ['글쓴이가 말하려는 핵심 생각', '글의 분량', '어려운 낱말의 개수', '문장의 길이'], a: 0,
        e: '주제는 글 전체를 관통하는 글쓴이의 핵심 생각으로, 반복되는 낱말과 중심 문장에서 단서를 찾습니다.' }
    ],

    math: [
      { q: '1부터 10까지 자연수를 모두 더하면?', o: ['55', '50', '45', '60'], a: 0,
        e: '10×11÷2 = 55입니다.' },
      { q: '삼각형 세 내각의 합은?', o: ['180°', '90°', '270°', '360°'], a: 0,
        e: '어떤 삼각형이든 세 내각을 더하면 180도입니다.' },
      { q: '반지름이 3인 원의 넓이는?', o: ['9π', '6π', '3π', '12π'], a: 0,
        e: '원의 넓이는 πr²이므로 π×3² = 9π입니다.' },
      { q: '주사위 두 개를 던져 눈의 합이 7이 될 확률은?', o: ['1/6', '1/12', '1/9', '1/3'], a: 0,
        e: '합이 7인 경우는 6가지(1·6, 2·5, 3·4, 4·3, 5·2, 6·1)로 전체 36가지 중 6/36 = 1/6입니다.' },
      { q: '1부터 100까지 홀수를 모두 더하면?', o: ['2500', '5050', '1000', '5000'], a: 0,
        e: '1+3+…+99는 50개이므로 50² = 2500입니다.' },
      { q: '정육면체의 모서리 수는?', o: ['12', '8', '6', '10'], a: 0,
        e: '정육면체는 면 6개, 꼭짓점 8개, 모서리 12개입니다.' },
      { q: 'log₂32의 값은?', o: ['5', '4', '6', '3'], a: 0,
        e: '2를 5제곱하면 32이므로 log₂32 = 5입니다.' },
      { q: '2¹⁰의 값은?', o: ['1024', '512', '2048', '100'], a: 0,
        e: '2¹⁰ = 1024입니다. 컴퓨터가 1024(2¹⁰) 단위를 쓰는 이유이기도 합니다.' },
      { q: '12와 18의 최소공배수는?', o: ['36', '6', '72', '216'], a: 0,
        e: '12 = 2²×3, 18 = 2×3²이므로 최소공배수는 2²×3² = 36입니다.' },
      { q: '세 변이 3, 4, 5인 직각삼각형의 빗변 길이는?', o: ['5', '4', '7', '6'], a: 0,
        e: '3²+4² = 9+16 = 25이고 √25 = 5입니다.' },
      { q: '"모든 소수는 홀수다"가 거짓임을 보여 주는 반례는?', o: ['2', '1', '9', '3'], a: 0,
        e: '2는 소수이면서 짝수입니다. 1은 소수가 아니고 9는 3×3입니다.' },
      { q: '다섯 명의 평균이 70점이고 네 명이 60, 70, 80, 90점일 때 나머지 한 명의 점수는?', o: ['50점', '60점', '70점', '40점'], a: 0,
        e: '총점은 70×5 = 350, 네 명의 합이 300이므로 나머지는 50점입니다.' },
      { q: '10명 중에서 3명을 뽑는 경우의 수는?', o: ['120', '30', '720', '90'], a: 0,
        e: '순서를 따지지 않으므로 10C3 = 10×9×8÷(3×2×1) = 120입니다.' },
      { q: '정사각형의 대각선 길이가 10일 때 넓이는?', o: ['50', '100', '25', '200'], a: 0,
        e: '정사각형의 넓이는 대각선²÷2이므로 100÷2 = 50입니다.' },
      { q: '3시 정각일 때 시침과 분침이 이루는 각은?', o: ['90°', '60°', '120°', '45°'], a: 0,
        e: '시계 한 바퀴는 360°, 12시간 눈금 간격은 30°이므로 3칸은 90°입니다.' }
    ],

    english: [
      { q: '"ubiquitous"의 뜻으로 가장 가까운 것은?', o: ['어디에나 있는', '극히 드문', '위험한', '조용한'], a: 0,
        e: 'ubiquitous = everywhere, very common. 스마트폰처럼 어디에나 있는 것을 말합니다.' },
      { q: '"meticulous"의 뜻은?', o: ['꼼꼼한', '무관심한', '급한', '관대한'], a: 0,
        e: 'meticulous = showing great attention to detail, 꼼꼼하고 세심한.' },
      { q: '"resilient"의 뜻은?', o: ['회복력 있는', '완고한', '나약한', '냉담한'], a: 0,
        e: 'resilient = able to recover quickly, 시련을 견디고 되돌아오는 힘을 뜻합니다.' },
      { q: '"ambiguous"의 뜻은?', o: ['모호한', '명백한', '정확한', '단호한'], a: 0,
        e: 'ambiguous = open to more than one interpretation, 뜻이 분명하지 않은.' },
      { q: '"comprehensive"의 뜻은?', o: ['포괄적인', '편협한', '임시의', '부분적인'], a: 0,
        e: 'comprehensive = including everything, 빠짐없이 포함하는.' },
      { q: '"deteriorate"의 뜻은?', o: ['악화되다', '개선되다', '확장되다', '멈추다'], a: 0,
        e: 'deteriorate = become worse, 상태가 나빠지는 것을 뜻합니다.' },
      { q: '"a blessing in disguise"의 뜻에 가장 가까운 우리말은?', o: ['전화위복', '숨은 저주', '값비싼 선물', '겉과 속이 다른 사람'], a: 0,
        e: '처음엔 나쁜 일처럼 보였지만 결국 좋은 결과가 된 경우를 말합니다.' },
      { q: '"break the ice"의 뜻은?', o: ['어색한 분위기를 풀다', '냉정하게 대하다', '일을 중단하다', '위험을 무릅쓰다'], a: 0,
        e: '처음 만난 사람들 사이의 어색함을 깨는 것을 뜻하는 관용 표현입니다.' },
      { q: '"Neither of the answers ___ correct." 빈칸에 알맞은 것은?', o: ['is', 'are', 'were', 'be'], a: 0,
        e: 'Neither of + 복수명사는 단수로 취급하므로 is가 맞습니다.' },
      { q: '"He is used to ___ up early." 빈칸에 알맞은 것은?', o: ['getting', 'get', 'got', 'gets'], a: 0,
        e: 'be used to + 동명사(~에 익숙하다)입니다. 과거 습관은 used to + 동사원형입니다.' },
      { q: '"If I ___ you, I would take the offer." 빈칸에 알맞은 것은?', o: ['were', 'am', 'be', 'will be'], a: 0,
        e: '가정법 과거에서 be동사는 주어와 관계없이 were를 씁니다.' },
      { q: '"in terms of"의 뜻은?', o: ['~의 관점에서', '~대신에', '~에도 불구하고', '~때문에'], a: 0,
        e: 'in terms of = regarding, ~의 측면에서·관점에서.' },
      { q: '"take something for granted"의 뜻은?', o: ['당연하게 여기다', '감사히 여기다', '거절하다', '확인하다'], a: 0,
        e: '당연한 것으로 받아들여 고마움을 잊는 것을 뜻합니다.' },
      { q: '"inevitable"과 뜻이 가장 가까운 것은?', o: ['unavoidable', 'optional', 'doubtful', 'temporary'], a: 0,
        e: 'inevitable = unavoidable, 피할 수 없는.' },
      { q: '문법에 맞는 문장은?', o: ['She suggested that he study harder.', 'She suggested that he studies harder.', 'She suggested him to study harder.', 'She suggested that he studying harder.'], a: 0,
        e: 'suggest 뒤 that절에는 동사원형을 쓰는 가정법 현재가 옵니다. suggest + 목적어 + to부정사는 쓰지 않습니다.' }
    ],

    science: [
      { q: '1기압에서 물이 끓는 온도는?', o: ['100℃', '90℃', '110℃', '80℃'], a: 0,
        e: '1기압에서 순수한 물은 100℃에서 끓습니다. 기압이 낮아지면 끓는점도 낮아집니다.' },
      { q: '광합성에서 방출되는 산소의 근원은?', o: ['물', '이산화탄소', '포도당', '질소'], a: 0,
        e: '빛을 받은 엽록체가 물을 분해하면서 산소를 내보냅니다.' },
      { q: '지구 대기에서 가장 많은 기체는?', o: ['질소', '산소', '이산화탄소', '아르곤'], a: 0,
        e: '질소가 약 78%, 산소가 약 21%를 차지합니다.' },
      { q: '로켓이 가스를 뒤로 내뿜으며 앞으로 나아가는 원리는?', o: ['작용과 반작용', '관성', '만유인력', '부력'], a: 0,
        e: '가스를 뒤로 미는 작용에 대해 같은 크기의 반작용이 로켓을 앞으로 밀어 줍니다.' },
      { q: '태양계에서 가장 큰 행성은?', o: ['목성', '토성', '지구', '해왕성'], a: 0,
        e: '목성은 지름이 지구의 약 11배로 태양계 행성 중 가장 큽니다.' },
      { q: 'DNA에서 아데닌(A)과 짝을 이루는 염기는?', o: ['티민(T)', '구아닌(G)', '사이토신(C)', '우라실(U)'], a: 0,
        e: 'DNA에서는 A-T, G-C가 짝을 이룹니다. 우라실(U)은 RNA에서 쓰입니다.' },
      { q: 'pH 7인 용액의 성질은?', o: ['중성', '산성', '염기성', '산화성'], a: 0,
        e: 'pH 7은 중성이고, 7보다 작으면 산성, 크면 염기성입니다.' },
      { q: '세포에서 ATP를 만들어 에너지를 공급하는 소기관은?', o: ['미토콘드리아', '리보솜', '세포막', '핵'], a: 0,
        e: '미토콘드리아는 세포 호흡으로 ATP를 생산하는 에너지 공장입니다.' },
      { q: '원소 기호 Fe가 나타내는 원소는?', o: ['철', '납', '구리', '아연'], a: 0,
        e: 'Fe는 라틴어 ferrum에서 온 철의 원소 기호입니다.' },
      { q: '지진의 \'규모\'가 뜻하는 것은?', o: ['지진이 방출한 에너지의 절대적 크기', '지표에서 느낀 흔들림의 정도', '진앙까지의 거리', '여진의 횟수'], a: 0,
        e: '규모는 에너지의 크기로 한 번 정해지고, 진도는 장소마다 느끼는 흔들림의 정도입니다.' },
      { q: '화성 표면이 붉게 보이는 까닭은?', o: ['산화철(녹슨 철 성분)이 많기 때문', '대기가 두껍기 때문', '태양과 가깝기 때문', '얼음이 덮여 있기 때문'], a: 0,
        e: '화성 흙에는 산화철이 많아 붉은 행성이라는 별명이 붙었습니다.' },
      { q: '빛의 속도로 옳은 것은?', o: ['약 30만 km/초', '약 3만 km/초', '약 300 km/초', '약 3000 km/초'], a: 0,
        e: '진공에서 빛은 1초에 약 30만 km를 갑니다.' },
      { q: '달의 인력이 주로 일으키는 현상은?', o: ['밀물과 썰물(조수 간만)', '계절 변화', '지진', '무지개'], a: 0,
        e: '달과 태양의 인력이 바닷물을 끌어당겨 조수 간만의 차이를 만듭니다.' },
      { q: '수소와 산소가 결합해 만들어지는 물질은?', o: ['물', '소금', '이산화탄소', '암모니아'], a: 0,
        e: '수소 2분자와 산소 1분자가 결합하면 물(H₂O)이 됩니다.' },
      { q: '지구 자전축이 기울어져 있기 때문에 생기는 현상은?', o: ['계절 변화', '낮과 밤', '조수 간만', '태양 흑점'], a: 0,
        e: '자전축이 약 23.5도 기울어 태양 빛을 받는 각도가 달라지며 계절이 바뀝니다.' }
    ],

    social: [
      { q: '한글이 창제된 해는?', o: ['1443년', '1392년', '1446년', '1592년'], a: 0,
        e: '세종대왕이 1443년에 훈민정음을 창제하고 1446년에 반포했습니다.' },
      { q: '임진왜란이 일어난 해는?', o: ['1592년', '1392년', '1636년', '1910년'], a: 0,
        e: '1592년 일본의 침략으로 시작되어 7년간 이어진 전쟁입니다.' },
      { q: '대한민국 정부가 수립된 해는?', o: ['1948년', '1945년', '1950년', '1960년'], a: 0,
        e: '1948년 8월 15일 대한민국 정부가 수립되었습니다.' },
      { q: '6·25 전쟁이 발발한 해는?', o: ['1950년', '1948년', '1953년', '1945년'], a: 0,
        e: '1950년 6월 25일 시작되어 1953년 정전 협정으로 멈췄습니다.' },
      { q: '광개토대왕이 다스린 나라는?', o: ['고구려', '백제', '신라', '가야'], a: 0,
        e: '광개토대왕은 고구려의 영토를 크게 넓힌 왕입니다.' },
      { q: '브라질의 수도는?', o: ['브라질리아', '리우데자네이루', '상파울루', '살바도르'], a: 0,
        e: '1960년 리우데자네이루에서 브라질리아로 수도를 옮겼습니다.' },
      { q: '경도 0도의 기준이 되는 곳은?', o: ['영국 그리니치 천문대', '프랑스 파리', '미국 워싱턴', '이집트 카이로'], a: 0,
        e: '그리니치 천문대를 지나는 자오선이 본초 자오선입니다.' },
      { q: '지구가 자전하는 방향은?', o: ['서쪽에서 동쪽', '동쪽에서 서쪽', '북쪽에서 남쪽', '남쪽에서 북쪽'], a: 0,
        e: '서에서 동으로 돌기 때문에 해가 동쪽에서 떠서 서쪽으로 집니다.' },
      { q: '다른 문화를 그 사회의 맥락에서 이해하려는 태도는?', o: ['문화 상대주의', '자문화 중심주의', '문화 사대주의', '극단적 세계화'], a: 0,
        e: '문화 상대주의는 각 문화의 고유한 맥락과 가치를 인정하는 태도입니다.' },
      { q: '원/달러 환율이 오를 때 나타나는 변화는?', o: ['원화 가치 하락', '원화 가치 상승', '수입 물가 하락', '해외여행 비용 감소'], a: 0,
        e: '달러를 사는 데 더 많은 원이 필요해지므로 원화 가치가 떨어집니다.' },
      { q: '2023년 이후 세계 인구가 가장 많은 나라는?', o: ['인도', '중국', '미국', '인도네시아'], a: 0,
        e: '2023년 인도가 중국을 넘어 세계 인구 1위가 되었습니다.' },
      { q: '세계에서 국토 면적이 가장 넓은 나라는?', o: ['러시아', '캐나다', '중국', '미국'], a: 0,
        e: '러시아가 약 1,710만 km²로 가장 넓고, 그다음이 캐나다입니다.' },
      { q: '정약용의 『목민심서』는 어떤 내용을 담고 있나?', o: ['지방 관리가 지켜야 할 바른 자세', '농사 짓는 방법', '한글 사용법', '군사 훈련법'], a: 0,
        e: '목민심서는 지방 수령이 백성을 다스리며 지켜야 할 도리와 실무를 정리한 책입니다.' },
      { q: '유럽연합(EU) 여러 나라가 함께 쓰는 화폐는?', o: ['유로', '파운드', '프랑', '달러'], a: 0,
        e: '유로(EUR)는 유로존 회원국이 공동으로 사용하는 화폐입니다.' },
      { q: '우리나라에서 가장 긴 강은?', o: ['낙동강', '한강', '금강', '대동강'], a: 0,
        e: '낙동강이 약 510km로 가장 길고 한강이 약 494km로 그 뒤를 잇습니다.' }
    ],

    arts: [
      { q: '베토벤 교향곡 9번 4악장 \'환희의 송가\' 가사를 쓴 시인은?', o: ['실러', '괴테', '하이네', '릴케'], a: 0,
        e: '실러의 시 \'환희에 부쳐\'를 가사로 썼습니다.' },
      { q: '\'모나리자\'를 그린 화가는?', o: ['레오나르도 다빈치', '미켈란젤로', '라파엘로', '보티첼리'], a: 0,
        e: '레오나르도 다빈치의 대표작으로 파리 루브르 박물관에 있습니다.' },
      { q: '축구 경기에서 한 팀이 뛰는 선수 수는?', o: ['11명', '10명', '12명', '9명'], a: 0,
        e: '골키퍼를 포함해 11명이며, 7명 미만이면 경기를 진행할 수 없습니다.' },
      { q: '야구 경기의 정규 이닝 수는?', o: ['9회', '7회', '10회', '8회'], a: 0,
        e: '정규 경기는 9회까지이며 동점이면 연장전을 합니다.' },
      { q: '배구 코트에서 한 팀이 뛰는 선수 수는?', o: ['6명', '5명', '7명', '4명'], a: 0,
        e: '배구는 한 팀 6명이 코트에 서고 로테이션으로 자리를 돕니다.' },
      { q: '올림픽 오륜기의 다섯 고리가 상징하는 것은?', o: ['세계 5개 대륙의 단결', '5개 경기 종목', '5개 창설국', '5가지 올림픽 정신'], a: 0,
        e: '오륜기는 유럽·아시아·아프리카·아메리카·오세아니아의 단결을 뜻합니다.' },
      { q: '판소리 다섯 마당에 속하지 않는 것은?', o: ['장끼전', '춘향가', '심청가', '수궁가'], a: 0,
        e: '판소리 다섯 마당은 춘향가·심청가·흥보가·수궁가·적벽가입니다.' },
      { q: '우리나라 전통 현악기 거문고의 줄 수는?', o: ['6줄', '7줄', '12줄', '5줄'], a: 0,
        e: '거문고는 6개의 줄을 뜯어 연주하는 대표적인 현악기입니다.' },
      { q: '인상주의 화풍을 이끈 \'인상·해돋이\'의 작가는?', o: ['모네', '마네', '르누아르', '고흐'], a: 0,
        e: '클로드 모네의 \'인상·해돋이\'에서 인상주의라는 이름이 나왔습니다.' },
      { q: '태권도가 올림픽 정식 종목으로 채택된 대회는?', o: ['2000년 시드니', '1988년 서울', '1992년 바르셀로나', '2004년 아테네'], a: 0,
        e: '1988 서울 대회에서 시범 종목이었고, 2000 시드니 대회부터 정식 종목이 되었습니다.' },
      { q: '바흐가 활동한 서양 음악사의 시대는?', o: ['바로크', '고전', '낭만', '현대'], a: 0,
        e: '바흐는 17~18세기 바로크 시대를 대표하는 작곡가입니다.' },
      { q: '농구에서 자유투 1개를 성공했을 때 얻는 점수는?', o: ['1점', '2점', '3점', '0.5점'], a: 0,
        e: '자유투는 1점, 일반 야투는 2점, 3점 선 밖의 슛은 3점입니다.' },
      { q: '미켈란젤로의 천장화 \'천지창조\'가 있는 곳은?', o: ['시스티나 성당', '루브르 박물관', '대영 박물관', '우피치 미술관'], a: 0,
        e: '바티칸의 시스티나 성당 천장에 4년에 걸쳐 그린 작품입니다.' },
      { q: '마라톤의 공식 거리는?', o: ['42.195km', '40km', '21.0975km', '50km'], a: 0,
        e: '42.195km가 정식 거리이고 절반인 21.0975km는 하프마라톤입니다.' },
      { q: '우리나라 전통 악기 대금은 어떤 종류에 속하나?', o: ['관악기', '현악기', '타악기', '전자악기'], a: 0,
        e: '대금은 대나무로 만든 가로 부는 관악기입니다.' }
    ]
  };

  /* =========================================================
     3. 도우미
     ========================================================= */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function pretty(s) {
    return String(s).replace(/'([^']{1,60})'/g, '\u201C$1\u201D');
  }

  function subjectById(id) {
    for (var i = 0; i < SUBJECTS.length; i++) if (SUBJECTS[i].id === id) return SUBJECTS[i];
    return SUBJECTS[7];
  }

  /* 문제 한 벌 준비: 보기 순서를 섞고 정답 위치를 다시 계산 */
  function prepare(item) {
    var idx = shuffle([0, 1, 2, 3]);
    var options = idx.map(function (k) { return pretty(item.o[k]); });
    return { q: pretty(item.q), o: options, a: idx.indexOf(item.a), e: pretty(item.e) };
  }

  function poolOf(subjectId) {
    if (subjectId === 'all') {
      var all = [];
      Object.keys(BANK).forEach(function (k) {
        BANK[k].forEach(function (item) { all.push({ src: k, item: item }); });
      });
      return shuffle(all).map(function (x) { return prepare(x.item); });
    }
    return shuffle(BANK[subjectId] || BANK.math).map(prepare);
  }

  function pointsFor(elapsedMs) {
    var total = Q_TIME * 1000;
    var left = Math.max(0, total - Math.max(0, elapsedMs));
    return 500 + Math.round(500 * left / total);
  }

  var toastTimer = null;
  function toast(msg) {
    var el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-on'); }, 2600);
  }

  function fmtClock(ms) {
    var s = Math.round(ms / 1000);
    var m = Math.floor(s / 60);
    return (m < 10 ? '0' : '') + m + ':' + ((s % 60) < 10 ? '0' : '') + (s % 60);
  }

  var SHAPE_CLASS = ['sv-shape-tri', 'sv-shape-dia', 'sv-shape-cir', 'sv-shape-sqr'];

  function renderOptions(container, q, onPick, opts) {
    opts = opts || {};
    container.innerHTML = '';
    q.o.forEach(function (text, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'sv-tile';
      b.setAttribute('data-i', String(i));
      var shape = document.createElement('span');
      shape.className = 'sv-shape ' + SHAPE_CLASS[i];
      shape.setAttribute('aria-hidden', 'true');
      var span = document.createElement('span');
      span.className = 'sv-tile-text';
      span.textContent = text;
      b.appendChild(shape);
      b.appendChild(span);
      if (opts.counts) {
        var c = document.createElement('span');
        c.className = 'sv-tile-count';
        c.setAttribute('data-count', String(i));
        c.textContent = '0';
        b.appendChild(c);
      }
      b.addEventListener('click', function () { onPick(i); });
      container.appendChild(b);
    });
  }

  function markAnswer(container, picked, correct, revealAll) {
    $$('.sv-tile', container).forEach(function (b) {
      var i = Number(b.getAttribute('data-i'));
      b.disabled = true;
      if (i === correct) b.classList.add('is-correct');
      else if (revealAll) b.classList.add('is-dim');
      if (i === picked && i !== correct) b.classList.add('is-wrong');
      if (i === picked) b.classList.add('is-picked');
    });
  }

  /* =========================================================
     4. 타이머
     ========================================================= */
  function makeTimer(box, numEl, seconds, onEnd) {
    var endAt = Date.now() + seconds * 1000;
    var done = false;
    function stop() { done = true; clearInterval(id); }
    function tick() {
      if (done) return;
      var left = Math.max(0, endAt - Date.now());
      var ratio = left / (seconds * 1000);
      box.style.setProperty('--left', (ratio * 100).toFixed(1));
      numEl.textContent = String(Math.ceil(left / 1000));
      box.classList.toggle('is-urgent', left <= 5000);
      if (left <= 0) { stop(); if (onEnd) onEnd(); }
    }
    var id = setInterval(tick, 100);
    tick();
    return { stop: stop, startedAt: endAt - seconds * 1000 };
  }

  /* =========================================================
     5. 화면 전환
     ========================================================= */
  var VIEWS = ['home', 'solo', 'host', 'player'];
  var currentView = 'home';

  function showView(name) {
    VIEWS.forEach(function (v) {
      var el = $('#view' + v.charAt(0).toUpperCase() + v.slice(1));
      if (el) el.classList.toggle('is-active', v === name);
    });
    currentView = name;
    document.body.classList.toggle('sv-in-app', name !== 'home');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function goHome(silent) {
    if (!silent) {
      var busy = (solo.running) || (live.role === 'host' && live.phase !== 'lobby' && live.phase !== 'idle');
      if (busy && !window.confirm('진행 중인 게임을 나가시겠습니까?')) return;
    }
    stopSolo();
    closeLive();
    showView('home');
  }

  /* =========================================================
     6. 홈 화면 그리기
     ========================================================= */
  function renderSubjectGrid() {
    var grid = $('#subjectGrid');
    if (!grid) return;
    grid.innerHTML = '';
    SUBJECTS.forEach(function (s) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'sv-subj' + (s.id === 'all' ? ' sv-subj-all' : '');
      b.setAttribute('data-subject', s.id);
      b.innerHTML =
        '<span class="sv-subj-ico" aria-hidden="true">' + esc(s.mark) + '</span>' +
        '<b>' + esc(s.name) + '</b>' +
        '<span>' + esc(s.tag) + '</span>' +
        '<i>Start</i>';
      b.addEventListener('click', function () { openSolo(s.id); });
      grid.appendChild(b);
    });
  }

  /* =========================================================
     7. 개인전 서바이벌
     ========================================================= */
  var solo = {
    subject: null, pool: [], round: 1, idx: 0, q: null,
    score: 0, streak: 0, maxStreak: 0,
    roundCorrect: 0, totalCorrect: 0,
    answered: false, timer: null, qStart: 0,
    nickname: '', running: false, startedAt: 0, subjectCorrect: {}
  };

  var soloEls = {};

  function cacheSoloEls() {
    soloEls = {
      name: $('#soloSubjectName'), score: $('#soloScore'),
      setup: $('#soloSetup'), setupTitle: $('#soloSetupTitle'), setupDesc: $('#soloSetupDesc'),
      nick: $('#soloNickname'), start: $('#soloStartBtn'),
      play: $('#soloPlay'), roundChip: $('#soloRoundChip'), qCount: $('#soloQCount'),
      timer: $('#soloTimer'), timerNum: $('#soloTimerNum'), bar: $('#soloBarFill'),
      question: $('#soloQuestion'), options: $('#soloOptions'),
      feedback: $('#soloFeedback'), fbTitle: $('#soloFbTitle'), fbPoints: $('#soloFbPoints'),
      fbText: $('#soloFbText'), next: $('#soloNextBtn'),
      roundScreen: $('#soloRoundScreen'), roundResult: $('#soloRoundResult'),
      final: $('#soloFinal'), cert: $('#certCanvas'), certNote: $('#certNote'),
      certSave: $('#certSaveBtn'), again: $('#soloAgainBtn'), subjectGrid: null
    };
  }

  function openSolo(subjectId) {
    if (!soloEls.start) cacheSoloEls();
    closeLive();
    solo.subject = subjectId;
    var s = subjectById(subjectId);
    soloEls.name.textContent = s.name;
    soloEls.setupTitle.textContent = s.name + ' · 도전 준비';
    soloEls.setupDesc.textContent = s.tag + ' · 3개 관문 15문항, 문항당 15초.';
    soloEls.nick.value = localStorage.getItem('pec-sv-nick') || '';
    soloEls.score.textContent = '0';
    showView('solo');
    soloEls.setup.classList.add('is-active');
    soloEls.play.classList.remove('is-active');
    soloEls.roundScreen.classList.remove('is-active');
    soloEls.final.classList.remove('is-active');
    setTimeout(function () { soloEls.nick.focus(); }, 120);
  }

  function startSoloRun() {
    var nick = (soloEls.nick.value || '').trim() || '도전자';
    localStorage.setItem('pec-sv-nick', nick);
    solo.nickname = nick.slice(0, 12);
    solo.pool = poolOf(solo.subject).slice(0, 15);
    solo.round = 1; solo.idx = 0;
    solo.score = 0; solo.streak = 0; solo.maxStreak = 0;
    solo.totalCorrect = 0;
    solo.running = true;
    solo.startedAt = Date.now();
    soloEls.setup.classList.remove('is-active');
    startRound();
  }

  function startRound() {
    solo.idx = 0;
    solo.roundCorrect = 0;
    soloEls.score.textContent = String(solo.score);
    soloEls.roundScreen.classList.remove('is-active');
    soloEls.final.classList.remove('is-active');
    soloEls.play.classList.add('is-active');
    window.scrollTo({ top: 0, behavior: 'auto' });
    renderSoloQuestion();
  }

  function renderSoloQuestion() {
    var q = solo.pool[(solo.round - 1) * PER_ROUND + solo.idx];
    solo.q = q;
    solo.answered = false;
    soloEls.roundChip.textContent = solo.round + '라운드';
    soloEls.qCount.textContent = (solo.idx + 1) + ' / ' + PER_ROUND;
    soloEls.bar.style.width = ((solo.idx) / PER_ROUND * 100) + '%';
    soloEls.question.textContent = q.q;
    soloEls.feedback.classList.remove('is-on');
    soloEls.next.textContent = (solo.idx === PER_ROUND - 1) ? '라운드 결과 보기' : '다음 문제';

    renderOptions(soloEls.options, q, answerSolo, {});

    if (solo.timer) solo.timer.stop();
    solo.qStart = Date.now();
    solo.timer = makeTimer(soloEls.timer, soloEls.timerNum, Q_TIME, function () {
      if (!solo.answered) answerSolo(-1);
    });
  }

  function answerSolo(choice) {
    if (solo.answered) return;
    solo.answered = true;
    if (solo.timer) solo.timer.stop();

    var q = solo.q;
    var elapsed = Date.now() - solo.qStart;
    var correct = choice === q.a;
    var gained = 0;

    if (correct) {
      gained = pointsFor(elapsed);
      solo.streak += 1;
      solo.maxStreak = Math.max(solo.maxStreak, solo.streak);
      if (solo.streak >= 2) {
        var bonus = Math.min(200, 50 * (solo.streak - 1));
        gained += bonus;
      }
      solo.score += gained;
      solo.roundCorrect += 1;
      solo.totalCorrect += 1;
    } else {
      solo.streak = 0;
    }

    soloEls.score.textContent = String(solo.score);
    soloEls.bar.style.width = ((solo.idx + 1) / PER_ROUND * 100) + '%';
    markAnswer(soloEls.options, choice, q.a, true);

    soloEls.fbTitle.textContent = correct
      ? '정답입니다'
      : (choice === -1 ? '시간 초과' : '아쉽게 틀렸습니다');
    soloEls.fbTitle.className = 'sv-fb-title ' + (correct ? 'is-ok' : 'is-no');
    soloEls.fbPoints.textContent = correct
      ? '+' + gained + '점' + (solo.streak >= 2 ? ' · 콤보 ' + solo.streak : '')
      : '+0점';
    soloEls.fbText.innerHTML = '<b>정답</b> ' + esc(q.o[q.a]) + ' — ' + esc(q.e);
    soloEls.feedback.classList.add('is-on');
    soloEls.next.focus({ preventScroll: true });
  }

  function nextSolo() {
    if (!solo.answered) return;
    if (solo.idx < PER_ROUND - 1) {
      solo.idx += 1;
      renderSoloQuestion();
      return;
    }
    showRoundResult();
  }

  function showRoundResult() {
    var passed = solo.roundCorrect >= PASS_LINE;
    var isFinal = solo.round === 3;
    if (passed && isFinal) { showSoloFinal(); return; }

    var s = subjectById(solo.subject);
    var html = '';
    html += '<p class="sv-result-mark">Round ' + solo.round + ' Result</p>';
    html += '<h2 class="' + (passed ? 'is-pass' : 'is-fail') + '">' + (passed ? '관문 통과' : '탈락') + '</h2>';
    html += '<p class="sv-result-lead">' + (passed
      ? '다음 관문이 열렸습니다. ' + (solo.round === 2 ? '마지막 결승 라운드입니다.' : '2라운드에 도전합니다.')
      : '5문항 중 4문항 이상을 맞혀야 다음 관문으로 갈 수 있습니다. 이번 라운드만 다시 풀 수 있습니다.') + '</p>';
    html += '<div class="sv-stats">';
    html += '<div class="sv-stat"><b>' + solo.roundCorrect + '/' + PER_ROUND + '</b><span>라운드 정답</span></div>';
    html += '<div class="sv-stat"><b>' + solo.score + '</b><span>누적 점수</span></div>';
    html += '<div class="sv-stat"><b>' + solo.maxStreak + '</b><span>최고 콤보</span></div>';
    html += '</div>';
    html += '<div class="sv-result-actions">';
    if (passed) {
      html += '<button class="sv-btn sv-btn-gold sv-btn-block" type="button" data-next-round>' + (solo.round + 1) + '라운드 시작</button>';
    } else {
      html += '<button class="sv-btn sv-btn-gold sv-btn-block" type="button" data-retry-round>이번 라운드 다시 도전</button>';
      html += '<button class="sv-btn sv-btn-ghost sv-btn-block" type="button" data-restart>처음부터 다시</button>';
    }
    html += '<button class="sv-btn sv-btn-text sv-btn-block" type="button" data-home>그만하기</button>';
    html += '</div>';
    html += '<p class="sv-note">' + esc(s.name) + ' · ' + (solo.round < 3 ? '3라운드 결승까지 남았습니다.' : '') + '</p>';

    soloEls.roundResult.innerHTML = html;
    soloEls.play.classList.remove('is-active');
    soloEls.roundScreen.classList.add('is-active');
    window.scrollTo({ top: 0, behavior: 'auto' });

    var nr = $('[data-next-round]', soloEls.roundResult);
    if (nr) nr.addEventListener('click', function () {
      solo.round += 1;
      startRound();
    });
    var rr = $('[data-retry-round]', soloEls.roundResult);
    if (rr) rr.addEventListener('click', function () {
      solo.streak = 0;
      startRound();
    });
    var rs = $('[data-restart]', soloEls.roundResult);
    if (rs) rs.addEventListener('click', function () { startSoloRun(); });
    var gh = $('[data-home]', soloEls.roundResult);
    if (gh) gh.addEventListener('click', function () { goHome(true); });
  }

  function makeCertCode() {
    var letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    var out = '';
    for (var i = 0; i < 4; i++) out += letters.charAt(Math.floor(Math.random() * letters.length));
    return 'PEC-SV-' + out + '-' + String(Math.floor(Math.random() * 9000) + 1000);
  }

  function showSoloFinal() {
    solo.running = false;
    if (solo.timer) solo.timer.stop();
    var s = subjectById(solo.subject);
    var perfect = solo.roundCorrect === PER_ROUND && solo.totalCorrect >= 14;
    var code = makeCertCode();
    var elapsed = Date.now() - solo.startedAt;
    var best = Number(localStorage.getItem('pec-sv-best') || 0);
    if (solo.score > best) localStorage.setItem('pec-sv-best', String(solo.score));

    soloEls.play.classList.remove('is-active');
    soloEls.roundScreen.classList.remove('is-active');
    soloEls.final.classList.add('is-active');
    window.scrollTo({ top: 0, behavior: 'auto' });

    drawCertificate({
      name: solo.nickname,
      subject: s.name,
      score: solo.score,
      correct: solo.totalCorrect,
      total: 15,
      time: fmtClock(elapsed),
      code: code,
      perfect: perfect
    });

    soloEls.certNote.textContent = perfect
      ? '만점 없이 완주한 기록은 아니지만, 결승까지 통과했습니다. 인증 카드를 저장해 톡톡으로 보내 주세요.'
      : '인증 카드를 저장해 네이버 톡톡으로 보내 주시면 확인해 드립니다.';
    if (perfect) soloEls.certNote.textContent = '결승 라운드 만점 · 전 라운드 통과! 인증 카드를 저장해 톡톡으로 보내 주세요.';

    soloEls.cert.dataset.code = code;
    soloEls.cert.dataset.filename = '파워교육컨설팅_생존인증_' + s.name.replace(/[^\w가-힣]/g, '') + '.png';
  }

  /* ---------- 인증 카드 캔버스 ---------- */
  function drawCertificate(d) {
    var cv = soloEls.cert;
    if (!cv || !cv.getContext) return;
    var ctx = cv.getContext('2d');
    var W = cv.width, H = cv.height;

    var g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#0A1830');
    g.addColorStop(.55, '#081426');
    g.addColorStop(1, '#050F1E');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    var rg = ctx.createRadialGradient(W / 2, -80, 40, W / 2, -80, H * 1.1);
    rg.addColorStop(0, 'rgba(214,179,106,.26)');
    rg.addColorStop(1, 'rgba(214,179,106,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = 'rgba(214,179,106,.95)';
    ctx.lineWidth = 3;
    ctx.strokeRect(26, 26, W - 52, H - 52);
    ctx.strokeStyle = 'rgba(214,179,106,.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(40, 40, W - 80, H - 80);

    ctx.textAlign = 'center';

    ctx.fillStyle = 'rgba(231,207,156,.85)';
    ctx.font = '500 15px "Cormorant Garamond", Georgia, serif';
    ctx.fillText('P O W E R   E D U C A T I O N   C O N S U L T I N G', W / 2, 92);

    ctx.fillStyle = '#D6B36A';
    ctx.font = '600 15px "Noto Sans KR", sans-serif';
    ctx.fillText('S U R V I V A L   Q U I Z   B A T T L E', W / 2, 120);

    ctx.fillStyle = 'rgba(214,179,106,.5)';
    ctx.fillRect(W / 2 - 60, 138, 120, 1);

    ctx.fillStyle = '#FAF8F3';
    ctx.font = '600 42px "Noto Serif KR", serif';
    ctx.fillText('생존 인증 카드', W / 2, 208);

    ctx.fillStyle = '#D6B36A';
    ctx.font = '500 20px "Noto Sans KR", sans-serif';
    ctx.fillText(d.subject + ' · 3개 관문 통과' + (d.perfect ? ' · 결승 만점' : ''), W / 2, 248);

    ctx.fillStyle = '#FAF8F3';
    ctx.font = '600 54px "Noto Serif KR", serif';
    ctx.fillText(d.name, W / 2, 340);

    ctx.strokeStyle = 'rgba(214,179,106,.34)';
    ctx.beginPath();
    ctx.moveTo(300, 372);
    ctx.lineTo(W - 300, 372);
    ctx.stroke();

    var cols = [
      { label: '총점', value: String(d.score) },
      { label: '정답', value: d.correct + ' / ' + d.total },
      { label: '소요 시간', value: d.time }
    ];
    cols.forEach(function (c, i) {
      var x = W / 2 + (i - 1) * 220;
      ctx.fillStyle = '#E7CF9C';
      ctx.font = '500 14px "Noto Sans KR", sans-serif';
      ctx.fillText(c.label, x, 418);
      ctx.fillStyle = '#FAF8F3';
      ctx.font = '600 30px "Cormorant Garamond", "Noto Serif KR", serif';
      ctx.fillText(c.value, x, 456);
    });

    ctx.fillStyle = 'rgba(250,248,243,.5)';
    ctx.font = '400 15px "Noto Sans KR", sans-serif';
    ctx.fillText('위 도전자는 파워교육컨설팅 서바이벌 퀴즈배틀의 3개 관문을 모두 통과하였음을 인증합니다.', W / 2, 524);

    ctx.fillStyle = 'rgba(214,179,106,.9)';
    ctx.font = '500 17px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(d.code, W / 2, 576);

    var today = new Date();
    var dateStr = today.getFullYear() + '. ' + (today.getMonth() + 1) + '. ' + today.getDate() + '.';
    ctx.fillStyle = 'rgba(250,248,243,.55)';
    ctx.font = '400 15px "Noto Sans KR", sans-serif';
    ctx.fillText(dateStr, W / 2 - 150, 608);
    ctx.fillText('파워교육컨설팅 대표 김미경', W / 2 + 150, 608);

    ctx.strokeStyle = 'rgba(214,179,106,.28)';
    ctx.beginPath();
    ctx.moveTo(W / 2 + 40, 618);
    ctx.lineTo(W / 2 + 260, 618);
    ctx.stroke();

    ctx.fillStyle = 'rgba(250,248,243,.34)';
    ctx.font = '400 13px "Noto Sans KR", sans-serif';
    ctx.fillText('powereduc-kr.github.io/survival', W / 2, 650);

    // PEC 엠블럼 (이미지 대신 직접 그려 캔버스가 오염되지 않게 합니다)
    ctx.strokeStyle = 'rgba(214, 179, 106, .9)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(78, 78, 25, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(214, 179, 106, .35)';
    ctx.beginPath();
    ctx.arc(78, 78, 21, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#D6B36A';
    ctx.font = '600 15px "Cormorant Garamond", Georgia, serif';
    ctx.fillText('PEC', 78, 84);
  }

  function saveCertificate() {
    var cv = soloEls.cert;
    if (!cv) return;
    try {
      cv.toBlob(function (blob) {
        if (!blob) { toast('이미지를 만들지 못했습니다. 화면을 캡처해 주세요.'); return; }
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = cv.dataset.filename || '파워교육컨설팅_생존인증.png';
        document.body.appendChild(a);
        a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
        toast('인증 카드를 저장했습니다.');
      }, 'image/png');
    } catch (e) {
      toast('이미지를 저장할 수 없습니다. 화면을 캡처해 주세요.');
    }
  }

  function stopSolo() {
    if (solo.timer) { solo.timer.stop(); solo.timer = null; }
    solo.running = false;
  }

  /* =========================================================
     8. 단체전 — 공통
     ========================================================= */
  var live = {
    role: null,          // 'host' | 'player'
    phase: 'idle',       // idle | lobby | countdown | question | reveal | final
    subjectId: 'all',
    count: 5,
    pin: '',
    peer: null,
    conns: {},
    players: [],         // host: {id, name, score, correct, streak, send, bot, lastDelta}
    questions: [],
    qIndex: -1,
    answered: {},        // host: id -> {choice, elapsed}
    timer: null,
    qStart: 0,
    me: { id: null, name: '', score: 0, correct: 0, choice: null, answerOk: false, lastDelta: 0 },
    botTimers: []
  };

  var els = {};
  function cacheLiveEls() {
    els = {
      hostSetup: $('#hostSetup'), hostSubjects: $('#hostSubjects'), hostCounts: $('#hostCounts'),
      hostCreate: $('#hostCreateBtn'), hostDemo: $('#hostDemoBtn'), hostSetupNote: $('#hostSetupNote'),
      hostLobby: $('#hostLobby'), hostPin: $('#hostPin'), hostPinSub: $('#hostPinSub'),
      hostJoinUrl: $('#hostJoinUrl'), hostCopy: $('#hostCopyBtn'),
      hostPlayers: $('#hostPlayers'), hostCount: $('#hostCount'), hostEmpty: $('#hostEmpty'),
      hostStart: $('#hostStartBtn'), hostClose: $('#hostCloseBtn'), hostDemoAdd: $('#hostDemoAddBtn'),
      hostLobbyNote: $('#hostLobbyNote'), hostRoomState: $('#hostRoomState'),
      hostPlay: $('#hostPlay'), hostQMeta: $('#hostQMeta'), hostAnswered: $('#hostAnswered'),
      hostTimer: $('#hostTimer'), hostTimerNum: $('#hostTimerNum'), hostBar: $('#hostBarFill'),
      hostQuestion: $('#hostQuestion'), hostOptions: $('#hostOptions'),
      hostReveal: $('#hostReveal'), hostExplain: $('#hostExplain'), hostBoard: $('#hostBoard'),
      hostBoardMeta: $('#hostBoardMeta'), hostNext: $('#hostNextBtn'),
      hostFinal: $('#hostFinal'), hostFinalTitle: $('#hostFinalTitle'), hostPodium: $('#hostPodium'),
      hostFinalList: $('#hostFinalList'), hostAgain: $('#hostAgainBtn'), hostEnd: $('#hostEndBtn'),
      playerJoin: $('#playerJoin'), playerPin: $('#playerPin'), playerName: $('#playerName'),
      playerJoinBtn: $('#playerJoinBtn'), playerJoinMsg: $('#playerJoinMsg'),
      playerLobby: $('#playerLobby'), playerWaitText: $('#playerWaitText'),
      playerRoomInfo: $('#playerRoomInfo'), playerList: $('#playerList'), playerMeName: $('#playerMeName'),
      playerPlay: $('#playerPlay'), playerQMeta: $('#playerQMeta'), playerScoreLive: $('#playerScoreLive'),
      playerTimer: $('#playerTimer'), playerTimerNum: $('#playerTimerNum'), playerBar: $('#playerBarFill'),
      playerQuestion: $('#playerQuestion'), playerOptions: $('#playerOptions'),
      playerAnswerState: $('#playerAnswerState'), playerRoomState: $('#playerRoomState'),
      playerReveal: $('#playerReveal'), prVerdict: $('#prVerdict'), prPoints: $('#prPoints'),
      prAnswer: $('#prAnswer'), prRank: $('#prRank'), prGap: $('#prGap'), prExplain: $('#prExplain'),
      prBoard: $('#prBoard'), prBoardMeta: $('#prBoardMeta'),
      playerFinal: $('#playerFinal'), pfTitle: $('#pfTitle'), pfRank: $('#pfRank'),
      pfScore: $('#pfScore'), pfCorrect: $('#pfCorrect'), pfPodium: $('#pfPodium'), pfAgain: $('#pfAgain'),
      countdown: $('#countdown'), cdNum: $('#cdNum')
    };
  }

  function setLiveStep(step) {
    var map = { setup: 'hostSetup', lobby: 'hostLobby', play: 'hostPlay', final: 'hostFinal' };
    if (live.role === 'host') {
      Object.keys(map).forEach(function (k) {
        var el = els[map[k]];
        if (el) el.classList.toggle('is-active', k === step);
      });
      if (step === 'play') els.hostPlay.classList.add('is-active');
    } else {
      ['playerJoin', 'playerLobby', 'playerPlay', 'playerReveal', 'playerFinal'].forEach(function (k) {
        var el = els[k];
        if (!el) return;
        var on = (k === 'playerJoin' && step === 'setup') ||
                 (k === 'playerLobby' && step === 'lobby') ||
                 (k === 'playerPlay' && step === 'play') ||
                 (k === 'playerReveal' && step === 'reveal') ||
                 (k === 'playerFinal' && step === 'final');
        el.classList.toggle('is-active', on);
      });
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function randomPin() {
    var s = '';
    for (var i = 0; i < 6; i++) s += String(Math.floor(Math.random() * 10));
    return s;
  }

  /* ---------- PeerJS 로더 ---------- */
  var peerLoadPromise = null;
  function loadPeerLib() {
    if (window.Peer) return Promise.resolve(window.Peer);
    if (peerLoadPromise) return peerLoadPromise;
    peerLoadPromise = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = PEER_CDN;
      s.async = true;
      s.onload = function () {
        if (window.Peer) resolve(window.Peer);
        else reject(new Error('PeerJS를 불러오지 못했습니다.'));
      };
      s.onerror = function () { reject(new Error('실시간 연결 모듈을 불러오지 못했습니다.')); };
      document.head.appendChild(s);
      setTimeout(function () {
        if (!window.Peer) reject(new Error('실시간 연결 모듈 응답이 없습니다.'));
      }, 9000);
    });
    return peerLoadPromise;
  }

  /* Firebase 연동 지점 (설정을 채우면 이 함수로 같은 규약을 쓸 수 있습니다) */
  function createFirebaseTransport(pin, role) {
    if (!FIREBASE_CONFIG) return null;
    // 실제 연동 시: firebase-app / firebase-database 스크립트를 불러온 뒤
    // rooms/{pin}/messages 에 push 하고 onChildAdded 로 받아 아래 규약으로 넘깁니다.
    // { send(obj), onData(fn), close() } 형태의 객체를 돌려주면 게임 엔진은 그대로 동작합니다.
    return null;
  }

  /* =========================================================
     9. 방장
     ========================================================= */
  function openHost() {
    if (!els.hostSetup) cacheLiveEls();
    closeLive();
    live.role = 'host';
    live.phase = 'idle';
    showView('host');
    renderHostSubjects();
    setLiveStep('setup');
    els.hostRoomState.textContent = '대기';
    els.hostCreate.disabled = false;
    els.hostCreate.textContent = '방 만들기';
    els.hostDemo.disabled = false;
    els.hostSetupNote.textContent = '참가자는 같은 주소에서 PIN을 입력해 입장합니다. 방장 화면은 게임이 끝날 때까지 켜 두세요.';
  }

  function renderHostSubjects() {
    if (!els.hostSubjects) return;
    els.hostSubjects.innerHTML = '';
    SUBJECTS.forEach(function (s) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'sv-chip' + (s.id === live.subjectId ? ' is-on' : '');
      b.setAttribute('data-subject', s.id);
      b.textContent = s.name;
      b.addEventListener('click', function () {
        live.subjectId = s.id;
        $$('.sv-chip', els.hostSubjects).forEach(function (x) { x.classList.remove('is-on'); });
        b.classList.add('is-on');
      });
      els.hostSubjects.appendChild(b);
    });
  }

  function createRoom(demo) {
    live.phase = 'lobby';
    live.count = Number($('.sv-chip.is-on', els.hostCounts) ? $('.sv-chip.is-on', els.hostCounts).getAttribute('data-count') : 5) || 5;
    live.players = [];
    live.conns = {};
    live.questions = poolOf(live.subjectId).slice(0, live.count);
    live.qIndex = -1;
    live.answered = {};

    els.hostCreate.disabled = true;
    els.hostDemo.disabled = true;

    if (demo) {
      setLiveStep('lobby');
      els.hostCreate.disabled = false;
      els.hostCreate.textContent = '방 만들기';
      els.hostDemo.disabled = false;
      els.hostRoomState.textContent = '연습 중';
      els.hostPin.textContent = '연습';
      els.hostPinSub.textContent = '봇 3명과 진행하는 연습 모드입니다. 실제 게임에서는 이 자리에 6자리 PIN이 표시됩니다.';
      els.hostJoinUrl.textContent = '연습 모드 — 실제 게임은 방 만들기 → PIN 공유로 진행합니다';
      els.hostCopy.style.display = 'none';
      addBots(3);
      finishLobbySetup();
      return;
    }

    if (createFirebaseTransport()) {
      // Firebase 경로를 채운 경우 여기서 방을 엽니다. (기본은 PeerJS)
    }

    els.hostCreate.textContent = '방 여는 중…';
    openHostPeer(0);
  }

  function openHostPeer(attempt) {
    loadPeerLib().then(function (Peer) {
      var pin = randomPin();
      var peer;
      try {
        peer = new Peer(PEER_PREFIX + pin, { debug: 1, config: PEER_CONFIG });
      } catch (e) {
        failHostPeer(e && e.message);
        return;
      }
      live.peer = peer;
      var settled = false;

      var failTimer = setTimeout(function () {
        if (settled) return;
        settled = true;
        failHostPeer('실시간 연결이 지연되고 있습니다.');
      }, 14000);

      peer.on('open', function () {
        if (settled) return;
        settled = true;
        clearTimeout(failTimer);
        live.pin = pin;
        els.hostPin.textContent = pin;
        els.hostPinSub.textContent = '참가자 화면에서 이 6자리를 입력하세요';
        els.hostJoinUrl.textContent = location.host + '/survival/';
        els.hostCopy.style.display = '';
        els.hostRoomState.textContent = '방 열림';
        setLiveStep('lobby');
        finishLobbySetup();
        els.hostCreate.disabled = false;
        els.hostCreate.textContent = '방 만들기';
        els.hostDemo.disabled = false;
      });

      peer.on('connection', function (conn) { attachHostConn(conn); });

      peer.on('error', function (err) {
        var type = err && err.type;
        if (type === 'unavailable-id' && attempt < 3) {
          try { peer.destroy(); } catch (e) {}
          clearTimeout(failTimer);
          openHostPeer(attempt + 1);
          return;
        }
        if (!settled) {
          settled = true;
          clearTimeout(failTimer);
          failHostPeer((err && err.message) || '연결 오류');
        } else if (type === 'network' || type === 'server-error' || type === 'socket-error') {
          els.hostLobbyNote.textContent = '연결이 불안정합니다. 새로고침하거나 봇 연습으로 진행해 주세요.';
        }
      });

      peer.on('disconnected', function () {
        try { peer.reconnect(); } catch (e) {}
      });
    }).catch(function (err) {
      failHostPeer(err && err.message);
    });
  }

  function failHostPeer(reason) {
    live.phase = 'idle';
    els.hostCreate.disabled = false;
    els.hostCreate.textContent = '방 만들기';
    els.hostDemo.disabled = false;
    setLiveStep('setup');
    els.hostSetupNote.textContent = '실시간 방을 열지 못했습니다(' + (reason || '연결 오류') + '). 잠시 후 다시 시도하거나, 아래 봇 연습으로 진행해 보세요.';
    toast('실시간 방을 열지 못했습니다. 봇 연습으로 먼저 확인해 보세요.');
  }

  function finishLobbySetup() {
    els.hostStart.disabled = live.players.length === 0;
    els.hostLobbyNote.textContent = live.players.length
      ? '모두 입장하면 게임을 시작하세요. 시작과 동시에 참가자 화면이 문제로 바뀝니다.'
      : '참가자가 한 명 이상 입장하면 시작할 수 있습니다. 휴대폰이 2대라면 한 대로 PIN에 접속해 실제 화면을 확인해 보세요. 혼자라면 봇 3명을 추가하세요.';
    renderLobbyList();
  }

  function renderLobbyList() {
    if (!els.hostPlayers) return;
    els.hostPlayers.innerHTML = '';
    if (!live.players.length) {
      var li = document.createElement('li');
      li.className = 'sv-player-empty';
      li.id = 'hostEmpty';
      li.innerHTML = '아직 입장한 참가자가 없습니다.<br>참가자 화면에서 PIN을 입력하면 이곳에 나타납니다.';
      els.hostPlayers.appendChild(li);
    } else {
      live.players.forEach(function (p) {
        var li = document.createElement('li');
        li.textContent = p.name;
        els.hostPlayers.appendChild(li);
      });
    }
    els.hostCount.textContent = String(live.players.length);
    els.hostStart.disabled = live.players.length === 0 || live.phase !== 'lobby';
  }

  function attachHostConn(conn) {
    conn.on('open', function () {
      live.conns[conn.peer] = conn;
    });
    conn.on('data', function (data) { hostOnData(conn, data); });
    conn.on('close', function () {
      delete live.conns[conn.peer];
      removePlayer(conn.peer);
    });
    conn.on('error', function () {
      delete live.conns[conn.peer];
      removePlayer(conn.peer);
    });
  }

  function hostBroadcast(msg) {
    live.players.forEach(function (p) {
      if (p.send) { try { p.send(msg); } catch (e) {} }
    });
  }

  function playerFromConn(conn) {
    for (var i = 0; i < live.players.length; i++) if (live.players[i].id === conn.peer) return live.players[i];
    return null;
  }

  function hostOnData(conn, data) {
    if (!data || typeof data !== 'object') return;
    if (data.t === 'join') {
      if (live.phase !== 'lobby') {
        try { conn.send({ t: 'denied', reason: '이미 게임이 시작되었습니다. 다음 게임에 참여해 주세요.' }); } catch (e) {}
        return;
      }
      var name = String(data.name || '참가자').trim().slice(0, 12) || '참가자';
      var base = name, n = 2;
      while (live.players.some(function (p) { return p.name === name; })) { name = base + ' ' + n; n++; }

      var player = {
        id: conn.peer, name: name, score: 0, correct: 0, streak: 0, lastDelta: 0, bot: false,
        send: function (msg) { try { if (conn.open) conn.send(msg); } catch (e) {} }
      };
      live.players.push(player);
      live.conns[conn.peer] = conn;
      finishLobbySetup();
      try {
        conn.send({
          t: 'lobby',
          subject: subjectById(live.subjectId).name,
          count: live.count,
          players: live.players.map(function (p) { return p.name; })
        });
      } catch (e) {}
      hostBroadcast({ t: 'lobbyPlayers', players: live.players.map(function (p) { return p.name; }) });
      toast(name + ' 님이 입장했습니다.');
      return;
    }

    if (data.t === 'answer') {
      var p = playerFromConn(conn);
      if (!p || live.phase !== 'question') return;
      recordAnswer(p, Number(data.i), Number(data.elapsed));
    }
  }

  function removePlayer(id) {
    var before = live.players.length;
    live.players = live.players.filter(function (p) { return p.id !== id; });
    if (live.players.length !== before) {
      renderLobbyList();
      if (live.phase === 'lobby') finishLobbySetup();
      hostBroadcast({ t: 'lobbyPlayers', players: live.players.map(function (p) { return p.name; }) });
    }
  }

  /* ---------- 봇 ---------- */
  var BOT_NAMES = ['봇 · 지우', '봇 · 민준', '봇 · 서연', '봇 · 하늘', '봇 · 도윤'];

  function addBots(n) {
    for (var k = 0; k < n; k++) {
      if (live.players.length >= 12) break;
      var name = BOT_NAMES[(live.players.length) % BOT_NAMES.length];
      var base = name, c = 2;
      while (live.players.some(function (p) { return p.name === name; })) { name = base + ' ' + c; c++; }
      live.players.push({
        id: 'bot-' + Date.now() + '-' + k + '-' + Math.floor(Math.random() * 999),
        name: name, score: 0, correct: 0, streak: 0, lastDelta: 0, bot: true, send: null
      });
    }
    renderLobbyList();
    finishLobbySetup();
  }

  function scheduleBots() {
    live.botTimers.forEach(clearTimeout);
    live.botTimers = [];
    var q = live.questions[live.qIndex];
    live.players.filter(function (p) { return p.bot; }).forEach(function (p) {
      var delay = 2200 + Math.random() * 7000;
      var tid = setTimeout(function () {
        if (live.phase !== 'question') return;
        var ok = Math.random() < 0.68;
        var choice = ok ? q.a : (q.a + 1 + Math.floor(Math.random() * 3)) % 4;
        recordAnswer(p, choice, Math.round(delay));
      }, delay);
      live.botTimers.push(tid);
    });
  }

  /* ---------- 진행 ---------- */
  function startHostGame() {
    if (live.phase !== 'lobby' || !live.players.length) return;
    live.players.forEach(function (p) { p.score = 0; p.correct = 0; p.streak = 0; p.lastDelta = 0; });
    live.qIndex = -1;
    live.phase = 'countdown';
    live.questions = live.questions && live.questions.length
      ? live.questions
      : poolOf(live.subjectId).slice(0, live.count);

    hostBroadcast({ t: 'countdown' });
    els.hostRoomState.textContent = '진행 중';
    countdownOverlay(function () {
      els.hostPlay.classList.add('is-active');
      setLiveStep('play');
      hostNextQuestion();
    });
  }

  function countdownOverlay(done) {
    var box = els.countdown, num = els.cdNum;
    if (!box || !num) { if (done) done(); return; }
    box.hidden = false;
    var seq = ['3', '2', '1', 'START'];
    var i = 0;
    function step() {
      num.textContent = seq[i];
      num.style.animation = 'none';
      void num.offsetWidth;
      num.style.animation = '';
      i++;
      if (i < seq.length) {
        setTimeout(step, 850);
      } else {
        setTimeout(function () { box.hidden = true; if (done) done(); }, 750);
      }
    }
    step();
  }

  function hostNextQuestion() {
    live.qIndex += 1;
    if (live.qIndex >= live.questions.length) { finishHostGame(); return; }

    var q = live.questions[live.qIndex];
    live.phase = 'question';
    live.answered = {};
    live.qStart = Date.now();

    els.hostQMeta.textContent = (live.qIndex + 1) + ' / ' + live.questions.length;
    els.hostQuestion.textContent = q.q;
    els.hostAnswered.textContent = '응답 0 / ' + live.players.length;
    els.hostBar.style.width = ((live.qIndex) / live.questions.length * 100) + '%';
    els.hostReveal.classList.remove('is-on');

    renderOptions(els.hostOptions, q, function () {}, { counts: true });
    $$('.sv-tile', els.hostOptions).forEach(function (b) { b.disabled = true; });

    hostBroadcast({
      t: 'question',
      q: q.q, o: q.o, index: live.qIndex,
      total: live.questions.length
    });

    if (live.timer) live.timer.stop();
    live.timer = makeTimer(els.hostTimer, els.hostTimerNum, Q_TIME, function () {
      if (live.phase === 'question') finishQuestion();
    });

    scheduleBots();
    if (!live.players.some(function (p) { return p.bot; }) && !Object.keys(live.conns).length) {
      // 참가자 연결이 모두 끊긴 경우 안내만
    }
  }

  function recordAnswer(p, choice, elapsed) {
    if (live.phase !== 'question') return;
    if (live.answered[p.id]) return;
    live.answered[p.id] = { choice: choice, elapsed: Math.max(0, elapsed) };

    var q = live.questions[live.qIndex];
    var count = 0;
    $$('.sv-tile', els.hostOptions).forEach(function (b) {
      var i = Number(b.getAttribute('data-i'));
      var badge = $('.sv-tile-count', b);
      var c = Object.keys(live.answered).filter(function (k) { return live.answered[k].choice === i; }).length;
      if (badge) badge.textContent = String(c);
      count += c;
    });
    els.hostAnswered.textContent = '응답 ' + Object.keys(live.answered).length + ' / ' + live.players.length;

    if (Object.keys(live.answered).length >= live.players.length) {
      setTimeout(function () { if (live.phase === 'question') finishQuestion(); }, 350);
    }
  }

  function finishQuestion() {
    if (live.phase !== 'question') return;
    live.phase = 'reveal';
    if (live.timer) live.timer.stop();
    live.botTimers.forEach(clearTimeout);
    live.botTimers = [];

    var q = live.questions[live.qIndex];
    live.players.forEach(function (p) {
      var a = live.answered[p.id];
      var gained = 0;
      if (a && a.choice === q.a) {
        gained = pointsFor(a.elapsed);
        p.streak += 1;
        if (p.streak >= 2) gained += Math.min(200, 50 * (p.streak - 1));
        p.score += gained;
        p.correct += 1;
      } else {
        p.streak = 0;
      }
      p.lastDelta = gained;
    });

    var scores = scoreList();
    $$('.sv-tile', els.hostOptions).forEach(function (b) {
      var i = Number(b.getAttribute('data-i'));
      b.disabled = true;
      if (i === q.a) b.classList.add('is-correct');
    });
    els.hostExplain.innerHTML = '<b>정답</b> ' + esc(q.o[q.a]) + ' — ' + esc(q.e);
    renderBoard(els.hostBoard, scores, { meta: '문항 ' + (live.qIndex + 1) + ' 종료' });
    els.hostBoardMeta.textContent = (live.players.length ? live.players.length + '명 참가' : '');
    els.hostReveal.classList.add('is-on');
    els.hostNext.textContent = (live.qIndex === live.questions.length - 1) ? '최종 결과 보기' : '다음 문제';
    els.hostBar.style.width = ((live.qIndex + 1) / live.questions.length * 100) + '%';
    els.hostAnswered.textContent = '응답 ' + Object.keys(live.answered).length + ' / ' + live.players.length;

    hostBroadcast({
      t: 'reveal', index: live.qIndex, correct: q.a, explain: q.e, o: q.o,
      scores: scores, total: live.questions.length
    });
  }

  function scoreList() {
    return live.players
      .map(function (p) {
        return { id: p.id, name: p.name, score: p.score, delta: p.lastDelta || 0, correct: p.correct, me: false };
      })
      .sort(function (a, b) { return b.score - a.score || a.name.localeCompare(b.name); });
  }

  function renderBoard(listEl, scores, opts) {
    opts = opts || {};
    if (!listEl) return;
    listEl.innerHTML = '';
    if (!scores.length) {
      var e = document.createElement('li');
      e.className = 'sv-player-empty';
      e.textContent = '아직 참가자가 없습니다.';
      listEl.appendChild(e);
      return;
    }
    var top = Math.max(1, scores[0].score);
    scores.forEach(function (s, i) {
      var li = document.createElement('li');
      if (s.me) li.className = 'is-me';
      li.innerHTML =
        '<span class="sv-board-rank">' + (i + 1) + '</span>' +
        '<span class="sv-board-name">' + esc(s.name) + '</span>' +
        '<span class="sv-board-score">' + s.score + (s.delta ? '<small>+' + s.delta + '</small>' : '') + '</span>' +
        '<span class="sv-board-bar"><span style="width:' + Math.round(s.score / top * 100) + '%"></span></span>';
      listEl.appendChild(li);
    });
    if (opts.meta && els.hostBoardMeta) els.hostBoardMeta.textContent = opts.meta;
  }

  function finishHostGame() {
    live.phase = 'final';
    if (live.timer) live.timer.stop();
    live.players.forEach(function (p) { p.lastDelta = 0; });
    var scores = scoreList();
    setLiveStep('final');
    els.hostRoomState.textContent = '종료';
    els.hostFinalTitle.textContent = subjectById(live.subjectId).name + ' · 최종 순위';
    renderPodium(els.hostPodium, scores);
    renderBoard(els.hostFinalList, scores, {});
    hostBroadcast({ t: 'final', scores: scores });
  }

  function renderPodium(box, scores) {
    if (!box) return;
    box.innerHTML = '';
    if (!scores.length) {
      box.innerHTML = '<p class="sv-podium-empty">참가자가 없습니다.</p>';
      return;
    }
    var top3 = scores.slice(0, 3);
    var order = [1, 0, 2]; // 2위, 1위, 3위 자리
    order.forEach(function (idx) {
      if (!top3[idx]) return;
      var p = top3[idx];
      var rank = idx + 1;
      var col = document.createElement('div');
      col.className = 'sv-podium-col sv-podium-' + rank;
      col.innerHTML =
        '<span class="sv-podium-name">' + esc(p.name) + '</span>' +
        '<span class="sv-podium-score">' + p.score + '점</span>' +
        '<div class="sv-podium-block">' + rank + '</div>';
      box.appendChild(col);
    });
  }

  function closeLive() {
    live.botTimers.forEach(clearTimeout);
    live.botTimers = [];
    if (live.timer) { live.timer.stop(); live.timer = null; }
    if (live.peer) {
      try {
        if (live.phase !== 'idle' && live.phase !== 'lobby') hostBroadcast({ t: 'closed' });
        live.peer.destroy();
      } catch (e) {}
      live.peer = null;
    }
    live.conns = {};
    live.players = [];
    live.phase = 'idle';
    live.qIndex = -1;
    if (els.hostReveal) els.hostReveal.classList.remove('is-on');
    if (els.hostPlay) els.hostPlay.classList.remove('is-active');
    if (els.hostSetup) els.hostSetup.classList.add('is-active');
    if (els.hostLobby) els.hostLobby.classList.remove('is-active');
    if (els.hostFinal) els.hostFinal.classList.remove('is-active');
    if (els.countdown) els.countdown.hidden = true;
    live.role = null;
  }

  /* =========================================================
     10. 참가자
     ========================================================= */
  var playerJoinTimer = null;

  function openPlayer() {
    if (!els.playerJoin) cacheLiveEls();
    closeLive();
    live.role = 'player';
    live.phase = 'idle';
    showView('player');
    setLiveStep('setup');
    els.playerRoomState.textContent = '입장 전';
    els.playerJoinMsg.textContent = '';
    els.playerJoinMsg.className = 'sv-joinmsg';
    els.playerJoinBtn.disabled = false;
    els.playerJoinBtn.textContent = '입장하기';
    els.playerPin.value = '';
    els.playerName.value = localStorage.getItem('pec-sv-nick') || '';
    setTimeout(function () { els.playerPin.focus(); }, 120);
  }

  function joinRoom() {
    var raw = (els.playerPin.value || '').replace(/\D/g, '');
    var pin = raw.length > 6 ? raw.slice(-6) : raw;
    var name = (els.playerName.value || '').trim() || '참가자';
    if (pin.length !== 6) {
      joinMsg('PIN 6자리를 입력해 주세요.');
      return;
    }
    localStorage.setItem('pec-sv-nick', name.slice(0, 12));
    live.me = { id: null, name: name.slice(0, 12), score: 0, correct: 0, choice: null, answerOk: false, lastDelta: 0 };
    els.playerJoinBtn.disabled = true;
    els.playerJoinBtn.textContent = '연결 중…';
    joinMsg('방을 찾고 있습니다…', true);

    loadPeerLib().then(function (Peer) {
      var peer = new Peer({ debug: 1, config: PEER_CONFIG });
      live.peer = peer;
      var done = false;

      playerJoinTimer = setTimeout(function () {
        if (done) return;
        done = true;
        failJoin('방을 찾지 못했습니다. PIN과 방장 화면을 확인해 주세요. 학교·행사장 와이파이가 실시간 연결을 막는 경우가 있어, 그때는 휴대폰 데이터로 바꿔 보시면 좋습니다.');
        try { peer.destroy(); } catch (e) {}
      }, 15000);

      peer.on('open', function () {
        var conn = peer.connect(PEER_PREFIX + pin, { reliable: true, serialization: 'json' });
        live.conns.remote = conn;

        conn.on('open', function () {
          if (done) return;
          done = true;
          clearTimeout(playerJoinTimer);
          try { conn.send({ t: 'join', name: live.me.name }); } catch (e) {}
          els.playerMeName.textContent = live.me.name;
          els.playerRoomState.textContent = '입장';
          setLiveStep('lobby');
          joinMsg('');
        });

        conn.on('data', function (data) { playerOnData(data); });

        conn.on('close', function () {
          if (live.phase !== 'idle' && live.phase !== 'final') {
            toast('방장과의 연결이 끊어졌습니다.');
            els.playerRoomState.textContent = '연결 끊김';
          }
        });

        conn.on('error', function () {
          if (!done) {
            done = true;
            clearTimeout(playerJoinTimer);
            failJoin('연결에 실패했습니다. PIN을 다시 확인해 주세요.');
          }
        });
      });

      peer.on('error', function (err) {
        var type = err && err.type;
        if (type === 'peer-unavailable') {
          if (!done) {
            done = true;
            clearTimeout(playerJoinTimer);
            failJoin('해당 PIN의 방을 찾을 수 없습니다. 방장 화면의 PIN을 확인해 주세요.');
          }
        } else if (!done) {
          done = true;
          clearTimeout(playerJoinTimer);
          failJoin('연결 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.');
        }
      });
    }).catch(function (err) {
      failJoin((err && err.message) || '실시간 연결 모듈을 불러오지 못했습니다.');
    });
  }

  function joinMsg(msg, ok) {
    if (!els.playerJoinMsg) return;
    els.playerJoinMsg.textContent = msg || '';
    els.playerJoinMsg.className = 'sv-joinmsg' + (ok ? ' is-ok' : '');
  }

  function failJoin(msg) {
    joinMsg(msg);
    els.playerJoinBtn.disabled = false;
    els.playerJoinBtn.textContent = '다시 시도';
    els.playerRoomState.textContent = '입장 실패';
  }

  function playerOnData(data) {
    if (!data || typeof data !== 'object') return;
    if (data.t === 'denied') {
      toast(data.reason || '입장할 수 없습니다.');
      failJoin(data.reason || '입장할 수 없습니다.');
      return;
    }
    if (data.t === 'lobby') {
      live.phase = 'lobby';
      setLiveStep('lobby');
      els.playerRoomInfo.textContent = data.subject + ' · ' + data.count + '문항 · 참가 ' + (data.players ? data.players.length : 0) + '명';
      renderPlayerList(data.players || []);
      return;
    }
    if (data.t === 'lobbyPlayers') {
      renderPlayerList(data.players || []);
      return;
    }
    if (data.t === 'countdown') {
      setLiveStep('lobby');
      countdownOverlay(null);
      return;
    }
    if (data.t === 'question') {
      live.phase = 'question';
      live.me.choice = null;
      live.me.answerOk = false;
      showPlayerQuestion(data);
      return;
    }
    if (data.t === 'reveal') {
      live.phase = 'reveal';
      showPlayerReveal(data);
      return;
    }
    if (data.t === 'final') {
      live.phase = 'final';
      showPlayerFinal(data.scores || []);
      return;
    }
    if (data.t === 'closed') {
      toast('방장이 방을 닫았습니다.');
      live.phase = 'idle';
      els.playerRoomState.textContent = '종료';
    }
  }

  function renderPlayerList(names) {
    if (!els.playerList) return;
    els.playerList.innerHTML = '';
    names.forEach(function (n) {
      var li = document.createElement('li');
      li.textContent = n;
      if (n === live.me.name) li.className = 'is-me';
      els.playerList.appendChild(li);
    });
    if (els.playerRoomInfo && els.playerRoomInfo.textContent) {
      els.playerRoomInfo.textContent = els.playerRoomInfo.textContent.replace(/참가 \d+명/, '참가 ' + names.length + '명');
    }
    els.playerWaitText.innerHTML = '방장이 게임을 시작하기를 기다리고 있습니다<span class="sv-dots"><i></i><i></i><i></i></span>';
  }

  function showPlayerQuestion(data) {
    if (live.timer) live.timer.stop();
    setLiveStep('play');
    els.playerQMeta.textContent = (data.index + 1) + ' / ' + data.total;
    els.playerScoreLive.textContent = live.me.score + '점';
    els.playerQuestion.textContent = data.q;
    els.playerAnswerState.textContent = '';
    els.playerBar.style.width = (data.index / data.total * 100) + '%';

    var q = { q: data.q, o: data.o, a: -1 };
    renderOptions(els.playerOptions, q, function (i) { pickPlayerAnswer(i, data); }, {});
    $$('.sv-tile', els.playerOptions).forEach(function (b) { b.disabled = false; });

    live.qStart = Date.now();
    live.timer = makeTimer(els.playerTimer, els.playerTimerNum, Q_TIME, function () {
      if (!live.me.choice) {
        els.playerAnswerState.textContent = '시간 초과 — 다음 문제를 기다려 주세요.';
        $$('.sv-tile', els.playerOptions).forEach(function (b) { b.disabled = true; });
      }
    });
  }

  function pickPlayerAnswer(i, data) {
    if (live.me.choice) return;
    live.me.choice = i;
    var elapsed = Date.now() - live.qStart;
    live.me.answerOk = (i === data.a);

    $$('.sv-tile', els.playerOptions).forEach(function (b) {
      b.disabled = true;
      if (Number(b.getAttribute('data-i')) === i) b.classList.add('is-picked');
    });
    els.playerAnswerState.textContent = '제출 완료! 정답 공개를 기다리고 있습니다.';

    var conn = live.conns.remote;
    if (conn && conn.open) {
      try { conn.send({ t: 'answer', i: i, elapsed: elapsed }); } catch (e) {}
    }
  }

  function showPlayerReveal(data) {
    if (live.timer) live.timer.stop();
    setLiveStep('reveal');
    var me = findMe(data.scores || []);
    var choice = live.me.choice;
    var correct = (choice === data.correct);

    els.prVerdict.textContent = choice === null || choice === undefined
      ? '시간 초과'
      : (correct ? '정답!' : '오답');
    els.prVerdict.className = 'sv-verdict' + (correct ? '' : ' is-no');
    els.prPoints.textContent = '+' + (me ? me.delta : 0) + '점';
    els.prAnswer.textContent = '정답: ' + data.o[data.correct];

    if (me) {
      live.me.score = me.score;
      live.me.correct = me.correct;
      els.playerScoreLive.textContent = me.score + '점';
    }

    var rank = 0;
    var scores = data.scores || [];
    for (var i = 0; i < scores.length; i++) {
      if (scores[i].id === live.me.id || scores[i].name === live.me.name) { rank = i + 1; break; }
    }
    els.prRank.textContent = rank ? rank + '위' : '-';
    if (rank && scores[rank - 2]) {
      var gap = scores[rank - 2].score - scores[rank - 1].score;
      els.prGap.textContent = '앞선 ' + scores[rank - 2].name + '보다 ' + gap + '점 뒤';
    } else if (rank === 1) {
      els.prGap.textContent = '현재 1위입니다!';
    } else {
      els.prGap.textContent = '';
    }

    els.prExplain.innerHTML = '<b>해설</b> ' + esc(data.explain || '');
    var mine = (data.scores || []).map(function (s) {
      return { id: s.id, name: s.name, score: s.score, delta: s.delta, me: s.name === live.me.name };
    });
    renderBoard(els.prBoard, mine, {});
    els.prBoardMeta.textContent = '문항 ' + (data.index + 1) + ' / ' + data.total;
  }

  function findMe(scores) {
    for (var i = 0; i < scores.length; i++) {
      if (scores[i].name === live.me.name) return scores[i];
    }
    return null;
  }

  function showPlayerFinal(scores) {
    setLiveStep('final');
    var rank = 0, me = null;
    for (var i = 0; i < scores.length; i++) {
      if (scores[i].name === live.me.name) { rank = i + 1; me = scores[i]; break; }
    }
    els.pfTitle.textContent = rank ? '수고하셨습니다!' : '최종 결과';
    els.pfRank.textContent = rank ? rank + '위' : '-';
    els.pfScore.textContent = (me ? me.score : live.me.score) + '점';
    els.pfCorrect.textContent = '정답 ' + (me ? me.correct : live.me.correct) + '개 · ' + scores.length + '명 참가';
    renderPodium(els.pfPodium, scores);
    localStorage.setItem('pec-sv-last', JSON.stringify({ at: Date.now(), score: me ? me.score : 0, rank: rank }));
  }

  /* =========================================================
     11. 이벤트 연결
     ========================================================= */
  function bindEvents() {
    // 홈 → 앱
    $$('[data-open]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (b.getAttribute('data-open') === 'host') openHost();
        else openPlayer();
      });
    });
    $$('[data-home]').forEach(function (b) {
      b.addEventListener('click', function () { goHome(); });
    });

    // 개인전 설정
    if (soloEls.start) {
      soloEls.start.addEventListener('click', startSoloRun);
      soloEls.nick.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') startSoloRun();
      });
      soloEls.next.addEventListener('click', nextSolo);
      soloEls.certSave.addEventListener('click', saveCertificate);
      soloEls.again.addEventListener('click', function () { openSolo(solo.subject); });
    }

    // 방장
    els.hostCreate.addEventListener('click', function () { createRoom(false); });
    els.hostDemo.addEventListener('click', function () { createRoom(true); });
    els.hostCounts.addEventListener('click', function (e) {
      var b = e.target.closest('.sv-chip');
      if (!b) return;
      $$('.sv-chip', els.hostCounts).forEach(function (x) { x.classList.remove('is-on'); });
      b.classList.add('is-on');
      live.count = Number(b.getAttribute('data-count'));
    });
    els.hostCopy.addEventListener('click', function () {
      var text = location.origin + '/survival/' + (live.pin ? '?pin=' + live.pin : '');
      copyText(text);
    });
    els.hostStart.addEventListener('click', startHostGame);
    els.hostDemoAdd.addEventListener('click', function () {
      if (live.phase !== 'lobby') return;
      if (live.players.length >= 8) { toast('봇은 8명까지만 추가할 수 있습니다.'); return; }
      addBots(1);
    });
    els.hostClose.addEventListener('click', function () {
      closeLive();
      showView('host');
      cacheLiveEls();
      renderHostSubjects();
      setLiveStep('setup');
      els.hostRoomState.textContent = '대기';
      els.hostCreate.disabled = false;
      els.hostCreate.textContent = '방 만들기';
      els.hostDemo.disabled = false;
      els.hostPin.textContent = '------';
      els.hostPinSub.textContent = '참가자 화면에서 이 6자리를 입력하세요';
      els.hostLobbyNote.textContent = '참가자는 같은 주소에서 PIN을 입력해 입장합니다.';
    });
    els.hostNext.addEventListener('click', function () {
      if (live.phase !== 'reveal') return;
      hostNextQuestion();
    });
    els.hostAgain.addEventListener('click', function () {
      live.questions = poolOf(live.subjectId).slice(0, live.count);
      live.qIndex = -1;
      live.phase = 'lobby';
      live.players.forEach(function (p) { p.score = 0; p.correct = 0; p.streak = 0; p.lastDelta = 0; });
      setLiveStep('lobby');
      els.hostRoomState.textContent = '방 열림';
      finishLobbySetup();
      hostBroadcast({
        t: 'lobby',
        subject: subjectById(live.subjectId).name,
        count: live.count,
        players: live.players.map(function (p) { return p.name; })
      });
    });
    els.hostEnd.addEventListener('click', function () {
      closeLive();
      showView('home');
    });

    // 참가자
    els.playerJoinBtn.addEventListener('click', joinRoom);
    els.playerName.addEventListener('keydown', function (e) { if (e.key === 'Enter') joinRoom(); });
    els.playerPin.addEventListener('keydown', function (e) { if (e.key === 'Enter') joinRoom(); });
    els.playerPin.addEventListener('input', function () {
      var v = els.playerPin.value.replace(/\D/g, '').slice(0, 6);
      if (els.playerPin.value !== v) els.playerPin.value = v;
    });
    els.pfAgain.addEventListener('click', function () { openPlayer(); });

    // 헤더 메뉴에서 앱 화면일 때 홈으로
    $$('.nav-link').forEach(function (a) {
      a.addEventListener('click', function () {
        if (currentView !== 'home') goHome(true);
      });
    });

    window.addEventListener('beforeunload', function () {
      if (live.peer) { try { live.peer.destroy(); } catch (e) {} }
    });
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast('주소를 복사했습니다.'); })
        .catch(function () { fallbackCopy(text); });
    } else {
      fallbackCopy(text);
    }
  }
  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); toast('주소를 복사했습니다.'); } catch (e) { toast(text); }
    document.body.removeChild(ta);
  }

  /* =========================================================
     12. 시작
     ========================================================= */
  function init() {
    if (location.search.indexOf('debug=1') > -1) {
      window.__PEC_SV = {
        solo: solo, live: live, bank: BANK,
        playerOnData: playerOnData,
        hostOnData: hostOnData,
        recordAnswer: recordAnswer,
        hostNextQuestion: hostNextQuestion,
        startHostGame: startHostGame,
        finishQuestion: finishQuestion
      };
    }
    renderSubjectGrid();
    cacheSoloEls();
    cacheLiveEls();
    bindEvents();
    var y = $('#year');
    if (y) y.textContent = String(new Date().getFullYear());

    var pm = location.search.match(/[?&]pin=(\d{6})/);
    if (pm) {
      openPlayer();
      els.playerPin.value = pm[1];
      joinMsg('PIN이 자동으로 입력되었습니다. 닉네임을 적고 입장하세요.', true);
      setTimeout(function () { els.playerName.focus(); }, 250);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
