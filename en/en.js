/* Power Education Consulting — English page (/en/) interactions
   header · drawer · reveal · sticky bar · program detail modal */
(function () {
  'use strict';

  var header = document.getElementById('siteHeader');
  var nav = document.getElementById('primaryNav');
  var navToggle = document.getElementById('navToggle');
  var mobileBar = document.getElementById('mobileBar');

  /* ---------- header state on scroll ---------- */
  function onScroll() {
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;
    if (header) header.classList.toggle('is-scrolled', y > 12);
    if (mobileBar) mobileBar.classList.toggle('is-visible', y > 520);
  }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- mobile drawer ---------- */
  var openLabel = (navToggle && navToggle.getAttribute('data-label-open')) || 'Open menu';
  var closeLabel = (navToggle && navToggle.getAttribute('data-label-close')) || 'Close menu';

  function setMenu(open) {
    if (!nav || !navToggle) return;
    navToggle.classList.toggle('is-open', open);
    navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    navToggle.setAttribute('aria-label', open ? closeLabel : openLabel);
    document.body.classList.toggle('is-nav-open', open);
    if (open) nav.classList.add('is-open');
    else nav.classList.remove('is-open');
  }

  if (navToggle) {
    navToggle.addEventListener('click', function () {
      setMenu(navToggle.getAttribute('aria-expanded') !== 'true');
    });
  }
  if (nav) {
    nav.addEventListener('click', function (e) {
      var t = e.target;
      if (t && t.closest && t.closest('a') && window.innerWidth <= 900) setMenu(false);
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && navToggle && navToggle.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      navToggle.focus();
    }
  });

  /* ---------- reveal on scroll ---------- */
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var items = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  if (reduce || !('IntersectionObserver' in window)) {
    items.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(function (el) { revealObserver.observe(el); });
  }
  window.__pecReveal = true;

  /* ---------- footer year ---------- */
  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------- active nav link ---------- */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav-list .nav-link'));
  var sections = navLinks
    .map(function (a) {
      var id = (a.getAttribute('href') || '').replace('#', '');
      var el = id ? document.getElementById(id) : null;
      return el ? { link: a, el: el } : null;
    })
    .filter(Boolean);
  if ('IntersectionObserver' in window && sections.length) {
    var setActive = function (id) {
      navLinks.forEach(function (a) {
        a.classList.toggle('is-active', a.getAttribute('href') === '#' + id);
      });
    };
    var sectionObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) setActive(entry.target.id);
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(function (s) { sectionObserver.observe(s.el); });
  }

  /* =========================================================
     Program detail modal (#programModal)
     ========================================================= */
  var modal = document.getElementById('programModal');
  if (!modal) return;

  var dialog = modal.querySelector('.pm-dialog');
  var panels = Array.prototype.slice.call(modal.querySelectorAll('[data-pm-panel]'));
  var triggers = Array.prototype.slice.call(document.querySelectorAll('[data-program]'));
  if (!dialog || !panels.length) return;

  function resolveKey(raw) {
    var k = String(raw || '').trim().toLowerCase();
    if (!k) return '';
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
    panels.forEach(function (panel) {
      var on = panel === target;
      panel.hidden = !on;
      panel.classList.toggle('is-active', on);
    });
    var nameEl = target.querySelector('.pm-title');
    var name = nameEl ? nameEl.textContent.replace(/\s+/g, ' ').trim() : '';
    if (name) dialog.setAttribute('aria-label', name);
    dialog.scrollTop = 0;
    if (nameEl && nameEl.focus) {
      try { nameEl.focus({ preventScroll: true }); } catch (err) { nameEl.focus(); }
    }
    return true;
  }

  function openModal(key) {
    var resolved = resolveKey(key);
    if (!resolved) return false;
    if (!isOpen) {
      lastFocus = document.activeElement;
      modal.hidden = false;
      modal.setAttribute('aria-hidden', 'false');
      document.body.classList.add('is-pm-open');
      isOpen = true;
    }
    if (!showPanel(resolved)) return false;
    syncUrl(resolved);
    return true;
  }

  function closeModal() {
    if (!isOpen) return;
    isOpen = false;
    modal.hidden = true;
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('is-pm-open');
    syncUrl('');
    if (lastFocus && lastFocus.focus) {
      try { lastFocus.focus({ preventScroll: true }); } catch (err) {}
    }
    lastFocus = null;
  }

  triggers.forEach(function (el) {
    el.addEventListener('click', function (e) {
      var key = resolveKey(el.getAttribute('data-program'));
      if (!key) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      openModal(key);
    });
  });

  modal.addEventListener('click', function (e) {
    var t = e.target;
    if (t && t.closest && t.closest('[data-pm-close]')) {
      e.preventDefault();
      closeModal();
    }
  });

  function focusables() {
    return Array.prototype.slice
      .call(dialog.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'))
      .filter(function (el) { return !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length); });
  }

  document.addEventListener('keydown', function (e) {
    if (!isOpen) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      closeModal();
      return;
    }
    if (e.key === 'Tab') {
      var f = focusables();
      if (!f.length) return;
      var first = f[0];
      var last = f[f.length - 1];
      var active = document.activeElement;
      if (!active || !dialog.contains(active)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      } else if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  window.__pecProgramModal = { open: openModal, close: closeModal };

  /* deep link: /he/?program=tosel */
  var param = '';
  try {
    param = new URL(window.location.href).searchParams.get('program') || '';
  } catch (err) {
    var m = /[?&]program=([^&#]*)/.exec(window.location.search);
    param = m ? decodeURIComponent(m[1]) : '';
  }
  if (param) {
    var initial = resolveKey(param);
    if (initial) window.setTimeout(function () { openModal(initial); }, 120);
  }
})();
