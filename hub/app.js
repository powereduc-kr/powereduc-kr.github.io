/* =========================================================
   파워교육컨설팅 — 소식·회원 허브 (/hub/) app.js
   피드 렌더링 + 회원(아이디 자동 발급) + 소통 + 공동구매
   ========================================================= */

const FB_VERSION = '10.12.2';
const MEMBER_EMAIL_DOMAIN = 'members.powereduc-kr.github.io';
const PW_PREFIX = 'pec-';
const ID_PREFIX = 'P';
const ID_BASE = 1000;

const INTERESTS = [
  '매쓰프로(수학)',
  '훈련도감(국어)',
  '삼육잉글랩·토셀(영어)',
  '리드AI(문해력)',
  '올타실험과학',
  '학쫑프로(입시)',
  '쌤페이지',
  'MCVC 해외비전투어',
  '콘텐츠 공동구매',
  '교육뉴스·설명회 안내',
];

const ROLES = {
  학원: ['학원장', '부원장', '강사·선생님', '학부모', '학생'],
  학교: ['학교장', '부장', '선생님', '학부모', '학생'],
  기타: ['기관 관계자', '학부모', '학생', '일반', '기타 문의'],
};

const state = {
  feed: null,
  user: null,
  member: null,
  posts: [],
  groupbuys: [],
  orders: [],
  postCat: 'all',
  feedCat: 'all',
  search: '',
  fb: null,
  fbError: null,
  booted: false,
  gbLoaded: false,
};

/* ---------------- helpers ---------------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function toast(msg) {
  const wrap = $('#toastWrap');
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  wrap.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .3s'; }, 2400);
  setTimeout(() => el.remove(), 2800);
}

function relTime(iso) {
  if (!iso) return '';
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return '';
  const diff = Date.now() - t;
  const min = Math.floor(diff / 60000);
  if (min < 1) return '방금 전';
  if (min < 60) return `${min}분 전`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}시간 전`;
  const day = Math.floor(hr / 24);
  if (day < 8) return `${day}일 전`;
  const d = new Date(t);
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
}

function dateOnly(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
}

function tsToDate(v) {
  if (!v) return null;
  if (typeof v === 'string') { const d = new Date(v); return Number.isNaN(d.getTime()) ? null : d; }
  if (typeof v === 'object' && typeof v.toDate === 'function') return v.toDate();
  if (typeof v === 'object' && typeof v.seconds === 'number') return new Date(v.seconds * 1000);
  if (v instanceof Date) return v;
  return null;
}
function tsMillis(v) { const d = tsToDate(v); return d ? d.getTime() : 0; }

const digits = (s) => String(s || '').replace(/\D/g, '');
const phoneMid4 = (phone) => digits(phone).slice(-8, -4);
const formatPhone = (v) => {
  const d = digits(v).slice(0, 11);
  if (d.length < 4) return d;
  if (d.length < 8) return `${d.slice(0, 3)}-${d.slice(3)}`;
  return `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`;
};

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

/* ---------------- sheets ---------------- */
let lastFocus = null;
function openSheet(id) {
  lastFocus = document.activeElement;
  const el = $('#' + id);
  if (!el) return;
  el.hidden = false;
  document.body.style.overflow = 'hidden';
  const first = el.querySelector('input:not([type=radio]):not([readonly]), textarea, select');
  if (first) setTimeout(() => first.focus({ preventScroll: true }), 120);
}
function closeSheet(el) {
  const wrap = typeof el === 'string' ? $('#' + el) : el;
  if (!wrap) return;
  wrap.hidden = true;
  if (!$('.sheet-wrap:not([hidden])')) document.body.style.overflow = '';
  if (lastFocus?.focus) lastFocus.focus({ preventScroll: true });
}
function closeAllSheets() {
  $$('.sheet-wrap').forEach((s) => { s.hidden = true; });
  document.body.style.overflow = '';
}

document.addEventListener('click', (e) => {
  const closer = e.target.closest('[data-close]');
  if (closer) { closeSheet(closer.closest('.sheet-wrap')); return; }
  const opener = e.target.closest('[data-open]');
  if (opener) {
    const map = { login: 'sheetLogin', join: 'sheetJoin' };
    const id = map[opener.dataset.open];
    if (id) { if (state.user?.email) { location.hash = '#me'; return; } openSheet(id); }
    return;
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const open = $$('.sheet-wrap').filter((s) => !s.hidden).pop();
    if (open) closeSheet(open);
  }
});

/* ---------------- firebase ---------------- */
async function ensureFB() {
  if (state.fb) return state.fb;
  if (state.fbError) throw state.fbError;
  try {
    const mod = await import('./firebase-config.js');
    const cfg = mod.firebaseConfig || mod.default;
    if (!cfg || !cfg.apiKey || String(cfg.apiKey).includes('REPLACE')) {
      throw new Error('CONFIG_MISSING');
    }
    const [appMod, authMod, fsMod] = await Promise.all([
      import(`https://www.gstatic.com/firebasejs/${FB_VERSION}/firebase-app.js`),
      import(`https://www.gstatic.com/firebasejs/${FB_VERSION}/firebase-auth.js`),
      import(`https://www.gstatic.com/firebasejs/${FB_VERSION}/firebase-firestore.js`),
    ]);
    const app = appMod.initializeApp(cfg);
    state.fb = {
      ...authMod,
      ...fsMod,
      app,
      auth: authMod.getAuth(app),
      db: fsMod.getFirestore(app),
    };
    return state.fb;
  } catch (err) {
    state.fbError = err;
    throw err;
  }
}

