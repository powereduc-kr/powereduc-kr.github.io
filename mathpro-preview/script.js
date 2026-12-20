/* 매쓰프로(MathPro) 강남송파지사 — script.js */
(function () {
  "use strict";

  document.documentElement.classList.add("js");

  /* ---------- 1. Header: scrolled state ---------- */
  var header = document.getElementById("siteHeader");
  var navToggle = document.getElementById("navToggle");
  var nav = document.getElementById("primaryNav");

  function onScroll() {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 24);
  }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ---------- 2. Mobile nav ---------- */
  function setNav(open) {
    if (!header || !navToggle) return;
    header.classList.toggle("nav-open", open);
    navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    navToggle.setAttribute("aria-label", open ? "메뉴 닫기" : "메뉴 열기");
  }
  if (navToggle && nav) {
    navToggle.addEventListener("click", function () {
      setNav(!header.classList.contains("nav-open"));
    });
    nav.addEventListener("click", function (e) {
      var link = e.target.closest ? e.target.closest("a") : null;
      if (link) setNav(false);
    });
    document.addEventListener("click", function (e) {
      if (!header.classList.contains("nav-open")) return;
      if (!header.contains(e.target)) setNav(false);
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 960) setNav(false);
    });
  }

  /* ---------- 3. Reveal on scroll ---------- */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll(".reveal"));
  if (revealEls.length) {
    var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion || !("IntersectionObserver" in window)) {
      revealEls.forEach(function (el) { el.classList.add("is-visible"); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      }, { threshold: 0.08, rootMargin: "0px 0px -40px 0px" });
      revealEls.forEach(function (el) { io.observe(el); });
    }
  }

  /* ---------- 4. 12월 LIVE 설명회 일정 상태 (KST 기준) ---------- */
  var semItems = Array.prototype.slice.call(document.querySelectorAll(".sem-item[data-date]"));
  var semNext = document.getElementById("semNext");
  if (semItems.length) {
    var nowK = new Date(Date.now() + 9 * 3600 * 1000);
    var todayUTC = Date.UTC(nowK.getUTCFullYear(), nowK.getUTCMonth(), nowK.getUTCDate());
    var nextItem = null;

    semItems.forEach(function (item) {
      var parts = (item.getAttribute("data-date") || "").split("-").map(Number);
      if (parts.length !== 3 || parts.some(isNaN)) return;
      var targetUTC = Date.UTC(parts[0], parts[1] - 1, parts[2]);
      var status = item.querySelector(".sem-status");
      var diff = Math.round((targetUTC - todayUTC) / 86400000);
      if (!status) return;
      if (diff < 0) {
        item.classList.add("is-past");
        status.textContent = "종료";
      } else if (diff === 0) {
        item.classList.add("is-today");
        status.textContent = "오늘 11시";
        if (!nextItem) nextItem = { item: item, diff: diff };
      } else {
        status.textContent = "신청가능";
        if (!nextItem) nextItem = { item: item, diff: diff };
      }
    });

    if (semNext) {
      if (nextItem) {
        semNext.textContent = nextItem.diff === 0 ? "오늘 11시" : "다음 설명회 D-" + nextItem.diff;
        semNext.hidden = false;
      } else {
        semNext.textContent = "12월 일정 마감";
        semNext.hidden = false;
      }
    }
  }

  /* ---------- 5. FAQ accordion ---------- */
  var faqButtons = Array.prototype.slice.call(document.querySelectorAll(".faq-q"));
  faqButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var expanded = btn.getAttribute("aria-expanded") === "true";
      var panel = document.getElementById(btn.getAttribute("aria-controls"));
      var item = btn.closest(".faq-item");
      btn.setAttribute("aria-expanded", expanded ? "false" : "true");
      if (panel) panel.hidden = expanded;
      if (item) item.classList.toggle("is-open", !expanded);
    });
  });
  // 초기 상태 동기화
  faqButtons.forEach(function (btn) {
    var panel = document.getElementById(btn.getAttribute("aria-controls"));
    var item = btn.closest(".faq-item");
    var open = btn.getAttribute("aria-expanded") === "true";
    if (panel) panel.hidden = !open;
    if (item) item.classList.toggle("is-open", open);
  });

  /* ---------- 6. Footer year ---------- */
  var yearEl = document.getElementById("year");
  if (yearEl) {
    var y = new Date().getFullYear();
    if (y >= 2026) yearEl.textContent = String(y);
  }

  /* ---------- 7. 문자 상담신청 (sms:) ---------- */
  var SMS_NUMBER = "01063252769";
  var SMS_BODY = [
    "매쓰프로 강남송파지사 바로신청건",
    "존함:",
    "휴대폰번호:010",
    "학원명:",
    "학원주소:"
  ].join("\n");
  var SMS_COPY_LABEL = "신청 양식 1클릭 복사";

  var smsLinks = Array.prototype.slice.call(document.querySelectorAll("[data-sms-apply]"));
  if (smsLinks.length) {
    var smsIsIOS = (function () {
      var ua = navigator.userAgent || "";
      return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && (navigator.maxTouchPoints || 0) > 1);
    })();
    // Android: sms:번호?body=... / iOS: sms:번호&body=...
    var smsHref = "sms:" + SMS_NUMBER + (smsIsIOS ? "&" : "?") + "body=" + encodeURIComponent(SMS_BODY);

    smsLinks.forEach(function (a) {
      a.setAttribute("href", smsHref);
    });

    var smsModal = document.getElementById("smsModal");
    var smsCopyBtn = document.getElementById("smsCopyBtn");
    var smsCopyLabel = document.getElementById("smsCopyLabel");
    var smsStatus = document.getElementById("smsStatus");
    var smsTemplate = document.getElementById("smsTemplate");
    var smsAppLink = document.getElementById("smsAppLink");
    var smsLastFocus = null;

    if (smsAppLink) smsAppLink.setAttribute("href", smsHref);

    function smsIsDesktop() {
      // 마우스·트랙패드가 있는 PC에서만 보조 모달을 띄운다. 터치 기기는 문자 앱 바로 실행.
      var fine = !!(window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches);
      var touch = (navigator.maxTouchPoints || 0) > 0;
      return fine && !touch;
    }

    function smsFocusables() {
      if (!smsModal) return [];
      return Array.prototype.slice.call(
        smsModal.querySelectorAll('button, [href], [tabindex]:not([tabindex="-1"])')
      ).filter(function (el) {
        return !el.disabled && el.offsetParent !== null;
      });
    }

    function openSmsModal(trigger) {
      if (!smsModal) return;
      smsLastFocus = trigger || document.activeElement;
      if (smsCopyLabel) smsCopyLabel.textContent = SMS_COPY_LABEL;
      if (smsCopyBtn) smsCopyBtn.classList.remove("is-copied", "sms-copied");
      if (smsStatus) {
        smsStatus.textContent = "";
        smsStatus.classList.remove("is-ok", "is-error");
      }
      smsModal.hidden = false;
      document.documentElement.classList.add("modal-open");
      if (smsCopyBtn) smsCopyBtn.focus();
      else {
        var closeBtn = smsModal.querySelector(".modal-close");
        if (closeBtn) closeBtn.focus();
      }
    }

    function closeSmsModal() {
      if (!smsModal || smsModal.hidden) return;
      smsModal.hidden = true;
      document.documentElement.classList.remove("modal-open");
      if (smsLastFocus && typeof smsLastFocus.focus === "function") smsLastFocus.focus();
    }

    function copyText(text) {
      if (navigator.clipboard && window.isSecureContext) {
        return navigator.clipboard.writeText(text);
      }
      return new Promise(function (resolve, reject) {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.top = "0";
        ta.style.left = "-9999px";
        document.body.appendChild(ta);
        ta.select();
        var ok = false;
        try { ok = document.execCommand("copy"); } catch (err) { ok = false; }
        document.body.removeChild(ta);
        if (ok) resolve();
        else reject(new Error("copy-failed"));
      });
    }

    function setSmsStatus(message, kind) {
      if (!smsStatus) return;
      smsStatus.textContent = message;
      smsStatus.classList.remove("is-ok", "is-error");
      if (kind) smsStatus.classList.add(kind);
    }

    smsLinks.forEach(function (a) {
      a.addEventListener("click", function (e) {
        // 모바일·태블릿: 기본 동작(sms:)을 그대로 둔다 → 클릭 즉시 문자 앱, 중간 팝업 없음.
        if (!smsIsDesktop() || !smsModal) return;
        e.preventDefault();
        openSmsModal(a);
      });
    });

    if (smsModal) {
      smsModal.querySelectorAll("[data-sms-close]").forEach(function (el) {
        el.addEventListener("click", closeSmsModal);
      });
      document.addEventListener("keydown", function (e) {
        if (smsModal.hidden) return;
        if (e.key === "Escape") {
          e.preventDefault();
          closeSmsModal();
        } else if (e.key === "Tab") {
          var focusable = smsFocusables();
          if (!focusable.length) return;
          var first = focusable[0];
          var last = focusable[focusable.length - 1];
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      });
      if (smsCopyBtn) {
        smsCopyBtn.addEventListener("click", function () {
          copyText(SMS_BODY).then(function () {
            if (smsCopyLabel) smsCopyLabel.textContent = "복사 완료! 문자에 붙여넣으세요";
            smsCopyBtn.classList.add("is-copied", "sms-copied");
            setSmsStatus("신청 양식이 복사됐어요. 010-6325-2769 문자에 붙여넣어 보내주세요.", "is-ok");
          }).catch(function () {
            if (smsTemplate && window.getSelection) {
              var range = document.createRange();
              range.selectNodeContents(smsTemplate);
              var sel = window.getSelection();
              sel.removeAllRanges();
              sel.addRange(range);
            }
            setSmsStatus("자동 복사가 어려워요. 양식을 선택해 두었으니 Ctrl+C로 복사해 주세요.", "is-error");
          });
        });
      }
    }
  }
})();
