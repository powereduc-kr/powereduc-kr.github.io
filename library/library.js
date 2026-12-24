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