function fbErrorMessage(err) {
  const code = err?.code || '';
  const table = {
    'auth/invalid-email': '아이디 형식이 올바르지 않습니다.',
    'auth/missing-password': '비밀번호를 입력해 주세요.',
    'auth/wrong-password': '비밀번호가 맞지 않습니다. 초기 비밀번호는 휴대폰 번호 가운데 4자리입니다.',
    'auth/invalid-credential': '아이디 또는 비밀번호가 맞지 않습니다. 초기 비밀번호는 휴대폰 번호 가운데 4자리입니다.',
    'auth/user-not-found': '등록된 회원 아이디가 아닙니다. 아이디(P2026…)를 확인해 주세요.',
    'auth/too-many-requests': '시도가 너무 많습니다. 잠시 후 다시 시도해 주세요.',
    'auth/network-request-failed': '네트워크 연결을 확인해 주세요.',
    'auth/email-already-in-use': '이미 사용 중인 아이디입니다. 다시 시도해 주세요.',
    'auth/weak-password': '비밀번호가 너무 짧습니다.',
    'auth/provider-already-linked': '이미 연결된 계정입니다.',
    'auth/requires-recent-login': '보안을 위해 다시 로그인한 뒤 변경해 주세요.',
    'permission-denied': '권한이 없습니다. 로그인 상태를 확인해 주세요.',
    'unavailable': '서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.',
  };
  if (code === 'CONFIG_MISSING' || err?.message === 'CONFIG_MISSING') {
    return '회원 서비스가 아직 연결되지 않았습니다. 곧 열립니다.';
  }
  return table[code] || '문제가 생겼습니다. 잠시 후 다시 시도해 주세요.';
}

async function initAuth() {
  let fb;
  try { fb = await ensureFB(); } catch { renderAuthUI(); return; }
  fb.onAuthStateChanged(fb.auth, async (user) => {
    state.user = user;
    state.member = null;
    if (user && user.email) {
      try {
        const snap = await fb.getDoc(fb.doc(fb.db, 'members', user.uid));
        if (snap.exists()) state.member = { uid: user.uid, ...snap.data() };
      } catch (err) { console.warn('member load failed', err); }
    }
    renderAuthUI();
    if (route() === 'me') renderMe();
    if (route() === 'talk') loadPosts();
    if (route() === 'groupbuy') loadOrders();
  });
}

/* ---------------- ID ---------------- */
function buildMemberId(seq, when = new Date()) {
  const y = when.getFullYear();
  const m = String(when.getMonth() + 1).padStart(2, '0');
  return `${ID_PREFIX}${y}${m}${seq}`;
}
function monthKey(when = new Date()) {
  return `members_${when.getFullYear()}${String(when.getMonth() + 1).padStart(2, '0')}`;
}

/* ---------------- signup ---------------- */
async function signup(form) {
  const fb = await ensureFB();
  if (fb.auth.currentUser?.email) throw new Error('ALREADY_MEMBER');

  const data = {
    orgType: form.orgType,
    orgRole: form.orgRole,
    orgName: form.orgName.trim(),
    name: form.name.trim(),
    phone: formatPhone(form.phone),
    email: form.email.trim().toLowerCase(),
    interests: form.interests,
    news: !!form.news,
  };

  if (!data.name) throw new Error('VALID_NAME');
  if (digits(data.phone).length !== 11 || !digits(data.phone).startsWith('010')) throw new Error('VALID_PHONE');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.email)) throw new Error('VALID_EMAIL');
  if (['학원', '학교'].includes(data.orgType) && !data.orgName) throw new Error('VALID_ORG');

  const mid4 = phoneMid4(data.phone);
  if (mid4.length !== 4) throw new Error('VALID_PHONE');

  // 1) 가입 순번 발급(익명 인증 상태에서 트랜잭션)
  if (!fb.auth.currentUser) await fb.signInAnonymously(fb.auth);
  const counterRef = fb.doc(fb.db, 'counters', monthKey());
  let seq = 0;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      seq = await fb.runTransaction(fb.db, async (tx) => {
        const snap = await tx.get(counterRef);
        const next = snap.exists() ? Number(snap.data().seq || ID_BASE) + 1 : ID_BASE + 1;
        tx.set(counterRef, { seq: next, updatedAt: fb.serverTimestamp() }, { merge: true });
        return next;
      });
      break;
    } catch (err) {
      if (attempt === 3) throw err;
      await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
    }
  }

  const memberId = buildMemberId(seq);
  const authEmail = `${memberId.toLowerCase()}@${MEMBER_EMAIL_DOMAIN}`;
  const password = PW_PREFIX + mid4;

  // 2) 익명 계정에 아이디·비밀번호 연결 (uid 유지)
  const user = fb.auth.currentUser;
  try {
    if (!user.email) {
      await fb.linkWithCredential(user, fb.EmailAuthProvider.credential(authEmail, password));
    }
  } catch (err) {
    if (err?.code === 'auth/email-already-in-use' || err?.code === 'auth/credential-already-in-use') {
      throw new Error('ID_TAKEN');
    }
    throw err;
  }

  // 3) 회원 문서 저장
  const uid = fb.auth.currentUser.uid;
  await fb.setDoc(fb.doc(fb.db, 'members', uid), {
    id: memberId,
    seq,
    orgType: data.orgType,
    orgRole: data.orgRole,
    orgName: data.orgName,
    name: data.name,
    phone: data.phone,
    email: data.email,
    interests: data.interests,
    news: data.news,
    createdAt: fb.serverTimestamp(),
  });
  await fb.updateProfile(fb.auth.currentUser, { displayName: data.name }).catch(() => {});

  return { id: memberId, phone: data.phone };
}

