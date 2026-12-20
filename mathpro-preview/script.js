/* 매쓰프로(MathPro) 강남송파지사 — script.js */
(function () {
  "use strict";

  document.documentElement.classList.add("js");

  /* ---------- 1. Header: scrolled state ---------- */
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

  /* ---------- 8. MathPro 브랜드 CM송 플레이어 ---------- */
  var cmPlayer = document.getElementById("cmPlayer");
  var cmAudio = document.getElementById("cmAudio");
  if (cmPlayer && cmAudio) {
    var cmPlayBtn = document.getElementById("cmPlayBtn");
    var cmSeek = document.getElementById("cmSeek");
    var cmCurrent = document.getElementById("cmCurrent");
    var cmDuration = document.getElementById("cmDuration");
    var cmMuteBtn = document.getElementById("cmMuteBtn");
    var cmLyricsBtn = document.getElementById("cmLyricsBtn");
    var cmLyricsLabel = document.getElementById("cmLyricsLabel");
    var cmLyrics = document.getElementById("cmLyrics");
    var cmHint = document.getElementById("cmHint");
    var cmHasAutoStarted = false;
    var cmSeeking = false;

    function cmFmt(sec, round) {
      if (!isFinite(sec) || sec < 0) sec = 0;
      var s = round ? Math.round(sec) : Math.floor(sec);
      var m = Math.floor(s / 60);
      s = s % 60;
      return m + ":" + (s < 10 ? "0" : "") + s;
    }

    function cmHideHint() {
      if (cmHint && !cmHint.hidden) cmHint.hidden = true;
    }

    function cmSyncPlayState() {
      var playing = !cmAudio.paused && !cmAudio.ended;
      cmPlayer.classList.toggle("is-playing", playing);
      if (cmPlayBtn) {
        cmPlayBtn.setAttribute("aria-pressed", playing ? "true" : "false");
        cmPlayBtn.setAttribute("aria-label", playing ? "MathPro 브랜드 공식 CM송 일시정지" : "MathPro 브랜드 공식 CM송 재생");
      }
    }

    function cmSyncProgress() {
      var d = cmAudio.duration;
      var cur = cmAudio.currentTime || 0;
      if (cmCurrent) cmCurrent.textContent = cmFmt(cur, false);
      if (!cmSeek || !isFinite(d) || d <= 0) return;
      if (!cmSeeking) cmSeek.value = String(cur);
      var shown = cmSeeking ? (parseFloat(cmSeek.value) || 0) : cur;
      var pct = Math.max(0, Math.min(100, (shown / d) * 100));
      cmSeek.style.setProperty("--cm-progress", pct.toFixed(2) + "%");
      cmSeek.setAttribute("aria-valuetext", cmFmt(shown, false) + " / " + cmFmt(d, true));
    }

    function cmSyncDuration() {
      var d = cmAudio.duration;
      if (!isFinite(d) || d <= 0) return;
      if (cmSeek) {
        cmSeek.max = String(d);
        cmSeek.step = "0.01";
      }
      if (cmDuration) cmDuration.textContent = cmFmt(d, true);
      cmSyncProgress();
    }

    function cmPlay() {
      if (cmAudio.ended) cmAudio.currentTime = 0;
      var p = null;
      try { p = cmAudio.play(); } catch (err) { p = null; }
      if (p && typeof p.catch === "function") p.catch(function () {});
    }

    function cmToggle() {
      if (cmAudio.paused || cmAudio.ended) cmPlay();
      else cmAudio.pause();
    }

    if (cmPlayBtn) {
      cmPlayBtn.addEventListener("click", function () {
        cmHasAutoStarted = true;
        cmHideHint();
        cmToggle();
      });
    }

    cmAudio.addEventListener("loadedmetadata", cmSyncDuration);
    cmAudio.addEventListener("durationchange", cmSyncDuration);
    cmAudio.addEventListener("timeupdate", cmSyncProgress);
    cmAudio.addEventListener("seeked", cmSyncProgress);
    cmAudio.addEventListener("play", function () {
      cmHasAutoStarted = true;
      cmHideHint();
      cmSyncPlayState();
    });
    cmAudio.addEventListener("playing", cmSyncPlayState);
    cmAudio.addEventListener("pause", cmSyncPlayState);
    cmAudio.addEventListener("ended", function () {
      cmAudio.currentTime = 0;
      cmSyncPlayState();
      cmSyncProgress();
    });
    cmAudio.addEventListener("error", cmSyncPlayState);

    if (cmSeek) {
      cmSeek.addEventListener("input", function () {
        var v = parseFloat(cmSeek.value);
        if (!isFinite(v)) return;
        cmSeeking = true;
        var d = cmAudio.duration;
        if (isFinite(d) && d > 0 && cmAudio.readyState >= 1) {
          try { cmAudio.currentTime = v; } catch (err) { /* 무시 */ }
          var pct = Math.max(0, Math.min(100, (v / d) * 100));
          cmSeek.style.setProperty("--cm-progress", pct.toFixed(2) + "%");
        }
        if (cmCurrent) cmCurrent.textContent = cmFmt(v, false);
        cmSeek.setAttribute("aria-valuetext", cmFmt(v, false));
      });
      var cmSeekEnd = function () {
        cmSeeking = false;
        cmSyncProgress();
      };
      cmSeek.addEventListener("change", cmSeekEnd);
      cmSeek.addEventListener("pointerup", cmSeekEnd);
      cmSeek.addEventListener("touchend", cmSeekEnd);
      cmSeek.addEventListener("keyup", cmSeekEnd);
    }

    function cmSyncMute() {
      if (!cmMuteBtn) return;
      var muted = !!cmAudio.muted;
      cmMuteBtn.classList.toggle("is-muted", muted);
      cmMuteBtn.setAttribute("aria-pressed", muted ? "true" : "false");
      cmMuteBtn.setAttribute("aria-label", muted ? "음소거 해제" : "음소거");
      cmMuteBtn.setAttribute("title", muted ? "음소거 해제" : "음소거");
    }
    if (cmMuteBtn) {
      cmMuteBtn.addEventListener("click", function () {
        cmAudio.muted = !cmAudio.muted;
        cmSyncMute();
      });
    }
    cmAudio.addEventListener("volumechange", cmSyncMute);
    cmSyncMute();

    if (cmLyricsBtn && cmLyrics) {
      cmLyricsBtn.addEventListener("click", function () {
        var next = cmLyricsBtn.getAttribute("aria-expanded") !== "true";
        cmLyricsBtn.setAttribute("aria-expanded", next ? "true" : "false");
        cmLyrics.hidden = !next;
        if (cmLyricsLabel) cmLyricsLabel.textContent = next ? "가사 접기" : "가사 보기";
      });
      cmLyrics.hidden = true;
      cmLyricsBtn.setAttribute("aria-expanded", "false");
    }

    /* 첫 터치 자동 시작 — 화면의 첫 포인터·클릭·키 입력에서 단 1회만 시도 */
    function cmAutoStart(e) {
      if (cmHasAutoStarted) return;
      var target = e.target;
      if (target && typeof target.closest === "function") {
        var inPlayer = target.closest("#cmPlayer");
        if (inPlayer) {
          // 재생 버튼은 버튼 자체가 재생/일시정지를 토글 → 여기서 소비해 이후 강제 재생 방지
          if (target.closest("#cmPlayBtn")) {
            cmHasAutoStarted = true;
            cmHideHint();
          }
          // 그 밖의 플레이어 컨트롤(진행 바·음소거·가사)은 각자 동작만 수행
          return;
        }
        // 문자·전화 링크는 외부 앱으로 바로 이동하므로 자동 재생을 겹치지 않게 한다
        if (target.closest('a[href^="sms:"], a[href^="tel:"]')) {
          cmHasAutoStarted = true;
          cmHideHint();
          return;
        }
      }
      cmHasAutoStarted = true;
      cmHideHint();
      if (!cmAudio.paused) return;
      var p = null;
      try { p = cmAudio.play(); } catch (err) { p = null; }
      if (p && typeof p.catch === "function") {
        p.catch(function (err) {
          // 첫 이벤트를 사용자 제스처로 인정하지 않은 브라우저에서는 다음 이벤트(click 등)에서 한 번 더 시도
          if (err && err.name === "NotAllowedError" && cmAudio.paused) cmHasAutoStarted = false;
        });
      }
    }
    document.addEventListener("pointerdown", cmAutoStart, true);
    document.addEventListener("click", cmAutoStart, true);
    document.addEventListener("keydown", cmAutoStart, true);

    // 초기 표시 동기화
    cmSyncPlayState();
    cmSyncDuration();
  }
})();
