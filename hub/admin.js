/* =========================================================
   파워교육컨설팅 — /hub/admin.html (공동구매 관리자 화면)
   관리자 로그인 · 공동구매 등록/수정/마감/삭제 · 신청 내역 · 회원 목록
   ========================================================= */

const FB_VERSION = '10.12.2';
const ADMIN_EMAIL = 'admin@powereduc.local';
const APP_NAME = 'admin'; // 허브(기본 앱)와 로그인 세션을 분리

const state = {
  fb: null,
  fbError: null,
  user: null,
  groupbuys: [],
  orders: [],
  members: [],
  memberByUid: {},
  memberById: {},
  editingId: null,
  orderFilter: 'all',
  tab: 'gb',
  memberQuery: '',
};

/* ---------------- helpers ---------------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function digits(s) { return String(s || '').replace(/\D/g, ''); }

function tsToDate(v) {
  if (!v) return null;
  if (typeof v === 'string') { const d = new Date(v); return Number.isNaN(d.getTime()) ? null : d; }
  if (typeof v === 'object' && typeof v.toDate === 'function') return v.toDate();
  if (typeof v === 'object' && typeof v.seconds === 'number') return new Date(v.seconds * 1000);
  if (v instanceof Date) return v;
  return null;
}
function tsMillis(v) { const d = tsToDate(v); return d ? d.getTime() : 0; }

function pad2(n) { return String(n).padStart(2, '0'); }
function dateOnly(v) {
  const d = tsToDate(v);
  if (!d) return '-';
  return `${d.getFullYear()}.${pad2(d.getMonth() + 1)}.${pad2(d.getDate())}`;
}
function dateTime(v) {
  const d = tsToDate(v);
  if (!d) return '-';
  return `${d.getFullYear()}.${pad2(d.getMonth() + 1)}.${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}
function nowLocalIso() {
  const d = new Date();
  const off = -d.getTimezoneOffset();
  const sign = off >= 0 ? '+' : '-';
  const oh = pad2(Math.floor(Math.abs(off) / 60));
  const om = pad2(Math.abs(off) % 60);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}${sign}${oh}:${om}`;
}
function toLocalInput(dtLocal) {
  // "YYYY-MM-DD" -> 그 날 23:59:59 (KST 오프셋)
  if (!dtLocal) return '';
  const d = new Date(`${dtLocal}T23:59:59`);
  if (Number.isNaN(d.getTime())) return '';
  const off = -d.getTimezoneOffset();
  const sign = off >= 0 ? '+' : '-';
  const oh = pad2(Math.floor(Math.abs(off) / 60));
  const om = pad2(Math.abs(off) % 60);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T23:59:59${sign}${oh}:${om}`;
}
function isoToInput(v) {
  const d = tsToDate(v);
  if (!d) return '';
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}
// 마감일 입력: 숫자만 받아 2027-01-31 형태로 자동 정리
function formatDateTyping(raw) {
  const d = digits(raw).slice(0, 8);
  if (d.length <= 4) return d;
  if (d.length <= 6) return `${d.slice(0, 4)}-${d.slice(4)}`;
  return `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}`;
}
function validDateInput(v) {
  if (!v) return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00`);
  return !Number.isNaN(d.getTime()) && isoToInput(d.toISOString()) === v;
}

function toast(msg) {
  const wrap = $('#admToast');
  if (!wrap) return;
  const el = document.createElement('div');
  el.className = 'adm-toast';
  el.textContent = msg;
  wrap.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .3s'; }, 2400);
  setTimeout(() => el.remove(), 2800);
}

function showErr(el, msg) {
  if (!el) return;
  if (!msg) { el.hidden = true; el.textContent = ''; return; }
  el.textContent = msg;
  el.hidden = false;
}

function copyText(text) {
  if (navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(text).then(() => true).catch(() => fallbackCopy(text));
  }
  return Promise.resolve(fallbackCopy(text));
}
function fallbackCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { ok = false; }
  ta.remove();
  return ok;
}

function tsv(rows) {
  return rows.map((r) => r.map((c) => String(c ?? '').replace(/[\t\r\n]+/g, ' ')).join('\t')).join('\n');
}
function csvText(rows) {
  return rows.map((r) => r.map((c) => {
    const s = String(c ?? '');
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }).join(',')).join('\r\n');
}
function downloadCsv(name, rows) {
  const blob = new Blob(['\ufeff' + csvText(rows)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
function stamp() {
  const d = new Date();
  return `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}`;
}

/* ---------------- firebase ---------------- */
async function ensureFB() {
  if (state.fb) return state.fb;
  if (state.fbError) throw state.fbError;
  try {
    const mod = await import('./firebase-config.js');
    const cfg = mod.firebaseConfig || mod.default;
    if (!cfg || !cfg.apiKey || String(cfg.apiKey).includes('REPLACE')) throw new Error('CONFIG_MISSING');
    const [appMod, authMod, fsMod] = await Promise.all([
      import(`https://www.gstatic.com/firebasejs/${FB_VERSION}/firebase-app.js`),
      import(`https://www.gstatic.com/firebasejs/${FB_VERSION}/firebase-auth.js`),
      import(`https://www.gstatic.com/firebasejs/${FB_VERSION}/firebase-firestore.js`),
    ]);
    const app = appMod.initializeApp(cfg, APP_NAME);
    state.fb = {
      ...authMod,
      ...fsMod,
      app,
      auth: authMod.getAuth(app),
      db: fsMod.getFirestore(app),
    };
    state.fb.auth.setPersistence(authMod.browserLocalPersistence).catch(() => {});
    return state.fb;
  } catch (err) {
    state.fbError = err;
    throw err;
  }
}

