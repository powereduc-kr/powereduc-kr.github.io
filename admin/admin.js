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

  /* ---------- 과목별(브랜드별) 가로 탭 메뉴 ---------- */
  var adminTabs = document.querySelectorAll('.ad-tab[data-admin-tab]');
  var adminPanels = document.querySelectorAll('.ad-tabpanel[data-admin-panel]');
  var TAB_KEY = 'pec.admin.tab.v1';
  var TAB_NAMES = [];
  Array.prototype.forEach.call(adminTabs, function (tab) {
    TAB_NAMES.push(tab.getAttribute('data-admin-tab'));
  });

  function isAdminTab(name) {
    return !!name && TAB_NAMES.indexOf(name) !== -1;
  }

  function selectAdminTab(name, opts) {
    if (!adminTabs.length) return;
    opts = opts || {};
    if (!isAdminTab(name)) name = 'sales';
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
      var name = raw.slice(5);
      return isAdminTab(name) ? { name: name } : null;
    }
    var id = raw.slice(1);
    if (!id) return null;
    var el = null;
    try { el = document.getElementById(id); } catch (e) { el = null; }
    if (!el || !el.closest) return null;
    var panel = el.closest('.ad-tabpanel[data-admin-panel]');
    if (!panel) return null;
    return { name: panel.getAttribute('data-admin-panel'), el: el };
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
    var name = fromHash ? fromHash.name : (isAdminTab(stored) ? stored : 'sales');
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

  /* ---------- 초기 상태 ---------- */
  renderToday();
  if (hasSession()) showHub(false);
  else showLock(false);
})();
