/* =========================================================
   파워교육컨설팅 · 자료실(Staff Library)
   - 입장 비밀번호는 Apps Script 웹앱에서 확인합니다(페이지 소스에 비밀번호·해시 없음).
   - 드라이브 주소는 감싼 문자열로만 보관한다.
   - 자료를 추가할 때는 scripts/library_payload.py 를 실행해 DATA 값을 바꾼다.
   ========================================================= */
(function () {
  'use strict';

  /* ── Apps Script 웹앱 주소 (배포 후 채웁니다) ── */
  var API_URL = 'https://script.google.com/macros/s/AKfycbwGc799_8-OTD8ClQVpXaI_vBGUZEvU1yGE5qsYUoqJDh2azB2vz9G60LY8wdxBkTg/exec';

  var KEY = 'PEC-LIBRARY-2601';                 // DATA 복원 키
  var DATA = 'K2clQiAtJyBjaHtFRkJAQmpqbEk+IDQ3bzU2QlVaVR8zKi4CKDsrJCR9P0JeUlVDI2pyTiQBKmIjEQ5pWXJ9aQAOKEQ7cTs5EwsSewRbZ1Q/LhUPYGsnMS4nN1kQDBJZJDEzXnZmbTFsIjZfRldcHzUmLFgiPWwxLj92Dx4UR1QyLSJfKGt4cCkmLV1BDB8ePysvVGI+JzApMytJHFVfHzs3bEEjLis8Y357REZTXUJyfxhwMQ==';
  var AUTH = 'pec.library.auth.v2';             // {pw, role} — 탭을 닫으면 사라짐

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
  var auth = null;          // { pw, role }
  var todos = [];
  var busy = false;

  var ROLE_LABEL = { admin: '관리자', guest: '게스트' };
  var AUTHOR_LABEL = { admin: '관리자', guest: '게스트' };

  /* ================= 서버 통신 ================= */

  function postJson(payload) {
    if (!window.fetch || !API_URL) return Promise.reject(new Error('nofetch'));
    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 15000) : null;
    var opts = {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
      redirect: 'follow',
      cache: 'no-store',
      credentials: 'omit',
      referrerPolicy: 'no-referrer'
    };
    if (ctrl) opts.signal = ctrl.signal;
    return fetch(API_URL, opts).then(function (res) {
      return res.text();
    }).then(function (text) {
      if (timer) clearTimeout(timer);
      var data;
      try { data = JSON.parse(text); } catch (e) { throw new Error('bad_response'); }
      if (!data || typeof data.ok !== 'boolean') throw new Error('bad_response');
      return data;
    }, function (err) {
      if (timer) clearTimeout(timer);
      throw err;
    });
  }

  function query(payload) {
    var pairs = [];
    for (var k in payload) {
      if (!Object.prototype.hasOwnProperty.call(payload, k)) continue;
      if (payload[k] === undefined || payload[k] === null) continue;
      pairs.push(encodeURIComponent(k) + '=' + encodeURIComponent(String(payload[k])));
    }
    pairs.push('_t=' + Date.now());
    return API_URL + (API_URL.indexOf('?') < 0 ? '?' : '&') + pairs.join('&');
  }

  function getJson(payload) {
    if (!window.fetch || !API_URL) return Promise.reject(new Error('nofetch'));
    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 15000) : null;
    var opts = { method: 'GET', redirect: 'follow', cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' };
    if (ctrl) opts.signal = ctrl.signal;
    return fetch(query(payload), opts).then(function (res) {
      return res.text();
    }).then(function (text) {
      if (timer) clearTimeout(timer);
      var data;
      try { data = JSON.parse(text); } catch (e) { throw new Error('bad_response'); }
      if (!data || typeof data.ok !== 'boolean') throw new Error('bad_response');
      return data;
    }, function (err) {
      if (timer) clearTimeout(timer);
      throw err;
    });
  }

  function b64Json(text) {
    var bin = atob(text);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return JSON.parse(new TextDecoder().decode(bytes));
  }

  function frameGet(payload) {
    return new Promise(function (resolve, reject) {
      if (!API_URL) { reject(new Error('no_api')); return; }
      var token = 'f' + Date.now() + Math.floor(Math.random() * 1e6);
      var copy = {};
      for (var k in payload) {
        if (Object.prototype.hasOwnProperty.call(payload, k)) copy[k] = payload[k];
      }
      copy.transport = 'frame';
      copy.token = token;

      var iframe = document.createElement('iframe');
      iframe.setAttribute('aria-hidden', 'true');
      iframe.style.cssText = 'position:absolute;left:-9999px;top:0;width:1px;height:1px;border:0';
      var done = false;
      var timer = setTimeout(function () { stop(null); }, 15000);

      function onMessage(ev) {
        var d = ev && ev.data;
        if (!d || d.__pec !== token) return;
        var data = null;
        if (d.b64) { try { data = b64Json(d.b64); } catch (e) { data = null; } }
        else if (d.result) data = d.result;
        stop(data);
      }

      function stop(data) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        window.removeEventListener('message', onMessage);
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
        if (data && typeof data.ok === 'boolean') resolve(data);
        else reject(new Error('frame_failed'));
      }

      window.addEventListener('message', onMessage);
      iframe.src = query(copy);
      (document.body || document.head).appendChild(iframe);
    });
  }

  var cbSeq = 0;
  function jsonp(payload) {
    return new Promise(function (resolve, reject) {
      if (!API_URL) { reject(new Error('no_api')); return; }
      var name = '__pecLibCb' + (++cbSeq) + '_' + Math.floor(Math.random() * 1e6);
      var script = document.createElement('script');
      var done = false;
      var timer = setTimeout(function () { finish(null); }, 15000);

      function finish(data) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        try { delete window[name]; } catch (e) { window[name] = undefined; }
        if (script.parentNode) script.parentNode.removeChild(script);
        try {
          window.__pecDbg = window.__pecDbg || [];
          window.__pecDbg.push({ src: String(script.src || ''), data: data, api: API_URL, parent: !!script.parentNode });
        } catch (e3) {}
        if (data && typeof data.ok === 'boolean') resolve(data);
        else reject(new Error('jsonp_failed:' + (data && data.code ? data.code : 'null') + '@' + (script.src || '').slice(-70)));
      }

      window[name] = function (data) { finish(data); };

      script.onerror = function () { finish(null); };
      script.src = query(payloadWithCallback(payload, name));
      (document.body || document.head).appendChild(script);
    });
  }

  function payloadWithCallback(payload, name) {
    var copy = {};
    for (var k in payload) {
      if (Object.prototype.hasOwnProperty.call(payload, k)) copy[k] = payload[k];
    }
    copy.callback = name;
    return copy;
  }

  function jsonpRetry(payload, times) {
    return jsonp(payload).catch(function (e) {
      if (times > 1) {
        return new Promise(function (r) { setTimeout(r, 350); }).then(function () { return jsonpRetry(payload, times - 1); });
      }
      throw e;
    });
  }

  function api(action, params) {
    var payload = {};
    var k;
    if (params) { for (k in params) { if (Object.prototype.hasOwnProperty.call(params, k)) payload[k] = params[k]; } }
    payload.action = action;
    return frameGet(payload).catch(function (eF) {
      return getJson(payload).catch(function (e0) {
        return jsonpRetry(payload, 2).catch(function (e1) {
          return postJson(payload).catch(function (e2) {
            var err = new Error('network');
            err.detail = (eF && (eF.name + ':' + eF.message) || 'f') + ' / ' + (e0 && (e0.name + ':' + e0.message) || 'x') + ' / ' + (e1 && (e1.name + ':' + e1.message) || 'y') + ' / ' + (e2 && (e2.name + ':' + e2.message) || 'z');
            throw err;
          });
        });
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

  function remember(next) {
    auth = next;
    if (!next) {
      try { sessionStorage.removeItem(AUTH); } catch (e) {}
      return;
    }
    try { sessionStorage.setItem(AUTH, JSON.stringify(next)); } catch (e) {}
  }

  function savedAuth() {
    try {
      var raw = sessionStorage.getItem(AUTH);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (parsed && parsed.pw && parsed.role) return parsed;
    } catch (e) {}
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
    remember(null);
    todos = [];
    memoList.textContent = '';
    memoMsg.textContent = '';
    pwSection.hidden = true;
    pwMsg.textContent = '';
    pwNewAdmin.value = '';
    pwNewGuest.value = '';
    msg.textContent = silent ? '' : '';
    msg.className = 'lb-msg';
    input.value = '';
    input.removeAttribute('aria-invalid');
    if (!silent) input.focus();
  }

  function renderRole() {
    if (!roleBadge || !auth) return;
    roleBadge.textContent = ROLE_LABEL[auth.role] || '게스트';
    roleBadge.setAttribute('data-role', auth.role);
    roleBadge.hidden = false;
    if (pwSection) pwSection.hidden = auth.role !== 'admin';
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

  function netError(e) {
    var d = e && e.detail ? ' [diag ' + e.detail + ']' : '';
    return '지금 서버 연결이 지연되고 있습니다. 인터넷 상태를 확인한 뒤 다시 시도해 주세요.' + d;
  }

  function handleApiError(res, fallback) {
    if (res && res.code === 'bad_password') {
      lockAgain('비밀번호가 바뀌었거나 세션이 만료되었습니다. 다시 입력해 주세요.');
      return true;
    }
    return false;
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

    api('verify', { pw: value }).then(function (res) {
      busy = false;
      submit.disabled = false;
      if (res.ok && res.role) {
        input.removeAttribute('aria-invalid');
        msg.textContent = '';
        msg.className = 'lb-msg';
        remember({ pw: value, role: res.role });
        openVault();
      } else {
        fail(res && res.error ? res.error : '비밀번호가 맞지 않습니다. 다시 확인해 주세요.');
      }
    }).catch(function (err) {
      busy = false;
      submit.disabled = false;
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

  /* ================= 공용 할일 메모장 ================= */

  function setMemoMsg(text, kind) {
    memoMsg.textContent = text || '';
    memoMsg.className = 'lb-memo-msg' + (kind ? ' is-' + kind : '');
  }

  function loadTodos(showLoading) {
    if (!auth) return Promise.resolve();
    if (showLoading) setMemoMsg('불러오는 중…', 'ok');
    return api('list', { pw: auth.pw }).then(function (res) {
      if (!res.ok) {
        if (handleApiError(res)) return;
        setMemoMsg(res && res.error ? res.error : '할일을 불러오지 못했습니다.', 'err');
        return;
      }
      if (res.role && res.role !== auth.role) { auth.role = res.role; renderRole(); }
      todos = res.todos || [];
      renderTodos();
      setMemoMsg('', '');
      if (showLoading) setMemoMsg('불러왔습니다.', 'ok');
    }).catch(function () {
      setMemoMsg(netError(), 'err');
    });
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

    if (auth && auth.role === 'admin') {
      var actions = document.createElement('span');
      actions.className = 'lb-todo-actions';

      var edit = document.createElement('button');
      edit.type = 'button';
      edit.className = 'lb-todo-btn';
      edit.textContent = '수정';
      edit.addEventListener('click', function (_) { startEdit(li, todo); });

      var del = document.createElement('button');
      del.type = 'button';
      del.className = 'lb-todo-btn is-del';
      del.textContent = '삭제';
      del.addEventListener('click', function (_) { removeTodo(todo); });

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
    api('toggle', { pw: auth.pw, id: todo.id, done: done ? 'true' : 'false' }).then(function (res) {
      if (!res.ok) {
        todo.done = previous;
        renderTodos();
        if (handleApiError(res)) return;
        setMemoMsg(res && res.error ? res.error : '완료 표시를 바꾸지 못했습니다.', 'err');
        return;
      }
      setMemoMsg('', '');
    }).catch(function () {
      todo.done = previous;
      renderTodos();
      setMemoMsg(netError(), 'err');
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
      api('edit', { pw: auth.pw, id: todo.id, text: next }).then(function (res) {
        save.disabled = false;
        if (!res.ok) {
          if (handleApiError(res)) return;
          setMemoMsg(res && res.error ? res.error : '수정하지 못했습니다.', 'err');
          return;
        }
        todo.text = next;
        setMemoMsg('수정했습니다.', 'ok');
        loadTodos(false);
      }).catch(function () {
        save.disabled = false;
        setMemoMsg(netError(), 'err');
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
    api('delete', { pw: auth.pw, id: todo.id }).then(function (res) {
      if (!res.ok) {
        if (handleApiError(res)) return;
        setMemoMsg(res && res.error ? res.error : '삭제하지 못했습니다.', 'err');
        loadTodos(false);
        return;
      }
      todos = todos.filter(function (t) { return t.id !== todo.id; });
      renderTodos();
      setMemoMsg('삭제했습니다.', 'ok');
    }).catch(function () {
      setMemoMsg(netError(), 'err');
    });
  }

  if (memoForm) {
    memoForm.addEventListener('submit', function (event) {
      event.preventDefault();
      if (!auth) return;
      var text = (memoInput.value || '').trim();
      if (!text) {
        setMemoMsg('할일 내용을 입력해 주세요.', 'err');
        memoInput.focus();
        return;
      }
      memoAdd.disabled = true;
      memoInput.disabled = true;
      api('add', { pw: auth.pw, text: text }).then(function (res) {
        memoAdd.disabled = false;
        memoInput.disabled = false;
        if (!res.ok) {
          if (handleApiError(res)) return;
          setMemoMsg(res && res.error ? res.error : '할일을 추가하지 못했습니다.', 'err');
          return;
        }
        memoInput.value = '';
        setMemoMsg('추가했습니다.', 'ok');
        loadTodos(false);
        memoInput.focus();
      }).catch(function () {
        memoAdd.disabled = false;
        memoInput.disabled = false;
        setMemoMsg(netError(), 'err');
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
      if (!auth || auth.role !== 'admin') return;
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

      api('passwords', { pw: auth.pw, newAdmin: nextAdmin, newGuest: nextGuest }).then(function (res) {
        pwSubmit.disabled = false;
        if (!res.ok) {
          if (handleApiError(res)) return;
          pwMsg.textContent = res && res.error ? res.error : '비밀번호를 바꾸지 못했습니다.';
          pwMsg.className = 'lb-admin-msg is-err';
          return;
        }
        var changed = res.changed || [];
        var names = [];
        if (changed.indexOf('admin') >= 0) names.push('관리자');
        if (changed.indexOf('guest') >= 0) names.push('게스트');
        if (nextAdmin) remember({ pw: nextAdmin, role: 'admin' });
        pwNewAdmin.value = '';
        pwNewGuest.value = '';
        pwMsg.textContent = names.join('·') + ' 비밀번호를 변경했습니다. 이제 새 비밀번호로 입장하세요.';
        pwMsg.className = 'lb-admin-msg is-ok';
      }).catch(function () {
        pwSubmit.disabled = false;
        pwMsg.textContent = netError();
        pwMsg.className = 'lb-admin-msg is-err';
      });
    });
  }

  /* ================= 다시 열 때 세션 확인 ================= */

  (function restore() {
    var saved = savedAuth();
    if (!saved) return;
    api('verify', { pw: saved.pw }).then(function (res) {
      if (res.ok && res.role) {
        remember({ pw: saved.pw, role: res.role });
        openVault();
      } else {
        remember(null);
      }
    }).catch(function () {
      /* 연결이 안 되면 잠금 화면을 그대로 둔다 */
    });
  })();

  /* 임시 진단: 페이지 로드 직후 같은 코드 경로로 1회 호출 */
  window.__pecProbe = {};
  function probe(name, url) {
    fetch(url, { cache: 'no-store' }).then(function (r) { return r.text(); }).then(function (t) {
      window.__pecProbe[name] = { ok: true, len: t.length, head: t.slice(0, 40) };
    }).catch(function (e) {
      window.__pecProbe[name] = { ok: false, m: String(e) };
    });
  }
  probe('jsdelivr', 'https://cdn.jsdelivr.net/npm/htmx.org@1.9.12/package.json');
  probe('gapis', 'https://www.googleapis.com/discovery/v1/apis');
  probe('exec', API_URL + '?action=check');

  function probeScript(key, cbName) {
    var el = document.createElement('script');
    el.onload = function () { window.__pecProbe[key] = 'loaded'; };
    el.onerror = function () { window.__pecProbe[key] = 'onerror'; };
    window[cbName] = function (d) { window.__pecProbe[key] = 'callback ' + JSON.stringify(d).slice(0, 40); };
    el.src = API_URL + '?action=check&callback=' + cbName;
    document.body.appendChild(el);
  }
  probeScript('dynSimple', 'pecBootX');
  probeScript('dynUnder', '__pecBootY');

  api('check').then(function (d) {
    window.__pecAuto = { ok: true, d: d };
  }).catch(function (e) {
    window.__pecAuto = { ok: false, m: e && e.detail ? e.detail : String(e && e.message) };
  });
})();