/* ---------------- render: auth UI ---------------- */
function renderAuthUI() {
  const btn = $('#authBtn');
  const member = state.member;
  if (member) {
    btn.textContent = '';
    btn.classList.add('is-member');
    const dot = document.createElement('span');
    dot.className = 'auth-dot';
    btn.append(dot, document.createTextNode(member.id));
    btn.onclick = () => { location.hash = '#me'; };
  } else {
    btn.classList.remove('is-member');
    btn.textContent = '로그인';
    btn.onclick = () => {
      if (state.fbError) { toast('회원 서비스는 오픈 준비 중입니다. 곧 열어 드릴게요.'); return; }
      openSheet('sheetLogin');
    };
  }
  const hero = $('#heroActions');
  if (hero) {
    if (member) {
      hero.innerHTML = '<button class="btn btn-gold" type="button" data-me>마이페이지</button><a class="btn btn-line" href="#talk">소통 바로가기</a>';
      hero.querySelector('[data-me]').onclick = () => { location.hash = '#me'; };
    } else {
      hero.innerHTML = '<button class="btn btn-gold" type="button" data-open="join">회원가입</button><button class="btn btn-line" type="button" data-open="login">로그인</button>';
    }
  }
  const note = $('#heroNote');
  if (note) note.hidden = !state.fbError;
  const name = member?.name;
  $('#heroTitle').innerHTML = member
    ? `${esc(name)}님,<br>오늘의 새 소식을 확인해 보세요.`
    : '학원 성장의 다음 장을,<br>회원님과 함께 엽니다.';
}

/* ---------------- feed ---------------- */
async function loadFeed() {
  if (state.feed) return state.feed;
  try {
    const res = await fetch('feed.json?v=20261211b', { cache: 'no-cache' });
    if (!res.ok) throw new Error('feed ' + res.status);
    state.feed = await res.json();
  } catch {
    state.feed = { items: [], channels: {}, counts: {}, updated: '' };
  }
  return state.feed;
}

const CHANNEL_META = {
  blog: { label: '블로그', icon: 'i-blog' },
  youtube: { label: '유튜브', icon: 'i-youtube' },
  instagram: { label: '인스타', icon: 'i-instagram' },
  store: { label: '스토어', icon: 'i-store' },
  place: { label: '플레이스', icon: 'i-pin' },
};

function feedItems() {
  const items = state.feed?.items || [];
  if (state.feedCat === 'all') return items;
  return items.filter((i) => i.type === state.feedCat);
}

function matchSearch(item) {
  if (!state.search) return true;
  const q = state.search.toLowerCase();
  return [item.title, item.summary, item.tag, item.source].join(' ').toLowerCase().includes(q);
}

function feedItemHTML(item) {
  const thumb = item.thumb
    ? `<img src="${esc(item.thumb)}" alt="" loading="lazy" referrerpolicy="no-referrer">`
    : `<span class="feed-badge"><svg><use href="#${CHANNEL_META[item.type]?.icon || 'i-blog'}"/></svg></span>`;
  return `<a class="feed-item" href="${esc(item.url)}" target="_blank" rel="noopener noreferrer">
    <div>
      <h3>${esc(item.title)}</h3>
      <p class="feed-meta-line">
        <span>${relTime(item.date)}</span><span class="sep"></span>
        <span>${esc(item.source)}</span>
        ${item.tag ? `<span class="sep"></span><span>${esc(item.tag)}</span>` : ''}
      </p>
    </div>
    <div class="feed-thumb">${thumb}</div>
  </a>`;
}

function renderFeed() {
  const list = $('#feedList');
  const empty = $('#feedEmpty');
  const countEl = $('#feedCount');
  const extras = $('#channelExtras');
  extras.innerHTML = '';
  const cat = state.feedCat;

  if (cat === 'instagram' || cat === 'store' || cat === 'place') {
    list.innerHTML = '';
    empty.hidden = true;
    const cards = channelCardsHTML(cat);
    extras.innerHTML = cards;
    countEl.innerHTML = `${CHANNEL_META[cat].label} <b>${cat === 'place' ? (state.feed?.channels?.place || []).length : 1}</b>곳`;
    return;
  }

  const items = feedItems().filter(matchSearch);
  list.innerHTML = items.map(feedItemHTML).join('');
  empty.hidden = items.length > 0;
  const label = cat === 'all' ? '전체' : CHANNEL_META[cat].label;
  countEl.innerHTML = `${state.search ? '검색' : label} <b>${items.length}</b>건`;
}

