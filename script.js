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
  var menuOpenLabel = (navToggle && navToggle.getAttribute('data-label-open')) || '메뉴 열기';
  var menuCloseLabel = (navToggle && navToggle.getAttribute('data-label-close')) || '메뉴 닫기';
  function setMenu(open) {
    if (!nav || !navToggle) return;
    nav.classList.toggle('is-open', open);
    navToggle.classList.toggle('is-open', open);
    navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    navToggle.setAttribute('aria-label', open ? menuCloseLabel : menuOpenLabel);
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
   · 페이지 본문 #event 섹션과 첫 방문 팝업(#eventModal)이
     같은 위젯 스크립트를 공유합니다.
   ========================================================= */
(function () {
  'use strict';

  var PASS_RATIO = 0.45;            // 복권 공개 기준(긁힌 비율)
  var CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  var HIDE_KEY = 'pecEventModalHide';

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

  function qs(sel, root) { return (root || document).querySelector(sel); }
  function qsa(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }

  /* ---------- 혜택 코드 (방문 1회에 1개, 팝업·본문 공유) ---------- */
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
    if (!scope) return;
    qsa('[data-copy]', scope).forEach(function (btn) {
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

  /* =========================================================
     오늘의 교육 퀴즈 (위젯)
     ========================================================= */
  var LETTERS = ['①', '②', '③', '④', '⑤', '⑥'];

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

  function createQuiz(root, opts) {
    if (!root) return null;
    var questionEl = qs('[data-quiz-question]', root);
    var optionsEl = qs('[data-quiz-options]', root);
    if (!questionEl || !optionsEl) return null;

    opts = opts || {};

    var catEl = qs('[data-quiz-cat]', root);
    var dateEl = qs('[data-quiz-date]', root);
    var choiceEl = qs('[data-quiz-choice]', root);
    var blankEl = qs('[data-quiz-blank]', root);
    var feedbackEl = qs('[data-quiz-feedback]', root);
    var nextBtn = qs('[data-quiz-next]', root);
    var rewardEl = qs('[data-reward]', root);
    var codeEl = qs('[data-code]', root);
    var sentenceEl = qs('[data-blank-sentence]', root);
    var inputEl = qs('[data-blank-input]', root);
    var submitBtn = qs('[data-blank-submit]', root);
    var hintBtn = qs('[data-blank-hint-btn]', root);
    var hintEl = qs('[data-blank-hint]', root);
    var tabs = qsa('[data-quiz-type]', root);

    var code = sessionCode;
    var current = 0;
    var answered = false;

    function navigate() {
      if (typeof opts.onNavigate === 'function') opts.onNavigate();
    }

    function setFeedback(html, isWrong) {
      if (!feedbackEl) return;
      feedbackEl.innerHTML = html;
      feedbackEl.className = 'quiz-feedback' + (isWrong ? ' is-wrong' : '');
    }

    function syncTabs(type) {
      tabs.forEach(function (tab) {
        var on = tab.getAttribute('data-quiz-type') === type;
        tab.classList.toggle('is-active', on);
        tab.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }

    function showReward() {
      if (!rewardEl) return;
      if (codeEl) codeEl.textContent = code;
      rewardEl.hidden = false;
      if (typeof opts.onReward === 'function') opts.onReward(rewardEl);
    }

    function renderQuiz() {
      var q = POOL[current];
      if (!q) return;
      answered = false;
      syncTabs(q.type);
      if (catEl) catEl.textContent = q.cat;
      if (dateEl) dateEl.textContent = todayLabel();
      if (rewardEl) rewardEl.hidden = true;
      setFeedback('');

      if (q.type === 'choice') {
        if (choiceEl) choiceEl.hidden = false;
        if (blankEl) blankEl.hidden = true;
        questionEl.textContent = q.q;
        optionsEl.innerHTML = '';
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
          optionsEl.appendChild(li);
        });
      } else {
        if (choiceEl) choiceEl.hidden = true;
        if (blankEl) blankEl.hidden = false;
        if (sentenceEl) {
          sentenceEl.innerHTML = '';
          sentenceEl.appendChild(document.createTextNode(q.before));
          var slot = document.createElement('span');
          slot.className = 'blank-slot';
          slot.setAttribute('aria-label', '빈칸');
          sentenceEl.appendChild(slot);
          sentenceEl.appendChild(document.createTextNode(q.after));
        }
        if (inputEl) {
          inputEl.value = '';
          inputEl.disabled = false;
          inputEl.classList.remove('is-correct');
        }
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.hidden = false;
        }
        if (hintEl) {
          hintEl.hidden = true;
          hintEl.textContent = '';
        }
        if (hintBtn) {
          hintBtn.textContent = '힌트 보기';
          hintBtn.setAttribute('aria-expanded', 'false');
          hintBtn.hidden = false;
        }
      }
    }

    function chooseOption(i, btn) {
      if (answered) return;
      var q = POOL[current];
      if (i === q.answer) {
        answered = true;
        btn.classList.add('is-correct');
        qsa('.quiz-option', optionsEl).forEach(function (b) {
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
      if (answered || !inputEl) return;
      var q = POOL[current];
      var value = normalize(inputEl.value);
      if (!value) {
        setFeedback('<b>답을 적어 주세요.</b> 빈칸에 들어갈 말을 입력하시면 됩니다.', true);
        inputEl.focus();
        return;
      }
      var ok = q.answers.some(function (a) { return normalize(a) === value; });
      if (ok) {
        answered = true;
        inputEl.classList.add('is-correct');
        inputEl.disabled = true;
        if (submitBtn) submitBtn.disabled = true;
        if (hintBtn) hintBtn.hidden = true;
        setFeedback('<b>정답입니다.</b> ' + q.note);
        showReward();
      } else {
        inputEl.classList.remove('is-correct');
        if (hintEl) {
          hintEl.hidden = false;
          hintEl.textContent = '힌트 · ' + q.hint;
        }
        setFeedback('<b>아직이에요.</b> 힌트를 보고 다시 적어 보세요.', true);
        inputEl.focus();
        inputEl.select();
      }
    }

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
        navigate();
      });
    });

    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        current = nextOfType(POOL[current].type, current);
        renderQuiz();
        navigate();
      });
    }

    if (submitBtn) submitBtn.addEventListener('click', submitBlank);
    if (inputEl) {
      inputEl.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); submitBlank(); }
      });
    }
    if (hintBtn) {
      hintBtn.addEventListener('click', function () {
        if (!hintEl) return;
        var open = hintEl.hidden;
        hintEl.hidden = !open;
        if (open && !hintEl.textContent) {
          hintEl.textContent = '힌트 · ' + POOL[current].hint;
        }
        hintBtn.textContent = open ? '힌트 닫기' : '힌트 보기';
        hintBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    }

    renderQuiz();
    initCopyButtons(root);

    return { render: renderQuiz };
  }

  /* =========================================================
     행운 복권 긁기 (위젯)
     ========================================================= */
  function createScratch(root, opts) {
    if (!root) return null;
    var stage = qs('.scratch', root);
    var canvas = qs('[data-scratch-canvas]', root) || qs('.scratch-cover', root);
    if (!stage || !canvas || !canvas.getContext) return null;

    opts = opts || {};

    var ctx = canvas.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var rewardEl = qs('[data-reward]', root);
    var codeEl = qs('[data-code]', root);
    var hintEl = qs('[data-scratch-hint]', root);
    var btnReveal = qs('[data-scratch-reveal]', root);
    var btnReset = qs('[data-scratch-reset]', root);
    var code = sessionCode;

    var drawing = false;
    var lastPoint = null;
    var revealed = false;
    var touched = false;
    var lastCheck = 0;

    function sizeCanvas() {
      var rect = stage.getBoundingClientRect();
      var w = Math.round(rect.width);
      var h = Math.round(rect.height);
      if (w < 2 || h < 2) return null;           // 화면에 보이지 않는 상태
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
      if (!size) return;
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
      if (codeEl) codeEl.textContent = code;
      if (rewardEl) rewardEl.hidden = false;
      if (hintEl) {
        hintEl.textContent = '혜택이 열렸습니다. 코드를 복사해 네이버 톡톡으로 보내 주세요.';
        hintEl.classList.add('is-done');
      }
      if (btnReveal) btnReveal.hidden = true;
      if (btnReset) btnReset.hidden = false;
      if (typeof opts.onReveal === 'function') opts.onReveal();
    }

    function resetCard() {
      revealed = false;
      drawing = false;
      lastPoint = null;
      touched = false;
      stage.classList.remove('is-revealed');
      canvas.removeAttribute('aria-hidden');
      if (rewardEl) rewardEl.hidden = true;
      if (hintEl) {
        hintEl.textContent = '카드를 손가락이나 마우스로 문질러 긁어 보세요. 절반 가까이 긁히면 혜택이 공개됩니다.';
        hintEl.classList.remove('is-done');
      }
      if (btnReveal) btnReveal.hidden = false;
      if (btnReset) btnReset.hidden = true;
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

    if (btnReveal) btnReveal.addEventListener('click', revealCard);
    if (btnReset) btnReset.addEventListener('click', resetCard);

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
    initCopyButtons(root);

    return {
      relayout: function () { if (!revealed) drawFoil(); },
      isRevealed: function () { return revealed; }
    };
  }

  /* =========================================================
     페이지 본문 #event 섹션
     ========================================================= */
  var pageEvent = document.getElementById('event');
  if (pageEvent) {
    createQuiz(qs('[data-quiz-widget]', pageEvent), {
      onNavigate: function () {
        var meta = qs('.quiz-meta', pageEvent);
        if (!meta) return;
        var box = meta.getBoundingClientRect();
        if (box.top < 0 || box.bottom > window.innerHeight) {
          meta.scrollIntoView({ block: 'center', behavior: 'smooth' });
        }
      }
    });
    createScratch(qs('[data-scratch-widget]', pageEvent), {});
  }

  /* =========================================================
     첫 방문 이벤트 팝업 (Step 1 행운 복권 → Step 2 오늘의 퀴즈)
     ========================================================= */
  (function initEventModal() {
    var modal = document.getElementById('eventModal');
    if (!modal) return;

    var dialog = qs('.ev-modal-dialog', modal);
    var steps = qsa('.ev-step', modal);
    var stage = qs('[data-ev-stage]', modal);
    var titleEl = qs('#evSlideTitle', modal);
    var curEl = qs('#evCur', modal);
    var totalEl = qs('#evTotal', modal);
    var prevBtn = qs('[data-ev-prev]', modal);
    var nextBtn = qs('[data-ev-next]', modal);
    var shell = qs('.ev-modal-shell', modal);

    /* 팝업 1번은 시즌 카드(현재 2027 송구영신 카드) — 시즌이 바뀌면 이 자리만 교체한다.
       그 뒤 2번 '행운 복권 긁기', 3번 '오늘의 교육 퀴즈'는 늘 고정이고, 이어서 시즌·이슈 포스터(현재 TOSEL 4종)가
       붙어 모두 7장을 무한 순환한다(7→1, 1→7).
       ?tosel=1 로 들어오면 곧바로 TOSEL 첫 포스터(4번)가 열린다. */
    var isToselLink = /[?&]tosel=1(&|$)/.test(window.location.search);
    var firstStep = isToselLink ? 'tosel1' : 'newyear';

    /* 화면(슬라이드) 순서 — 시즌 카드(1) → 고정 복권(2) → 고정 퀴즈(3) → 시즌 포스터 */
    var PREFERRED = ['newyear', 'lucky', 'quiz', 'tosel1', 'tosel2', 'tosel3', 'tosel4'];
    var order = [];
    PREFERRED.forEach(function (name) {
      if (qs('.ev-step[data-step="' + name + '"]', modal)) order.push(name);
    });
    steps.forEach(function (step) {
      var name = step.getAttribute('data-step');
      if (name && order.indexOf(name) === -1) order.push(name);
    });
    var totalSlides = order.length;
    if (totalEl) totalEl.textContent = totalSlides;

    /* 복권·퀴즈 모두 독립 슬라이드 — 화면 번호는 순서 그대로 1부터 */
    function slideNo(name) {
      var i = order.indexOf(name);
      return i < 0 ? 1 : i + 1;
    }

    var current = firstStep;

    function revealInDialog(el) {
      if (!el || !dialog) return;
      var box = el.getBoundingClientRect();
      var sbox = dialog.getBoundingClientRect();
      var top = dialog.scrollTop + (box.top - sbox.top) - 14;
      if (top < 0) top = 0;
      try { dialog.scrollTo({ top: top, behavior: 'smooth' }); } catch (err) { dialog.scrollTop = top; }
    }

    var scratch = createScratch(qs('.ev-step[data-step="lucky"] [data-scratch-widget]', modal), {
      onReveal: function () { revealInDialog(qs('[data-reward]', qs('.ev-step[data-step="lucky"]', modal))); }
    });
    var quiz = createQuiz(qs('.ev-step[data-step="quiz"] [data-quiz-widget]', modal), {
      onNavigate: function () { if (dialog) dialog.scrollTop = 0; },
      onReward: revealInDialog
    });

    var isOpen = false;
    var lastFocus = null;

    function pad2(n) { return ('0' + n).slice(-2); }

    function todayKey() {
      var d = new Date();
      return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
    }

    function isSnoozed() {
      try { return window.localStorage.getItem(HIDE_KEY) === todayKey(); } catch (err) { return false; }
    }

    function snoozeToday() {
      try { window.localStorage.setItem(HIDE_KEY, todayKey()); } catch (err) {}
    }

    function showStep(name, focusHead) {
      current = name;
      steps.forEach(function (step) {
        var on = step.getAttribute('data-step') === name;
        step.hidden = !on;
        step.classList.toggle('is-active', on);
      });
      var active = qs('.ev-step.is-active', modal);
      var label = (active && active.getAttribute('data-title')) || '';
      if (titleEl) {
        titleEl.textContent = label;
        titleEl.hidden = !label;
      }
      if (curEl) curEl.textContent = slideNo(name);
      var isPoster = !!(active && active.classList.contains('ev-tosel'));
      if (dialog) dialog.classList.toggle('is-poster', isPoster);
      if (shell) shell.classList.toggle('is-poster', isPoster);
      /* 포스터 슬라이드에서는 팝업 바깥 여백을 줄여 세로 공간을 포스터에 내준다 */
      modal.classList.toggle('is-poster', isPoster);
      if (dialog) dialog.scrollTop = 0;
      if (name === 'lucky' && scratch) {
        window.requestAnimationFrame(function () { scratch.relayout(); });
      }
      if (focusHead) {
        var head = qs('.ev-step.is-active h2', modal);
        if (head && head.focus) {
          try { head.focus({ preventScroll: true }); } catch (err) { head.focus(); }
        }
      }
    }

    function moveSlide(delta) {
      /* 마지막 장에서 다음을 누르면 1장으로, 1장에서 이전을 누르면 마지막 장으로 돌아간다.
         시즌 카드(1) · 복권(2) · 퀴즈(3) · 포스터(4~7) 모두 같은 무게의 독립 슬라이드다. */
      var n = order.length;
      if (!n) return;
      var idx = order.indexOf(current);
      if (idx < 0) idx = 0;
      idx = (idx + delta + n) % n;
      showStep(order[idx]);
    }

    /* ---------- PC: 상단 바를 잡고 옮기기 · 우하단 손잡이로 크기 조절 ---------- */
    var topbar = qs('.ev-topbar', modal);
    var grip = qs('.ev-resize', modal);
    var offset = { x: 0, y: 0 };
    var drag = null;

    function isWide() { return window.innerWidth > 768; }

    function clampOffset(x, y) {
      var vw = window.innerWidth, vh = window.innerHeight;
      var maxX = Math.max(0, (vw - shell.offsetWidth) / 2 - 8);
      var maxY = Math.max(0, (vh - shell.offsetHeight) / 2 - 8);
      return {
        x: Math.max(-maxX, Math.min(maxX, x)),
        y: Math.max(-maxY, Math.min(maxY, y))
      };
    }

    function applyOffset() {
      if (!shell) return;
      if (!offset.x && !offset.y) shell.style.transform = '';
      else shell.style.transform = 'translate3d(' + offset.x + 'px,' + offset.y + 'px,0)';
    }

    function resetBox() {
      offset = { x: 0, y: 0 };
      drag = null;
      if (topbar) topbar.classList.remove('is-grabbing');
      if (shell) {
        shell.style.transform = '';
        shell.style.width = '';
        shell.style.height = '';
      }
    }

    if (topbar) {
      topbar.addEventListener('pointerdown', function (e) {
        if (!isOpen || !isWide() || e.button !== 0) return;
        if (e.target && e.target.closest && e.target.closest('button, a, input, select, textarea')) return;
        drag = { type: 'move', sx: e.clientX, sy: e.clientY, ox: offset.x, oy: offset.y };
        topbar.classList.add('is-grabbing');
        try { topbar.setPointerCapture(e.pointerId); } catch (err) {}
        e.preventDefault();
      });
    }

    if (grip) {
      grip.addEventListener('pointerdown', function (e) {
        if (!isOpen || !isWide() || e.button !== 0) return;
        drag = { type: 'size', sx: e.clientX, sy: e.clientY, w: shell.offsetWidth, h: shell.offsetHeight };
        try { grip.setPointerCapture(e.pointerId); } catch (err) {}
        e.preventDefault();
      });
    }

    document.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.sx;
      var dy = e.clientY - drag.sy;
      if (drag.type === 'move') {
        offset = clampOffset(drag.ox + dx, drag.oy + dy);
        applyOffset();
      } else {
        var vw = window.innerWidth, vh = window.innerHeight;
        var maxH = Math.min(900, Math.round(vh * 0.90), vh - 36);
        var w = Math.max(340, Math.min(Math.min(vw - 40, 900), drag.w + dx));
        var h = Math.max(320, Math.min(maxH, drag.h + dy));
        shell.style.width = Math.round(w) + 'px';
        shell.style.height = Math.round(h) + 'px';
        offset = clampOffset(offset.x, offset.y);
        applyOffset();
      }
      e.preventDefault();
    });

    ['pointerup', 'pointercancel'].forEach(function (type) {
      document.addEventListener(type, function () {
        if (!drag) return;
        drag = null;
        if (topbar) topbar.classList.remove('is-grabbing');
      });
    });

    window.addEventListener('resize', function () {
      if (!isOpen) return;
      if (!isWide()) { resetBox(); return; }
      offset = clampOffset(offset.x, offset.y);
      applyOffset();
    });

    function openModal() {
      if (isOpen) return;
      isOpen = true;
      lastFocus = document.activeElement;
      modal.hidden = false;
      modal.setAttribute('aria-hidden', 'false');
      document.body.classList.add('is-modal-open');
      showStep(firstStep);
      window.requestAnimationFrame(function () {
        if (scratch) scratch.relayout();
        if (dialog && dialog.focus) {
          try { dialog.focus({ preventScroll: true }); } catch (err) { dialog.focus(); }
        }
        window.setTimeout(loadPosters, 300);
      });
    }

    function closeModal() {
      if (!isOpen) return;
      isOpen = false;
      resetBox();
      modal.hidden = true;
      modal.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('is-modal-open');
      if (lastFocus && lastFocus.focus) {
        try { lastFocus.focus({ preventScroll: true }); } catch (err) {}
      }
    }

    modal.addEventListener('click', function (e) {
      var nav = e.target && e.target.closest ? e.target.closest('[data-ev-prev],[data-ev-next]') : null;
      if (nav) {
        moveSlide(nav.hasAttribute('data-ev-next') ? 1 : -1);
        return;
      }
      var target = e.target && e.target.closest ? e.target.closest('[data-modal-close],[data-modal-snooze],[data-goto]') : null;
      if (!target) return;
      if (target.hasAttribute('data-goto')) {
        showStep(target.getAttribute('data-goto'));
        return;
      }
      if (target.hasAttribute('data-modal-snooze')) {
        snoozeToday();
        closeModal();
        return;
      }
      closeModal();
    });

    function trapFocus(e) {
      if (!dialog) return;
      var items = qsa('a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])', dialog)
        .filter(function (el) { return !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length); });
      if (!items.length) return;
      var first = items[0];
      var last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', function (e) {
      if (!isOpen) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        closeModal();
        return;
      }
      if (e.key === 'Tab') trapFocus(e);
      var tgt = e.target;
      var typing = tgt && tgt.tagName && /^(INPUT|TEXTAREA|SELECT)$/.test(tgt.tagName);
      if (!typing && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
        e.preventDefault();
        moveSlide(e.key === 'ArrowRight' ? 1 : -1);
      }
    });

    /* 모바일 좌우 스와이프로 포스터 넘기기 */
    if (stage) {
      var startX = 0, startY = 0, tracking = false;
      stage.addEventListener('touchstart', function (e) {
        if (e.touches.length !== 1) { tracking = false; return; }
        var t = e.target;
        if (t && t.closest && t.closest('[data-scratch-canvas], input, textarea')) { tracking = false; return; }
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        tracking = true;
      }, { passive: true });
      stage.addEventListener('touchend', function (e) {
        if (!tracking) return;
        tracking = false;
        var t = e.changedTouches && e.changedTouches[0];
        if (!t) return;
        var dx = t.clientX - startX;
        var dy = t.clientY - startY;
        if (Math.abs(dx) < 46 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
        moveSlide(dx > 0 ? -1 : 1);
      }, { passive: true });
    }

    window.__pecEventModal = { open: openModal, close: closeModal, quiz: quiz };

    var forced = /[?&](event|tosel)=1(&|$)/.test(window.location.search);
    /* ?program=tosel 같은 프로그램 상세 링크로 들어온 방문자에게는
       프로그램 모달만 보여 주고 첫 방문 이벤트 팝업은 겹쳐 띄우지 않는다 */
    var programLink = /[?&]program=/.test(window.location.search);
    if (!programLink && (forced || !isSnoozed())) {
      window.setTimeout(openModal, 450);
    } else {
      modal.setAttribute('aria-hidden', 'true');
    }

    /* 팝업이 열릴 때 나머지 포스터를 받아 둔다 (그전에는 내려받지 않도록 data-src) */
    function loadPosters() {
      qsa('.ev-step.ev-tosel img[data-src]', modal).forEach(function (img) {
        img.src = img.getAttribute('data-src');
        img.removeAttribute('data-src');
      });
    }
  })();
})();

