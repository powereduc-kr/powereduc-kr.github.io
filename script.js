/* =========================================================
   파워교육컨설팅 — interactions
   ========================================================= */
(function () {
  'use strict';

  var header = document.getElementById('siteHeader');
  var nav = document.getElementById('primaryNav');
  var navToggle = document.getElementById('navToggle');
  var mobileBar = document.getElementById('mobileBar');
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav-link'));
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- header state on scroll ---------- */
  var lastY = -1;
  function onScroll() {
    var y = window.pageYOffset || document.documentElement.scrollTop;
    if (y === lastY) return;
    lastY = y;
    if (header) header.classList.toggle('is-scrolled', y > 12);
    if (mobileBar) mobileBar.classList.toggle('is-visible', y > 520);
    if (y < 120) {
      navLinks.forEach(function (link) { link.classList.remove('is-active'); });
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- mobile menu ---------- */
  function setMenu(open) {
    if (!nav || !navToggle) return;
    nav.classList.toggle('is-open', open);
    navToggle.classList.toggle('is-open', open);
    navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    navToggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    document.body.style.overflow = open ? 'hidden' : '';
  }

  if (navToggle) {
    navToggle.addEventListener('click', function () {
      setMenu(!nav.classList.contains('is-open'));
    });
  }
  navLinks.forEach(function (link) {
    link.addEventListener('click', function () { setMenu(false); });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav && nav.classList.contains('is-open')) {
      setMenu(false);
      if (navToggle) navToggle.focus();
    }
  });
  window.addEventListener('resize', function () {
    if (window.innerWidth > 900 && nav && nav.classList.contains('is-open')) setMenu(false);
  });

  /* ---------- reveal on scroll ---------- */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  if (reduce || !('IntersectionObserver' in window)) {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    revealEls.forEach(function (el) { revealObserver.observe(el); });

    // hero content shows immediately after paint
    window.requestAnimationFrame(function () {
      document.querySelectorAll('.hero .reveal').forEach(function (el) { el.classList.add('is-in'); });
    });
  }
  window.__pecReveal = true;

  /* ---------- active nav link ---------- */
  var sectionIds = [];
  navLinks.forEach(function (link) {
    var href = link.getAttribute('href') || '';
    if (href.charAt(0) === '#' && href.length > 1) {
      var id = href.slice(1);
      if (sectionIds.indexOf(id) === -1) sectionIds.push(id);
    }
  });
  var sections = sectionIds
    .map(function (id) { return document.getElementById(id); })
    .filter(Boolean);

  if ('IntersectionObserver' in window && sections.length) {
    var setActive = function (id) {
      navLinks.forEach(function (link) {
        link.classList.toggle('is-active', link.getAttribute('href') === '#' + id);
      });
    };
    var sectionObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) setActive(entry.target.id);
      });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
    sections.forEach(function (sec) { sectionObserver.observe(sec); });
  }

  /* ---------- footer year ---------- */
  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------- count link clicks (no-op placeholder for analytics) ---------- */
  document.querySelectorAll('a[href^="tel:"]').forEach(function (a) {
    a.addEventListener('click', function () {
      document.documentElement.setAttribute('data-last-call', a.getAttribute('href'));
    });
  });
})();

/* =========================================================
   VISITOR EVENT — 오늘의 교육 퀴즈 & 행운 복권 긁기
   ========================================================= */
