// KOMPAK - logika aplikasi. Bagian: util, auth, tampilan beranda/login, dashboard siswa, dashboard guru, dashboard admin.
const sb = supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
const app = document.getElementById('app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const S = { user: null, profile: null, tab: 'profil', editRefleksi: false };   // sesi
let D = { q: null, units: {}, r: null, cls: null, feedbacks: [] }; // data siswa
let T = { classes: [], sel: null, rows: [], open: null, feedbacks: {} }; // data guru
let A = { teachers: [], students: [], classes: [] };      // data admin
let isSigningOut = false;
let isAuthTransition = false;
let formDirty = false;
const TOTAL = 7; // kuesioner + 5 unit + refleksi
const STUDENT_DOMAIN = 'kompak.online';
const uname = e => String(e || '').replace('@' + STUDENT_DOMAIN, '').replace(/^siswa_/, '');
const fmtDate = d => {
  if (!d) return '-';
  try {
    return new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch (e) { return String(d); }
};

function resetState() {
  S.tab = 'profil';
  S.editRefleksi = false;
  formDirty = false;
  D = { q: null, units: {}, r: null, cls: null, feedbacks: [] };
  T = { classes: [], sel: null, rows: [], open: null, feedbacks: {} };
  A = { teachers: [], students: [], classes: [] };
}

function setTitle(sub) {
  document.title = sub ? `${sub} - KOMPAK` : 'KOMPAK - Kenali Potensi dan Arah Karier';
}

// Ambil teks opsi dari definisi field (mendukung radio {v, l}, select, dan scale)
function getOptionLabel(field, val) {
  if (val == null || val === '') return '';
  if (field.t === 'scale') return SCALE[Number(val) - 1] || '';
  if (field.t === 'radio') {
    const opt = (field.o || []).find(o => (typeof o === 'string' ? o : o.v) === val);
    return opt ? (typeof opt === 'string' ? opt : opt.l) : '';
  }
  return String(val);
}

function formatAnswerText(field, val) {
  if (val == null || val === '') return '-';
  if (field.t === 'scale') {
    const lbl = getOptionLabel(field, val);
    return lbl ? `${lbl} (${val}/4)` : String(val);
  }
  if (field.t === 'radio') {
    const lbl = getOptionLabel(field, val);
    return lbl ? `${String(val).toUpperCase()}. ${lbl}` : String(val);
  }
  return String(val);
}

// Persona "Gaya Dirimu" berdasarkan PG Fase 1 Soal No. 1 (a-f)
function getPersona(qAns) {
  const code = String(qAns?.pg1 || '').toLowerCase();
  return PERSONAS[code] || null;
}

// Tingkat keyakinan masa depan berdasarkan PG Fase 1 Soal No. 2
function getConfidence(qAns) {
  const code = String(qAns?.pg2 || '').toLowerCase();
  if (!code) return null;
  const f = QUESTIONNAIRE.fields.find(x => x.k === 'pg2');
  const label = f ? getOptionLabel(f, code) : '';
  return label ? { code, label } : null;
}

// Normalisasi sumber unit (map {1: row} atau array [{unit, answers}]) ke map per nomor unit
function normalizeUnitsMap(unitsSource) {
  if (!unitsSource) return {};
  if (Array.isArray(unitsSource)) {
    return Object.fromEntries(unitsSource.map(x => [x.unit, x]));
  }
  return unitsSource;
}

// Hitung pemahaman PG pada satu unit
function calcUnitQuiz(unitObj, ans) {
  if (!unitObj || !ans) return null;
  const quizFields = unitObj.act.fields.filter(f => f.t === 'radio' && f.ans);
  if (!quizFields.length) return null;
  const hasAny = quizFields.some(f => ans[f.k]);
  if (!hasAny) return null;
  let correct = 0;
  const items = quizFields.map(f => {
    const chosen = String(ans[f.k] || '').toLowerCase();
    const isCorrect = chosen === f.ans;
    if (isCorrect) correct++;
    return {
      label: f.l,
      chosen,
      chosenText: getOptionLabel(f, chosen),
      correctCode: f.ans,
      correctText: getOptionLabel(f, f.ans),
      isCorrect,
      exp: f.exp || ''
    };
  });
  return { correct, total: quizFields.length, items };
}

// Hitung agregat ketepatan PG Unit 1-5
function calcAllUnitQuiz(unitsSource) {
  const uMap = normalizeUnitsMap(unitsSource);
  let correct = 0, total = 0, answeredUnits = 0;
  UNITS.forEach(u => {
    const q = calcUnitQuiz(u, uMap[u.n]?.answers);
    if (q) {
      correct += q.correct;
      total += q.total;
      answeredUnits++;
    }
  });
  return { correct, total, answeredUnits };
}

// Hitung ringkasan 4 pernyataan skala Refleksi Akhir (4-16 poin)
function calcReflectionSummary(rAns) {
  if (!rAns) return null;
  const ks = ['s1', 's2', 's3', 's4'];
  const vals = ks.map(k => +rAns[k]).filter(v => v >= 1 && v <= 4);
  if (vals.length < ks.length) return null;
  const total = vals.reduce((a, b) => a + b, 0);
  const max = ks.length * 4;
  return { total, max, avg: total / ks.length, pct: Math.round((total / max) * 100) };
}

// Tarik data Peta Mimpimu dari Unit 5 dan Refleksi Akhir (dengan fallback aman)
function getDreamMap(unitsSource, rAns) {
  const uMap = normalizeUnitsMap(unitsSource);
  const u5 = uMap[5]?.answers || {};
  const u3 = uMap[3]?.answers || {};
  const u4 = uMap[4]?.answers || {};
  const target = u5.target_utama || u4.timbang_pilihan || u3.cita_citaku || u5.tujuan || '';
  const steps = [u5.langkah1, u5.langkah2, u5.langkah3].filter(Boolean);
  const halBaru = rAns?.hal_baru || rAns?.baru || '';
  const komitmen = rAns?.komitmen || rAns?.pilihan || '';
  return { target, steps, halBaru, komitmen };
}

function toast(m, err) {
  const t = document.getElementById('toast');
  t.setAttribute('role', err ? 'alert' : 'status');
  t.textContent = m; t.className = err ? 'err' : ''; t.style.display = 'block';
  clearTimeout(toast.h); toast.h = setTimeout(() => t.style.display = 'none', 3500);
}
const errMsg = (e, role) => /Invalid login/i.test(e.message)
  ? (role === 'siswa' ? 'NIS atau kata sandi salah.' : 'Email atau kata sandi salah.')
  : /already registered/i.test(e.message) ? 'Akun ini sudah terdaftar.' : e.message;

const EYE_OPEN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYE_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18"/><path d="M10.6 10.6a2.5 2.5 0 0 0 2.8 2.8"/><path d="M9.4 5.5A10.7 10.7 0 0 1 12 5.5c6.5 0 10 6.5 10 6.5a18 18 0 0 1-3.4 4.3"/><path d="M6.4 7.7C3.6 9.7 2 12 2 12s3.5 6.5 10 6.5a10.4 10.4 0 0 0 4.3-.9"/></svg>';
const LOCK_ICO = '<svg class="tab-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
const CHECK_ICO = '<svg class="tab-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>';

const pwField = (id, label, auto, placeholder = '') => `<div class="fld"><label for="${id}">${label}</label><div class="pw-wrap"><input id="${id}" name="${id}" type="password" required minlength="6" autocomplete="${auto}"${placeholder ? ` placeholder="${esc(placeholder)}"` : ''}><button type="button" class="pw-toggle" data-pw="${id}" aria-label="Tampilkan kata sandi" aria-pressed="false">${EYE_OPEN}</button></div></div>`;

function bindPwToggles(root = app) {
  root.querySelectorAll('[data-pw]').forEach(btn => {
    btn.onclick = () => {
      const inp = document.getElementById(btn.dataset.pw);
      if (!inp) return;
      const show = inp.type === 'password';
      inp.type = show ? 'text' : 'password';
      btn.innerHTML = show ? EYE_OFF : EYE_OPEN;
      btn.setAttribute('aria-label', show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
      btn.setAttribute('aria-pressed', String(show));
    };
  });
}

// ---------- Auth ----------
async function loadProfile(u) {
  S.user = u;
  const { data, error } = await sb.from('profiles').select('*').eq('id', u.id).single();
  if (error || !data) {
    if (error) console.error('Gagal memuat profil:', error.message);
    S.profile = null;
    return null;
  }
  S.profile = data;
  return data;
}

async function init() {
  const { data: { session } } = await sb.auth.getSession();
  if (session) {
    const prof = await loadProfile(session.user);
    if (!prof) {
      isAuthTransition = true;
      try { await sb.auth.signOut(); } finally { isAuthTransition = false; }
      S.user = S.profile = null;
    }
  }
  sb.auth.onAuthStateChange(ev => {
    if (ev === 'SIGNED_OUT' && !isSigningOut && !isAuthTransition) {
      S.user = S.profile = null;
      resetState();
      route();
    }
  });
  window.onhashchange = route;
  route();
}

function route() {
  window.scrollTo(0, 0);
  if (S.profile) {
    if (S.profile.role === 'admin') return adminView();
    if (S.profile.role === 'guru') return teacherView();
    return studentView();
  }
  const [p, role] = (location.hash.slice(1) || 'beranda').split('/');
  if (p === 'masuk' || p === 'daftar') {
    const r = role === 'admin' ? 'admin' : role === 'guru' ? 'guru' : 'siswa';
    return authView(r, p === 'daftar' && r === 'siswa');
  }
  homeView();
}

async function logout() {
  if (formDirty && !confirm('Perubahan pada formulir belum disimpan. Tetap keluar?')) return;
  isSigningOut = true;
  try {
    await sb.auth.signOut();
  } finally {
    S.user = S.profile = null;
    resetState();
    isSigningOut = false;
  }
  if (location.hash !== '#beranda') location.hash = 'beranda';
  else route();
}

const topbar = (roleText = '') => `<div class="top"><div><a class="logo" href="#beranda" id="brand-link"><img src="logo-icon.png" alt="" width="32" height="32"><span>KOMPAK</span></a><span class="who"><span class="who-name">${esc(S.profile.full_name || S.profile.email)}</span>${roleText ? `<span class="who-role"> · ${roleText}</span>` : ''}<button type="button" class="btn sm alt" id="lo">Keluar</button></span></div></div>`;

function bindTopbar(onBrand) {
  const lo = document.getElementById('lo');
  if (lo) lo.onclick = logout;
  const brand = document.getElementById('brand-link');
  if (brand) {
    brand.onclick = e => {
      e.preventDefault();
      if (onBrand) onBrand();
    };
  }
}

function renderLoadError(msg, retryFn) {
  app.innerHTML = (S.profile ? topbar('') : '') + `<main class="wrap"><div class="card"><h2>Gagal memuat data</h2><p class="mu">${esc(msg || 'Terjadi kesalahan saat mengambil data.')}</p><button type="button" class="btn" id="retry-btn">Muat ulang</button></div></main>`;
  if (S.profile) bindTopbar(() => retryFn());
  document.getElementById('retry-btn').onclick = retryFn;
}

// ---------- Beranda ----------
const accChev = '<span class="acc-chev" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></span>';
const guideHtml = () => `<div class="acc">
<button type="button" class="acc-btn" data-acc="tujuan" aria-expanded="false"><span class="acc-ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/></svg></span><span class="acc-lbl">Tujuan Penggunaan</span>${accChev}</button>
<button type="button" class="acc-btn" data-acc="petunjuk" aria-expanded="false"><span class="acc-ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20"/></svg></span><span class="acc-lbl">Petunjuk Penggunaan</span>${accChev}</button>
</div>
<div class="acc-panel" id="acc-tujuan" hidden><div class="card"><p style="margin-top:0">Melalui media KOMPAK, kamu diharapkan dapat:</p><ol>${INTRO.goals.map(g => `<li>${g}</li>`).join('')}</ol></div></div>
<div class="acc-panel" id="acc-petunjuk" hidden><div class="card"><p style="margin-top:0">Agar lebih mudah menggunakan KOMPAK, ikuti langkah berikut:</p><ol>${INTRO.steps.map(g => `<li>${g}</li>`).join('')}</ol></div></div>`;

const footerHtml = (showPortal = false) => `<footer class="ftr"><div class="ftr-inner"><p class="ftr-addie">Developed Based on the ADDIE Model</p><div class="ftr-id"><div><span class="ftr-lbl">Concept &amp; Design:</span><b>Fahri Arifin</b></div><div><span class="ftr-lbl">Technical Development:</span><b>Riffa Yudika &amp; Rifki Yudika</b></div></div><div class="ftr-bottom"><p class="ftr-copy">© 2026 KOMPAK. All Rights Reserved.</p>${showPortal ? '<a class="ftr-portal" href="#masuk/admin">System Portal</a>' : ''}</div></div></footer>`;

function homeView() {
  setTitle();
  app.innerHTML = `<header class="hero"><div class="logo-card"><img src="logo.png" alt="Logo KOMPAK - Kenali Potensi dan Arah Karier"></div><h1 class="sr">KOMPAK - Kenali Potensi dan Arah Karier</h1>
<p class="slogan">"${INTRO.slogan || INTRO.tagline}"</p><p>${INTRO.welcome}</p><p class="hero-start"><b>${INTRO.start}</b></p>
<div class="chips">${INTRO.chips.map(c => `<span>${c}</span>`).join('')}</div>
<div class="cta"><a class="btn" href="#masuk/siswa">Masuk sebagai Siswa</a><a class="btn alt" href="#masuk/guru">Masuk sebagai Guru BK</a></div>${ART.hero}</header>
<main class="wrap"><h2 class="home-h">Tujuan &amp; Petunjuk</h2>${guideHtml()}
<h2 class="home-h" style="margin-top:28px">Lima unit pembelajaran</h2>
<div class="unit-grid">${UNITS.map(u => `<div class="unit-card"><span class="unit-ico" aria-hidden="true">${ART.units[u.n - 1]}</span><div class="unit-body"><span class="unit-kicker">Unit ${u.n}</span><h3>${u.t}</h3><p class="mu">${u.d}</p></div></div>`).join('')}</div></main>
${footerHtml(true)}`;

  bindAccordion();
}

function bindAccordion(root = app) {
  root.querySelectorAll('[data-acc]').forEach(btn => {
    btn.onclick = () => {
      const panel = document.getElementById('acc-' + btn.dataset.acc);
      if (!panel) return;
      const open = panel.hidden;
      panel.hidden = !open;
      btn.setAttribute('aria-expanded', String(open));
      btn.classList.toggle('on', open);
    };
  });
}

// ---------- Login / Daftar ----------
function authView(role, reg) {
  const guru = role === 'guru', admin = role === 'admin';
  const title = admin ? 'Masuk Administrator' : guru ? 'Masuk Guru BK' : reg ? 'Buat akun Siswa' : 'Masuk Siswa';
  setTitle(title);
  const emId = 'em_' + role, pwId = 'pw_' + role, nmId = 'nm_' + role;
  const subtitle = admin
    ? '<p class="mu">Panel kelola website &amp; akun Guru BK.</p>'
    : guru
    ? '<p class="mu">Akun Guru BK dikelola oleh Administrator. Belum punya akun atau lupa kata sandi? Silakan hubungi Administrator.</p>'
    : '';

  const authLinks = admin || guru
    ? '<div class="auth-links"><p><a href="#beranda">‹ Kembali ke Beranda</a></p></div>'
    : reg
    ? '<div class="auth-links"><p>Sudah punya akun? <a href="#masuk/siswa">Masuk</a></p><p><a href="#beranda">‹ Kembali ke Beranda</a></p></div>'
    : '<div class="auth-links"><p>Belum punya akun? <a href="#daftar/siswa">Daftar</a></p><p><a href="#beranda">‹ Kembali ke Beranda</a></p><p class="mu" style="font-size:.84rem;margin-top:4px">Lupa kata sandi? Hubungi Guru BK yang mengelola kelasmu.</p></div>';

  app.innerHTML = `<main class="wrap auth-wrap"><div class="card auth"><a href="#beranda" class="logo"><img src="logo-icon.png" alt="" width="40" height="40"><span>KOMPAK</span></a>
<h2 style="margin-top:12px">${title}</h2>
${subtitle}
<form id="af">${reg ? `<div class="fld"><label for="${nmId}">Nama lengkap</label><input id="${nmId}" name="full_name" required autocomplete="section-${role} name"></div>` : ''}
${(admin || guru) ? `<div class="fld"><label for="${emId}">${admin ? 'Email Administrator' : 'Email'}</label><input id="${emId}" name="email" type="email" required autocomplete="section-${role} email" autocorrect="off" autocapitalize="none" spellcheck="false" placeholder="Masukkan alamat email"></div>` : `<div class="fld"><label for="${emId}">NIS</label><input id="${emId}" name="nis" required inputmode="numeric" pattern="[0-9]{3,20}" minlength="3" maxlength="20" autocomplete="section-${role} username" autocorrect="off" autocapitalize="none" placeholder="Masukkan NIS (angka saja)"></div>`}
${pwField(pwId, 'Kata sandi', `section-${role} ${reg ? 'new-password' : 'current-password'}`)}
<button type="submit" class="btn" style="width:100%">${reg ? 'Daftar' : 'Masuk'}</button></form>
${authLinks}</div></main>
${footerHtml(false)}`;

  bindPwToggles(app);

  document.getElementById('af').onsubmit = async e => {
    e.preventDefault();
    const emEl = document.getElementById(emId);
    const pwEl = document.getElementById(pwId);
    const nmEl = document.getElementById(nmId);
    let email = emEl.value.trim();
    const password = pwEl.value, btn = e.target.querySelector('button[type="submit"]');
    const origText = btn.textContent;
    if (reg) {
      const fullName = nmEl ? nmEl.value.trim() : '';
      if (!fullName) {
        nmEl.focus();
        return toast('Nama lengkap wajib diisi.', true);
      }
    }
    if (role === 'siswa') {
      const u = email.replace(/\s+/g, '');
      if (!/^[0-9]{3,20}$/.test(u)) {
        emEl.focus();
        return toast('NIS harus berupa angka saja (3-20 digit).', true);
      }
      email = 'siswa_' + u + '@' + STUDENT_DOMAIN;
    }
    btn.disabled = true;
    btn.textContent = 'Memproses...';
    try {
      let res;
      if (reg) {
        res = await sb.auth.signUp({ email, password, options: { data: { full_name: nmEl.value.trim() } } });
        if (res.error) throw res.error;
        if (!res.data.session) {
          toast('Akun dibuat, namun verifikasi email masih aktif di server. Hubungi Administrator.', true);
          location.hash = 'masuk/siswa';
          return;
        }
      } else {
        res = await sb.auth.signInWithPassword({ email, password });
        if (res.error) throw res.error;
      }
      await loadProfile(res.data.user);
      if (!S.profile || S.profile.role !== role) {
        isAuthTransition = true;
        try { await sb.auth.signOut(); } finally {
          S.user = S.profile = null;
          isAuthTransition = false;
        }
        throw new Error(role === 'admin' ? 'Akun ini bukan akun Administrator.' : role === 'guru' ? 'Akun ini bukan akun Guru BK.' : 'Akun ini bukan akun Siswa.');
      }
      if (location.hash) location.hash = '';
      else route();
    } catch (err) {
      toast(errMsg(err, role), true);
      btn.disabled = false;
      btn.textContent = origText;
    }
  };
}

// ---------- Formulir generik ----------
const SEC_TITLES = { pg: 'Pilihan ganda', scale: 'Skala pemahaman diri', esai: 'Esai' };

function formHtml(fs, v = {}) {
  let lastSec = null;
  return fs.map(f => {
    const val = v[f.k] ?? '', n = 'f_' + f.k;
    const secHead = f.sec && f.sec !== lastSec ? `<div class="form-sec">${esc(SEC_TITLES[f.sec] || f.sec)}</div>` : '';
    lastSec = f.sec || lastSec;
    if (f.t === 'scale') {
      const opts = `<div class="scale">${SCALE.map((s, j) => `<label><input type="radio" name="${n}" value="${j + 1}" ${val == j + 1 ? 'checked' : ''}><span>${s}</span></label>`).join('')}</div>`;
      return `${secHead}<fieldset class="fld" data-fld="${f.k}" style="border:0;padding:0;margin:0 0 16px"><legend style="font-weight:600;margin-bottom:6px;padding:0">${esc(f.l)}</legend>${opts}</fieldset>`;
    }
    if (f.t === 'radio') {
      const opts = `<div class="pg-list">${(f.o || []).map(o => {
        const ov = typeof o === 'string' ? o : o.v;
        const ol = typeof o === 'string' ? o : o.l;
        return `<label class="pg-opt"><input type="radio" name="${n}" value="${esc(ov)}" ${val === ov ? 'checked' : ''}><span class="pg-key">${esc(ov.toUpperCase())}</span><span class="pg-txt">${esc(ol)}</span></label>`;
      }).join('')}</div>`;
      return `${secHead}<fieldset class="fld" data-fld="${f.k}" style="border:0;padding:0;margin:0 0 16px"><legend style="font-weight:600;margin-bottom:6px;padding:0">${esc(f.l)}</legend>${opts}</fieldset>`;
    }
    const ph = f.p ? ` placeholder="${esc(f.p)}"` : '';
    let i;
    if (f.t === 'area') i = `<textarea id="${n}" name="${n}" rows="3"${ph}>${esc(val)}</textarea>`;
    else if (f.t === 'text') i = `<input id="${n}" name="${n}" value="${esc(val)}"${ph}>`;
    else i = `<select id="${n}" name="${n}"><option value="">Pilih...</option>${f.o.map(o => `<option ${o === val ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
    return `${secHead}<div class="fld" data-fld="${f.k}"><label for="${n}">${esc(f.l)}</label>${i}</div>`;
  }).join('');
}

function clearFieldErr(fld) {
  if (!fld) return;
  fld.classList.remove('err-fld');
  fld.querySelector('.fld-err')?.remove();
  fld.querySelectorAll('[aria-invalid]').forEach(el => el.removeAttribute('aria-invalid'));
}

function bindForm(fs, onSave, opts = {}) {
  const form = document.getElementById('sf');
  if (!form) return;
  const clearHandler = e => {
    formDirty = true;
    clearFieldErr(e.target.closest('.fld'));
  };
  form.addEventListener('input', clearHandler);
  form.addEventListener('change', clearHandler);

  form.onsubmit = async e => {
    e.preventDefault();
    form.querySelectorAll('.fld').forEach(clearFieldErr);
    const a = {};
    const missing = [];
    for (const f of fs) {
      const checked = f.t === 'scale' || f.t === 'radio';
      const el = form.querySelector(`[name=f_${f.k}]${checked ? ':checked' : ''}`);
      a[f.k] = el ? el.value.trim() : '';
      if (!a[f.k]) missing.push(f);
    }
    if (missing.length) {
      missing.forEach(f => {
        const fld = form.querySelector(`[data-fld="${f.k}"]`);
        if (!fld) return;
        fld.classList.add('err-fld');
        const msg = document.createElement('div');
        msg.className = 'fld-err';
        msg.textContent = 'Bagian ini wajib diisi.';
        fld.appendChild(msg);
        const ctrl = fld.querySelector('input, textarea, select');
        if (ctrl) ctrl.setAttribute('aria-invalid', 'true');
      });
      const firstFld = form.querySelector(`[data-fld="${missing[0].k}"]`);
      if (firstFld) {
        firstFld.scrollIntoView({ behavior: 'smooth', block: 'center' });
        firstFld.querySelector('input, textarea, select')?.focus({ preventScroll: true });
      }
      return toast('Lengkapi semua isian yang ditandai merah.', true);
    }
    const btn = form.querySelector('button[type="submit"]');
    const origText = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Menyimpan...';
    try {
      await onSave(a);
      formDirty = false;
      if (opts.afterSave) opts.afterSave(a);
      toast('Tersimpan. Terima kasih!');
      await loadD();
      renderStudent();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      toast(err.message, true);
      btn.disabled = false;
      btn.textContent = origText;
    }
  };
}

const upsert = async (table, row, key) => { const { error } = await sb.from(table).upsert({ ...row, updated_at: new Date().toISOString() }, { onConflict: key }); if (error) throw error; };

function answersHtml(fs, a, showQuizCheck = false) {
  if (!a) return '<p class="mu">Belum diisi.</p>';
  const hasKnownKey = fs.some(f => a[f.k] != null && a[f.k] !== '');
  if (!hasKnownKey) {
    const entries = Object.entries(a).filter(([, v]) => v != null && v !== '');
    if (!entries.length) return '<p class="mu">Belum diisi.</p>';
    return `<p class="mu" style="font-size:.86rem;margin:4px 0 8px">Tersimpan dalam format kuesioner versi sebelumnya:</p>${entries.map(([k, v]) => `<div class="ans"><b>${esc(k)}</b><span>${esc(v)}</span></div>`).join('')}`;
  }
  return fs.map(f => {
    const raw = a[f.k];
    const txt = formatAnswerText(f, raw);
    let badge = '';
    if (showQuizCheck && f.t === 'radio' && f.ans && raw) {
      const ok = String(raw).toLowerCase() === f.ans;
      badge = ok ? ' <span class="st-ok">(Tepat)</span>' : ' <span class="st-warn">(Kurang tepat)</span>';
    }
    return `<div class="ans"><b>${esc(f.l)}</b><span>${esc(txt)}${badge}</span></div>`;
  }).join('');
}

function unitQuizReviewHtml(quiz) {
  if (!quiz) return '';
  const allOk = quiz.correct === quiz.total;
  const ac = allOk ? '#16a34a' : '#d97706';
  const items = quiz.items.map((it, idx) => `<li class="quiz-item"><div class="quiz-item-head"><b>Soal ${idx + 1}</b><span class="${it.isCorrect ? 'st-ok' : 'st-warn'}">${it.isCorrect ? 'Tepat' : `Kurang tepat (jawaban: ${it.correctCode.toUpperCase()})`}</span></div>${it.exp ? `<p class="mu" style="margin:4px 0 0;font-size:.86rem">${esc(it.exp)}</p>` : ''}</li>`).join('');
  return `<div class="score-card" style="--ac:${ac}"><span class="kicker">Pemahaman materi pilihan ganda</span><h3 style="margin:0 0 4px">${quiz.correct} dari ${quiz.total} jawaban tepat</h3><ul class="quiz-rev">${items}</ul></div>`;
}

function resultViewHtml(studentName, qAns, unitsSource, rAns, opts = {}) {
  const forTeacher = !!opts.forTeacher;
  const persona = getPersona(qAns);
  const conf = getConfidence(qAns);
  const quizAgg = calcAllUnitQuiz(unitsSource);
  const rSum = calcReflectionSummary(rAns);
  const dream = getDreamMap(unitsSource, rAns);

  const heroCard = forTeacher
    ? ''
    : `<div class="card"><span class="tag">Hasil otomatis KOMPAK</span><h2 style="margin-top:0">Hebat, ${esc(studentName)}!</h2><p style="margin-bottom:0">Kamu telah menyelesaikan seluruh perjalanan di KOMPAK. Ini adalah langkah awal yang luar biasa untuk masa depanmu.</p></div>`;

  const personaCard = persona
    ? `<div class="score-card" style="--ac:${persona.color}"><span class="kicker">Persona gaya dirimu</span><div class="persona-head"><span class="persona-ico" style="--ac:${persona.color}">${persona.ico}</span><div><h3 style="margin:0 0 4px">${esc(persona.name)}</h3><p style="margin:0">${esc(persona.desc)}</p></div></div><p style="margin:0"><b>Saran eksplorasi:</b> ${esc(persona.advice)}</p><div class="persona-meta">${conf ? `<span><b>Keyakinan awal:</b> ${esc(conf.label)}</span>` : ''}${quizAgg.total ? `<span><b>Pemahaman materi (Unit 1-5):</b> ${quizAgg.correct} dari ${quizAgg.total} soal pilihan ganda tepat</span>` : ''}</div></div>`
    : `<div class="score-card" style="--ac:#d97706"><span class="kicker">Persona gaya dirimu</span><p style="margin:0">${forTeacher ? 'Persona belum terbentuk (Kuesioner Awal format baru belum diisi).' : 'Lengkapi Kuesioner Awal (Peta Diriku) terlebih dahulu untuk memunculkan persona gaya dirimu.'}</p></div>`;

  const stepsHtml = dream.steps.length
    ? `<ol class="dream-steps">${dream.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>`
    : '<p class="mu">Belum diisi pada Unit 5.</p>';

  const dreamCard = `<div class="card"><span class="tag">Peta mimpimu</span><div class="dream-grid">
<div class="dream-card"><h4>Target utamamu</h4><p>${esc(dream.target || 'Belum diisi pada Unit 5.')}</p></div>
<div class="dream-card"><h4>Rencana 30 hari ke depanmu</h4>${stepsHtml}</div>
<div class="dream-card"><h4>Hal baru yang kamu pelajari</h4><p>${dream.halBaru ? `"${esc(dream.halBaru)}"` : 'Belum diisi pada Refleksi Akhir.'}</p></div>
<div class="dream-card"><h4>Komitmenmu</h4><p>${esc(dream.komitmen || 'Belum diisi pada Refleksi Akhir.')}</p></div>
</div></div>`;

  const scaleCard = rSum
    ? `<div class="score-card" style="--ac:#1556c0"><span class="kicker">Ringkasan skala refleksi akhir</span><h3 style="margin:0 0 4px">Rata-rata kesiapan: ${f1(rSum.avg)} / 4,0 (${rSum.total}/${rSum.max})</h3><div class="bar" style="margin-top:8px"><i style="width:${rSum.pct}%"></i></div></div>`
    : '';

  const closingCard = forTeacher
    ? ''
    : `<div class="card"><p style="margin-top:0">${esc(REFLECTION.closingNote)}</p><div class="result-actions no-print"><button type="button" class="btn" data-t="profil">Kembali ke Beranda</button><button type="button" class="btn alt" id="print-res">Cetak / Simpan hasil</button><button type="button" class="btn-ghost" id="edit-ref">Ubah jawaban refleksi</button></div></div>`;

  return `${heroCard}${personaCard}${dreamCard}${scaleCard}${closingCard}`;
}

// ---------- Dashboard Siswa ----------
const TABS = [['profil', 'Profil'], ['kuesioner', 'Kuesioner'], ...UNITS.map(u => ['u' + u.n, 'Unit ' + u.n]), ['refleksi', 'Refleksi']];
const isDone = k => k === 'kuesioner' ? !!D.q : k === 'refleksi' ? !!D.r : k[0] === 'u' ? !!D.units[k.slice(1)] : false;

function confirmLeaveStudent(targetTab) {
  if (targetTab !== S.tab && formDirty) {
    if (!confirm('Perubahan pada formulir belum disimpan. Tetap pindah halaman?')) return false;
    formDirty = false;
  }
  return true;
}

async function loadD() {
  const id = S.user.id;
  const [q, u, r, m, fb] = await Promise.all([
    sb.from('questionnaire_responses').select('*').eq('student_id', id).maybeSingle(),
    sb.from('unit_progress').select('*').eq('student_id', id),
    sb.from('reflections').select('*').eq('student_id', id).maybeSingle(),
    sb.from('class_members').select('class_id, classes(name, code)').eq('student_id', id).maybeSingle(),
    sb.from('student_feedback').select('*').eq('student_id', id).order('created_at', { ascending: false })
  ]);
  const err = q.error || u.error || r.error || m.error || fb.error;
  if (err) throw err;
  D = {
    q: q.data,
    units: Object.fromEntries((u.data || []).map(x => [x.unit, x])),
    r: r.data,
    cls: m.data?.classes || null,
    feedbacks: fb.data || []
  };
}

async function studentView() {
  setTitle('Dashboard Siswa');
  app.innerHTML = '<p class="wrap">Memuat...</p>';
  try {
    await loadD();
    renderStudent();
  } catch (err) {
    renderLoadError(err.message, studentView);
  }
}

function profilHtml() {
  const locked = !D.cls;
  const n = TABS.filter(([k]) => k !== 'profil' && isDone(k)).length, pct = Math.round(n / TOTAL * 100);
  const persona = getPersona(D.q?.answers);
  const conf = getConfidence(D.q?.answers);
  const rSum = calcReflectionSummary(D.r?.answers);

  const fbList = (D.feedbacks || []).map(f =>
    `<div class="fb-item"><div class="fb-head"><b>${esc(f.teacher_name || 'Guru BK')}</b><span class="mu" style="font-size:.8rem">${fmtDate(f.created_at)}</span></div><p class="fb-body">${esc(f.message)}</p></div>`
  ).join('');

  const lockBanner = locked ? `<div class="score-card" style="--ac:#d97706">
<span class="kicker">Akses materi dan kuesioner terkunci</span>
<p style="margin:0;font-size:.93rem">Kamu belum bergabung ke kelas bimbingan. Masukkan kode kelas dari Guru BK pada kolom di bawah ini agar materi unit dan kuesioner terbuka.</p>
</div>` : '';

  const qBox = persona ? `<div class="score-card" style="--ac:${persona.color}">
<span class="kicker">Persona gaya dirimu (Kuesioner Awal)</span>
<div class="persona-head"><span class="persona-ico" style="--ac:${persona.color}">${persona.ico}</span><div><h3 style="margin:0 0 4px">${esc(persona.name)}</h3><p style="margin:0">${esc(persona.desc)}</p></div></div>
<p style="margin:0"><b>Saran eksplorasi:</b> ${esc(persona.advice)}</p>
${conf ? `<p class="mu" style="margin:6px 0 0;font-size:.86rem">Keyakinan awal: ${esc(conf.label)}</p>` : ''}
</div>` : '';

  const rBox = D.r ? `<div class="score-card" style="--ac:#16a34a">
<span class="kicker">Refleksi akhir selesai</span>
<h3 style="margin:0 0 4px">Hasil feedback otomatis KOMPAK siap dilihat</h3>
<p style="margin:0 0 10px">${rSum ? `Skor refleksi pemahamanmu: ${rSum.total}/${rSum.max} (${rSum.pct}%). ` : ''}Buka halaman hasil untuk melihat persona dan peta mimpimu secara lengkap.</p>
<button type="button" class="btn sm" data-t="refleksi">Lihat halaman hasil</button>
</div>` : '';

  const progItems = TABS.filter(([k]) => k !== 'profil').map(([k]) => {
    const label = k[0] === 'u' ? `Unit ${k.slice(1)}: ${UNITS[k.slice(1) - 1].t}` : k === 'kuesioner' ? QUESTIONNAIRE.title : REFLECTION.title;
    const done = isDone(k);
    return `<li><button type="button" class="prog-item" data-t="${k}" ${locked ? 'disabled' : ''}><span>${esc(label)}</span><span class="${done ? 'st-ok' : 'st-no'}">${done ? 'Selesai' : locked ? 'Terkunci' : 'Belum'}</span></button></li>`;
  }).join('');

  return `${lockBanner}
<div class="card"><h2>Halo, ${esc(S.profile.full_name || 'Siswa')}!</h2><p class="mu">${esc(uname(S.profile.email))} · Siswa</p>
<p class="mu" style="font-size:.85rem;margin:-4px 0 12px">Jika lupa atau ingin mengganti kata sandi, silakan hubungi Guru BK yang mengelola kelasmu.</p>
<h3>Progres pembelajaran: ${pct}%</h3><div class="bar"><i style="width:${pct}%"></i></div><p class="mu">${n} dari ${TOTAL} langkah selesai.</p>
<ul class="prog-list">${progItems}</ul></div>
<div class="card"><h3 style="margin-top:0">Kelas</h3>${D.cls ? `<p>Kamu tergabung di kelas <b>${esc(D.cls.name)}</b>.</p>` : '<p>Kamu belum bergabung ke kelas. Masukkan kode kelas dari Guru BK untuk membuka materi.</p>'}
<form id="jf" class="join-form"><label for="jc" class="sr">Kode kelas</label><input id="jc" placeholder="Kode kelas" maxlength="10" required autocorrect="off" autocapitalize="characters"><button type="submit" class="btn" id="jb">${D.cls ? 'Pindah' : 'Gabung'}</button></form></div>
${qBox}
${rBox}
<div class="card"><h3 style="margin-top:0">Catatan bimbingan dari Guru BK</h3>${fbList || '<p class="mu">Belum ada catatan bimbingan dari Guru BK.</p>'}</div>
<div class="warn">${INTRO.disclaimer}</div><h2>Tujuan dan petunjuk penggunaan</h2>${guideHtml()}`;
}

function renderStudent() {
  formDirty = false;
  const locked = !D.cls;
  if (locked && S.tab !== 'profil') {
    S.tab = 'profil';
  }
  const t = S.tab;
  const tabItem = TABS.find(x => x[0] === t);
  setTitle(tabItem ? tabItem[1] : 'Dashboard Siswa');

  let body;
  const persona = getPersona(D.q?.answers);
  const conf = getConfidence(D.q?.answers);

  if (t === 'profil') body = profilHtml();
  else if (t === 'kuesioner') {
    const scoreHtml = persona ? `<div class="score-card" style="--ac:${persona.color}">
<span class="kicker">Persona gaya dirimu saat ini</span>
<div class="persona-head"><span class="persona-ico" style="--ac:${persona.color}">${persona.ico}</span><div><h3 style="margin:0 0 4px">${esc(persona.name)}</h3><p style="margin:0">${esc(persona.desc)}</p></div></div>
<p style="margin:0"><b>Saran eksplorasi:</b> ${esc(persona.advice)}</p>
${conf ? `<p class="mu" style="margin:6px 0 0;font-size:.86rem">Keyakinan awal: ${esc(conf.label)}</p>` : ''}
</div>` : '';
    body = `<div class="card"><span class="tag">Kuesioner Awal</span><h2>${QUESTIONNAIRE.head}</h2>${QUESTIONNAIRE.html}${scoreHtml}<form id="sf" novalidate>${formHtml(QUESTIONNAIRE.fields, D.q?.answers)}<button type="submit" class="btn">${D.q ? 'Perbarui jawaban' : 'Simpan kuesioner'}</button></form></div><div class="warn">${INTRO.disclaimer}</div>`;
  }
  else if (t === 'refleksi') {
    if (D.r && !S.editRefleksi) {
      body = resultViewHtml(S.profile.full_name || 'Siswa', D.q?.answers, D.units, D.r.answers, { forTeacher: false });
    } else {
      const backBtn = D.r ? `<button type="button" class="btn alt" id="back-res" style="margin-left:8px">Kembali ke halaman hasil</button>` : '';
      body = `<div class="card"><span class="tag">Refleksi Akhir</span><h2>${REFLECTION.head}</h2>${REFLECTION.html}<form id="sf" novalidate>${formHtml(REFLECTION.fields, D.r?.answers)}<div style="display:flex;flex-wrap:wrap;gap:8px"><button type="submit" class="btn">${D.r ? 'Perbarui jawaban' : 'Kirim refleksi'}</button>${backBtn}</div></form></div>`;
    }
  }
  else {
    const u = UNITS[t.slice(1) - 1], row = D.units[u.n];
    const quizBox = unitQuizReviewHtml(calcUnitQuiz(u, row?.answers));
    body = `<div class="card"><span class="tag">Unit ${u.n}</span><h2>${u.t}</h2><p class="mu">${u.d}</p>${u.html}</div>
<div class="card"><span class="tag">Aktivitas Unit ${u.n}</span><p>${u.act.intro}</p>${quizBox}<form id="sf" novalidate>${formHtml(u.act.fields, row?.answers)}<button type="submit" class="btn">${row ? 'Perbarui jawaban' : 'Simpan dan tandai selesai'}</button></form></div>`;
  }

  const i = TABS.findIndex(x => x[0] === t), prev = TABS[i - 1], next = (locked ? null : TABS[i + 1]);
  app.innerHTML = topbar('<span class="role-lbl">Siswa</span>') + `<nav class="tabs" aria-label="Menu pembelajaran">${TABS.map(([k, l]) => {
    const isLocked = locked && k !== 'profil';
    const icon = isLocked ? LOCK_ICO : (isDone(k) ? CHECK_ICO : '');
    return `<button type="button" data-t="${k}" class="${k === t ? 'on' : ''} ${isLocked ? 'locked' : ''}"${isLocked ? ' aria-disabled="true" title="Masuk kelas terlebih dahulu"' : ''}><span>${l}</span>${icon}</button>`;
  }).join('')}</nav>
<main class="wrap">${body}<div class="pager">${prev ? `<button type="button" class="btn alt" data-t="${prev[0]}">‹ Sebelumnya</button>` : '<span></span>'}${next ? `<button type="button" class="btn" data-t="${next[0]}">Selanjutnya ›</button>` : ''}</div></main>`;

  bindTopbar(() => {
    if (!confirmLeaveStudent('profil')) return;
    S.editRefleksi = false;
    S.tab = 'profil'; renderStudent(); window.scrollTo(0, 0);
  });
  bindAccordion();
  app.querySelector('.tabs button.on')?.scrollIntoView({ block: 'nearest', inline: 'center' });

  app.querySelectorAll('[data-t]').forEach(b => b.onclick = () => {
    const targetTab = b.dataset.t;
    if (locked && targetTab !== 'profil') {
      return toast('Akses terkunci. Masukkan kode kelas Guru BK di tab Profil terlebih dahulu.', true);
    }
    if (!confirmLeaveStudent(targetTab)) return;
    S.editRefleksi = false;
    S.tab = targetTab; renderStudent(); window.scrollTo(0, 0);
  });

  const me = S.user.id;
  if (t === 'kuesioner') bindForm(QUESTIONNAIRE.fields, a => upsert('questionnaire_responses', { student_id: me, answers: a }, 'student_id'));
  else if (t === 'refleksi') {
    if (D.r && !S.editRefleksi) {
      const printBtn = document.getElementById('print-res');
      if (printBtn) printBtn.onclick = () => window.print();
      const editBtn = document.getElementById('edit-ref');
      if (editBtn) editBtn.onclick = () => { S.editRefleksi = true; renderStudent(); window.scrollTo(0, 0); };
    } else {
      bindForm(REFLECTION.fields, a => upsert('reflections', { student_id: me, answers: a }, 'student_id'), {
        afterSave: () => { S.editRefleksi = false; }
      });
      const backBtn = document.getElementById('back-res');
      if (backBtn) backBtn.onclick = () => {
        if (formDirty && !confirm('Perubahan pada formulir belum disimpan. Kembali ke halaman hasil?')) return;
        formDirty = false;
        S.editRefleksi = false;
        renderStudent();
        window.scrollTo(0, 0);
      };
    }
  }
  else if (t[0] === 'u') bindForm(UNITS[t.slice(1) - 1].act.fields, a => upsert('unit_progress', { student_id: me, unit: +t.slice(1), answers: a, completed: true }, 'student_id,unit'));
  else {
    const jf = document.getElementById('jf');
    if (jf) jf.onsubmit = async e => {
      e.preventDefault();
      const jcEl = document.getElementById('jc');
      const jb = document.getElementById('jb');
      const origText = jb.textContent;
      jb.disabled = true;
      jb.textContent = 'Memproses...';
      try {
        const { data, error } = await sb.rpc('join_class', { p_code: jcEl.value });
        if (error) throw error;
        toast('Berhasil bergabung ke kelas ' + data);
        await loadD();
        renderStudent();
      } catch (err) {
        toast(err.message, true);
        jb.disabled = false;
        jb.textContent = origText;
      }
    };
  }
}

// ---------- Dashboard Guru BK ----------
async function teacherView() {
  setTitle('Dashboard Guru BK');
  app.innerHTML = '<p class="wrap">Memuat...</p>';
  try {
    const { data, error } = await sb.from('classes').select('*').eq('teacher_id', S.user.id).order('created_at', { ascending: false });
    if (error) throw error;
    T.classes = data || [];
    if (!T.sel || !T.classes.some(c => c.id === T.sel)) T.sel = T.classes[0]?.id || null;
    if (T.sel) await loadClass(T.sel);
    else { T.rows = []; T.feedbacks = {}; T.open = null; }
    renderTeacher(false);
  } catch (err) {
    renderLoadError(err.message, teacherView);
  }
}

async function loadClass(cid, keepOpen = false) {
  if (!keepOpen) T.open = null;
  const { data: ms, error: msErr } = await sb.from('class_members').select('student_id, joined_at').eq('class_id', cid).order('joined_at', { ascending: true });
  if (msErr) throw msErr;
  const ids = (ms || []).map(m => m.student_id);
  if (!ids.length) { T.rows = []; T.feedbacks = {}; return; }
  const [p, q, u, r, fb] = await Promise.all([
    sb.from('profiles').select('id, full_name, email').in('id', ids),
    sb.from('questionnaire_responses').select('*').in('student_id', ids),
    sb.from('unit_progress').select('*').in('student_id', ids),
    sb.from('reflections').select('*').in('student_id', ids),
    sb.from('student_feedback').select('*').in('student_id', ids).order('created_at', { ascending: false })
  ]);
  const err = p.error || q.error || u.error || r.error || fb.error;
  if (err) throw err;
  T.feedbacks = {};
  (fb.data || []).forEach(f => {
    (T.feedbacks[f.student_id] = T.feedbacks[f.student_id] || []).push(f);
  });
  T.rows = ids.map(id => {
    const pr = (p.data || []).find(x => x.id === id) || {}, units = (u.data || []).filter(x => x.student_id === id);
    const qq = (q.data || []).find(x => x.student_id === id), rr = (r.data || []).find(x => x.student_id === id);
    const n = units.length + (qq ? 1 : 0) + (rr ? 1 : 0);
    return { id, name: pr.full_name || '-', email: pr.email || '', q: qq, r: rr, units, pct: Math.round(n / TOTAL * 100) };
  }).sort((a, b) => a.name.localeCompare(b.name, 'id'));
}

// ---------- Ringkasan kelas (grafik) ----------
const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
const f1 = v => v == null ? '-' : v.toFixed(1).replace('.', ',');
const REFLEKSI_ASPEK = [
  ['Mengenal minat dan bakat setelah materi', 's1'],
  ['Memahami beda Universitas dan Politeknik', 's2'],
  ['Sadar memilih karier tidak ikut-ikutan teman', 's3'],
  ['Mulai berdiskusi dengan orang tua atau guru', 's4']
];
const bar = (label, pct, text, cls = '') => `<div class="br"><span class="bl">${label}</span><div class="bt"><i class="${cls}" style="width:${Math.max(0, Math.min(100, pct))}%"></i></div><b>${text}</b></div>`;

function summaryHtml() {
  const R = T.rows, n = R.length;
  if (!n) return '';
  const withQ = R.filter(r => r.q), withR = R.filter(r => r.r);
  const meanProg = Math.round(avg(R.map(r => r.pct)) || 0);
  const done = R.filter(r => r.pct === 100).length, none = R.filter(r => r.pct === 0);
  const steps = [['Kuesioner Awal', r => !!r.q], ...UNITS.map(u => ['Unit ' + u.n + ': ' + u.t, r => r.units.some(x => x.unit === u.n)]), ['Refleksi Akhir', r => !!r.r]];
  const langkah = steps.map(([l, f]) => { const c = R.filter(f).length; return bar(esc(l), c / n * 100, c + '/' + n); }).join('');

  const withPersona = withQ.filter(r => getPersona(r.q.answers));
  const personaBars = Object.values(PERSONAS).map(p => {
    const c = withPersona.filter(r => String(r.q.answers.pg1 || '').toLowerCase() === p.code).length;
    return bar(esc(p.name), withPersona.length ? c / withPersona.length * 100 : 0, c);
  }).join('');

  const confField = QUESTIONNAIRE.fields.find(f => f.k === 'pg2');
  const withConf = withQ.filter(r => getConfidence(r.q.answers));
  const confBars = (confField?.o || []).map(o => {
    const c = withConf.filter(r => String(r.q.answers.pg2 || '').toLowerCase() === o.v).length;
    return bar(esc(o.l), withConf.length ? c / withConf.length * 100 : 0, c);
  }).join('');

  const valsR = k => withR.map(r => +r.r?.answers?.[k]).filter(v => v >= 1 && v <= 4);
  const aspekBars = REFLEKSI_ASPEK.map(([l, k]) => {
    const v = avg(valsR(k));
    return bar(esc(l), (v || 0) / 4 * 100, f1(v));
  }).join('');

  const quizStats = R.map(r => calcAllUnitQuiz(r.units)).filter(q => q.total > 0);
  const quizAvgPct = quizStats.length ? Math.round(avg(quizStats.map(q => (q.correct / q.total) * 100))) : null;

  return `<div class="stats"><div class="stat"><b>${n}</b><span>Siswa bergabung</span></div><div class="stat"><b>${meanProg}%</b><span>Rata-rata progres</span></div><div class="stat"><b>${done}</b><span>Selesai semua</span></div><div class="stat"><b>${none.length}</b><span>Belum mulai</span></div></div>
<div class="card"><h3 style="margin-top:0">Penyelesaian per langkah</h3><p class="mu" style="margin-top:0">Jumlah siswa yang sudah menyelesaikan tiap langkah.</p>${langkah}${none.length ? `<p class="mu" style="margin-bottom:0"><b>Belum mulai:</b> ${none.map(r => esc(r.name)).join(', ')}</p>` : ''}</div>
<div class="grid" style="margin-bottom:16px">
  <div class="card"><h3 style="margin-top:0">Distribusi persona gaya dirimu</h3>${personaBars}<p class="mu" style="font-size:.85rem;margin-bottom:0">Dari ${withPersona.length} siswa yang mengisi Kuesioner Awal format baru.</p></div>
  <div class="card"><h3 style="margin-top:0">Tingkat keyakinan masa depan (awal)</h3>${confBars}<p class="mu" style="font-size:.85rem;margin-bottom:0">Dari ${withConf.length} siswa yang mengisi Kuesioner Awal format baru.</p></div>
</div>
<div class="card"><h3 style="margin-top:0">Refleksi akhir dan pemahaman materi kelas</h3>${aspekBars}${quizAvgPct != null ? `<div class="asp">Ketepatan kuis pemahaman unit</div>${bar('Rata-rata kelas', quizAvgPct, quizAvgPct + '%')}` : ''}
<p class="mu" style="font-size:.85rem;margin-bottom:0">Skala refleksi 1-4 (1 = Sangat Tidak Setuju, 4 = Sangat Setuju), dihitung dari ${withR.length} siswa yang mengisi Refleksi Akhir. Gunakan sebagai bahan percakapan bimbingan.</p></div>`;
}

function studentChart(r) {
  const steps = [['Kuesioner Awal', !!r.q], ...UNITS.map(u => ['Unit ' + u.n, r.units.some(x => x.unit === u.n)]), ['Refleksi Akhir', !!r.r]];
  const chips = steps.map(([l, d]) => `<span class="chip ${d ? 'ok' : 'no'}">${d ? CHECK_ICO : ''}<span>${l}</span></span>`).join('');
  let skala = '<p class="mu">Belum ada jawaban skala refleksi akhir.</p>';
  if (r.r?.answers) {
    const hasScale = REFLEKSI_ASPEK.some(([, k]) => +r.r.answers[k] >= 1);
    if (hasScale) {
      skala = REFLEKSI_ASPEK.map(([l, k]) => {
        const v = +r.r.answers[k] || 0;
        return bar(esc(l), (v / 4) * 100, v ? `${v}/4` : '-');
      }).join('') + '<p class="mu" style="font-size:.85rem">Skala 1-4 (1 = Sangat Tidak Setuju, 4 = Sangat Setuju).</p>';
    }
  }
  const autoFeedback = (r.q || r.r || r.units.length)
    ? resultViewHtml(r.name, r.q?.answers, r.units, r.r?.answers, { forTeacher: true })
    : '<p class="mu">Siswa belum mengisi kuesioner maupun unit pembelajaran.</p>';

  return `<h3>Ringkasan dan hasil feedback otomatis</h3>${autoFeedback}<div class="res-sep">${bar('Progres keseluruhan', r.pct, r.pct + '%')}</div><div style="margin:8px 0">${chips}</div><h3>Aspek skala refleksi akhir</h3>${skala}`;
}

function classPanel(c) {
  const open = T.rows.find(r => r.id === T.open);
  const sFbs = open ? ((T.feedbacks && T.feedbacks[open.id]) || []) : [];
  const fbsHtml = sFbs.map(f =>
    `<div class="fb-item"><div class="fb-head"><b>${esc(f.teacher_name || 'Guru BK')}</b><span style="display:flex;align-items:center;gap:6px"><span class="mu" style="font-size:.8rem">${fmtDate(f.created_at)}</span>${f.teacher_id === S.user.id ? `<button type="button" class="btn-ghost" data-del-fb="${f.id}">Hapus</button>` : ''}</span></div><p class="fb-body">${esc(f.message)}</p></div>`
  ).join('');

  return `<div class="card"><div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap"><div><h2 style="margin:0 0 4px">${esc(c.name)}</h2><p class="mu" style="margin:0">Bagikan kode kelas ini kepada siswa:</p></div><button type="button" class="btn-ghost" id="del-cls">Hapus kelas</button></div><div class="code-row"><div class="code">${esc(c.code)}</div><button type="button" class="btn sm alt" id="copy-code">Salin kode</button></div></div>
${summaryHtml()}
<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px"><h3 style="margin:0">Siswa yang bergabung (${T.rows.length})</h3>${T.rows.length ? '<button type="button" class="btn sm" id="csv">Unduh CSV</button>' : ''}</div>${T.rows.length ? `<div class="tw"><table><thead><tr><th scope="col">Nama</th><th scope="col">NIS</th><th scope="col">Persona</th><th scope="col">Kuesioner</th><th scope="col">Unit</th><th scope="col">Refleksi</th><th scope="col">Progres</th><th scope="col">Aksi</th></tr></thead><tbody>
${T.rows.map(r => {
  const pName = getPersona(r.q?.answers)?.name || '-';
  return `<tr class="${open && open.id === r.id ? 'row-on' : ''}"><td>${esc(r.name)}</td><td>${esc(uname(r.email))}</td><td>${esc(pName)}</td><td>${r.q ? '<span class="st-ok">Selesai</span>' : '<span class="st-no">Belum</span>'}</td><td>${r.units.length}/5</td><td>${r.r ? '<span class="st-ok">Selesai</span>' : '<span class="st-no">Belum</span>'}</td><td><div class="prog-cell"><div class="bar"><i style="width:${r.pct}%"></i></div><span class="pct-txt">${r.pct}%</span></div></td><td><button type="button" class="btn sm${open && open.id === r.id ? ' alt' : ''}" data-o="${r.id}">${open && open.id === r.id ? 'Dibuka' : 'Lihat'}</button></td></tr>`;
}).join('')}</tbody></table></div>` : '<p class="mu">Belum ada siswa yang bergabung.</p>'}</div>
${open ? `<div class="card" id="detail"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><h2 style="margin:0">${esc(open.name)}</h2><button type="button" class="btn sm alt" id="tutup">Tutup</button></div><p class="mu">${esc(uname(open.email))}</p><div class="warn">Jawaban ini adalah gambaran diri menurut siswa, bukan diagnosis atau penilaian mutlak. Gunakan sebagai bahan percakapan bimbingan.</div>
${studentChart(open)}
<div class="card" style="background:var(--b0);border-color:var(--b5);margin:20px 0">
<h3 style="margin-top:0">Catatan bimbingan untuk ${esc(open.name)}</h3>
<p class="mu" style="font-size:.9rem;margin-top:0">Pesan ini akan langsung tampil di halaman profil siswa yang bersangkutan.</p>
${fbsHtml || '<p class="mu">Belum ada catatan bimbingan untuk siswa ini.</p>'}
<form id="ffb" style="margin-top:14px">
<div class="fld" style="margin-bottom:8px">
<label for="fbtx" style="font-size:.9rem">Kirim catatan baru</label>
<textarea id="fbtx" rows="3" placeholder="Tulis catatan, arahan, atau motivasi untuk siswa ini..." required></textarea>
</div>
<button type="submit" class="btn sm" id="fbsb">Kirim catatan ke siswa</button>
</form>
</div>
<h3>${QUESTIONNAIRE.title}</h3>${answersHtml(QUESTIONNAIRE.fields, open.q?.answers)}
${UNITS.map(u => `<h3>Unit ${u.n}: ${u.t}</h3>${answersHtml(u.act.fields, open.units.find(x => x.unit === u.n)?.answers, true)}`).join('')}
<h3>${REFLECTION.title}</h3>${answersHtml(REFLECTION.fields, open.r?.answers)}</div>` : ''}`;
}

function buildCsv(c) {
  const safe = v => { let t = String(v ?? ''); if (/^[=+\-@]/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; };
  const head = ['Nama', 'NIS', 'Kelas', 'Kuesioner selesai', 'Persona Gaya Dirimu', 'Keyakinan awal', 'Unit selesai (dari 5)', 'Skor kuis unit', 'Refleksi selesai', 'Skor refleksi (dari 16)', 'Target utama', 'Progres (%)'];
  const cols = [];
  QUESTIONNAIRE.fields.forEach(f => { head.push('Kuesioner: ' + f.l); cols.push(r => formatAnswerText(f, r.q?.answers?.[f.k])); });
  UNITS.forEach(u => u.act.fields.forEach(f => { head.push('Unit ' + u.n + ': ' + f.l); cols.push(r => formatAnswerText(f, r.units.find(x => x.unit === u.n)?.answers?.[f.k])); }));
  REFLECTION.fields.forEach(f => { head.push('Refleksi: ' + f.l); cols.push(r => formatAnswerText(f, r.r?.answers?.[f.k])); });
  const rows = T.rows.map(r => {
    const persona = getPersona(r.q?.answers);
    const conf = getConfidence(r.q?.answers);
    const quizAgg = calcAllUnitQuiz(r.units);
    const rSum = calcReflectionSummary(r.r?.answers);
    const dream = getDreamMap(r.units, r.r?.answers);
    return [
      r.name, uname(r.email), c.name,
      r.q ? 'Ya' : 'Belum',
      persona ? persona.name : '-',
      conf ? conf.label : '-',
      r.units.length,
      quizAgg.total ? `${quizAgg.correct}/${quizAgg.total}` : '-',
      r.r ? 'Ya' : 'Belum',
      rSum ? rSum.total : '-',
      dream.target || '-',
      r.pct,
      ...cols.map(g => g(r))
    ];
  });
  return '\ufeffsep=,\r\n' + [head, ...rows].map(a => a.map(safe).join(',')).join('\r\n');
}
function exportCsv(c) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([buildCsv(c)], { type: 'text/csv;charset=utf-8' }));
  a.download = 'kompak-' + c.name.replace(/[^a-z0-9]+/gi, '-') + '-' + new Date().toISOString().slice(0, 10) + '.csv';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast('File CSV diunduh.');
}

function renderTeacher(scrollDetail = false) {
  setTitle('Dashboard Guru BK');
  const c = T.classes.find(x => x.id === T.sel);
  app.innerHTML = topbar('<span class="role-lbl">Guru BK</span>') + `<main class="wrap grid2"><aside><div class="card"><h3 style="margin-top:0">Buat kelas baru</h3><form id="nc"><div class="fld"><label for="cn" class="sr">Nama kelas</label><input id="cn" placeholder="Nama kelas, mis. XI IPA 1" required></div><button type="submit" class="btn" id="nc-btn" style="width:100%">Buat kode kelas</button></form></div>
<div class="card"><h3 style="margin-top:0">Kelas saya</h3>${T.classes.map(k => `<button type="button" class="cls ${k.id === T.sel ? 'on' : ''}" data-c="${k.id}"><b>${esc(k.name)}</b><span class="code-inline">${esc(k.code)}</span></button>`).join('') || '<p class="mu">Belum ada kelas.</p>'}</div>
<div class="card"><h3 style="margin-top:0">Reset kata sandi siswa</h3><p class="mu" style="font-size:.88rem;margin-top:0">Hanya untuk siswa di kelas bimbingan Anda.</p><form id="rf-guru" autocomplete="off"><div class="fld"><label for="rg_nis">NIS siswa</label><input id="rg_nis" name="rg_nis" required inputmode="numeric" pattern="[0-9]{3,20}" minlength="3" maxlength="20" autocomplete="off" autocorrect="off" autocapitalize="none" placeholder="Masukkan NIS siswa"></div>${pwField('rg_pw', 'Kata sandi baru', 'new-password', 'Minimal 6 karakter')}<button type="submit" class="btn" id="rg_btn" style="width:100%">Simpan kata sandi baru</button></form></div></aside>
<section>${c ? classPanel(c) : '<div class="card"><p>Buat kelas pertamamu untuk mendapatkan kode kelas.</p></div>'}</section></main>`;

  bindTopbar(() => { T.open = null; renderTeacher(false); window.scrollTo(0, 0); });
  bindPwToggles(app);

  app.querySelectorAll('[data-c]').forEach(b => b.onclick = async () => {
    T.sel = b.dataset.c;
    try {
      await loadClass(T.sel);
      renderTeacher(false);
    } catch (err) {
      toast(err.message, true);
    }
  });
  app.querySelectorAll('[data-o]').forEach(b => b.onclick = () => {
    const id = b.dataset.o;
    if (T.open === id) {
      T.open = null;
      renderTeacher(false);
    } else {
      T.open = id;
      renderTeacher(true);
    }
  });
  const tb = document.getElementById('tutup'); if (tb) tb.onclick = () => { T.open = null; renderTeacher(false); };
  if (scrollDetail && T.open) document.getElementById('detail')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const cb = document.getElementById('csv'); if (cb) cb.onclick = () => exportCsv(c);

  const copyBtn = document.getElementById('copy-code');
  if (copyBtn && c) {
    copyBtn.onclick = async () => {
      try {
        await navigator.clipboard.writeText(c.code);
      } catch (e) {
        const ta = document.createElement('textarea');
        ta.value = c.code; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
      }
      toast('Kode kelas disalin.');
    };
  }

  const delClsBtn = document.getElementById('del-cls');
  if (delClsBtn && c) {
    delClsBtn.onclick = async () => {
      if (!confirm(`Yakin ingin menghapus kelas "${c.name}"? Siswa di kelas ini akan dikeluarkan.`)) return;
      delClsBtn.disabled = true;
      try {
        const { error } = await sb.from('classes').delete().eq('id', c.id);
        if (error) throw error;
        T.sel = null; T.open = null;
        toast('Kelas berhasil dihapus.');
        await teacherView();
      } catch (err) {
        toast(err.message, true);
        delClsBtn.disabled = false;
      }
    };
  }

  document.getElementById('nc').onsubmit = async e => {
    e.preventDefault();
    const cnEl = document.getElementById('cn');
    const ncBtn = document.getElementById('nc-btn');
    const name = cnEl.value.trim();
    if (!name) return;
    ncBtn.disabled = true;
    ncBtn.textContent = 'Membuat...';
    const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    try {
      for (let i = 0; i < 5; i++) {
        const code = Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
        const { data, error } = await sb.from('classes').insert({ teacher_id: S.user.id, name, code }).select().single();
        if (!error) { T.sel = data.id; toast('Kelas dibuat. Kode: ' + code); return teacherView(); }
        if (error.code !== '23505') throw error;
      }
      throw new Error('Gagal membuat kode unik. Coba lagi.');
    } catch (err) {
      toast(err.message, true);
      ncBtn.disabled = false;
      ncBtn.textContent = 'Buat kode kelas';
    }
  };

  const fbForm = document.getElementById('ffb');
  if (fbForm && T.open) {
    fbForm.onsubmit = async e => {
      e.preventDefault();
      const txt = document.getElementById('fbtx');
      const msg = txt.value.trim();
      if (!msg) return;
      const b = document.getElementById('fbsb');
      b.disabled = true;
      b.textContent = 'Mengirim...';
      try {
        const { error } = await sb.from('student_feedback').insert({
          student_id: T.open,
          teacher_id: S.user.id,
          teacher_name: S.profile.full_name || 'Guru BK',
          message: msg
        });
        if (error) throw error;
        toast('Catatan bimbingan terkirim ke siswa.');
        const curOpen = T.open;
        await loadClass(T.sel, true);
        T.open = curOpen;
        renderTeacher(false);
      } catch (err) {
        toast(err.message, true);
        b.disabled = false;
        b.textContent = 'Kirim catatan ke siswa';
      }
    };
  }

  app.querySelectorAll('[data-del-fb]').forEach(btn => {
    btn.onclick = async () => {
      if (!confirm('Hapus catatan bimbingan ini?')) return;
      btn.disabled = true;
      try {
        const { error } = await sb.from('student_feedback').delete().eq('id', btn.dataset.delFb);
        if (error) throw error;
        toast('Catatan bimbingan dihapus.');
        const curOpen = T.open;
        await loadClass(T.sel, true);
        T.open = curOpen;
        renderTeacher(false);
      } catch (err) {
        toast(err.message, true);
        btn.disabled = false;
      }
    };
  });

  bindResetPasswordForm('rf-guru', 'rg_nis', 'rg_pw', 'rg_btn', false);
}

function bindResetPasswordForm(formId, inputId, pwId, btnId, allowEmail) {
  const form = document.getElementById(formId);
  if (!form) return;
  form.onsubmit = async e => {
    e.preventDefault();
    const idEl = document.getElementById(inputId);
    const pwEl = document.getElementById(pwId);
    const btn = document.getElementById(btnId);
    const raw = idEl.value.trim();
    const identifier = allowEmail ? raw : raw.replace(/\s+/g, '');
    const password = pwEl.value;
    const isDigits = /^[0-9]+$/.test(identifier);
    if ((!allowEmail || isDigits) && !/^[0-9]{3,20}$/.test(identifier)) {
      idEl.focus();
      return toast('NIS siswa harus berupa angka saja (3-20 digit).', true);
    }
    if (allowEmail && !isDigits && !identifier.includes('@')) {
      idEl.focus();
      return toast('Masukkan NIS siswa (angka) atau email Guru BK yang valid.', true);
    }
    if (password.length < 6) {
      pwEl.focus();
      return toast('Kata sandi baru minimal 6 karakter.', true);
    }
    btn.disabled = true;
    btn.textContent = 'Menyimpan...';
    try {
      const { data, error } = await sb.rpc('reset_user_password', { p_identifier: identifier, p_new_password: password });
      if (error) throw error;
      toast(`Kata sandi untuk ${data || identifier} berhasil diperbarui.`);
      form.reset();
      pwEl.type = 'password';
      const toggle = form.querySelector('[data-pw]');
      if (toggle) {
        toggle.innerHTML = EYE_OPEN;
        toggle.setAttribute('aria-label', 'Tampilkan kata sandi');
        toggle.setAttribute('aria-pressed', 'false');
      }
    } catch (err) {
      toast(err.message, true);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Simpan kata sandi baru';
    }
  };
}

// ---------- Dashboard Administrator ----------
async function loadAdminData() {
  const [tch, stu, cls] = await Promise.all([
    sb.from('profiles').select('*').eq('role', 'guru').order('created_at', { ascending: false }),
    sb.from('profiles').select('*').eq('role', 'siswa').order('created_at', { ascending: false }),
    sb.from('classes').select('*, profiles(full_name, email)').order('created_at', { ascending: false })
  ]);
  const err = tch.error || stu.error || cls.error;
  if (err) throw err;
  A = { teachers: tch.data || [], students: stu.data || [], classes: cls.data || [] };
}

async function adminView() {
  setTitle('Dashboard Administrator');
  app.innerHTML = '<p class="wrap">Memuat data Administrator...</p>';
  try {
    await loadAdminData();
    renderAdmin();
  } catch (err) {
    renderLoadError(err.message, adminView);
  }
}

function renderAdmin() {
  setTitle('Dashboard Administrator');
  const adminName = S.profile.full_name || 'Fahri Arifin';
  app.innerHTML = topbar('<span class="role-lbl">Administrator: ' + esc(adminName) + '</span>') + `<main class="wrap">
<div class="stats cols3">
  <div class="stat"><b>${A.teachers.length}</b><span>Guru BK</span></div>
  <div class="stat"><b>${A.students.length}</b><span>Siswa</span></div>
  <div class="stat"><b>${A.classes.length}</b><span>Kelas dibuat</span></div>
</div>

<div class="card">
  <span class="tag">Pengelolaan Guru BK</span>
  <h2 style="margin-top:4px">Buat akun Guru BK baru</h2>
  <p class="mu">Guru BK yang ingin bergabung harus menghubungi Administrator (${esc(adminName)}). Buat akun masuk untuk Guru BK di bawah ini:</p>
  <form id="af-guru" autocomplete="off" style="max-width:540px">
    <div class="fld"><label for="g_nm">Nama lengkap Guru BK</label><input id="g_nm" name="g_nm" required autocomplete="off" placeholder="Contoh: Dra. Hj. Siti Rahma, M.Pd."></div>
    <div class="fld"><label for="g_em">Email Guru BK</label><input id="g_em" name="g_em" type="email" required autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" placeholder="Contoh: siti.rahma@sekolah.sch.id"></div>
    ${pwField('g_pw', 'Kata sandi akun', 'new-password', 'Minimal 6 karakter')}
    <button type="submit" class="btn" id="g_btn">Buat akun Guru BK</button>
  </form>
</div>

<div class="card">
  <span class="tag">Pengelolaan kata sandi</span>
  <h2 style="margin-top:4px">Reset kata sandi Siswa &amp; Guru BK</h2>
  <p class="mu">Masukkan NIS untuk akun Siswa atau email untuk akun Guru BK, lalu isi kata sandi baru.</p>
  <form id="rf-admin" autocomplete="off" style="max-width:540px">
    <div class="fld"><label for="ra_id">NIS siswa atau email Guru BK</label><input id="ra_id" name="ra_id" required autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" placeholder="Contoh: 12345 atau siti.rahma@sekolah.sch.id"></div>
    ${pwField('ra_pw', 'Kata sandi baru', 'new-password', 'Minimal 6 karakter')}
    <button type="submit" class="btn" id="ra_btn">Simpan kata sandi baru</button>
  </form>
</div>

<div class="card">
  <h3 style="margin-top:0">Daftar Guru BK (${A.teachers.length})</h3>
  ${A.teachers.length ? `<div class="tw"><table><thead><tr><th scope="col">Nama lengkap</th><th scope="col">Email</th><th scope="col">Terdaftar</th><th scope="col">Aksi</th></tr></thead><tbody>
  ${A.teachers.map(g => `<tr><td><b>${esc(g.full_name || '-')}</b></td><td>${esc(g.email)}</td><td>${fmtDate(g.created_at)}</td><td><button type="button" class="btn-ghost" data-del-guru="${g.id}">Hapus</button></td></tr>`).join('')}
  </tbody></table></div>` : '<p class="mu">Belum ada Guru BK terdaftar.</p>'}
</div>

<div class="card">
  <h3 style="margin-top:0">Daftar kelas (${A.classes.length})</h3>
  ${A.classes.length ? `<div class="tw"><table><thead><tr><th scope="col">Nama kelas</th><th scope="col">Kode</th><th scope="col">Guru BK</th><th scope="col">Dibuat</th><th scope="col">Aksi</th></tr></thead><tbody>
  ${A.classes.map(k => `<tr><td><b>${esc(k.name)}</b></td><td><span class="code-inline">${esc(k.code)}</span></td><td>${esc(k.profiles?.full_name || k.profiles?.email || '-')}</td><td>${fmtDate(k.created_at)}</td><td><button type="button" class="btn-ghost" data-del-cls="${k.id}">Hapus</button></td></tr>`).join('')}
  </tbody></table></div>` : '<p class="mu">Belum ada kelas.</p>'}
</div>

<div class="card">
  <h3 style="margin-top:0">Daftar siswa terdaftar (${A.students.length})</h3>
  ${A.students.length ? `<div class="tw"><table><thead><tr><th scope="col">Nama siswa</th><th scope="col">NIS</th><th scope="col">Terdaftar</th><th scope="col">Aksi</th></tr></thead><tbody>
  ${A.students.map(s => `<tr><td>${esc(s.full_name || '-')}</td><td>${esc(uname(s.email))}</td><td>${fmtDate(s.created_at)}</td><td><button type="button" class="btn-ghost" data-del-siswa="${s.id}">Hapus</button></td></tr>`).join('')}
  </tbody></table></div>` : '<p class="mu">Belum ada siswa terdaftar.</p>'}
</div>
</main>
${footerHtml(false)}`;

  bindTopbar(() => window.scrollTo(0, 0));
  bindPwToggles(app);

  const guruForm = document.getElementById('af-guru');
  if (guruForm) {
    guruForm.onsubmit = async e => {
      e.preventDefault();
      const nmEl = document.getElementById('g_nm');
      const emEl = document.getElementById('g_em');
      const pwEl = document.getElementById('g_pw');
      const b = document.getElementById('g_btn');
      const name = nmEl.value.trim();
      const email = emEl.value.trim().toLowerCase();
      const password = pwEl.value;
      if (!name) { nmEl.focus(); return toast('Nama lengkap Guru BK wajib diisi.', true); }
      if (!email || password.length < 6) return;

      b.disabled = true;
      b.textContent = 'Membuat akun...';
      try {
        const res = await fetch(`${CONFIG.SUPABASE_URL}/auth/v1/signup`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': CONFIG.SUPABASE_ANON_KEY,
            'Authorization': `Bearer ${CONFIG.SUPABASE_ANON_KEY}`
          },
          body: JSON.stringify({ email, password, data: { full_name: name } })
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) {
          const msg = body.msg || body.error_description || body.message || 'Gagal membuat akun.';
          if (/already registered|already exists/i.test(msg)) throw new Error('Email ini sudah terdaftar. Gunakan email lain.');
          throw new Error(msg);
        }
        const newUser = body.user || body;
        if (!newUser?.id || (Array.isArray(newUser.identities) && newUser.identities.length === 0)) {
          throw new Error('Email ini sudah terdaftar. Gunakan email lain.');
        }

        const { error: roleErr } = await sb.rpc('admin_set_role', { p_user_id: newUser.id, p_role: 'guru' });
        if (roleErr) throw roleErr;

        await sb.from('profiles').update({ full_name: name }).eq('id', newUser.id);
        toast('Akun Guru BK berhasil dibuat.');
        guruForm.reset();
        await loadAdminData();
        renderAdmin();
      } catch (err) {
        toast(err.message, true);
        b.disabled = false;
        b.textContent = 'Buat akun Guru BK';
      }
    };
  }

  app.querySelectorAll('[data-del-guru]').forEach(btn => {
    btn.onclick = async () => {
      if (!confirm('Yakin ingin menghapus akun Guru BK ini? Kelas dan bimbingan guru ini akan ikut terhapus.')) return;
      btn.disabled = true;
      try {
        const { error } = await sb.rpc('admin_delete_user', { p_user_id: btn.dataset.delGuru });
        if (error) throw error;
        toast('Akun Guru BK berhasil dihapus.');
        await loadAdminData();
        renderAdmin();
      } catch (err) {
        toast(err.message, true);
        btn.disabled = false;
      }
    };
  });

  app.querySelectorAll('[data-del-cls]').forEach(btn => {
    btn.onclick = async () => {
      if (!confirm('Yakin ingin menghapus kelas ini? Data keanggotaan siswa di kelas ini akan ikut terhapus.')) return;
      btn.disabled = true;
      try {
        const { error } = await sb.from('classes').delete().eq('id', btn.dataset.delCls);
        if (error) throw error;
        toast('Kelas berhasil dihapus.');
        await loadAdminData();
        renderAdmin();
      } catch (err) {
        toast(err.message, true);
        btn.disabled = false;
      }
    };
  });

  app.querySelectorAll('[data-del-siswa]').forEach(btn => {
    btn.onclick = async () => {
      if (!confirm('Yakin ingin menghapus akun Siswa ini? Seluruh jawaban dan progres siswa akan ikut terhapus.')) return;
      btn.disabled = true;
      try {
        const { error } = await sb.rpc('admin_delete_user', { p_user_id: btn.dataset.delSiswa });
        if (error) throw error;
        toast('Akun Siswa berhasil dihapus.');
        await loadAdminData();
        renderAdmin();
      } catch (err) {
        toast(err.message, true);
        btn.disabled = false;
      }
    };
  });

  bindResetPasswordForm('rf-admin', 'ra_id', 'ra_pw', 'ra_btn', true);
}

init();