function fbErrorMessage(err) {
  const code = err?.code || '';
  const table = {
    'auth/invalid-email': '계정 형식이 올바르지 않습니다.',
    'auth/missing password': '비밀번호를 입력해 주세요.',
    'auth/missing-password': '비밀번호를 입력해 주세요.',
    'auth/wrong-password': '비밀번호가 맞지 않습니다.',
    'auth/invalid-credential': '비밀번호가 맞지 않습니다.',
    'auth/user-not-found': '관리자 계정을 찾지 못했습니다.',
    'auth/too-many-requests': '시도가 너무 많습니다. 잠시 후 다시 시도해 주세요.',
    'auth/network-request-failed': '네트워크 연결을 확인해 주세요.',
    'permission-denied': '권한이 없습니다. 관리자로 로그인했는지 확인해 주세요.',
    'unavailable': '서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.',
  };
  return table[code] || '문제가 생겼습니다. 잠시 후 다시 시도해 주세요.';
}

/* ---------------- auth ---------------- */
async function init() {
  let fb;
  try { fb = await ensureFB(); } catch {
    $('#bootMsg').textContent = '회원 서비스에 연결하지 못했습니다. 잠시 후 새로고침해 주세요.';
    return;
  }
  fb.onAuthStateChanged(fb.auth, async (user) => {
    $('#bootMsg').hidden = true;
    const isAdmin = !!user && (user.email || '').toLowerCase() === ADMIN_EMAIL;
    state.user = isAdmin ? user : null;
    if (isAdmin) {
      $('#loginView').hidden = true;
      $('#appView').hidden = false;
      $('#logoutBtn').hidden = false;
      $('#whoChip').textContent = '관리자 · ' + ADMIN_EMAIL;
      await loadAll();
    } else {
      $('#loginView').hidden = false;
      $('#appView').hidden = true;
      $('#logoutBtn').hidden = true;
    }
  });
}