(function () {
  'use strict';

  var TALK_URL = 'https://talk.naver.com/ct/w5urqp?frm=mnmb#nafullscreen';
  var PASS_RATIO = 0.45;            // 복권 공개 기준(긁힌 비율)
  var CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

  /* ---------- 문제 풀: 5지선다형(choice) / 괄호넣기(blank) ---------- */
  var POOL = [
    // --- 5지선다형 ---
    { type: 'choice', cat: '국어 어휘',
      q: "'금일(今日)'과 같은 뜻의 말은?",
      options: ['어제', '오늘', '내일', '모레', '그저께'], answer: 1,
      hint: "'今'은 '이제 금' 자입니다.",
      note: "'금일(今日)'은 '오늘'을 뜻합니다. '작일'은 어제, '명일'은 내일입니다." },
    { type: 'choice', cat: '문해력',
      q: '문해력(文解力)에 대한 설명으로 가장 알맞은 것은?',
      options: ['글을 빠르게 읽는 속도', '글의 내용을 이해하고 활용하는 능력', '한자를 많이 아는 정도', '글씨를 바르게 쓰는 능력', '책을 많이 읽는 습관'], answer: 1,
      hint: "'읽고 이해해 쓸 줄 아는 힘'에 가깝습니다.",
      note: '문해력은 글을 읽고 이해한 내용을 상황에 맞게 활용하는 능력입니다.' },
    { type: 'choice', cat: '수학',
      q: '1부터 10까지 자연수를 모두 더한 값은?',
      options: ['45', '50', '55', '60', '65'], answer: 2,
      hint: '10×11÷2로 계산할 수 있습니다.',
      note: '1부터 10까지의 합은 55입니다. n(n+1)÷2 공식으로 구합니다.' },
    { type: 'choice', cat: '교육 심리',
      q: '자신의 사고 과정을 스스로 인식하고 점검하는 능력을 뜻하는 말은?',
      options: ['메타인지', '자기효능감', '인지부조화', '학습전이', '동기부여'], answer: 0,
      hint: "'meta'는 '~에 대하여, ~을 넘어'라는 뜻입니다.",
      note: "메타인지는 '생각에 대한 생각'으로, 자신의 이해와 사고를 점검하고 조절하는 능력입니다." },
    { type: 'choice', cat: '학습 이론',
      q: "에빙하우스의 '망각곡선'이 말하는 것으로 가장 알맞은 것은?",
      options: ['학습 직후에 가장 많이 잊는다', '하루가 지나면 거의 다 잊는다', '잊는 양은 시간과 관계없이 일정하다', '복습은 망각에 영향을 주지 못한다', '잊는 속도는 지능에 비례한다'], answer: 0,
      hint: "'직후'와 '급격'이라는 두 단어를 떠올려 보세요.",
      note: '학습 직후에 망각이 가장 급격히 일어나므로, 초기에 복습하는 것이 효과적입니다.' },
    { type: 'choice', cat: '맞춤법',
      q: '다음 중 맞춤법이 옳은 것은?',
      options: ['웬지 오늘은 잘 될 것 같다', '왠지 오늘은 잘 될 것 같다', '왠일로 이렇게 일찍 왔어?', '왠일인지 궁금하다', '웬지 모르게 기분이 좋다'], answer: 1,
      hint: "'왠지'는 '왜인지'의 줄임말입니다.",
      note: "'왠지'는 '왜인지'의 줄임말이고, '웬일'은 '어찌된 일'을 뜻합니다." },
    { type: 'choice', cat: '영어',
      q: "'phonics(파닉스)'가 가르치는 것은?",
      options: ['문장의 문법 구조', '글의 논리 구조', '소리와 철자의 관계', '단어의 어원', '문단의 요지'], answer: 2,
      hint: '소리 내어 읽는 훈련과 관련이 있습니다.',
      note: '파닉스는 알파벳 소리와 철자의 관계를 익혀 단어를 읽어 내는 학습법입니다.' },
    { type: 'choice', cat: '한자 성어',
      q: "'온고지신(溫故知新)'의 뜻은?",
      options: ['새것을 먼저 익힌다', '옛것을 익혀 새것을 안다', '어려움 속에서 지혜를 얻는다', '겸손하게 남의 말을 듣는다', '오래된 것을 그대로 지킨다'], answer: 1,
      hint: "'故'는 옛것, '新'은 새것입니다.",
      note: '온고지신은 옛것을 익혀 그것을 바탕으로 새것을 깨닫는다는 뜻입니다.' },
    { type: 'choice', cat: '독서 교육',
      q: '책을 대충 훑지 않고 내용을 곱씹으며 꼼꼼하게 읽는 방식은?',
      options: ['다독', '속독', '통독', '정독', '발췌독'], answer: 3,
      hint: "'바를 정(精)' 자를 씁니다.",
      note: '정독은 내용을 정확히 이해하며 꼼꼼하게 읽는 방식입니다.' },
    { type: 'choice', cat: '수학',
      q: '삼각형 세 내각의 크기의 합은?',
      options: ['90°', '120°', '180°', '270°', '360°'], answer: 2,
      hint: '직각 두 개를 붙인 만큼입니다.',
      note: '삼각형 세 내각의 합은 항상 180°입니다.' },
    { type: 'choice', cat: '교육 과정',
      q: '고등학생이 진로와 적성에 맞춰 과목을 선택하고 학점을 이수하는 제도는?',
      options: ['자유학기제', '고교학점제', '최소성취수준제', '무학년제', '집중이수제'], answer: 1,
      hint: "'학점'이 이름에 들어 있습니다.",
      note: '고교학점제는 학생이 진로에 따라 과목을 선택해 학점을 이수하는 제도입니다.' },
    { type: 'choice', cat: '입시',
      q: "대학 입시에서 '수시'와 '정시'를 나누는 기준으로 가장 알맞은 것은?",
      options: ['지원 자격', '전형 시기와 전형 요소', '학교 소재지', '학년별 석차', '지원 인원'], answer: 1,
      hint: '수능 성적 반영 여부를 떠올려 보세요.',
      note: '수시는 학생부·논술·실기 등으로 수능 전에, 정시는 수능 성적을 중심으로 선발합니다.' },
    { type: 'choice', cat: '국제 평가',
      q: 'OECD가 3년마다 실시하는 학업성취도 국제 비교 연구는?',
      options: ['TIMSS', 'PIRLS', 'PISA', 'IELTS', 'TOEFL'], answer: 2,
      hint: "'만 15세 학생'을 대상으로 합니다.",
      note: 'PISA는 OECD가 만 15세 학생을 대상으로 실시하는 국제 학업성취도 비교 연구입니다.' },
    { type: 'choice', cat: '영어 어휘',
      q: "'philanthropy'의 뜻으로 가장 알맞은 것은?",
      options: ['박애·자선', '철학', '문헌학', '애국심', '검소함'], answer: 0,
      hint: "'phil(사랑)'과 'anthrop(인간)'이 합쳐진 말입니다.",
      note: 'philanthropy는 인류를 사랑하는 마음, 곧 박애와 자선을 뜻합니다.' },
    { type: 'choice', cat: '맞춤법',
      q: "'되'와 '돼'의 쓰임이 옳은 것은?",
      options: ['그렇게 하면 안 되요.', '그렇게 하면 안 돼요.', '이제 집에 가도 되요?', '용돈을 다 쓰면 안 됬어.', '내일 다시 되요.'], answer: 1,
      hint: "'돼'는 '되어'로 바꿔 말이 되면 맞습니다.",
      note: "'돼'는 '되어'의 준말입니다. '안 되어요 → 안 돼요'가 맞습니다." },

    // --- 괄호넣기 ---
    { type: 'blank', cat: '국어 어휘',
      before: "'금일(今日)'이 '오늘'을 뜻하듯, '어제'를 뜻하는 한자어는 '",
      after: "'입니다.",
      answers: ['작일', '昨日'],
      hint: "금(今)·명(明)과 짝을 이루는 글자입니다.",
      note: "'작일(昨日)'이 '어제'를 뜻합니다." },
    { type: 'blank', cat: '독서 교육',
      before: '한 권을 곱씹으며 꼼꼼하게 읽는 방식을 \'',
      after: "'이라고 합니다.",
      answers: ['정독', '精讀'],
      hint: "'바를 정(精)' 자를 씁니다.",
      note: '정독은 내용을 정확히 이해하며 꼼꼼히 읽는 방식입니다.' },
    { type: 'blank', cat: '학습 습관',
      before: "학습한 내용을 오래 기억하려면 일정한 간격을 두고 '",
      after: "'하는 것이 효과적입니다.",
      answers: ['복습', '複習'],
      hint: "'다시 익힌다'는 뜻의 두 글자입니다.",
      note: '에빙하우스의 망각곡선에 따르면 초기의 복습이 기억을 오래 유지시킵니다.' },
    { type: 'blank', cat: '교육 심리',
      before: "자신의 사고를 점검하는 '생각에 대한 생각'을 '",
      after: "'인지'라고 합니다.",
      answers: ['메타', 'meta'],
      hint: "영어로 'meta'라고 씁니다.",
      note: '메타인지는 자신의 사고 과정을 인식하고 조절하는 능력입니다.' },
    { type: 'blank', cat: '수학',
      before: "삼각형 세 내각의 크기의 합은 '",
      after: "'도입니다.",
      answers: ['180', '180도'],
      hint: '직각 두 개를 붙인 만큼입니다.',
      note: '삼각형 세 내각의 합은 180°입니다.' },
    { type: 'blank', cat: '맞춤법',
      before: "'왜인지'의 줄임말은 '왠지'이고, '어찌된 일'을 뜻하는 말은 '",
      after: "'일'입니다.",
      answers: ['웬', '웬일'],
      hint: "'온갖'이라는 뜻을 지닌 한 글자입니다.",
      note: "'웬일'은 '어찌된 일'을 뜻하고, '왠지'는 '왜인지'의 준말입니다." },
    { type: 'blank', cat: '문해력',
      before: "글을 읽고 뜻을 이해해 활용하는 힘을 '",
      after: "'력'이라고 합니다.",
      answers: ['문해', '文解'],
      hint: "'글월 문(文)'과 '풀 해(解)'를 씁니다.",
      note: '문해력은 글을 읽고 이해해 활용하는 능력입니다.' },
    { type: 'blank', cat: '자기주도 학습',
      before: "스스로 목표를 세우고 학습을 조절하는 힘을 '자기",
      after: "' 학습'이라고 합니다.",
      answers: ['주도', '主導'],
      hint: "'스스로 이끈다'는 뜻입니다.",
      note: '자기주도 학습은 스스로 계획하고 점검하며 배우는 방식입니다.' },
    { type: 'blank', cat: '영어',
      before: "영어에서 소리와 철자의 관계를 익히는 학습법은 '",
      after: "'(phonics)입니다.",
      answers: ['파닉스', 'phonics', '파닉'],
      hint: "한글로는 '파닉스'라고 씁니다.",
      note: '파닉스는 알파벳의 소리와 철자 관계를 익혀 단어를 읽는 학습법입니다.' },
    { type: 'blank', cat: '교육 과정',
      before: "고등학생이 진로에 맞춰 과목을 선택하고 학점을 이수하는 제도는 '고교",
      after: "'제'입니다.",
      answers: ['학점', '學點'],
      hint: "'이수한 단위'를 뜻하는 두 글자입니다.",
      note: '고교학점제는 학생이 진로에 따라 과목을 선택해 학점을 이수하는 제도입니다.' }
  ];

  /* ---------- 혜택 코드 (방문 1회에 1개) ---------- */
  function makeCode() {
    var d = new Date();
    var mm = ('0' + (d.getMonth() + 1)).slice(-2);
    var dd = ('0' + d.getDate()).slice(-2);
    var tail = '';
    for (var i = 0; i < 4; i++) {
      tail += CODE_CHARS.charAt(Math.floor(Math.random() * CODE_CHARS.length));
    }
    return 'PEC-PSY-' + mm + dd + '-' + tail;
  }
  var sessionCode = makeCode();

  function $(id) { return document.getElementById(id); }

  /* ---------- 코드 복사 ---------- */
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-1000px';
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        ok ? resolve() : reject(new Error('copy failed'));
      } catch (err) { reject(err); }
    });
  }

  function initCopyButtons(scope) {
    Array.prototype.slice.call(scope.querySelectorAll('[data-copy]')).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var target = document.querySelector(btn.getAttribute('data-copy'));
        if (!target) return;
        var label = btn.querySelector('.event-btn-label');
        var original = label ? label.textContent : '';
        copyText(target.textContent.trim()).then(function () {
          if (label) label.textContent = '복사되었습니다';
          btn.classList.add('is-copied');
          window.setTimeout(function () {
            if (label) label.textContent = original;
            btn.classList.remove('is-copied');
          }, 2400);
        }, function () {
          var range = document.createRange();
          range.selectNodeContents(target);
          var sel = window.getSelection();
          sel.removeAllRanges();
          sel.addRange(range);
          if (label) label.textContent = '코드를 선택했습니다';
          window.setTimeout(function () { if (label) label.textContent = original; }, 2400);
        });
      });
    });
  }

  /* ---------- 오늘의 퀴즈 ---------- */
  var quizCard = $('quizCard');
  var quizCat = $('quizCat');
  var quizDate = $('quizDate');
  var quizChoice = $('quizChoice');
  var quizBlank = $('quizBlank');
  var quizQuestion = $('quizQuestion');
  var quizOptions = $('quizOptions');
  var quizFeedback = $('quizFeedback');
  var quizNext = $('quizNext');
  var quizReward = $('quizReward');
  var quizCode = $('quizCode');
  var tabs = Array.prototype.slice.call(document.querySelectorAll('[data-quiz-type]'));
  var blankSentence = $('blankSentence');
  var blankInput = $('blankInput');
  var blankSubmit = $('blankSubmit');
  var blankHintBtn = $('blankHintBtn');
  var blankHint = $('blankHint');

  var LETTERS = ['①', '②', '③', '④', '⑤', '⑥'];
  var current = 0;
  var answered = false;

  function dayOfYear() {
    var now = new Date();
    var start = new Date(now.getFullYear(), 0, 1);
    return Math.floor((now - start) / 86400000) + 1;
  }

  function todayLabel() {
    var d = new Date();
    var days = ['일', '월', '화', '수', '목', '금', '토'];
    return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + days[d.getDay()] + '요일';
  }

  function firstOfType(type) {
    for (var i = 0; i < POOL.length; i++) { if (POOL[i].type === type) return i; }
    return 0;
  }

  function nextOfType(type, from) {
    for (var i = 1; i <= POOL.length; i++) {
      var idx = (from + i) % POOL.length;
      if (POOL[idx].type === type) return idx;
    }
    return from;
  }

  function normalize(text) {
    return String(text || '')
      .toLowerCase()
      .replace(/[\s\u00a0]/g, '')
      .replace(/[.,!?~'"“”‘’`·ㆍ()\[\]{}<>《》]/g, '');
  }

  function setFeedback(html, isWrong) {
    if (!quizFeedback) return;
    quizFeedback.innerHTML = html;
    quizFeedback.className = 'quiz-feedback' + (isWrong ? ' is-wrong' : '');
  }

  function syncTabs(type) {
    tabs.forEach(function (tab) {
      var on = tab.getAttribute('data-quiz-type') === type;
      tab.classList.toggle('is-active', on);
      tab.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function showReward() {
    if (!quizReward) return;
    quizCode.textContent = sessionCode;
    quizReward.hidden = false;
  }

  function renderQuiz() {
    var q = POOL[current];
    answered = false;
    syncTabs(q.type);
    quizCat.textContent = q.cat;
    quizDate.textContent = todayLabel();
    quizReward.hidden = true;
    setFeedback('');

    if (q.type === 'choice') {
      quizChoice.hidden = false;
      quizBlank.hidden = true;
      quizQuestion.textContent = q.q;
      quizOptions.innerHTML = '';
      q.options.forEach(function (text, i) {
        var li = document.createElement('li');
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'quiz-option';
        var mark = document.createElement('span');
        mark.className = 'opt-mark';
        mark.textContent = LETTERS[i];
        var body = document.createElement('span');
        body.className = 'opt-text';
        body.textContent = text;
        btn.appendChild(mark);
        btn.appendChild(body);
        btn.addEventListener('click', function () { chooseOption(i, btn); });
        li.appendChild(btn);
        quizOptions.appendChild(li);
      });
    } else {
      quizChoice.hidden = true;
      quizBlank.hidden = false;
      blankSentence.innerHTML = '';
      blankSentence.appendChild(document.createTextNode(q.before));
      var slot = document.createElement('span');
      slot.className = 'blank-slot';
      slot.setAttribute('aria-label', '빈칸');
      blankSentence.appendChild(slot);
      blankSentence.appendChild(document.createTextNode(q.after));
      blankInput.value = '';
      blankInput.disabled = false;
      blankInput.classList.remove('is-correct');
      blankSubmit.disabled = false;
      blankSubmit.hidden = false;
      blankHint.hidden = true;
      blankHint.textContent = '';
      blankHintBtn.textContent = '힌트 보기';
      blankHintBtn.setAttribute('aria-expanded', 'false');
      blankHintBtn.hidden = false;
    }
  }

  function chooseOption(i, btn) {
    if (answered) return;
    var q = POOL[current];
    if (i === q.answer) {
      answered = true;
      btn.classList.add('is-correct');
      Array.prototype.slice.call(quizOptions.querySelectorAll('.quiz-option')).forEach(function (b) {
        b.disabled = true;
        b.classList.remove('is-wrong');
      });
      setFeedback('<b>정답입니다.</b> ' + q.note);
      showReward();
    } else {
      btn.classList.add('is-wrong');
      setFeedback('<b>다시 한 번!</b> 힌트 · ' + q.hint, true);
    }
  }

  function submitBlank() {
    if (answered) return;
    var q = POOL[current];
    var value = normalize(blankInput.value);
    if (!value) {
      setFeedback('<b>답을 적어 주세요.</b> 빈칸에 들어갈 말을 입력하시면 됩니다.', true);
      blankInput.focus();
      return;
    }
    var ok = q.answers.some(function (a) { return normalize(a) === value; });
    if (ok) {
      answered = true;
      blankInput.classList.add('is-correct');
      blankInput.disabled = true;
      blankSubmit.disabled = true;
      blankHintBtn.hidden = true;
      setFeedback('<b>정답입니다.</b> ' + q.note);
      showReward();
    } else {
      blankInput.classList.remove('is-correct');
      blankHint.hidden = false;
      blankHint.textContent = '힌트 · ' + q.hint;
      setFeedback('<b>아직이에요.</b> 힌트를 보고 다시 적어 보세요.', true);
      blankInput.focus();
      blankInput.select();
    }
  }

  if (quizCard && quizOptions) {
    var choiceIdx = [];
    for (var ci = 0; ci < POOL.length; ci++) {
      if (POOL[ci].type === 'choice') choiceIdx.push(ci);
    }
    current = choiceIdx[(dayOfYear() - 1) % choiceIdx.length];

    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        var type = tab.getAttribute('data-quiz-type');
        if (POOL[current].type === type) return;
        current = nextOfType(type, current);
        renderQuiz();
      });
    });

    quizNext.addEventListener('click', function () {
      current = nextOfType(POOL[current].type, current);
      renderQuiz();
      var meta = quizBody.querySelector('.quiz-meta');
      if (meta) {
        var box = meta.getBoundingClientRect();
        if (box.top < 0 || box.bottom > window.innerHeight) {
          meta.scrollIntoView({ block: 'center', behavior: 'smooth' });
        }
      }
    });

    blankSubmit.addEventListener('click', submitBlank);
    blankInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); submitBlank(); }
    });
    blankHintBtn.addEventListener('click', function () {
      var open = blankHint.hidden;
      blankHint.hidden = !open;
      if (open && !blankHint.textContent) {
        blankHint.textContent = '힌트 · ' + POOL[current].hint;
      }
      blankHintBtn.textContent = open ? '힌트 닫기' : '힌트 보기';
      blankHintBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    renderQuiz();
    initCopyButtons(quizCard);
  }

  /* ---------- 행운 복권 긁기 ---------- */
  var stage = $('scratchStage');
  var canvas = $('scratchCanvas');
  if (stage && canvas && canvas.getContext) {
    var ctx = canvas.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var luckyReward = $('luckyReward');
    var luckyCode = $('luckyCode');
    var scratchHint = $('scratchHint');
    var btnReveal = $('scratchReveal');
    var btnReset = $('scratchReset');
    var drawing = false;
    var lastPoint = null;
    var revealed = false;
    var touched = false;
    var lastCheck = 0;

    function sizeCanvas() {
      var rect = stage.getBoundingClientRect();
      var w = Math.max(1, Math.round(rect.width));
      var h = Math.max(1, Math.round(rect.height));
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { w: w, h: h };
    }

    function spaced(text, gap) {
      return text.split('').join(gap);
    }

    function drawFoil() {
      var size = sizeCanvas();
      var w = size.w, h = size.h;
      ctx.clearRect(0, 0, w, h);

      var g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#F2E1B8');
      g.addColorStop(0.26, '#E3C489');
      g.addColorStop(0.52, '#CFA75B');
      g.addColorStop(0.76, '#E8D09E');
      g.addColorStop(1, '#C69A4B');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, .17)';
      ctx.lineWidth = 1;
      for (var x = -h; x < w + h; x += 13) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + h, h);
        ctx.stroke();
      }
      ctx.restore();

      var rg = ctx.createRadialGradient(w * 0.24, h * 0.14, 0, w * 0.24, h * 0.14, Math.max(w, h) * 0.9);
      rg.addColorStop(0, 'rgba(255, 255, 255, .46)');
      rg.addColorStop(0.55, 'rgba(255, 255, 255, .07)');
      rg.addColorStop(1, 'rgba(120, 86, 28, .18)');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = 'rgba(255, 255, 255, .52)';
      ctx.lineWidth = 1;
      ctx.strokeRect(8.5, 8.5, w - 17, h - 17);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      var cx = w / 2;
      var cy = h / 2;

      ctx.fillStyle = 'rgba(8, 20, 38, .52)';
      ctx.font = '600 10px "Noto Sans KR", sans-serif';
      ctx.fillText(spaced('SCRATCH CARD', '\u2009'), cx, cy - h * 0.26);

      ctx.fillStyle = 'rgba(8, 20, 38, .74)';
      ctx.font = '500 ' + Math.round(Math.min(w * 0.105, 38)) + 'px "Cormorant Garamond", "Noto Serif KR", serif';
      ctx.fillText(spaced('LUCKY', '\u2009\u2009'), cx, cy - 2);

      ctx.fillStyle = 'rgba(8, 20, 38, .58)';
      ctx.font = '500 ' + Math.round(Math.min(w * 0.035, 13)) + 'px "Noto Sans KR", sans-serif';
      ctx.fillText('손가락으로 긁어 보세요', cx, cy + h * 0.21);
    }

    function scratchDot(p, r) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = '#000';
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }

    function scratchLine(from, to) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 30;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
    }

    function coverage() {
      var w = canvas.width, h = canvas.height;
      if (!w || !h) return 0;
      var data;
      try { data = ctx.getImageData(0, 0, w, h).data; } catch (err) { return 0; }
      var step = 8, total = 0, cleared = 0;
      for (var y = 0; y < h; y += step) {
        var row = y * w;
        for (var x = 0; x < w; x += step) {
          total++;
          if (data[(row + x) * 4 + 3] < 40) cleared++;
        }
      }
      return total ? cleared / total : 0;
    }

    function revealCard() {
      if (revealed) return;
      revealed = true;
      stage.classList.add('is-revealed');
      canvas.setAttribute('aria-hidden', 'true');
      luckyCode.textContent = sessionCode;
      luckyReward.hidden = false;
      scratchHint.textContent = '혜택이 열렸습니다. 코드를 복사해 네이버 톡톡으로 보내 주세요.';
      scratchHint.classList.add('is-done');
      btnReveal.hidden = true;
      btnReset.hidden = false;
    }

    function resetCard() {
      revealed = false;
      drawing = false;
      lastPoint = null;
      touched = false;
      stage.classList.remove('is-revealed');
      canvas.removeAttribute('aria-hidden');
      luckyReward.hidden = true;
      scratchHint.textContent = '카드를 손가락이나 마우스로 문질러 긁어 보세요. 절반 가까이 긁히면 혜택이 공개됩니다.';
      scratchHint.classList.remove('is-done');
      btnReveal.hidden = false;
      btnReset.hidden = true;
      drawFoil();
    }

    function pointOf(e) {
      var rect = canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    }

    function maybeCheck(force) {
      if (revealed) return;
      var now = Date.now();
      if (!force && now - lastCheck < 120) return;
      lastCheck = now;
      if (coverage() >= PASS_RATIO) revealCard();
    }

    canvas.addEventListener('pointerdown', function (e) {
      if (revealed) return;
      touched = true;
      drawing = true;
      if (canvas.setPointerCapture) {
        try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
      }
      lastPoint = pointOf(e);
      scratchDot(lastPoint, 15);
      e.preventDefault();
    });

    canvas.addEventListener('pointermove', function (e) {
      if (!drawing || revealed) return;
      var p = pointOf(e);
      if (lastPoint) scratchLine(lastPoint, p);
      lastPoint = p;
      e.preventDefault();
      maybeCheck(false);
    });

    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (type) {
      canvas.addEventListener(type, function () {
        if (!drawing) return;
        drawing = false;
        lastPoint = null;
        maybeCheck(true);
      });
    });

    btnReveal.addEventListener('click', revealCard);
    btnReset.addEventListener('click', resetCard);

    var resizeTimer = null;
    window.addEventListener('resize', function () {
      if (resizeTimer) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(function () {
        if (revealed || drawing) return;
        touched = false;
        drawFoil();
      }, 220);
    });

    drawFoil();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { if (!revealed && !touched) drawFoil(); });
    }
    initCopyButtons(stage.parentNode);
  }
})();
