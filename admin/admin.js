/* =========================================================
   파워교육컨설팅 · 관리자 전용 원클릭 허브 (/admin/)
   - 비밀번호는 SHA-256 해시로만 대조한다(소스에 평문 없음).
   - 잠금 해제 상태는 sessionStorage 에만 유지된다(탭을 닫으면 해제).
   ========================================================= */
(function () {
  'use strict';

  var SESSION_KEY = 'pec.admin.hub.v1';
  var SALT = 'pec-admin-hub-v1:';
  var PW_HASH = 'f7bb657d63cfc974e0332847c6b76c1ca6e2df5a306d3c7973d343669b24524a';

  var lockPanel = document.getElementById('adLockPanel');
  var hub = document.getElementById('adHub');
  var form = document.getElementById('adLockForm');
  var input = document.getElementById('adPw');
  var submit = document.getElementById('adLockSubmit');
  var msg = document.getElementById('adLockMsg');
  var lockBtn = document.getElementById('adLockBtn');
  var todayEl = document.getElementById('adToday');
  var hubTitle = document.getElementById('adHubTitle');

  if (!lockPanel || !hub || !form || !input) return;

  var busy = false;

  /* ---------- 날짜 표시 ---------- */
  function renderToday() {
    if (!todayEl) return;
    try {
      var now = new Date();
      var date = now.toLocaleDateString('ko-KR', {
        year: 'numeric', month: 'long', day: 'numeric', weekday: 'long'
      });
      todayEl.textContent = date;
    } catch (e) { /* 무시 */ }
  }

  /* ---------- SHA-256 (Web Crypto) ---------- */
  function sha256Hex(text) {
    if (!window.crypto || !window.crypto.subtle || !window.TextEncoder) {
      return Promise.reject(new Error('no_webcrypto'));
    }
    var data = new TextEncoder().encode(text);
    return window.crypto.subtle.digest('SHA-256', data).then(function (buf) {
      var bytes = new Uint8Array(buf);
      var out = '';
      for (var i = 0; i < bytes.length; i++) {
        out += ('0' + bytes[i].toString(16)).slice(-2);
      }
      return out;
    });
  }

  /* ---------- 화면 전환 ---------- */
  function hasSession() {
    try { return sessionStorage.getItem(SESSION_KEY) === '1'; }
    catch (e) { return false; }
  }
  function saveSession() {
    try { sessionStorage.setItem(SESSION_KEY, '1'); } catch (e) { /* 무시 */ }
  }
  function clearSession() {
    try { sessionStorage.removeItem(SESSION_KEY); } catch (e) { /* 무시 */ }
  }

  function showHub(animate) {
    lockPanel.hidden = true;
    hub.hidden = false;
    document.body.classList.add('is-open');
    if (lockBtn) lockBtn.hidden = false;
    if (animate !== false) {
      hub.classList.remove('is-in');
      /* 강제 리플로우 후 애니메이션 재적용 */
      void hub.offsetWidth;
      hub.classList.add('is-in');
    } else {
      hub.classList.add('is-in');
    }
    renderToday();
    initAdminTabs();
    if (hubTitle) {
      hubTitle.setAttribute('tabindex', '-1');
      try { hubTitle.focus({ preventScroll: true }); } catch (e) { /* 무시 */ }
    }
  }

  function showLock(focusInput) {
    hub.hidden = true;
    lockPanel.hidden = false;
    document.body.classList.remove('is-open');
    if (lockBtn) lockBtn.hidden = true;
    if (msg) { msg.textContent = ''; msg.className = 'ad-msg'; }
    if (input) input.value = '';
    if (focusInput) {
      try { input.focus({ preventScroll: true }); } catch (e) { /* 무시 */ }
    }
  }

  function setMsg(text) {
    if (!msg) return;
    msg.textContent = text || '';
  }

  function shake() {
    lockPanel.classList.remove('is-shake');
    void lockPanel.offsetWidth;
    lockPanel.classList.add('is-shake');
  }

  /* ---------- 잠금 해제 ---------- */
  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (busy) return;

    var pw = (input.value || '').trim();
    if (!pw) {
      setMsg('비밀번호를 입력해 주세요.');
      shake();
      input.focus();
      return;
    }

    busy = true;
    if (submit) submit.disabled = true;
    setMsg('');

    sha256Hex(SALT + pw).then(function (hex) {
      busy = false;
      if (submit) submit.disabled = false;

      if (hex === PW_HASH) {
        saveSession();
        setMsg('');
        showHub(true);
        return;
      }

      setMsg('비밀번호가 맞지 않습니다. 다시 확인해 주세요.');
      shake();
      input.select();
      input.focus();
    }).catch(function () {
      busy = false;
      if (submit) submit.disabled = false;
      setMsg('이 브라우저에서는 보안 연결(https)에서만 열 수 있습니다.');
    });
  });

  /* ---------- 다시 잠그기 ---------- */
  if (lockBtn) {
    lockBtn.addEventListener('click', function () {
      clearSession();
      showLock(true);
    });
  }

  /* ---------- 복사 버튼 (자주 쓰는 문자·시즌별 검색 키워드 공용) ---------- */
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
    } catch (e) { return false; }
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

  var copyBtns = document.querySelectorAll('.ad-copy-btn, .ad-kw-chip');
  Array.prototype.forEach.call(copyBtns, function (btn) {
    btn.addEventListener('click', function () {
      var text = null;
      var targetId = btn.getAttribute('data-copy-target');
      if (targetId) {
        var target = document.getElementById(targetId);
        if (!target) return;
        text = target.textContent;
      } else if (btn.hasAttribute('data-copy-value')) {
        text = btn.getAttribute('data-copy-value');
      } else {
        return;
      }
      var isChip = btn.classList.contains('ad-kw-chip');
      var item = btn.closest ? btn.closest('.ad-copy-item') : null;
      var note = item ? item.querySelector('.ad-copy-msg') : null;
      var doneMsg = btn.getAttribute('data-done-msg');
      var orig = btn.getAttribute('data-orig');
      if (!orig) { orig = btn.textContent; btn.setAttribute('data-orig', orig); }

      copyText(text).then(function (ok) {
        if (ok) {
          if (!isChip) {
            btn.textContent = '✓ 복사됨';
          }
          btn.classList.add('is-copied');
          if (note) note.textContent = doneMsg || (isChip ? '키워드를 복사했습니다: ' + text : '문자 본문을 복사했습니다. 문자 앱이나 카톡에 그대로 붙여넣어 보내세요.');
        } else {
          if (note) note.textContent = '복사하지 못했습니다. 본문을 길게 눌러 직접 선택해 복사해 주세요.';
        }
        setTimeout(function () {
          if (!isChip) btn.textContent = orig;
          btn.classList.remove('is-copied');
        }, isChip ? 1200 : 1900);
      });
    });
  });

  /* ---------- 시즌별 검색 키워드 세팅 (탭 전환) ---------- */
  var kwTabs = document.querySelectorAll('.ad-kw-tab[data-kw-tab]');
  var kwPanels = document.querySelectorAll('.ad-kw-panel[data-kw-panel]');

  function selectKwTab(name, moveFocus) {
    if (!kwTabs.length) return;
    Array.prototype.forEach.call(kwTabs, function (tab) {
      var on = tab.getAttribute('data-kw-tab') === name;
      tab.setAttribute('aria-selected', on ? 'true' : 'false');
      tab.setAttribute('tabindex', on ? '0' : '-1');
      if (moveFocus && on) { try { tab.focus(); } catch (e) { /* 무시 */ } }
    });
    Array.prototype.forEach.call(kwPanels, function (panel) {
      panel.hidden = panel.getAttribute('data-kw-panel') !== name;
    });
  }

  if (kwTabs.length) {
    Array.prototype.forEach.call(kwTabs, function (tab, idx) {
      tab.addEventListener('click', function () {
        selectKwTab(tab.getAttribute('data-kw-tab'));
      });
      tab.addEventListener('keydown', function (ev) {
        var next = null;
        if (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') next = kwTabs[(idx + 1) % kwTabs.length];
        else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') next = kwTabs[(idx - 1 + kwTabs.length) % kwTabs.length];
        else if (ev.key === 'Home') next = kwTabs[0];
        else if (ev.key === 'End') next = kwTabs[kwTabs.length - 1];
        if (next) {
          ev.preventDefault();
          selectKwTab(next.getAttribute('data-kw-tab'), true);
        }
      });
    });

    /* 지금 달에 맞는 시즌 자동 선택 — 12·1월 겨울 / 2·3월 신학기 / 7·8월 여름 / 그 외 내신 */
    var month = new Date().getMonth() + 1;
    var auto = (month === 12 || month === 1) ? 'winter'
      : (month === 2 || month === 3) ? 'spring'
      : (month === 7 || month === 8) ? 'summer'
      : 'exam';
    var autoTab = document.querySelector('.ad-kw-tab[data-kw-tab="' + auto + '"]');
    if (autoTab) {
      selectKwTab(auto);
      var nowTag = autoTab.querySelector('.ad-kw-now');
      if (nowTag) nowTag.hidden = false;
    }
  }

  /* ---------- 관리자 가로 탭 메뉴 (2027-01-01 · 4탭: 오늘일정·나만의 메모·블로그·채널·운영) ---------- */
  var adminTabs = document.querySelectorAll('.ad-tab[data-admin-tab]');
  var adminPanels = document.querySelectorAll('.ad-tabpanel[data-admin-panel]');
  var TAB_KEY = 'pec.admin.tab.v1';
  var DEFAULT_TAB = 'today';
  /* 예전 6탭 시절 주소(#tab=sales 등)도 새 탭으로 이어 준다 */
  var TAB_ALIAS = { sales: 'today', hunryeon: 'ops', readai: 'ops', review: 'ops' };
  var TAB_NAMES = [];
  Array.prototype.forEach.call(adminTabs, function (tab) {
    TAB_NAMES.push(tab.getAttribute('data-admin-tab'));
  });

  function isAdminTab(name) {
    return !!name && TAB_NAMES.indexOf(name) !== -1;
  }

  /* 이름을 새 탭 이름으로 바꿔 준다(모르는 이름이면 null) */
  function normalizeTabName(name) {
    if (!name) return null;
    if (TAB_ALIAS[name]) name = TAB_ALIAS[name];
    return isAdminTab(name) ? name : null;
  }

  function selectAdminTab(name, opts) {
    if (!adminTabs.length) return;
    opts = opts || {};
    name = normalizeTabName(name) || DEFAULT_TAB;
    Array.prototype.forEach.call(adminTabs, function (tab) {
      var on = tab.getAttribute('data-admin-tab') === name;
      tab.setAttribute('aria-selected', on ? 'true' : 'false');
      tab.setAttribute('tabindex', on ? '0' : '-1');
      if (opts.focus && on) { try { tab.focus(); } catch (e) { /* 무시 */ } }
    });
    Array.prototype.forEach.call(adminPanels, function (panel) {
      var on = panel.getAttribute('data-admin-panel') === name;
      if (panel.hidden === on) {
        panel.hidden = !on;
        if (on && opts.animate !== false) {
          panel.style.animation = 'none';
          void panel.offsetWidth;
          panel.style.animation = '';
        }
      }
    });
    if (opts.persist !== false) {
      try { sessionStorage.setItem(TAB_KEY, name); } catch (e) { /* 무시 */ }
    }
    if (opts.hash) {
      try {
        if (window.history && history.replaceState) {
          history.replaceState(null, '', '#tab=' + name);
        }
      } catch (e) { /* 무시 */ }
    }
  }

  /* URL 해시(#tab=blog 또는 #ad-dec21-1 같은 카드 앵커)에서 탭을 찾는다 */
  function adminTabFromHash() {
    var raw = '';
    try { raw = decodeURIComponent(location.hash || ''); } catch (e) { raw = location.hash || ''; }
    if (!raw || raw === '#' || raw === '#main') return null;
    if (raw.indexOf('#tab=') === 0) {
      var name = normalizeTabName(raw.slice(5));
      return name ? { name: name } : null;
    }
    var id = raw.slice(1);
    if (!id) return null;
    var el = null;
    try { el = document.getElementById(id); } catch (e) { el = null; }
    if (!el || !el.closest) return null;
    var panel = el.closest('.ad-tabpanel[data-admin-panel]');
    if (!panel) return null;
    var pname = normalizeTabName(panel.getAttribute('data-admin-panel'));
    if (!pname) return null;
    return { name: pname, el: el };
  }

  function scrollToHashTarget(el) {
    if (!el) return;
    setTimeout(function () {
      try { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      catch (e) { try { el.scrollIntoView(); } catch (e2) { /* 무시 */ } }
    }, 90);
  }

  function initAdminTabs() {
    if (!adminTabs.length) return;
    var fromHash = adminTabFromHash();
    var stored = '';
    try { stored = sessionStorage.getItem(TAB_KEY) || ''; } catch (e) { stored = ''; }
    var name = fromHash ? fromHash.name : (normalizeTabName(stored) || DEFAULT_TAB);
    selectAdminTab(name, { persist: true });
    if (fromHash && fromHash.el) scrollToHashTarget(fromHash.el);
  }

  if (adminTabs.length) {
    Array.prototype.forEach.call(adminTabs, function (tab, idx) {
      tab.addEventListener('click', function () {
        selectAdminTab(tab.getAttribute('data-admin-tab'), { hash: true });
      });
      tab.addEventListener('keydown', function (ev) {
        var next = null;
        if (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') next = adminTabs[(idx + 1) % adminTabs.length];
        else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') next = adminTabs[(idx - 1 + adminTabs.length) % adminTabs.length];
        else if (ev.key === 'Home') next = adminTabs[0];
        else if (ev.key === 'End') next = adminTabs[adminTabs.length - 1];
        if (next) {
          ev.preventDefault();
          selectAdminTab(next.getAttribute('data-admin-tab'), { focus: true, hash: true });
        }
      });
    });
    window.addEventListener('hashchange', function () {
      if (hub.hidden) return;
      var t = adminTabFromHash();
      if (!t) return;
      selectAdminTab(t.name, {});
      if (t.el) scrollToHashTarget(t.el);
    });
  }

  /* =========================================================
     🗒️ 나만의 메모 — localStorage pec.admin.memos.v1
     ========================================================= */
  var MEMO_KEY = 'pec.admin.memos.v1';
  var memos = [];
  var memoFilter = 'active';
  var memoForm = document.getElementById('adMemoForm');
  var memoTitleIn = document.getElementById('adMemoTitleInput');
  var memoTextIn = document.getElementById('adMemoText');
  var memoFormMsg = document.getElementById('adMemoFormMsg');
  var memoListEl = document.getElementById('adMemoList');
  var memoEmptyEl = document.getElementById('adMemoEmpty');
  var memoFilters = document.querySelectorAll('.ad-memo-chip[data-memo-filter]');
  var memoCountEls = document.querySelectorAll('[data-memo-count]');
  var memoCopyAllBtn = document.getElementById('adMemoCopyAll');
  var memoAddBtn = document.getElementById('adMemoAdd');

  var toastEl = document.getElementById('adToast');
  var toastText = document.getElementById('adToastText');
  var toastUndoBtn = document.getElementById('adToastUndo');
  var toastUndoFn = null;
  var toastTimer = null;

  function showToast(text, undoFn, ms) {
    if (!toastEl) return;
    if (toastText) toastText.textContent = text || '';
    toastUndoFn = undoFn || null;
    if (toastUndoBtn) toastUndoBtn.hidden = !undoFn;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, ms || (undoFn ? 5000 : 2600));
  }
  function hideToast() {
    if (!toastEl) return;
    toastEl.classList.remove('is-on');
    toastUndoFn = null;
    clearTimeout(toastTimer);
  }
  if (toastUndoBtn) {
    toastUndoBtn.addEventListener('click', function () {
      var fn = toastUndoFn;
      hideToast();
      if (typeof fn === 'function') fn();
    });
  }

  function memoUid() {
    return 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function fmtMemoDate(ts) {
    try {
      var d = new Date(Number(ts) || Date.now());
      var wd = d.toLocaleDateString('ko-KR', { weekday: 'short' });
      return d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + wd + ') ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
    } catch (e) { return ''; }
  }
  function makeEl(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function loadMemos() {
    memos = [];
    if (!memoListEl) return;
    var raw = null;
    try { raw = localStorage.getItem(MEMO_KEY); } catch (e) { raw = null; }
    if (!raw) return;
    var arr = null;
    try { arr = JSON.parse(raw); } catch (e) { arr = null; }
    if (!Array.isArray(arr)) return;
    arr.forEach(function (m) {
      if (!m || typeof m !== 'object') return;
      var title = typeof m.title === 'string' ? m.title : '';
      var text = typeof m.text === 'string' ? m.text : '';
      if (!title && !text) return;
      memos.push({
        id: m.id ? String(m.id) : memoUid(),
        title: title,
        text: text,
        status: (m.status === 'hold' || m.status === 'resolved') ? m.status : 'active',
        createdAt: Number(m.createdAt) || Date.now()
      });
    });
  }
  function saveMemos() {
    try { localStorage.setItem(MEMO_KEY, JSON.stringify(memos)); } catch (e) { /* 저장 실패는 조용히 무시 */ }
  }
  function findMemo(id) {
    for (var i = 0; i < memos.length; i++) {
      if (memos[i].id === id) return memos[i];
    }
    return null;
  }
  function memoCounts() {
    var c = { active: 0, hold: 0, resolved: 0, all: memos.length };
    memos.forEach(function (m) { c[m.status] = (c[m.status] || 0) + 1; });
    return c;
  }
  function memoEmptyText() {
    if (memoFilter === 'hold') return '보류 중인 메모가 없어요.';
    if (memoFilter === 'resolved') return '해결한 메모가 없어요. 메모 카드의 [해결] 체크박스를 누르면 여기로 옮겨집니다.';
    if (memoFilter === 'all') return '아직 메모가 없어요. 위에 적고 [＋ 메모 추가]를 누르면 여기에 쌓입니다.';
    return '진행중인 메모가 없어요. 위에 적고 [＋ 메모 추가]를 누르면 여기에 쌓입니다.';
  }

  /* 메모 카드 한 장 */
  function buildMemoCard(m) {
    var li = makeEl('li', 'ad-memo-card');
    li.setAttribute('data-memo-id', m.id);
    li.setAttribute('data-status', m.status);

    var top = makeEl('div', 'ad-memo-card-top');
    var meta = makeEl('div', 'ad-memo-meta');
    if (m.status === 'hold') meta.appendChild(makeEl('span', 'ad-memo-badge is-hold', '보류'));
    if (m.status === 'resolved') meta.appendChild(makeEl('span', 'ad-memo-badge is-resolved', '해결'));
    meta.appendChild(makeEl('span', 'ad-memo-date', fmtMemoDate(m.createdAt)));
    top.appendChild(meta);

    var acts = makeEl('div', 'ad-memo-acts');
    acts.appendChild(buildMemoCheck('resolved', '해결', m.status === 'resolved'));
    acts.appendChild(buildMemoCheck('hold', '보류', m.status === 'hold'));
    var del = makeEl('button', 'ad-memo-del', '삭제');
    del.type = 'button';
    del.setAttribute('data-memo-act', 'delete');
    del.setAttribute('aria-label', (m.title || m.text || '메모').slice(0, 20) + ' 삭제');
    acts.appendChild(del);
    top.appendChild(acts);
    li.appendChild(top);

    if (m.title) li.appendChild(makeEl('h3', 'ad-memo-card-title', m.title));
    if (m.text) li.appendChild(makeEl('p', 'ad-memo-card-text', m.text));
    return li;
  }
  function buildMemoCheck(act, label, on) {
    var lab = makeEl('label', 'ad-memo-check is-' + act + (on ? ' is-on' : ''));
    var input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = !!on;
    input.setAttribute('data-memo-act', act);
    input.setAttribute('aria-label', label);
    lab.appendChild(input);
    lab.appendChild(makeEl('span', '', label));
    return lab;
  }

  function renderMemos() {
    if (!memoListEl) return;
    var counts = memoCounts();
    Array.prototype.forEach.call(memoCountEls, function (n) {
      var k = n.getAttribute('data-memo-count');
      n.textContent = String(counts[k] != null ? counts[k] : 0);
    });
    Array.prototype.forEach.call(memoFilters, function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-memo-filter') === memoFilter ? 'true' : 'false');
    });
    var list = memos.slice().sort(function (a, b) { return b.createdAt - a.createdAt; });
    if (memoFilter !== 'all') {
      list = list.filter(function (m) { return m.status === memoFilter; });
    }
    memoListEl.textContent = '';
    list.forEach(function (m) { memoListEl.appendChild(buildMemoCard(m)); });
    if (memoEmptyEl) {
      memoEmptyEl.hidden = list.length !== 0;
      memoEmptyEl.textContent = memoEmptyText();
    }
  }

  function setMemoFormMsg(text, warn) {
    if (!memoFormMsg) return;
    memoFormMsg.textContent = text || '';
    memoFormMsg.className = 'ad-memo-formmsg' + (warn ? ' is-warn' : '');
  }

  var STATUS_LABEL = { active: '진행중', hold: '보류', resolved: '해결' };

  if (memoForm) {
    memoForm.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var title = (memoTitleIn && memoTitleIn.value ? memoTitleIn.value : '').replace(/\s+/g, ' ').trim();
      var text = (memoTextIn && memoTextIn.value ? memoTextIn.value : '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
      if (!title && !text) {
        setMemoFormMsg('메모 내용을 적어 주세요.', true);
        if (memoTextIn) memoTextIn.focus();
        return;
      }
      memos.push({ id: memoUid(), title: title, text: text, status: 'active', createdAt: Date.now() });
      saveMemos();
      if (memoTitleIn) memoTitleIn.value = '';
      if (memoTextIn) memoTextIn.value = '';
      memoFilter = 'active';
      renderMemos();
      setMemoFormMsg('메모를 추가했어요. 이 브라우저에 자동 저장됐습니다.', false);
    });
  }
  if (memoTextIn) {
    memoTextIn.addEventListener('keydown', function (ev) {
      if ((ev.ctrlKey || ev.metaKey) && ev.key === 'Enter') {
        ev.preventDefault();
        if (memoAddBtn) memoAddBtn.click();
        else if (memoForm) memoForm.dispatchEvent(new Event('submit', { cancelable: true }));
      }
    });
  }

  Array.prototype.forEach.call(memoFilters, function (btn) {
    btn.addEventListener('click', function () {
      memoFilter = btn.getAttribute('data-memo-filter') || 'active';
      renderMemos();
    });
  });

  if (memoListEl) {
    memoListEl.addEventListener('change', function (ev) {
      var input = ev.target;
      if (!input || !input.getAttribute) return;
      var act = input.getAttribute('data-memo-act');
      if (act !== 'resolved' && act !== 'hold') return;
      var card = input.closest('.ad-memo-card');
      if (!card) return;
      var m = findMemo(card.getAttribute('data-memo-id'));
      if (!m) return;
      if (input.checked) {
        m.status = act;
        showToast('「' + (m.title || m.text).slice(0, 16) + '」 ' + STATUS_LABEL[act] + '로 옮겼어요.', null, 2400);
      } else {
        if (m.status === act) m.status = 'active';
        showToast('진행중으로 되돌렸어요.', null, 2000);
      }
      saveMemos();
      renderMemos();
    });

    memoListEl.addEventListener('click', function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest('[data-memo-act="delete"]') : null;
      if (!btn) return;
      var card = btn.closest('.ad-memo-card');
      if (!card) return;
      var id = card.getAttribute('data-memo-id');
      var idx = -1;
      for (var i = 0; i < memos.length; i++) {
        if (memos[i].id === id) { idx = i; break; }
      }
      if (idx === -1) return;
      var removed = memos.splice(idx, 1)[0];
      saveMemos();
      renderMemos();
      showToast('메모를 삭제했어요', function () {
        memos.push(removed);
        saveMemos();
        renderMemos();
        showToast('메모를 되돌렸어요.', null, 1800);
      }, 5000);
    });
  }

  /* 전체 메모 복사 — 간단한 텍스트 백업 */
  function buildMemoBackup() {
    var counts = memoCounts();
    var order = { active: 0, hold: 1, resolved: 2 };
    var sorted = memos.slice().sort(function (a, b) {
      return (order[a.status] - order[b.status]) || (b.createdAt - a.createdAt);
    });
    var lines = [];
    lines.push('🗒️ 나만의 메모 · ' + fmtMemoDate(Date.now()));
    lines.push('전체 ' + counts.all + '건 (진행중 ' + counts.active + ' · 보류 ' + counts.hold + ' · 해결 ' + counts.resolved + ')');
    lines.push('');
    sorted.forEach(function (m) {
      lines.push('■ [' + STATUS_LABEL[m.status] + '] ' + (m.title || '(제목 없음)') + '  — ' + fmtMemoDate(m.createdAt));
      if (m.text) lines.push(m.text);
      lines.push('');
    });
    return lines.join('\n').replace(/\s+$/, '') + '\n';
  }
  if (memoCopyAllBtn) {
    memoCopyAllBtn.addEventListener('click', function () {
      if (!memos.length) {
        showToast('복사할 메모가 없어요.', null, 2200);
        return;
      }
      copyText(buildMemoBackup()).then(function (ok) {
        showToast(ok ? '메모 ' + memos.length + '건을 복사했어요. 메모장·카톡에 붙여 넣어 백업하세요.' : '복사하지 못했습니다. 메모를 길게 눌러 직접 복사해 주세요.', null, ok ? 2800 : 3200);
      });
    });
  }

  /* =========================================================
     📝 블로그 — /blog-copy/ 의 업로드 완료(localStorage)와 연동
     ========================================================= */
  var BLOG_UPLOAD_KEY = 'pec.blogCopy.uploaded.v1';
  var blogCards = document.querySelectorAll('#adPanelBlog [data-blog-id]');
  var blogBarText = document.getElementById('adBlogBarText');
  var blogDoneToggle = document.getElementById('adBlogDoneToggle');
  var blogDoneCountEl = document.getElementById('adBlogDoneCount');
  var blogDoneVerb = document.getElementById('adBlogDoneVerb');
  var blogShowDone = false;

  function readBlogUploaded() {
    var out = [];
    var raw = null;
    try { raw = localStorage.getItem(BLOG_UPLOAD_KEY); } catch (e) { return out; }
    if (!raw) return out;
    var arr = null;
    try { arr = JSON.parse(raw); } catch (e) { arr = null; }
    if (Array.isArray(arr)) {
      arr.forEach(function (v) {
        if (typeof v === 'string' && v && out.indexOf(v) === -1) out.push(v);
      });
    }
    return out;
  }

  function renderBlogUploadState() {
    if (!blogCards.length) return;
    var up = readBlogUploaded();
    var total = blogCards.length;
    var done = 0;
    Array.prototype.forEach.call(blogCards, function (card) {
      var id = card.getAttribute('data-blog-id');
      var isDone = up.indexOf(id) !== -1;
      if (isDone) done++;
      card.classList.toggle('is-uploaded', isDone);
      card.hidden = isDone && !blogShowDone;
    });
    var active = total - done;
    if (blogBarText) {
      blogBarText.textContent = '';
      blogBarText.appendChild(document.createTextNode('복사 가능 원고 '));
      blogBarText.appendChild(makeEl('b', '', String(active)));
      blogBarText.appendChild(document.createTextNode('편'));
    }
    if (blogDoneCountEl) blogDoneCountEl.textContent = String(done);
    if (blogDoneToggle) {
      blogDoneToggle.hidden = done === 0;
      blogDoneToggle.setAttribute('aria-expanded', blogShowDone ? 'true' : 'false');
    }
    if (blogDoneVerb) blogDoneVerb.textContent = blogShowDone ? '숨기기' : '다시 보기';
  }

  if (blogDoneToggle) {
    blogDoneToggle.addEventListener('click', function () {
      blogShowDone = !blogShowDone;
      renderBlogUploadState();
    });
  }
  window.addEventListener('storage', function (ev) {
    if (ev.key === BLOG_UPLOAD_KEY || ev.key === null) renderBlogUploadState();
    if (ev.key === MEMO_KEY || ev.key === null) { loadMemos(); renderMemos(); }
  });

  /* ---------- 초기 상태 ---------- */
  renderToday();
  loadMemos();
  renderMemos();
  renderBlogUploadState();
  if (hasSession()) showHub(false);
  else showLock(false);
})();
