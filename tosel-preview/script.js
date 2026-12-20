/* TOSEL · TOSEL LAB 서울6·서울4 지역본부 — script.js */
(function () {
  "use strict";

  /* ---------- 1. Header: scrolled state + PC floating CTA ---------- */
  var header = document.getElementById("siteHeader");
  var navToggle = document.getElementById("navToggle");
  var nav = document.getElementById("primaryNav");

  var floatCta = document.getElementById("floatCta");
  var heroEl = document.querySelector(".hero");

  function updateFloatCta() {
    if (!floatCta) return;
    // 히어로를 절반 이상 지나가면 우측 하단에 나타난다 (데스크톱 전용, CSS로 숨김)
    var threshold = heroEl ? Math.max(320, heroEl.offsetHeight * 0.55) : 420;
    floatCta.classList.toggle("is-visible", window.scrollY > threshold);
  }

  function onScroll() {
    if (header) header.classList.toggle("is-scrolled", window.scrollY > 24);
    updateFloatCta();
  }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", updateFloatCta);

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

  /* ---------- 3. 제95회 접수 상태 · D-day ---------- */
  var statusEl = document.getElementById("examStatus");
  if (statusEl) {
    var start = new Date(statusEl.getAttribute("data-start"));
    var end = new Date(statusEl.getAttribute("data-end"));
    var now = new Date();
    if (!isNaN(start) && !isNaN(end)) {
      if (now < start) statusEl.textContent = "제95회 정기시험 접수 시작 전";
      else if (now <= end) statusEl.textContent = "제95회 정기시험 접수 중";
      else statusEl.textContent = "제95회 정기시험 접수 마감";
    }
  }

  var ddayChip = document.getElementById("ddayChip");
  if (ddayChip) {
    var endDate = (ddayChip.getAttribute("data-end-date") || "").split("-").map(Number);
    if (endDate.length === 3 && endDate.every(function (n) { return !isNaN(n); })) {
      // KST 벽시계 기준으로 비교
      var nowK = new Date(Date.now() + 9 * 3600 * 1000);
      var todayUTC = Date.UTC(nowK.getUTCFullYear(), nowK.getUTCMonth(), nowK.getUTCDate());
      var endUTC = Date.UTC(endDate[0], endDate[1] - 1, endDate[2]);
      var diffDays = Math.round((endUTC - todayUTC) / 86400000);
      if (diffDays > 0) {
        ddayChip.textContent = "접수 마감까지 D-" + diffDays;
        ddayChip.hidden = false;
      } else if (diffDays === 0) {
        ddayChip.textContent = "오늘 접수 마감";
        ddayChip.hidden = false;
      } else {
        // 접수 마감 후에는 배지 정리
        ddayChip.hidden = true;
      }
    }
  }

  /* ---------- 4. Poster modal ---------- */
  var modal = document.getElementById("posterModal");
  var modalImg = document.getElementById("posterModalImg");
  var modalTitle = document.getElementById("posterModalTitle");
  var modalCaption = document.getElementById("posterModalCaption");
  var modalCount = document.getElementById("posterModalCount");
  var modalOriginal = document.getElementById("posterModalOriginal");
  var triggers = Array.prototype.slice.call(document.querySelectorAll("[data-poster]"));
  var current = 0;
  var lastFocus = null;

  function renderPoster(index) {
    if (!triggers.length) return;
    current = ((index % triggers.length) + triggers.length) % triggers.length;
    var btn = triggers[current];
    var img = btn.querySelector("img");
    if (!img) return;
    modalTitle.textContent = btn.getAttribute("data-title") || img.alt || "";
    modalCaption.textContent = btn.getAttribute("data-caption") || "";
    modalImg.setAttribute("src", img.getAttribute("src"));
    modalImg.setAttribute("alt", img.alt || "");
    modalImg.setAttribute("width", img.getAttribute("width") || "1200");
    modalImg.setAttribute("height", img.getAttribute("height") || "1684");
    if (modalCount) modalCount.textContent = (current + 1) + " / " + triggers.length;
    if (modalOriginal) modalOriginal.setAttribute("href", img.getAttribute("src"));
  }

  function getFocusable() {
    return Array.prototype.slice.call(
      modal.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
    ).filter(function (el) {
      return !el.disabled && el.offsetParent !== null;
    });
  }

  function openModal(index, trigger) {
    if (!modal) return;
    lastFocus = trigger || document.activeElement;
    renderPoster(index);
    modal.hidden = false;
    document.documentElement.classList.add("modal-open");
    var focusTarget = modal.querySelector(".modal-close");
    if (focusTarget) focusTarget.focus();
  }

  function closeModal() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.documentElement.classList.remove("modal-open");
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
  }

  if (modal && modalImg) {
    triggers.forEach(function (btn, i) {
      btn.addEventListener("click", function () {
        openModal(i, btn);
      });
    });

    modal.querySelectorAll("[data-modal-close]").forEach(function (el) {
      el.addEventListener("click", closeModal);
    });
    var prevBtn = modal.querySelector("[data-modal-prev]");
    var nextBtn = modal.querySelector("[data-modal-next]");
    if (prevBtn) prevBtn.addEventListener("click", function () { renderPoster(current - 1); });
    if (nextBtn) nextBtn.addEventListener("click", function () { renderPoster(current + 1); });

    document.addEventListener("keydown", function (e) {
      if (modal.hidden) return;
      if (e.key === "Escape") {
        e.preventDefault();
        closeModal();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        renderPoster(current - 1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        renderPoster(current + 1);
      } else if (e.key === "Tab") {
        var focusable = getFocusable();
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
  }

  /* ---------- 4b. Business card lightbox ---------- */
  var cardModal = document.getElementById("cardModal");
  var cardModalImg = document.getElementById("cardModalImg");
  var cardModalTitle = document.getElementById("cardModalTitle");
  var cardModalCaption = document.getElementById("cardModalCaption");
  var cardModalCount = document.getElementById("cardModalCount");
  var cardModalOriginal = document.getElementById("cardModalOriginal");
  var cardTriggers = Array.prototype.slice.call(document.querySelectorAll("[data-card]"));
  var cardCurrent = 0;
  var cardLastFocus = null;

  function renderCard(index) {
    if (!cardTriggers.length) return;
    cardCurrent = ((index % cardTriggers.length) + cardTriggers.length) % cardTriggers.length;
    var btn = cardTriggers[cardCurrent];
    var img = btn.querySelector("img");
    if (!img) return;
    cardModalTitle.textContent = btn.getAttribute("data-title") || img.alt || "";
    cardModalCaption.textContent = btn.getAttribute("data-caption") || "";
    cardModalImg.setAttribute("src", img.getAttribute("src"));
    cardModalImg.setAttribute("alt", img.alt || "");
    cardModalImg.setAttribute("width", img.getAttribute("width") || "838");
    cardModalImg.setAttribute("height", img.getAttribute("height") || "464");
    if (cardModalCount) cardModalCount.textContent = (cardCurrent + 1) + " / " + cardTriggers.length;
    if (cardModalOriginal) cardModalOriginal.setAttribute("href", img.getAttribute("src"));
  }

  function getCardFocusable() {
    return Array.prototype.slice.call(
      cardModal.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
    ).filter(function (el) {
      return !el.disabled && el.offsetParent !== null;
    });
  }

  function openCardModal(index, trigger) {
    if (!cardModal || !cardModalImg) return;
    cardLastFocus = trigger || document.activeElement;
    renderCard(index);
    cardModal.hidden = false;
    document.documentElement.classList.add("modal-open");
    var focusTarget = cardModal.querySelector(".modal-close");
    if (focusTarget) focusTarget.focus();
  }

  function closeCardModal() {
    if (!cardModal || cardModal.hidden) return;
    cardModal.hidden = true;
    document.documentElement.classList.remove("modal-open");
    if (cardLastFocus && typeof cardLastFocus.focus === "function") cardLastFocus.focus();
  }

  if (cardModal && cardModalImg) {
    cardTriggers.forEach(function (btn, i) {
      btn.addEventListener("click", function () {
        openCardModal(i, btn);
      });
    });

    cardModal.querySelectorAll("[data-card-close]").forEach(function (el) {
      el.addEventListener("click", closeCardModal);
    });
    var cardPrev = cardModal.querySelector("[data-card-prev]");
    var cardNext = cardModal.querySelector("[data-card-next]");
    if (cardPrev) cardPrev.addEventListener("click", function () { renderCard(cardCurrent - 1); });
    if (cardNext) cardNext.addEventListener("click", function () { renderCard(cardCurrent + 1); });

    document.addEventListener("keydown", function (e) {
      if (cardModal.hidden) return;
      if (e.key === "Escape") {
        e.preventDefault();
        closeCardModal();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        renderCard(cardCurrent - 1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        renderCard(cardCurrent + 1);
      } else if (e.key === "Tab") {
        var focusable = getCardFocusable();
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
  }

  /* ---------- 4c. Exam hall lightbox (실제 고사장 현장) ---------- */
  var examModal = document.getElementById("examModal");
  var examModalImg = document.getElementById("examModalImg");
  var examModalTitle = document.getElementById("examModalTitle");
  var examModalCaption = document.getElementById("examModalCaption");
  var examModalCount = document.getElementById("examModalCount");
  var examModalOriginal = document.getElementById("examModalOriginal");
  var examTriggers = Array.prototype.slice.call(document.querySelectorAll("[data-exam]"));
  var examVisible = [];
  var examCurrent = 0;
  var examLastFocus = null;

  function getVisibleExam() {
    return examTriggers.filter(function (btn) {
      var panel = btn.closest ? btn.closest("[data-exam-panel]") : null;
      return !panel || !panel.hidden;
    });
  }

  function renderExam(index) {
    examVisible = getVisibleExam();
    if (!examVisible.length) return;
    examCurrent = ((index % examVisible.length) + examVisible.length) % examVisible.length;
    var btn = examVisible[examCurrent];
    var img = btn.querySelector("img");
    if (!img) return;
    examModalTitle.textContent = btn.getAttribute("data-title") || img.alt || "";
    examModalCaption.textContent = btn.getAttribute("data-caption") || "";
    examModalImg.setAttribute("src", img.getAttribute("src"));
    examModalImg.setAttribute("alt", img.alt || "");
    examModalImg.setAttribute("width", img.getAttribute("width") || "1920");
    examModalImg.setAttribute("height", img.getAttribute("height") || "1080");
    if (examModalCount) examModalCount.textContent = (examCurrent + 1) + " / " + examVisible.length;
    if (examModalOriginal) examModalOriginal.setAttribute("href", img.getAttribute("src"));
  }

  function getExamFocusable() {
    return Array.prototype.slice.call(
      examModal.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
    ).filter(function (el) {
      return !el.disabled && el.offsetParent !== null;
    });
  }

  function openExamModal(index, trigger) {
    if (!examModal || !examModalImg) return;
    examLastFocus = trigger || document.activeElement;
    renderExam(index);
    examModal.hidden = false;
    document.documentElement.classList.add("modal-open");
    var focusTarget = examModal.querySelector(".modal-close");
    if (focusTarget) focusTarget.focus();
  }

  function closeExamModal() {
    if (!examModal || examModal.hidden) return;
    examModal.hidden = true;
    document.documentElement.classList.remove("modal-open");
    if (examLastFocus && typeof examLastFocus.focus === "function") examLastFocus.focus();
  }

  if (examModal && examModalImg) {
    examTriggers.forEach(function (btn) {
      btn.addEventListener("click", function () {
        examVisible = getVisibleExam();
        openExamModal(examVisible.indexOf(btn), btn);
      });
    });

    examModal.querySelectorAll("[data-exam-close]").forEach(function (el) {
      el.addEventListener("click", closeExamModal);
    });
    var examPrev = examModal.querySelector("[data-exam-prev]");
    var examNext = examModal.querySelector("[data-exam-next]");
    if (examPrev) examPrev.addEventListener("click", function () { renderExam(examCurrent - 1); });
    if (examNext) examNext.addEventListener("click", function () { renderExam(examCurrent + 1); });

    document.addEventListener("keydown", function (e) {
      if (examModal.hidden) return;
      if (e.key === "Escape") {
        e.preventDefault();
        closeExamModal();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        renderExam(examCurrent - 1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        renderExam(examCurrent + 1);
      } else if (e.key === "Tab") {
        var focusable = getExamFocusable();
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
  }

  /* ---------- 4d. Exam hall tabs (현재 보이는 탭 사진 기준) ---------- */
  var examTabs = Array.prototype.slice.call(document.querySelectorAll("[data-exam-tab]"));
  var examPanels = Array.prototype.slice.call(document.querySelectorAll("[data-exam-panel]"));

  function selectExamTab(tab, moveFocus) {
    if (!tab) return;
    var key = tab.getAttribute("data-exam-tab");
    examTabs.forEach(function (t) {
      var on = t === tab;
      t.classList.toggle("is-active", on);
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.setAttribute("tabindex", on ? "0" : "-1");
      if (on && moveFocus) t.focus();
    });
    examPanels.forEach(function (panel) {
      var on = panel.getAttribute("data-exam-panel") === key;
      panel.hidden = !on;
      panel.classList.toggle("is-active", on);
    });
  }

  if (examTabs.length && examPanels.length) {
    examTabs.forEach(function (tab, i) {
      tab.addEventListener("click", function () { selectExamTab(tab, false); });
      tab.addEventListener("keydown", function (e) {
        var next = null;
        if (e.key === "ArrowRight" || e.key === "ArrowDown") next = examTabs[(i + 1) % examTabs.length];
        else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = examTabs[(i - 1 + examTabs.length) % examTabs.length];
        else if (e.key === "Home") next = examTabs[0];
        else if (e.key === "End") next = examTabs[examTabs.length - 1];
        if (next) { e.preventDefault(); selectExamTab(next, true); }
      });
    });
  }

  /* ---------- 5. Footer year ---------- */
  var yearEl = document.getElementById("year");
  if (yearEl) {
    var y = new Date().getFullYear();
    if (y >= 2026) yearEl.textContent = String(y);
  }

  /* ---------- 6. 문자 상담신청 (sms:) ---------- */
  var SMS_NUMBER = "01063252769";
  var SMS_BODY = [
    "토셀홈페이지 바로신청건",
    "존함:",
    "휴대폰번호: 010",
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
    // Android: sms:번호?body=... / iOS: sms:번호&body=... (본문은 encodeURIComponent 로 인코딩)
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
      // 마우스·트랙패드가 있는 PC에서만 보조 모달을 띄운다. 터치 기기는 무조건 문자 앱 바로 실행.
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
      if (smsCopyBtn) smsCopyBtn.classList.remove("is-copied");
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
            smsCopyBtn.classList.add("is-copied");
            setSmsStatus("신청 양식이 복사됐어요. 문자 앱에 붙여넣어 보내주세요.", "is-ok");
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

  /* ---------- 7. TOSEL 브랜드 공식 CM송 플레이어 ---------- */
  var cmPlayer = document.getElementById("cmPlayer");
  var cmAudio = document.getElementById("cmAudio");
  if (cmPlayer && cmAudio) {
    var cmPlayBtn = document.getElementById("cmPlayBtn");
    var cmProgress = document.getElementById("cmProgress");
    var cmBar = document.getElementById("cmBar");
    var cmFill = document.getElementById("cmFill");
    var cmKnob = document.getElementById("cmKnob");
    var cmCur = document.getElementById("cmCur");
    var cmDur = document.getElementById("cmDur");
    var cmMuteBtn = document.getElementById("cmMuteBtn");
    var cmLyricsBtn = document.getElementById("cmLyricsBtn");
    var cmLyricsLabel = document.getElementById("cmLyricsLabel");
    var cmLyrics = document.getElementById("cmLyrics");
    var cmStatus = document.getElementById("cmStatus");
    var CM_DURATION_FALLBACK = 76;
    var cmDragging = false;
    var hasAutoStarted = false;

    function cmPad(n) { return (n < 10 ? "0" : "") + n; }
    function cmFmt(sec) {
      sec = Math.max(0, Math.floor(sec));
      return Math.floor(sec / 60) + ":" + cmPad(sec % 60);
    }
    function cmDuration() {
      var d = cmAudio.duration;
      return (isFinite(d) && d > 0) ? d : 0;
    }
    function cmTotalSeconds() {
      var d = cmDuration();
      return d ? Math.round(d) : CM_DURATION_FALLBACK;
    }
    function cmSetStatus(text) {
      if (cmStatus) cmStatus.textContent = text || "";
    }
    function cmSetPlayingUI(playing) {
      cmPlayer.setAttribute("data-state", playing ? "playing" : "paused");
      if (cmPlayBtn) {
        cmPlayBtn.setAttribute("aria-label", playing ? "TOSEL 브랜드 공식 CM송 일시정지" : "TOSEL 브랜드 공식 CM송 재생");
      }
    }
    function cmRender() {
      var d = cmDuration();
      var cur = cmAudio.currentTime || 0;
      var total = cmTotalSeconds();
      var pct = d ? Math.min(100, Math.max(0, (cur / d) * 100)) : 0;
      var shownCur = (d && cur >= d - 0.05) ? total : Math.floor(cur);
      if (cmFill) cmFill.style.width = pct + "%";
      if (cmKnob) cmKnob.style.left = pct + "%";
      if (cmCur) cmCur.textContent = cmFmt(shownCur);
      if (cmDur) cmDur.textContent = cmFmt(total);
      if (cmProgress) {
        cmProgress.setAttribute("aria-valuemax", String(total));
        cmProgress.setAttribute("aria-valuenow", String(Math.min(total, Math.round(cur))));
        cmProgress.setAttribute("aria-valuetext", cmFmt(shownCur) + " / " + cmFmt(total));
      }
    }
    function cmStartPlay(auto) {
      var p;
      try { p = cmAudio.play(); } catch (err) { p = null; }
      if (p && typeof p.catch === "function") {
        p.catch(function () {
          cmSetPlayingUI(false);
          if (auto) {
            // 브라우저가 이 제스처를 허용하지 않으면 다음 제스처에서 다시 시도할 수 있게 되돌린다
            if (cmAudio.paused) hasAutoStarted = false;
          } else {
            cmSetStatus("재생을 시작하지 못했어요. 재생 버튼을 한 번 더 눌러 주세요.");
          }
        });
      }
    }

    cmAudio.addEventListener("loadedmetadata", cmRender);
    cmAudio.addEventListener("durationchange", cmRender);
    cmAudio.addEventListener("timeupdate", function () { if (!cmDragging) cmRender(); });
    cmAudio.addEventListener("play", function () { cmSetStatus(""); cmSetPlayingUI(true); });
    cmAudio.addEventListener("pause", function () { if (!cmAudio.ended) cmSetPlayingUI(false); });
    cmAudio.addEventListener("ended", function () { cmSetPlayingUI(false); cmRender(); });
    cmAudio.addEventListener("error", function () { cmSetStatus("음원을 불러오지 못했어요. 잠시 후 다시 시도해 주세요."); });
    cmAudio.addEventListener("volumechange", function () {
      var muted = cmAudio.muted || cmAudio.volume === 0;
      cmPlayer.classList.toggle("is-muted", muted);
      if (cmMuteBtn) {
        cmMuteBtn.setAttribute("aria-label", muted ? "소리 켜기" : "음소거");
        cmMuteBtn.setAttribute("aria-pressed", muted ? "true" : "false");
      }
    });

    /* 재생 / 일시정지 */
    if (cmPlayBtn) {
      cmPlayBtn.addEventListener("click", function () {
        hasAutoStarted = true;
        if (cmAudio.paused) {
          if (cmAudio.ended) {
            try { cmAudio.currentTime = 0; } catch (err) {}
          }
          cmStartPlay(false);
        } else {
          cmAudio.pause();
        }
      });
    }

    /* 진행 바: 클릭 · 터치 드래그 탐색 + 키보드 ←/→/Home/End */
    function cmSeekByClientX(clientX) {
      var d = cmDuration();
      var bar = cmBar || cmProgress;
      if (!d || !bar) return;
      var rect = bar.getBoundingClientRect();
      if (!rect.width) return;
      var ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      try { cmAudio.currentTime = ratio * d; } catch (err) {}
      cmRender();
    }
    if (cmProgress && cmBar) {
      cmProgress.addEventListener("pointerdown", function (e) {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        hasAutoStarted = true;
        cmDragging = true;
        cmPlayer.classList.add("is-seeking");
        if (cmProgress.setPointerCapture) {
          try { cmProgress.setPointerCapture(e.pointerId); } catch (err) {}
        }
        cmSeekByClientX(e.clientX);
        e.preventDefault();
      });
      cmProgress.addEventListener("pointermove", function (e) {
        if (!cmDragging) return;
        cmSeekByClientX(e.clientX);
      });
      var cmEndSeek = function (e) {
        if (!cmDragging) return;
        cmDragging = false;
        cmPlayer.classList.remove("is-seeking");
        if (e && e.pointerId !== undefined && cmProgress.releasePointerCapture) {
          try { cmProgress.releasePointerCapture(e.pointerId); } catch (err) {}
        }
        cmRender();
      };
      cmProgress.addEventListener("pointerup", cmEndSeek);
      cmProgress.addEventListener("pointercancel", cmEndSeek);
      cmProgress.addEventListener("keydown", function (e) {
        var d = cmDuration();
        if (!d) return;
        var next = null;
        if (e.key === "ArrowRight" || e.key === "ArrowUp") next = cmAudio.currentTime + 5;
        else if (e.key === "ArrowLeft" || e.key === "ArrowDown") next = cmAudio.currentTime - 5;
        else if (e.key === "Home") next = 0;
        else if (e.key === "End") next = d;
        if (next === null) return;
        e.preventDefault();
        hasAutoStarted = true;
        try { cmAudio.currentTime = Math.min(d, Math.max(0, next)); } catch (err) {}
        cmRender();
      });
    }

    /* 음소거 토글 */
    if (cmMuteBtn) {
      cmMuteBtn.addEventListener("click", function () {
        hasAutoStarted = true;
        cmAudio.muted = !cmAudio.muted;
      });
    }

    /* 가사 보기 접기/펼치기 */
    if (cmLyricsBtn && cmLyrics) {
      cmLyricsBtn.addEventListener("click", function () {
        hasAutoStarted = true;
        var next = cmLyricsBtn.getAttribute("aria-expanded") !== "true";
        cmLyricsBtn.setAttribute("aria-expanded", next ? "true" : "false");
        cmLyrics.hidden = !next;
        if (cmLyricsLabel) cmLyricsLabel.textContent = next ? "가사 접기" : "가사 보기";
        cmPlayer.classList.toggle("is-lyrics-open", next);
      });
    }

    /* 첫 터치·클릭·키 입력 1회에 자동 재생 (브라우저 자동재생 정책상 실제 제스처에서만 허용) */
    function cmOnFirstGesture(e) {
      if (hasAutoStarted) return;
      var t = e.target;
      if (t && t.closest) {
        // 플레이어 컨트롤은 자체 토글에 맡기고 첫 제스처를 소비한다
        if (t.closest(".cm-player")) { hasAutoStarted = true; return; }
        // 전화·문자 링크는 기기 앱을 여는 동작이 우선이므로 자동 재생하지 않는다
        if (t.closest('a[href^="tel:"], a[href^="sms:"], a[href^="mailto:"]')) { hasAutoStarted = true; return; }
      }
      hasAutoStarted = true;
      if (!cmAudio.paused) return;
      if (cmAudio.ended) {
        try { cmAudio.currentTime = 0; } catch (err) {}
      }
      cmStartPlay(true);
    }
    document.addEventListener("pointerdown", cmOnFirstGesture, { passive: true });
    document.addEventListener("click", cmOnFirstGesture, { passive: true });
    document.addEventListener("keydown", cmOnFirstGesture, { passive: true });

    cmSetPlayingUI(false);
    cmRender();
  }
})();
