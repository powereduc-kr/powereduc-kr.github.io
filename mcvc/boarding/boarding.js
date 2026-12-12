/* =========================================================
   MCVC 가상 보딩패스 — 발급 · 미리보기 · 캔버스 저장
   ========================================================= */
(function () {
  'use strict';

  var PASS_URL = 'https://powereduc-kr.github.io/mcvc/boarding/';
  var DEFAULT_MSG = '미래의 의료 리더를 꿈꾸며, 워싱턴 D.C.로 떠납니다.';
  var NAME_HINT = '이름을 입력하세요';

  var el = {
    form: document.getElementById('bpForm'),
    nameIn: document.getElementById('bpNameInput'),
    schoolIn: document.getElementById('bpSchoolInput'),
    msgIn: document.getElementById('bpMsgInput'),
    msgCount: document.getElementById('bpMsgCount'),
    seasons: document.querySelectorAll('input[name="season"]'),
    issue: document.getElementById('bpIssue'),
    ticket: document.getElementById('bpTicket'),
    nameOut: document.getElementById('bpNameOut'),
    seasonOut: document.getElementById('bpSeasonOut'),
    schoolOut: document.getElementById('bpSchoolOut'),
    noOut: document.getElementById('bpNoOut'),
    barcode: document.getElementById('bpBarcode'),
    msgOut: document.getElementById('bpMsgOut'),
    save: document.getElementById('bpSave'),
    talk: document.getElementById('bpTalk'),
    reset: document.getElementById('bpReset'),
    toast: document.getElementById('bpToast'),
    status: document.getElementById('bpStatus')
  };

  if (!el.form || !el.ticket) return;

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var toastTimer = null;

  /* ---------------------------------------------------------
     값 읽기
     --------------------------------------------------------- */
  function seasonValue() {
    for (var i = 0; i < el.seasons.length; i++) {
      if (el.seasons[i].checked) return el.seasons[i].value;
    }
    return '2027 여름방학';
  }

  function readState() {
    var name = (el.nameIn && el.nameIn.value ? el.nameIn.value : '').replace(/\s+/g, ' ').trim();
    var school = (el.schoolIn && el.schoolIn.value ? el.schoolIn.value : '').replace(/\s+/g, ' ').trim();
    var msg = (el.msgIn && el.msgIn.value ? el.msgIn.value : '').replace(/\s+/g, ' ').trim();
    return {
      name: name,
      season: seasonValue(),
      school: school,
      message: msg || DEFAULT_MSG,
      hasMessage: !!msg
    };
  }

  /* ---------------------------------------------------------
     번호 · 바코드 (같은 입력이면 같은 번호)
     --------------------------------------------------------- */
  function hash32(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
    }
    return h >>> 0;
  }

  function passNumber(st) {
    var seed = hash32((st.name || 'MCVC') + '|' + st.season);
    return ('00' + (seed % 360 + 1)).slice(-3);
  }

  function barPattern(st) {
    var s = hash32((st.name || 'MCVC') + '#' + (st.season || '')) || 1;
    function rnd() {
      s ^= s << 13; s >>>= 0;
      s ^= s >>> 17;
      s ^= s << 5; s >>>= 0;
      return s / 4294967296;
    }
    var bars = [];
    for (var i = 0; i < 26; i++) {
      bars.push({ w: 1 + Math.floor(rnd() * 2.6), g: 1 + Math.floor(rnd() * 1.8) });
    }
    return bars;
  }

  function renderBarcode(st) {
    if (!el.barcode) return;
    var bars = barPattern(st);
    var total = 0;
    for (var i = 0; i < bars.length; i++) total += bars[i].w + bars[i].g;
    total -= bars[bars.length - 1].g;

    var frag = document.createDocumentFragment();
    for (var j = 0; j < bars.length; j++) {
      var bar = document.createElement('i');
      bar.style.width = (bars[j].w / total * 100) + '%';
      if (j < bars.length - 1) bar.style.marginRight = (bars[j].g / total * 100) + '%';
      frag.appendChild(bar);
    }
    el.barcode.textContent = '';
    el.barcode.appendChild(frag);
  }

  /* ---------------------------------------------------------
     화면 갱신
     --------------------------------------------------------- */
  function update() {
    var st = readState();

    if (el.nameOut) {
      el.nameOut.textContent = st.name || NAME_HINT;
      el.nameOut.classList.toggle('is-empty', !st.name);
    }
    if (el.seasonOut) el.seasonOut.textContent = st.season;
    if (el.schoolOut) {
      el.schoolOut.textContent = st.school;
      el.schoolOut.hidden = !st.school;
    }
    if (el.noOut) el.noOut.textContent = passNumber(st);
    if (el.msgOut) {
      el.msgOut.textContent = st.message;
      el.msgOut.classList.toggle('is-empty', !st.hasMessage);
    }
    if (el.msgCount) el.msgCount.textContent = String((el.msgIn.value || '').length);
    renderBarcode(st);
    return st;
  }

  function announce(text) {
    if (el.status) el.status.textContent = text;
  }

  function toast(text) {
    if (!el.toast) return;
    el.toast.textContent = text;
    el.toast.classList.add('is-on');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.toast.classList.remove('is-on'); }, 3200);
  }

  function scrollToTicket() {
    try {
      el.ticket.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
    } catch (e) {
      el.ticket.scrollIntoView();
    }
  }

  function markIssued() {
    el.ticket.classList.remove('is-issued');
    void el.ticket.offsetWidth;
    el.ticket.classList.add('is-issued');
    setTimeout(function () { el.ticket.classList.remove('is-issued'); }, 1400);
  }

  /* ---------------------------------------------------------
     클립보드
     --------------------------------------------------------- */
  function summaryText(st, no) {
    return '[MCVC 가상 보딩패스]\n'
      + '탑승객: ' + (st.name || '이름 미입력') + '\n'
      + '희망 시즌: ' + st.season + (st.school ? ' / ' + st.school : '') + '\n'
      + '보딩패스 번호: ' + no + '\n'
      + '한마디: ' + st.message + '\n\n'
      + '발급 페이지: ' + PASS_URL;
  }

  function copyText(text, done) {
    function legacy() {
      var ok = false;
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-1000px';
        document.body.appendChild(ta);
        ta.select();
        ta.setSelectionRange(0, text.length);
        ok = document.execCommand('copy');
        ta.remove();
      } catch (e) { ok = false; }
      done(ok);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, legacy);
    } else {
      legacy();
    }
  }

  /* ---------------------------------------------------------
     캔버스 렌더링
     --------------------------------------------------------- */
  var FONT_SERIF = '"Noto Serif KR", "Nanum Myeongjo", "Apple SD Gothic Neo", serif';
  var FONT_SANS = '"Noto Sans KR", "Pretendard", "Apple SD Gothic Neo", sans-serif';
  var FONT_EN = '"Cormorant Garamond", "Noto Serif KR", Georgia, serif';

  var COL = {
    gold: '#D6B36A',
    goldLight: '#E7CF9C',
    goldDeep: '#B98F45',
    ivory: '#FAF8F3',
    paper: '#FBF7EE',
    ink: '#0E223D',
    navy: '#081426',
    muted: '#948D7C',
    em: '#7C7666',
    outside: '#F3EEE4',
    bar: '#0B1B31'
  };

  function roundRect(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(x, y, w, h, rr);
      return;
    }
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.arcTo(x + w, y, x + w, y + rr, rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
    ctx.lineTo(x + rr, y + h);
    ctx.arcTo(x, y + h, x, y + h - rr, rr);
    ctx.lineTo(x, y + rr);
    ctx.arcTo(x, y, x + rr, y, rr);
    ctx.closePath();
  }

  function font(weight, size, family) {
    return weight + ' ' + size + 'px ' + family;
  }

  function measureSpaced(ctx, text, sp) {
    var w = 0;
    for (var i = 0; i < text.length; i++) {
      w += ctx.measureText(text.charAt(i)).width;
      if (i < text.length - 1) w += sp;
    }
    return w;
  }

  function drawSpaced(ctx, text, x, y, sp, align) {
    var w = measureSpaced(ctx, text, sp);
    var cx = align === 'right' ? x - w : x;
    for (var i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      ctx.fillText(ch, cx, y);
      cx += ctx.measureText(ch).width + sp;
    }
    return w;
  }

  function wrapLines(ctx, text, maxW, maxLines) {
    var lines = [];
    var line = '';
    var paragraphs = text.split('\n');
    for (var p = 0; p < paragraphs.length; p++) {
      var chars = paragraphs[p].split('');
      for (var i = 0; i < chars.length; i++) {
        var test = line + chars[i];
        if (ctx.measureText(test).width > maxW && line) {
          lines.push(line);
          line = chars[i] === ' ' ? '' : chars[i];
          if (lines.length === maxLines) break;
        } else {
          line = test;
        }
      }
      if (lines.length === maxLines) break;
      line += ' ';
    }
    if (lines.length < maxLines && line.trim()) lines.push(line.trim());
    if (lines.length === maxLines) {
      // 넘치는 글자는 말줄임으로 마무리
      var joined = lines.join(' ');
      if (joined.length < text.replace(/\s+/g, ' ').trim().length) {
        var last = lines[maxLines - 1];
        while (last.length > 1 && ctx.measureText(last + '…').width > maxW) last = last.slice(0, -1);
        lines[maxLines - 1] = last + '…';
      }
    }
    return lines;
  }

  function fitFont(ctx, text, maxW, startSize, minSize, weight, family) {
    var size = startSize;
    while (size > minSize) {
      ctx.font = font(weight, size, family);
      if (ctx.measureText(text).width <= maxW) break;
      size -= 2;
    }
    return size;
  }

  function drawPlane(ctx, cx, cy, size) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.PI / 2);
    ctx.scale(size / 24, size / 24);
    ctx.translate(-12, -12);
    ctx.beginPath();
    ctx.moveTo(21, 16);
    ctx.lineTo(21, 14);
    ctx.lineTo(13, 9);
    ctx.lineTo(13, 3.5);
    ctx.bezierCurveTo(13, 2.67, 12.33, 2, 11.5, 2);
    ctx.bezierCurveTo(10.67, 2, 10, 2.67, 10, 3.5);
    ctx.lineTo(10, 9);
    ctx.lineTo(2, 14);
    ctx.lineTo(2, 16);
    ctx.lineTo(10, 13.5);
    ctx.lineTo(10, 19);
    ctx.lineTo(8, 20.5);
    ctx.lineTo(8, 22);
    ctx.lineTo(11.5, 21);
    ctx.lineTo(15, 22);
    ctx.lineTo(15, 20.5);
    ctx.lineTo(13, 19);
    ctx.lineTo(13, 13.5);
    ctx.closePath();
    ctx.fillStyle = COL.gold;
    ctx.fill();
    ctx.restore();
  }

  function drawTicket(st, no) {
    var cv = document.createElement('canvas');
    var W = 1120;
    var PAD = 20;
    var TW = W - PAD * 2;

    var topH = 336;
    var padX = 56;
    var bx = PAD + padX;
    var bw = TW - padX * 2;

    // 세로 길이 먼저 계산
    var bodyY = PAD + topH;
    var cy = bodyY + 54;
    var rowH = 106;
    var nameLabelY = cy + rowH;
    var nameY = nameLabelY + 66;
    var seasonLabelY = nameY + 84;
    var seasonValY = seasonLabelY + 42;
    var schoolY = seasonValY + 40;
    var seasonBlockH = st.school ? 128 : 88;
    var journeyLabelY = seasonLabelY + seasonBlockH;
    var journeyValY = journeyLabelY + 42;
    var orgLabelY = journeyValY + 82;
    var orgValY = orgLabelY + 42;
    var bodyH = (orgValY + 34) - bodyY;
    var tearH = 56;
    var tearY = bodyY + bodyH + tearH / 2;
    var stubY = bodyY + bodyH + tearH;
    var stubH = 186;
    var ticketH = topH + bodyH + tearH + stubH;
    var ticketBottom = PAD + ticketH;

    // 비전 한마디 카드
    var msgW = TW;
    var msgPadX = 40;
    var msgY = ticketBottom + 26;

    var msgCtx = cv.getContext('2d');
    msgCtx.font = font(500, 34, FONT_SERIF);
    var msgLines = wrapLines(msgCtx, st.message, msgW - msgPadX * 2 - 12, 4);
    var msgH = 30 + 26 + 16 + msgLines.length * 52 + 26;
    var footY = msgY + msgH + 44;
    var H = footY + 30;

    cv.width = W;
    cv.height = H;
    var ctx = cv.getContext('2d');

    // 배경
    ctx.fillStyle = COL.outside;
    ctx.fillRect(0, 0, W, H);

    // 티켓 그림자
    ctx.save();
    ctx.shadowColor = 'rgba(8,20,38,.22)';
    ctx.shadowBlur = 54;
    ctx.shadowOffsetY = 22;
    ctx.fillStyle = COL.paper;
    roundRect(ctx, PAD, PAD, TW, ticketH, 32);
    ctx.fill();
    ctx.restore();

    // 티켓 내용 (둥근 모서리로 클립)
    ctx.save();
    roundRect(ctx, PAD, PAD, TW, ticketH, 32);
    ctx.clip();

    ctx.fillStyle = COL.paper;
    ctx.fillRect(PAD, PAD, TW, ticketH);

    // 상단 네이비
    var g = ctx.createLinearGradient(PAD, PAD, PAD + TW * 0.6, PAD + topH);
    g.addColorStop(0, '#0E2444');
    g.addColorStop(0.5, '#0A1B33');
    g.addColorStop(1, '#061223');
    ctx.fillStyle = g;
    ctx.fillRect(PAD, PAD, TW, topH);

    var rg = ctx.createRadialGradient(PAD + TW * 0.88, PAD - 30, 10, PAD + TW * 0.88, PAD - 30, TW * 0.72);
    rg.addColorStop(0, 'rgba(214,179,106,.26)');
    rg.addColorStop(1, 'rgba(214,179,106,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(PAD, PAD, TW, topH);

    // 상단 머리글
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = 'rgba(250,248,243,.78)';
    ctx.font = font(500, 26, FONT_SANS);
    drawSpaced(ctx, 'MCVC 의료계 비전 투어', bx, PAD + 62, 2.2, 'left');

    ctx.fillStyle = COL.gold;
    ctx.font = font(700, 26, FONT_SANS);
    drawSpaced(ctx, '보딩패스', PAD + TW - padX, PAD + 62, 5, 'right');

    // 공항 코드
    var codeY = PAD + 236;
    ctx.fillStyle = COL.ivory;
    ctx.font = font(500, 108, FONT_EN);
    ctx.fillText('ICN', bx, codeY);
    ctx.font = font(400, 26, FONT_SANS);
    ctx.fillStyle = 'rgba(250,248,243,.66)';
    ctx.fillText('인천국제공항', bx + 4, codeY + 44);

    ctx.textAlign = 'right';
    ctx.fillStyle = COL.gold;
    ctx.font = font(500, 108, FONT_EN);
    ctx.fillText('IAD', PAD + TW - padX, codeY);
    ctx.font = font(400, 26, FONT_SANS);
    ctx.fillStyle = 'rgba(250,248,243,.66)';
    ctx.fillText('워싱턴 D.C.', PAD + TW - padX - 2, codeY + 44);
    ctx.textAlign = 'left';

    drawPlane(ctx, PAD + TW / 2, PAD + 202, 62);

    // 본문
    ctx.fillStyle = COL.muted;
    ctx.font = font(500, 25, FONT_SANS);
    ctx.fillText('편명', bx, cy);
    ctx.fillStyle = COL.ink;
    ctx.font = font(600, 36, FONT_SANS);
    ctx.fillText('MCVC 2027', bx, cy + 46);

    ctx.fillStyle = COL.muted;
    ctx.font = font(500, 25, FONT_SANS);
    ctx.fillText('목적지', bx + bw / 2 + 12, cy);
    ctx.fillStyle = COL.ink;
    ctx.font = font(600, 36, FONT_SANS);
    var destW = ctx.measureText('워싱턴 D.C.').width;
    ctx.fillText('워싱턴 D.C.', bx + bw / 2 + 12, cy + 46);
    ctx.fillStyle = COL.em;
    ctx.font = font(400, 28, FONT_SANS);
    ctx.fillText('(13개 기관)', bx + bw / 2 + 12 + destW + 10, cy + 46);

    // 탑승객
    ctx.fillStyle = COL.muted;
    ctx.font = font(500, 25, FONT_SANS);
    ctx.fillText('탑승객', bx, nameLabelY);

    var nameText = st.name || NAME_HINT;
    var nameSize = fitFont(ctx, nameText, bw, 66, 34, 600, FONT_SERIF);
    ctx.font = font(600, nameSize, FONT_SERIF);
    ctx.fillStyle = st.name ? COL.navy : '#B9B19E';
    ctx.fillText(nameText, bx, nameY);

    // 희망 시즌
    ctx.fillStyle = COL.muted;
    ctx.font = font(500, 25, FONT_SANS);
    ctx.fillText('희망 시즌', bx, seasonLabelY);
    ctx.fillStyle = COL.ink;
    ctx.font = font(600, 36, FONT_SANS);
    ctx.fillText(st.season, bx, seasonValY);
    if (st.school) {
      ctx.fillStyle = COL.em;
      ctx.font = font(400, 28, FONT_SANS);
      ctx.fillText(st.school, bx, schoolY);
    }

    // 여정
    ctx.fillStyle = COL.muted;
    ctx.font = font(500, 25, FONT_SANS);
    ctx.fillText('여정', bx, journeyLabelY);
    ctx.fillStyle = COL.ink;
    ctx.font = font(500, 31, FONT_SANS);
    ctx.fillText('워싱턴 D.C.에서 시작되는 10일간의 변화', bx, journeyValY);

    // 주관 · 상담
    ctx.fillStyle = COL.muted;
    ctx.font = font(500, 25, FONT_SANS);
    ctx.fillText('주관 · 상담', bx, orgLabelY);
    ctx.fillStyle = COL.ink;
    ctx.font = font(500, 31, FONT_SANS);
    var orgW = ctx.measureText('파워교육컨설팅').width;
    ctx.fillText('파워교육컨설팅', bx, orgValY);
    ctx.fillStyle = COL.em;
    ctx.font = font(400, 27, FONT_SANS);
    ctx.fillText('20명 이상 확정 출발', bx + orgW + 14, orgValY);

    // 절취선 + 펀칭
    ctx.strokeStyle = 'rgba(186,156,96,.8)';
    ctx.lineWidth = 3;
    ctx.setLineDash([16, 16]);
    ctx.beginPath();
    ctx.moveTo(bx, tearY);
    ctx.lineTo(PAD + TW - padX, tearY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = COL.outside;
    ctx.beginPath();
    ctx.arc(PAD, tearY, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(PAD + TW, tearY, 28, 0, Math.PI * 2);
    ctx.fill();

    // 스텁
    ctx.fillStyle = COL.muted;
    ctx.font = font(500, 25, FONT_SANS);
    ctx.fillText('보딩패스 번호', bx, stubY + 52);
    ctx.fillStyle = COL.navy;
    ctx.font = font(500, 116, FONT_SERIF);
    ctx.fillText(no, bx, stubY + 168);

    // 바코드
    var bars = barPattern(st);
    var totalU = 0;
    for (var i = 0; i < bars.length; i++) totalU += bars[i].w + bars[i].g;
    totalU -= bars[bars.length - 1].g;
    var barW = 420;
    var unit = barW / totalU;
    var barH = 130;
    var barX = PAD + TW - padX - barW;
    var barY = stubY + 40;
    ctx.fillStyle = COL.bar;
    var cx2 = barX;
    for (var j = 0; j < bars.length; j++) {
      var wpx = bars[j].w * unit;
      ctx.fillRect(cx2, barY, Math.max(wpx, 1.2), barH);
      cx2 += wpx + bars[j].g * unit;
    }

    ctx.restore(); // 클립 해제

    // 비전 한마디 카드
    ctx.save();
    ctx.shadowColor = 'rgba(8,20,38,.14)';
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(PAD, msgY, msgW, msgH);
    ctx.restore();

    ctx.fillStyle = COL.gold;
    ctx.fillRect(PAD, msgY, 8, msgH);

    ctx.strokeStyle = 'rgba(8,20,38,.10)';
    ctx.lineWidth = 1;
    ctx.strokeRect(PAD + 0.5, msgY + 0.5, msgW - 1, msgH - 1);

    ctx.fillStyle = '#A9803A';
    ctx.font = font(600, 25, FONT_SANS);
    drawSpaced(ctx, '나의 의료계 비전 한마디', PAD + msgPadX + 6, msgY + 44, 1.4, 'left');

    ctx.fillStyle = '#16243A';
    ctx.font = font(500, 34, FONT_SERIF);
    for (var k = 0; k < msgLines.length; k++) {
      ctx.fillText(msgLines[k], PAD + msgPadX + 6, msgY + 96 + k * 52);
    }

    // 하단 안내
    ctx.fillStyle = 'rgba(146,141,124,.95)';
    ctx.font = font(400, 24, FONT_SANS);
    ctx.textAlign = 'center';
    ctx.fillText('MCVC 2027 · ICN → IAD   |   powereduc-kr.github.io/mcvc/boarding', W / 2, footY);
    ctx.textAlign = 'left';

    return cv;
  }

  /* ---------------------------------------------------------
     저장
     --------------------------------------------------------- */
  function safeFileName(name) {
    return (name || 'MCVC').replace(/[\\/:*?"<>|]/g, '').replace(/\s+/g, '_').slice(0, 20);
  }

  function saveImage() {
    var st = update();
    if (!st.name) {
      if (el.nameIn) {
        el.nameIn.classList.add('is-error');
        el.nameIn.focus();
      }
      toast('탑승객 이름을 먼저 입력해 주세요.');
      announce('탑승객 이름을 먼저 입력해 주세요.');
      return;
    }
    if (el.nameIn) el.nameIn.classList.remove('is-error');

    var no = passNumber(st);
    var cv;
    try {
      cv = drawTicket(st, no);
    } catch (e) {
      toast('이미지를 만들지 못했어요. 화면을 캡처해 주세요.');
      return;
    }

    function finish(blob) {
      if (!blob) {
        toast('이미지를 만들지 못했어요. 화면을 캡처해 주세요.');
        return;
      }
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'MCVC_보딩패스_' + safeFileName(st.name) + '.png';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () {
        URL.revokeObjectURL(url);
        a.remove();
      }, 2000);
      toast('보딩패스 이미지를 저장했어요. 가족·친구에게 보내 보세요!');
      announce('보딩패스 이미지를 저장했습니다.');
    }

    try {
      cv.toBlob(finish, 'image/png');
    } catch (e) {
      try {
        var data = cv.toDataURL('image/png');
        var link = document.createElement('a');
        link.href = data;
        link.download = 'MCVC_보딩패스_' + safeFileName(st.name) + '.png';
        document.body.appendChild(link);
        link.click();
        link.remove();
        toast('보딩패스 이미지를 저장했어요.');
      } catch (e2) {
        toast('이미지를 저장할 수 없어요. 화면을 캡처해 주세요.');
      }
    }
  }

  /* ---------------------------------------------------------
     이벤트
     --------------------------------------------------------- */
  el.form.addEventListener('submit', function (e) {
    e.preventDefault();
    var st = update();
    if (!st.name) {
      if (el.nameIn) {
        el.nameIn.classList.add('is-error');
        el.nameIn.focus();
      }
      toast('탑승객 이름을 입력하면 보딩패스가 완성됩니다.');
      return;
    }
    if (el.nameIn) el.nameIn.classList.remove('is-error');
    markIssued();
    scrollToTicket();
    toast(st.name + ' 님의 보딩패스가 발급되었습니다 ✈');
    announce(st.name + ' 님의 보딩패스가 발급되었습니다.');
  });

  ['input', 'change'].forEach(function (evt) {
    el.form.addEventListener(evt, function (e) {
      if (e.target === el.nameIn && el.nameIn.value.trim()) el.nameIn.classList.remove('is-error');
      update();
    });
  });

  if (el.msgIn) {
    el.msgIn.addEventListener('input', function () {
      if (el.msgCount) el.msgCount.textContent = String(el.msgIn.value.length);
    });
  }

  if (el.save) el.save.addEventListener('click', saveImage);

  if (el.talk) {
    el.talk.addEventListener('click', function () {
      var st = update();
      if (!st.name) {
        toast('이름을 입력하면 발급 정보가 함께 복사됩니다.');
      }
      copyText(summaryText(st, passNumber(st)), function (ok) {
        if (ok) {
          toast('발급 정보를 복사했어요. 톡톡 상담창에 붙여넣어 주세요.');
        } else if (st.name) {
          toast('복사는 막혔지만 상담창은 열립니다. 이름만 알려 주세요.');
        }
      });
    });
  }

  if (el.reset) {
    el.reset.addEventListener('click', function () {
      if (el.nameIn) { el.nameIn.value = ''; el.nameIn.classList.remove('is-error'); }
      if (el.schoolIn) el.schoolIn.value = '';
      if (el.msgIn) el.msgIn.value = '';
      for (var i = 0; i < el.seasons.length; i++) {
        el.seasons[i].checked = i === 0;
      }
      update();
      el.form.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      setTimeout(function () { if (el.nameIn) el.nameIn.focus({ preventScroll: true }); }, reduceMotion ? 0 : 400);
      toast('입력한 내용을 지웠습니다. 처음부터 다시 만들어 보세요.');
    });
  }

  // 폰트 준비 후 첫 렌더 (캔버스 글꼴 깨짐 방지)
  if (document.fonts && document.fonts.load) {
    document.fonts.load('600 66px "Noto Serif KR"');
    document.fonts.load('500 36px "Noto Sans KR"');
  }

  update();
})();