/* =========================================================
   BRAND SOUND — 보컬 로고송 · 5P·5E·5C 교육철학 BGM
   하단 한 줄(싱글라인) 플레이어(#bgmPlayer)와 철학 섹션 인라인 카드가 같은 음원 상태를 공유한다.
   ========================================================= */
(function () {
  'use strict';

  var root = document.getElementById('bgmPlayer');
  var audio = document.getElementById('bgmAudio');
  if (!root || !audio) return;

  /* 페이지마다 다른 음원을 쓰도록 #bgmPlayer 의 data 속성을 먼저 본다.
     (메인 홈 = 파워교육컨설팅 로고송 · /mcvc/ = MCVC 학생 합창송·비전 BGM)
     data-vocal-src / data-bgm-src : 음원 경로(페이지 기준 상대 경로)
     data-vocal-label / data-bgm-label : 플레이어에 표시할 곡 이름
     data-vocal-short / data-bgm-short : [⇄ 곡 전환] 버튼에 쓸 짧은 이름
     data-vocal-icon / data-bgm-icon : 곡 이름 앞 이모지
     data-vocal-dur / data-bgm-dur : 메타데이터 로딩 전에 보여 줄 길이(초) */
  function numAttr(name, fallback) {
    var v = parseFloat(root.getAttribute(name));
    return isFinite(v) && v > 0 ? v : fallback;
  }

  var TRACKS = {
    vocal: {
      src: root.getAttribute('data-vocal-src') || 'assets/audio/pec_vocal.mp3',
      label: root.getAttribute('data-vocal-label') || '보컬 로고송',
      short: root.getAttribute('data-vocal-short') || '보컬',
      icon: root.getAttribute('data-vocal-icon') || '🎙️',
      dur: numAttr('data-vocal-dur', 74.14)
    },
    bgm: {
      src: root.getAttribute('data-bgm-src') || 'assets/audio/pec_bgm.mp3',
      label: root.getAttribute('data-bgm-label') || '교육철학 BGM',
      short: root.getAttribute('data-bgm-short') || 'BGM',
      icon: root.getAttribute('data-bgm-icon') || '🎹',
      dur: numAttr('data-bgm-dur', 74.0)
    }
  };

  var VOLUME_KEY = 'pecBgmVolume';
  var LEGACY_PAUSE_KEY = 'pecBgmPausedByUser';  /* 예전 버전이 남긴 '자동재생 영구 차단' 표시 */
  var BASE_VOLUME = 35; /* 0.35 */

  /* 기본 재생 트랙 — 페이지가 data-default-track 으로 정한다.
     (메인 홈 = bgm(교육철학 BGM) · /mcvc/ = vocal(학생 합창송), 지정이 없으면 vocal) */
  var defaultKey = root.getAttribute('data-default-track');
  var current = (defaultKey === 'bgm' || defaultKey === 'vocal') ? defaultKey : 'vocal';
  var loadedKey = null;
  var pendingSeek = 0;
  var positions = { vocal: 0, bgm: 0 };

  /* 방문자가 직접 누른 일시정지는 이 화면에 머무는 동안만 유지한다.
     (예전처럼 localStorage 에 남겨 다음 방문의 자동재생을 막지 않는다) */
  var userPaused = false;
  /* 아직 한 번도 재생되지 않은 상태 — 재생 버튼에 골드 펄스 힌트를 준다 */
  var awaiting = true;

  var playBtn = root.querySelector('[data-bgm-play]');
  var seekEl = root.querySelector('[data-bgm-seek]');
  var elapsedEl = root.querySelector('[data-bgm-elapsed]');
  var totalEl = root.querySelector('[data-bgm-total]');
  var nowEl = root.querySelector('[data-bgm-now]');
  var switchBtn = root.querySelector('[data-bgm-switch]');
  var switchLabel = root.querySelector('[data-bgm-switch-label]');
  var statusEl = root.querySelector('[data-bgm-status]');
  var rows = Array.prototype.slice.call(document.querySelectorAll('[data-bs-track]'));
  var lyricBtns = Array.prototype.slice.call(document.querySelectorAll('[data-bs-lyrics]'));

  /* ---------- 첫 방문 팝업(#eventModal) 안의 로고송 컨트롤 ----------
     팝업이 화면 전체를 덮고 있어(z-index 300) 하단 #bgmPlayer(z-index 90)는
     누를 수 없다. 그래서 팝업 안에도 같은 음원 상태에 묶인 컨트롤을 둔다.
     팝업 버튼은 "로고송"을 바로 재생/일시정지하고, 두 칩으로 보컬 로고송과
     교육철학 BGM을 전환한다. 음원 엘리먼트는 #bgmAudio 하나뿐이라
     하단 플레이어와 상태·소리가 겹치지 않는다. */
  var modalBgm = document.querySelector('[data-ev-bgm]');
  var modalPlayBtn = modalBgm ? modalBgm.querySelector('[data-ev-bgm-play]') : null;
  var modalPlayLabel = modalBgm ? modalBgm.querySelector('[data-ev-bgm-play-label]') : null;
  var modalTrackBtns = Array.prototype.slice.call(document.querySelectorAll('[data-ev-bgm-track]'));

  function fmt(sec) {
    if (!isFinite(sec) || sec < 0) sec = 0;
    var m = Math.floor(sec / 60);
    var s = Math.floor(sec % 60);
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  /* 전체 길이는 반올림해서 보여 준다 (73.66초 → 1:14, 카드에 적힌 길이와 같게) */
  function fmtTotal(sec) {
    if (!isFinite(sec) || sec < 0) sec = 0;
    sec = Math.round(sec);
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  function trackDur(key) {
    if (key === current && isFinite(audio.duration) && audio.duration > 0) return audio.duration;
    return TRACKS[key].dur;
  }

  function fillRange(el, value, max) {
    if (!el) return;
    if (max > 0) el.max = String(max);
    if (!el.matches(':active') && Math.abs((parseFloat(el.value) || 0) - value) > 0.25) {
      el.value = String(value);
    }
    var pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
    el.style.setProperty('--p', pct.toFixed(2) + '%');
  }

  function render() {
    var playing = !audio.paused && !audio.ended;
    var dur = trackDur(current);
    var pos = loadedKey === current ? (audio.currentTime || 0) : (positions[current] || 0);
    if (pos > dur) pos = dur;

    root.classList.toggle('is-playing', playing);
    root.classList.toggle('is-awaiting', awaiting && !userPaused && !playing);

    if (playBtn) {
      playBtn.setAttribute('aria-label', playing ? '일시정지' : '재생');
      playBtn.setAttribute('aria-pressed', playing ? 'true' : 'false');
    }
    if (nowEl) nowEl.textContent = TRACKS[current].icon + ' ' + TRACKS[current].label;

    var other = current === 'vocal' ? 'bgm' : 'vocal';
    if (switchLabel) switchLabel.textContent = '⇄ ' + TRACKS[other].short;
    if (switchBtn) switchBtn.setAttribute('aria-label', '다른 곡 듣기 — ' + TRACKS[other].label);

    fillRange(seekEl, pos, dur);
    if (elapsedEl) elapsedEl.textContent = fmt(pos);
    if (totalEl) totalEl.textContent = fmtTotal(dur);

    /* 팝업 안 로고송 컨트롤도 같은 상태로 맞춘다 */
    if (modalBgm) {
      var vocalOn = playing && current === 'vocal';
      modalBgm.classList.toggle('is-vocal-playing', vocalOn);
      modalBgm.classList.toggle('is-awaiting', awaiting && !userPaused && !playing);
      if (modalPlayBtn) {
        modalPlayBtn.setAttribute('aria-label', vocalOn ? '보컬 로고송 일시정지' : '보컬 로고송 재생');
        modalPlayBtn.setAttribute('aria-pressed', vocalOn ? 'true' : 'false');
      }
      if (modalPlayLabel) modalPlayLabel.textContent = vocalOn ? '로고송 일시정지' : '로고송 재생';
      modalTrackBtns.forEach(function (btn) {
        var key = btn.getAttribute('data-ev-bgm-track');
        var on = key === current;
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        btn.classList.toggle('is-playing', on && playing);
      });
    }

    rows.forEach(function (row) {
      var key = row.getAttribute('data-bs-track');
      var isCur = key === current;
      var rDur = trackDur(key);
      var rPos = isCur ? pos : Math.min(positions[key] || 0, rDur);
      row.classList.toggle('is-active', isCur);
      row.classList.toggle('is-playing', isCur && playing);
      fillRange(row.querySelector('[data-bs-seek]'), rPos, rDur);
      var timeEl = row.querySelector('[data-bs-time]');
      if (timeEl) timeEl.textContent = fmt(rPos) + ' / ' + fmtTotal(rDur);
      var rowBtn = row.querySelector('[data-bs-toggle]');
      if (rowBtn) rowBtn.setAttribute('aria-label', (isCur && playing ? '일시정지' : '재생') + ' — ' + TRACKS[key].label);
    });
  }

  function showStatus(msg) {
    if (!statusEl) return;
    statusEl.textContent = msg;
    statusEl.hidden = !msg;
  }

  function loadTrack(key) {
    if (loadedKey === key) return;
    loadedKey = key;
    pendingSeek = positions[key] || 0;
    audio.src = TRACKS[key].src;
  }

  /* ---------- 첫 조작 대기(캡처 단계) ----------
     브라우저가 소리 있는 자동재생을 막았을 때, 방문자가 화면 어디든 처음
     손을 대거나 누르거나 스크롤하는 그 순간을 캡처 단계에서 잡아 바로 재생한다.
     capture: true 라서 모달 닫기나 하위 요소의 stopPropagation() 과 무관하게 감지된다. */
  var GESTURE_SKIP = '[data-bgm-play],[data-bgm-switch],[data-bgm-seek],' +
                     '[data-bs-toggle],[data-bs-seek],[data-bs-lyrics],' +
                     '[data-ev-bgm-play],[data-ev-bgm-track],audio';
  var GESTURE_EVENTS = ['touchstart', 'touchend', 'click', 'pointerdown', 'scroll'];
  var GESTURE_OPTS = { capture: true, passive: true };
  var gestureArmed = false;

  function onGesture(ev) {
    if (!gestureArmed) return;
    var t = ev.target;
    if (t && t.closest && t.closest(GESTURE_SKIP)) return;   /* 플레이어 자신의 조작은 그 버튼이 처리한다 */
    disarmGesture();
    if (userPaused || !audio.paused) return;
    start(true);
  }

  function onKeyGesture(ev) {
    if (!gestureArmed) return;
    var t = ev.target;
    if (t && t.closest && t.closest(GESTURE_SKIP)) return;
    disarmGesture();
    if (userPaused || !audio.paused) return;
    start(true);
  }

  function armGesture() {
    if (gestureArmed || userPaused) return;
    gestureArmed = true;
    GESTURE_EVENTS.forEach(function (name) {
      window.addEventListener(name, onGesture, GESTURE_OPTS);
      document.addEventListener(name, onGesture, GESTURE_OPTS);
    });
    window.addEventListener('keydown', onKeyGesture, true);
    document.addEventListener('keydown', onKeyGesture, true);
  }

  function disarmGesture() {
    if (!gestureArmed) return;
    gestureArmed = false;
    GESTURE_EVENTS.forEach(function (name) {
      window.removeEventListener(name, onGesture, GESTURE_OPTS);
      document.removeEventListener(name, onGesture, GESTURE_OPTS);
    });
    window.removeEventListener('keydown', onKeyGesture, true);
    document.removeEventListener('keydown', onKeyGesture, true);
  }

  function start(silent) {
    loadTrack(current);
    var p = audio.play();
    if (p && typeof p.then === 'function') {
      p.then(function () {
        awaiting = false;
        disarmGesture();
        showStatus('');
        render();
      }).catch(function () {
        /* 아직 방문자의 첫 조작 전이라 막힌 경우 — 그 순간을 기다린다 */
        if (!userPaused) armGesture();
        if (!silent) showStatus('재생을 시작하지 못했습니다. 재생 버튼을 한 번 더 눌러 주세요.');
        render();
      });
    } else {
      awaiting = false;
      disarmGesture();
      render();
    }
  }

  function select(key, autoplay) {
    if (!TRACKS[key] || key === current) return;
    positions[current] = loadedKey === current ? (audio.currentTime || 0) : (positions[current] || 0);
    var wasPlaying = !audio.paused && loadedKey === current;
    current = key;
    audio.pause();
    loadedKey = null;
    loadTrack(key);
    if (autoplay || wasPlaying) start();
    else render();
  }

  function toggle(key) {
    if (key && key !== current) {
      userPaused = false;
      select(key, true);
      return;
    }
    if (audio.paused || audio.ended) {
      userPaused = false;
      start();
    } else {
      audio.pause();
      userPaused = true;
      render();
    }
  }

  function seekTo(key, value) {
    var t = parseFloat(value);
    if (!isFinite(t) || t < 0) t = 0;
    positions[key] = t;
    if (key !== current) {
      var wasPlaying = !audio.paused && loadedKey === current;
      select(key, wasPlaying);
      return;
    }
    if (audio.readyState >= 1 && isFinite(audio.duration) && audio.duration > 0) {
      try { audio.currentTime = Math.min(t, Math.max(0, audio.duration - 0.15)); } catch (err) {}
      pendingSeek = 0;
    } else {
      pendingSeek = t;
      loadTrack(current);
    }
    render();
  }

  function setVolume(pct) {
    var v = Number(pct);
    if (!isFinite(v)) v = BASE_VOLUME;
    v = Math.max(0, Math.min(100, v));
    audio.volume = v / 100;
  }

  /* ---------- audio events ---------- */
  audio.addEventListener('loadedmetadata', function () {
    if (pendingSeek > 0.2 && isFinite(audio.duration) && audio.duration > 0) {
      try { audio.currentTime = Math.min(pendingSeek, Math.max(0, audio.duration - 0.15)); } catch (err) {}
    }
    pendingSeek = 0;
    render();
  });
  audio.addEventListener('timeupdate', render);
  audio.addEventListener('play', render);
  audio.addEventListener('pause', render);
  audio.addEventListener('ended', render);
  audio.addEventListener('error', function () {
    showStatus('음원을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.');
    root.classList.remove('is-playing');
    render();
  });

  /* ---------- controls ---------- */
  if (playBtn) playBtn.addEventListener('click', function () { toggle(); });

  /* [⇄ 곡 전환] — 다음 곡으로 바로 넘겨 재생한다. */
  if (switchBtn) switchBtn.addEventListener('click', function () {
    userPaused = false;
    select(current === 'vocal' ? 'bgm' : 'vocal', true);
  });

  if (seekEl) seekEl.addEventListener('input', function () { seekTo(current, seekEl.value); });

  /* 팝업 안 재생 버튼 — 누르면 보컬 로고송이 바로 재생되고, 다시 누르면 일시정지된다.
     (교육철학 BGM 이 재생 중이어도 로고송으로 바꿔 튼다) */
  if (modalPlayBtn) modalPlayBtn.addEventListener('click', function () {
    userPaused = false;
    toggle('vocal');
  });

  /* 팝업 안 곡 선택 칩 — 보컬 로고송 / 교육철학 BGM */
  modalTrackBtns.forEach(function (btn) {
    var key = btn.getAttribute('data-ev-bgm-track');
    if (!TRACKS[key]) return;
    btn.addEventListener('click', function () {
      userPaused = false;
      toggle(key);
    });
  });

  rows.forEach(function (row) {
    var key = row.getAttribute('data-bs-track');
    if (!TRACKS[key]) return;
    var btn = row.querySelector('[data-bs-toggle]');
    var range = row.querySelector('[data-bs-seek]');
    if (btn) btn.addEventListener('click', function () { toggle(key); });
    if (range) range.addEventListener('input', function () { seekTo(key, range.value); });
  });

  /* 가사 보기 토글 — 인라인 카드의 [가사 보기] 버튼과 패널을 연결한다. */
  var tuckedByLyrics = false;
  lyricBtns.forEach(function (btn) {
    var panel = document.getElementById(btn.getAttribute('aria-controls'));
    if (!panel) return;
    var labelEl = btn.querySelector('[data-bs-lyrics-label]');
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', open ? 'false' : 'true');
      panel.hidden = open;
      if (labelEl) labelEl.textContent = open ? '가사 보기' : '가사 접기';
      if (!open) {
        /* 가사를 펼칠 때는 좁은 화면에서 한 줄 플레이어가 글자를 가리지 않도록 잠시 숨긴다
           (숨김 상태는 저장하지 않고, 가사를 닫으면 원래대로 되돌린다) */
        try {
          if (window.matchMedia('(max-width: 900px)').matches) {
            root.classList.add('is-tucked');
            tuckedByLyrics = true;
          }
        } catch (err) {}
        var r = panel.getBoundingClientRect();
        var vh = window.innerHeight || document.documentElement.clientHeight;
        if (r.bottom > vh - 16) {
          try { window.scrollBy({ top: r.bottom - vh + 26, behavior: 'smooth' }); } catch (err) {}
        }
      } else if (tuckedByLyrics) {
        root.classList.remove('is-tucked');
        tuckedByLyrics = false;
      }
    });
  });

  /* ---------- init ---------- */
  audio.volume = BASE_VOLUME / 100;
  var savedVol = null;
  try {
    savedVol = window.localStorage.getItem(VOLUME_KEY);
    /* 예전 버전이 남긴 '한 번 멈추면 자동재생 영구 차단' 표시를 지운다 */
    window.localStorage.removeItem(LEGACY_PAUSE_KEY);
  } catch (err) {}
  setVolume(savedVol === null ? BASE_VOLUME : savedVol);
  showStatus('');
  render();

  /* 1) 페이지를 여는 즉시 재생을 시도한다(브라우저·기기가 허용하면 바로 재생). */
  start(true);

  window.__pecBgm = {
    play: function (key) { toggle(key || current); },
    select: select,
    audio: audio,
    state: function () {
      return {
        track: current,
        playing: !audio.paused,
        time: audio.currentTime,
        volume: audio.volume,
        awaitingGesture: gestureArmed
      };
    }
  };
})();