$('#loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const err = $('#loginErr');
  showErr(err, '');
  const btn = $('#loginSubmit');
  const raw = $('#admPw').value.trim();
  if (!raw) { showErr(err, '비밀번호를 입력해 주세요.'); return; }
  const pw = raw;
  btn.disabled = true;
  const original = btn.textContent;
  btn.textContent = '확인 중…';
  try {
    const fb = await ensureFB();
    const cred = await fb.signInWithEmailAndPassword(fb.auth, ADMIN_EMAIL, pw);
    if ((cred.user?.email || '').toLowerCase() !== ADMIN_EMAIL) {
      await fb.signOut(fb.auth);
      throw new Error('NOT_ADMIN');
    }
    $('#admPw').value = '';
    toast('관리자로 로그인했습니다.');
  } catch (error) {
    showErr(err, error.message === 'NOT_ADMIN' ? '관리자 계정이 아닙니다.' : fbErrorMessage(error));
  } finally {
    btn.disabled = false;
    btn.textContent = original;
  }
});

$('#logoutBtn').addEventListener('click', async () => {
  try {
    const fb = await ensureFB();
    await fb.signOut(fb.auth);
    state.groupbuys = []; state.orders = []; state.members = [];
    toast('로그아웃했습니다.');
  } catch { toast('로그아웃하지 못했습니다.'); }
});

/* ---------------- load ---------------- */
async function loadAll() {
  await Promise.all([loadGroupbuys(), loadMembers(), loadOrders()]);
  renderAll();
}

async function loadGroupbuys() {
  try {
    const fb = await ensureFB();
    const snap = await fb.getDocs(fb.collection(fb.db, 'groupbuys'));
    state.groupbuys = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => tsMillis(b.createdAt) - tsMillis(a.createdAt));
    showErr($('#gbListErr'), '');
  } catch (err) {
    showErr($('#gbListErr'), fbErrorMessage(err));
  }
}

async function loadOrders() {
  try {
    const fb = await ensureFB();
    const snap = await fb.getDocs(fb.collection(fb.db, 'groupbuy_orders'));
    state.orders = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => tsMillis(b.createdAt) - tsMillis(a.createdAt));
    showErr($('#ordersErr'), '');
  } catch (err) {
    showErr($('#ordersErr'), fbErrorMessage(err));
  }
}

async function loadMembers() {
  try {
    const fb = await ensureFB();
    const snap = await fb.getDocs(fb.collection(fb.db, 'members'));
    state.members = snap.docs
      .map((d) => ({ uid: d.id, ...d.data() }))
      .sort((a, b) => tsMillis(b.createdAt) - tsMillis(a.createdAt));
    state.memberByUid = {};
    state.memberById = {};
    state.members.forEach((m) => {
      state.memberByUid[m.uid] = m;
      if (m.id) state.memberById[m.id] = m;
    });
    showErr($('#membersErr'), '');
  } catch (err) {
    showErr($('#membersErr'), fbErrorMessage(err));
  }
}

/* ---------------- groupbuy state ---------------- */
function gbStateKey(g) {
  const end = tsToDate(g.deadline);
  if (g.status === 'closed') return 'closed';
  if (end && end.getTime() < Date.now()) return 'closed';
  if (g.status === 'soon') return 'soon';
  return 'open';
}
function gbStateLabel(g) {
  const k = gbStateKey(g);
  return k === 'open' ? '신청 중' : k === 'soon' ? '곧 시작' : '마감';
}
function ordersOf(gbId) {
  return state.orders.filter((o) => o.groupbuyId === gbId);
}

/* ---------------- render ---------------- */
function renderAll() {
  renderGroupbuys();
  renderOrderFilter();
  renderOrders();
  renderMembers();
  $('#nGb').textContent = String(state.groupbuys.length);
  $('#nOrders').textContent = String(state.orders.length);
  $('#nMembers').textContent = String(state.members.length);
}

