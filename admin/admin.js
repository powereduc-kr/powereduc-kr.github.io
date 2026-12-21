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

  /* ---------- 자주 쓰는 문자 유형 (복사 킵) ---------- */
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

  var copyBtns = document.querySelectorAll('.ad-copy-btn[data-copy-target]');
  Array.prototype.forEach.call(copyBtns, function (btn) {
    btn.addEventListener('click', function () {
      var target = document.getElementById(btn.getAttribute('data-copy-target'));
      if (!target) return;
      var text = target.textContent;
      var item = btn.closest ? btn.closest('.ad-copy-item') : null;
      var note = item ? item.querySelector('.ad-copy-msg') : null;
      var orig = btn.getAttribute('data-orig');
      if (!orig) { orig = btn.textContent; btn.setAttribute('data-orig', orig); }

      copyText(text).then(function (ok) {
        if (ok) {
          btn.textContent = '✓ 복사됨';
          btn.classList.add('is-copied');
          if (note) note.textContent = '문자 본문을 복사했습니다. 문자 앱이나 카톡에 그대로 붙여넣어 보내세요.';
        } else {
          if (note) note.textContent = '복사하지 못했습니다. 본문을 길게 눌러 직접 선택해 복사해 주세요.';
        }
        setTimeout(function () {
          btn.textContent = orig;
          btn.classList.remove('is-copied');
        }, 1900);
      });
    });
  });

  /* ---------- 초기 상태 ---------- */
  renderToday();
  if (hasSession()) showHub(false);
  else showLock(false);
})();