/* =========================================================
   BGM PLAYER DRAG — 하단 음원 플레이어(#bgmPlayer) 끌어 옮기기
   · 바의 손잡이(⋮⋮)·이퀄라이저·곡 이름·시간·여백을 잡고 옮긴다.
     PC 마우스와 모바일 터치를 함께 다루려고 Pointer Events 를 쓴다.
   · 재생/곡 전환/진행 바는 건드리지 않는다. 5px 안쪽의 짧은 누름은 클릭으로 본다.
   · 화면 밖으로 나가지 않게 잡아 두고, 창 크기가 바뀌면 다시 안으로 넣는다.
   · 옮긴 자리는 localStorage('pecBgmPosition')에 남겨 홈 ↔ /mcvc/ 를 오가도 유지한다.
     (저장된 자리가 화면 밖이면 지우고 기본 자리로 되돌린다)
   ========================================================= */
(function () {
  'use strict';

  var root = document.getElementById('bgmPlayer');
  if (!root) return;

  var KEY = 'pecBgmPosition';
  var MARGIN = 8;      /* 화면 가장자리에서 최소로 남길 여백(px) */
  var THRESHOLD = 5;   /* 이보다 적게 움직이면 '누른 것'으로 보고 클릭을 살린다 */
  var NO_DRAG = 'button, a, input, select, textarea, audio, [contenteditable="true"]';

  var grip = root.querySelector('.bgm-grip');
  var moved = false;   /* 기본 자리에서 옮겨 둔 상태인지 */
  var pos = null;      /* { left, top } — 옮긴 자리(px) */
  var drag = null;     /* 지금 끌고 있는 상태 */
  var tap = null;      /* 손잡이 두 번 탭 판별용 */
  var resizeTimer = null;

  function vw() { return window.innerWidth || document.documentElement.clientWidth || 0; }
  function vh() { return window.innerHeight || document.documentElement.clientHeight || 0; }

  /* 좁은 화면에서는 플레이어 폭을 left/right 로 잡고 있다.
     옮길 때는 그 폭을 픽셀로 고정해 두어야 모양이 줄거나 늘지 않는다. */
  function pinWidth() {
    if (root.style.width) return;
    var w = root.offsetWidth || 0;
    if (w > 0) root.style.width = w + 'px';
  }

  /* 화면 안으로 좌표를 잡아 둔다 (플레이어 전체가 늘 보이게) */
  function clamp(left, top) {
    var w = root.offsetWidth || 0;
    var h = root.offsetHeight || 0;
    var maxW = Math.max(120, vw() - MARGIN * 2);
    if (w > maxW) {
      root.style.width = maxW + 'px';
      w = maxW;
    }
    var maxLeft = Math.max(MARGIN, vw() - w - MARGIN);
    var maxTop = Math.max(MARGIN, vh() - h - MARGIN);
    return {
      left: Math.min(Math.max(left, MARGIN), maxLeft),
      top: Math.min(Math.max(top, MARGIN), maxTop)
    };
  }

  function apply(left, top) {
    pinWidth();
    pos = clamp(left, top);
    moved = true;
    root.classList.add('is-moved');
    root.style.left = pos.left + 'px';
    root.style.top = pos.top + 'px';
    root.style.right = 'auto';
    root.style.bottom = 'auto';
    return pos;
  }

  function savePos() {
    if (!pos) return;
    try {
      window.localStorage.setItem(KEY, JSON.stringify({
        left: Math.round(pos.left), top: Math.round(pos.top), vw: vw(), vh: vh()
      }));
    } catch (err) {}
  }

  function clearSaved() {
    try { window.localStorage.removeItem(KEY); } catch (err) {}
  }

  /* 기본 자리(오른쪽 아래)로 되돌린다 */
  function reset() {
    pos = null;
    moved = false;
    root.classList.remove('is-dragging', 'is-moved');
    root.style.left = '';
    root.style.top = '';
    root.style.right = '';
    root.style.bottom = '';
    root.style.width = '';
  }

  function restore() {
    var raw = null;
    try { raw = window.localStorage.getItem(KEY); } catch (err) { return; }
    if (!raw) return;
    var saved = null;
    try { saved = JSON.parse(raw); } catch (err) { saved = null; }
    if (!saved || typeof saved.left !== 'number' || typeof saved.top !== 'number' ||
        !isFinite(saved.left) || !isFinite(saved.top)) {
      clearSaved();
      return;
    }
    /* 저장해 둔 자리가 지금 화면 밖이면 지우고 기본 자리로 돌린다 */
    if (saved.left + (root.offsetWidth || 0) <= 0 || saved.top + (root.offsetHeight || 0) <= 0 ||
        saved.left >= vw() || saved.top >= vh()) {
      clearSaved();
      return;
    }
    apply(saved.left, saved.top);
  }

  /* 버튼·진행 바 위에서 시작한 누름은 드래그가 아니라 그 요소가 처리한다 */
  function draggableFrom(target) {
    if (!target || !target.closest) return false;
    return !target.closest(NO_DRAG);
  }

  function onMove(ev) {
    if (!drag || ev.pointerId !== drag.id) return;
    var dx = ev.clientX - drag.startX;
    var dy = ev.clientY - drag.startY;
    if (!drag.active) {
      if (Math.abs(dx) < THRESHOLD && Math.abs(dy) < THRESHOLD) return;
      drag.active = true;
      root.classList.add('is-dragging');
      document.body.classList.add('is-bgm-dragging');
      try { window.getSelection().removeAllRanges(); } catch (err) {}
    }
    if (ev.cancelable) ev.preventDefault();
    apply(drag.baseX + dx, drag.baseY + dy);
  }

  function detach() {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    var id = drag ? drag.id : null;
    drag = null;
    if (id !== null && root.releasePointerCapture) {
      try { root.releasePointerCapture(id); } catch (err) {}
    }
    root.classList.remove('is-dragging');
    document.body.classList.remove('is-bgm-dragging');
  }

  function onUp(ev) {
    if (!drag || (ev && ev.pointerId !== drag.id)) return;
    var wasDragged = drag.active;
    var fromGrip = drag.fromGrip;
    detach();
    if (wasDragged) {
      savePos();
      tap = null;
      return;
    }
    /* 손잡이를 두 번 톡톡 누르면 기본 자리로 되돌린다 (마우스 더블클릭·모바일 두 번 탭) */
    if (fromGrip && ev) {
      var now = Date.now();
      if (tap && now - tap.t < 420 &&
          Math.abs(ev.clientX - tap.x) < 26 && Math.abs(ev.clientY - tap.y) < 26) {
        tap = null;
        reset();
        clearSaved();
        return;
      }
      tap = { t: now, x: ev.clientX, y: ev.clientY };
    }
  }

  root.addEventListener('pointerdown', function (ev) {
    if (ev.button && ev.button !== 0) return;      /* 마우스 왼쪽 버튼·터치만 */
    if (!draggableFrom(ev.target)) return;
    var r = root.getBoundingClientRect();
    drag = {
      id: ev.pointerId, startX: ev.clientX, startY: ev.clientY,
      baseX: r.left, baseY: r.top, active: false,
      fromGrip: !!(grip && grip.contains(ev.target))
    };
    try { root.setPointerCapture(ev.pointerId); } catch (err) {}
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  }, { passive: true });

  /* 터치로 잡았을 때 화면이 스크롤되지 않게 한다 (진행 바·버튼 위는 제외) */
  root.addEventListener('touchstart', function (ev) {
    if (ev.touches && ev.touches.length > 1) return;
    if (!draggableFrom(ev.target)) return;
    if (ev.cancelable) ev.preventDefault();
  }, { passive: false });

  /* 손잡이는 방향키로도 옮길 수 있고, Enter·Space 로 기본 자리로 돌아간다 */
  if (grip) {
    grip.addEventListener('keydown', function (ev) {
      var step = ev.shiftKey ? 24 : 8;
      var r = root.getBoundingClientRect();
      var x = r.left;
      var y = r.top;
      var backHome = (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'Spacebar');
      if (ev.key === 'ArrowLeft') x -= step;
      else if (ev.key === 'ArrowRight') x += step;
      else if (ev.key === 'ArrowUp') y -= step;
      else if (ev.key === 'ArrowDown') y += step;
      else if (!backHome) return;
      ev.preventDefault();
      if (backHome) {
        reset();
        clearSaved();
        return;
      }
      apply(x, y);
      savePos();
    });
  }

  /* 창 크기가 바뀌어도 화면 안으로 다시 넣는다 */
  function onResize() {
    if (resizeTimer) window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(function () {
      resizeTimer = null;
      if (!moved || !pos) return;
      apply(pos.left, pos.top);
      savePos();
    }, 140);
  }
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', onResize);
  /* 창 포커스를 잃어 pointerup 을 놓친 경우에도 끌기 상태가 남지 않게 */
  window.addEventListener('blur', function () { if (drag) detach(); });

  restore();

  /* 확인·점검용 (다른 기능에 영향 없음) */
  if (window.__pecBgm) {
    window.__pecBgm.position = function () {
      return pos ? { left: pos.left, top: pos.top, moved: moved } : { left: null, top: null, moved: false };
    };
    window.__pecBgm.resetPosition = function () { reset(); clearSaved(); };
  }
})();

