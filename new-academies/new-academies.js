/* =========================================================
   파워교육컨설팅 · 주간 신규 학원 전화하기 (/new-academies/)
   - 비밀번호는 SHA-256 해시로만 대조한다(관리자 000425 · 게스트 0425).
   - /admin/ · /library/ · /challenge/ 에서 이어서 열면 같은 탭의
     sessionStorage 를 확인해 다시 입력하지 않아도 열린다.
   - 학원 전화번호·메모는 XOR+base64 DATA 안에만 둔다(플레인 없음).
   - 회차(batch)는 data.js 의 batchDate 로 자동 구분한다.
       isLatest=true  → "🆕 MM/DD 신규"
       isLatest=false → "📁 이전 (MM/DD)"
   - 통화 상태(미통화/통화완료/부재중/거절)는 localStorage 에 저장한다.
   ========================================================= */
(function () {
  'use strict';

  var SALT = 'pec-newacademies-v1:';
  var ADMIN_HASH = '3b659f0b4d4a52dec3ec54b6db8dc6d8276b10c278dd3f5a032db13603cb1320';
  var GUEST_HASH = '5a5367a29f6b9d62e5a06953ca76b2ff0137c4c9327d409a23c50eb285c6ca2b';
  var SESSION_KEY = 'pec.newacademies.open.v1';
  var STATUS_KEY = 'pec.newacademies.status.v1';
  var KEY = 'PEC-NEWACADEMIES-261221';

  var ZONE_NOTE = {
    '1차': '강남 · 서초 · 송파 · 강동',
    '2차': '마포 · 서대문 · 은평 · 용산 · 종로 · 중구'
  };
  var STATE_LABEL = { none: '미통화', done: '통화완료', missed: '부재중', rejected: '거절' };

  var lockPanel = document.getElementById('lockPanel');
  var app = document.getElementById('app');
  var form = document.getElementById('lockForm');
  var input = document.getElementById('pw');
  var submit = document.getElementById('lockSubmit');
  var msg = document.getElementById('lockMsg');
  var appTitle = document.getElementById('appTitle');
  var appDate = document.getElementById('appDate');
  var roleBadge = document.getElementById('roleBadge');
  var summaryEl = document.getElementById('summary');
  var batchChipsEl = document.getElementById('batchChips');
  var phoneChipsEl = document.getElementById('phoneChips');
  var regionChipsEl = document.getElementById('regionChips');
  var largeToggle = document.getElementById('largeToggle');
  var onlyOpenEl = document.getElementById('onlyOpen');
  var filterResetEl = document.getElementById('filterReset');
  var filterSumEl = document.getElementById('filterSum');
  var panelsEl = document.getElementById('panels');
  var progressEl = document.getElementById('progress');
  var progressSumEl = document.getElementById('progressSum');
  var callBarEl = document.getElementById('callBar');
  var progressLegendEl = document.getElementById('progressLegend');
  var resetBtn = document.getElementById('resetStatus');
  var relockBtn = document.getElementById('relock');
  var toastEl = document.getElementById('toast');

  if (!lockPanel || !app || !form) return;

  var state = {
    data: null,
    items: [],
    status: {},
    role: null,
    filter: { batch: 'latest', phone: 'all', zone: 'all', large: false, onlyOpen: false }
  };
  var cardRefs = [];
  var busy = false;
  var toastTimer = 0;

  /* =========================================================
     도우미
     ========================================================= */
  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function toast(text) {
    if (!toastEl) return;
    toastEl.textContent = text;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-on'); }, 2400);
  }

  function digits(phone) { return String(phone || '').replace(/[^0-9]/g, ''); }
  function telHref(phone) { return 'tel:' + String(phone || '').replace(/[^0-9+]/g, ''); }
  function smsHref(phone, body) {
    var base = 'sms:' + digits(phone);
    var text = String(body == null ? '' : body);
    if (!text) return base;
    return base + '?body=' + encodeURIComponent(text);
  }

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
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () {
        return legacyCopy(text);
      });
    }
    return Promise.resolve(legacyCopy(text));
  }

  function flashButton(btn, text) {
    if (!btn) return;
    var orig = btn.getAttribute('data-orig');
    if (!orig) { orig = btn.textContent; btn.setAttribute('data-orig', orig); }
    btn.textContent = text;
    btn.classList.add('is-copied');
    setTimeout(function () {
      btn.textContent = orig;
      btn.classList.remove('is-copied');
    }, 1700);
  }

  /* =========================================================
     암호 풀기 · 데이터
     ========================================================= */
  function hex(buffer) {
    var bytes = new Uint8Array(buffer), out = '';
    for (var i = 0; i < bytes.length; i++) out += ('0' + bytes[i].toString(16)).slice(-2);
    return out;
  }

  function digest(text) {
    if (!window.crypto || !window.crypto.subtle) {
      return Promise.reject(new Error('nocrypto'));
    }
    return window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)).then(hex);
  }

  function readData() {
    try {
      var blob = window.PEC_NA_DATA;
      if (!blob) return null;
      var mixed = atob(blob);
      var bytes = new Uint8Array(mixed.length);
      for (var i = 0; i < mixed.length; i++) {
        bytes[i] = (mixed.charCodeAt(i) ^ KEY.charCodeAt(i % KEY.length)) & 0xff;
      }
      return JSON.parse(new TextDecoder().decode(bytes));
    } catch (e) { return null; }
  }

  function loadStatus() {
    try {
      var raw = localStorage.getItem(STATUS_KEY);
      var o = raw ? JSON.parse(raw) : {};
      return (o && typeof o === 'object' && !Array.isArray(o)) ? o : {};
    } catch (e) { return {}; }
  }
  function saveStatus() {
    try { localStorage.setItem(STATUS_KEY, JSON.stringify(state.status)); } catch (e) { /* 무시 */ }
  }
  function itemKey(it) { return it.batchDate + '|' + it.name; }
  function statusOf(it) {
    var s = state.status[itemKey(it)];
    return (s === 'done' || s === 'missed' || s === 'rejected') ? s : 'none';
  }

  /* 같은 탭에서 들어온 세션 확인 — /admin/ · /library/ · /challenge/ */
  function detectRole() {
    try {
      var own = sessionStorage.getItem(SESSION_KEY);
      if (own === 'admin' || own === 'guest') return own;
      if (sessionStorage.getItem('pec.admin.hub.v1') === '1') return 'admin';
      var lib = sessionStorage.getItem('pec.library.session.v3');
      if (lib) {
        var j = JSON.parse(lib);
        if (j && (j.role === 'admin' || j.role === 'guest')) return j.role;
      }
      if (sessionStorage.getItem('pec.challenge.open') === '1') return 'guest';
    } catch (e) { /* 무시 */ }
    return null;
  }
  function saveOwnRole(role) {
    try { sessionStorage.setItem(SESSION_KEY, role); } catch (e) { /* 무시 */ }
  }
  function clearOwnRole() {
    try { sessionStorage.removeItem(SESSION_KEY); } catch (e) { /* 무시 */ }
  }

  /* =========================================================
     요약 · 필터 칩
     ========================================================= */
  function statsOf(list) {
    var s = { total: list.length, zone1: 0, zone2: 0, p010: 0, p02: 0, none: 0, large: 0, delayed: 0 };
    list.forEach(function (it) {
      if (it.zone === '1차') s.zone1++;
      else if (it.zone === '2차') s.zone2++;
      if (it.phoneType === '010') s.p010++;
      else if (it.phoneType === '02') s.p02++;
      else s.none++;
      if (it.large) s.large++;
      if (it.delayed) s.delayed++;
    });
    return s;
  }

  function latestItems() { return state.items.filter(function (it) { return it.isLatest; }); }
  function olderItems() { return state.items.filter(function (it) { return !it.isLatest; }); }

  function scopedByBatch() {
    if (state.filter.batch === 'latest') return latestItems();
    if (state.filter.batch === 'old') return olderItems();
    return state.items;
  }

  function renderSummary() {
    if (!summaryEl) return;
    summaryEl.textContent = '';
    var d = state.data;
    var ls = statsOf(latestItems());
    var all = statsOf(state.items);
    var tiles = [
      {
        cls: 'is-new',
        label: '이번 주 신규',
        value: d.latestShort + ' · ' + ls.total + '곳',
        sub: d.batches.length > 1 ? ('누적 ' + all.total + '곳 · ' + d.batches.length + '회차') : '첫 회차'
      },
      {
        label: '번호 확보',
        value: (ls.p010 + ls.p02) + '곳',
        sub: '010 ' + ls.p010 + ' · 02 ' + ls.p02 + ' · 번호없음 ' + ls.none
      },
      {
        label: '지역',
        value: '1차 ' + ls.zone1 + ' · 2차 ' + ls.zone2,
        sub: '1차 4개 구 · 2차 6개 구'
      },
      {
        label: '대형학원',
        value: ls.large + '곳',
        sub: '지연반영 ' + ls.delayed + '곳 포함'
      }
    ];
    tiles.forEach(function (t) {
      var tile = el('div', 'na-tile' + (t.cls ? ' ' + t.cls : ''));
      tile.appendChild(el('span', 'na-tile-label', t.label));
      tile.appendChild(el('strong', 'na-tile-value', t.value));
      tile.appendChild(el('span', 'na-tile-sub', t.sub));
      summaryEl.appendChild(tile);
    });
  }

  function makeChip(label, count, pressed, attrs, extraCls) {
    var b = el('button', 'na-chip' + (extraCls ? ' ' + extraCls : '') + (count === 0 && !pressed ? ' is-zero' : ''));
    b.type = 'button';
    b.setAttribute('aria-pressed', pressed ? 'true' : 'false');
    if (attrs) Object.keys(attrs).forEach(function (k) { b.setAttribute(k, attrs[k]); });
    b.appendChild(document.createTextNode(label));
    if (count != null) {
      b.appendChild(document.createTextNode(' '));
      b.appendChild(el('b', null, String(count)));
    }
    return b;
  }

  function renderFilterChips() {
    var d = state.data;
    var ls = statsOf(latestItems());
    var os = statsOf(olderItems());
    var all = statsOf(state.items);
    var scoped = statsOf(scopedByBatch());

    /* 회차 필터 — 이번 주 신규(최신) / 예전 회차 / 전체 */
    if (batchChipsEl) {
      batchChipsEl.textContent = '';
      var c1 = makeChip('🆕 이번 주 신규 (' + d.latestShort + ')', ls.total, state.filter.batch === 'latest',
        { 'data-batch': 'latest' }, 'is-batch-new');
      var c2 = makeChip('📁 예전 회차', os.total, state.filter.batch === 'old', { 'data-batch': 'old' });
      var c3 = makeChip('전체', all.total, state.filter.batch === 'all', { 'data-batch': 'all' });
      [c1, c2, c3].forEach(function (c) {
        c.addEventListener('click', function () {
          state.filter.batch = c.getAttribute('data-batch');
          renderFilterChips();
          renderPanels();
        });
        batchChipsEl.appendChild(c);
      });
    }

    /* 전화번호 필터 */
    if (phoneChipsEl) {
      phoneChipsEl.textContent = '';
      var phones = [
        ['all', '전체', scoped.total],
        ['010', '010', scoped.p010],
        ['02', '02', scoped.p02],
        ['none', '번호없음', scoped.none]
      ];
      phones.forEach(function (p) {
        var c = makeChip(p[1], p[2], state.filter.phone === p[0], { 'data-phone': p[0] });
        c.addEventListener('click', function () {
          state.filter.phone = p[0];
          renderFilterChips();
          renderPanels();
        });
        phoneChipsEl.appendChild(c);
      });
    }

    /* 지역 필터 */
    if (regionChipsEl) {
      regionChipsEl.textContent = '';
      var zones = [
        ['all', '전체', scoped.total],
        ['1차', '1차', scoped.zone1],
        ['2차', '2차', scoped.zone2]
      ];
      zones.forEach(function (z) {
        var c = makeChip(z[1], z[2], state.filter.zone === z[0], { 'data-zone': z[0] });
        c.addEventListener('click', function () {
          state.filter.zone = z[0];
          renderFilterChips();
          renderPanels();
        });
        regionChipsEl.appendChild(c);
      });
    }

    if (largeToggle) {
      largeToggle.textContent = '🏫 대형학원만 ' + scoped.large;
      largeToggle.setAttribute('aria-pressed', state.filter.large ? 'true' : 'false');
    }
    if (onlyOpenEl) {
      var noneCnt = 0;
      scopedByBatch().forEach(function (it) { if (statusOf(it) === 'none') noneCnt++; });
      onlyOpenEl.textContent = '미통화만 ' + noneCnt;
      onlyOpenEl.setAttribute('aria-pressed', state.filter.onlyOpen ? 'true' : 'false');
    }
  }

  /* =========================================================
     카드
     ========================================================= */
  var SVG_PHONE = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6.5 3.5 9 3l1.6 4.1-2 1.6a12 12 0 0 0 6.7 6.7l1.6-2L21 15l-.5 2.5c-.2 1.4-1.5 2.4-2.9 2.2C11 18.6 5.4 13 4.3 6.4 4.1 5 5.1 3.7 6.5 3.5Z"/></svg>';
  var SVG_PIN = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 21s6.5-5.6 6.5-11a6.5 6.5 0 1 0-13 0c0 5.4 6.5 11 6.5 11Z"/><circle cx="12" cy="10" r="2.2"/></svg>';

  function renderCard(it) {
    var card = el('article', 'na-card' + (it.isLatest ? '' : ' is-old-batch'));
    card.setAttribute('data-name', it.name);
    card.setAttribute('data-batch-date', it.batchDate);

    /* 상단 — 🆕 12/21 신규 / 📁 이전 (12/14) 배지 · 태그 · 상태 */
    var top = el('div', 'na-card-top');
    var badge = el('span', 'na-batch ' + (it.isLatest ? 'is-new' : 'is-old'),
      (it.isLatest ? '🆕 ' : '📁 ') + it.batchLabel);
    badge.title = it.isLatest ? '이번 주 최신 회차 신규 학원' : '이전 회차 학원';
    top.appendChild(badge);
    if (it.large) top.appendChild(el('span', 'na-tag is-large', '대형학원'));
    if (it.delayed) top.appendChild(el('span', 'na-tag is-delayed', '11월 지연반영'));
    var stateChip = el('span', 'na-state', STATE_LABEL.none);
    top.appendChild(stateChip);
    card.appendChild(top);

    /* 이름 */
    var head = el('div', 'na-card-head');
    head.appendChild(el('span', 'na-seq', String(it.seq)));
    var h3 = el('h3', 'na-name', it.name);
    head.appendChild(h3);
    card.appendChild(head);

    /* 메타 — 지역 · 과목 · 구분 · 등록일 */
    var meta = el('div', 'na-meta');
    meta.appendChild(el('span', 'na-meta-item is-zone', it.zone + ' · ' + it.where));
    if (it.subject) meta.appendChild(el('span', 'na-meta-item is-subj', it.subject));
    if (it.kind) meta.appendChild(el('span', 'na-meta-item', it.kind));
    meta.appendChild(el('span', 'na-meta-item', '등록 ' + (it.registered || '미상')));
    card.appendChild(meta);

    /* 전화번호 */
    var phoneRow = el('div', 'na-phone-row');
    if (it.phone) {
      var ph = el('a', 'na-phone');
      ph.href = telHref(it.phone);
      ph.setAttribute('aria-label', it.name + ' ' + it.phone + ' 전화 걸기');
      ph.innerHTML = SVG_PHONE;
      ph.appendChild(document.createTextNode(it.phone));
      phoneRow.appendChild(ph);
      phoneRow.appendChild(el('span', 'na-ptype is-' + it.phoneType, it.phoneType === '010' ? '010 휴대폰' : '02 유선'));
    } else {
      var none = el('span', 'na-phone is-none', '📵 연락처 미확인');
      phoneRow.appendChild(none);
    }
    card.appendChild(phoneRow);

    /* 주소 */
    var addr = el('p', 'na-addr');
    addr.innerHTML = SVG_PIN;
    addr.appendChild(document.createTextNode(it.address || ''));
    card.appendChild(addr);

    /* 비고 */
    if (it.memo) {
      var memo = el('p', 'na-memo', it.memo);
      memo.title = it.memo;
      memo.addEventListener('click', function () { memo.classList.toggle('is-open'); });
      card.appendChild(memo);
    }

    /* 010 문자 문구 보기 */
    if (it.smsOk && it.sms) {
      var det = el('details', 'na-sms-view');
      det.appendChild(el('summary', null, '문자 문구 보기'));
      det.appendChild(el('p', 'na-sms-text', it.sms));
      card.appendChild(det);
    }

    /* 통화 상태 — 미통화 / 통화완료 / 부재중 / 거절 */
    var states = el('div', 'na-states');
    states.setAttribute('role', 'group');
    states.setAttribute('aria-label', it.name + ' 통화 상태');
    var stateBtns = {};
    ['none', 'done', 'missed', 'rejected'].forEach(function (st) {
      var b = el('button', 'na-state-btn', STATE_LABEL[st]);
      b.type = 'button';
      b.setAttribute('data-st', st);
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', function () {
        if (st === 'none') delete state.status[itemKey(it)];
        else state.status[itemKey(it)] = st;
        saveStatus();
        refreshCard();
        updateProgress();
        if (state.filter.onlyOpen) {
          renderPanels();
        } else {
          updateFilterSum();
        }
      });
      stateBtns[st] = b;
      states.appendChild(b);
    });
    card.appendChild(states);

    /* 액션 */
    var acts = el('div', 'na-acts');
    if (it.phone) {
      var call = el('a', 'na-act na-act-call', '📞 바로 전화');
      call.href = telHref(it.phone);
      call.setAttribute('aria-label', it.name + ' ' + it.phone + ' 바로 전화');
      acts.appendChild(call);

      var copyPh = el('button', 'na-act na-act-copy', '📋 번호 복사');
      copyPh.type = 'button';
      copyPh.setAttribute('aria-label', it.name + ' 전화번호 복사');
      copyPh.addEventListener('click', function () {
        copyText(it.phone).then(function (ok) {
          if (ok) { flashButton(copyPh, '✓ 번호 복사됨'); toast(it.name + ' ' + it.phone + ' 복사됨'); }
          else toast('복사하지 못했습니다. 번호를 길게 눌러 복사해 주세요.');
        });
      });
      acts.appendChild(copyPh);
    } else {
      acts.appendChild(el('span', 'na-act is-none', '📞 번호 없음 — 번호 확인 후 연락'));
    }

    if (it.smsOk && it.sms) {
      var sms = el('a', 'na-act na-act-sms', '💬 문자 보내기');
      sms.href = smsHref(it.phone, it.sms);
      sms.setAttribute('aria-label', it.name + ' 문자 보내기 (문자 문구 함께 담기)');
      acts.appendChild(sms);

      var copySms = el('button', 'na-act na-act-copy', '📋 문자 복사');
      copySms.type = 'button';
      copySms.setAttribute('aria-label', it.name + ' 문자 문구 복사');
      copySms.addEventListener('click', function () {
        copyText(it.sms).then(function (ok) {
          if (ok) { flashButton(copySms, '✓ 문자 복사됨'); toast('문자 문구를 복사했습니다. PC 문자·카톡에 붙여넣어 보내세요.'); }
          else toast('복사하지 못했습니다.');
        });
      });
      acts.appendChild(copySms);
    }
    card.appendChild(acts);

    function refreshCard() {
      var st = statusOf(it);
      card.classList.toggle('is-done', st === 'done');
      card.classList.toggle('is-missed', st === 'missed');
      card.classList.toggle('is-rejected', st === 'rejected');
      stateChip.textContent = STATE_LABEL[st];
      stateChip.className = 'na-state' + (st === 'none' ? '' : ' is-' + st);
      Object.keys(stateBtns).forEach(function (k) {
        stateBtns[k].setAttribute('aria-pressed', k === st ? 'true' : 'false');
      });
    }
    refreshCard();

    return { item: it, node: card, refresh: refreshCard };
  }

  /* =========================================================
     목록 그리기 — 회차 → 지역(1차·2차) 순
     ========================================================= */
  function match(it) {
    var f = state.filter;
    if (f.batch === 'latest' && !it.isLatest) return false;
    if (f.batch === 'old' && it.isLatest) return false;
    if (f.phone !== 'all' && it.phoneType !== f.phone) return false;
    if (f.zone !== 'all' && it.zone !== f.zone) return false;
    if (f.large && !it.large) return false;
    if (f.onlyOpen && statusOf(it) !== 'none') return false;
    return true;
  }

  function hasNarrowFilter() {
    var f = state.filter;
    return !(f.phone === 'all' && f.zone === 'all' && !f.large && !f.onlyOpen);
  }

  function updateFilterSum() {
    if (!filterSumEl) return;
    var visible = 0;
    state.items.forEach(function (it) { if (match(it)) visible++; });
    filterSumEl.textContent = '표시 ' + visible + '곳 / 전체 ' + state.items.length + '곳';
    filterSumEl.hidden = false;
  }

  function renderEmpty() {
    var box = el('div', 'na-empty');
    var older = olderItems().length;
    if (state.filter.batch === 'old' && older === 0) {
      box.appendChild(el('p', 'na-empty-title', '아직 예전 회차가 없습니다.'));
      box.appendChild(el('p', 'na-empty-sub',
        state.data.latestShort + ' 회차가 첫 회차입니다. 다음 주 신규 리스트가 추가되면 지금 ' +
        state.data.latestShort + ' 회차 ' + latestItems().length + '곳이 자동으로 「📁 이전 (' +
        state.data.latestShort + ')」 회차로 넘어갑니다.'));
    } else {
      box.appendChild(el('p', 'na-empty-title', '조건에 맞는 학원이 없습니다.'));
      box.appendChild(el('p', 'na-empty-sub', '회차·전화·지역을 「전체」로 바꾸거나 대형학원만·미통화만을 꺼 보세요.'));
    }
    return box;
  }

  function renderPanels() {
    if (!panelsEl) return;
    panelsEl.textContent = '';
    cardRefs = [];
    var panel = el('div', 'na-panel is-in');
    var visible = state.items.filter(match);

    if (!visible.length) {
      panel.appendChild(renderEmpty());
      panelsEl.appendChild(panel);
      updateFilterSum();
      return;
    }

    state.data.batches.forEach(function (batch) {
      var list = visible.filter(function (it) { return it.batchDate === batch.date; });
      if (!list.length) return;

      var details = el('details', 'na-group');
      details.setAttribute('data-batch-date', batch.date);
      details.open = batch.isLatest || state.filter.batch === 'old' || hasNarrowFilter();

      var summary = el('summary', 'na-group-head');
      summary.appendChild(el('span', 'na-group-caret', '\u25B8'));
      summary.appendChild(el('span', 'na-batch ' + (batch.isLatest ? 'is-new' : 'is-old'),
        batch.isLatest ? ('🆕 이번 주 신규 · ' + batch.short) : ('📁 이전 회차 · ' + batch.short)));
      summary.appendChild(el('span', 'na-group-count', list.length + '곳'));
      details.appendChild(summary);

      var body = el('div', 'na-group-body');
      ['1차', '2차'].forEach(function (zone) {
        var zl = list.filter(function (it) { return it.zone === zone; });
        if (!zl.length) return;
        var zh = el('h3', 'na-zone-head');
        zh.appendChild(document.createTextNode(zone + ' 지역'));
        zh.appendChild(el('em', null, ZONE_NOTE[zone] || ''));
        zh.appendChild(el('span', null, zl.length + '곳'));
        body.appendChild(zh);

        var cards = el('div', 'na-cards');
        zl.forEach(function (it) {
          var ref = renderCard(it);
          cardRefs.push(ref);
          cards.appendChild(ref.node);
        });
        body.appendChild(cards);
      });
      details.appendChild(body);
      panel.appendChild(details);
    });

    panelsEl.appendChild(panel);
    updateFilterSum();
  }

  /* =========================================================
     진행률
     ========================================================= */
  function updateProgress() {
    if (!progressEl) return;
    var total = state.items.length;
    if (!total) { progressEl.hidden = true; return; }
    var done = 0, missed = 0, rejected = 0, none = 0;
    state.items.forEach(function (it) {
      var st = statusOf(it);
      if (st === 'done') done++;
      else if (st === 'missed') missed++;
      else if (st === 'rejected') rejected++;
      else none++;
    });
    progressEl.hidden = false;
    var pct = total ? Math.round(done / total * 100) : 0;
    if (progressSumEl) progressSumEl.textContent = '통화완료 ' + done + ' / ' + total + ' (' + pct + '%)';
    if (callBarEl) callBarEl.style.width = pct + '%';
    if (progressLegendEl) {
      progressLegendEl.textContent = '';
      [
        ['is-done', '✓ 통화완료', done],
        ['is-missed', '부재중', missed],
        ['is-rejected', '거절', rejected],
        ['', '미통화', none]
      ].forEach(function (row) {
        var chip = el('span', 'na-legend' + (row[0] ? ' ' + row[0] : ''));
        chip.appendChild(document.createTextNode(row[1] + ' '));
        chip.appendChild(el('b', null, String(row[2])));
        progressLegendEl.appendChild(chip);
      });
    }
  }

  /* =========================================================
     열기 / 잠금
     ========================================================= */
  function showHub(role, animate) {
    if (!state.data) state.data = readData();
    if (!state.data || !Array.isArray(state.data.items)) {
      if (msg) msg.textContent = '데이터를 불러오지 못했습니다. 잠시 후 다시 열어 주세요.';
      return;
    }
    state.role = role;
    state.items = state.data.items;
    state.status = loadStatus();

    if (appDate) {
      var wd = state.data.weekday ? ' (' + state.data.weekday + ')' : '';
      appDate.textContent = state.data.latestDate + wd + ' · 이번 주 신규 ' + latestItems().length + '곳' +
        (state.items.length > latestItems().length ? ' · 누적 ' + state.items.length + '곳' : '');
    }
    if (roleBadge) {
      roleBadge.textContent = role === 'admin' ? '관리자' : '게스트';
      roleBadge.className = 'na-role' + (role === 'admin' ? ' is-admin' : '');
      roleBadge.hidden = false;
    }

    renderSummary();
    renderFilterChips();
    renderPanels();
    updateProgress();

    lockPanel.hidden = true;
    app.hidden = false;
    if (animate !== false) {
      app.classList.remove('is-in');
      void app.offsetWidth;
      app.classList.add('is-in');
    } else {
      app.classList.add('is-in');
    }
    if (appTitle) {
      appTitle.setAttribute('tabindex', '-1');
      try { appTitle.focus({ preventScroll: true }); } catch (e) { /* 무시 */ }
    }
  }

  function showLock(focusInput) {
    app.hidden = true;
    app.classList.remove('is-in');
    lockPanel.hidden = false;
    if (msg) { msg.textContent = ''; msg.className = 'na-msg'; }
    if (input) { input.value = ''; input.removeAttribute('aria-invalid'); }
    if (focusInput) { try { input.focus({ preventScroll: true }); } catch (e) { /* 무시 */ } }
  }

  function shake() {
    lockPanel.classList.remove('is-shake');
    void lockPanel.offsetWidth;
    lockPanel.classList.add('is-shake');
  }

  function fail(text) {
    if (msg) { msg.textContent = text; msg.className = 'na-msg'; }
    if (input) input.setAttribute('aria-invalid', 'true');
    shake();
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (busy) return;
    var value = (input.value || '').trim();
    if (!value) {
      fail('비밀번호를 입력해 주세요.');
      input.focus();
      return;
    }
    busy = true;
    if (submit) submit.disabled = true;
    if (msg) { msg.textContent = ''; msg.className = 'na-msg'; }

    digest(SALT + value).then(function (hash) {
      busy = false;
      if (submit) submit.disabled = false;
      var role = null;
      if (hash === ADMIN_HASH) role = 'admin';
      else if (hash === GUEST_HASH) role = 'guest';

      if (role) {
        input.removeAttribute('aria-invalid');
        if (msg) msg.textContent = '';
        saveOwnRole(role);
        showHub(role, true);
      } else {
        fail('비밀번호가 맞지 않습니다. 다시 확인해 주세요.');
        input.select();
        input.focus();
      }
    }).catch(function () {
      busy = false;
      if (submit) submit.disabled = false;
      fail('이 브라우저에서는 보안 연결(https)에서만 확인할 수 있습니다.');
    });
  });

  input.addEventListener('input', function () {
    if (msg && msg.textContent) { msg.textContent = ''; }
    input.removeAttribute('aria-invalid');
  });

  /* 필터 토글 */
  if (largeToggle) {
    largeToggle.addEventListener('click', function () {
      state.filter.large = !state.filter.large;
      renderFilterChips();
      renderPanels();
    });
  }
  if (onlyOpenEl) {
    onlyOpenEl.addEventListener('click', function () {
      state.filter.onlyOpen = !state.filter.onlyOpen;
      renderFilterChips();
      renderPanels();
    });
  }
  if (filterResetEl) {
    filterResetEl.addEventListener('click', function () {
      state.filter = { batch: 'latest', phone: 'all', zone: 'all', large: false, onlyOpen: false };
      renderFilterChips();
      renderPanels();
    });
  }

  /* 통화 기록 초기화 */
  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      var keys = Object.keys(state.status || {});
      if (!keys.length) {
        toast('초기화할 통화 기록이 없어요.');
        return;
      }
      if (!window.confirm('이 목록의 통화 상태(통화완료·부재중·거절)를 모두 지울까요?')) return;
      state.status = {};
      saveStatus();
      renderFilterChips();
      renderPanels();
      updateProgress();
      toast('통화 기록을 초기화했습니다.');
    });
  }

  /* 다시 잠그기 */
  if (relockBtn) {
    relockBtn.addEventListener('click', function () {
      clearOwnRole();
      state.role = null;
      showLock(true);
    });
  }

  /* ---------- 초기 상태 ---------- */
  var auto = detectRole();
  if (auto) {
    saveOwnRole(auto);
    showHub(auto, false);
  } else {
    showLock(false);
  }
})();
