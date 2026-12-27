/* app.js — router, kerangka, aksi, dan formulir */
const MENU = [['dashboard', 'Dashboard', 'grid'], ['masuk', 'Surat Masuk', 'mail'], ['keluar', 'Surat Keluar', 'send'], ['disposisi', 'Disposisi', 'task'], ['permintaan', 'Permintaan Surat', 'inbox'], ['arsip', 'Arsip & Laporan', 'box'], ['template', 'Template', 'doc', ['admin', 'tu']], ['pengaturan', 'Pengaturan', 'gear', ['admin']]];
const rute = () => location.hash.replace(/^#\//, '').split('/');

function toast(pesan, warna = 'g') {
  const t = document.createElement('div'); t.className = 'toast ' + warna; t.textContent = pesan;
  $('#toasts').append(t); setTimeout(() => t.remove(), 4200);
}
function modal(html) {
  const m = $('#modal'); m.innerHTML = `<div class="card" role="dialog" aria-modal="true">${html}</div>`; m.hidden = false;
  const f = m.querySelector('input,select,textarea'); if (f) f.focus();
}
const tutup = () => { $('#modal').hidden = true; $('#modal').innerHTML = ''; };

function kerangka() {
  const u = (S.db && S.db.unit[0]) || {};
  $('#app').innerHTML = `<div class="shell"><nav class="side" aria-label="Menu utama"><div class="brand"><div class="logo">${ikon('mail')}</div><div><b>${esc(u.nama || 'E-Surat')}</b><small>E-Surat Otomatis</small></div></div>
    ${MENU.filter(m => !m[3] || m[3].includes(S.user.peran)).map(m => `<a href="#/${m[0]}" data-menu="${m[0]}">${ikon(m[2])}<span>${m[1]}</span></a>`).join('')}
    <a class="cta" href="#/${is('tu', 'admin') ? 'buat' : is('staf') ? 'permintaan' : 'keluar'}">${ikon('plus')} ${is('tu', 'admin') ? 'Buat Surat' : is('staf') ? 'Ajukan Surat' : 'Persetujuan'}</a></nav><div class="scrim" data-act="menu"></div>
    <div style="min-width:0"><header class="top"><button class="btn sm menu" data-act="menu" aria-label="Buka menu">${ikon('menu')}</button><span class="title">E-Surat Otomatis</span><input id="cari" type="search" placeholder="Cari nomor surat atau perihal…" aria-label="Cari surat" value="${esc(UI.q)}"><span class="sp"></span><button class="btn sm" data-act="notif" aria-label="Pemberitahuan">${ikon('bell')}<span id="nNotif"></span></button><button class="btn sm y" data-act="profil" aria-label="Profil">${ikon('user')}</button></header><main id="isi"></main></div></div>`;
}
function daftarTindakan() {
  const a = [], d = S.db;
  if (is('pimpinan')) d.keluar.filter(x => x.status === 'Menunggu Persetujuan').forEach(x => a.push(['keluar/' + x.id_surat, 'Setujui: ' + x.perihal]));
  if (is('tu', 'admin')) d.permintaan.filter(x => x.status === 'Diajukan').forEach(x => a.push(['permintaan', 'Permintaan: ' + x.jenis]));
  d.disposisi.filter(x => x.status !== 'Selesai' && (x.kepada === S.user.id_user || (terlambat(x) && !is('staf')))).forEach(x => a.push(['disposisi/' + x.id_disposisi, (terlambat(x) ? 'Terlambat: ' : 'Disposisi: ') + x.instruksi]));
  return a;
}
/* Render dari memori: perpindahan menu tanpa menunggu server */
function render() {
  const [hal, id] = rute();
  if (hal === 'verifikasi') return verifikasi(id);
  if (!S.token) return login();
  if (!$('.shell')) kerangka();
  if (!S.db) { $('#isi').innerHTML = '<div class="sk"></div><div class="sk"></div><div class="sk"></div>'; return; }
  const h = HAL[hal] ? hal : 'dashboard';
  $('#isi').innerHTML = HAL[h](id);
  document.querySelectorAll('[data-menu]').forEach(a => a.classList.toggle('on', a.dataset.menu === (h === 'buat' ? 'keluar' : h)));
  const n = daftarTindakan().length; $('#nNotif').textContent = n || '';
  if (h === 'arsip' && !UI.arsip.hasil) muatArsip();
  if (h === 'pengaturan') contohNomor();
}
function contohNomor() {
  const f = $('#fNomor'); if (!f) return;
  $('#contoh').textContent = f.format.value.replace('{NOMOR}', '15'.padStart(+f.digit.value || 3, '0')).replace('{KODE}', 'S.Ket').replace('{UNIT}', S.db.unit[0].kode).replace('{BULAN_ROMAWI}', 'XII').replace('{TAHUN}', hariIni().slice(0, 4));
}
/* Jangan menimpa formulir yang sedang diisi saat penyegaran latar */
function sedangMengisi() { const a = document.activeElement; return !$('#modal').hidden || (a && a.closest('main form')) || [...document.querySelectorAll('main form:not(#fArsip) textarea, main form:not(#fArsip) input:not([type=file])')].some(e => e.value !== e.defaultValue); }
async function sinkron(paksa) {
  try { if (await segarkan() && (paksa || !sedangMengisi())) { UI.arsip.hasil = null; if (!$('.shell')) kerangka(); render(); } }
  catch (e) { if (e.kode === 'SESI') { toast(e.message, 'y'); render(); } else if (paksa) toast(e.message, 'r'); }
}

function login(pesan = '', kode = '') {
  $('#app').innerHTML = `<div class="login"><section><span class="tag" style="justify-self:start">Sistem Persuratan Digital</span><h1 style="font-size:44px">E-Surat<br>Otomatis</h1><p>Buku Agenda &amp; Persuratan Digital Madrasah</p><div class="row"><span class="chip">Surat Masuk &amp; Keluar</span><span class="chip">Disposisi Cepat</span><span class="chip">Arsip Terpadu</span></div></section>
    <section><div class="box"><h2>Masuk Akun</h2><form id="fLogin" style="margin-top:12px">${pesan ? `<p class="${kode === 'NONAKTIF' ? 'badge y' : 'err'}" style="white-space:normal">${esc(pesan)}</p>` : ''}<label class="f">Username<input name="username" autocomplete="username" required></label><label class="f">Kata Sandi<input name="sandi" type="password" autocomplete="current-password" required></label><button class="btn r">Masuk →</button></form></div></section></div>`;
}
async function verifikasi(k) {
  $('#app').innerHTML = '<div class="verif"><div class="sk"></div><div class="sk"></div></div>';
  let h;
  try {
    const d = await kirim('verifikasi', { k });
    const st = d.status === 'sah' ? ['g', 'SURAT SAH'] : d.status === 'dibatalkan' ? ['r', 'DIBATALKAN'] : ['r', 'TIDAK DITEMUKAN'];
    h = `<div class="status ${st[0]}">${st[1]}</div>${d.nomor ? `<dl class="info">${[['Nomor surat', d.nomor], ['Tanggal terbit', tgl(d.tanggal)], ['Unit', d.unit], ['Perihal', d.perihal], ['Penanda tangan', `${d.penandaTangan} (${d.jabatan})`]].map(([a, b]) => `<dt style="color:inherit">${a}</dt><dd><b>${esc(b)}</b></dd>`).join('')}</dl>` : '<p>Kode verifikasi ini tidak terdaftar.</p>'}`;
  } catch (e) { h = `<p>${esc(e.message)}</p>`; }
  if (rute()[0] === 'verifikasi') $('#app').innerHTML = `<div class="verif"><div class="box"><h2>E-Surat Otomatis</h2>${h}</div><small style="text-align:center">Verifikasi publik tanpa login</small></div>`;
}

const berkasKe64 = f => new Promise((ok, gagal) => {
  if (f.size > 5 * 1024 * 1024) return gagal(new Error('Ukuran berkas maksimal 5 MB.'));
  const r = new FileReader(); r.onload = () => ok({ tipe: f.type, isi: r.result.split(',')[1] }); r.onerror = () => gagal(new Error('Berkas tidak dapat dibaca.')); r.readAsDataURL(f);
});
function unduh(f) {
  const bin = atob(f.isi), b = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([b], { type: f.tipe })); a.download = f.nama; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
async function muatArsip() {
  const f = UI.arsip, nomor = f.urut = (f.urut || 0) + 1;
  try {
    const r = await api('arsip', { q: f.q, unit: f.unit, jenis: f.jenis, status: f.status, dari: f.dari, sampai: f.sampai, hal: f.hal });
    if (nomor !== f.urut) return;
    f.hasil = r;
    if (rute()[0] === 'arsip') {
      const a = document.activeElement, nama = a && a.form && a.form.id === 'fArsip' ? a.name : '';
      render(); if (nama) { const e = $('#fArsip')[nama]; e.focus(); if (e.type !== 'date' && e.setSelectionRange) e.setSelectionRange(e.value.length, e.value.length); }
    }
  } catch (e) { toast(e.message, 'r'); }
}
/* Jalankan aksi server dengan tombol terkunci, lalu sinkron */
async function jalan(tombol, fn, sukses) {
  if (tombol) tombol.disabled = true;
  try { const h = await fn(); tutup(); if (sukses) toast(sukses); render(); sinkron(); return h; }
  catch (e) { toast(e.message, 'r'); if (e.kode === 'PIN') pinForm(); }
  finally { if (tombol) tombol.disabled = false; }
}

/* ---------- formulir dalam modal ---------- */
const kaki = (label, warna = 'y') => `<div class="row"><button class="btn ${warna}">${label}</button><button type="button" class="btn" data-act="tutup">Batal</button></div>`;
const masukan = (l, n, v = '', extra = 'required') => `<label class="f">${l}<input name="${n}" value="${esc(v)}" ${extra}></label>`;
function pinForm() { modal(`<h2>Buat PIN Persetujuan</h2><p>PIN 6 angka diminta setiap kali menyetujui surat.</p><form id="fPin">${masukan('Kata sandi akun', 'sandi', '', 'type="password" required')}${masukan('PIN baru (6 angka)', 'pin', '', 'type="password" inputmode="numeric" pattern="\\d{6}" maxlength="6" required')}${kaki('Simpan PIN')}</form>`); }
function catatanForm(judul, aksi, id, label = 'Catatan') { modal(`<h2>${judul}</h2><form id="fCatatan" data-aksi="${aksi}" data-id="${id}"><label class="f">${label}<textarea name="catatan" required></textarea></label>${kaki('Kirim', 'r')}</form>`); }

const AKSI = {
  menu: () => $('.shell').classList.toggle('open'),
  tutup,
  buka: el => location.hash = '#/' + el.dataset.go,
  tab: el => { UI.tab[el.dataset.hal] = el.dataset.v; render(); },
  mode: el => { UI.mode = el.dataset.v; render(); },
  notif: () => { const a = daftarTindakan(); modal(`<h2>Pemberitahuan</h2><div class="list">${a.map(([h, t]) => `<a class="item" href="#/${h}" data-act="tutup">${esc(t)}</a>`).join('') || kosong('Tidak ada tindakan yang menunggu.')}</div><button class="btn" data-act="tutup">Tutup</button>`); },
  profil: () => modal(`<h2>${esc(S.user.nama)}</h2><p>${PERAN[S.user.peran]} · @${esc(S.user.username)}</p><form id="fSandi">${masukan('Kata sandi lama', 'lama', '', 'type="password" required')}${masukan('Kata sandi baru (min. 8)', 'baru', '', 'type="password" minlength="8" required')}<button class="btn">Ganti Kata Sandi</button></form><div class="row">${is('pimpinan') ? '<button class="btn y" data-act="pin">Atur PIN</button>' : ''}<button class="btn" data-act="sinkron">Segarkan Data</button><button class="btn r" data-act="keluar-akun">Keluar</button><button class="btn" data-act="tutup">Tutup</button></div>`),
  pin: pinForm,
  sinkron: () => { tutup(); S.v = ''; sinkron(true).then(() => toast('Data sudah terbaru', 'b')); },
  'keluar-akun': () => { keluarSesi(); tutup(); UI.arsip = {}; UI.buat = null; UI.q = ''; location.hash = '#/login'; render(); },
  'masuk-form': el => {
    const x = cariMasuk(el.dataset.id) || { tgl_terima: hariIni() };
    modal(`<h2>${x.id_surat ? 'Ubah' : 'Catat'} Surat Masuk</h2><form id="fMasuk" data-id="${x.id_surat || ''}"><label class="f">Unit<select name="id_unit">${opsi(unitSaya(), x.id_unit)}</select></label>${masukan('Nomor surat asal', 'no_surat_asal', x.no_surat_asal)}${masukan('Pengirim', 'pengirim', x.pengirim)}${masukan('Perihal', 'perihal', x.perihal)}${masukan('Tanggal surat', 'tgl_surat', x.tgl_surat, 'type="date" required')}${masukan('Tanggal diterima', 'tgl_terima', x.tgl_terima, 'type="date" required')}<label class="f">Scan surat (PDF/JPG/PNG, maks 5 MB)<input type="file" name="file" accept="application/pdf,image/jpeg,image/png"></label>${kaki('Simpan', 'r')}</form>`);
  },
  'disposisi-form': el => {
    const s = cariMasuk(el.dataset.id), org = S.db.pengguna.filter(u => u.status === 'Aktif' && (u.peran === 'staf' || u.peran === 'tu'));
    modal(`<h2>Disposisikan</h2><p>${esc(s.perihal)}</p><form id="fDisposisi" data-id="${s.id_surat}"><fieldset class="list" style="border:0"><b>Penerima</b>${org.map(u => `<label class="row"><input type="checkbox" name="kepada" value="${u.id_user}">${esc(u.nama)} <small>${PERAN[u.peran]}</small></label>`).join('') || '<small>Belum ada akun Guru/Staf.</small>'}</fieldset><label class="f">Instruksi<textarea name="instruksi" required></textarea></label>${masukan('Tenggat', 'tenggat', '', `type="date" min="${hariIni()}" required`)}${kaki('Kirim Disposisi', 'b')}</form>`);
  },
  setujui: el => S.user.punyaPin ? modal(`<h2>Setujui Surat</h2><p>Nomor surat diterbitkan dan dikunci, lalu PDF ber-QR dibuat.</p><form id="fSetuju" data-id="${el.dataset.id}">${masukan('PIN persetujuan', 'pin', '', 'type="password" inputmode="numeric" maxlength="6" required')}${kaki('Setujui', 'g')}</form>`) : pinForm(),
  tolak: el => catatanForm('Tolak Surat', 'surat.tolak', el.dataset.id, 'Alasan penolakan'),
  batal: el => catatanForm('Batalkan Surat', 'surat.batal', el.dataset.id, 'Alasan pembatalan'),
  'buat-pdf': el => { toast('Membuat PDF…', 'b'); jalan(el, async () => upsert('keluar', 'id_surat', await tulis('surat.pdf', { id: el.dataset.id })), 'PDF siap'); },
  berkas: el => { toast('Menyiapkan berkas…', 'b'); jalan(el, async () => unduh(await api('berkas', { jenis: el.dataset.jenis, id: el.dataset.id }))); },
  'kirim-wa': el => {
    modal(`<h2>Kirim WhatsApp</h2><form id="fKirim" data-kanal="wa" data-id="${el.dataset.id}">${masukan('Nomor WA (pisahkan dengan koma)', 'tujuan')}<div class="row"><button class="btn g">Kirim Otomatis</button><button type="button" class="btn" data-act="wa-manual" data-id="${el.dataset.id}">Buka WhatsApp (manual)</button><button type="button" class="btn" data-act="tutup">Batal</button></div></form>`);
  },
  'wa-manual': el => {
    const x = S.db.keluar.find(v => v.id_surat === el.dataset.id); let n = $('#fKirim').tujuan.value.split(',')[0].replace(/\D/g, ''); if (n.startsWith('0')) n = '62' + n.slice(1);
    window.open(`https://wa.me/${n}?text=${encodeURIComponent(`Surat ${x.nomor}\nPerihal: ${x.perihal}\nVerifikasi: ${x.urlVerifikasi}`)}`, '_blank', 'noopener');
  },
  'kirim-email': el => modal(`<h2>Kirim Email</h2><p>PDF surat dilampirkan.</p><form id="fKirim" data-kanal="email" data-id="${el.dataset.id}">${masukan('Email tujuan (pisahkan dengan koma)', 'tujuan')}${kaki('Kirim', 'b')}</form>`),
  'kirim-manual': el => jalan(el, async () => upsert('keluar', 'id_surat', await tulis('surat.kirim', { id: el.dataset.id, kanal: 'manual' })), 'Ditandai terkirim'),
  'ubah-draf': el => { const x = S.db.keluar.find(v => v.id_surat === el.dataset.id); UI.buat = { ...sebagaiSurat(x), id: x.id_surat, id_permintaan: '', langkah: 2 }; location.hash = '#/buat'; },
  'reset-buat': () => { UI.buat = null; render(); },
  langkah: el => { UI.buat.langkah = +el.dataset.v; render(); },
  'pilih-tpl': el => { UI.buat.id_template = el.dataset.id; render(); },
  'simpan-surat': el => {
    const f = UI.buat;
    if (!f.perihal || !f.tujuan) { f.langkah = 2; render(); return toast('Isi perihal dan tujuan dulu.', 'r'); }
    jalan(el, async () => {
      const r = await tulis('surat.simpan', { id: f.id, id_template: f.id_template, id_unit: f.id_unit, tanggal: f.tanggal, perihal: f.perihal, tujuan: f.tujuan, data: f.data, id_permintaan: f.id_permintaan, ajukan: !!el.dataset.ajukan });
      upsert('keluar', 'id_surat', r); UI.buat = null; location.hash = '#/keluar/' + r.id_surat;
    }, el.dataset.ajukan ? 'Surat diajukan' : 'Draf disimpan');
  },
  'minta-buat': el => {
    const m = S.db.permintaan.find(v => v.id_permintaan === el.dataset.id), t = S.db.template.find(v => v.jenis === m.jenis) || S.db.template[0];
    UI.buat = { langkah: 2, id_template: t.id_template, id_unit: m.id_unit, tanggal: hariIni(), perihal: m.jenis, tujuan: namaUser(m.pemohon), data: { nama: namaUser(m.pemohon), keperluan: m.keperluan }, id_permintaan: m.id_permintaan };
    location.hash = '#/buat';
  },
  'minta-selesai': el => jalan(el, async () => upsert('permintaan', 'id_permintaan', await tulis('permintaan.status', { id: el.dataset.id, status: 'Selesai' })), 'Ditandai selesai'),
  'minta-tolak': el => catatanForm('Tolak Permintaan', 'permintaan.status', el.dataset.id, 'Alasan penolakan'),
  hal: el => { UI.arsip.hal = +el.dataset.v; muatArsip(); },
  ekspor: el => { toast('Menyiapkan laporan…', 'b'); const f = UI.arsip; jalan(el, async () => unduh(await api('ekspor', { format: el.dataset.v, q: f.q, unit: f.unit, jenis: f.jenis, status: f.status, dari: f.dari, sampai: f.sampai })), 'Laporan diunduh'); },
  'tpl-form': el => {
    const t = S.db.template.find(v => v.id_template === el.dataset.id) || { aktif: 'Ya' };
    modal(`<h2>${t.id_template ? 'Edit' : 'Tambah'} Template</h2><form id="fTpl" data-id="${t.id_template || ''}">${masukan('Jenis surat', 'jenis', t.jenis)}${masukan('Kode jenis (mis. S.Ket)', 'kode_jenis', t.kode_jenis)}${masukan('Tautan Google Docs', 'doc', '', `placeholder="${t.id_template ? 'Kosongkan bila tidak diganti' : 'Kosongkan untuk dibuatkan contoh'}"`)}<label class="f">Unit<select name="id_unit">${opsi(unitSaya(), t.id_unit, 'Semua unit')}</select></label><label class="row"><input type="checkbox" name="aktif" ${t.aktif === 'Ya' ? 'checked' : ''}> Aktif</label>${kaki('Simpan')}</form>`);
  },
  pindai: el => jalan(el, async () => upsert('template', 'id_template', await tulis('template.pindai', { id: el.dataset.id })), 'Template dipindai ulang'),
  'pilih-unit': el => { UI.sel.unit = el.dataset.id; render(); },
  'unit-baru': () => modal(`<h2>Tambah Unit</h2><form id="fUnit">${masukan('Nama unit', 'nama')}${masukan('Kode unit', 'kode')}${kaki('Tambah')}</form>`),
  'akun-form': el => {
    const u = S.db.pengguna.find(v => v.id_user === el.dataset.id) || { peran: 'staf', status: 'Aktif' };
    modal(`<h2>${u.id_user ? 'Edit' : 'Tambah'} Akun</h2><form id="fAkun" data-id="${u.id_user || ''}">${masukan('Nama lengkap', 'nama', u.nama)}${masukan('Username', 'username', u.username)}${masukan(u.id_user ? 'Kata sandi baru (opsional)' : 'Kata sandi (min. 8)', 'sandi', '', `type="password" autocomplete="new-password" minlength="8" ${u.id_user ? '' : 'required'}`)}<label class="f">Peran<select name="peran">${opsi(Object.entries(PERAN), u.peran)}</select></label><label class="f">Unit<select name="id_unit">${opsi(S.db.unit.map(x => [x.id_unit, x.nama]), u.id_unit, 'Semua unit')}</select></label>${masukan('Nomor WA', 'no_wa', u.no_wa, '')}${masukan('Email', 'email', u.email, 'type="email"')}<label class="f">Status<select name="status">${opsi(['Aktif', 'Nonaktif'], u.status)}</select></label>${kaki('Simpan')}</form>`);
  }
};

const FORM = {
  fLogin: async (f, d, b) => {
    b.disabled = true; b.textContent = 'Memeriksa…';
    try { const r = await kirim('login', { ...d, web: location.origin + location.pathname }); Object.assign(S, { token: r.token, user: r.user, db: null, v: '' }); location.hash = '#/dashboard'; $('#app').innerHTML = ''; render(); sinkron(true); }
    catch (e) { login(e.message, e.kode); }
  },
  fMasuk: async (f, d, b) => {
    jalan(b, async () => { const file = f.file.files[0]; const r = await tulis('masuk.simpan', { ...d, id: f.dataset.id, file: file ? await berkasKe64(file) : null }); upsert('masuk', 'id_surat', r); location.hash = '#/masuk/' + r.id_surat; }, 'Surat masuk disimpan');
  },
  fDisposisi: (f, d, b) => jalan(b, async () => { const r = await tulis('disposisi.buat', { ...d, id_surat: f.dataset.id, kepada: new FormData(f).getAll('kepada') }); r.forEach(x => upsert('disposisi', 'id_disposisi', x)); cariMasuk(f.dataset.id).status = 'Didisposisi'; }, 'Disposisi terkirim'),
  fLanjut: (f, d, b) => jalan(b, async () => upsert('disposisi', 'id_disposisi', await tulis('disposisi.lanjut', { ...d, id: f.dataset.id })), 'Tindak lanjut disimpan'),
  fMinta: (f, d, b) => jalan(b, async () => upsert('permintaan', 'id_permintaan', await tulis('permintaan.ajukan', d)), 'Permintaan diajukan'),
  fBuat: (f, d) => { kumpulBuat(f); UI.buat.langkah = 3; render(); },
  fSetuju: (f, d, b) => { toast('Menerbitkan surat…', 'b'); jalan(b, async () => { const r = await tulis('surat.setujui', { id: f.dataset.id, pin: d.pin }); upsert('keluar', 'id_surat', r.surat); if (r.peringatan) toast(r.peringatan, 'y'); }, 'Surat disetujui'); },
  fPin: (f, d, b) => jalan(b, async () => { await tulis('pin.simpan', d); S.user.punyaPin = true; simpanLokal(); }, 'PIN disimpan'),
  fCatatan: (f, d, b) => {
    const a = f.dataset.aksi;
    jalan(b, async () => {
      if (a === 'permintaan.status') upsert('permintaan', 'id_permintaan', await tulis(a, { id: f.dataset.id, status: 'Ditolak', catatan: d.catatan }));
      else upsert('keluar', 'id_surat', await tulis(a, { id: f.dataset.id, catatan: d.catatan }));
    }, 'Tersimpan');
  },
  fKirim: (f, d, b) => jalan(b, async () => upsert('keluar', 'id_surat', await tulis('surat.kirim', { id: f.dataset.id, kanal: f.dataset.kanal, tujuan: d.tujuan })), 'Masuk antrean pengiriman'),
  fSandi: (f, d, b) => jalan(b, async () => { S.token = (await tulis('sandi.ganti', d)).token; simpanLokal(); }, 'Kata sandi diganti'),
  fUnit: (f, d, b) => jalan(b, async () => upsert('unit', 'id_unit', await tulis('unit.simpan', { ...d, id: f.dataset.id })), 'Unit disimpan'),
  fKop: (f, d, b) => jalan(b, async () => { const file = f.logo.files[0]; upsert('unit', 'id_unit', await tulis('unit.simpan', { id: f.dataset.id, kop: { yayasan: d.yayasan, lembaga: d.lembaga, alamat: d.alamat }, logo: file ? await berkasKe64(file) : null })); }, 'Kop surat disimpan'),
  fIntegrasi: (f, d, b) => jalan(b, () => tulis('integrasi.simpan', d), 'Integrasi disimpan'),
  fNomor: (f, d, b) => jalan(b, async () => { await tulis('nomor.simpan', d); S.db.nomor = { ...d, digit: +d.digit }; }, 'Format disimpan'),
  fAkun: (f, d, b) => jalan(b, async () => upsert('pengguna', 'id_user', await tulis('akun.simpan', { ...d, id: f.dataset.id })), 'Akun disimpan'),
  fTpl: (f, d, b) => jalan(b, async () => upsert('template', 'id_template', await tulis('template.simpan', { ...d, id: f.dataset.id, aktif: f.aktif.checked })), 'Template disimpan'),
  fArsip: () => muatArsip()
};
function kumpulBuat(f) {
  const d = Object.fromEntries(new FormData(f));
  Object.entries(d).forEach(([k, v]) => k.startsWith('d_') ? UI.buat.data[k.slice(2)] = v : UI.buat[k] = v);
}

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (el && !el.disabled && AKSI[el.dataset.act]) AKSI[el.dataset.act](el);
  if (e.target.id === 'modal') tutup();
});
document.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target, h = FORM[f.getAttribute('id')];
  if (h) h(f, Object.fromEntries(new FormData(f)), e.submitter || f.querySelector('button'));
});
let _tunda;
document.addEventListener('input', e => {
  const f = e.target.closest('form'), id = f && f.getAttribute('id');
  if (e.target.id === 'cari') {
    UI.q = e.target.value;
    if (!['masuk', 'keluar', 'disposisi', 'permintaan', 'pengaturan'].includes(rute()[0])) { UI.arsip = { q: UI.q }; if (rute()[0] === 'arsip') muatArsip(); else location.hash = '#/arsip'; } else render();
  } else if (id === 'fBuat') { kumpulBuat(f); $('#pratinjau').innerHTML = pratinjau(UI.buat, S.db.template.find(t => t.id_template === UI.buat.id_template)); }
  else if (id === 'fNomor') contohNomor();
  else if (id === 'fArsip') { Object.assign(UI.arsip, Object.fromEntries(new FormData(f)), { hal: 1 }); clearTimeout(_tunda); _tunda = setTimeout(muatArsip, 350); }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') tutup(); });
window.addEventListener('hashchange', () => { tutup(); if ($('.shell')) $('.shell').classList.remove('open'); if (rute()[0] !== 'verifikasi' && $('.verif')) $('#app').innerHTML = ''; render(); window.scrollTo(0, 0); });

/* Polling adaptif: hanya saat tab terlihat; melambat saat pengguna diam */
let _aktif = Date.now(), _cek = Date.now();
['click', 'keydown', 'touchstart'].forEach(ev => document.addEventListener(ev, () => _aktif = Date.now(), { passive: true }));
setInterval(() => {
  const jeda = Date.now() - _aktif < 120000 ? 30000 : 180000;
  if (document.visibilityState === 'visible' && S.token && Date.now() - _cek >= jeda) { _cek = Date.now(); sinkron(); }
}, 10000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') sinkron(); });

muatLokal();
if (!location.hash) location.hash = '#/dashboard';
render();
if (rute()[0] !== 'verifikasi') sinkron(true);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
