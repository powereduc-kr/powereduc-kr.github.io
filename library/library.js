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

  function gridOf(cat) {
    if (!matGroups) return null;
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

    items.forEach(function (item) {
      var cat = itemCategory(item);
      var grid = gridOf(cat);
      if (!grid) return;
      grid.appendChild(cardNode(item));
      counts[cat]++;
    });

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
