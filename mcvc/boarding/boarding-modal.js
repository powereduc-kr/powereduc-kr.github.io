/* =========================================================
   /mcvc/ — 원클릭 가상 보딩패스 모달
   · [data-bp-open] 버튼 또는 ?boarding=1 주소로 바로 열린다.
   · 열리자마자 기본 티켓(FUTURE MD · 2027 여름방학 · 001)이 완성된 상태.
   ========================================================= */
(function () {
  'use strict';

  var modal = document.getElementById('bpModal');
  if (!modal) return;

  var panel = modal.querySelector('.bp-modal-panel');
  var modalBody = document.getElementById('bpModalBody');
  // 모달 전체를 범위로 잡아 본문·하단 고정 버튼·토스트를 모두 찾는다
  var api = window.PECBoardingPass ? window.PECBoardingPass.init(modal, { demo: true, strings: window.PEC_BP_STRINGS || null }) : null;

  var isOpen = false;
  var lastFocus = null;
  var hideTimer = null;
  var FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';

  function wantsParam() {
    try {
      return new URLSearchParams(window.location.search).get('boarding') === '1';
    } catch (e) {
      return /[?&]boarding=1(&|$)/.test(window.location.search);
    }
  }

  function syncUrl(on) {
    if (!window.history || !window.history.replaceState) return;
    try {
      var url = new URL(window.location.href);
      if (on) url.searchParams.set('boarding', '1');
      else url.searchParams.delete('boarding');
      window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    } catch (e) {}
  }

  function focusables() {
    if (!panel) return [];
    var nodes = panel.querySelectorAll(FOCUSABLE);
    var list = [];
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n.offsetWidth || n.offsetHeight || n.getClientRects().length) list.push(n);
    }
    return list;
  }

  function open() {
    if (isOpen) return;
    isOpen = true;
    if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
    lastFocus = document.activeElement;

    modal.hidden = false;
    modal.setAttribute('aria-hidden', 'false');
    document.documentElement.classList.add('bp-modal-open');

    // 애니메이션을 위해 한 프레임 뒤에 is-open
    window.requestAnimationFrame(function () {
      modal.classList.add('is-open');
    });
    window.setTimeout(function () {
      if (isOpen) modal.classList.add('is-open');
    }, 160);

    syncUrl(true);
    document.addEventListener('keydown', onKeydown);

    window.setTimeout(function () {
      if (!isOpen) return;
      if (panel) {
        try { panel.focus({ preventScroll: true }); } catch (e) { panel.focus(); }
      }
      if (api) api.update();
    }, 60);
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    modal.classList.remove('is-open');
    document.documentElement.classList.remove('bp-modal-open');
    document.removeEventListener('keydown', onKeydown);
    syncUrl(false);

    hideTimer = window.setTimeout(function () {
      if (isOpen) return;
      modal.hidden = true;
      modal.setAttribute('aria-hidden', 'true');
    }, 280);

    if (lastFocus && typeof lastFocus.focus === 'function') {
      try { lastFocus.focus({ preventScroll: true }); } catch (e) {}
    }
  }

  function onKeydown(e) {
    if (e.key === 'Escape' || e.key === 'Esc') {
      e.preventDefault();
      close();
      return;
    }
    if (e.key !== 'Tab') return;
    var list = focusables();
    if (!list.length) return;
    var first = list[0];
    var last = list[list.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  /* 열기 버튼 */
  var openers = document.querySelectorAll('[data-bp-open]');
  for (var i = 0; i < openers.length; i++) {
    openers[i].addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      open();
    });
  }

  /* 닫기: 배경 · 닫기 버튼 */
  var closers = modal.querySelectorAll('[data-bp-close]');
  for (var j = 0; j < closers.length; j++) {
    closers[j].addEventListener('click', function (e) {
      e.preventDefault();
      close();
    });
  }

  /* 주소로 바로 열기 — ?boarding=1 */
  if (wantsParam()) {
    open();
  }

  window.PECBoardingModal = { open: open, close: close, isOpen: function () { return isOpen; } };
})();
