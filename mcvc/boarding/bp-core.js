/* =========================================================
   MCVC 가상 보딩패스 — 공용 코어
   · 화면 티켓 실시간 갱신 · 바코드 · PNG 저장 · 클립보드
   · /mcvc/boarding/ 페이지와 /mcvc/ 원클릭 모달이 함께 쓴다.
   사용: PECBoardingPass.init(document, { demo: true })
         PECBoardingPass.init(모달 본문 엘리먼트, { demo: true })
   ========================================================= */
(function () {
  'use strict';

  var PASS_URL = 'https://powereduc-kr.github.io/mcvc/boarding/';
  var DEFAULT_NAME = 'FUTURE MD';
  var DEFAULT_SEASON = '2027 여름방학';
  var DEFAULT_MSG = '미래의 의료 리더를 꿈꾸며, 워싱턴 D.C.로 떠납니다.';
  var NAME_HINT = '이름을 입력하세요';

  var FONT_SERIF = '"Noto Serif KR", "Nanum Myeongjo", "Apple SD Gothic Neo", serif';
  var FONT_SANS = '"Noto Sans KR", "Pretendard", "Apple SD Gothic Neo", sans-serif';
  var FONT_EN = '"Cormorant Garamond", "Noto Serif KR", Georgia, serif';

  /* ---------------------------------------------------------
     표시 문구 — 페이지가 opts.strings 로 다른 언어를 넘길 수 있다.
     (기본값은 한국어 /mcvc/)
     --------------------------------------------------------- */
  var BASE_STR = {
    airline: 'MCVC 의료계 비전 투어',
    pass: '보딩패스',
    fromCity: '인천국제공항',
    toCity: '워싱턴 D.C.',
    flight: '편명',
    dest: '목적지',
    destNote: '(13개 기관)',
    passenger: '탑승객',
    season: '희망 시즌',
    journey: '여정',
    journeyText: '워싱턴 D.C.에서 시작되는 10일간의 변화',
    org: '주관 · 상담',
    orgName: '파워교육컨설팅',
    orgNote: '20명 이상 확정 출발',
    passNo: '보딩패스 번호',
    msg: '나의 의료계 비전 한마디',
    footer: 'MCVC 2027 · ICN → IAD   |   powereduc-kr.github.io/mcvc/boarding',
    nameHint: '이름을 입력하세요',
    defaultMsg: '미래의 의료 리더를 꿈꾸며, 워싱턴 D.C.로 떠납니다.',
    defaultSeason: '2027 여름방학',
    fontSerif: FONT_SERIF,
    fontSans: FONT_SANS,
    fontEn: FONT_EN,
    rtl: false,
    filePrefix: 'MCVC_보딩패스_',
    summaryTitle: '[MCVC 가상 보딩패스]',
    summaryPassenger: '탑승객',
    summarySeason: '희망 시즌',
    summaryNo: '보딩패스 번호',
    summaryMsg: '한마디',
    summaryUrl: '발급 페이지',
    summaryNoName: '이름 미입력',
    tNeedName: '탑승객 이름을 먼저 입력해 주세요.',
    tImgFail: '이미지를 만들지 못했어요. 화면을 캡처해 주세요.',
    tSaved: '보딩패스 이미지를 저장했어요. 가족·친구에게 보내 보세요!',
    aSaved: '보딩패스 이미지를 저장했습니다.',
    tSavedShort: '보딩패스 이미지를 저장했어요.',
    tCantSave: '이미지를 저장할 수 없어요. 화면을 캡처해 주세요.',
    tEnterName: '탑승객 이름을 입력하면 보딩패스가 완성됩니다.',
    tIssuedPre: '',
    tIssuedPost: ' 님의 보딩패스가 발급되었습니다 ✈',
    aIssuedPre: '',
    aIssuedPost: ' 님의 보딩패스가 발급되었습니다.',
    tNameForCopy: '이름을 입력하면 발급 정보가 함께 복사됩니다.',
    tCopied: '발급 정보를 복사했어요. 톡톡 상담창에 붙여넣어 주세요.',
    tCopyBlocked: '복사는 막혔지만 상담창은 열립니다. 이름만 알려 주세요.',
    tReset: '입력한 내용을 지웠습니다. 처음부터 다시 만들어 보세요.'
  };
  var STR = BASE_STR;
  function mergeStr(over) {
    if (!over) return BASE_STR;
    var out = {};
    for (var k in BASE_STR) if (Object.prototype.hasOwnProperty.call(BASE_STR, k)) out[k] = BASE_STR[k];
    for (var k2 in over) if (Object.prototype.hasOwnProperty.call(over, k2) && over[k2] != null) out[k2] = over[k2];
    return out;
  }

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

  /* ---------------------------------------------------------
     캔버스 도우미
     --------------------------------------------------------- */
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

  function hash32(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
    }
    return h >>> 0;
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

  function passNumber(st) {
    // 기본 데모 티켓은 001, 이름을 넣으면 이름·시즌으로 고정되는 번호
    if (!st.name || /^future\s*md$/i.test(st.name)) return '001';
    var seed = hash32(st.name + '|' + st.season);
    return ('00' + (seed % 360 + 1)).slice(-3);
  }

  /* ---------------------------------------------------------
     PNG 렌더링
     --------------------------------------------------------- */
  function wrapWords(ctx, text, maxW, maxLines) {
    var words = String(text || '').split(/\s+/).filter(Boolean);
    var lines = [];
    var line = '';
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && line) {
        lines.push(line);
        line = words[i];
        if (lines.length === maxLines) break;
      } else {
        line = test;
      }
    }
    if (lines.length < maxLines && line) lines.push(line);
    return lines.slice(0, maxLines);
  }

  function drawTicket(st, no) {
    var cv = document.createElement('canvas');
    var W = 1120;
    var PAD = 20;
    var TW = W - PAD * 2;
    var SERIF = STR.fontSerif || FONT_SERIF;
    var SANS = STR.fontSans || FONT_SANS;
    var ENF = STR.fontEn || FONT_EN;
    var RTL = !!STR.rtl;

    var topH = 336;
    var padX = 56;
    var bx = PAD + padX;            /* left content edge (LTR) */
    var rx = PAD + TW - padX;       /* right content edge */
    var bw = TW - padX * 2;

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

    var msgW = TW;
    var msgPadX = 40;
    var msgY = ticketBottom + 26;

    var msgCtx = cv.getContext('2d');
    msgCtx.font = font(500, 34, SERIF);
    var msgLines = RTL
      ? wrapWords(msgCtx, st.message, msgW - msgPadX * 2 - 12, 3)
      : wrapLines(msgCtx, st.message, msgW - msgPadX * 2 - 12, 4);
    var lineH = RTL ? 56 : 52;
    var msgH = 30 + 26 + 16 + msgLines.length * lineH + 26;
    var footY = msgY + msgH + 44;
    var H = footY + 30;

    cv.width = W;
    cv.height = H;
    var ctx = cv.getContext('2d');

    ctx.fillStyle = COL.outside;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.shadowColor = 'rgba(8,20,38,.22)';
    ctx.shadowBlur = 54;
    ctx.shadowOffsetY = 22;
    ctx.fillStyle = COL.paper;
    roundRect(ctx, PAD, PAD, TW, ticketH, 32);
    ctx.fill();
    ctx.restore();

    ctx.save();
    roundRect(ctx, PAD, PAD, TW, ticketH, 32);
    ctx.clip();

    ctx.fillStyle = COL.paper;
    ctx.fillRect(PAD, PAD, TW, ticketH);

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

    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    var codeY = PAD + 236;

    if (!RTL) {
      ctx.fillStyle = 'rgba(250,248,243,.78)';
      ctx.font = font(500, 26, SANS);
      drawSpaced(ctx, STR.airline, bx, PAD + 62, 2.2, 'left');

      ctx.fillStyle = COL.gold;
      ctx.font = font(700, 26, SANS);
      drawSpaced(ctx, STR.pass, rx, PAD + 62, 5, 'right');

      ctx.fillStyle = COL.ivory;
      ctx.font = font(500, 108, ENF);
      ctx.fillText('ICN', bx, codeY);
      ctx.font = font(400, 26, SANS);
      ctx.fillStyle = 'rgba(250,248,243,.66)';
      ctx.fillText(STR.fromCity, bx + 4, codeY + 44);

      ctx.textAlign = 'right';
      ctx.fillStyle = COL.gold;
      ctx.font = font(500, 108, ENF);
      ctx.fillText('IAD', rx, codeY);
      ctx.font = font(400, 26, SANS);
      ctx.fillStyle = 'rgba(250,248,243,.66)';
      ctx.fillText(STR.toCity, rx - 2, codeY + 44);
      ctx.textAlign = 'left';

      drawPlane(ctx, PAD + TW / 2, PAD + 202, 62);

      ctx.fillStyle = COL.muted;
      ctx.font = font(500, 25, SANS);
      ctx.fillText(STR.flight, bx, cy);
      ctx.fillStyle = COL.ink;
      ctx.font = font(600, 36, SANS);
      ctx.fillText('MCVC 2027', bx, cy + 46);

      ctx.fillStyle = COL.muted;
      ctx.font = font(500, 25, SANS);
      ctx.fillText(STR.dest, bx + bw / 2 + 12, cy);
      ctx.fillStyle = COL.ink;
      ctx.font = font(600, 36, SANS);
      var destW = ctx.measureText(STR.toCity).width;
      ctx.fillText(STR.toCity, bx + bw / 2 + 12, cy + 46);
      ctx.fillStyle = COL.em;
      ctx.font = font(400, 28, SANS);
      ctx.fillText(STR.destNote, bx + bw / 2 + 12 + destW + 10, cy + 46);

      ctx.fillStyle = COL.muted;
      ctx.font = font(500, 25, SANS);
      ctx.fillText(STR.passenger, bx, nameLabelY);

      var nameText = st.name || STR.nameHint;
      var nameSize = fitFont(ctx, nameText, bw, 66, 34, 600, SERIF);
      ctx.font = font(600, nameSize, SERIF);
      ctx.fillStyle = st.name ? COL.navy : '#B9B19E';
      ctx.fillText(nameText, bx, nameY);

      ctx.fillStyle = COL.muted;
      ctx.font = font(500, 25, SANS);
      ctx.fillText(STR.season, bx, seasonLabelY);
      ctx.fillStyle = COL.ink;
      ctx.font = font(600, 36, SANS);
      ctx.fillText(st.season, bx, seasonValY);
      if (st.school) {
        ctx.fillStyle = COL.em;
        ctx.font = font(400, 28, SANS);
        ctx.fillText(st.school, bx, schoolY);
      }

      ctx.fillStyle = COL.muted;
      ctx.font = font(500, 25, SANS);
      ctx.fillText(STR.journey, bx, journeyLabelY);
      ctx.fillStyle = COL.ink;
      ctx.font = font(500, 31, SANS);
      fitFont(ctx, STR.journeyText, bw, 31, 22, 500, SANS);
      ctx.fillText(STR.journeyText, bx, journeyValY);

      ctx.fillStyle = COL.muted;
      ctx.font = font(500, 25, SANS);
      ctx.fillText(STR.org, bx, orgLabelY);
      ctx.fillStyle = COL.ink;
      ctx.font = font(500, 31, SANS);
      var orgW = ctx.measureText(STR.orgName).width;
      ctx.fillText(STR.orgName, bx, orgValY);
      ctx.fillStyle = COL.em;
      ctx.font = font(400, 27, SANS);
      ctx.fillText(STR.orgNote, bx + orgW + 14, orgValY);

      ctx.strokeStyle = 'rgba(186,156,96,.8)';
      ctx.lineWidth = 3;
      ctx.setLineDash([16, 16]);
      ctx.beginPath();
      ctx.moveTo(bx, tearY);
      ctx.lineTo(rx, tearY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = COL.outside;
      ctx.beginPath();
      ctx.arc(PAD, tearY, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(PAD + TW, tearY, 28, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = COL.muted;
      ctx.font = font(500, 25, SANS);
      ctx.fillText(STR.passNo, bx, stubY + 52);
      ctx.fillStyle = COL.navy;
      ctx.font = font(500, 116, SERIF);
      ctx.fillText(no, bx, stubY + 168);

      var bars = barPattern(st);
      var totalU = 0;
      for (var i = 0; i < bars.length; i++) totalU += bars[i].w + bars[i].g;
      totalU -= bars[bars.length - 1].g;
      var barW = 420;
      var unit = barW / totalU;
      var barH = 130;
      var barX = rx - barW;
      var barY = stubY + 40;
      ctx.fillStyle = COL.bar;
      var cx2 = barX;
      for (var j = 0; j < bars.length; j++) {
        var wpx = bars[j].w * unit;
        ctx.fillRect(cx2, barY, Math.max(wpx, 1.2), barH);
        cx2 += wpx + bars[j].g * unit;
      }
    } else {
      /* ---------- RTL (히브리어) — 오른쪽에서 왼쪽으로 읽는 순서로 거울 배치 ---------- */
      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(250,248,243,.78)';
      ctx.font = font(500, 26, SANS);
      ctx.fillText(STR.airline, rx, PAD + 62);

      ctx.textAlign = 'left';
      ctx.fillStyle = COL.gold;
      ctx.font = font(700, 26, SANS);
      ctx.fillText(STR.pass, bx, PAD + 62);

      ctx.textAlign = 'right';
      ctx.direction = 'ltr';
      ctx.fillStyle = COL.ivory;
      ctx.font = font(500, 108, ENF);
      ctx.fillText('ICN', rx, codeY);
      ctx.direction = 'rtl';
      ctx.font = font(400, 26, SANS);
      ctx.fillStyle = 'rgba(250,248,243,.66)';
      ctx.fillText(STR.fromCity, rx - 4, codeY + 44);

      ctx.direction = 'ltr';
      ctx.textAlign = 'left';
      ctx.fillStyle = COL.gold;
      ctx.font = font(500, 108, ENF);
      ctx.fillText('IAD', bx, codeY);
      ctx.direction = 'rtl';
      ctx.font = font(400, 26, SANS);
      ctx.fillStyle = 'rgba(250,248,243,.66)';
      ctx.fillText(STR.toCity, bx + 2, codeY + 44);

      drawPlane(ctx, PAD + TW / 2, PAD + 202, 62);

      /* flight — right column */
      ctx.fillStyle = COL.muted;
      ctx.font = font(500, 25, SANS);
      ctx.textAlign = 'right';
      ctx.fillText(STR.flight, rx, cy);
      ctx.direction = 'ltr';
      ctx.fillStyle = COL.ink;
      ctx.font = font(600, 36, SANS);
      ctx.fillText('MCVC 2027', rx, cy + 46);
      ctx.direction = 'rtl';

      /* destination — left column */
      var destX = bx + 12;
      ctx.fillStyle = COL.muted;
      ctx.font = font(500, 25, SANS);
      ctx.textAlign = 'left';
      ctx.fillText(STR.dest, destX, cy);
      ctx.fillStyle = COL.ink;
      ctx.font = font(600, 36, SANS);
      ctx.fillText(STR.toCity, destX, cy + 46);
      ctx.fillStyle = COL.em;
      ctx.font = font(400, 26, SANS);
      ctx.fillText(STR.destNote, destX, cy + 82);

      /* passenger */
      ctx.textAlign = 'right';
      ctx.fillStyle = COL.muted;
      ctx.font = font(500, 25, SANS);
      ctx.fillText(STR.passenger, rx, nameLabelY);

      var nameTextR = st.name || STR.nameHint;
      var nameSizeR = fitFont(ctx, nameTextR, bw, 66, 34, 600, SERIF);
      ctx.font = font(600, nameSizeR, SERIF);
      ctx.fillStyle = st.name ? COL.navy : '#B9B19E';
      ctx.fillText(nameTextR, rx, nameY);

      ctx.fillStyle = COL.muted;
      ctx.font = font(500, 25, SANS);
      ctx.fillText(STR.season, rx, seasonLabelY);
      ctx.fillStyle = COL.ink;
      ctx.font = font(600, 36, SANS);
      ctx.fillText(st.season, rx, seasonValY);
      if (st.school) {
        ctx.fillStyle = COL.em;
        ctx.font = font(400, 28, SANS);
        ctx.fillText(st.school, rx, schoolY);
      }

      ctx.fillStyle = COL.muted;
      ctx.font = font(500, 25, SANS);
      ctx.fillText(STR.journey, rx, journeyLabelY);
      ctx.fillStyle = COL.ink;
      var jSize = fitFont(ctx, STR.journeyText, bw, 31, 20, 500, SANS);
      ctx.font = font(500, jSize, SANS);
      ctx.fillText(STR.journeyText, rx, journeyValY);

      ctx.fillStyle = COL.muted;
      ctx.font = font(500, 25, SANS);
      ctx.fillText(STR.org, rx, orgLabelY);
      ctx.fillStyle = COL.ink;
      ctx.font = font(500, 31, SANS);
      var orgWR = ctx.measureText(STR.orgName).width;
      ctx.fillText(STR.orgName, rx, orgValY);
      ctx.fillStyle = COL.em;
      ctx.font = font(400, 27, SANS);
      ctx.fillText(STR.orgNote, rx - orgWR - 14, orgValY);

      ctx.strokeStyle = 'rgba(186,156,96,.8)';
      ctx.lineWidth = 3;
      ctx.setLineDash([16, 16]);
      ctx.beginPath();
      ctx.moveTo(bx, tearY);
      ctx.lineTo(rx, tearY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = COL.outside;
      ctx.beginPath();
      ctx.arc(PAD, tearY, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(PAD + TW, tearY, 28, 0, Math.PI * 2);
      ctx.fill();

      ctx.textAlign = 'right';
      ctx.fillStyle = COL.muted;
      ctx.font = font(500, 25, SANS);
      ctx.fillText(STR.passNo, rx, stubY + 52);
      ctx.direction = 'ltr';
      ctx.fillStyle = COL.navy;
      ctx.font = font(500, 116, SERIF);
      ctx.fillText(no, rx, stubY + 168);
      ctx.direction = 'rtl';

      var barsR = barPattern(st);
      var totalUR = 0;
      for (var i2 = 0; i2 < barsR.length; i2++) totalUR += barsR[i2].w + barsR[i2].g;
      totalUR -= barsR[barsR.length - 1].g;
      var barWR = 420;
      var unitR = barWR / totalUR;
      var barHR = 130;
      var barXR = bx;
      var barYR = stubY + 40;
      ctx.fillStyle = COL.bar;
      var cx3 = barXR;
      for (var j2 = 0; j2 < barsR.length; j2++) {
        var wpxR = barsR[j2].w * unitR;
        ctx.fillRect(cx3, barYR, Math.max(wpxR, 1.2), barHR);
        cx3 += wpxR + barsR[j2].g * unitR;
      }
      ctx.direction = 'ltr';
      ctx.textAlign = 'left';
    }

    ctx.restore();

    ctx.save();
    ctx.shadowColor = 'rgba(8,20,38,.14)';
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(PAD, msgY, msgW, msgH);
    ctx.restore();

    ctx.fillStyle = COL.gold;
    ctx.fillRect(PAD + (RTL ? msgW - 8 : 0), msgY, 8, msgH);

    ctx.strokeStyle = 'rgba(8,20,38,.10)';
    ctx.lineWidth = 1;
    ctx.strokeRect(PAD + 0.5, msgY + 0.5, msgW - 1, msgH - 1);

    if (!RTL) {
      ctx.fillStyle = '#A9803A';
      ctx.font = font(600, 25, SANS);
      drawSpaced(ctx, STR.msg, PAD + msgPadX + 6, msgY + 44, 1.4, 'left');

      ctx.fillStyle = '#16243A';
      ctx.font = font(500, 34, SERIF);
      for (var k = 0; k < msgLines.length; k++) {
        ctx.fillText(msgLines[k], PAD + msgPadX + 6, msgY + 96 + k * lineH);
      }
    } else {
      var mrx = PAD + msgW - msgPadX - 6;
      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#A9803A';
      ctx.font = font(600, 25, SANS);
      ctx.fillText(STR.msg, mrx, msgY + 44);

      ctx.fillStyle = '#16243A';
      ctx.font = font(500, 34, SERIF);
      for (var k2 = 0; k2 < msgLines.length; k2++) {
        ctx.fillText(msgLines[k2], mrx, msgY + 96 + k2 * lineH);
      }
      ctx.direction = 'ltr';
      ctx.textAlign = 'left';
    }

    ctx.fillStyle = 'rgba(146,141,124,.95)';
    ctx.font = font(400, 24, SANS);
    ctx.textAlign = 'center';
    ctx.fillText(STR.footer, W / 2, footY);
    ctx.textAlign = 'left';

    return cv;
  }

  function safeFileName(name) {
    return (name || 'MCVC').replace(/[\\/:*?"<>|]/g, '').replace(/\s+/g, '_').slice(0, 20);
  }

  function summaryText(st, no) {
    return STR.summaryTitle + '\n'
      + STR.summaryPassenger + ': ' + (st.name || STR.summaryNoName) + '\n'
      + STR.summarySeason + ': ' + st.season + (st.school ? ' / ' + st.school : '') + '\n'
      + STR.summaryNo + ': ' + no + '\n'
      + STR.summaryMsg + ': ' + st.message + '\n\n'
      + STR.summaryUrl + ': ' + PASS_URL;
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
     초기화
     --------------------------------------------------------- */
  function init(root, opts) {
    opts = opts || {};
    root = root || document;
    STR = mergeStr(opts.strings);

    function q(id) { return root.querySelector('#' + id); }

    var el = {
      root: root,
      form: q('bpForm'),
      nameIn: q('bpNameInput'),
      schoolIn: q('bpSchoolInput'),
      msgIn: q('bpMsgInput'),
      msgCount: q('bpMsgCount'),
      seasons: root.querySelectorAll('input[name="season"]'),
      issue: q('bpIssue'),
      ticket: q('bpTicket'),
      nameOut: q('bpNameOut'),
      seasonOut: q('bpSeasonOut'),
      schoolOut: q('bpSchoolOut'),
      noOut: q('bpNoOut'),
      barcode: q('bpBarcode'),
      msgOut: q('bpMsgOut'),
      save: q('bpSave'),
      talk: q('bpTalk'),
      reset: q('bpReset'),
      toast: q('bpToast'),
      status: q('bpStatus')
    };

    if (!el.ticket) return null;

    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var toastTimer = null;
    var demoName = opts.demo ? DEFAULT_NAME : '';

    /* ----- 값 읽기 / 쓰기 ----- */
    function seasonValue() {
      for (var i = 0; i < el.seasons.length; i++) {
        if (el.seasons[i].checked) return el.seasons[i].value;
      }
      return STR.defaultSeason;
    }

    function readState() {
      var name = (el.nameIn && el.nameIn.value ? el.nameIn.value : '').replace(/\s+/g, ' ').trim();
      var school = (el.schoolIn && el.schoolIn.value ? el.schoolIn.value : '').replace(/\s+/g, ' ').trim();
      var msg = (el.msgIn && el.msgIn.value ? el.msgIn.value : '').replace(/\s+/g, ' ').trim();
      return {
        name: name,
        season: seasonValue(),
        school: school,
        message: msg || STR.defaultMsg,
        hasMessage: !!msg
      };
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

    function update() {
      var st = readState();

      if (el.nameOut) {
        el.nameOut.textContent = st.name || STR.nameHint;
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
      if (el.msgCount && el.msgIn) el.msgCount.textContent = String((el.msgIn.value || '').length);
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
      if (!el.ticket) return;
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

    function saveImage() {
      var st = update();
      if (!st.name) {
        if (el.nameIn) {
          el.nameIn.classList.add('is-error');
          el.nameIn.focus();
        }
        toast(STR.tNeedName);
        announce(STR.tNeedName);
        return;
      }
      if (el.nameIn) el.nameIn.classList.remove('is-error');

      var no = passNumber(st);
      var cv;
      try {
        cv = drawTicket(st, no);
      } catch (e) {
        toast(STR.tImgFail);
        return;
      }

      function finish(blob) {
        if (!blob) {
          toast(STR.tImgFail);
          return;
        }
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = STR.filePrefix + safeFileName(st.name) + '.png';
        document.body.appendChild(a);
        a.click();
        setTimeout(function () {
          URL.revokeObjectURL(url);
          a.remove();
        }, 2000);
        toast(STR.tSaved);
        announce(STR.aSaved);
      }

      try {
        cv.toBlob(finish, 'image/png');
      } catch (e) {
        try {
          var data = cv.toDataURL('image/png');
          var link = document.createElement('a');
          link.href = data;
          link.download = STR.filePrefix + safeFileName(st.name) + '.png';
          document.body.appendChild(link);
          link.click();
          link.remove();
          toast(STR.tSavedShort);
        } catch (e2) {
          toast(STR.tCantSave);
        }
      }
    }

    /* ----- 이벤트 ----- */
    if (el.form) {
      el.form.addEventListener('submit', function (e) {
        e.preventDefault();
        var st = update();
        if (!st.name) {
          if (el.nameIn) {
            el.nameIn.classList.add('is-error');
            el.nameIn.focus();
          }
          toast(STR.tEnterName);
          return;
        }
        if (el.nameIn) el.nameIn.classList.remove('is-error');
        markIssued();
        scrollToTicket();
        toast(STR.tIssuedPre + st.name + STR.tIssuedPost);
        announce(STR.aIssuedPre + st.name + STR.aIssuedPost);
      });
    }

    root.addEventListener('input', function (e) {
      if (e.target === el.nameIn && el.nameIn.value.trim()) el.nameIn.classList.remove('is-error');
      update();
    });
    root.addEventListener('change', function (e) {
      if (e.target === el.nameIn && el.nameIn.value.trim()) el.nameIn.classList.remove('is-error');
      update();
    });

    if (el.nameIn) {
      // 예시 이름은 눌러서 바로 새 이름으로 바꿀 수 있게 전체 선택
      el.nameIn.addEventListener('focus', function () {
        if (el.nameIn.value === DEFAULT_NAME) {
          try { el.nameIn.select(); } catch (e) {}
        }
      });
    }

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
          toast(STR.tNameForCopy);
        }
        copyText(summaryText(st, passNumber(st)), function (ok) {
          if (ok) {
            toast(STR.tCopied);
          } else if (st.name) {
            toast(STR.tCopyBlocked);
          }
        });
      });
    }

    if (el.reset) {
      el.reset.addEventListener('click', function () {
        if (el.nameIn) { el.nameIn.value = demoName; el.nameIn.classList.remove('is-error'); }
        if (el.schoolIn) el.schoolIn.value = '';
        if (el.msgIn) el.msgIn.value = '';
        for (var i = 0; i < el.seasons.length; i++) {
          el.seasons[i].checked = i === 0;
        }
        update();
        el.form.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
        setTimeout(function () { if (el.nameIn) el.nameIn.focus({ preventScroll: true }); }, reduceMotion ? 0 : 400);
        toast(STR.tReset);
      });
    }

    if (document.fonts && document.fonts.load) {
      document.fonts.load('600 66px ' + (STR.fontSerif || FONT_SERIF));
      document.fonts.load('500 36px ' + (STR.fontSans || FONT_SANS));
    }

    // 기본 데모 티켓: 이름이 비어 있으면 FUTURE MD로 완성된 상태에서 시작
    if (demoName && el.nameIn && !el.nameIn.value.trim()) {
      el.nameIn.value = demoName;
    }

    update();

    return {
      update: update,
      state: readState,
      number: function () { return passNumber(readState()); },
      toast: toast
    };
  }

  window.PECBoardingPass = {
    init: init,
    DEFAULT_NAME: DEFAULT_NAME,
    DEFAULT_SEASON: DEFAULT_SEASON
  };
})();
