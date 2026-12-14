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
  var matGrid = document.getElementById('matGrid');
  var relock = document.getElementById('relock');

  var roleBadge = document.getElementById('roleBadge');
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

  function buildCards(data) {
    var items = (data && data.items) || [];
    if (!items.length) return;
    matGrid.textContent = '';
    items.forEach(function (item) {
      if (!item || !item.href) return;
      var card = document.createElement('a');
      card.className = 'lb-card';
      card.href = item.href;
      card.target = '_blank';
      card.rel = 'noopener noreferrer';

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
      matGrid.appendChild(card);
    });
    matSection.hidden = !matGrid.children.length;
  }

  function prepare() {
    if (ready) return;
    var data = readData();
    if (data && data.folder) folderCard.setAttribute('href', data.folder);
    if (data && data.ecount && ecountCard) {
      ecountCard.setAttribute('href', data.ecount);
      ecountCard.hidden = false;
    }
    if (data && data.webhard && webhardCard) {
      webhardCard.setAttribute('href', data.webhard);
      webhardCard.hidden = false;
    }
    if (data) buildCards(data);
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
    loadTodos(true);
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
    if (!roleBadge || !role) return;
    roleBadge.textContent = ROLE_LABEL[role] || '게스트';
    roleBadge.setAttribute('data-role', role);
    roleBadge.hidden = false;
    if (pwSection) pwSection.hidden = role !== 'admin';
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
    var saved = savedSession();
    if (!saved) return;
    role = saved.role;
    openVault();
  })();

})();