function channelCardsHTML(cat) {
  const ch = state.feed?.channels || {};
  if (cat === 'instagram') {
    const c = ch.instagram || {};
    return `<a class="chan-card" href="${esc(c.url || 'https://www.instagram.com/poweredu.c/')}" target="_blank" rel="noopener noreferrer">
      <div class="chan-head"><span class="chan-logo"><svg><use href="#i-instagram"/></svg></span>
        <div><p class="chan-name">${esc(c.name || '인스타그램')}</p><p class="chan-handle">${esc(c.handle || '@poweredu.c')}</p></div></div>
      <p class="chan-note">${esc(c.note || '카드뉴스와 현장 사진을 가장 먼저 올리는 채널입니다.')}</p>
      <span class="chan-go">인스타그램에서 보기 <svg><use href="#i-arrow"/></svg></span></a>`;
  }
  if (cat === 'store') {
    const c = ch.store || {};
    const products = (c.products || []).map((p) => `<a class="mini-item" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">
        <div class="mi-main"><h4>${esc(p.title)}</h4><p class="mi-meta">스마트스토어</p></div>
        <span class="feed-thumb"><span class="feed-badge"><svg><use href="#i-store"/></svg></span></span></a>`).join('');
    return `<a class="chan-card" href="${esc(c.url || 'https://smartstore.naver.com/powereduc')}" target="_blank" rel="noopener noreferrer">
      <div class="chan-head"><span class="chan-logo"><svg><use href="#i-store"/></svg></span>
        <div><p class="chan-name">${esc(c.name || '스마트스토어')}</p><p class="chan-handle">smartstore.naver.com/${esc(c.handle || 'powereduc')}</p></div></div>
      <p class="chan-note">${esc(c.note || '파워교육컨설팅의 콘텐츠를 스마트스토어에서 바로 만나 보세요.')}</p>
      <span class="chan-go">스토어 열기 <svg><use href="#i-arrow"/></svg></span></a>
      ${products ? `<div class="mini-list">${products}</div>` : ''}`;
  }
  const places = (ch.place || []).map((p) => `<a class="chan-card place-card" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">
      <div>
        <div class="chan-head" style="gap:8px"><span class="chan-logo" style="width:34px;height:34px;border-radius:10px"><svg style="width:17px;height:17px"><use href="#i-pin"/></svg></span>
          <div><p class="chan-name" style="font-size:14.5px">${esc(p.name)}</p></div></div>
        <p class="place-addr">${esc(p.address || '')}</p>
        <span class="chan-go">네이버 플레이스에서 보기 <svg><use href="#i-arrow"/></svg></span>
      </div>
      <span class="feed-thumb">${p.thumb ? `<img src="${esc(p.thumb)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<span class="feed-badge"><svg><use href="#i-pin"/></svg></span>`}</span>
    </a>`).join('');
  return places;
}

function renderHome() {
  const ch = state.feed?.channels || {};
  const chips = [
    { cat: 'blog', label: '블로그', icon: 'i-blog' },
    { cat: 'youtube', label: '유튜브', icon: 'i-youtube' },
    { cat: 'instagram', label: '인스타', icon: 'i-instagram' },
    { cat: 'store', label: '스토어', icon: 'i-store' },
    { cat: 'place', label: '플레이스', icon: 'i-pin' },
  ];
  $('#homeChannels').innerHTML = chips.map((c) => `<button class="chip" type="button" data-cat="${c.cat}"><svg><use href="#${c.icon}"/></svg>${c.label}</button>`).join('');
  $$('#homeChannels .chip').forEach((b) => {
    b.onclick = () => { state.feedCat = b.dataset.cat; syncTabs(); location.hash = '#feed'; };
  });

  const items = (state.feed?.items || []).slice(0, 3);
  $('#homeFeed').innerHTML = items.length
    ? items.map((it) => `<a class="mini-item" href="${esc(it.url)}" target="_blank" rel="noopener noreferrer">
        <div class="mi-main"><h4>${esc(it.title)}</h4><p class="mi-meta">${relTime(it.date)} · ${esc(it.source)}</p></div>
        <span class="feed-thumb">${it.thumb ? `<img src="${esc(it.thumb)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<span class="feed-badge"><svg><use href="#${CHANNEL_META[it.type]?.icon}"/></svg></span>`}</span>
      </a>`).join('')
    : '<p class="mini-empty">곧 새 소식이 올라옵니다.</p>';

  renderHomeGroupbuys();
  renderHomePosts();
}

function renderHomeGroupbuys() {
  const box = $('#homeGroupbuys');
  const list = state.groupbuys.slice(0, 2);
  if (!list.length) {
    box.innerHTML = '<div class="mini-list"><p class="mini-empty">진행 중인 공동구매가 없습니다. 새 소식으로 알려드릴게요.</p></div>';
    return;
  }
  box.innerHTML = list.map((g) => `<div class="gb-card" style="margin-top:10px">
      <div class="gb-top"><span class="gb-brand">${esc(g.brand || '공동구매')}</span><span class="gb-state ${gbStateClass(g)}">${gbStateText(g)}</span></div>
      <h3>${esc(g.title)}</h3>
      <p class="gb-desc">${esc((g.description || '').slice(0, 90))}</p>
      <div class="gb-facts">${gbFactsHTML(g)}</div>
      <a class="btn btn-outline btnsm btn-sm" href="#groupbuy" style="margin-top:12px">자세히 보기</a>
    </div>`).join('');
}

function renderHomePosts() {
  const box = $('#homePosts');
  if (!state.member) {
    box.innerHTML = '<div class="mini-list"><p class="mini-empty">회원 로그인 후 최근 소통 글을 볼 수 있어요.</p></div>';
    return;
  }
  const list = state.posts.slice(0, 3);
  box.innerHTML = list.length
    ? list.map((p) => `<a class="mini-item" href="#talk" data-post="${esc(p.id)}">
        <div class="mi-main"><h4>${esc(p.title)}</h4><p class="mi-meta">${esc(p.category)} · ${esc(p.authorName || '회원')} · ${postTime(p)}</p></div>
      </a>`).join('')
    : '<div class="mini-list"><p class="mini-empty">첫 글을 남겨 주세요.</p></div>';
  $$('#homePosts [data-post]').forEach((a) => {
    a.onclick = (e) => { e.preventDefault(); const p = state.posts.find((x) => x.id === a.dataset.post); if (p) openPost(p); };
  });
}

/* ---------------- posts ---------------- */
async function loadPosts() {
  if (!state.member) { state.posts = []; renderPosts(); return; }
  try {
    const fb = await ensureFB();
    const q = fb.query(fb.collection(fb.db, 'posts'), fb.orderBy('createdAt', 'desc'), fb.limit(50));
    const snap = await fb.getDocs(q);
    state.posts = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (err) {
    console.warn('posts load failed', err);
    state.posts = [];
  }
  renderPosts();
  if (route() === 'home') renderHomePosts();
  if (route() === 'me') renderMe();
}

function postTime(p) {
  const t = tsToDate(p.createdAt);
  return t ? relTime(t.toISOString()) : '';
}

function renderPosts() {
  const list = $('#postList');
  const empty = $('#postEmpty');
  const note = $('#talkLoginNote');
  note.hidden = !!state.member;
  if (!state.member) { list.innerHTML = ''; empty.hidden = true; return; }
  const filtered = state.postCat === 'all' ? state.posts : state.posts.filter((p) => p.category === state.postCat);
  list.innerHTML = filtered.map((p) => `<article class="post-card" data-post="${esc(p.id)}">
      <div class="post-top"><span class="post-tag t-${esc(p.category)}">${esc(p.category)}</span>
        <span class="post-foot" style="margin:0"><span class="post-author">${esc(p.authorName || '회원')}</span>${p.orgRole ? ` · ${esc(p.orgRole)}` : ''} · ${postTime(p)}</span></div>
      <h3>${esc(p.title)}</h3>
      <p class="post-excerpt">${esc((p.body || '').replace(/\s+/g, ' '))}</p>
    </article>`).join('');
  empty.hidden = filtered.length > 0;
  if (!filtered.length) empty.hidden = false;
  $$('#postList [data-post]').forEach((el) => {
    el.onclick = () => { const p = state.posts.find((x) => x.id === el.dataset.post); if (p) openPost(p); };
  });
}

let currentPost = null;
function openPost(p) {
  currentPost = p;
  $('#postSheetTitle').textContent = p.title;
  $('#postSheetTag').textContent = p.category;
  $('#postSheetTag'). className = `post-tag t-${p.category}`;
  $('#postSheetMeta').innerHTML = `<span class="post-author">${esc(p.authorName || '회원')}</span>${p.orgRole ? ` · ${esc(p.orgRole)}` : ''} · ${postTime(p)}`;
  $('#postSheetBody').textContent = p.body || '';
  $('#postSheetDelete').hidden = !(state.user && p.authorUid === state.user.uid);
  openSheet('sheetPost');
}

$('#postSheetDelete').addEventListener('click', async () => {
  if (!currentPost) return;
  if (!confirm('이 글을 삭제할까요?')) return;
  try {
    const fb = await ensureFB();
    await fb.deleteDoc(fb.doc(fb.db, 'posts', currentPost.id));
    closeSheet('sheetPost');
    toast('삭제했어요.');
    loadPosts();
  } catch (err) { toast(fbErrorMessage(err)); }
});

/* ---------------- groupbuys ---------------- */
function gbStateText(g) {
  const now = Date.now();
  const end = tsToDate(g.deadline);
  if (g.status === 'closed') return '마감';
  if (end && end.getTime() < now) return '마감';
  if (g.status === 'soon') return '곧 시작';
  return '신청 중';
}
function gbStateClass(g) {
  const t = gbStateText(g);
  return t === '신청 중' ? 'open' : t === '곧 시작' ? 'soon' : '';
}
function gbFactsHTML(g) {
  const out = [];
  if (g.price) out.push(`<span>단가 <b>${esc(g.price)}</b></span>`);
  if (g.minQty) out.push(`<span>최소 <b>${esc(String(g.minQty))}명</b></span>`);
  const end = tsToDate(g.deadline);
  if (end) out.push(`<span>마감 <b>${dateOnly(end.toISOString())}</b></span>`);
  return out.join('');
}

async function loadGroupbuys() {
  try {
    const fb = await ensureFB();
    const q = fb.query(fb.collection(fb.db, 'groupbuys'), fb.orderBy('createdAt', 'desc'), fb.limit(20));
    const snap = await fb.getDocs(q);
    state.groupbuys = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    state.gbLoaded = true;
  } catch (err) {
    console.warn('groupbuys load failed', err);
    state.groupbuys = [];
    state.gbLoaded = true;
  }
  renderGroupbuys();
  if (route() === 'home') renderHomeGroupbuys();
}

function renderGroupbuys() {
  const box = $('#gbList');
  if (!state.gbLoaded) {
    box.innerHTML = '<div class="gb-card"><p class="gb-desc">공동구매 목록을 불러오는 중입니다…</p></div>';
    return;
  }
  if (!state.groupbuys.length) {
    box.innerHTML = `<div class="gb-card"><h3>준비 중입니다</h3><p class="gb-desc">다음 콘텐츠 공동구매를 준비하고 있어요. 회원으로 가입해 두시면 새 공동구매가 열릴 때 가장 먼저 안내받으실 수 있습니다.</p><button class="btn btn-outline btn-sm" type="button" data-open="join">회원가입</button></div>`;
    return;
  }
  box.innerHTML = state.groupbuys.map((g) => {
    const applied = state.orders.some((o) => o.groupbuyId === g.id);
    return `<div class="gb-card">
      <div class="gb-top"><span class="gb-brand">${esc(g.brand || '공동구매')}</span><span class="gb-state ${gbStateClass(g)}">${gbStateText(g)}</span></div>
      <h3>${esc(g.title)}</h3>
      <p class="gb-desc">${esc(g.description || '')}</p>
      ${g.details ? `<details class="gb-more"><summary>상세 안내 보기</summary><p>${esc(g.details)}</p></details>` : ''}
      ${g.link ? `<a class="gb-link" href="${esc(g.link)}" target="_blank" rel="noopener">참고 링크 열기 ↗</a>` : ''}
      <div class="gb-facts">${gbFactsHTML(g)}</div>
      ${g.minQty && g.joined ? `<div class="gb-bar"><span style="width:${Math.min(100, Math.round((g.joined / g.minQty) * 100))}%"></span></div>` : ''}
      <button class="btn ${applied || gbStateText(g) !== '신청 중' ? 'btn-outline' : 'btn-gold'} btn-block" type="button" data-gb="${esc(g.id)}" ${applied || gbStateText(g) !== '신청 중' ? 'disabled' : ''}>${applied ? '신청 완료' : gbStateText(g) === '신청 중' ? '신청하기' : gbStateText(g)}</button>
    </div>`;
  }).join('');
  $$('#gbList [data-gb]').forEach((b) => { b.onclick = () => startGbApply(b.dataset.gb); });
  renderMyOrders();
}

function startGbApply(id) {
  if (!state.member) { openSheet('sheetLogin'); return; }
  const g = state.groupbuys.find((x) => x.id === id);
  if (!g) return;
  $('#gbSheetDesc').innerHTML = `<b>${esc(g.title)}</b>${g.price ? ` · ${esc(g.price)}` : ''}`;
  $('#gbForm').dataset.gbId = id;
  $('#gbPhone').value = state.member.phone || '';
  $('#gbMemo').value = '';
  $('#gbErr').hidden = true;
  openSheet('sheetGb');
}

async function loadOrders() {
  if (!state.member) { state.orders = []; renderMyOrders(); return; }
  try {
    const fb = await ensureFB();
    if (!state.groupbuys.length) await loadGroupbuys();
    // 신청 문서 ID는 `공동구매ID_회원UID` 로 정해져 있어, 내 신청만 문서 단위로 읽어 온다.
    const docs = await Promise.all(state.groupbuys.map((g) =>
      fb.getDoc(fb.doc(fb.db, 'groupbuy_orders', `${g.id}_${state.user.uid}`)),
    ));
    state.orders = docs.filter((d) => d.exists()).map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => tsMillis(b.createdAt) - tsMillis(a.createdAt));
  } catch (err) {
    console.warn('orders load failed', err);
    state.orders = [];
  }
  renderMyOrders();
  renderGroupbuysIfNeeded();
}
function renderGroupbuysIfNeeded() {
  if (route() === 'groupbuy') renderGroupbuys();
}

function renderMyOrders() {
  const box = $('#myOrders');
  const head = $('#myOrderHead');
  if (!box) return;
  head.hidden = !state.member || !state.orders.length;
  box.hidden = !state.member || !state.orders.length;
  if (!state.member || !state.orders.length) { box.innerHTML = ''; return; }
  box.innerHTML = state.orders.map((o) => {
    const g = state.groupbuys.find((x) => x.id === o.groupbuyId);
    const t = tsToDate(o.createdAt);
    return `<div class="my-item"><div><p class="mi-t">${esc(g?.title || o.title || o.groupbuyId)}</p>
      <p class="mi-d">${esc(String(o.qty || 1))}개 · ${t ? dateOnly(t.toISOString()) : ''} 신청</p></div>
      <span class="post-tag">접수</span></div>`;
  }).join('');
}

/* ---------------- my page ---------------- */
function renderMe() {
  const member = state.member;
  $('#meGuest').hidden = !!member;
  $('#meMember').hidden = !member;
  if (!member) return;
  $('#meId').textContent = member.id;
  $('#meName').textContent = member.name;
  $('#meOrg').textContent = [member.orgType, member.orgRole, member.orgName].filter(Boolean).join(' · ');
  $('#mePhone').textContent = member.phone || '-';
  $('#meEmail').textContent = member.email || '-';
  const t = tsToDate(member.createdAt);
  $('#meSince').textContent = t ? dateOnly(t.toISOString()) : '-';
  $('#meInterests').innerHTML = (member.interests || []).map((i) => `<span>${esc(i)}</span>`).join('');

  const mine = state.posts.filter((p) => p.authorUid === state.user?.uid);
  $('#mePosts').innerHTML = mine.length
    ? mine.slice(0, 5).map((p) => `<div class="my-item"><div><p class="mi-t">${esc(p.title)}</p><p class="mi-d">${esc(p.category)} · ${postTime(p)}</p></div></div>`).join('')
    : '<div class="my-item"><p class="mi-d">아직 남긴 글이 없어요.</p></div>';

  $('#meOrders').innerHTML = state.orders.length
    ? state.orders.slice(0, 5).map((o) => {
      const g = state.groupbuys.find((x) => x.id === o.groupbuyId);
      const d = tsToDate(o.createdAt);
      return `<div class="my-item"><div><p class="mi-t">${esc(g?.title || o.title || '공동구매')}</p><p class="mi-d">${esc(String(o.qty || 1))}개 · ${d ? dateOnly(d.toISOString()) : ''}</p></div><span class="post-tag">접수</span></div>`;
    }).join('')
    : '<div class="my-item"><p class="mi-d">신청한 공동구매가 없어요.</p></div>';
}

/* ---------------- forms ---------------- */
function renderRoleOptions() {
  const type = $('#orgSeg input:checked')?.value || '학원';
  const sel = $('#orgRole');
  const keep = sel.value;
  sel.innerHTML = ROLES[type].map((r) => `<option>${r}</option>`).join('');
  if (ROLES[type].includes(keep)) sel.value = keep;
  const label = $('#orgNameLabel');
  const input = $('#orgName');
  if (type === '학원') {
    label.innerHTML = '학원명<span class="req">*</span>';
    input.placeholder = '예: 압구정OO학원';
    input.required = true;
    $('#orgNameField').hidden = false;
  } else if (type === '학교') {
    label.innerHTML = '학교명<span class="req">*</span>';
    input.placeholder = '예: OO중학교';
    input.required = true;
    $('#orgNameField').hidden = false;
  } else {
    label.innerHTML = '기관명·소속 <span style="font-weight:400;color:var(--muted)">(선택)</span>';
    input.placeholder = '예: OO교육청 · 학부모 · 기타 문의';
    input.required = false;
    $('#orgNameField').hidden = false;
  }
}

$('#orgSeg').addEventListener('change', renderRoleOptions);

$('#interestChecks').innerHTML = INTERESTS.map((i) => `<label class="check"><input type="checkbox" value="${esc(i)}"><span>${esc(i)}</span></label>`).join('');

$('#joinPhone').addEventListener('input', (e) => { e.target.value = formatPhone(e.target.value); });

$('#joinForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const err = $('#joinErr');
  err.hidden = true;
  const btn = $('#joinSubmit');
  const form = {
    orgType: $('#orgSeg input:checked').value,
    orgRole: $('#orgRole').value,
    orgName: $('#orgName').value,
    name: $('#joinName').value,
    phone: $('#joinPhone').value,
    email: $('#joinEmail').value,
    interests: $$('#interestChecks input:checked').map((c) => c.value),
    news: $('#agreeNews').checked,
  };
  try {
    if (!$('#agreePrivacy').checked) throw new Error('NEED_AGREE');
    btn.disabled = true;
    btn.textContent = '가입 처리 중…';
    const result = await signup(form);
    closeSheet('sheetJoin');
    $('#issuedId').textContent = result.id;
    $('#idDoneGo').dataset.id = result.id;
    openSheet('sheetIdDone');
    toast('환영합니다! 회원 아이디가 발급되었습니다.');
    // 회원 상태 반영
    if (state.fb) {
      const snap = await state.fb.getDoc(state.fb.doc(state.fb.db, 'members', state.fb.auth.currentUser.uid));
      if (snap.exists()) { state.member = { uid: state.fb.auth.currentUser.uid, ...snap.data() }; }
    }
    renderAuthUI();
    loadOrders();
    loadPosts();
  } catch (error) {
    err.textContent = {
      NEED_AGREE: '개인정보 수집·이용 및 이용약관 동의(필수)에 체크해 주세요.',
      VALID_NAME: '이름을 입력해 주세요.',
      VALID_PHONE: '010으로 시작하는 휴대폰 번호 11자리를 입력해 주세요.',
      VALID_EMAIL: '이메일 주소를 정확히 입력해 주세요.',
      VALID_ORG: '학원명(학교명)을 입력해 주세요.',
      ALREADY_MEMBER: '이미 회원으로 로그인되어 있습니다.',
      ID_TAKEN: '아이디 발급이 겹쳤습니다. 잠시 후 다시 시도해 주세요.',
    }[error.message] || fbErrorMessage(error);
    err.hidden = false;
  } finally {
    btn.disabled = false;
    btn.textContent = '가입하고 회원 아이디 받기';
  }
});

$('#idDoneGo').addEventListener('click', () => {
  closeSheet('sheetIdDone');
  location.hash = '#me';
});

$('#copyIssued').addEventListener('click', async () => {
  const ok = await copyText($('#issuedId').textContent);
  toast(ok ? '회원 아이디를 복사했어요.' : '복사하지 못했습니다. 길게 눌러 복사해 주세요.');
});
$('#copyId').addEventListener('click', async () => {
  const ok = await copyText($('#meId').textContent);
  toast(ok ? '회원 아이디를 복사했어요.' : '복사하지 못했습니다.');
});

$('#loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const err = $('#loginErr');
  const btn = $('#loginSubmit');
  err.hidden = true;
  const rawId = $('#loginId').value.trim();
  const pw = $('#loginPw').value.trim();
  try {
    const fb = await ensureFB();
    const email = rawId.includes('@') ? rawId : `${rawId.toLowerCase()}@${MEMBER_EMAIL_DOMAIN}`;
    if (!rawId) throw new Error('VALID_ID');
    if (!pw) throw new Error('VALID_PW');
    btn.disabled = true; btn.textContent = '로그인 중…';
    await fb.signInWithEmailAndPassword(fb.auth, email, pw.length === 4 ? PW_PREFIX + pw : (pw.startsWith(PW_PREFIX) ? pw : PW_PREFIX + pw));
    const snap = await fb.getDoc(fb.doc(fb.db, 'members', fb.auth.currentUser.uid));
    if (!snap.exists()) throw new Error('NO_MEMBER');
    state.member = { uid: fb.auth.currentUser.uid, ...snap.data() };
    closeSheet('sheetLogin');
    $('#loginPw').value = '';
    toast(`${state.member.name}님, 반갑습니다.`);
    renderAuthUI();
    await Promise.all([loadPosts(), loadOrders()]);
    if (route() === 'me') renderMe();
  } catch (error) {
    err.textContent = {
      VALID_ID: '회원 아이디를 입력해 주세요.',
      VALID_PW: '비밀번호를 입력해 주세요. (초기: 휴대폰 번호 가운데 4자리)',
      NO_MEMBER: '회원 정보를 찾지 못했습니다. 고객센터로 문의해 주세요.',
    }[error.message] || fbErrorMessage(error);
    err.hidden = false;
  } finally {
    btn.disabled = false; btn.textContent = '로그인';
  }
});

$('#writeBtn').addEventListener('click', () => {
  if (!state.member) { toast('회원 로그인 후 글을 남길 수 있어요.'); openSheet('sheetLogin'); return; }
  $('#writeErr').hidden = true;
  openSheet('sheetWrite');
});

$('#writeForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const err = $('#writeErr');
  err.hidden = true;
  const title = $('#postTitle').value.trim();
  const body = $('#postBody').value.trim();
  try {
    if (!title || !body) throw new Error('NEED_BOTH');
    const fb = await ensureFB();
    const btn = $('#writeSubmit');
    btn.disabled = true; btn.textContent = '등록 중…';
    await fb.addDoc(fb.collection(fb.db, 'posts'), {
      authorUid: state.user.uid,
      authorId: state.member.id,
      authorName: state.member.name,
      orgType: state.member.orgType || '',
      orgRole: state.member.orgRole || '',
      orgName: state.member.orgName || '',
      category: $('#postCat').value,
      title: title.slice(0, 80),
      body: body.slice(0, 2000),
      createdAt: fb.serverTimestamp(),
    });
    closeSheet('sheetWrite');
    $('#postTitle').value = ''; $('#postBody').value = '';
    toast('글을 등록했어요.');
    loadPosts();
    btn.disabled = false; btn.textContent = '등록하기';
  } catch (error) {
    err.textContent = error.message === 'NEED_BOTH' ? '제목과 내용을 모두 적어 주세요.' : fbErrorMessage(error);
    err.hidden = false;
  }
});

$('#gbForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const err = $('#gbErr');
  err.hidden = true;
  const gbId = $('#gbForm').dataset.gbId;
  const btn = $('#gbSubmit');
  try {
    if (!state.member) throw new Error('NEED_LOGIN');
    const fb = await ensureFB();
    const orderId = `${gbId}_${state.user.uid}`;
    btn.disabled = true; btn.textContent = '신청 중…';
    const ref = fb.doc(fb.db, 'groupbuy_orders', orderId);
    const existing = await fb.getDoc(ref);
    if (existing.exists()) { toast('이미 신청하셨어요.'); closeSheet('sheetGb'); return; }
    const g = state.groupbuys.find((x) => x.id === gbId);
    await fb.setDoc(ref, {
      groupbuyId: gbId,
      title: g?.title || '',
      uid: state.user.uid,
      memberId: state.member.id,
      name: state.member.name,
      phone: state.member.phone,
      qty: Number($('#gbQty').value || 1),
      memo: $('#gbMemo').value.slice(0, 300),
      status: 'received',
      createdAt: fb.serverTimestamp(),
    });
    closeSheet('sheetGb');
    toast('공동구매 신청이 접수되었습니다.');
    await loadOrders();
  } catch (error) {
    err.textContent = { NEED_LOGIN: '로그인 후 신청할 수 있어요.' }[error.message] || fbErrorMessage(error);
    err.hidden = false;
  } finally {
    btn.disabled = false; btn.textContent = '신청하기';
  }
});

$('#pwForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const err = $('#pwErr');
  err.hidden = true;
  const now = $('#pwNow').value.trim();
  const next = $('#pwNew').value.trim();
  try {
    if (!now || !next) throw new Error('NEED_BOTH');
    if (!/^\d{4,12}$/.test(next)) throw new Error('VALID_NEW');
    const fb = await ensureFB();
    const btn = $('#pwSubmit');
    btn.disabled = true; btn.textContent = '변경 중…';
    const cred = fb.EmailAuthProvider.credential(
      state.user.email,
      now.length === 4 ? PW_PREFIX + now : (now.startsWith(PW_PREFIX) ? now : PW_PREFIX + now),
    );
    await fb.reauthenticateWithCredential(state.user, cred);
    await fb.updatePassword(fb.auth.currentUser, PW_PREFIX + next);
    closeSheet('sheetPw');
    $('#pwNow').value = ''; $('#pwNew').value = '';
    toast('비밀번호를 변경했어요.');
  } catch (error) {
    err.textContent = {
      NEED_BOTH: '현재 비밀번호와 새 비밀번호를 모두 입력해 주세요.',
      VALID_NEW: '새 비밀번호는 숫자 4~12자리로 정해 주세요.',
    }[error.message] || fbErrorMessage(error);
    err.hidden = false;
  } finally {
    const btn = $('#pwSubmit'); btn.disabled = false; btn.textContent = '변경하기';
  }
});

$('#pwBtn').addEventListener('click', () => { $('#pwErr').hidden = true; openSheet('sheetPw'); });

$('#logoutBtn').addEventListener('click', async () => {
  try {
    const fb = await ensureFB();
    await fb.signOut(fb.auth);
    state.member = null; state.user = null; state.posts = []; state.orders = [];
    toast('로그아웃했어요.');
    renderAuthUI();
    renderMe();
    renderPosts();
  } catch (err) { toast(fbErrorMessage(err)); }
});

/* ---------------- notices ---------------- */
$('#noticeBtn').addEventListener('click', () => {
  const items = (state.feed?.items || []).slice(0, 5);
  $('#noticeList').innerHTML = items.length
    ? items.map((it) => `<a class="mini-item" href="${esc(it.url)}" target="_blank" rel="noopener noreferrer">
        <div class="mi-main"><h4>${esc(it.title)}</h4><p class="mi-meta">${relTime(it.date)} · ${esc(it.source)}</p></div>
      </a>`).join('')
    : '<p class="mini-empty">새 소식이 없습니다.</p>';
  $('#noticeDot').hidden = true;
  try { localStorage.setItem('pecHubSeen', state.feed?.updated || ''); } catch { /* ignore */ }
  openSheet('sheetNotice');
});

/* ---------------- router ---------------- */
const ROUTES = ['home', 'feed', 'talk', 'groupbuy', 'me'];
function route() {
  const h = (location.hash || '#home').replace('#', '');
  return ROUTES.includes(h) ? h : 'home';
}
function syncTabs() {
  $$('#feedTabs .tab').forEach((t) => {
    const on = t.dataset.cat === state.feedCat;
    t.classList.toggle('is-active', on);
    t.setAttribute('aria-selected', on ? 'true' : 'false');
  });
}
function renderRoute() {
  const r = route();
  ROUTES.forEach((name) => { $('#view-' + name).hidden = name !== r; });
  $$('[data-route]').forEach((a) => a.classList.toggle('is-active', a.dataset.route === r));
  window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  if (r === 'home') renderHome();
  if (r === 'feed') renderFeed();
  if (r === 'talk') { renderPosts(); if (state.member && !state.posts.length) loadPosts(); }
  if (r === 'groupbuy') { renderGroupbuys(); if (state.member) loadOrders(); }
  if (r === 'me') { renderMe(); if (state.member) { loadPosts(); loadOrders(); } }
}
window.addEventListener('hashchange', renderRoute);

$('#feedTabs').addEventListener('click', (e) => {
  const tab = e.target.closest('.tab');
  if (!tab) return;
  state.feedCat = tab.dataset.cat;
  state.search = '';
  $('#searchInput').value = '';
  syncTabs();
  renderFeed();
});
$('#talkFilters').addEventListener('click', (e) => {
  const chip = e.target.closest('.fchip');
  if (!chip) return;
  state.postCat = chip.dataset.cat;
  $$('#talkFilters .fchip').forEach((c) => c.classList.toggle('is-active', c === chip));
  renderPosts();
});
$('#searchBtn').addEventListener('click', () => {
  $('#searchBar').classList.toggle('is-open');
  if ($('#searchBar').classList.contains('is-open')) $('#searchInput').focus();
});
$('#searchClose').addEventListener('click', () => {
  $('#searchBar').classList.remove('is-open');
  $('#searchInput').value = '';
  state.search = '';
  renderFeed();
});
$('#searchInput').addEventListener('input', (e) => {
  state.search = e.target.value.trim();
  renderFeed();
});

/* ---------------- boot ---------------- */
(async function boot() {
  renderRoleOptions();
  await loadFeed();
  if (route() === 'home') renderHome();
  renderFeed();
  syncTabs();
  renderAuthUI();
  renderRoute();
  if (state.feed?.updated) {
    let seen = '';
    try { seen = localStorage.getItem('pecHubSeen') || ''; } catch { /* ignore */ }
    $('#noticeDot').hidden = seen === state.feed.updated;
  }
  await initAuth();
  loadGroupbuys();
  state.booted = true;
})();
