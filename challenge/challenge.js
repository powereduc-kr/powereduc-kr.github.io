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

  /* ---------------- 연락 완료 기록 (브랜드·날짜별) ---------------- */
  function doneKey(brandId) {
    return 'pec.challenge.done2.' + (brandId || 'x');
  }

  function loadDone(brandId) {
    var map = {};
    try {
      var raw = localStorage.getItem(doneKey(brandId));
      var parsed = raw ? JSON.parse(raw) : null;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) map = parsed;
    } catch (e) { map = {}; }
    /* 이전 버전(날짜 하나)에 남긴 기록도 살린다 */
    var brand = findBrand(brandId) || {};
    (brand.days || []).forEach(function (d) {
      if (map[d.date]) return;
      try {
        var legacy = localStorage.getItem('pec.challenge.done.' + d.date);
        var list = legacy ? JSON.parse(legacy) : null;
        if (Array.isArray(list) && list.length) map[d.date] = list;
      } catch (e) {}
    });
    return map;
  }

  function saveDone(map) {
    try { localStorage.setItem(doneKey(state.active), JSON.stringify(map || {})); } catch (e) {}
  }

  function isDone(name, day) {
    var list = (state.done && state.done[day]) || [];
    return list.indexOf(name) > -1;
  }

  function applyDone(card, btn, on) {
    card.classList.toggle('is-done', !!on);
    if (btn) {
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.textContent = on ? '연락 완료 ✓' : '✅ 연락 완료';
    }
  }

  function toggleDone(name, day, card, btn) {
    var map = state.done || {};
    var list = (map[day] || []).slice();
    var i = list.indexOf(name);
    var on = i === -1;
    if (on) list.push(name); else list.splice(i, 1);
    map[day] = list;
    state.done = map;
    saveDone(map);
    applyDone(card, btn, on);
    updateProgress();
    updateDayCounts();
    toast(on ? '연락 완료로 표시했어요.' : '연락 완료 표시를 풀었습니다.');
  }

  function todayDay(brand) {
    var days = (brand && brand.days) || [];
    for (var i = 0; i < days.length; i++) {
      if (days[i].today) return days[i];
    }
    return days[0] || null;
  }

  function countDay(day) {
    var total = 0, done = 0;
    ((day && day.groups) || []).forEach(function (g) {
      (g.cards || []).forEach(function (c) {
        total++;
        if (isDone(c.name, day.date)) done++;
      });
    });
    return { total: total, done: done };
  }

  function updateProgress() {
    var brand = findBrand(state.active);
    if (!brand || brand.status !== 'ready') {
      progressEl.hidden = true;
      return;
    }
    var focus = todayDay(brand);
    var total = 0, done = 0;
    if (focus) {
      var c = countDay(focus);
      total = c.total;
      done = c.done;
    } else {
      (brand.groups || []).forEach(function (g) {
        (g.cards || []).forEach(function (x) {
          total++;
          if (isDone(x.name, '')) done++;
        });
      });
    }
    progressEl.hidden = false;
    doneCountEl.textContent = String(done);
    doneTotalEl.textContent = String(total);
    doneBar.style.width = total ? (done / total * 100).toFixed(1) + '%' : '0%';
  }

  function updateDayCounts() {
    var nodes = panelsEl.querySelectorAll('[data-day]');
    for (var i = 0; i < nodes.length; i++) {
      var node = nodes[i];
      var total = Number(node.getAttribute('data-total') || 0);
      var cards = node.querySelectorAll('.ch-card');
      var done = 0;
      for (var j = 0; j < cards.length; j++) {
        if (cards[j].classList.contains('is-done')) done++;
      }
      var badge = node.querySelector('.ch-day-count');
      if (badge) badge.textContent = done + ' / ' + total;
      node.classList.toggle('is-complete', total > 0 && done === total);
    }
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
  function renderCard(card, day) {
    var dayId = (day && day.date) || '';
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

    if (isDone(card.name, dayId)) applyDone(wrap, doneBtn, true);
    doneBtn.addEventListener('click', function () { toggleDone(card.name, dayId, wrap, doneBtn); });

    return wrap;
  }

  function renderGroup(group, day) {
    var sec = el('section', 'ch-group');
    var head = el('div', 'ch-group-head');
    head.appendChild(el('span', 'ch-group-badge', group.label));
    if (group.alias) head.appendChild(el('span', 'ch-group-alias', group.alias));
    if (group.region) head.appendChild(el('span', 'ch-group-region', group.region));
    head.appendChild(el('span', 'ch-group-line'));
    sec.appendChild(head);

    var list = el('div', 'ch-cards');
    (group.cards || []).forEach(function (c) { list.appendChild(renderCard(c, day)); });
    sec.appendChild(list);
    return sec;
  }

  /* 날짜 묶음 — 오늘은 펼침, 지난 날은 접기/펼치기 */
  function renderDay(day) {
    var wrap = document.createElement('details');
    wrap.className = 'ch-day' + (day.today ? ' is-today' : '');
    wrap.setAttribute('data-day', day.date || '');
    var total = 0;
    (day.groups || []).forEach(function (g) { total += (g.cards || []).length; });
    wrap.setAttribute('data-total', String(total));
    if (day.open !== false) wrap.open = true;

    var head = document.createElement('summary');
    head.className = 'ch-day-head';
    head.appendChild(el('span', 'ch-day-arrow', '\u25BE'));
    head.appendChild(el('span', 'ch-day-label', day.label || day.date || ''));
    if (day.today) head.appendChild(el('span', 'ch-day-today', '오늘'));
    head.appendChild(el('span', 'ch-day-count', '0 / ' + total));
    wrap.appendChild(head);

    var body = el('div', 'ch-day-body');
    var counted = countDay(day);
    var badge = head.querySelector('.ch-day-count');
    if (badge) badge.textContent = counted.done + ' / ' + total;
    (day.groups || []).forEach(function (g) { body.appendChild(renderGroup(g, day)); });
    wrap.appendChild(body);
    return wrap;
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
      var days = brand.days || [];
      if (days.length) {
        days.forEach(function (d) { panel.appendChild(renderDay(d)); });
      } else {
        (brand.groups || []).forEach(function (g) { panel.appendChild(renderGroup(g, { date: '' })); });
      }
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
    state.done = loadDone(id);
    setTabState();
    renderPanel(brand);
    updateProgress();
    updateDayCounts();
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
    state.done = {};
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
    var has = false;
    Object.keys(state.done || {}).forEach(function (k) {
      if ((state.done[k] || []).length) has = true;
    });
    if (!has) {
      toast('초기화할 연락 기록이 없어요.');
      return;
    }
    if (!window.confirm('이 코너의 연락 완료 표시를 모두 지울까요?')) return;
    state.done = {};
    saveDone({});
    var cards = panelsEl.querySelectorAll('.ch-card');
    for (var i = 0; i < cards.length; i++) {
      applyDone(cards[i], cards[i].querySelector('.ch-btn-done'), false);
    }
    updateProgress();
    updateDayCounts();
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
