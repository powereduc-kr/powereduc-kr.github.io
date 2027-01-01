/* =========================================================
   파워교육컨설팅 · 자료실(Staff Library)
   - 입장 비밀번호는 Firebase(Firestore)에서 확인합니다(페이지 소스에 평문·해시 없음).
       · library_settings/public : { salt }                    ← 공개(솔트만)
       · library_settings/auth   : { adminHash, guestHash }    ← 클라이언트 읽기 불가, 보안 규칙이 대조
       · library_sessions/{uid}  : { role, proof }             ← 비번 확인 후 생성(규칙이 해시 대조)
   - 드라이브 주소는 감싼 문자열로만 보관한다.
   - 자료를 추가할 때는 scripts/library_payload.py 를 실행해 DATA 값을 바꾼다.
   ========================================================= */
(function () {
  'use strict';

  /* ── Firebase(허브와 같은 프로젝트: powereduc-hub) ── */
  var FB_VERSION = '10.12.2';
  var FIREBASE_CONFIG = {
    apiKey: 'AIzaSyDfqb7pE7fuUJq2DMs3LRsR_RqLrq4GEMU',
    authDomain: 'powereduc-hub.firebaseapp.com',
    projectId: 'powereduc-hub',
    storageBucket: 'powereduc-hub.firebasestorage.app',
    messagingSenderId: '904139821840',
    appId: '1:904139821840:web:7cc6f512b4fb346ec30b95'
  };

  var KEY = 'PEC-LIBRARY-2601';                 // DATA 복원 키
  var DATA = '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';
  var SESSION_KEY = 'pec.library.session.v3';   // {uid, role} — 탭을 닫으면 사라짐

  var lockPanel = document.getElementById('lockPanel');
  var vault = document.getElementById('vault');
  var form = document.getElementById('lockForm');
  var input = document.getElementById('pw');
  var submit = document.getElementById('lockSubmit');
  var msg = document.getElementById('lockMsg');
  var folderCard = document.getElementById('folderCard');
  var ecountCard = document.getElementById('ecountCard');
  var webhardCard = document.getElementById('webhardCard');
  var hunryeonWebhardLink = document.getElementById('hunryeonWebhardLink');
  var matSection = document.getElementById('matSection');
  var matGroups = document.getElementById('matGroups');
  var matTabs = document.getElementById('matTabs');
  var matCount = document.getElementById('matCount');
  var matEmpty = document.getElementById('matEmpty');
  var commonTabs = document.getElementById('commonTabs');
  var memoSection = document.getElementById('memoSection');
  var relock = document.getElementById('relock');

  var roleBadge = document.getElementById('roleBadge');
  var roleNote = document.getElementById('roleNote');
  var memoForm = document.getElementById('memoForm');
  var memoInput = document.getElementById('memoInput');
  var memoAdd = document.getElementById('memoAdd');
  var memoList = document.getElementById('memoList');
  var memoEmpty = document.getElementById('memoEmpty');
  var memoMsg = document.getElementById('memoMsg');
  var memoRefresh = document.getElementById('memoRefresh');
  var memoCount = document.getElementById('memoCount');
  var pwSection = document.getElementById('pwSection');
  var pwForm = document.getElementById('pwForm');
  var pwNewAdmin = document.getElementById('newAdminPw');
  var pwNewGuest = document.getElementById('newGuestPw');
  var pwSubmit = document.getElementById('pwSubmit');
  var pwMsg = document.getElementById('pwMsg');

  if (!lockPanel || !vault || !form) return;

  var ready = false;        // 폴더 주소를 한 번만 풀어 두기 위한 표시
  var role = null;          // 'admin' | 'guest'
  var user = null;          // 익명 인증 사용자
  var todos = [];
  var busy = false;
  var saltCache = null;
  var fbReady = null;
  var authResolved = null;
  var sessionQueue = Promise.resolve();

  var ROLE_LABEL = { admin: '관리자', guest: '게스트' };
  var AUTHOR_LABEL = { admin: '관리자', guest: '게스트' };

  /* 폴더 분류: common(공통 자산·관리자 전용) · tosel · mcvc · hunryeon · olta */
  var CATS = ['common', 'tosel', 'hunryeon', 'olta', 'mcvc'];
  var CAT_LABEL = { common: '공통 자산', tosel: 'TOSEL', mcvc: '1st MCVC', hunryeon: '훈련도감', olta: '올타실험과학' };
  var matData = null;          // 복원한 DATA
  var matFilter = 'all';       // 현재 선택한 탭
  var subFilter = 'all';       // 공통 자산 하위 분류 탭(블로그 글·도전코너·검토 사이트·업무 포털·기타)

  /* ================= Firebase 연결 ================= */

  function ensureFB() {
    if (fbReady) return fbReady;
    fbReady = Promise.all([
      import('https://www.gstatic.com/firebasejs/' + FB_VERSION + '/firebase-app.js'),
      import('https://www.gstatic.com/firebasejs/' + FB_VERSION + '/firebase-auth.js'),
      import('https://www.gstatic.com/firebasejs/' + FB_VERSION + '/firebase-firestore.js')
    ]).then(function (mods) {
      var appMod = mods[0], authMod = mods[1], fsMod = mods[2];
      var app = appMod.initializeApp(FIREBASE_CONFIG);
      var fb = {
        authMod: authMod,
        fsMod: fsMod,
        auth: authMod.getAuth(app),
        db: fsMod.getFirestore(app)
      };
      return fb;
    }).catch(function (err) {
      fbReady = null;
      throw err;
    });
    return fbReady;
  }

  /* 저장된 로그인(익명 인증) 상태가 확정될 때까지 기다린다. */
  function authReady() {
    return ensureFB().then(function (fb) {
      if (authResolved) return authResolved;
      authResolved = new Promise(function (resolve) {
        var settled = false;
        var unsub = fb.authMod.onAuthStateChanged(fb.auth, function (u) {
          if (settled) return;
          settled = true;
          try { unsub(); } catch (e) {}
          resolve(u || null);
        });
      });
      return authResolved;
    });
  }

  function ensureUser() {
    return authReady().then(function (u) {
      if (u) { user = u; return u; }
      return ensureFB().then(function (fb) {
        return fb.authMod.signInAnonymously(fb.auth).then(function (cred) {
          user = cred.user;
          authResolved = Promise.resolve(user);
          return user;
        });
      });
    });
  }

  function isDenied(err) {
    var code = err && err.code ? String(err.code) : '';
    return code === 'permission-denied' || code.indexOf('permission-denied') >= 0;
  }

  /* 로그인(익명 인증) 확정 후 Firestore 작업 실행 */
  function withFB(fn) {
    return ensureUser().then(function () {
      return ensureFB().then(fn);
    });
  }

  /* ================= 비밀번호 확인 ================= */

  function getSalt() {
    if (saltCache) return Promise.resolve(saltCache);
    return ensureFB().then(function (fb) {
      return fb.fsMod.getDoc(fb.fsMod.doc(fb.db, 'library_settings', 'public'));
    }).then(function (snap) {
      if (!snap.exists()) throw new Error('no_settings');
      var salt = snap.data().salt;
      if (!salt) throw new Error('no_settings');
      saltCache = salt;
      return salt;
    });
  }

  function sha256(text) {
    if (!(window.crypto && window.crypto.subtle && window.crypto.subtle.digest)) {
      return Promise.reject(new Error('no_crypto'));
    }
    var bytes = new TextEncoder().encode(text);
    return window.crypto.subtle.digest('SHA-256', bytes).then(function (buf) {
      var arr = new Uint8Array(buf), out = '';
      for (var i = 0; i < arr.length; i++) out += ('0' + arr[i].toString(16)).slice(-2);
      return out;
    });
  }

  function hashPw(pw) {
    return getSalt().then(function (salt) { return sha256(salt + ':' + pw); });
  }

  /* 비번 → 해시 → 세션 문서 생성(보안 규칙이 저장된 해시와 대조) */
  function sessionOp(fn) {
    var run = function () { return fn(); };
    sessionQueue = sessionQueue.then(run, run);
    return sessionQueue;
  }

  function createSession(uid, nextRole, proof) {
    return sessionOp(function () {
      return ensureFB().then(function (fb) {
        return fb.fsMod.setDoc(fb.fsMod.doc(fb.db, 'library_sessions', uid), {
          role: nextRole,
          proof: proof,
          at: fb.fsMod.serverTimestamp()
        });
      });
    });
  }

  function verifyPassword(pw) {
    var uid = null;
    return ensureUser().then(function (u) {
      uid = u.uid;
      return hashPw(pw);
    }).then(function (proof) {
      return createSession(uid, 'admin', proof).then(function () {
        return 'admin';
      }, function (err) {
        if (!isDenied(err)) throw err;
        return createSession(uid, 'guest', proof).then(function () {
          return 'guest';
        }, function (err2) {
          if (isDenied(err2)) throw new Error('bad_password');
          throw err2;
        });
      });
    });
  }

  function removeSession() {
    var uid = user && user.uid;
    if (!uid) return;
    sessionOp(function () {
      return ensureFB().then(function (fb) {
        return fb.fsMod.deleteDoc(fb.fsMod.doc(fb.db, 'library_sessions', uid));
      });
    }).catch(function () { /* 무시 */ });
  }

  function deleteTodoDoc(id) {
    return withFB(function (fb) {
      return fb.fsMod.deleteDoc(fb.fsMod.doc(fb.db, 'library_todos', id));
    });
  }

  function updateTodoDoc(id, data) {
    return withFB(function (fb) {
      data.updatedAt = fb.fsMod.serverTimestamp();
      return fb.fsMod.updateDoc(fb.fsMod.doc(fb.db, 'library_todos', id), data);
    });
  }

  /* ================= 공용 할일 메모장 ================= */

  function fmtTime(v) {
    var d = null;
    if (v && typeof v.toDate === 'function') d = v.toDate();
    else if (v instanceof Date) d = v;
    if (!d) return '';
    var mm = ('0' + (d.getMonth() + 1)).slice(-2);
    var dd = ('0' + d.getDate()).slice(-2);
    var hh = ('0' + d.getHours()).slice(-2);
    var mi = ('0' + d.getMinutes()).slice(-2);
    return d.getFullYear() + '-' + mm + '-' + dd + ' ' + hh + ':' + mi;
  }

  function loadTodos(showLoading) {
    if (!role) return Promise.resolve();
    if (showLoading) setMemoMsg('불러오는 중…', 'ok');
    return withFB(function (fb) {
      var q = fb.fsMod.query(
        fb.fsMod.collection(fb.db, 'library_todos'),
        fb.fsMod.orderBy('createdAt', 'asc')
      );
      return fb.fsMod.getDocs(q);
    }).then(function (snap) {
      todos = [];
      snap.forEach(function (d) {
        var data = d.data() || {};
        todos.push({
          id: d.id,
          text: data.text || '',
          done: !!data.done,
          author: data.author || 'guest',
          created_at: fmtTime(data.createdAt)
        });
      });
      renderTodos();
      setMemoMsg('', '');
      if (showLoading) setMemoMsg('불러왔습니다.', 'ok');
    }).catch(function (err) {
      if (isDenied(err)) {
        lockAgain('로그인 정보가 만료되었습니다. 비밀번호를 다시 입력해 주세요.');
        return;
      }
      setMemoMsg(netError(err), 'err');
    });
  }

  function addTodo(text) {
    return withFB(function (fb) {
      return fb.fsMod.addDoc(fb.fsMod.collection(fb.db, 'library_todos'), {
        text: text,
        done: false,
        author: role,
        createdAt: fb.fsMod.serverTimestamp(),
        updatedAt: fb.fsMod.serverTimestamp()
      });
    });
  }

  /* ================= 화면 준비 ================= */

  function unwrap(blob) {
    var mixed = atob(blob), out = '';
    for (var i = 0; i < mixed.length; i++) {
      out += String.fromCharCode(mixed.charCodeAt(i) ^ KEY.charCodeAt(i % KEY.length));
    }
    return out;
  }

  function readData() {
    try {
      var raw = unwrap(DATA);
      var bytes = new Uint8Array(raw.length);
      for (var i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i) & 0xff;
      return JSON.parse(new TextDecoder().decode(bytes));
    } catch (e) {
      return null;
    }
  }

  /* 항목의 폴더 분류 — category 가 없으면 경로로 추정한다(예전 항목 호환). */
  function itemCategory(item) {
    var cat = item && item.category;
    if (cat === 'common' || cat === 'tosel' || cat === 'mcvc' || cat === 'hunryeon' || cat === 'olta') return cat;
    var href = (item && item.href) || '';
    if (href.indexOf('files/common') === 0) return 'common';
    if (href.indexOf('files/tosel') === 0) return 'tosel';
    if (href.indexOf('files/hunryeon') === 0) return 'hunryeon';
    if (href.indexOf('files/olta') === 0) return 'olta';
    return 'mcvc';
  }

  /* role: 'admin' 항목은 관리자만, 'guest'(기본)는 게스트도 볼 수 있다. */
  function itemAllowed(item) {
    if (!item || !item.href) return false;
    var need = item.role === 'admin' ? 'admin' : 'guest';
    if (need === 'admin') return role === 'admin';
    return role === 'admin' || role === 'guest';
  }

  function cardNode(item) {
    var card = document.createElement('a');
    card.className = 'lb-card';
    card.href = item.href;
    card.target = '_blank';
    card.rel = 'noopener noreferrer';
    if (item.download) card.setAttribute('download', item.download);

    var type = document.createElement('span');
    type.className = 'lb-card-type';
    type.textContent = item.type || 'FILE';

    var title = document.createElement('span');
    title.className = 'lb-card-title';
    title.textContent = item.title || '자료';

    card.appendChild(type);
    card.appendChild(title);

    if (item.desc) {
      var desc = document.createElement('span');
      desc.className = 'lb-card-desc';
      desc.textContent = item.desc;
      card.appendChild(desc);
    }
    if (item.download) {
      var dl = document.createElement('span');
      dl.className = 'lb-card-dl';
      dl.textContent = '⬇ PDF 다운로드';
      card.appendChild(dl);
    }
    return card;
  }

  /* 항목에 group 이 있으면 그 하위 그리드([data-grid="분류-그룹"])를, 없으면 분류의 기본 그리드를 쓴다.
     예: common 분류 + group:"keyring" → [data-grid="common-keyring"] */
  function gridOf(cat, group) {
    if (!matGroups) return null;
    if (group) {
      var sub = matGroups.querySelector('[data-grid="' + cat + '-' + group + '"]');
      if (sub) return sub;
    }
    return matGroups.querySelector('[data-grid="' + cat + '"]');
  }

  /* 현재 권한에 맞는 카드만 골라 폴더별로 그린다. */
  function renderMaterials() {
    if (!matGroups) return;
    var items = ((matData && matData.items) || []).filter(itemAllowed);
    var counts = { common: 0, tosel: 0, mcvc: 0, hunryeon: 0, olta: 0 };

    CATS.forEach(function (cat) {
      var grid = gridOf(cat);
      if (grid) grid.textContent = '';
    });
    /* 하위 그룹 그리드도 비운다(예: common-keyring). */
    Array.prototype.forEach.call(matGroups.querySelectorAll('.lb-grid[data-grid]'), function (grid) {
      grid.textContent = '';
    });

    items.forEach(function (item) {
      var cat = itemCategory(item);
      var grid = gridOf(cat, item.group);
      if (!grid) return;
      grid.appendChild(cardNode(item));
      counts[cat]++;
    });

    var keyringTitle = document.getElementById('keyringSubTitle');
    if (keyringTitle) {
      var keyringGrid = gridOf('common', 'keyring');
      keyringTitle.hidden = !(keyringGrid && keyringGrid.children.length);
    }

    /* 캐릭터 키링 시안 모음(2026-12-24) — 항목이 있을 때만 소제목을 보인다. */
    var charKeyringTitle = document.getElementById('charKeyringSubTitle');
    if (charKeyringTitle) {
      var charKeyringGrid = gridOf('common', 'charkeyring');
      charKeyringTitle.hidden = !(charKeyringGrid && charKeyringGrid.children.length);
    }

    if (matCount) {
      matCount.textContent = items.length ? items.length + '개' : '';
    }
    applyVisibility(counts);
  }

  /* 탭·권한·자료 유무에 따라 폴더 섹션을 보이거나 숨긴다. */
  function applyVisibility(counts) {
    if (!matGroups) return;
    var shown = 0;
    CATS.forEach(function (cat) {
      var sec = matGroups.querySelector('.lb-group[data-cat="' + cat + '"]');
      if (!sec) return;
      var count = counts ? counts[cat] : sec.querySelectorAll('.lb-card').length;
      var allowed = cat !== 'common' || role === 'admin';
      var want = matFilter === 'all' || matFilter === cat;
      var show = count > 0 && allowed && want;
      sec.hidden = !show;
      if (show) shown++;
    });
    if (matEmpty) matEmpty.hidden = shown > 0;
    applySubVisibility();
  }

  function setFilter(next) {
    matFilter = (next === 'common' || next === 'tosel' || next === 'mcvc' || next === 'hunryeon' || next === 'olta') ? next : 'all';
    if (matFilter === 'common' && role !== 'admin') matFilter = 'all';
    if (matTabs) {
      Array.prototype.forEach.call(matTabs.querySelectorAll('.lb-tab'), function (btn) {
        var on = btn.getAttribute('data-filter') === matFilter;
        btn.classList.toggle('is-on', on);
        btn.setAttribute('aria-selected', on ? 'true' : 'false');
      });
    }
    applyVisibility();
  }

  if (matTabs) {
    matTabs.addEventListener('click', function (event) {
      var btn = event.target.closest ? event.target.closest('.lb-tab') : null;
      if (!btn || !matTabs.contains(btn)) return;
      setFilter(btn.getAttribute('data-filter'));
    });
  }

  /* 공통 자산(관리자 전용) 하위 분류 — 블로그 글 / 도전코너 / 검토 사이트 / 업무 포털 / 기타.
     탭 하나를 누르면 해당 묶음만, '전체'는 다섯 묶음을 모두 보여 준다. */
  var SUBS = ['all', 'blog', 'challenge', 'review', 'portal', 'etc'];

  function applySubVisibility() {
    if (!commonTabs) return;
    Array.prototype.forEach.call(document.querySelectorAll('.lb-subsec'), function (sec) {
      var key = sec.getAttribute('data-sub');
      sec.hidden = !(subFilter === 'all' || subFilter === key);
    });
    Array.prototype.forEach.call(commonTabs.querySelectorAll('.lb-subtab'), function (btn) {
      var on = btn.getAttribute('data-sub') === subFilter;
      btn.classList.toggle('is-on', on);
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  }

  if (commonTabs) {
    commonTabs.addEventListener('click', function (event) {
      var btn = event.target.closest ? event.target.closest('.lb-subtab') : null;
      if (!btn || !commonTabs.contains(btn)) return;
      var next = btn.getAttribute('data-sub');
      subFilter = SUBS.indexOf(next) >= 0 ? next : 'all';
      applySubVisibility();
    });
  }

  function prepare() {
    if (ready) return;
    var data = readData();
    matData = data;
    if (data && data.folder) folderCard.setAttribute('href', data.folder);
    if (data && data.ecount && ecountCard) {
      ecountCard.setAttribute('href', data.ecount);
      ecountCard.hidden = false;
    }
    if (data && data.webhard && webhardCard) {
      webhardCard.setAttribute('href', data.webhard);
      webhardCard.hidden = false;
    }
    if (data && data.webhard && hunryeonWebhardLink) {
      hunryeonWebhardLink.setAttribute('href', data.webhard);
      hunryeonWebhardLink.hidden = false;
    }
    if (matSection) matSection.hidden = false;
    renderMaterials();
    ready = true;
  }

  /* ================= 잠금/해제 ================= */

  function rememberSession(nextRole) {
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({
        uid: (user && user.uid) || '',
        role: nextRole
      }));
    } catch (e) { /* 무시 */ }
  }

  function savedSession() {
    try {
      var raw = sessionStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (parsed && parsed.role && (parsed.role === 'admin' || parsed.role === 'guest')) return parsed;
    } catch (e) { /* 무시 */ }
    return null;
  }

  function openVault() {
    prepare();
    lockPanel.hidden = true;
    vault.hidden = false;
    vault.classList.add('is-in');
    renderRole();
    if (role === 'admin') loadTodos(true);
    var heading = document.getElementById('vaultTitle');
    if (heading) {
      heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
    }
  }

  function closeVault(silent) {
    vault.hidden = true;
    vault.classList.remove('is-in');
    lockPanel.hidden = false;
    removeSession();
    try { sessionStorage.removeItem(SESSION_KEY); } catch (e) { /* 무시 */ }
    role = null;
    matFilter = 'all';
    if (roleBadge) roleBadge.hidden = true;
    todos = [];
    memoList.textContent = '';
    memoMsg.textContent = '';
    memoMsg.className = 'lb-memo-msg';
    if (memoCount) memoCount.textContent = '';
    memoEmpty.hidden = true;
    pwSection.hidden = true;
    pwMsg.textContent = '';
    pwNewAdmin.value = '';
    pwNewGuest.value = '';
    msg.textContent = '';
    msg.className = 'lb-msg';
    input.value = '';
    input.removeAttribute('aria-invalid');
    if (!silent) input.focus();
  }

  function renderRole() {
    if (!role) return;
    var isAdmin = role === 'admin';
    if (roleBadge) {
      roleBadge.textContent = ROLE_LABEL[role] || '게스트';
      roleBadge.setAttribute('data-role', role);
      roleBadge.hidden = false;
    }
    if (roleNote) {
      roleNote.textContent = isAdmin
        ? '대표님 전용 관리자 권한 — 공통 자산과 브랜드 자료 전체를 열람·다운로드하실 수 있습니다.'
        : '원장님·선생님용 게스트 권한 — 수업·상담에 필요한 브랜드 자료를 열람·다운로드하실 수 있습니다.';
    }
    if (pwSection) pwSection.hidden = !isAdmin;
    if (memoSection) memoSection.hidden = !isAdmin;

    /* 공통 자산 탭은 관리자에게만 */
    var commonTab = matTabs ? matTabs.querySelector('.lb-tab[data-admin-only]') : null;
    if (commonTab) commonTab.hidden = !isAdmin;

    Array.prototype.forEach.call(document.querySelectorAll('.lb-step-admin'), function (el) { el.hidden = !isAdmin; });
    Array.prototype.forEach.call(document.querySelectorAll('.lb-step-guest'), function (el) { el.hidden = isAdmin; });

    renderMaterials();
    setFilter(matFilter === 'common' && !isAdmin ? 'all' : matFilter);
  }

  function fail(text) {
    msg.textContent = text;
    msg.className = 'lb-msg';
    input.setAttribute('aria-invalid', 'true');
    lockPanel.classList.remove('is-shake');
    void lockPanel.offsetWidth;
    lockPanel.classList.add('is-shake');
    input.select();
  }

  function lockAgain(text) {
    closeVault(true);
    if (text) {
      msg.textContent = text;
      msg.className = 'lb-msg';
    }
  }

  function netError(err) {
    var code = err && err.code ? String(err.code) : '';
    if (code === 'no_crypto') {
      return '이 브라우저에서는 보안 연결(https)이 아니어서 비밀번호를 확인할 수 없습니다. 주소를 그대로 열어 주세요.';
    }
    if (code === 'no_settings' || (err && err.message === 'no_settings')) {
      return '자료실 설정을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.';
    }
    return '지금 서버 연결이 지연되고 있습니다. 인터넷 상태를 확인한 뒤 다시 시도해 주세요.';
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var value = (input.value || '').trim();

    if (!value) {
      fail('비밀번호를 입력해 주세요.');
      return;
    }
    if (busy) return;

    busy = true;
    submit.disabled = true;
    msg.textContent = '확인 중…';
    msg.className = 'lb-msg is-ok';

    verifyPassword(value).then(function (nextRole) {
      busy = false;
      submit.disabled = false;
      input.value = '';
      input.removeAttribute('aria-invalid');
      msg.textContent = '';
      msg.className = 'lb-msg';
      role = nextRole;
      rememberSession(nextRole);
      openVault();
    }).catch(function (err) {
      busy = false;
      submit.disabled = false;
      if (err && err.message === 'bad_password') {
        fail('비밀번호가 맞지 않습니다. 다시 확인해 주세요.');
        return;
      }
      fail(netError(err));
    });
  });

  input.addEventListener('input', function () {
    if (msg.textContent) {
      msg.textContent = '';
      msg.className = 'lb-msg';
      input.removeAttribute('aria-invalid');
    }
  });

  if (relock) relock.addEventListener('click', function () { closeVault(false); });

  /* ================= 할일 목록 그리기 ================= */

  function setMemoMsg(text, kind) {
    memoMsg.textContent = text || '';
    memoMsg.className = 'lb-memo-msg' + (kind ? ' is-' + kind : '');
  }

  function renderTodos() {
    memoList.textContent = '';
    var open = 0;
    todos.forEach(function (todo) {
      if (!todo.done) open++;
      memoList.appendChild(todoItem(todo));
    });
    memoEmpty.hidden = todos.length > 0;
    if (memoCount) {
      memoCount.textContent = todos.length ? '남은 일 ' + open + ' / 전체 ' + todos.length : '';
    }
  }

  function todoItem(todo) {
    var li = document.createElement('li');
    li.className = 'lb-todo' + (todo.done ? ' is-done' : '');
    li.setAttribute('data-id', todo.id);

    var label = document.createElement('label');
    label.className = 'lb-todo-check';

    var box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = !!todo.done;
    box.setAttribute('aria-label', (todo.done ? '완료 취소: ' : '완료 표시: ') + todo.text);
    box.addEventListener('change', function () {
      toggleTodo(todo, box.checked);
    });

    var body = document.createElement('span');
    body.className = 'lb-todo-body';

    var text = document.createElement('span');
    text.className = 'lb-todo-text';
    text.textContent = todo.text;

    var meta = document.createElement('span');
    meta.className = 'lb-todo-meta';
    var who = AUTHOR_LABEL[todo.author] || '직원';
    meta.textContent = who + ' · ' + (todo.created_at || '').slice(5, 16);

    body.appendChild(text);
    body.appendChild(meta);

    label.appendChild(box);
    label.appendChild(body);
    li.appendChild(label);

    if (role === 'admin') {
      var actions = document.createElement('span');
      actions.className = 'lb-todo-actions';

      var edit = document.createElement('button');
      edit.type = 'button';
      edit.className = 'lb-todo-btn';
      edit.textContent = '수정';
      edit.addEventListener('click', function () { startEdit(li, todo); });

      var del = document.createElement('button');
      del.type = 'button';
      del.className = 'lb-todo-btn is-del';
      del.textContent = '삭제';
      del.addEventListener('click', function () { removeTodo(todo); });

      actions.appendChild(edit);
      actions.appendChild(del);
      li.appendChild(actions);
    }

    return li;
  }

  function toggleTodo(todo, done) {
    var previous = !!todo.done;
    todo.done = done;
    renderTodos();
    updateTodoDoc(todo.id, {
      done: done
    }).then(function () {
      setMemoMsg('', '');
    }).catch(function (err) {
      todo.done = previous;
      renderTodos();
      if (isDenied(err)) {
        lockAgain('로그인 정보가 만료되었습니다. 비밀번호를 다시 입력해 주세요.');
        return;
      }
      setMemoMsg(netError(err), 'err');
    });
  }

  function startEdit(li, todo) {
    var body = li.querySelector('.lb-todo-body');
    if (!body) return;
    body.textContent = '';

    var field = document.createElement('input');
    field.type = 'text';
    field.className = 'lb-todo-edit';
    field.maxLength = 300;
    field.value = todo.text;

    var row = document.createElement('span');
    row.className = 'lb-todo-editrow';

    var save = document.createElement('button');
    save.type = 'button';
    save.className = 'lb-todo-btn';
    save.textContent = '저장';

    var cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'lb-todo-btn';
    cancel.textContent = '취소';
    cancel.addEventListener('click', function () { loadTodos(false); });

    save.addEventListener('click', function () {
      var next = (field.value || '').trim();
      if (!next) { setMemoMsg('할일 내용을 입력해 주세요.', 'err'); return; }
      save.disabled = true;
      updateTodoDoc(todo.id, { text: next }).then(function () {
        save.disabled = false;
        todo.text = next;
        setMemoMsg('수정했습니다.', 'ok');
        loadTodos(false);
      }).catch(function (err) {
        save.disabled = false;
        if (isDenied(err)) {
          lockAgain('로그인 정보가 만료되었습니다. 비밀번호를 다시 입력해 주세요.');
          return;
        }
        setMemoMsg(netError(err), 'err');
      });
    });

    field.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); save.click(); }
      if (e.key === 'Escape') { e.preventDefault(); loadTodos(false); }
    });

    row.appendChild(field);
    row.appendChild(save);
    row.appendChild(cancel);
    body.appendChild(row);
    field.focus();
    field.select();
  }

  function removeTodo(todo) {
    if (!window.confirm('이 할일을 삭제할까요?\n\n' + todo.text)) return;
    deleteTodoDoc(todo.id).then(function () {
      todos = todos.filter(function (t) { return t.id !== todo.id; });
      renderTodos();
      setMemoMsg('삭제했습니다.', 'ok');
    }).catch(function (err) {
      if (isDenied(err)) {
        lockAgain('로그인 정보가 만료되었습니다. 비밀번호를 다시 입력해 주세요.');
        return;
      }
      setMemoMsg(netError(err), 'err');
      loadTodos(false);
    });
  }

  if (memoForm) {
    memoForm.addEventListener('submit', function (event) {
      event.preventDefault();
      if (!role) return;
      var text = (memoInput.value || '').trim();
      if (!text) {
        setMemoMsg('할일 내용을 입력해 주세요.', 'err');
        memoInput.focus();
        return;
      }
      memoAdd.disabled = true;
      memoInput.disabled = true;
      addTodo(text).then(function () {
        memoAdd.disabled = false;
        memoInput.disabled = false;
        memoInput.value = '';
        setMemoMsg('추가했습니다.', 'ok');
        loadTodos(false);
        memoInput.focus();
      }).catch(function (err) {
        memoAdd.disabled = false;
        memoInput.disabled = false;
        if (isDenied(err)) {
          lockAgain('로그인 정보가 만료되었습니다. 비밀번호를 다시 입력해 주세요.');
          return;
        }
        setMemoMsg(netError(err), 'err');
      });
    });
  }

  if (memoRefresh) {
    memoRefresh.addEventListener('click', function () {
      setMemoMsg('불러오는 중…', 'ok');
      loadTodos(false);
    });
  }

  /* ================= 관리자: 비밀번호 변경 ================= */

  if (pwForm) {
    pwForm.addEventListener('submit', function (event) {
      event.preventDefault();
      if (!role || role !== 'admin') return;
      var nextAdmin = (pwNewAdmin.value || '').trim();
      var nextGuest = (pwNewGuest.value || '').trim();

      if (!nextAdmin && !nextGuest) {
        pwMsg.textContent = '바꿀 비밀번호를 하나 이상 입력해 주세요.';
        pwMsg.className = 'lb-admin-msg is-err';
        return;
      }
      if ((nextAdmin && nextAdmin.length < 4) || (nextGuest && nextGuest.length < 4)) {
        pwMsg.textContent = '비밀번호는 4자 이상으로 정해 주세요.';
        pwMsg.className = 'lb-admin-msg is-err';
        return;
      }
      if (nextAdmin && nextGuest && nextAdmin === nextGuest) {
        pwMsg.textContent = '관리자와 게스트 비밀번호는 서로 달라야 합니다.';
        pwMsg.className = 'lb-admin-msg is-err';
        return;
      }

      pwSubmit.disabled = true;
      pwMsg.textContent = '변경 중…';
      pwMsg.className = 'lb-admin-msg is-ok';

      var jobs = [];
      if (nextAdmin) jobs.push(hashPw(nextAdmin).then(function (h) { return ['adminHash', h]; }));
      if (nextGuest) jobs.push(hashPw(nextGuest).then(function (h) { return ['guestHash', h]; }));

      Promise.all(jobs).then(function (pairs) {
        var payload = {};
        pairs.forEach(function (pair) { payload[pair[0]] = pair[1]; });
        return withFB(function (fb) {
          payload.updatedAt = fb.fsMod.serverTimestamp();
          return fb.fsMod.setDoc(fb.fsMod.doc(fb.db, 'library_settings', 'auth'), payload, { merge: true });
        });
      }).then(function () {
        pwSubmit.disabled = false;
        var names = [];
        if (nextAdmin) names.push('관리자');
        if (nextGuest) names.push('게스트');
        pwNewAdmin.value = '';
        pwNewGuest.value = '';
        if (nextAdmin) {
          /* 관리자 비번이 바뀌면 기존 관리자 세션은 모두 무효가 되므로 다시 입장한다. */
          lockAgain(names.join('·') + ' 비밀번호를 변경했습니다. 새 비밀번호로 다시 입장해 주세요.');
          return;
        }
        pwMsg.textContent = names.join('·') + ' 비밀번호를 변경했습니다. 게스트는 새 비밀번호로 다시 입장해 주세요.';
        pwMsg.className = 'lb-admin-msg is-ok';
      }).catch(function (err) {
        pwSubmit.disabled = false;
        if (isDenied(err)) {
          lockAgain('관리자 로그인이 만료되었습니다. 다시 입장해 주세요.');
          return;
        }
        pwMsg.textContent = netError(err);
        pwMsg.className = 'lb-admin-msg is-err';
      });
    });
  }

  /* ================= 훈련도감 · LG웹하드 아이디 복사 ================= */

  var hwIdEl = document.getElementById('hunryeonHwId');
  var hwCopy = document.getElementById('hunryeonHwCopy');
  var hwCopyMsg = document.getElementById('hunryeonHwCopyMsg');
  var hwCopyTimer = null;

  function setHwCopyMsg(text, kind) {
    if (!hwCopyMsg) return;
    hwCopyMsg.textContent = text || '';
    hwCopyMsg.className = 'lb-hw-msg' + (kind ? ' is-' + kind : '');
  }

  function resetHwCopy() {
    if (hwCopyTimer) { clearTimeout(hwCopyTimer); hwCopyTimer = null; }
    if (hwCopy) {
      hwCopy.textContent = '복사';
      hwCopy.classList.remove('is-done');
    }
    setHwCopyMsg('', '');
  }

  function hwCopySucceeded() {
    if (hwCopy) {
      hwCopy.textContent = '복사됨 ✓';
      hwCopy.classList.add('is-done');
    }
    setHwCopyMsg('아이디 hdogam을 복사했습니다. LG웹하드 게스트 ID 칸에 붙여넣어 주세요.', 'ok');
    if (hwCopyTimer) clearTimeout(hwCopyTimer);
    hwCopyTimer = setTimeout(resetHwCopy, 2600);
  }

  /* 복사 API를 쓸 수 없을 때(구형 브라우저·권한 차단) 임시 입력상자로 대신 복사한다. */
  function hwCopyFallback(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    ta.style.left = '-1000px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    var ok = false;
    try {
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, text.length);
      ok = document.execCommand('copy');
    } catch (e) {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }

  function hwCopyFailed(text) {
    if (hwCopyTimer) { clearTimeout(hwCopyTimer); hwCopyTimer = null; }
    if (hwCopy) {
      hwCopy.textContent = '복사';
      hwCopy.classList.remove('is-done');
    }
    setHwCopyMsg('자동으로 복사되지 않았습니다. 아이디 ' + text + ' 를 길게 눌러 직접 복사해 주세요.', 'err');
    /* 아이디 글자를 선택해 두어 바로 복사할 수 있게 한다. */
    try {
      if (hwIdEl && window.getSelection && document.createRange) {
        var range = document.createRange();
        range.selectNodeContents(hwIdEl);
        var sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
      }
    } catch (e) { /* 무시 */ }
  }

  if (hwCopy && hwIdEl) {
    hwCopy.addEventListener('click', function () {
      var text = (hwIdEl.textContent || '').trim() || 'hdogam';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(hwCopySucceeded, function () {
          if (hwCopyFallback(text)) hwCopySucceeded();
          else hwCopyFailed(text);
        });
        return;
      }
      if (hwCopyFallback(text)) hwCopySucceeded();
      else hwCopyFailed(text);
    });
  }

  /* ================= 다시 열 때 세션 확인 ================= */

  (function restore() {
    /* 홈페이지 등에서 library/?cat=olta 처럼 폴더를 지정해 열면 그 폴더를 먼저 보여 준다. */
    try {
      var want = new URLSearchParams(window.location.search).get('cat');
      if (want === 'tosel' || want === 'mcvc' || want === 'hunryeon' || want === 'olta') matFilter = want;
    } catch (e) { /* 무시 */ }
    var saved = savedSession();
    if (!saved) return;
    role = saved.role;
    openVault();
  })();

})();
