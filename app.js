// KOMPAK - logika aplikasi. Bagian: util, auth, tampilan beranda/login, dashboard siswa, dashboard guru, dashboard admin.
const sb = supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
const app = document.getElementById('app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const S = { user: null, profile: null, tab: 'profil' };   // sesi
let D = { q: null, units: {}, r: null, cls: null, feedbacks: [] }; // data siswa
let T = { classes: [], sel: null, rows: [], open: null, feedbacks: {} }; // data guru
let A = { teachers: [], students: [], classes: [] };      // data admin
const TOTAL = 7; // kuesioner + 5 unit + refleksi
const STUDENT_DOMAIN = 'kompak.online';
const uname = e => String(e || '').replace('@' + STUDENT_DOMAIN, '').replace(/^siswa_/, '');
const fmtDate = d => {
  if (!d) return '-';
  try {
    return new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch (e) { return String(d); }
};

// Hitung skor kuesioner awal & kategori range
function calcKuesionerScore(ans) {
  if (!ans) return null;
  const ks = ['s1', 's2', 's3', 's4', 's5'];
  const vals = ks.map(k => +ans[k]).filter(Boolean);
  if (vals.length < ks.length) return null;
  const total = vals.reduce((a, b) => a + b, 0);
  let range = '', desc = '', color = '#1556c0';
  if (total >= 17) {
    range = 'Sangat Siap';
    desc = 'Pemahaman potensi diri dan gambaran karier sudah sangat baik dan matang.';
    color = '#16a34a';
  } else if (total >= 13) {
    range = 'Cukup Siap';
    desc = 'Sudah mulai mengenali potensi diri, perlu memperdalam informasi karier dan studi lanjutan.';
    color = '#2563eb';
  } else if (total >= 9) {
    range = 'Perlu Pendalaman';
    desc = 'Masih ragu terhadap minat dan bakat. Pelajari materi unit KOMPAK secara bertahap.';
    color = '#d97706';
  } else {
    range = 'Tahap Awal';
    desc = 'Baru memulai pengenalan diri. Sangat disarankan berkonsultasi dengan Guru BK.';
    color = '#dc2626';
  }
  return { total, max: 20, pct: Math.round((total / 20) * 100), range, desc, color };
}

// Hitung feedback otomatis hasil evaluasi refleksi
function calcReflectionFeedback(rAns, qAns) {
  if (!rAns) return null;
  const ks = ['s1', 's2', 's3', 's4', 's5'];
  const rVals = ks.map(k => +rAns[k]).filter(Boolean);
  if (rVals.length < ks.length) return null;
  const total = rVals.reduce((a, b) => a + b, 0);

  let delta = 0;
  if (qAns) {
    const qVals = ks.map(k => +qAns[k]).filter(Boolean);
    if (qVals.length === ks.length) {
      delta = total - qVals.reduce((a, b) => a + b, 0);
    }
  }

  let title = '', feedback = '', color = '#1556c0';
  if (delta > 2) {
    title = 'Perkembangan Sangat Positif!';
    feedback = `Skor pemahamanmu naik ${delta} poin dari awal pembelajaran. Kamu menunjukkan peningkatan pemahaman diri dan wawasan karier yang signifikan setelah mempelajari lima unit KOMPAK. Lanjutkan rencanamu!`;
    color = '#16a34a';
  } else if (total >= 17) {
    title = 'Kesiapan Diri Sangat Baik!';
    feedback = 'Kamu telah menyelesaikan bimbingan dengan pemahaman yang matang mengenai minat, bakat, serta langkah masa depan. Diskusikan rencana pilihan kariermu bersama Guru BK dan orang tua.';
    color = '#16a34a';
  } else if (total >= 13) {
    title = 'Refleksi Diri Berkembang';
    feedback = 'Kamu sudah memiliki fondasi yang baik untuk menentukan pilihan studi dan pekerjaan. Terus asah keterampilan dan jalankan langkah-langkah yang telah kamu rencanakan.';
    color = '#2563eb';
  } else {
    title = 'Perlu Pendampingan Lanjutan';
    feedback = 'Mengenal diri adalah proses bertahap. Jangan ragu meminta bantuan dan saran lanjutan dari Guru BK agar kamu semakin mantap menentukan langkah.';
    color = '#d97706';
  }

  return { total, max: 20, pct: Math.round((total / 20) * 100), title, feedback, delta, color };
}

function toast(m, err) {
  const t = document.getElementById('toast');
  t.textContent = m; t.className = err ? 'err' : ''; t.style.display = 'block';
  clearTimeout(toast.h); toast.h = setTimeout(() => t.style.display = 'none', 3500);
}
const errMsg = (e, role) => /Invalid login/i.test(e.message)
  ? (role === 'siswa' ? 'NIS atau kata sandi salah.' : 'Email atau kata sandi salah.')
  : /already registered/i.test(e.message) ? 'Akun ini sudah terdaftar.' : e.message;

// ---------- Auth ----------
async function loadProfile(u) {
  S.user = u;
  const { data } = await sb.from('profiles').select('*').eq('id', u.id).single();
  S.profile = data;
}
async function init() {
  const { data: { session } } = await sb.auth.getSession();
  if (session) await loadProfile(session.user);
  sb.auth.onAuthStateChange(ev => { if (ev === 'SIGNED_OUT') { S.user = S.profile = null; route(); } });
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
const logout = () => { sb.auth.signOut(); location.hash = 'beranda'; };

// ---------- Beranda ----------
const guideHtml = () => `<div class="grid"><div class="card"><h3 style="margin-top:0">Tujuan Penggunaan</h3><p>Melalui media KOMPAK, kamu diharapkan dapat:</p><ol>${INTRO.goals.map(g => `<li>${g}</li>`).join('')}</ol></div>
<div class="card"><h3 style="margin-top:0">Petunjuk Penggunaan</h3><p>Agar lebih mudah menggunakan KOMPAK, ikuti langkah berikut:</p><ol>${INTRO.steps.map(g => `<li>${g}</li>`).join('')}</ol></div></div>`;

function homeView() {
  app.innerHTML = `<header class="hero"><div class="logo-card"><img src="logo.png" alt="Logo KOMPAK - Kenali Potensi dan Arah Karier"></div><h1 class="sr">KOMPAK - Kenali Potensi dan Arah Karier</h1>
<p class="slogan">"${INTRO.slogan || INTRO.tagline}"</p><p>${INTRO.welcome}</p><p><b>${INTRO.start}</b></p>
<div class="chips">${INTRO.chips.map(c => `<span>${c}</span>`).join('')}</div>
<div class="cta"><a class="btn" href="#masuk/siswa">Masuk sebagai Siswa</a><a class="btn alt" href="#masuk/guru">Masuk sebagai Guru BK</a></div>${ART.hero}</header>
<main class="wrap"><h2>Tujuan dan Petunjuk Penggunaan</h2>${guideHtml()}
<h2 style="margin-top:28px">Lima Unit Pembelajaran</h2><p>Setiap unit saling berkaitan. Pelajari semuanya agar kamu semakin memahami arah masa depanmu.</p>
<div class="grid">${UNITS.map(u => `<div class="card"><div class="ico">${ART.units[u.n - 1]}</div><span class="tag">UNIT ${u.n}</span><h3 style="margin-top:0">${u.t}</h3><p class="mu">${u.d}</p></div>`).join('')}</div></main>
<footer class="ftr"><p>© KOMPAK · <a href="#masuk/admin">Login Administrator</a></p></footer>`;
}

// ---------- Login / Daftar ----------
function authView(role, reg) {
  const guru = role === 'guru', admin = role === 'admin';
  const title = admin ? 'Masuk Administrator' : guru ? 'Masuk Guru BK' : reg ? 'Buat Akun Siswa' : 'Masuk Siswa';
  const subtitle = admin
    ? '<p class="mu">Panel kelola website &amp; akun Guru BK.</p>'
    : guru
    ? '<p class="mu">Akun Guru BK dibuat oleh Administrator. Belum punya akun? Silakan hubungi administrator.</p>'
    : '';

  app.innerHTML = `<main class="wrap"><div class="card auth"><a href="#beranda" class="logo"><img src="logo-icon.png" alt="" width="40" height="40"><span>KOMPAK</span></a>
<h2 style="margin-top:12px">${title}</h2>
${subtitle}
<form id="af">${reg ? '<div class="fld"><label>Nama lengkap</label><input id="nm" required autocomplete="name"></div>' : ''}
${(admin || guru) ? `<div class="fld"><label>${admin ? 'Email Administrator' : 'Email'}</label><input id="em" type="email" required autocomplete="email" placeholder="Masukkan alamat email"></div>` : '<div class="fld"><label>NIS</label><input id="em" required inputmode="numeric" pattern="[0-9]{3,20}" minlength="3" maxlength="20" autocomplete="username" placeholder="Masukkan NIS (angka saja)"></div>'}
<div class="fld"><label>Kata sandi</label><input id="pw" type="password" required minlength="6" autocomplete="${reg ? 'new-password' : 'current-password'}"></div>
<button class="btn" style="width:100%">${reg ? 'Daftar' : 'Masuk'}</button></form>
<p style="margin-top:16px;text-align:center">${admin ? '<a href="#beranda">‹ Beranda</a> · <a href="#masuk/guru">Guru BK</a> · <a href="#masuk/siswa">Siswa</a>' : guru ? '<a href="#masuk/siswa">Masuk sebagai Siswa</a>' : reg ? 'Sudah punya akun? <a href="#masuk/siswa">Masuk</a>' : 'Belum punya akun? <a href="#daftar/siswa">Daftar</a> · <a href="#masuk/guru">Guru BK</a>'}</p></div></main>
<footer class="ftr"><p>© KOMPAK · <a href="#masuk/admin">Login Administrator</a></p></footer>`;

  document.getElementById('af').onsubmit = async e => {
    e.preventDefault();
    let email = em.value.trim();
    const password = pw.value, btn = e.target.querySelector('button');
    if (role === 'siswa') {
      const u = email.replace(/\s+/g, '');
      if (!/^[0-9]{3,20}$/.test(u)) return toast('NIS harus berupa angka saja (3-20 digit).', true);
      email = 'siswa_' + u + '@' + STUDENT_DOMAIN;
    }
    btn.disabled = true;
    try {
      let res;
      if (reg) {
        res = await sb.auth.signUp({ email, password, options: { data: { full_name: nm.value.trim() } } });
        if (res.error) throw res.error;
        if (!res.data.session) { toast('Akun dibuat. Cek email untuk konfirmasi, lalu masuk.'); location.hash = 'masuk/siswa'; return; }
      } else {
        res = await sb.auth.signInWithPassword({ email, password });
        if (res.error) throw res.error;
      }
      await loadProfile(res.data.user);
      if (!S.profile || S.profile.role !== role) {
        await sb.auth.signOut(); S.user = S.profile = null;
        throw new Error(role === 'admin' ? 'Akun ini bukan akun Administrator.' : role === 'guru' ? 'Akun ini bukan akun Guru BK.' : 'Akun ini bukan akun siswa.');
      }
      location.hash = ''; route();
    } catch (err) { toast(errMsg(err, role), true); btn.disabled = false; }
  };
}

// ---------- Formulir generik ----------
function formHtml(fs, v = {}) {
  return fs.map(f => {
    const val = v[f.k] ?? '', n = 'f_' + f.k; let i;
    if (f.t === 'area') i = `<textarea name="${n}" rows="3">${esc(val)}</textarea>`;
    else if (f.t === 'text') i = `<input name="${n}" value="${esc(val)}">`;
    else if (f.t === 'select') i = `<select name="${n}"><option value="">Pilih...</option>${f.o.map(o => `<option ${o === val ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
    else i = `<div class="scale">${SCALE.map((s, j) => `<label><input type="radio" name="${n}" value="${j + 1}" ${val == j + 1 ? 'checked' : ''}>${s}</label>`).join('')}</div>`;
    return `<div class="fld"><label>${f.l}</label>${i}</div>`;
  }).join('');
}
function bindForm(fs, onSave) {
  const form = document.getElementById('sf');
  form.onsubmit = async e => {
    e.preventDefault();
    const a = {};
    for (const f of fs) { const el = form.querySelector(`[name=f_${f.k}]${f.t === 'scale' ? ':checked' : ''}`); a[f.k] = el ? el.value.trim() : ''; }
    if (fs.some(f => !a[f.k])) return toast('Lengkapi semua isian dulu ya.', true);
    const btn = form.querySelector('button'); btn.disabled = true;
    try { await onSave(a); toast('Tersimpan. Terima kasih!'); await loadD(); renderStudent(); }
    catch (err) { toast(err.message, true); btn.disabled = false; }
  };
}
const upsert = async (table, row, key) => { const { error } = await sb.from(table).upsert({ ...row, updated_at: new Date().toISOString() }, { onConflict: key }); if (error) throw error; };
const answersHtml = (fs, a) => a ? fs.map(f => `<div class="ans"><b>${esc(f.l)}</b><span>${f.t === 'scale' ? esc(SCALE[a[f.k] - 1] || '-') : esc(a[f.k] || '-')}</span></div>`).join('') : '<p class="mu">Belum diisi.</p>';

// ---------- Dashboard Siswa ----------
const TABS = [['profil', 'Profil'], ['kuesioner', 'Kuesioner'], ...UNITS.map(u => ['u' + u.n, 'Unit ' + u.n]), ['refleksi', 'Refleksi']];
const isDone = k => k === 'kuesioner' ? !!D.q : k === 'refleksi' ? !!D.r : k[0] === 'u' ? !!D.units[k.slice(1)] : false;
const topbar = (badge = '') => `<div class="top"><div><a class="logo" href="#"><img src="logo-icon.png" alt="" width="34" height="34"><span>KOMPAK</span></a><span class="who">${esc(S.profile.full_name || S.profile.email)}${badge}<button class="btn sm alt" id="lo">Keluar</button></span></div></div>`;

async function loadD() {
  const id = S.user.id;
  const [q, u, r, m, fb] = await Promise.all([
    sb.from('questionnaire_responses').select('*').eq('student_id', id).maybeSingle(),
    sb.from('unit_progress').select('*').eq('student_id', id),
    sb.from('reflections').select('*').eq('student_id', id).maybeSingle(),
    sb.from('class_members').select('class_id, classes(name, code)').eq('student_id', id).maybeSingle(),
    sb.from('student_feedback').select('*').eq('student_id', id).order('created_at', { ascending: false })
  ]);
  D = {
    q: q.data,
    units: Object.fromEntries((u.data || []).map(x => [x.unit, x])),
    r: r.data,
    cls: m.data?.classes || null,
    feedbacks: fb.data || []
  };
}
async function studentView() { app.innerHTML = '<p class="wrap">Memuat...</p>'; await loadD(); renderStudent(); }

function profilHtml() {
  const locked = !D.cls;
  const n = TABS.filter(([k]) => k !== 'profil' && isDone(k)).length, pct = Math.round(n / TOTAL * 100);
  const qScore = calcKuesionerScore(D.q?.answers);
  const rFb = calcReflectionFeedback(D.r?.answers, D.q?.answers);

  const fbList = (D.feedbacks || []).map(f =>
    `<div class="fb-item"><div class="fb-head"><b>${esc(f.teacher_name || 'Guru BK')}</b><span class="mu" style="font-size:.8rem">${fmtDate(f.created_at)}</span></div><p class="fb-body">${esc(f.message)}</p></div>`
  ).join('');

  const lockBanner = locked ? `<div class="warn" style="background:#fff3cd;border-left:4px solid #f59e0b;padding:12px 14px;border-radius:10px;margin-bottom:14px">
<b style="color:#b45309">🔒 Akses Materi & Kuesioner Terkunci</b>
<p style="margin:4px 0 0;color:#92400e;font-size:.9rem">Kamu belum bergabung ke kelas bimbingan. Masukkan kode kelas dari Guru BK pada kolom di bawah ini agar materi unit dan kuesioner terbuka.</p>
</div>` : '';

  const qBox = qScore ? `<div class="card" style="border-left:4px solid ${qScore.color};background:var(--b0)">
<span class="tag" style="background:${qScore.color};color:#fff">HASIL KUESIONER AWAL</span>
<h3 style="margin:6px 0 2px">Kategori: ${qScore.range} (${qScore.total}/20)</h3>
<p style="margin:0 0 6px">${qScore.desc}</p>
<div class="bar"><i style="width:${qScore.pct}%;background:${qScore.color}"></i></div>
</div>` : '';

  const rBox = rFb ? `<div class="card" style="border-left:4px solid ${rFb.color};background:var(--b0)">
<span class="tag" style="background:var(--b7);color:#fff">FEEDBACK OTOMATIS REFLEKSI</span>
<h3 style="margin:6px 0 2px">${rFb.title} (${rFb.total}/20${rFb.delta ? `, ${rFb.delta > 0 ? '+' : ''}${rFb.delta} poin` : ''})</h3>
<p style="margin:0 0 6px">${rFb.feedback}</p>
<div class="bar"><i style="width:${rFb.pct}%;background:${rFb.color}"></i></div>
</div>` : '';

  return `${lockBanner}
<div class="card"><h2>Halo, ${esc(S.profile.full_name || 'Siswa')}!</h2><p class="mu">${esc(uname(S.profile.email))} · Siswa</p>
<h3>Progres Pembelajaran: ${pct}%</h3><div class="bar"><i style="width:${pct}%"></i></div><p class="mu">${n} dari ${TOTAL} langkah selesai.</p>
<ul>${TABS.filter(([k]) => k !== 'profil').map(([k, l]) => `<li>${isDone(k) ? '✅' : '⬜'} ${k[0] === 'u' ? UNITS[k.slice(1) - 1].t : k === 'kuesioner' ? QUESTIONNAIRE.title : REFLECTION.title}</li>`).join('')}</ul></div>
<div class="card"><h3 style="margin-top:0">Kelas</h3>${D.cls ? `<p>Kamu tergabung di kelas <b>${esc(D.cls.name)}</b>.</p>` : '<p>Kamu belum bergabung ke kelas. Masukkan kode kelas dari Guru BK untuk membuka materi.</p>'}
<form id="jf" style="display:flex;gap:8px"><input id="jc" placeholder="Kode kelas" maxlength="10" required style="text-transform:uppercase"><button class="btn">${D.cls ? 'Pindah' : 'Gabung'}</button></form></div>
${qBox}
${rBox}
<div class="card"><h3 style="margin-top:0">Catatan & Feedback dari Guru BK</h3>${fbList || '<p class="mu">Belum ada catatan bimbingan dari Guru BK.</p>'}</div>
<div class="warn">${INTRO.disclaimer}</div><h2>Tujuan dan Petunjuk Penggunaan</h2>${guideHtml()}`;
}

function renderStudent() {
  const locked = !D.cls;
  if (locked && S.tab !== 'profil') {
    S.tab = 'profil';
  }
  const t = S.tab;
  let body;
  const qScore = calcKuesionerScore(D.q?.answers);
  const rFb = calcReflectionFeedback(D.r?.answers, D.q?.answers);

  if (t === 'profil') body = profilHtml();
  else if (t === 'kuesioner') {
    const scoreHtml = qScore ? `<div class="card" style="border-left:4px solid ${qScore.color};background:var(--b0);margin-bottom:16px">
<span class="tag" style="background:${qScore.color};color:#fff">SKOR KUESIONER AWAL</span>
<h3 style="margin:8px 0 4px">Kategori: ${qScore.range} (${qScore.total}/20)</h3>
<p style="margin:0 0 8px">${qScore.desc}</p>
<div class="bar"><i style="width:${qScore.pct}%;background:${qScore.color}"></i></div>
<p class="mu" style="font-size:.85rem;margin:6px 0 0">Rentang skor: 5–8 (Tahap Awal) · 9–12 (Perlu Pendalaman) · 13–16 (Cukup Siap) · 17–20 (Sangat Siap)</p></div>` : '';
    body = `<div class="card"><span class="tag">KUESIONER</span><h2>${QUESTIONNAIRE.head}</h2>${QUESTIONNAIRE.html}${scoreHtml}<form id="sf">${formHtml(QUESTIONNAIRE.fields, D.q?.answers)}<button class="btn">${D.q ? 'Perbarui jawaban' : 'Simpan kuesioner'}</button></form></div><div class="warn">${INTRO.disclaimer}</div>`;
  }
  else if (t === 'refleksi') {
    const fbHtml = rFb ? `<div class="card" style="border:2px solid var(--b5);background:var(--b0);margin-bottom:16px">
<span class="tag" style="background:var(--b7);color:#fff">FEEDBACK OTOMATIS SISTEM</span>
<h3 style="margin:8px 0 4px">${rFb.title}</h3>
<p style="margin:0 0 10px">${rFb.feedback}</p>
<div class="bar"><i style="width:${rFb.pct}%;background:${rFb.color}"></i></div>
<p class="mu" style="font-size:.85rem;margin:6px 0 0">Skor Evaluasi Diri: <b>${rFb.total}/20 (${rFb.pct}%)</b>${rFb.delta ? ` · Peningkatan dari kuesioner awal: <b>${rFb.delta > 0 ? '+' : ''}${rFb.delta} poin</b>` : ''}</p></div>` : '';
    body = `<div class="card"><span class="tag">REFLEKSI DAN EVALUASI</span><h2>${REFLECTION.head}</h2>${REFLECTION.html}${fbHtml}<form id="sf">${formHtml(REFLECTION.fields, D.r?.answers)}<button class="btn">${D.r ? 'Perbarui jawaban' : 'Kirim refleksi'}</button></form></div>${D.r ? `<div class="card">${REFLECTION.closing}</div>` : ''}`;
  }
  else {
    const u = UNITS[t.slice(1) - 1], row = D.units[u.n];
    body = `<div class="card"><span class="tag">UNIT ${u.n}</span><h2>${u.t}</h2><p class="mu">${u.d}</p>${u.html}</div>
<div class="card"><span class="tag">AKTIVITAS</span><p>${u.act.intro}</p><form id="sf">${formHtml(u.act.fields, row?.answers)}<button class="btn">${row ? 'Perbarui jawaban' : 'Simpan dan tandai selesai'}</button></form></div>`;
  }

  const i = TABS.findIndex(x => x[0] === t), prev = TABS[i - 1], next = (locked ? null : TABS[i + 1]);
  app.innerHTML = topbar(' · Siswa') + `<nav class="tabs">${TABS.map(([k, l]) => {
    const isLocked = locked && k !== 'profil';
    const icon = isLocked ? ' 🔒' : (isDone(k) ? ' ✓' : '');
    return `<button data-t="${k}" class="${k === t ? 'on' : ''} ${isLocked ? 'locked' : ''}" ${isLocked ? 'title="Kunci: Masuk kelas terlebih dahulu"' : ''}>${l}${icon}</button>`;
  }).join('')}</nav>
<main class="wrap">${body}<div class="pager">${prev ? `<button class="btn alt" data-t="${prev[0]}">‹ Sebelumnya</button>` : '<span></span>'}${next ? `<button class="btn" data-t="${next[0]}">Selanjutnya ›</button>` : ''}</div></main>`;

  document.getElementById('lo').onclick = logout;
  app.querySelectorAll('[data-t]').forEach(b => b.onclick = () => {
    if (locked && b.dataset.t !== 'profil') {
      return toast('🔒 Akses terkunci. Masukkan kode kelas Guru BK di tab Profil terlebih dahulu.', true);
    }
    S.tab = b.dataset.t; renderStudent(); window.scrollTo(0, 0);
  });
  const me = S.user.id;
  if (t === 'kuesioner') bindForm(QUESTIONNAIRE.fields, a => upsert('questionnaire_responses', { student_id: me, answers: a }, 'student_id'));
  else if (t === 'refleksi') bindForm(REFLECTION.fields, a => upsert('reflections', { student_id: me, answers: a }, 'student_id'));
  else if (t[0] === 'u') bindForm(UNITS[t.slice(1) - 1].act.fields, a => upsert('unit_progress', { student_id: me, unit: +t.slice(1), answers: a, completed: true }, 'student_id,unit'));
  else document.getElementById('jf').onsubmit = async e => {
    e.preventDefault();
    const { data, error } = await sb.rpc('join_class', { p_code: jc.value });
    if (error) return toast(error.message, true);
    toast('Berhasil bergabung ke kelas ' + data); await loadD(); renderStudent();
  };
}

// ---------- Dashboard Guru BK ----------
async function teacherView() {
  app.innerHTML = '<p class="wrap">Memuat...</p>';
  const { data } = await sb.from('classes').select('*').eq('teacher_id', S.user.id).order('created_at', { ascending: false });
  T.classes = data || [];
  if (!T.sel || !T.classes.some(c => c.id === T.sel)) T.sel = T.classes[0]?.id || null;
  if (T.sel) await loadClass(T.sel);
  renderTeacher();
}
async function loadClass(cid, keepOpen = false) {
  if (!keepOpen) T.open = null;
  const { data: ms } = await sb.from('class_members').select('student_id, joined_at').eq('class_id', cid);
  const ids = (ms || []).map(m => m.student_id);
  if (!ids.length) { T.rows = []; T.feedbacks = {}; return; }
  const [p, q, u, r, fb] = await Promise.all([
    sb.from('profiles').select('id, full_name, email').in('id', ids),
    sb.from('questionnaire_responses').select('*').in('student_id', ids),
    sb.from('unit_progress').select('*').in('student_id', ids),
    sb.from('reflections').select('*').in('student_id', ids),
    sb.from('student_feedback').select('*').in('student_id', ids).order('created_at', { ascending: false })
  ]);
  T.feedbacks = {};
  (fb.data || []).forEach(f => {
    (T.feedbacks[f.student_id] = T.feedbacks[f.student_id] || []).push(f);
  });
  T.rows = ids.map(id => {
    const pr = (p.data || []).find(x => x.id === id) || {}, units = (u.data || []).filter(x => x.student_id === id);
    const qq = (q.data || []).find(x => x.student_id === id), rr = (r.data || []).find(x => x.student_id === id);
    const n = units.length + (qq ? 1 : 0) + (rr ? 1 : 0);
    return { id, name: pr.full_name || '-', email: pr.email || '', q: qq, r: rr, units, pct: Math.round(n / TOTAL * 100) };
  });
}

// ---------- Ringkasan kelas (grafik) ----------
const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
const f1 = v => v == null ? '-' : v.toFixed(1).replace('.', ',');
const ASPEK = [
  ['Mengenal diri (minat, bakat, kemampuan)', ['s1', 's2'], ['s1']],
  ['Mengenal pilihan pekerjaan dan pendidikan', ['s3', 's4'], ['s2']],
  ['Menyusun langkah menuju cita-cita', ['s5'], ['s5']]
];
const HANYA_AKHIR = [['Memahami pengaruh lingkungan', 's3'], ['Mempertimbangkan pilihan karier', 's4']];
const bar = (label, pct, text, cls = '') => `<div class="br"><span class="bl">${label}</span><div class="bt"><i class="${cls}" style="width:${Math.max(0, Math.min(100, pct))}%"></i></div><b>${text}</b></div>`;

function summaryHtml() {
  const R = T.rows, n = R.length;
  if (!n) return '';
  const withQ = R.filter(r => r.q), withR = R.filter(r => r.r);
  const vals = (rows, key, ks) => ks.flatMap(k => rows.map(r => +r[key].answers[k]).filter(Boolean));
  const meanProg = Math.round(avg(R.map(r => r.pct)));
  const done = R.filter(r => r.pct === 100).length, none = R.filter(r => r.pct === 0);
  const steps = [['Kuesioner', r => !!r.q], ...UNITS.map(u => ['Unit ' + u.n + ': ' + u.t, r => r.units.some(x => x.unit === u.n)]), ['Refleksi', r => !!r.r]];
  const langkah = steps.map(([l, f]) => { const c = R.filter(f).length; return bar(esc(l), c / n * 100, c + '/' + n); }).join('');
  const aspek = ASPEK.map(([l, qa, ra]) => {
    const a = avg(vals(withQ, 'q', qa)), b = avg(vals(withR, 'r', ra));
    const d = a != null && b != null ? b - a : null;
    const dt = d == null ? '' : ' <span class="mu">(' + (d > 0.05 ? 'naik ' : d < -0.05 ? 'turun ' : 'tetap ') + (Math.abs(d) > 0.05 ? f1(Math.abs(d)) : '') + ')</span>';
    return `<div class="asp">${esc(l)}${dt}</div>${bar('Awal', (a || 0) / 4 * 100, f1(a), 'a')}${bar('Akhir', (b || 0) / 4 * 100, f1(b))}`;
  }).join('');
  const akhirSaja = HANYA_AKHIR.map(([l, k]) => bar(esc(l), (avg(vals(withR, 'r', [k])) || 0) / 4 * 100, f1(avg(vals(withR, 'r', [k]))))).join('');
  const lanjutF = QUESTIONNAIRE.fields.find(f => f.k === 'lanjut');
  const lanjut = lanjutF.o.map(o => { const c = withQ.filter(r => r.q.answers.lanjut === o).length; return bar(esc(o), withQ.length ? c / withQ.length * 100 : 0, c); }).join('');
  const cita = {};
  withQ.forEach(r => { const t = String(r.q.answers.cita || '').trim().toLowerCase(); if (t) cita[t] = (cita[t] || 0) + 1; });
  const citaHtml = Object.entries(cita).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([t, c]) => `<span class="chip">${esc(t)}${c > 1 ? ' ×' + c : ''}</span>`).join('') || '<p class="mu">Belum ada data.</p>';
  return `<div class="stats"><div class="stat"><b>${n}</b><span>Siswa bergabung</span></div><div class="stat"><b>${meanProg}%</b><span>Rata-rata progres</span></div><div class="stat"><b>${done}</b><span>Selesai semua</span></div><div class="stat"><b>${none.length}</b><span>Belum mulai</span></div></div>
<div class="card"><h3 style="margin-top:0">Penyelesaian per Langkah</h3><p class="mu" style="margin-top:0">Jumlah siswa yang sudah menyelesaikan tiap langkah.</p>${langkah}${none.length ? `<p class="mu" style="margin-bottom:0"><b>Belum mulai:</b> ${none.map(r => esc(r.name)).join(', ')}</p>` : ''}</div>
<div class="card"><h3 style="margin-top:0">Pemahaman Siswa: Awal dan Akhir</h3><div class="lg"><span><i style="background:#9cc2ff"></i>Awal (kuesioner)</span><span><i style="background:var(--b7)"></i>Akhir (refleksi)</span></div>${aspek}<div class="asp">Hanya ditanyakan di refleksi</div>${akhirSaja}
<p class="mu" style="font-size:.85rem;margin-bottom:0">Rata-rata skala 1-4 (1 = sangat tidak sesuai, 4 = sangat sesuai). Dihitung dari ${withQ.length} siswa yang mengisi kuesioner dan ${withR.length} siswa yang mengisi refleksi. Pernyataan awal dan akhir tidak persis sama, jadi baca sebagai gambaran kasar, bukan nilai atau diagnosis.</p></div>
<div class="grid" style="margin-bottom:16px"><div class="card"><h3 style="margin-top:0">Rencana Setelah Sekolah</h3>${lanjut}<p class="mu" style="font-size:.85rem;margin-bottom:0">Dari ${withQ.length} siswa yang mengisi kuesioner. Rencana ini bisa berubah.</p></div>
<div class="card"><h3 style="margin-top:0">Cita-cita yang Ditulis Siswa</h3>${citaHtml}</div></div>`;
}

function studentChart(r) {
  const qv = ks => ks.map(k => +r.q?.answers?.[k]).filter(Boolean), rv = ks => ks.map(k => +r.r?.answers?.[k]).filter(Boolean);
  const steps = [['Kuesioner', !!r.q], ...UNITS.map(u => ['Unit ' + u.n, r.units.some(x => x.unit === u.n)]), ['Refleksi', !!r.r]];
  const chips = steps.map(([l, d]) => `<span class="chip ${d ? 'ok' : 'no'}">${d ? '✓' : '○'} ${l}</span>`).join('');
  let skala = '<p class="mu">Belum ada jawaban skala (kuesioner atau refleksi belum diisi).</p>';
  if (r.q || r.r) {
    const aspek = ASPEK.map(([l, qa, ra]) => { const a = avg(qv(qa)), b = avg(rv(ra)); return `<div class="asp">${esc(l)}</div>${bar('Awal', (a || 0) / 4 * 100, f1(a), 'a')}${bar('Akhir', (b || 0) / 4 * 100, f1(b))}`; }).join('');
    const saja = HANYA_AKHIR.map(([l, k]) => { const v = avg(rv([k])); return bar(esc(l), (v || 0) / 4 * 100, f1(v)); }).join('');
    skala = `<div class="lg"><span><i style="background:#9cc2ff"></i>Awal (kuesioner)</span><span><i style="background:var(--b7)"></i>Akhir (refleksi)</span></div>${aspek}<div class="asp">Hanya ditanyakan di refleksi</div>${saja}<p class="mu" style="font-size:.85rem">Skala 1-4 (1 = sangat tidak sesuai, 4 = sangat sesuai). Ini pandangan siswa tentang dirinya, bukan nilai atau diagnosis. Pernyataan awal dan akhir tidak persis sama.</p>`;
  }
  const profil = r.q ? `<p style="margin:0 0 12px"><b>Cita-cita:</b> ${esc(r.q.answers.cita || '-')}<br><b>Rencana setelah sekolah:</b> ${esc(r.q.answers.lanjut || '-')}</p>` : '<p class="mu" style="margin:0 0 12px">Kuesioner belum diisi, jadi cita-cita belum diketahui.</p>';

  const qScore = calcKuesionerScore(r.q?.answers);
  const rFb = calcReflectionFeedback(r.r?.answers, r.q?.answers);
  const scoreCard = qScore ? `<div class="card" style="margin:10px 0;padding:12px 14px;background:var(--b0);border-left:4px solid ${qScore.color}"><b>Skor Kuesioner Awal:</b> ${qScore.total}/20 (${qScore.range})<br><span class="mu" style="font-size:.85rem">${qScore.desc}</span></div>` : '';
  const fbCard = rFb ? `<div class="card" style="margin:10px 0;padding:12px 14px;background:var(--b0);border-left:4px solid var(--b7)"><b>Evaluasi Refleksi Akhir:</b> ${rFb.total}/20 (${rFb.title})${rFb.delta ? ` · Peningkatan: <b>${rFb.delta > 0 ? '+' : ''}${rFb.delta} poin</b>` : ''}<br><span class="mu" style="font-size:.85rem">${rFb.feedback}</span></div>` : '';

  return `<h3>Ringkasan Siswa</h3>${profil}${scoreCard}${fbCard}${bar('Progres', r.pct, r.pct + '%')}<div style="margin:8px 0">${chips}</div>${skala}`;
}

function classPanel(c) {
  const open = T.rows.find(r => r.id === T.open);
  const sFbs = open ? ((T.feedbacks && T.feedbacks[open.id]) || []) : [];
  const fbsHtml = sFbs.map(f =>
    `<div class="fb-item"><div class="fb-head"><b>${esc(f.teacher_name || 'Guru BK')}</b><span style="display:flex;align-items:center;gap:8px"><span class="mu" style="font-size:.8rem">${fmtDate(f.created_at)}</span><button class="btn sm alt" data-del-fb="${f.id}" style="padding:2px 8px;font-size:.75rem">Hapus</button></span></div><p class="fb-body">${esc(f.message)}</p></div>`
  ).join('');

  return `<div class="card"><h2>${esc(c.name)}</h2><p class="mu" style="margin:0">Bagikan kode kelas ini kepada siswa:</p><div class="code">${esc(c.code)}</div></div>
${summaryHtml()}
<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px"><h3 style="margin:0">Siswa yang Bergabung (${T.rows.length})</h3>${T.rows.length ? '<button class="btn sm" id="csv">Unduh CSV</button>' : ''}</div>${T.rows.length ? `<div class="tw"><table><tr><th>Nama</th><th>Cita-cita</th><th>Kuesioner</th><th>Unit</th><th>Refleksi</th><th>Progres</th><th></th></tr>
${T.rows.map(r => `<tr><td>${esc(r.name)}</td><td style="max-width:170px;overflow:hidden;text-overflow:ellipsis">${esc(r.q?.answers?.cita || '-')}</td><td>${r.q ? '✅' : '⬜'}</td><td>${r.units.length}/5</td><td>${r.r ? '✅' : '⬜'}</td><td><div class="bar"><i style="width:${r.pct}%"></i></div>${r.pct}%</td><td><button class="btn sm" data-o="${r.id}">Lihat</button></td></tr>`).join('')}</table></div>` : '<p class="mu">Belum ada siswa yang bergabung.</p>'}</div>
${open ? `<div class="card" id="detail"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><h2 style="margin:0">${esc(open.name)}</h2><button class="btn sm alt" id="tutup">Tutup</button></div><p class="mu">${esc(uname(open.email))}</p><div class="warn">Jawaban ini adalah gambaran diri menurut siswa, bukan diagnosis atau penilaian mutlak. Gunakan sebagai bahan percakapan bimbingan.</div>
${studentChart(open)}
<div class="card" style="background:var(--b0);border-color:var(--b5);margin:20px 0">
<h3 style="margin-top:0">Catatan & Feedback Bimbingan untuk ${esc(open.name)}</h3>
<p class="mu" style="font-size:.9rem;margin-top:0">Pesan ini akan langsung tampil di halaman profil siswa yang bersangkutan.</p>
${fbsHtml || '<p class="mu">Belum ada catatan bimbingan untuk siswa ini.</p>'}
<form id="ffb" style="margin-top:14px">
<div class="fld" style="margin-bottom:8px">
<label style="font-size:.9rem">Kirim Pesan / Feedback Baru</label>
<textarea id="fbtx" rows="3" placeholder="Tulis catatan, arahan, atau motivasi untuk siswa ini..." required></textarea>
</div>
<button class="btn sm" id="fbsb">Kirim Pesan ke Siswa</button>
</form>
</div>
<h3>${QUESTIONNAIRE.title}</h3>${answersHtml(QUESTIONNAIRE.fields, open.q?.answers)}
${UNITS.map(u => `<h3>Unit ${u.n}: ${u.t}</h3>${answersHtml(u.act.fields, open.units.find(x => x.unit === u.n)?.answers)}`).join('')}
<h3>${REFLECTION.title}</h3>${answersHtml(REFLECTION.fields, open.r?.answers)}</div>` : ''}`;
}

function buildCsv(c) {
  const safe = v => { let t = String(v ?? ''); if (/^[=+\-@]/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; };
  const head = ['Nama', 'NIS', 'Kelas', 'Kuesioner selesai', 'Skor Kuesioner', 'Kategori Kuesioner', 'Unit selesai (dari 5)', 'Refleksi selesai', 'Skor Refleksi', 'Progres (%)'];
  const cols = [];
  QUESTIONNAIRE.fields.forEach(f => { head.push('Kuesioner: ' + f.l); cols.push(r => r.q?.answers?.[f.k]); });
  UNITS.forEach(u => u.act.fields.forEach(f => { head.push('Unit ' + u.n + ': ' + f.l); cols.push(r => r.units.find(x => x.unit === u.n)?.answers?.[f.k]); }));
  REFLECTION.fields.forEach(f => { head.push('Refleksi: ' + f.l); cols.push(r => r.r?.answers?.[f.k]); });
  const rows = T.rows.map(r => {
    const qs = calcKuesionerScore(r.q?.answers);
    const rs = calcReflectionFeedback(r.r?.answers, r.q?.answers);
    return [
      r.name, uname(r.email), c.name,
      r.q ? 'Ya' : 'Belum',
      qs ? qs.total : '-',
      qs ? qs.range : '-',
      r.units.length,
      r.r ? 'Ya' : 'Belum',
      rs ? rs.total : '-',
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

function renderTeacher() {
  const c = T.classes.find(x => x.id === T.sel);
  app.innerHTML = topbar(' · Guru BK') + `<main class="wrap grid2"><aside><div class="card"><h3 style="margin-top:0">Buat Kelas Baru</h3><form id="nc"><div class="fld"><input id="cn" placeholder="Nama kelas, mis. XI IPA 1" required></div><button class="btn" style="width:100%">Buat kode kelas</button></form></div>
<div class="card"><h3 style="margin-top:0">Kelas Saya</h3>${T.classes.map(k => `<button class="cls ${k.id === T.sel ? 'on' : ''}" data-c="${k.id}"><b>${esc(k.name)}</b><span>${esc(k.code)}</span></button>`).join('') || '<p class="mu">Belum ada kelas.</p>'}</div></aside>
<section>${c ? classPanel(c) : '<div class="card"><p>Buat kelas pertamamu untuk mendapatkan kode kelas.</p></div>'}</section></main>`;
  document.getElementById('lo').onclick = logout;
  app.querySelectorAll('[data-c]').forEach(b => b.onclick = async () => { T.sel = b.dataset.c; await loadClass(T.sel); renderTeacher(); });
  app.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { T.open = b.dataset.o; renderTeacher(); });
  const tb = document.getElementById('tutup'); if (tb) tb.onclick = () => { T.open = null; renderTeacher(); };
  if (T.open) document.getElementById('detail')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const cb = document.getElementById('csv'); if (cb) cb.onclick = () => exportCsv(c);
  document.getElementById('nc').onsubmit = async e => {
    e.preventDefault();
    const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    for (let i = 0; i < 5; i++) {
      const code = Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
      const { data, error } = await sb.from('classes').insert({ teacher_id: S.user.id, name: cn.value.trim(), code }).select().single();
      if (!error) { T.sel = data.id; toast('Kelas dibuat. Kode: ' + code); return teacherView(); }
      if (error.code !== '23505') return toast(error.message, true);
    }
    toast('Gagal membuat kode unik. Coba lagi.', true);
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
      try {
        const { error } = await sb.from('student_feedback').insert({
          student_id: T.open,
          teacher_id: S.user.id,
          teacher_name: S.profile.full_name || 'Guru BK',
          message: msg
        });
        if (error) throw error;
        toast('Pesan feedback terkirim ke siswa.');
        const curOpen = T.open;
        await loadClass(T.sel, true);
        T.open = curOpen;
        renderTeacher();
      } catch (err) {
        toast(err.message, true);
        b.disabled = false;
      }
    };
  }

  app.querySelectorAll('[data-del-fb]').forEach(btn => {
    btn.onclick = async () => {
      if (!confirm('Hapus catatan feedback ini?')) return;
      btn.disabled = true;
      try {
        const { error } = await sb.from('student_feedback').delete().eq('id', btn.dataset.delFb);
        if (error) throw error;
        toast('Catatan feedback dihapus.');
        const curOpen = T.open;
        await loadClass(T.sel, true);
        T.open = curOpen;
        renderTeacher();
      } catch (err) {
        toast(err.message, true);
        btn.disabled = false;
      }
    };
  });
}

// ---------- Dashboard Administrator ----------
async function loadAdminData() {
  const [tch, stu, cls] = await Promise.all([
    sb.from('profiles').select('*').eq('role', 'guru').order('created_at', { ascending: false }),
    sb.from('profiles').select('*').eq('role', 'siswa').order('created_at', { ascending: false }),
    sb.from('classes').select('*, profiles(full_name, email)').order('created_at', { ascending: false })
  ]);
  A = { teachers: tch.data || [], students: stu.data || [], classes: cls.data || [] };
}
async function adminView() {
  app.innerHTML = '<p class="wrap">Memuat data administrator...</p>';
  await loadAdminData();
  renderAdmin();
}
function renderAdmin() {
  const adminName = S.profile.full_name || 'Fahri Arifin';
  app.innerHTML = topbar(' · <span class="badge-admin">Administrator: ' + esc(adminName) + '</span>') + `<main class="wrap">
<div class="stats">
  <div class="stat"><b>${A.teachers.length}</b><span>Guru BK</span></div>
  <div class="stat"><b>${A.students.length}</b><span>Siswa</span></div>
  <div class="stat"><b>${A.classes.length}</b><span>Kelas Dibuat</span></div>
</div>

<div class="card">
  <span class="tag">PENGELOLAAN GURU BK</span>
  <h2 style="margin-top:8px">Buat Akun Guru BK Baru</h2>
  <p class="mu">Guru BK yang ingin bergabung harus menghubungi Administrator (${esc(adminName)}). Buat akun login untuk Guru BK di bawah ini:</p>
  <form id="af-guru" style="max-width:540px">
    <div class="fld"><label>Nama Lengkap Guru BK</label><input id="g_nm" required placeholder="Contoh: Dra. Hj. Siti Rahma, M.Pd."></div>
    <div class="fld"><label>Email Guru BK</label><input id="g_em" type="email" required placeholder="Contoh: siti.rahma@sekolah.sch.id"></div>
    <div class="fld"><label>Kata Sandi Akun</label><input id="g_pw" type="password" required minlength="6" placeholder="Minimal 6 karakter"></div>
    <button class="btn" id="g_btn">Buat Akun Guru BK</button>
  </form>
</div>

<div class="card">
  <h3 style="margin-top:0">Daftar Guru BK (${A.teachers.length})</h3>
  ${A.teachers.length ? `<div class="tw"><table><tr><th>Nama Lengkap</th><th>Email</th><th>Terdaftar</th><th>Aksi</th></tr>
  ${A.teachers.map(g => `<tr><td><b>${esc(g.full_name || '-')}</b></td><td>${esc(g.email)}</td><td>${fmtDate(g.created_at)}</td><td><button class="btn sm alt" data-del-guru="${g.id}">Hapus</button></td></tr>`).join('')}
  </table></div>` : '<p class="mu">Belum ada Guru BK terdaftar.</p>'}
</div>

<div class="card">
  <h3 style="margin-top:0">Daftar Kelas (${A.classes.length})</h3>
  ${A.classes.length ? `<div class="tw"><table><tr><th>Nama Kelas</th><th>Kode</th><th>Guru BK</th><th>Dibuat</th></tr>
  ${A.classes.map(k => `<tr><td><b>${esc(k.name)}</b></td><td><code>${esc(k.code)}</code></td><td>${esc(k.profiles?.full_name || k.profiles?.email || '-')}</td><td>${fmtDate(k.created_at)}</td></tr>`).join('')}
  </table></div>` : '<p class="mu">Belum ada kelas.</p>'}
</div>

<div class="card">
  <h3 style="margin-top:0">Daftar Siswa Terdaftar (${A.students.length})</h3>
  ${A.students.length ? `<div class="tw"><table><tr><th>Nama Siswa</th><th>NIS</th><th>Terdaftar</th></tr>
  ${A.students.map(s => `<tr><td>${esc(s.full_name || '-')}</td><td>${esc(uname(s.email))}</td><td>${fmtDate(s.created_at)}</td></tr>`).join('')}
  </table></div>` : '<p class="mu">Belum ada siswa terdaftar.</p>'}
</div>
</main>
<footer class="ftr"><p>© KOMPAK</p></footer>`;

  document.getElementById('lo').onclick = logout;

  const guruForm = document.getElementById('af-guru');
  if (guruForm) {
    guruForm.onsubmit = async e => {
      e.preventDefault();
      const b = document.getElementById('g_btn');
      b.disabled = true;
      try {
        const { error } = await sb.rpc('admin_create_guru', {
          p_email: g_em.value.trim(),
          p_password: g_pw.value,
          p_name: g_nm.value.trim()
        });
        if (error) throw error;
        toast('Akun Guru BK berhasil dibuat.');
        guruForm.reset();
        await loadAdminData();
        renderAdmin();
      } catch (err) {
        toast(err.message, true);
        b.disabled = false;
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
}

init();