function renderGroupbuys() {
  const box = $('#gbList');
  if (!state.groupbuys.length) {
    box.innerHTML = '<div class="adm-empty">아직 등록된 공동구매가 없습니다. 「새 공동구매 등록」으로 첫 건을 올려 주세요.</div>';
    return;
  }
  box.innerHTML = state.groupbuys.map((g, i) => {
    const key = gbStateKey(g);
    const n = ordersOf(g.id).length;
    const meta = [];
    if (g.deadline) meta.push(`<span>마감 <b>${esc(dateOnly(g.deadline))}</b></span>`);
    if (g.price) meta.push(`<span>가격 <b>${esc(g.price)}</b></span>`);
    if (g.minQty) meta.push(`<span>모집 <b>${esc(String(g.minQty))}명</b></span>`);
    meta.push(`<span>신청 <b>${n}건</b></span>`);
    if (g.link) meta.push(`<span><a href="${esc(g.link)}" target="_blank" rel="noopener" style="color:var(--gold);text-decoration:underline;text-underline-offset:2px">링크 열기</a></span>`);
    return `<div class="adm-row gb">
      <div>
        <div class="r-top">
          <div style="min-width:0">
            ${g.brand ? `<p class="r-brand">${esc(g.brand)}</p>` : ''}
            <p class="r-title">${esc(g.title || '(제목 없음)')}</p>
          </div>
          <span class="adm-chip ${key}">${esc(gbStateLabel(g))}</span>
        </div>
        ${g.description ? `<p class="r-desc clip">${esc(g.description)}</p>` : ''}
        ${g.details ? `<p class="r-desc clip" style="color:var(--muted)">${esc(g.details)}</p>` : ''}
        <div class="r-meta">${meta.join('')}</div>
      </div>
      <div>
        <div class="r-actions">
          <button class="adm-btn sm line" type="button" data-edit="${esc(g.id)}">수정</button>
          <button class="adm-btn sm ${key === 'open' ? 'danger' : 'line'}" type="button" data-toggle="${esc(g.id)}">${key === 'open' ? '마감하기' : '신청 중으로'}</button>
          <button class="adm-btn sm danger" type="button" data-del="${esc(g.id)}">삭제</button>
        </div>
        <p class="adm-mini" style="margin-top:8px;text-align:right">${esc(g.id)}</p>
      </div>
    </div>`;
  }).join('');

  $$('#gbList [data-edit]').forEach((b) => { b.onclick = () => openEdit(b.dataset.edit); });
  $$('#gbList [data-toggle]').forEach((b) => { b.onclick = () => toggleStatus(b.dataset.toggle); });
  $$('#gbList [data-del]').forEach((b) => { b.onclick = () => deleteGroupbuy(b.dataset.del); });
}

function renderOrderFilter() {
  const sel = $('#orderFilter');
  const cur = state.orderFilter;
  const seen = new Set();
  const opts = [`<option value="all">전체 공동구매 (${state.orders.length}건)</option>`];
  state.groupbuys.forEach((g) => {
    seen.add(g.id);
    const n = ordersOf(g.id).length;
    opts.push(`<option value="${esc(g.id)}">${esc(g.title || g.id)} (${n}건)</option>`);
  });
  const orphan = [];
  state.orders.forEach((o) => {
    if (o.groupbuyId && !seen.has(o.groupbuyId) && !orphan.includes(o.groupbuyId)) orphan.push(o.groupbuyId);
  });
  orphan.forEach((id) => {
    const n = ordersOf(id).length;
    opts.push(`<option value="${esc(id)}">(지난 공동구매) ${esc(id)} (${n}건)</option>`);
  });
  sel.innerHTML = opts.join('');
  if (cur !== 'all' && [...seen, ...orphan].includes(cur)) sel.value = cur;
  else { sel.value = 'all'; state.orderFilter = 'all'; }
}

function filteredOrders() {
  if (state.orderFilter === 'all') return state.orders;
  return state.orders.filter((o) => o.groupbuyId === state.orderFilter);
}

function orderRows(o) {
  const m = state.memberByUid[o.uid] || state.memberById[o.memberId] || null;
  const org = m ? [m.orgType, m.orgRole].filter(Boolean).join('·') : (o.orgType || '');
  const orgName = m ? (m.orgName || '') : (o.orgName || '');
  const 소속 = [org, orgName].filter(Boolean).join(' ');
  const title = o.title || (state.groupbuys.find((g) => g.id === o.groupbuyId)?.title || '');
  return {
    cells: [
      dateTime(o.createdAt),
      o.memberId || '',
      o.name || '',
      소속,
      o.phone || '',
      String(o.qty ?? 1),
      o.memo || '',
      title,
    ],
  };
}

