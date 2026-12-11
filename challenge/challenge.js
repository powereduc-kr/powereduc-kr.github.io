/* =========================================================
   파워교육컨설팅 · 오늘의 도전코너 (Daily Challenge)
   - 비밀번호는 SHA-256 해시로만 비교한다.
   - 전화번호·영업 메모·문자 문구는 XOR+base64로 감싼 DATA 안에만 둔다.
   - 내용을 바꿀 때는 scripts/challenge_payload.py 를 실행해 DATA 값을 바꾼다.
   ========================================================= */
(function () {
  'use strict';

  var SALT = 'pec-challenge-v1|';                // 입장 비밀번호 앞에 붙는 문자열
  var HASH = '623c3707dbc880b97512da9ad9268e0d1457abd2dc4531794fdaccf9ca33fa8d';                         // SHA-256(SALT + 비밀번호)
  var KEY = 'PEC-CHALLENGE-2612';                // DATA 복원 키
  var DATA = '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';
  var STORE = 'pec.challenge.open';              // 같은 탭에서 새로 고칠 때 기억

  var lockPanel = document.getElementById('lockPanel');
  var app = document.getElementById('app');
  var form = document.getElementById('lockForm');
  var input = document.getElementById('pw');
  var submit = document.getElementById('lockSubmit');
  var msg = document.getElementById('lockMsg');
  var tabsEl = document.getElementById('tabs');
  var panelsEl = document.getElementById('panels');
  var appDate = document.getElementById('appDate');
  var progressEl = document.getElementById('progress');
  var doneCountEl = document.getElementById('doneCount');
  var doneTotalEl = document.getElementById('doneTotal');
  var doneBar = document.getElementById('doneBar');
  var resetBtn = document.getElementById('resetBtn');
  var relockBtn = document.getElementById('relock');
  var installWrap = document.getElementById('installWrap');
  var installBtn = document.getElementById('installBtn');
  var installHint = document.getElementById('installHint');
  var toastEl = document.getElementById('toast');

  if (!lockPanel || !app || !form) return;

  var state = { data: null, active: null, done: [] };
  var deferredPrompt = null;
  var toastTimer = 0;
  var tabButtons = {};

  /* ---------------- 암호 풀기 ---------------- */
  function hex(buffer) {
    var bytes = new Uint8Array(buffer), out = '';
    for (var i = 0; i < bytes.length; i++) {
      out += ('0' + bytes[i].toString(16)).slice(-2);
    }
    return out;
  }

  function digest(text) {
    if (!window.crypto || !window.crypto.subtle) {
      return Promise.reject(new Error('nocrypto'));
    }
    return window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)).then(hex);
  }

  function unwrap(blob) {
    var mixed = atob(blob), out = '';
    for (var i = 0; i < mixed.length; i++) {
      out += String.fromCharCode(mixed.charCodeAt(i) ^ KEY.charCodeAt(i % KEY.length));
    }
    return out;
  }

  function readData() {
    try {
      var raw = unwrap(DATA);
      var bytes = new Uint8Array(raw.length);
      for (var i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i) & 0xff;
      return JSON.parse(new TextDecoder().decode(bytes));
    } catch (e) {
      return null;
    }
  }

  /* ---------------- 작은 도우미 ---------------- */
  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function dateLabel(iso) {
    var p = String(iso || '').split('-');
    if (p.length !== 3) return '';
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    if (isNaN(d.getTime())) return '';
    var w = ['일', '월', '화', '수', '목', '금', '토'][d.getDay()];
    return p[0] + '-' + ('0' + p[1]).slice(-2) + '-' + ('0' + p[2]).slice(-2) + ' ' + w + '요일';
  }

  function toast(text) {
    if (!toastEl) return;
    toastEl.textContent = text;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-on'); }, 2400);
  }

  function findBrand(id) {
    var list = (state.data && state.data.brands) || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  function telHref(phone) {
    return 'tel:' + String(phone || '').replace(/[^0-9+]/g, '');
  }

  /* ---------------- 연락 완료 기록 ---------------- */
  function doneKey() {
    var day = (state.data && state.data.date) || 'today';
    return 'pec.challenge.done.' + day;
  }

  function loadDone() {
    try {
      var raw = localStorage.getItem(doneKey());
      var list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (e) {
      return [];
    }
  }

  function saveDone(list) {
    try { localStorage.setItem(doneKey(), JSON.stringify(list)); } catch (e) {}
  }

  function isDone(name) {
    return state.done.indexOf(name) > -1;
  }

  function applyDone(card, btn, on) {
    card.classList.toggle('is-done', !!on);
    if (btn) {
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.textContent = on ? '연락 완료 ✓' : '✅ 연락 완료';
    }
  }

  function toggleDone(name, card, btn) {
    var list = state.done.slice();
    var i = list.indexOf(name);
    var on = i === -1;
    if (on) list.push(name); else list.splice(i, 1);
    state.done = list;
    saveDone(list);
    applyDone(card, btn, on);
    updateProgress();
    toast(on ? '연락 완료로 표시했어요.' : '연락 완료 표시를 풀었습니다.');
  }

  function updateProgress() {
    var brand = findBrand(state.active);
    if (!brand || brand.status !== 'ready') {
      progressEl.hidden = true;
      return;
    }
    var total = 0, done = 0;
    (brand.groups || []).forEach(function (g) {
      (g.cards || []).forEach(function (c) {
        total++;
        if (isDone(c.name)) done++;
      });
    });
    progressEl.hidden = false;
    doneCountEl.textContent = String(done);
    doneTotalEl.textContent = String(total);
    doneBar.style.width = total ? (done / total * 100).toFixed(1) + '%' : '0%';
  }

  /* ---------------- 문자 복사 ---------------- */
  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) {
      return false;
    }
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () {
        return true;
      }).catch(function () {
        return legacyCopy(text);
      });
    }
    return Promise.resolve(legacyCopy(text));
  }

  function flash(btn, text) {
    if (!btn) return;
    var original = btn.getAttribute('data-label') || btn.textContent;
    btn.setAttribute('data-label', original);
    btn.textContent = text;
    setTimeout(function () {
      btn.textContent = btn.getAttribute('data-label');
    }, 1600);
  }

  function copySms(card, btn) {
    var text = card.sms || '';
    copyText(text).then(function (ok) {
      if (ok) {
        toast('문자 내용을 복사했어요. 문자 앱에 붙여넣어 주세요.');
        flash(btn, '복사됨 ✓');
      } else {
        toast('복사하지 못했어요. "문자 내용 보기"를 눌러 직접 복사해 주세요.');
      }
    });
  }

  /* ---------------- 카드 그리기 ---------------- */
  function renderCard(card) {
    var wrap = el('article', 'ch-card');
    wrap.setAttribute('data-name', card.name);

    var top = el('div', 'ch-card-top');
    var rank = el('span', 'ch-rank', card.rank + '순위');
    top.appendChild(rank);
    top.appendChild(el('span', 'ch-flag', '✓ 연락 완료'));
    wrap.appendChild(top);

    wrap.appendChild(el('h3', 'ch-name', card.name));

    var meta = el('p', 'ch-meta');
    meta.appendChild(el('span', 'ch-where', card.where || ''));
    if (card.note) {
      meta.appendChild(el('span', 'ch-dot', '·'));
      meta.appendChild(el('span', 'ch-note', card.note));
    }
    wrap.appendChild(meta);

    var phone = el('a', 'ch-phone');
    phone.href = telHref(card.phone);
    phone.setAttribute('aria-label', (card.name || '') + ' ' + (card.phone || '') + ' 전화 걸기');
    phone.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6.5 3.5 9 3l1.6 4.1-2 1.6a12 12 0 0 0 6.7 6.7l1.6-2L21 15l-.5 2.5c-.2 1.4-1.5 2.4-2.9 2.2C11 18.6 5.4 13 4.3 6.4 4.1 5 5.1 3.7 6.5 3.5Z"/></svg>';
    phone.appendChild(document.createTextNode(card.phone || ''));
    wrap.appendChild(phone);

    if (card.point) wrap.appendChild(el('p', 'ch-point', card.point));

    var acts = el('div', 'ch-acts');
    var call = el('a', 'ch-btn ch-btn-call', '📞 전화 걸기');
    call.href = telHref(card.phone);
    acts.appendChild(call);

    var smsBtn = el('button', 'ch-btn ch-btn-sms', '💬 문자 복사');
    smsBtn.type = 'button';
    smsBtn.addEventListener('click', function () { copySms(card, smsBtn); });
    acts.appendChild(smsBtn);

    var doneBtn = el('button', 'ch-btn ch-btn-done', '✅ 연락 완료');
    doneBtn.type = 'button';
    doneBtn.setAttribute('aria-pressed', 'false');
    acts.appendChild(doneBtn);
    wrap.appendChild(acts);

    if (card.sms) {
      var det = document.createElement('details');
      det.className = 'ch-sms-view';
      det.appendChild(el('summary', null, '문자 내용 보기'));
      det.appendChild(el('div', 'ch-sms-body', card.sms));
      wrap.appendChild(det);
    }

    if (isDone(card.name)) applyDone(wrap, doneBtn, true);
    doneBtn.addEventListener('click', function () { toggleDone(card.name, wrap, doneBtn); });

    return wrap;
  }

  function renderGroup(group) {
    var sec = el('section', 'ch-group');
    var head = el('div', 'ch-group-head');
    head.appendChild(el('span', 'ch-group-badge', group.label));
    if (group.alias) head.appendChild(el('span', 'ch-group-alias', group.alias));
    if (group.region) head.appendChild(el('span', 'ch-group-region', group.region));
    head.appendChild(el('span', 'ch-group-line'));
    sec.appendChild(head);

    var list = el('div', 'ch-cards');
    (group.cards || []).forEach(function (c) { list.appendChild(renderCard(c)); });
    sec.appendChild(list);
    return sec;
  }

  function renderSoon(brand) {
    var box = el('div', 'ch-soon');
    box.appendChild(el('div', 'ch-soon-mark', '🛠'));
    box.appendChild(el('h2', null, brand.name + ' 도전코너'));
    box.appendChild(el('p', null, brand.soon || '준비 중입니다. 곧 추가 예정입니다.'));
    var back = el('button', 'ch-back-mat', '매쓰프로 도전코너 보기');
    back.type = 'button';
    back.addEventListener('click', function () {
      var first = null, list = state.data.brands || [];
      for (var i = 0; i < list.length; i++) {
        if (list[i].status === 'ready') { first = list[i]; break; }
      }
      if (first) selectBrand(first.id);
    });
    box.appendChild(back);
    return box;
  }

  function renderPanel(brand) {
    panelsEl.textContent = '';
    var panel = el('div', 'ch-panel is-in');
    panel.id = 'panel-' + brand.id;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', 'tab-' + brand.id);

    if (brand.status === 'ready') {
      (brand.groups || []).forEach(function (g) { panel.appendChild(renderGroup(g)); });
    } else {
      panel.appendChild(renderSoon(brand));
    }
    panelsEl.appendChild(panel);
  }

  function setTabState() {
    Object.keys(tabButtons).forEach(function (id) {
      var btn = tabButtons[id];
      var on = id === state.active;
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
      btn.tabIndex = on ? 0 : -1;
    });
  }

  function selectBrand(id) {
    var brand = findBrand(id);
    if (!brand) return;
    state.active = id;
    setTabState();
    renderPanel(brand);
    updateProgress();
  }

  function renderTabs() {
    tabsEl.textContent = '';
    tabButtons = {};
    var list = (state.data && state.data.brands) || [];
    list.forEach(function (brand) {
      var btn = el('button', 'ch-tab');
      btn.type = 'button';
      btn.id = 'tab-' + brand.id;
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-controls', 'panel-' + brand.id);
      btn.appendChild(document.createTextNode(brand.name));
      if (brand.status !== 'ready') {
        btn.classList.add('is-soon');
        btn.title = '곧 추가 예정';
      }
      btn.addEventListener('click', function () { selectBrand(brand.id); });
      tabButtons[brand.id] = btn;
      tabsEl.appendChild(btn);
    });

    tabsEl.addEventListener('keydown', function (event) {
      var ids = Object.keys(tabButtons);
      var i = ids.indexOf(state.active);
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        var next = event.key === 'ArrowRight' ? i + 1 : i - 1;
        if (next < 0) next = ids.length - 1;
        if (next >= ids.length) next = 0;
        selectBrand(ids[next]);
        if (tabButtons[ids[next]]) tabButtons[ids[next]].focus();
        event.preventDefault();
      }
    });
  }

  /* ---------------- 열기 / 잠그기 ---------------- */
  function prepare() {
    if (state.data) return;
    state.data = readData() || { date: '', brands: [] };
    state.done = loadDone();
    appDate.textContent = dateLabel(state.data.date);
    renderTabs();
    var list = state.data.brands || [];
    var first = null;
    for (var i = 0; i < list.length; i++) {
      if (list[i].status === 'ready') { first = list[i]; break; }
    }
    if (!first && list.length) first = list[0];
    if (first) selectBrand(first.id);
  }

  function openApp(remember) {
    prepare();
    lockPanel.hidden = true;
    app.hidden = false;
    app.classList.add('is-in');
    if (remember) {
      try { sessionStorage.setItem(STORE, '1'); } catch (e) {}
    }
    var heading = document.getElementById('appTitle');
    if (heading) {
      heading.setAttribute('tabindex', '-1');
      try { heading.focus({ preventScroll: true }); } catch (e) {}
    }
  }

  function closeApp() {
    app.hidden = true;
    app.classList.remove('is-in');
    lockPanel.hidden = false;
    msg.textContent = '';
    msg.className = 'ch-msg';
    input.value = '';
    input.removeAttribute('aria-invalid');
    try { sessionStorage.removeItem(STORE); } catch (e) {}
    input.focus();
  }

  function fail(text) {
    msg.textContent = text;
    msg.className = 'ch-msg';
    input.setAttribute('aria-invalid', 'true');
    lockPanel.classList.remove('is-shake');
    void lockPanel.offsetWidth;
    lockPanel.classList.add('is-shake');
    input.select();
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var value = (input.value || '').trim();

    if (!value) {
      fail('비밀번호를 입력해 주세요.');
      return;
    }

    submit.disabled = true;
    msg.textContent = '';
    msg.className = 'ch-msg';

    digest(SALT + value).then(function (hash) {
      submit.disabled = false;
      if (hash === HASH) {
        input.removeAttribute('aria-invalid');
        msg.textContent = '';
        openApp(true);
      } else {
        fail('비밀번호가 맞지 않습니다. 다시 확인해 주세요.');
      }
    }).catch(function () {
      submit.disabled = false;
      fail('이 브라우저에서는 보안 연결(https)에서만 확인할 수 있습니다.');
    });
  });

  input.addEventListener('input', function () {
    if (msg.textContent) {
      msg.textContent = '';
      input.removeAttribute('aria-invalid');
    }
  });

  relockBtn.addEventListener('click', closeApp);

  resetBtn.addEventListener('click', function () {
    if (!state.done.length) {
      toast('초기화할 연락 기록이 없어요.');
      return;
    }
    if (!window.confirm('오늘 연락 완료 표시를 모두 지울까요?')) return;
    state.done = [];
    saveDone([]);
    var cards = panelsEl.querySelectorAll('.ch-card');
    for (var i = 0; i < cards.length; i++) {
      applyDone(cards[i], cards[i].querySelector('.ch-btn-done'), false);
    }
    updateProgress();
    toast('연락 기록을 초기화했어요.');
  });

  /* ---------------- 홈 화면에 추가 ---------------- */
  window.addEventListener('beforeinstallprompt', function (event) {
    event.preventDefault();
    deferredPrompt = event;
    if (installBtn) installBtn.classList.add('is-armed');
  });

  if (installBtn) {
    installBtn.addEventListener('click', function () {
      if (deferredPrompt) {
        deferredPrompt.prompt();
        var choice = deferredPrompt.userChoice;
        deferredPrompt = null;
        installBtn.classList.remove('is-armed');
        if (choice && choice.then) {
          choice.then(function (result) {
            if (result && result.outcome === 'accepted') toast('홈 화면에 추가되었습니다.');
          }).catch(function () {});
        }
        return;
      }
      installHint.hidden = !installHint.hidden;
    });
  }

  window.addEventListener('appinstalled', function () {
    if (installWrap) installWrap.hidden = true;
    toast('홈 화면에 추가되었습니다.');
  });

  var standalone = false;
  try {
    standalone = window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true;
  } catch (e) {}
  if (standalone && installWrap) installWrap.hidden = true;

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }

  /* 같은 탭에서 새로 고칠 때는 다시 입력하지 않도록 */
  try {
    if (sessionStorage.getItem(STORE) === '1') openApp(false);
  } catch (e) {}
})();
