/* =========================================================
   파워교육컨설팅 · 자료실(Staff Library)
   - 비밀번호는 해시로만 비교하고, 드라이브 주소는 감싼 문자열로만 보관한다.
   - 자료를 추가할 때는 scripts/library_payload.py 를 실행해 DATA 값을 바꾼다.
   ========================================================= */
(function () {
  'use strict';

  var SALT = 'pec-library-v1|';                 // 비밀번호 앞에 붙는 문자열
  var HASH = '25b19720337a74e5a3a1a9a174292e8e3bbe5efa45491279b50b950a719a1152';
  var KEY = 'PEC-LIBRARY-2601';                 // DATA 복원 키
  var DATA = 'K2clQiAtJyBjaHtFRkJAQmpqbEk+IDQ3bzU2QlVaVR8zKi4CKDsrJCR9P0JeUlVDI2pyTiQBKmIjEQ5pWXJ9aQAOKEQ7cTs5EwsSewRbZ1Q/LhUPYGsnMS4nN1kQDBJZJDEzXnZmbTFsIjZfRldcHzUmLFgiPWwxLj92Dx4UR1QyLSJfKGt4cCkmLV1BDB8ePysvVGI+JzApMytJHFVfHzs3bEEjLis8Y357REZTXUJyfxhwMQ==';
  var STORE = 'pec.library.open';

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

  if (!lockPanel || !vault || !form) return;

  var ready = false;   // 폴더 주소를 한 번만 풀어 두기 위한 표시

  function hex(buffer) {
    var bytes = new Uint8Array(buffer), out = '';
    for (var i = 0; i < bytes.length; i++) {
      out += ('0' + bytes[i].toString(16)).slice(-2);
    }
    return out;
  }

  function digest(text) {
    if (!window.crypto || !window.crypto.subtle) {
      return Promise.reject(new Error('nocrypto'));
    }
    return window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)).then(hex);
  }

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
    /* 훈련도감 이카운트 바로가기: 잠금 해제 뒤에만 주소를 넣고 보여 준다 */
    if (data && data.ecount && ecountCard) {
      ecountCard.setAttribute('href', data.ecount);
      ecountCard.hidden = false;
    }
    /* 훈련도감 웹하드 바로가기도 잠금 해제 뒤에만 주소를 넣고 보여 준다 */
    if (data && data.webhard && webhardCard) {
      webhardCard.setAttribute('href', data.webhard);
      webhardCard.hidden = false;
    }
    if (data) buildCards(data);
    ready = true;
  }

  function openVault(remember) {
    prepare();
    lockPanel.hidden = true;
    vault.hidden = false;
    vault.classList.add('is-in');
    if (remember) {
      try { sessionStorage.setItem(STORE, '1'); } catch (e) {}
    }
    var heading = document.getElementById('vaultTitle');
    if (heading) {
      heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
    }
  }

  function closeVault() {
    vault.hidden = true;
    vault.classList.remove('is-in');
    lockPanel.hidden = false;
    msg.textContent = '';
    msg.className = 'lb-msg';
    input.value = '';
    input.removeAttribute('aria-invalid');
    try { sessionStorage.removeItem(STORE); } catch (e) {}
    input.focus();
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

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var value = (input.value || '').trim();

    if (!value) {
      fail('비밀번호를 입력해 주세요.');
      return;
    }

    submit.disabled = true;
    msg.textContent = '';
    msg.className = 'lb-msg';

    digest(SALT + value).then(function (hash) {
      submit.disabled = false;
      if (hash === HASH) {
        input.removeAttribute('aria-invalid');
        msg.textContent = '';
        openVault(true);
      } else {
        fail('비밀번호가 맞지 않습니다. 다시 확인해 주세요.');
      }
    }).catch(function () {
      submit.disabled = false;
      fail('이 브라우저에서는 보안 연결(https)에서만 확인할 수 있습니다.');
    });
  });

  input.addEventListener('input', function () {
    if (msg.textContent) {
      msg.textContent = '';
      input.removeAttribute('aria-invalid');
    }
  });

  relock.addEventListener('click', closeVault);

  /* 같은 탭에서 새로 고칠 때는 다시 입력하지 않도록 */
  try {
    if (sessionStorage.getItem(STORE) === '1') openVault(false);
  } catch (e) {}
})();