function renderOrders() {
  const body = $('#ordersBody');
  const list = filteredOrders();
  if (!list.length) {
    body.innerHTML = '<tr><td class="empty" colspan="8">아직 신청 내역이 없습니다.</td></tr>';
    return;
  }
  const labels = ['신청일시', '아이디', '이름', '소속', '연락처', '수량', '메모', '공동구매'];
  body.innerHTML = list.map((o) => {
    const { cells } = orderRows(o);
    return `<tr>${cells.map((c, i) => {
      const cls = i === 5 ? ' class="num"' : i === 1 ? ' class="mono"' : '';
      return `<td data-label="${labels[i]}"${cls}>${esc(c)}</td>`;
    }).join('')}</tr>`;
  }).join('');
}

function renderMembers() {
  const body = $('#membersBody');
  const q = state.memberQuery.trim().toLowerCase();
  const list = q
    ? state.members.filter((m) => [m.id, m.name, m.orgName, m.phone, m.email]
      .filter(Boolean).join(' ').toLowerCase().includes(q))
    : state.members;
  if (!list.length) {
    body.innerHTML = `<tr><td class="empty" colspan="8">${q ? '검색 결과가 없습니다.' : '아직 가입한 회원이 없습니다.'}</td></tr>`;
    return;
  }
  const labels = ['아이디', '이름', '구분', '학원 / 학교명', '연락처', '이메일', '관심사', '가입일'];
  body.innerHTML = list.map((m) => {
    const cells = [
      m.id || '',
      m.name || '',
      [m.orgType, m.orgRole].filter(Boolean).join('·'),
      m.orgName || '',
      m.phone || '',
      m.email || '',
      Array.isArray(m.interests) ? m.interests.join(', ') : (m.interests || ''),
      dateOnly(m.createdAt),
    ];
    return `<tr>${cells.map((c, i) => {
      const cls = i === 0 ? ' class="mono"' : '';
      return `<td data-label="${labels[i]}"${cls}>${esc(c)}</td>`;
    }).join('')}</tr>`;
  }).join('');
}

/* ---------------- tabs ---------------- */
function setTab(tab) {
  state.tab = tab;
  $$('.adm-tabs button').forEach((b) => { b.setAttribute('aria-selected', b.dataset.tab === tab ? 'true' : 'false'); });
  $('#panelGb').hidden = tab !== 'gb';
  $('#panelOrders').hidden = tab !== 'orders';
  $('#panelMembers').hidden = tab !== 'members';
  const subs = {
    gb: '등록된 공동구매를 관리하고 신청·회원 현황을 확인합니다.',
    orders: '공동구매별 신청 회원 목록입니다.',
    members: '가입 회원 목록입니다.',
  };
  $('#headSub').textContent = subs[tab] || '';
}
$$('.adm-tabs button').forEach((b) => { b.onclick = () => setTab(b.dataset.tab); });

