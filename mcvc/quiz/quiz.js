/* =========================================================
   MCVC 장학금 1차 도전 퀴즈
   · 30개 의료용어(카드 1~30) → 3단계 × 10문항
   · 단계별 오답 2개까지 통과(10문항 중 8문항 이상 정답)
   · 닉네임 + 소요시간 측정, 명예의 전당(localStorage)
   · 추후 Google Sheets 연동을 위해 저장소를 MCVCQuizStore로 분리
   ========================================================= */
(function () {
  'use strict';

  var TALK_URL = 'https://talk.naver.com/ct/w5urqp?frm=mnmb#nafullscreen';
  var PASS_MIN = 8;          // 10문항 중 8문항 이상 정답 시 통과 (오답 2개까지)
  var PER_STAGE = 10;
  var STORE_KEY = 'mcvcQuiz.v1.records';
  var NICK_KEY = 'mcvcQuiz.v1.nick';

  /* ---------------------------------------------------------
     1) 문제 은행 — MCVC 의료용어 카드 1~30의 내용 그대로 출제
     --------------------------------------------------------- */
  var STAGES = [
    {
      stage: 1,
      theme: '몸의 구조와 세포',
      desc: '뼈와 관절, 세포·조직·장기 — 우리 몸을 이루는 기본 구조를 묻습니다.',
      questions: [
        { card: 4, type: 'desc2term',
          q: '우리 몸을 지탱하고 모양을 잡아주는 단단한 부분은 무엇일까요?',
          opts: ['Bone 뼈', 'Joint 관절', 'Tendon 건', 'Ligament 인대'], a: 0,
          why: '뼈(Bone)는 우리 몸을 지탱하고 모양을 잡아주는 단단한 부분입니다.' },
        { card: 9, type: 'term2desc',
          q: '‘Skeleton 골격’에 대한 설명으로 가장 알맞은 것은?',
          opts: [
            '206개의 뼈가 모여 몸의 형태를 만들고, 장기를 보호하며 움직임의 기초 구조를 제공함',
            '목부터 허리까지 이어지는 뼈의 기둥으로, 척수 신경을 보호하고 몸의 중심을 지탱함',
            '두 뼈가 만나 움직일 수 있는 부분으로, 구부리기·회전 등 다양한 운동을 가능하게 함',
            '뼈와 뼈를 연결해 관절의 위치를 안정적으로 유지하는 탄력 조직'
          ], a: 0,
          why: '골격(Skeleton)은 206개의 뼈가 모여 몸의 형태를 만들고, 장기를 보호하며 움직임의 기초 구조를 제공합니다.' },
        { card: 10, type: 'desc2term',
          q: '‘목부터 허리까지 이어지는 뼈의 기둥. 척수 신경을 보호하고 몸의 중심을 지탱합니다.’ 이 설명에 해당하는 용어는?',
          opts: ['Spine 척추', 'Skeleton 골격', 'Neuron / Nerve 신경', 'Bone 뼈'], a: 0,
          why: '척추(Spine)는 목부터 허리까지 이어지는 뼈의 기둥으로, 척수 신경을 보호하고 몸의 중심을 지탱합니다.' },
        { card: 11, type: 'term2desc',
          q: '‘Joint 관절’에 대한 설명으로 알맞은 것은?',
          opts: [
            '두 뼈가 만나 움직일 수 있는 부분. 구부리기, 회전 등 다양한 운동을 가능하게 함',
            '근육과 뼈를 연결하는 강한 섬유 조직으로, 근육이 힘을 뼈로 전달하도록 도움',
            '뼈와 뼈를 연결해 관절의 위치를 안정적으로 유지하는 탄력 조직',
            '206개의 뼈가 모여 몸의 형태를 만들고 장기를 보호하는 구조'
          ], a: 0,
          why: '관절(Joint)은 두 뼈가 만나 움직일 수 있는 부분으로, 구부리기·회전 등 다양한 운동을 가능하게 합니다.' },
        { card: 12, type: 'desc2term',
          q: '‘근육과 뼈를 연결하는 강한 섬유 조직으로, 근육이 힘을 뼈로 전달하도록 돕습니다.’ 이 설명에 해당하는 용어는?',
          opts: ['Tendon 건', 'Ligament 인대', 'Joint 관절', 'Spine 척추'], a: 0,
          why: '건(Tendon)은 근육과 뼈를 연결하는 강한 섬유 조직으로, 근육이 힘을 뼈로 전달하도록 돕습니다.' },
        { card: 13, type: 'desc2term',
          q: '‘뼈와 뼈를 연결해 관절의 위치를 안정적으로 유지하는 탄력 조직’은?',
          opts: ['Ligament 인대', 'Tendon 건', 'Skeleton 골격', 'Joint 관절'], a: 0,
          why: '인대(Ligament)는 뼈와 뼈를 연결해 관절의 위치를 안정적으로 유지하는 탄력 조직입니다.' },
        { card: 14, type: 'desc2term',
          q: '‘모든 생명체를 이루는 기본 단위’는?',
          opts: ['Cell 세포', 'Tissue 조직', 'Organ 장기', 'Bone 뼈'], a: 0,
          why: '세포(Cell)는 모든 생명체를 이루는 기본 단위이며, 기능에 따라 다양한 형태와 역할을 가집니다.' },
        { card: 15, type: 'term2desc',
          q: '‘Tissue 조직’에 대한 설명으로 알맞은 것은?',
          opts: [
            '비슷한 세포들이 모여 하나의 기능을 수행하는 단위 (예: 근육조직, 신경조직)',
            '모든 생명체를 이루는 가장 기본 단위',
            '여러 조직이 모여 특정한 생명 활동을 담당하는 구조',
            '신경세포가 서로 연결되어 감각·움직임·생각을 전기 신호로 전달하는 통로'
          ], a: 0,
          why: '조직(Tissue)은 비슷한 세포들이 모여 하나의 기능을 수행하는 단위입니다. 근육조직, 신경조직 등이 있습니다.' },
        { card: 16, type: 'desc2term',
          q: '‘여러 조직이 모여 특정한 생명 활동을 담당하는 구조’로, 심장·폐·간 등이 이에 해당하는 것은?',
          opts: ['Organ 장기', 'Tissue 조직', 'Cell 세포', 'Neuron / Nerve 신경'], a: 0,
          why: '장기(Organ)는 여러 조직이 모여 특정한 생명 활동을 담당하는 구조입니다. 심장, 폐, 간 등이 있습니다.' },
        { card: 5, type: 'desc2term',
          q: '‘신경세포가 서로 연결되어 몸의 감각, 움직임, 생각을 전기 신호로 전달하는 통로’는?',
          opts: ['Neuron / Nerve 신경', 'Tissue 조직', 'Cell 세포', 'Tendon 건'], a: 0,
          why: '신경(Neuron / Nerve)은 신경세포가 서로 연결되어 몸의 감각, 움직임, 생각을 전기 신호로 전달하는 통로입니다.' }
      ]
    },
    {
      stage: 2,
      theme: '순환·호흡·대사',
      desc: '피를 보내는 심장과 혈관, 숨과 에너지 — 몸이 돌아가는 원리를 묻습니다.',
      questions: [
        { card: 1, type: 'desc2term',
          q: '‘우리 몸에서 피를 펌프처럼 보내주는 기관’은?',
          opts: ['Heart 심장', 'Lung 폐', 'Blood Vessel 혈관', 'Pancreas 췌장'], a: 0,
          why: '심장(Heart)은 우리 몸에서 피를 펌프처럼 보내주는 기관입니다.' },
        { card: 6, type: 'term2desc',
          q: '‘Blood Vessel 혈관’에 대한 설명으로 알맞은 것은?',
          opts: [
            '혈액이 지나가는 관으로, 동맥·정맥·모세혈관으로 나뉘며 몸 전체에 산소와 영양분을 운반함',
            '심장에서 나온 혈액을 높은 압력으로 온몸에 보내는 혈관',
            '몸에서 사용된 혈액을 심장으로 되돌리는 혈관으로, 판막이 있음',
            '숨을 쉬면서 산소를 받아들이고 이산화탄소를 내보내는 기관'
          ], a: 0,
          why: '혈관(Blood Vessel)은 혈액이 지나가는 관으로, 동맥·정맥·모세혈관으로 나뉘며 몸 전체에 산소와 영양분을 운반합니다.' },
        { card: 7, type: 'desc2term',
          q: '‘심장에서 나온 혈액을 높은 압력으로 온몸에 보내는 혈관. 산소가 풍부한 피가 흐릅니다.’ 이 설명에 해당하는 용어는?',
          opts: ['Artery 동맥', 'Vein 정맥', 'Blood Vessel 혈관', 'Heart 심장'], a: 0,
          why: '동맥(Artery)은 심장에서 나온 혈액을 높은 압력으로 온몸에 보내는 혈관으로, 산소가 풍부한 피가 흐릅니다.' },
        { card: 8, type: 'desc2term',
          q: '‘몸에서 사용된 혈액을 심장으로 되돌리는 혈관. 혈액이 천천히 흐르며 판막이 있습니다.’ 이 설명에 해당하는 용어는?',
          opts: ['Vein 정맥', 'Artery 동맥', 'Pulse 맥박', 'Heart 심장'], a: 0,
          why: '정맥(Vein)은 몸에서 사용된 혈액을 심장으로 되돌리는 혈관입니다. 혈액이 천천히 흐르며 판막이 존재합니다.' },
        { card: 18, type: 'desc2term',
          q: '‘혈액이 혈관 벽을 누르는 힘. 심장의 박동과 혈관 상태에 따라 변합니다.’ 이 설명에 해당하는 용어는?',
          opts: ['Blood Pressure 혈압', 'Pulse 맥박', 'Oxygen 산소', 'Glucose 포도당'], a: 0,
          why: '혈압(Blood Pressure)은 혈액이 혈관 벽을 누르는 힘으로, 심장의 박동과 혈관 상태에 따라 변합니다.' },
        { card: 19, type: 'desc2term',
          q: '‘심장이 뛰면서 동맥에 전달되는 규칙적 진동. 혈액 순환의 리듬을 나타냅니다.’ 이 설명에 해당하는 용어는?',
          opts: ['Pulse 맥박', 'Blood Pressure 혈압', 'Artery 동맥', 'Heart 심장'], a: 0,
          why: '맥박(Pulse)은 심장이 뛰면서 동맥에 전달되는 규칙적 진동으로, 혈액 순환의 리듬을 나타냅니다.' },
        { card: 23, type: 'ko2en',
          q: '‘숨을 쉬면서 산소를 받아들이고 이산화탄소를 내보내는 기관’의 영어 의료용어는?',
          opts: ['Lung', 'Heart', 'Pancreas', 'Vein'], a: 0,
          why: '폐는 Lung입니다. 숨을 쉬면서 산소를 받아들이고 이산화탄소를 내보내는 기관입니다.' },
        { card: 26, type: 'desc2term',
          q: '‘세포가 에너지를 만들 때 반드시 필요한 기체. 호흡을 통해 체내로 들어옵니다.’ 이 설명에 해당하는 용어는?',
          opts: ['Oxygen 산소', 'Glucose 포도당', 'Blood Pressure 혈압', 'Pulse 맥박'], a: 0,
          why: '산소(Oxygen)는 세포가 에너지를 만들 때 반드시 필요한 기체로, 호흡을 통해 체내로 들어옵니다.' },
        { card: 27, type: 'desc2term',
          q: '‘세포가 에너지를 만들 때 가장 기본으로 사용하는 당분. 음식에서 얻습니다.’ 이 설명에 해당하는 용어는?',
          opts: ['Glucose 포도당', 'Oxygen 산소', 'Pancreas 췌장', 'Lung 폐'], a: 0,
          why: '포도당(Glucose)은 세포가 에너지를 만들 때 가장 기본으로 사용하는 당분으로, 음식에서 얻습니다.' },
        { card: 25, type: 'desc2term',
          q: '‘우리가 먹은 음식을 소화하는 데 필요한 물질을 만들고, 몸속 당의 양을 조절해 주는 기관’은?',
          opts: ['Pancreas 췌장', 'Lung 폐', 'Heart 심장', 'Glucose 포도당'], a: 0,
          why: '췌장(Pancreas)은 먹은 음식을 소화하는 데 필요한 물질을 만들고, 몸속 당의 양을 조절해 주는 기관입니다.' }
      ]
    },
    {
      stage: 3,
      theme: '조절·방어·유전',
      desc: '뇌와 호르몬, 면역과 병원체, 그리고 유전 정보까지 — 몸을 지키고 이어가는 원리를 묻습니다.',
      questions: [
        { card: 2, type: 'desc2term',
          q: '‘생각하고 움직이고 기억하게 도와주는 몸의 컴퓨터’는?',
          opts: ['Brain 뇌', 'Neuron / Nerve 신경', 'Hormone 호르몬', 'Immune Cell 면역세포'], a: 0,
          why: '뇌(Brain)는 생각하고 움직이고 기억하게 도와주는, 몸의 ‘컴퓨터’와 같은 기관입니다.' },
        { card: 3, type: 'desc2term',
          q: '‘아주 작아서 눈에 보이지 않지만 병을 일으킬 수도 있는 작은 생물’은?',
          opts: ['Germ 세균', 'Virus 바이러스', 'Antibody 항체', 'Immune Cell 면역세포'], a: 0,
          why: '세균(Germ)은 아주 작아서 눈에 보이지 않지만 병을 일으킬 수도 있는 작은 생물입니다.' },
        { card: 30, type: 'term2desc',
          q: '‘Virus 바이러스’에 대한 설명으로 알맞은 것은?',
          opts: [
            '숙주 세포 안에서만 증식하는 작은 비세포성 입자',
            '아주 작아서 눈에 보이지 않지만 병을 일으킬 수도 있는 작은 생물',
            '특정 병원체를 인식해 붙잡거나 무력화하는 단백질',
            '세균·바이러스 등 외부 침입자를 인식하고 제거해 몸을 방어하는 세포'
          ], a: 0,
          why: '바이러스(Virus)는 숙주 세포 안에서만 증식하는 작은 비세포성 입자입니다.' },
        { card: 17, type: 'desc2term',
          q: '‘몸의 기능을 조절하는 화학 신호 물질로, 내분비기관에서 분비되어 멀리 있는 조직에 작용합니다.’ 이 설명에 해당하는 용어는?',
          opts: ['Hormone 호르몬', 'Antibody 항체', 'Oxygen 산소', 'Glucose 포도당'], a: 0,
          why: '호르몬(Hormone)은 몸의 기능을 조절하는 화학 신호 물질로, 내분비기관에서 분비되어 멀리 있는 조직에 작용합니다.' },
        { card: 20, type: 'desc2term',
          q: '‘세균·바이러스 등 외부 침입자를 인식하고 제거해 몸을 방어하는 세포’는?',
          opts: ['Immune Cell 면역세포', 'Antibody 항체', 'Germ 세균', 'Cell 세포'], a: 0,
          why: '면역세포(Immune Cell)는 세균·바이러스 등 외부 침입자를 인식하고 제거해 몸을 방어하는 세포입니다.' },
        { card: 21, type: 'term2desc',
          q: '‘Antibody 항체’에 대한 설명으로 알맞은 것은?',
          opts: [
            '특정 병원체를 인식해 붙잡거나 무력화하는 단백질. 면역 반응의 핵심 요소',
            '세균·바이러스 등 외부 침입자를 인식하고 제거해 몸을 방어하는 세포',
            '몸의 기능을 조절하는 화학 신호 물질',
            '숙주 세포 안에서만 증식하는 작은 비세포성 입자'
          ], a: 0,
          why: '항체(Antibody)는 특정 병원체를 인식해 붙잡거나 무력화하는 단백질로, 면역 반응의 핵심 요소입니다.' },
        { card: 22, type: 'desc2term',
          q: '‘피를 깨끗하게 걸러서 필요 없는 물질을 소변으로 내보내는 기관’은?',
          opts: ['Kidney 신장', 'Liver 간', 'Lung 폐', 'Pancreas 췌장'], a: 0,
          why: '신장(Kidney)은 피를 깨끗하게 걸러서 필요 없는 물질을 소변으로 내보내는 기관입니다.' },
        { card: 24, type: 'term2desc',
          q: '‘Liver 간’의 기능으로 가장 알맞은 것은?',
          opts: [
            '몸속에서 해로운 물질을 해독하고, 에너지와 영양분을 관리하는 기관',
            '피를 깨끗하게 걸러서 필요 없는 물질을 소변으로 내보내는 기관',
            '숨을 쉬면서 산소를 받아들이고 이산화탄소를 내보내는 기관',
            '먹은 음식을 소화하는 물질을 만들고 몸속 당의 양을 조절하는 기관'
          ], a: 0,
          why: '간(Liver)은 몸속에서 해로운 물질을 해독하고, 에너지와 영양분을 관리하는 기관입니다.' },
        { card: 28, type: 'en2ko',
          q: '‘Chromosome’의 우리말 의료용어는?',
          opts: ['염색체', '세포', '조직', '항체'], a: 0,
          why: 'Chromosome은 염색체입니다. 유전 정보를 담고 있으며, 세포가 나뉠 때 형태가 뚜렷하게 나타나는 구조입니다.' },
        { card: 29, type: 'desc2term',
          q: '‘모든 생명체의 유전 정보가 저장된 분자. 신체 특징과 성장 방식에 영향을 줍니다.’ 이 설명에 해당하는 용어는?',
          opts: ['DNA', 'Chromosome 염색체', 'Hormone 호르몬', 'Cell 세포'], a: 0,
          why: 'DNA는 모든 생명체의 유전 정보가 저장된 분자로, 신체 특징과 성장 방식에 영향을 줍니다.' }
      ]
    }
  ];

  var TYPE_LABEL = {
    desc2term: '설명 → 용어',
    term2desc: '용어 → 설명',
    ko2en: '우리말 → 영문',
    en2ko: '영문 → 우리말'
  };

  /* ---------------------------------------------------------
     2) 저장소 — 지금은 localStorage, 추후 Google Sheets로 교체
        (SHEET_ENDPOINT에 Apps Script 웹앱 주소를 넣으면 전송)
     --------------------------------------------------------- */
  var MCVCQuizStore = (function () {
    var SHEET_ENDPOINT = null;   // 예: 'https://script.google.com/macros/s/XXXX/exec'

    function read() {
      try {
        var raw = window.localStorage.getItem(STORE_KEY);
        var list = raw ? JSON.parse(raw) : [];
        return Array.isArray(list) ? list : [];
      } catch (e) { return []; }
    }
    function write(list) {
      try { window.localStorage.setItem(STORE_KEY, JSON.stringify(list)); } catch (e) {}
    }
    function send(record) {
      if (!SHEET_ENDPOINT || !window.fetch) return;
      try {
        window.fetch(SHEET_ENDPOINT, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ sheet: 'mcvcQuiz', record: record })
        });
      } catch (e) {}
    }

    return {
      key: STORE_KEY,
      endpoint: SHEET_ENDPOINT,
      list: read,
      add: function (record) {
        var list = read();
        list.push(record);
        write(list);
        send(record);
        return record;
      },
      all: function () { return read(); },
      /** 명예의 전당 정렬: 최종 통과 → 도달 단계 → 정답 수 → 소요시간 */
      ranking: function () {
        return read().slice().sort(function (a, b) {
          if (!!b.passed !== !!a.passed) return b.passed ? 1 : -1;
          if ((b.stageReached || 0) !== (a.stageReached || 0)) return (b.stageReached || 0) - (a.stageReached || 0);
          if ((b.correct || 0) !== (a.correct || 0)) return (b.correct || 0) - (a.correct || 0);
          if ((a.timeMs || 0) !== (b.timeMs || 0)) return (a.timeMs || 0) - (b.timeMs || 0);
          return String(a.createdAt || '').localeCompare(String(b.createdAt || ''));
        });
      },
      hasCode: function (code) {
        return read().some(function (r) { return r.code === code; });
      },
      clear: function () { write([]); }
    };
  })();

  /* ---------------------------------------------------------
     3) DOM helpers
     --------------------------------------------------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function formatTime(ms) {
    var total = Math.max(0, Math.round(ms / 1000));
    var m = Math.floor(total / 60);
    var s = total % 60;
    return pad2(m) + ':' + pad2(s);
  }
  function shuffle(arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  var screens = ['qzIntro', 'qzStageIntro', 'qzPlay', 'qzStageResult', 'qzFinal'];
  function show(id) {
    screens.forEach(function (sid) {
      var node = document.getElementById(sid);
      if (node) node.hidden = (sid !== id);
    });
    var shell = $('.qz-shell');
    if (shell && window.scrollY > shell.offsetTop - 90) {
      window.scrollTo({ top: shell.offsetTop - 80, behavior: 'smooth' });
    }
  }

  /* ---------------------------------------------------------
     4) 상태
     --------------------------------------------------------- */
  var state = null;
  var timerId = null;
  var lastRecordId = null;

  function freshState(nick) {
    return {
      nick: nick,
      stageIdx: 0,
      qi: 0,
      stageCorrect: 0,
      stageWrong: 0,
      totalCorrect: 0,
      results: [],
      startedAt: 0,
      endedAt: 0,
      answered: false,
      current: null,
      code: null
    };
  }

  function totalQuestions() { return STAGES.length * PER_STAGE; }

  /* ---------- 타이머 ---------- */
  function startTimer() {
    stopTimer();
    state.startedAt = Date.now();
    tickTimer();
    timerId = window.setInterval(tickTimer, 250);
  }
  function tickTimer() {
    var el = document.getElementById('qzTimerVal');
    if (!el || !state || !state.startedAt) return;
    el.textContent = formatTime(Date.now() - state.startedAt);
  }
  function stopTimer() {
    if (timerId) { window.clearInterval(timerId); timerId = null; }
  }

  /* ---------------------------------------------------------
     5) 화면 — 시작
     --------------------------------------------------------- */
  function startRun(nick) {
    state = freshState(nick);
    showStageIntro();
  }

  function showStageIntro() {
    var st = STAGES[state.stageIdx];
    var idx = state.stageIdx + 1;
    var node = document.getElementById('qzStageIntro');
    node.innerHTML =
      '<div class="qz-center">' +
        '<p class="qz-stage-mark">Stage ' + pad2(idx) + ' / 03</p>' +
        '<h2 class="qz-stage-title">' + idx + '단계 · ' + escapeHtml(st.theme) + '</h2>' +
        '<p class="qz-stage-desc">' + escapeHtml(st.desc) + '</p>' +
        '<div class="qz-stats">' +
          '<div class="qz-stat"><p class="qz-stat-k">문항 수</p><p class="qz-stat-v">10<small>문항</small></p></div>' +
          '<div class="qz-stat"><p class="qz-stat-k">통과 기준</p><p class="qz-stat-v">8<small>문항 이상</small></p></div>' +
          '<div class="qz-stat"><p class="qz-stat-k">현재 소요시간</p><p class="qz-stat-v">' + (state.startedAt ? formatTime(Date.now() - state.startedAt) : '00:00') + '</p></div>' +
        '</div>' +
        '<p class="qz-stage-desc" style="margin-top:18px">오답 2개까지 통과입니다. 3개 이상 틀리면 이번 도전은 여기서 종료되며, 1단계부터 다시 도전할 수 있습니다.</p>' +
        '<div class="qz-cta-row">' +
          '<button class="qz-btn qz-btn-gold" type="button" id="qzStageStart">' + idx + '단계 시작' +
            '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12h13m0 0-5-5m5 5-5 5"/></svg>' +
          '</button>' +
        '</div>' +
      '</div>';
    show('qzStageIntro');
    var btn = document.getElementById('qzStageStart');
    if (btn) btn.addEventListener('click', startStage);
  }

  function startStage() {
    state.qi = 0;
    state.stageCorrect = 0;
    state.stageWrong = 0;
    state.answered = false;
    if (!state.startedAt) startTimer();
    else if (!timerId) timerId = window.setInterval(tickTimer, 250);
    show('qzPlay');
    renderQuestion();
  }

  /* ---------------------------------------------------------
     6) 화면 — 문제
     --------------------------------------------------------- */
  function updateProgress() {
    var done = state.qi + (state.answered ? 1 : 0);
    document.getElementById('qzProgressText').innerHTML =
      '<span>' + (state.stageIdx + 1) + '단계 · 문제 <b>' + (state.qi + 1) + '</b> / ' + PER_STAGE + '</span>' +
      '<span>이번 단계 정답 <b>' + state.stageCorrect + '</b> · 오답 <b>' + state.stageWrong + '</b></span>';
    document.getElementById('qzBarFill').style.width = ((done / PER_STAGE) * 100) + '%';
  }

  function renderQuestion() {
    var st = STAGES[state.stageIdx];
    var q = st.questions[state.qi];
    var opts = q.opts.map(function (text, i) { return { text: text, correct: i === q.a }; });
    shuffle(opts);
    state.current = { q: q, opts: opts };
    state.answered = false;

    /* 상단 진행 표시 */
    var pills = '';
    STAGES.forEach(function (s, i) {
      var cls = 'qz-pill';
      if (i < state.stageIdx) cls += ' is-done';
      else if (i === state.stageIdx) cls += ' is-on';
      pills += '<span class="' + cls + '">' + (i + 1) + '단계</span>';
    });
    document.getElementById('qzPills').innerHTML = pills;
    tickTimer();

    updateProgress();

    /* 문제 */
    var qBox = document.getElementById('qzQuestion');
    qBox.innerHTML =
      '<span class="qz-type">' + (TYPE_LABEL[q.type] || '문제') + '</span>' +
      '<span class="qz-qno">Q' + (state.qi + 1) + '</span>' +
      '<p class="qz-qtext">' + escapeHtml(q.q) + '</p>';

    /* 보기 */
    var list = document.getElementById('qzOptions');
    list.innerHTML = '';
    var letters = ['A', 'B', 'C', 'D'];
    opts.forEach(function (opt, i) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'qz-opt';
      btn.setAttribute('data-i', String(i));
      btn.innerHTML = '<span class="qz-opt-k">' + letters[i] + '</span><span class="qz-opt-t">' + escapeHtml(opt.text) + '</span>';
      btn.addEventListener('click', function () { pickOption(i); });
      list.appendChild(btn);
    });

    var why = document.getElementById('qzWhy');
    why.hidden = true;
    why.innerHTML = '';

    document.getElementById('qzNext').hidden = true;
    document.getElementById('qzScoreMini').innerHTML =
      '현재까지 맞힌 문항 <b>' + state.totalCorrect + '</b> / ' + totalQuestions();
  }

  function pickOption(index) {
    if (!state || state.answered) return;
    state.answered = true;
    var cur = state.current;
    var picked = cur.opts[index];
    var correctIndex = -1;
    cur.opts.forEach(function (o, i) { if (o.correct) correctIndex = i; });

    var buttons = document.querySelectorAll('#qzOptions .qz-opt');
    Array.prototype.forEach.call(buttons, function (btn, i) {
      btn.disabled = true;
      if (i === correctIndex) btn.classList.add('is-correct');
      else if (i === index) btn.classList.add('is-wrong');
      else btn.classList.add('is-dim');
    });

    var isRight = !!picked.correct;
    if (isRight) { state.stageCorrect++; state.totalCorrect++; }
    else { state.stageWrong++; }
    /* totalCorrect: 이번 도전 전체 누적 정답 수 */

    var why = document.getElementById('qzWhy');
    why.innerHTML =
      '<b>' + (isRight ? '정답입니다.' : '아쉽습니다. 정답은 ‘' + escapeHtml(cur.opts[correctIndex].text) + '’입니다.') + '</b><br>' +
      escapeHtml(cur.q.why) +
      '<span>MCVC 의료용어 카드 ' + cur.q.card + '번</span>';
    why.hidden = false;

    document.getElementById('qzScoreMini').innerHTML =
      '현재까지 맞힌 문항 <b>' + (state.totalCorrect) + '</b> / ' + totalQuestions();
    updateProgress();

    var next = document.getElementById('qzNext');
    next.hidden = false;
    next.textContent = state.qi < PER_STAGE - 1 ? '다음 문제' : '단계 결과 보기';
    next.focus({ preventScroll: true });
  }

  function nextQuestion() {
    if (!state || !state.answered) return;
    if (state.qi < PER_STAGE - 1) {
      state.qi++;
      renderQuestion();
    } else {
      finishStage();
    }
  }

  /* ---------------------------------------------------------
     7) 단계 결과 · 최종 결과
     --------------------------------------------------------- */
  function finishStage() {
    var idx = state.stageIdx;
    var passed = state.stageCorrect >= PASS_MIN;
    state.results.push({
      stage: idx + 1,
      theme: STAGES[idx].theme,
      correct: state.stageCorrect,
      wrong: state.stageWrong,
      passed: passed
    });

    if (!passed) {
      stopTimer();
      state.endedAt = Date.now();
      saveRecord(false);
      renderStageResult(false);
      return;
    }
    if (idx >= STAGES.length - 1) {
      stopTimer();
      state.endedAt = Date.now();
      state.code = makeCode();
      saveRecord(true);
      renderFinal();
      return;
    }
    renderStageResult(true);
  }

  function renderStageResult(passed) {
    var idx = state.stageIdx;
    var st = STAGES[idx];
    var node = document.getElementById('qzStageResult');
    var nextIdx = idx + 1;

    if (passed) {
      node.innerHTML =
        '<div class="qz-center">' +
          '<div class="qz-result-ic">' +
            '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m5 13 4.5 4.5L19 7"/></svg>' +
          '</div>' +
          '<p class="qz-stage-mark">Stage ' + pad2(idx + 1) + ' Clear</p>' +
          '<h2 class="qz-result-title">' + (idx + 1) + '단계 통과!</h2>' +
          '<p class="qz-result-sub">' + escapeHtml(st.theme) + ' · 10문항 중 ' + state.stageCorrect + '문항 정답<br>' +
            '다음 단계로 진출합니다. 소요시간은 계속 이어서 측정됩니다.</p>' +
          '<div class="qz-stats">' +
            '<div class="qz-stat"><p class="qz-stat-k">정답</p><p class="qz-stat-v">' + state.stageCorrect + '<small> / 10</small></p></div>' +
            '<div class="qz-stat"><p class="qz-stat-k">오답</p><p class="qz-stat-v">' + state.stageWrong + '<small> / 10</small></p></div>' +
            '<div class="qz-stat"><p class="qz-stat-k">소요시간</p><p class="qz-stat-v">' + formatTime(Date.now() - state.startedAt) + '</p></div>' +
          '</div>' +
          '<div class="qz-cta-row">' +
            '<button class="qz-btn qz-btn-gold" type="button" id="qzNextStage">' + (nextIdx + 1) + '단계로' +
              '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12h13m0 0-5-5m5 5-5 5"/></svg>' +
            '</button>' +
          '</div>' +
        '</div>';
      show('qzStageResult');
      var btn = document.getElementById('qzNextStage');
      if (btn) btn.addEventListener('click', function () {
        state.stageIdx = nextIdx;
        showStageIntro();
      });
      return;
    }

    /* 탈락 */
    node.innerHTML =
      '<div class="qz-center">' +
        '<div class="qz-result-ic is-fail">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7 7l10 10M17 7 7 17"/></svg>' +
        '</div>' +
        '<p class="qz-stage-mark">Stage ' + pad2(idx + 1) + ' Out</p>' +
        '<h2 class="qz-result-title">' + (idx + 1) + '단계에서 탈락했습니다</h2>' +
        '<p class="qz-result-sub">' + escapeHtml(st.theme) + ' · 10문항 중 ' + state.stageCorrect + '문항 정답<br>' +
          '오답이 3개 이상이면 해당 단계에서 탈락합니다. 다시 도전하면 1단계부터 새로 시작합니다.</p>' +
        '<div class="qz-stats">' +
          '<div class="qz-stat"><p class="qz-stat-k">도달 단계</p><p class="qz-stat-v">' + (idx + 1) + '<small> / 3</small></p></div>' +
          '<div class="qz-stat"><p class="qz-stat-k">맞힌 문항</p><p class="qz-stat-v">' + state.totalCorrect + '<small> / 30</small></p></div>' +
          '<div class="qz-stat"><p class="qz-stat-k">소요시간</p><p class="qz-stat-v">' + formatTime(state.endedAt - state.startedAt) + '</p></div>' +
        '</div>' +
        '<div class="qz-cta-row">' +
          '<button class="qz-btn qz-btn-gold" type="button" id="qzRetry">1단계부터 다시 도전</button>' +
          '<a class="qz-btn qz-btn-line" href="#qzHall">명예의 전당 보기</a>' +
        '</div>' +
        '<p class="qz-stage-desc" style="margin-top:16px">이번 기록은 명예의 전당에 남았습니다. 오답 노트처럼 의료용어 카드를 다시 보고 도전해 보세요.</p>' +
      '</div>';
    show('qzStageResult');
    var retry = document.getElementById('qzRetry');
    if (retry) retry.addEventListener('click', function () {
      state = freshState(state ? state.nick : '');
      showStageIntro();
    });
    renderHall();
  }

  function renderFinal() {
    var timeMs = state.endedAt - state.startedAt;
    var node = document.getElementById('qzFinal');
    var shareText = buildShareText(state.code, timeMs);

    var stageRows = state.results.map(function (r) {
      return '<div class="qz-stat"><p class="qz-stat-k">' + r.stage + '단계</p><p class="qz-stat-v">' +
        r.correct + '<small> / 10</small></p></div>';
    }).join('');

    node.innerHTML =
      '<div class="qz-center">' +
        '<div class="qz-result-ic">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3.5 14.6 9l6 .9-4.3 4.2 1 6-5.3-2.8L6.7 20l1-6L3.4 9.9l6-.9z"/></svg>' +
        '</div>' +
        '<p class="qz-stage-mark">Challenge Complete</p>' +
        '<h2 class="qz-result-title">3단계 최종 통과!<br>MCVC 장학금 1차 도전 완료</h2>' +
        '<p class="qz-result-sub">축하합니다, ' + escapeHtml(state.nick) + '님.<br>아래 인증코드와 성적을 네이버 톡톡으로 보내 1차 도전을 접수해 주세요.</p>' +
        '<div class="qz-stats">' +
          '<div class="qz-stat"><p class="qz-stat-k">정답</p><p class="qz-stat-v">' + state.totalCorrect + '<small> / 30</small></p></div>' +
          '<div class="qz-stat"><p class="qz-stat-k">소요시간</p><p class="qz-stat-v">' + formatTime(timeMs) + '</p></div>' +
          '<div class="qz-stat"><p class="qz-stat-k">통과 단계</p><p class="qz-stat-v">3<small> / 3</small></p></div>' +
        '</div>' +
        '<div class="qz-code-box">' +
          '<p class="qz-code-k">도전 인증코드</p>' +
          '<code class="qz-code" id="qzCode">' + escapeHtml(state.code) + '</code>' +
          '<p class="qz-code-help">닉네임·성적·소요시간과 함께 톡톡으로 보내 주세요.</p>' +
        '</div>' +
        '<div class="qz-final-actions">' +
          '<a class="qz-btn qz-btn-gold" href="' + TALK_URL + '" target="_blank" rel="noopener noreferrer">' +
            '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M20.5 11.4a8.2 8.2 0 0 1-12 7.3l-4.3 1.4 1.4-4.2A8.2 8.2 0 1 1 20.5 11.4Z"/><path d="M8.6 10.2h.01M12 10.2h.01M15.4 10.2h.01"/></svg>' +
            '<span>톡톡으로 1차 도전 접수</span>' +
          '</a>' +
          '<button class="qz-btn qz-btn-line" type="button" id="qzCopyAll">성적·코드 복사</button>' +
          '<button class="qz-btn qz-btn-line" type="button" id="qzAgain">다시 도전</button>' +
        '</div>' +
        '<div class="qz-stats" style="margin-top:22px">' + stageRows + '</div>' +
        '<p class="qz-stage-desc" style="margin-top:16px">기록은 이 기기의 명예의 전당에 저장되었습니다.<br>동점일 때는 소요시간이 빠른 순으로 순위가 정해집니다.</p>' +
      '</div>';
    show('qzFinal');

    var copyBtn = document.getElementById('qzCopyAll');
    if (copyBtn) copyBtn.addEventListener('click', function () {
      copyText(shareText, copyBtn, '성적·코드 복사');
    });
    var again = document.getElementById('qzAgain');
    if (again) again.addEventListener('click', function () {
      state = freshState(state.nick);
      showStageIntro();
    });
    renderHall();
  }

  function buildShareText(code, timeMs) {
    return '[MCVC 장학금 1차 도전 완료]\n' +
      '닉네임: ' + state.nick + '\n' +
      '인증코드: ' + code + '\n' +
      '성적: 3단계 최종 통과 · ' + totalQuestions() + '문항 중 ' + state.totalCorrect + '문항 정답\n' +
      '소요시간: ' + formatTime(timeMs);
  }

  function copyText(text, btn, original) {
    function done() {
      if (!btn) return;
      btn.classList.add('is-copied');
      btn.textContent = '복사되었습니다';
      window.setTimeout(function () {
        btn.classList.remove('is-copied');
        btn.textContent = original;
      }, 1800);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallback(); });
    } else { fallback(); }
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed'; ta.style.top = '-1000px';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        done();
      } catch (e) { window.prompt('아래 내용을 복사해 주세요.', text); }
    }
  }

  /* ---------------------------------------------------------
     8) 기록 저장 · 인증코드
     --------------------------------------------------------- */
  function makeCode() {
    var d = new Date();
    var mmdd = pad2(d.getMonth() + 1) + pad2(d.getDate());
    var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    var code = '';
    var guard = 0;
    do {
      var seed = [state.nick, state.totalCorrect, state.endedAt, Date.now(), Math.random(), guard].join('|');
      var h = 2166136261;
      for (var i = 0; i < seed.length; i++) {
        h ^= seed.charCodeAt(i);
        h = (h * 16777619) >>> 0;
      }
      var out = '';
      for (var k = 0; k < 4; k++) {
        h = (h * 1103515245 + 12345) >>> 0;
        out += chars.charAt(h % chars.length);
      }
      code = 'MCVC-Q1-' + mmdd + '-' + out;
      guard++;
    } while (MCVCQuizStore.hasCode(code) && guard < 12);
    return code;
  }

  function saveRecord(passed) {
    var timeMs = state.endedAt - state.startedAt;
    var record = {
      id: 'r' + state.endedAt.toString(36) + Math.floor(Math.random() * 1000).toString(36),
      source: 'mcvc-quiz-v1',
      nickname: state.nick,
      passed: !!passed,
      stageReached: passed ? STAGES.length : state.stageIdx + 1,
      correct: state.totalCorrect,
      total: totalQuestions(),
      timeMs: timeMs,
      code: passed ? state.code : null,
      perStage: state.results.map(function (r) {
        return { stage: r.stage, theme: r.theme, correct: r.correct, wrong: r.wrong, passed: r.passed };
      }),
      createdAt: new Date(state.endedAt).toISOString()
    };
    lastRecordId = record.id;
    MCVCQuizStore.add(record);
    try { window.localStorage.setItem(NICK_KEY, state.nick); } catch (e) {}
  }

  /* ---------------------------------------------------------
     9) 명예의 전당
     --------------------------------------------------------- */
  function renderHall() {
    var body = document.getElementById('qzHallBody');
    var empty = document.getElementById('qzHallEmpty');
    var tableWrap = document.getElementById('qzTableWrap');
    if (!body) return;

    var list = MCVCQuizStore.ranking().slice(0, 10);
    var clearBtn = document.getElementById('qzHallClear');
    if (clearBtn) clearBtn.hidden = list.length === 0;
    if (!list.length) {
      body.innerHTML = '';
      if (empty) empty.hidden = false;
      if (tableWrap) tableWrap.hidden = true;
      return;
    }
    if (empty) empty.hidden = true;
    if (tableWrap) tableWrap.hidden = false;

    body.innerHTML = list.map(function (r, i) {
      var rank = i + 1;
      var stageTxt = r.passed ? '3단계 통과' : (r.stageReached || 1) + '단계 탈락';
      var tagCls = r.passed ? 'qz-tag' : 'qz-tag is-out';
      return '<tr' + (r.id === lastRecordId ? ' class="is-new"' : '') + '>' +
        '<td><span class="qz-rank' + (rank <= 3 ? ' is-top' : '') + '">' + rank + '</span></td>' +
        '<td class="qz-nick">' + escapeHtml(r.nickname || '-') + '</td>' +
        '<td><span class="' + tagCls + '">' + stageTxt + '</span></td>' +
        '<td class="num">' + (r.correct || 0) + ' / ' + (r.total || totalQuestions()) + '</td>' +
        '<td class="num">' + formatTime(r.timeMs || 0) + '</td>' +
        '</tr>';
    }).join('');
  }

  /* ---------------------------------------------------------
     10) 초기화
     --------------------------------------------------------- */
  function init() {
    var form = document.getElementById('qzForm');
    var input = document.getElementById('qzNick');
    var msg = document.getElementById('qzFormMsg');

    try {
      var saved = window.localStorage.getItem(NICK_KEY);
      if (saved && input) input.value = saved;
    } catch (e) {}

    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var nick = (input.value || '').trim().replace(/\s+/g, ' ');
        if (nick.length < 2) {
          msg.textContent = '닉네임을 2자 이상 입력해 주세요.';
          input.focus();
          return;
        }
        if (nick.length > 12) {
          msg.textContent = '닉네임은 12자까지 입력할 수 있습니다.';
          input.focus();
          return;
        }
        msg.textContent = '';
        startRun(nick);
      });
    }

    var next = document.getElementById('qzNext');
    if (next) next.addEventListener('click', nextQuestion);

    var clearBtn = document.getElementById('qzHallClear');
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        if (window.confirm('이 기기에 저장된 도전 기록을 모두 지울까요? 지운 기록은 되돌릴 수 없습니다.')) {
          MCVCQuizStore.clear();
          lastRecordId = null;
          renderHall();
        }
      });
    }

    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') tickTimer();
    });

    window.addEventListener('beforeunload', function (e) {
      if (state && state.startedAt && !state.endedAt) {
        e.preventDefault();
        e.returnValue = '';
        return '';
      }
    });

    renderHall();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else { init(); }

  /* 추후 Google Sheets 연동용 (콘솔에서 확인 가능) */
  window.MCVCQuiz = {
    store: MCVCQuizStore,
    stages: STAGES,
    passMin: PASS_MIN
  };
})();
