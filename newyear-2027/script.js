/* 파워교육컨설팅 김미경 · 2026→2027 송구영신 카드 */
(function () {
  'use strict';

  var CARD_URL = 'https://powereduc-kr.github.io/newyear-2027/';

  var body = document.body;
  var cover = document.getElementById('cover');
  var cardView = document.getElementById('cardView');
  var openBtn = document.getElementById('openBtn');
  var envelope = document.getElementById('envelope');
  var foldBtn = document.getElementById('foldBtn');
  var saveBtn = document.getElementById('saveBtn');
  var copyBtn = document.getElementById('copyBtn');
  var toast = document.getElementById('toast');
  var paperTitle = document.getElementById('paperTitle');
  var saveSheet = document.getElementById('saveSheet');
  var sheetImg = document.getElementById('sheetImg');
  var sheetOpen = document.getElementById('sheetOpen');
  var sheetClose = document.getElementById('sheetClose');

  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var isOpen = false;
  var isOpening = false;
  var openTimer = 0;

  /* ═══════════ 카드 열기 · 다시 접기 ═══════════ */
  function openCard() {
    if (isOpen || isOpening) return;
    isOpening = true;
    body.classList.add('is-opening');
    openBtn.setAttribute('aria-expanded', 'true');
    var delay = reduceMotion ? 30 : 700;
    openTimer = window.setTimeout(function () {
      isOpening = false;
      isOpen = true;
      body.classList.remove('is-opening');
      body.classList.add('is-open');
      cover.setAttribute('aria-hidden', 'true');
      cardView.setAttribute('aria-hidden', 'false');
      cardView.scrollTop = 0;
      paperTitle.setAttribute('tabindex', '-1');
      try { paperTitle.focus({ preventScroll: true }); } catch (e) { paperTitle.focus(); }
    }, delay);
  }

  function foldCard() {
    window.clearTimeout(openTimer);
    isOpening = false;
    isOpen = false;
    body.classList.remove('is-opening');
    body.classList.remove('is-open');
    cover.removeAttribute('aria-hidden');
    cardView.setAttribute('aria-hidden', 'true');
    openBtn.setAttribute('aria-expanded', 'false');
    cardView.scrollTop = 0;
  }

  openBtn.addEventListener('click', openCard);
  envelope.addEventListener('click', openCard);
  envelope.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openCard(); }
  });
  foldBtn.addEventListener('click', foldCard);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (!saveSheet.hidden) { closeSheet(); return; }
      if (isOpen) foldCard();
    }
  });

  /* ═══════════ 토스트 ═══════════ */
  var toastTimer = 0;
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { toast.classList.remove('show'); }, 2800);
  }

  /* ═══════════ 링크 복사 ═══════════ */
  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.left = '0';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, text.length);
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  function copyLink() {
    function done(ok) {
      if (ok) showToast('링크를 복사했어요. 카톡에 붙여넣어 보내 보세요.');
      else showToast('복사가 어려우면 주소창의 링크를 길게 눌러 복사해 주세요.');
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(CARD_URL).then(function () { done(true); }, function () { done(legacyCopy(CARD_URL)); });
    } else {
      done(legacyCopy(CARD_URL));
    }
  }
  copyBtn.addEventListener('click', copyLink);

  /* ═══════════ 금빛·아이보리 별빛 가루 ═══════════ */
  (function starlight() {
    var cvs = document.getElementById('starlight');
    if (!cvs || !cvs.getContext) return;
    var ctx = cvs.getContext('2d');
    var W = 0, H = 0, DPR = 1, motes = [], raf = 0;
    var COLORS = ['255,244,204', '242,223,160', '234,211,140', '255,249,232'];

    function rand(a, b) { return a + Math.random() * (b - a); }

    function makeMote(initial) {
      var depth = Math.random();                       // 0(먼 빛) ~ 1(가까운 빛)
      var r = 0.6 + depth * 1.9 + (Math.random() < 0.07 ? 1.0 : 0);
      return {
        x: Math.random() * W,
        y: initial ? Math.random() * H : -12,
        r: r,
        vy: 0.10 + depth * 0.42 + r * 0.08,
        vx: rand(-0.14, 0.14),
        sway: rand(0.12, 0.42),
        phase: Math.random() * Math.PI * 2,
        alpha: 0.28 + depth * 0.5,
        tw: rand(0.5, 1.5),
        twPhase: Math.random() * Math.PI * 2,
        color: COLORS[Math.floor(Math.random() * COLORS.length)]
      };
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < motes.length; i++) {
        var m = motes[i];
        m.phase += 0.01 * m.tw;
        m.twPhase += 0.02 * m.tw;
        m.y += m.vy;
        m.x += m.vx + Math.sin(m.phase) * m.sway * 0.34;
        if (m.y > H + 12) { m.y = -12; m.x = Math.random() * W; }
        if (m.x < -14) m.x = W + 12; else if (m.x > W + 14) m.x = -14;
        var twinkle = 0.7 + 0.3 * Math.sin(m.twPhase);
        ctx.globalAlpha = m.alpha * twinkle;
        ctx.fillStyle = 'rgb(' + m.color + ')';
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
        if (m.r > 2.2) {
          ctx.globalAlpha = m.alpha * twinkle * 0.22;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r * 2.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }

    function loop() {
      draw();
      raf = window.requestAnimationFrame(loop);
    }

    function resize() {
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      cvs.width = Math.round(W * DPR);
      cvs.height = Math.round(H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      var n = Math.max(36, Math.min(100, Math.round((W * H) / 14000)));
      motes = [];
      for (var i = 0; i < n; i++) motes.push(makeMote(true));
      draw();
    }

    function start() {
      if (reduceMotion) { draw(); return; }
      if (!raf) raf = window.requestAnimationFrame(loop);
    }
    function stop() {
      if (raf) { window.cancelAnimationFrame(raf); raf = 0; }
    }

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop(); else start();
    });

    var rz = 0;
    window.addEventListener('resize', function () {
      window.clearTimeout(rz);
      rz = window.setTimeout(function () { resize(); if (reduceMotion) draw(); }, 150);
    });

    resize();
    start();
  })();

  /* ═══════════ 카드 PNG 저장 ═══════════ */
  var CARD_W = 1080;
  var CARD_H = 1350;
  var CARD_FILENAME = '파워교육컨설팅_송구영신카드_2027.png';
  var lastBlobUrl = null;
  var saving = false;

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      var im = new Image();
      im.onload = function () { resolve(im); };
      im.onerror = function () { reject(new Error('이미지를 불러오지 못했습니다: ' + src)); };
      im.src = src;
    });
  }

  function drawCoverImage(ctx, img, dx, dy, dw, dh, fy) {
    var iw = img.naturalWidth || img.width;
    var ih = img.naturalHeight || img.height;
    var ir = iw / ih;
    var dr = dw / dh;
    var sw, sh, sx, sy;
    if (ir > dr) { sh = ih; sw = sh * dr; sx = (iw - sw) / 2; sy = 0; }
    else { sw = iw; sh = sw / dr; sx = 0; sy = (ih - sh) * (fy == null ? 0.5 : fy); }
    ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function setFont(ctx, style, weight, size, family) {
    ctx.font = (style ? style + ' ' : '') + weight + ' ' + size + 'px ' + family;
  }

  function fitFont(ctx, text, style, weight, size, family, maxW) {
    var s = size;
    while (s > 12) {
      setFont(ctx, style, weight, s, family);
      if (ctx.measureText(text).width <= maxW) break;
      s -= 2;
    }
    return s;
  }

  /* 자간을 직접 조절해 가운데(또는 지정 기준) 정렬로 그린다 */
  function spacedText(ctx, text, x, y, spacing, align) {
    var chars = Array.from(text);
    var widths = [];
    var total = 0;
    for (var i = 0; i < chars.length; i++) {
      var w = ctx.measureText(chars[i]).width;
      widths.push(w);
      total += w;
    }
    total += spacing * Math.max(0, chars.length - 1);
    var cx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
    var prevAlign = ctx.textAlign;
    ctx.textAlign = 'left';
    for (var j = 0; j < chars.length; j++) {
      ctx.fillText(chars[j], cx, y);
      cx += widths[j] + spacing;
    }
    ctx.textAlign = prevAlign;
    return total;
  }

  function drawSparkle(ctx, cx, cy, r, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(r * 0.2, -r * 0.2, r, 0);
    ctx.quadraticCurveTo(r * 0.2, r * 0.2, 0, r);
    ctx.quadraticCurveTo(-r * 0.2, r * 0.2, -r, 0);
    ctx.quadraticCurveTo(-r * 0.2, -r * 0.2, 0, -r);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function buildCardCanvas() {
    var fontLoads = [];
    try {
      fontLoads = [
        document.fonts.load('400 34px "Noto Serif KR"', '한 해의 감사를 모아 새해 인사를 전합니다 2026년 한 해 늘 곁에서 응원해 주시고'),
        document.fonts.load('600 52px "Noto Serif KR"', '한 해의 감사를 모아 새해 인사를 전합니다 파워교육컨설팅 김미경 드림'),
        document.fonts.load('400 136px "Great Vibes"', 'Happy New Year'),
        document.fonts.load('italic 600 40px "Cormorant Garamond"', 'FAREWELL 2026 · WELCOME 2027'),
        document.fonts.load('600 23px "Cormorant Garamond"', 'POWER EDUC CONSULTING'),
        document.fonts.load('500 27px "Cormorant Garamond"', '2026. 12. 31')
      ];
    } catch (e) { /* Font Loading API 미지원 시 시스템 글꼴로 대체 */ }

    var ready = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
    return Promise.all([ready.catch(function () {}), Promise.all(fontLoads.map(function (p) { return p.catch(function () {}); }))])
      .then(function () {
        return Promise.all([loadImage('og-newyear.jpg'), loadImage('pec-symbol.png')]);
      })
      .then(function (imgs) {
        var bg = imgs[0], sym = imgs[1];
        var cv = document.createElement('canvas');
        cv.width = CARD_W;
        cv.height = CARD_H;
        var ctx = cv.getContext('2d');
        if (!ctx) throw new Error('캔버스를 만들 수 없습니다.');

        ctx.textBaseline = 'alphabetic';
        ctx.textAlign = 'center';

        /* 1) 네이비 바탕 */
        ctx.fillStyle = '#0B1830';
        ctx.fillRect(0, 0, CARD_W, CARD_H);

        /* 2) 상단 일러스트(1200×630 → 1080×567, 원본 비율 유지) */
        var IH = Math.round(CARD_W * 630 / 1200);
        drawCoverImage(ctx, bg, 0, 0, CARD_W, IH, 0.5);

        var g = ctx.createLinearGradient(0, 0, 0, IH);
        g.addColorStop(0, 'rgba(6,14,30,.48)');
        g.addColorStop(0.34, 'rgba(6,14,30,.04)');
        g.addColorStop(0.78, 'rgba(11,24,48,.3)');
        g.addColorStop(1, 'rgba(11,24,48,1)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, CARD_W, IH);

        g = ctx.createLinearGradient(0, 0, CARD_W, 0);
        g.addColorStop(0, 'rgba(5,12,26,.5)');
        g.addColorStop(0.16, 'rgba(5,12,26,0)');
        g.addColorStop(0.84, 'rgba(5,12,26,0)');
        g.addColorStop(1, 'rgba(5,12,26,.5)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, CARD_W, IH);

        /* 3) 일러스트 → 네이비 편지지로 자연스럽게 이어지는 페이드 */
        g = ctx.createLinearGradient(0, IH - 170, 0, IH + 230);
        g.addColorStop(0, 'rgba(11,24,48,0)');
        g.addColorStop(0.5, 'rgba(11,24,48,.74)');
        g.addColorStop(1, 'rgba(11,24,48,1)');
        ctx.fillStyle = g;
        ctx.fillRect(0, IH - 170, CARD_W, 400);

        /* 4) 제목 뒤 은은한 골드 빛 */
        g = ctx.createRadialGradient(CARD_W / 2, 770, 20, CARD_W / 2, 770, 520);
        g.addColorStop(0, 'rgba(212,175,55,.17)');
        g.addColorStop(0.55, 'rgba(212,175,55,.05)');
        g.addColorStop(1, 'rgba(212,175,55,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 380, CARD_W, 970);

        /* 5) 골드 이중 테두리 + 모서리 다이아몬드 */
        function goldStroke() {
          var lg = ctx.createLinearGradient(0, 40, CARD_W, CARD_H - 40);
          lg.addColorStop(0, '#F6E7B4');
          lg.addColorStop(0.3, '#D4AF37');
          lg.addColorStop(0.55, '#F2DFA0');
          lg.addColorStop(0.8, '#C39A2E');
          lg.addColorStop(1, '#EAD38C');
          return lg;
        }
        ctx.save();
        ctx.strokeStyle = goldStroke();
        ctx.lineWidth = 3.5;
        roundRectPath(ctx, 40, 40, CARD_W - 80, CARD_H - 80, 18);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(242,223,160,.5)';
        ctx.lineWidth = 1.2;
        roundRectPath(ctx, 56, 56, CARD_W - 112, CARD_H - 112, 10);
        ctx.stroke();

        function diamond(x, y, s) {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(Math.PI / 4);
          ctx.fillStyle = '#E6C868';
          ctx.fillRect(-s / 2, -s / 2, s, s);
          ctx.restore();
        }
        diamond(56, 56, 9);
        diamond(CARD_W - 56, 56, 9);
        diamond(56, CARD_H - 56, 9);
        diamond(CARD_W - 56, CARD_H - 56, 9);
        ctx.restore();

        /* 6) 상단 브랜드 엠블럼 */
        var bcy = 116;
        ctx.save();
        ctx.beginPath();
        ctx.arc(CARD_W / 2, bcy, 45, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(8,18,38,.74)';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = goldStroke();
        ctx.stroke();
        var symW = 52;
        var symH = symW * ((sym.naturalHeight || sym.height) / (sym.naturalWidth || sym.width));
        ctx.drawImage(sym, CARD_W / 2 - symW / 2, bcy - symH / 2, symW, symH);
        ctx.restore();

        setFont(ctx, '', 600, 23, '"Cormorant Garamond", Georgia, serif');
        ctx.fillStyle = '#EFDDA2';
        spacedText(ctx, 'POWER EDUC CONSULTING', CARD_W / 2, 197, 7.5, 'center');

        /* 7) Happy New Year (골드 그라데이션) */
        var titleSize = fitFont(ctx, 'Happy New Year', '', 400, 136, '"Great Vibes", cursive', 900);
        var goldText = ctx.createLinearGradient(0, 560, 0, 720);
        goldText.addColorStop(0, '#FFF4CC');
        goldText.addColorStop(0.35, '#F2DFA0');
        goldText.addColorStop(0.68, '#D9B44A');
        goldText.addColorStop(1, '#B8912B');
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,.55)';
        ctx.shadowBlur = 22;
        ctx.shadowOffsetY = 4;
        ctx.fillStyle = goldText;
        setFont(ctx, '', 400, titleSize, '"Great Vibes", cursive');
        ctx.fillText('Happy New Year', CARD_W / 2, 688);
        ctx.restore();

        /* 8) FAREWELL 2026 · WELCOME 2027 */
        var subSize = fitFont(ctx, 'FAREWELL 2026 · WELCOME 2027', 'italic', 600, 38, '"Cormorant Garamond", Georgia, serif', 880);
        setFont(ctx, 'italic', 600, subSize, '"Cormorant Garamond", Georgia, serif');
        ctx.fillStyle = '#EAD79A';
        spacedText(ctx, 'FAREWELL 2026 · WELCOME 2027', CARD_W / 2, 768, 4.5, 'center');

        /* 9) 구분선 + 별 */
        ctx.save();
        ctx.strokeStyle = 'rgba(212,175,55,.62)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(CARD_W / 2 - 160, 808);
        ctx.lineTo(CARD_W / 2 - 24, 808);
        ctx.moveTo(CARD_W / 2 + 24, 808);
        ctx.lineTo(CARD_W / 2 + 160, 808);
        ctx.stroke();
        drawSparkle(ctx, CARD_W / 2, 808, 11, '#EAD38C');
        drawSparkle(ctx, CARD_W / 2 - 196, 808, 5, 'rgba(234,211,140,.8)');
        drawSparkle(ctx, CARD_W / 2 + 196, 808, 5, 'rgba(234,211,140,.8)');
        ctx.restore();

        /* 10) 한글 제목 */
        var paperTitleText = '한 해의 감사를 모아 새해 인사를 전합니다';
        var koTitleSize = fitFont(ctx, paperTitleText, '', 600, 52, '"Noto Serif KR", "Apple SD Gothic Neo", serif', 900);
        setFont(ctx, '', 600, koTitleSize, '"Noto Serif KR", "Apple SD Gothic Neo", serif');
        ctx.fillStyle = '#F8F1DE';
        ctx.fillText(paperTitleText, CARD_W / 2, 884);

        /* 11) 인사말 */
        var lines = [
          '2026년 한 해, 늘 곁에서 응원해 주시고 함께해 주셔서',
          '진심으로 감사합니다. 학원과 아이들의 성장을 위해 애써 오신',
          '원장님, 학부모님, 소중한 인연들께 감사한 마음을 전하며,',
          '다가오는 2027년에는 웃음과 건강, 좋은 일만 가득하시길 바랍니다.'
        ];
        var bodySize = 34;
        for (var k = 0; k < lines.length; k++) {
          setFont(ctx, '', 400, bodySize, '"Noto Serif KR", "Apple SD Gothic Neo", serif');
          while (bodySize > 16 && ctx.measureText(lines[k]).width > 896) {
            bodySize -= 1;
            setFont(ctx, '', 400, bodySize, '"Noto Serif KR", "Apple SD Gothic Neo", serif');
          }
        }
        setFont(ctx, '', 400, bodySize, '"Noto Serif KR", "Apple SD Gothic Neo", serif');
        var y = 944;
        ctx.fillStyle = 'rgba(252,249,242,.9)';
        for (var i = 0; i < lines.length; i++) {
          ctx.fillText(lines[i], CARD_W / 2, y);
          y += 56;
        }

        /* 12) 서명 */
        ctx.save();
        ctx.strokeStyle = 'rgba(212,175,55,.6)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(CARD_W / 2 - 28, 1154);
        ctx.lineTo(CARD_W / 2 + 28, 1154);
        ctx.stroke();
        ctx.restore();

        setFont(ctx, '', 600, 38, '"Noto Serif KR", "Apple SD Gothic Neo", serif');
        ctx.fillStyle = '#F0DDA0';
        ctx.fillText('파워교육컨설팅 김미경 드림', CARD_W / 2, 1214);

        setFont(ctx, '', 500, 27, '"Cormorant Garamond", Georgia, serif');
        ctx.fillStyle = 'rgba(234,215,154,.78)';
        spacedText(ctx, '2026. 12. 31', CARD_W / 2, 1264, 4, 'center');

        return cv;
      });
  }

  function canvasToBlob(cv) {
    return new Promise(function (resolve) {
      if (cv.toBlob) {
        cv.toBlob(function (b) { resolve(b); }, 'image/png');
      } else {
        try {
          var data = cv.toDataURL('image/png');
          var bin = atob(data.split(',')[1]);
          var arr = new Uint8Array(bin.length);
          for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
          resolve(new Blob([arr], { type: 'image/png' }));
        } catch (e) { resolve(null); }
      }
    });
  }

  function isWebView() {
    var ua = navigator.userAgent || '';
    if (/KAKAOTALK|NAVER\(inapp|DaumApps|Instagram|FBAN|FBAV|Line\/|EveryTime/i.test(ua)) return true;
    if (/Android/.test(ua) && /; wv\)/.test(ua)) return true;
    if (/iPhone|iPad|iPod/.test(ua) && !/Safari/.test(ua)) return true;
    return false;
  }

  function keepBlobUrl(blob) {
    if (lastBlobUrl) {
      try { URL.revokeObjectURL(lastBlobUrl); } catch (e) {}
    }
    lastBlobUrl = URL.createObjectURL(blob);
    return lastBlobUrl;
  }

  function openSaveSheet(blob) {
    var url = keepBlobUrl(blob);
    sheetImg.src = url;
    sheetOpen.href = url;
    sheetOpen.setAttribute('download', CARD_FILENAME);
    saveSheet.hidden = false;
    document.body.classList.add('sheet-open');
  }

  function closeSheet() {
    saveSheet.hidden = true;
    document.body.classList.remove('sheet-open');
  }
  sheetClose.addEventListener('click', closeSheet);
  saveSheet.addEventListener('click', function (e) { if (e.target === saveSheet) closeSheet(); });

  saveBtn.addEventListener('click', function () {
    if (saving) return;
    saving = true;
    var label = saveBtn.querySelector('span');
    var original = label ? label.textContent : '';
    if (label) label.textContent = '카드 만드는 중…';
    saveBtn.disabled = true;

    buildCardCanvas()
      .then(function (cv) {
        return canvasToBlob(cv).then(function (blob) {
          if (!blob) throw new Error('이미지를 만들지 못했습니다.');
          var url = keepBlobUrl(blob);
          var webview = isWebView();

          if (!webview) {
            try {
              var a = document.createElement('a');
              a.href = url;
              a.download = CARD_FILENAME;
              a.rel = 'noopener';
              document.body.appendChild(a);
              a.click();
              document.body.removeChild(a);
              showToast('카드 이미지를 저장했어요. ‘다운로드’ 폴더에서 확인해 보세요.');
            } catch (err) {
              openSaveSheet(blob);
            }
          } else {
            /* 카톡·인앱 웹뷰 등에서는 다운로드가 막히는 경우가 많아 안내 시트를 띄운다 */
            window.setTimeout(function () { openSaveSheet(blob); }, 300);
          }
        });
      })
      .catch(function (err) {
        if (window.console && console.error) console.error(err);
        showToast('이미지 저장에 실패했어요. 잠시 후 다시 시도해 주세요.');
      })
      .then(function () {
        saving = false;
        saveBtn.disabled = false;
        if (label) label.textContent = original || 'PNG 저장';
      });
  });

  /* ═══════════ 배경음악 · 밝은 팝 보컬 송구영신 곡 ═══════════ */
  (function bgm() {
    var audio = document.getElementById('bgMusic');
    var toggle = document.getElementById('bgmToggle');
    if (!audio || !toggle) return;

    var VOLUME = 0.65;
    var userMuted = false;   /* 사용자가 직접 음소거(일시정지) → 이후 터치로 강제 재생하지 않음 */
    var armed = false;
    var GESTURES = ['pointerdown', 'touchstart', 'click', 'keydown'];

    audio.volume = VOLUME;
    audio.loop = true;

    function setState(state) {
      var playing = state === 'playing';
      toggle.setAttribute('data-state', state);
      toggle.setAttribute('aria-pressed', playing ? 'true' : 'false');
      toggle.setAttribute('aria-label', playing ? '배경음악 일시정지' : '배경음악 재생');
    }

    function attemptPlay() {
      if (userMuted) return Promise.resolve(false);
      var p;
      try { p = audio.play(); } catch (e) { p = null; }
      if (p && typeof p.then === 'function') {
        return p.then(function () { return true; }, function () { return false; });
      }
      return Promise.resolve(!audio.paused);
    }

    function startPlayback() {
      attemptPlay().then(function (ok) {
        if (ok) {
          setState('playing');
          disarm();
        } else if (!userMuted) {
          setState('blocked');
        }
      });
    }

    /* 자동재생이 막힌 환경: 화면 어디든 첫 터치·클릭·키 입력 시 즉시 재생 */
    function onGesture(e) {
      if (userMuted) return;
      var t = e && e.target;
      if (t && t.closest && t.closest('#bgmToggle')) return; /* 토글 자체 클릭은 토글 핸들러가 처리 */
      if (!audio.paused) { disarm(); return; }
      startPlayback();
    }
    function arm() {
      if (armed) return;
      armed = true;
      for (var i = 0; i < GESTURES.length; i++) document.addEventListener(GESTURES[i], onGesture, true);
    }
    function disarm() {
      if (!armed) return;
      armed = false;
      for (var j = 0; j < GESTURES.length; j++) document.removeEventListener(GESTURES[j], onGesture, true);
    }

    toggle.addEventListener('click', function (e) {
      e.stopPropagation();
      if (userMuted) {
        userMuted = false;
        startPlayback();
      } else if (audio.paused) {
        startPlayback();
      } else {
        userMuted = true;
        audio.pause();
        setState('muted');
      }
    });

    audio.addEventListener('playing', function () {
      if (!userMuted) setState('playing');
    });
    audio.addEventListener('pause', function () {
      if (userMuted) setState('muted');
    });

    /* 1) 페이지 로드 즉시 자동재생 시도(허용 환경: 데스크톱·재방문 → 0클릭 재생)
       2) 차단되면 안내 배지 표시와 함께 첫 터치 대기 */
    setState('blocked');
    arm();
    startPlayback();
  })();
})();