/* ---------------- groupbuy form ---------------- */
function openNew() {
  state.editingId = null;
  $('#gbFormTitle').textContent = '새 공동구매 등록';
  $('#gbSaveBtn').textContent = '등록하기';
  $('#fId').value = '';
  $('#fTitle').value = '';
  $('#fBrand').value = '';
  $('#fStatus').value = 'open';
  $('#fDeadline').value = '';
  $('#fMinQty').value = '';
  $('#fPrice').value = '';
  $('#fDesc').value = '';
  $('#fDetails').value = '';
  $('#fLink').value = '';
  showErr($('#gbFormErr'), '');
  $('#gbFormCard').hidden = false;
  setTimeout(() => $('#fTitle').focus({ preventScroll: true }), 60);
  $('#gbFormCard').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function openEdit(id) {
  const g = state.groupbuys.find((x) => x.id === id);
  if (!g) return;
  state.editingId = id;
  $('#gbFormTitle').textContent = '공동구매 수정';
  $('#gbSaveBtn').textContent = '수정 저장';
  $('#fId').value = id;
  $('#fTitle').value = g.title || '';
  $('#fBrand').value = g.brand || '';
  $('#fStatus').value = g.status || 'open';
  $('#fDeadline').value = isoToInput(g.deadline);
  $('#fMinQty').value = g.minQty ? String(g.minQty) : '';
  $('#fPrice').value = g.price || '';
  $('#fDesc').value = g.description || '';
  $('#fDetails').value = g.details || '';
  $('#fLink').value = g.link || '';
  showErr($('#gbFormErr'), '');
  $('#gbFormCard').hidden = false;
  setTimeout(() => $('#fTitle').focus({ preventScroll: true }), 60);
  $('#gbFormCard').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

$('#newGbBtn').onclick = () => { setTab('gb'); openNew(); };
$('#gbCancelBtn').onclick = () => {
  $('#gbFormCard').hidden = true;
  state.editingId = null;
  showErr($('#gbFormErr'), '');
};

$('#fDeadline').addEventListener('input', () => {
  const el = $('#fDeadline');
  const atEnd = el.selectionStart === el.value.length;
  el.value = formatDateTyping(el.value);
  if (atEnd) { try { el.setSelectionRange(el.value.length, el.value.length); } catch { } }
});

$('#gbForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const err = $('#gbFormErr');
  showErr(err, '');
  const btn = $('#gbSaveBtn');
  const title = $('#fTitle').value.trim();
  if (!title) { showErr(err, '제목을 입력해 주세요.'); $('#fTitle').focus(); return; }

  const link = $('#fLink').value.trim();
  if (link && !/^https?:\/\//i.test(link)) { showErr(err, '링크는 http:// 또는 https:// 로 시작해야 합니다.'); return; }

  const minQtyRaw = $('#fMinQty').value.trim();
  const minQty = minQtyRaw ? Number(minQtyRaw) : null;

  const deadlineInput = $('#fDeadline').value.trim();
  if (!validDateInput(deadlineInput)) {
    showErr(err, '마감일은 예: 2027-01-31 처럼 숫자 8자리로 넣어 주세요.');
    $('#fDeadline').focus();
    return;
  }

  const payload = {
    title: title.slice(0, 120),
    brand: $('#fBrand').value.trim().slice(0, 40),
    status: $('#fStatus').value,
    deadline: toLocalInput(deadlineInput),
    price: $('#fPrice').value.trim().slice(0, 120),
    minQty: Number.isFinite(minQty) ? minQty : null,
    description: $('#fDesc').value.trim().slice(0, 400),
    details: $('#fDetails').value.trim().slice(0, 2000),
    link,
    updatedAt: nowLocalIso(),
  };

  btn.disabled = true;
  const original = btn.textContent;
  btn.textContent = '저장 중…';
  try {
    const fb = await ensureFB();
    if (state.editingId) {
      await fb.updateDoc(fb.doc(fb.db, 'groupbuys', state.editingId), payload);
      toast('수정했습니다.');
    } else {
      await fb.addDoc(fb.collection(fb.db, 'groupbuys'), { ...payload, createdAt: nowLocalIso(), joined: 0 });
      toast('공동구매를 등록했습니다.');
    }
    $('#gbFormCard').hidden = true;
    state.editingId = null;
    await loadGroupbuys();
    renderAll();
  } catch (error) {
    showErr(err, fbErrorMessage(error));
  } finally {
    btn.disabled = false;
    btn.textContent = original;
  }
});

async function toggleStatus(id) {
  const g = state.groupbuys.find((x) => x.id === id);
  if (!g) return;
  const next = gbStateKey(g) === 'open' ? 'closed' : 'open';
  try {
    const fb = await ensureFB();
    await fb.updateDoc(fb.doc(fb.db, 'groupbuys', id), { status: next, updatedAt: nowLocalIso() });
    toast(next === 'closed' ? '마감으로 바꿨습니다.' : '신청 중으로 되돌렸습니다.');
    await loadGroupbuys();
    renderAll();
  } catch (err) { toast(fbErrorMessage(err)); }
}

async function deleteGroupbuy(id) {
  const g = state.groupbuys.find((x) => x.id === id);
  if (!g) return;
  const n = ordersOf(id).length;
  const msg = `「${g.title || id}」 공동구매를 삭제할까요?\n\n` +
    (n ? `신청 내역 ${n}건은 남아 있습니다(신청 내역 탭에서 계속 확인 가능).\n` : '') +
    '삭제하면 허브 공동구매 목록에서 바로 사라집니다.';
  if (!window.confirm(msg)) return;
  try {
    const fb = await ensureFB();
    await fb.deleteDoc(fb.doc(fb.db, 'groupbuys', id));
    toast('삭제했습니다.');
    await loadGroupbuys();
    renderAll();
  } catch (err) { toast(fbErrorMessage(err)); }
}

/* ---------------- reload buttons ---------------- */
$('#reloadGbBtn').onclick = async () => { await loadGroupbuys(); renderAll(); toast('목록을 새로 불러왔습니다.'); };
$('#reloadOrdersBtn').onclick = async () => { await loadOrders(); await loadMembers(); renderAll(); toast('신청 내역을 새로 불러왔습니다.'); };
$('#reloadMembersBtn').onclick = async () => { await loadMembers(); renderAll(); toast('회원 목록을 새로 불러왔습니다.'); };

$('#orderFilter').onchange = () => {
  state.orderFilter = $('#orderFilter').value;
  renderOrders();
};

$('#memberSearch').oninput = () => {
  state.memberQuery = $('#memberSearch').value;
  renderMembers();
};

/* ---------------- copy / csv ---------------- */
const ORDER_HEAD = ['신청일시', '아이디', '이름', '소속', '연락처', '수량', '메모', '공동구매'];
function orderTable() {
  return [ORDER_HEAD, ...filteredOrders().map((o) => orderRows(o).cells)];
}
$('#copyOrdersBtn').onclick = async () => {
  const rows = orderTable();
  if (rows.length <= 1) { toast('복사할 신청 내역이 없습니다.'); return; }
  const ok = await copyText(tsv(rows));
  toast(ok ? '표를 복사했습니다. 엑셀·시트에 붙여 넣으세요.' : '복사하지 못했습니다.');
};
$('#csvOrdersBtn').onclick = () => {
  const rows = orderTable();
  if (rows.length <= 1) { toast('저장할 신청 내역이 없습니다.'); return; }
  downloadCsv(`공동구매_신청내역_${stamp()}.csv`, rows);
  toast('CSV 파일을 저장했습니다.');
};

const MEMBER_HEAD = ['아이디', '이름', '구분', '학원/학교명', '연락처', '이메일', '관심사', '가입일'];
function memberTable() {
  const q = state.memberQuery.trim().toLowerCase();
  const list = q
    ? state.members.filter((m) => [m.id, m.name, m.orgName, m.phone, m.email]
      .filter(Boolean).join(' ').toLowerCase().includes(q))
    : state.members;
  return [MEMBER_HEAD, ...list.map((m) => [
    m.id || '', m.name || '',
    [m.orgType, m.orgRole].filter(Boolean).join('·'),
    m.orgName || '', m.phone || '', m.email || '',
    Array.isArray(m.interests) ? m.interests.join(', ') : (m.interests || ''),
    dateOnly(m.createdAt),
  ])];
}
$('#copyMembersBtn').onclick = async () => {
  const rows = memberTable();
  if (rows.length <= 1) { toast('복사할 회원이 없습니다.'); return; }
  const ok = await copyText(tsv(rows));
  toast(ok ? '표를 복사했습니다. 엑셀·시트에 붙여 넣으세요.' : '복사하지 못했습니다.');
};
$('#csvMembersBtn').onclick = () => {
  const rows = memberTable();
  if (rows.length <= 1) { toast('저장할 회원이 없습니다.'); return; }
  downloadCsv(`허브회원_${stamp()}.csv`, rows);
  toast('CSV 파일을 저장했습니다.');
};

/* ---------------- go ---------------- */
init();