/* =========================================================
   PROGRAM DETAIL MODAL — 프로그램 상세 안내
   · .program-link[data-program] 를 누르면 본사 사이트로 바로 나가지 않고
     우리 홈페이지 안의 모달(#programModal)에서 도입 특장점·추천 학원·
     지사 혜택을 보여 준 뒤 상담(전화·톡톡)으로 잇는다.
   · ?program=tosel · ?program=mathpro · ?program=hd · ?program=englab
     · ?program=readai 등으로 접속하면 해당 프로그램 상세가 바로 열린다.
     (블로그·인스타·문자 마케팅 링크에 그대로 쓸 수 있다)
   ========================================================= */
(function () {
  'use strict';

  var modal = document.getElementById('programModal');
  if (!modal) return;

  var dialog = modal.querySelector('.pm-dialog');
  var panels = Array.prototype.slice.call(modal.querySelectorAll('[data-pm-panel]'));
  var triggers = Array.prototype.slice.call(document.querySelectorAll('[data-program]'));
  if (!dialog || !panels.length) return;

  /* URL·링크에서 쓰는 짧은 이름들 (오타·축약형도 받아 준다) */
  var ALIAS = {
    mathpro: 'mathpro', math: 'mathpro', 'math-pro': 'mathpro', mathpro2: 'mathpro',
    olta: 'olta', oltaedu: 'olta', 'olta-edu': 'olta',
    englab: 'englab', 'eng-lab': 'englab', samyuk: 'englab', englab3: 'englab',
    hd: 'hd', hdogam: 'hd', 'hd-gam': 'hd', houndogam: 'hd',
    tosel: 'tosel', tosellab: 'tosel', 'tosel-lab': 'tosel', 'tosel_lab': 'tosel',
    readai: 'readai', 'read-ai': 'readai', readAI: 'readai',
    hakzzong: 'hakzzong', hakzzongpro: 'hakzzong', 'hakzzong-pro': 'hakzzong',
    ssampage: 'ssampage', ssam: 'ssampage', 'ssam-page': 'ssampage'
  };

  function resolveKey(raw) {
    var k = String(raw || '').trim().toLowerCase();
    if (!k) return '';
    if (ALIAS[k]) return ALIAS[k];
    for (var i = 0; i < panels.length; i++) {
      if (panels[i].getAttribute('data-pm-panel') === k) return k;
    }
    return '';
  }

  function panelOf(key) {
    for (var i = 0; i < panels.length; i++) {
      if (panels[i].getAttribute('data-pm-panel') === key) return panels[i];
    }
    return null;
  }

  var isOpen = false;
  var currentKey = '';
  var lastFocus = null;

  function syncUrl(key) {
    if (!window.history || !window.history.replaceState) return;
    try {
      var url = new URL(window.location.href);
      if (key) url.searchParams.set('program', key);
      else url.searchParams.delete('program');
      window.history.replaceState(window.history.state, '', url.toString());
    } catch (err) {}
  }

  function showPanel(key) {
    var target = panelOf(key);
    if (!target) return false;
    currentKey = key;
    panels.forEach(function (panel) {
      var on = panel === target;
      panel.hidden = !on;
      panel.classList.toggle('is-active', on);
    });
    var nameEl = target.querySelector('.pm-title');
    var name = nameEl ? nameEl.textContent.replace(/\s+/g, ' ').trim() : '프로그램 상세';
    dialog.setAttribute('aria-label', name.replace(/\s+[A-Za-z][A-Za-z\s]*$/, '') + ' 상세 안내');
    dialog.scrollTop = 0;
    if (nameEl && nameEl.focus) {
      try { nameEl.focus({ preventScroll: true }); } catch (err) { nameEl.focus(); }
    }
    return true;
  }

  function openModal(key, opts) {
    var resolved = resolveKey(key);
    if (!resolved) return false;
    opts = opts || {};

    if (!isOpen) {
      lastFocus = document.activeElement;
      /* 첫 방문 이벤트 팝업이 떠 있으면 겹치지 않게 먼저 닫는다 */
      if (window.__pecEventModal && window.__pecEventModal.close) {
        try { window.__pecEventModal.close(); } catch (err) {}
      }
      modal.hidden = false;
      modal.setAttribute('aria-hidden', 'false');
      document.body.classList.add('is-pm-open');
      isOpen = true;
    }

    if (!showPanel(resolved)) return false;
    if (opts.updateUrl !== false) syncUrl(resolved);
    return true;
  }

  function closeModal(opts) {
    opts = opts || {};
    if (!isOpen) return;
    isOpen = false;
    currentKey = '';
    modal.hidden = true;
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('is-pm-open');
    if (opts.updateUrl !== false) syncUrl('');
    if (lastFocus && lastFocus.focus) {
      try { lastFocus.focus({ preventScroll: true }); } catch (err) {}
    }
    lastFocus = null;
  }

  /* ---------- 프로그램 이름 클릭 → 모달 ---------- */
  triggers.forEach(function (el) {
    el.addEventListener('click', function (e) {
      var key = resolveKey(el.getAttribute('data-program'));
      if (!key) return;                                   /* 키가 없으면 링크 기본 동작 */
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      openModal(key);
    });
  });

  /* ---------- 닫기: X · 바깥 클릭 · ESC ---------- */
  modal.addEventListener('click', function (e) {
    var t = e.target;
    if (t && t.closest && t.closest('[data-pm-close]')) {
      e.preventDefault();
      closeModal();
    }
  });

  function focusables() {
    return Array.prototype.slice
      .call(dialog.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'))
      .filter(function (el) { return !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length); });
  }

  function trapFocus(e) {
    var items = focusables();
    if (!items.length) return;
    var first = items[0];
    var last = items[items.length - 1];
    var active = document.activeElement;
    if (!active || !dialog.contains(active)) {   /* 포커스가 모달 밖으로 나갔으면 되돌린다 */
      e.preventDefault();
      (e.shiftKey ? last : first).focus();
      return;
    }
    if (e.shiftKey && active === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  }

  document.addEventListener('keydown', function (e) {
    if (!isOpen) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      closeModal();
      return;
    }
    if (e.key === 'Tab') trapFocus(e);
  });

  window.__pecProgramModal = {
    open: openModal,
    close: closeModal,
    current: function () { return currentKey; }
  };

  /* ---------- 접속 URL의 ?program= 값으로 바로 열기 ---------- */
  var param = '';
  try {
    param = new URL(window.location.href).searchParams.get('program') || '';
  } catch (err) {
    var m = /[?&]program=([^&#]*)/.exec(window.location.search);
    param = m ? decodeURIComponent(m[1]) : '';
  }
  if (param) {
    var initial = resolveKey(param);
    if (initial) {
      window.setTimeout(function () { openModal(initial, { updateUrl: false }); }, 80);
    }
  }
})();

/* =========================================================
   홈 화면에 바로가기 추가 (PWA 설치)
   · 크롬·엣지·안드로이드: beforeinstallprompt 로 잡아 둔 기본 설치 창을 바로 띄운다.
   · 아이폰 사파리·카카오톡/네이버 인앱처럼 설치 창이 없는 환경에서는
     기기별 2단계 안내 시트(+ 주소 복사)를 띄운다.
   ========================================================= */
(function () {
  'use strict';

  var btn = document.getElementById('pwaInstall');
  var sheet = document.getElementById('pwaSheet');
  if (!btn || !sheet) return;

  var dialog = sheet.querySelector('.pwa-sheet-dialog');
  var hint = sheet.querySelector('[data-pwa-hint]');
  var deferred = null;
  var isOpen = false;
  var lastFocus = null;
  var installed = false;

  /* 서비스 워커 등록 — 캐시 없이 그대로 통과시키는 최소 워커(설치 안내 조건 충족용) */
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', function () {
      try {
        navigator.serviceWorker.register('sw.js').catch(function () {});
      } catch (err) {}
    });
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferred = e;
    btn.classList.remove('is-done');
    btn.textContent = '홈 화면에 바로가기 추가';
  });

  window.addEventListener('appinstalled', function () {
    installed = true;
    deferred = null;
    btn.classList.add('is-done');
    btn.textContent = '홈 화면에 추가되었습니다';
    closeSheet();
  });

  function guessOS() {
    var ua = navigator.userAgent || '';
    var iOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (iOS) return 'ios';
    if (/Android/i.test(ua)) return 'android';
    return 'pc';
  }

  function openSheet() {
    if (isOpen) return;
    isOpen = true;
    lastFocus = document.activeElement;
    sheet.setAttribute('data-os', guessOS());
    if (hint) {
      hint.classList.remove('is-done');
      hint.textContent = '주소를 복사해 두면 나중에 브라우저 주소창에 붙여 넣어 바로 열 수 있습니다.';
    }
    sheet.hidden = false;
    sheet.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-pwa-open');
    window.requestAnimationFrame(function () {
      if (dialog && dialog.focus) {
        try { dialog.focus({ preventScroll: true }); } catch (err) { dialog.focus(); }
      }
    });
  }

  function closeSheet() {
    if (!isOpen) return;
    isOpen = false;
    sheet.hidden = true;
    sheet.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('is-pwa-open');
    if (lastFocus && lastFocus.focus) {
      try { lastFocus.focus({ preventScroll: true }); } catch (err) {}
    }
    lastFocus = null;
  }

  btn.addEventListener('click', function () {
    if (installed) { openSheet(); return; }
    if (deferred && typeof deferred.prompt === 'function') {
      var ev = deferred;
      deferred = null;
      try {
        ev.prompt();
        if (ev.userChoice && ev.userChoice.then) {
          ev.userChoice.then(function (choice) {
            if (choice && choice.outcome === 'accepted') {
              installed = true;
              btn.classList.add('is-done');
              btn.textContent = '홈 화면에 추가되었습니다';
            } else {
              btn.textContent = '홈 화면에 바로가기 추가';
            }
          });
        }
      } catch (err) {
        openSheet();
      }
      return;
    }
    openSheet();
  });

  sheet.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest('[data-pwa-close]')) { closeSheet(); return; }
    if (t.closest('[data-pwa-copy]')) copyAddress(t.closest('[data-pwa-copy]'));
  });

  function copyAddress(btnEl) {
    var url = location.origin + location.pathname;
    function done() {
      var original = btnEl.textContent;
      btnEl.textContent = '복사되었습니다';
      if (hint) {
        hint.classList.add('is-done');
        hint.textContent = '주소가 복사되었습니다. 브라우저 주소창에 붙여 넣어 열어 보세요.';
      }
      window.setTimeout(function () {
        btnEl.textContent = original;
        hint && hint.classList.remove('is-done');
      }, 2600);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(done, fallbackCopy);
    } else {
      fallbackCopy();
    }
    function fallbackCopy() {
      try {
        var ta = document.createElement('textarea');
        ta.value = url;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-1000px';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        done();
      } catch (err) {
        if (hint) {
          hint.classList.remove('is-done');
          hint.textContent = '주소: ' + url;
        }
      }
    }
  }

  document.addEventListener('keydown', function (e) {
    if (!isOpen) return;
    if (e.key === 'Escape') { e.preventDefault(); closeSheet(); return; }
    if (e.key === 'Tab' && dialog) {
      var items = Array.prototype.slice
        .call(dialog.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'))
        .filter(function (el) { return !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length); });
      if (!items.length) return;
      var first = items[0], last = items[items.length - 1], active = document.activeElement;
      if (!dialog.contains(active)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); return; }
      if (e.shiftKey && active === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus(); }
    }
  });

  window.__pecPwa = { open: openSheet, close: closeSheet, hasPrompt: function () { return !!deferred; } };
})();
