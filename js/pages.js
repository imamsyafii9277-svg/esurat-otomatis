/* pages.js — tampilan tiap halaman (mengembalikan HTML dari data di memori) */
const $ = (s, r = document) => r.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const P = { d: { grid: 'M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3zM13 13h8v8h-8z', mail: 'M3 5h18v14H3zM3 6l9 7 9-7', send: 'M3 4l18 8-18 8 3-8zM6 12h9', task: 'M5 3h14v18H5zM8 12l3 3 5-6', inbox: 'M4 4h16v16H4zM4 14h5l1 2h4l1-2h5', box: 'M3 4h18v5H3zM5 9v11h14V9M9 13h6', doc: 'M6 3h9l4 4v14H6zM9 11h7M9 15h7', gear: 'M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2', menu: 'M3 6h18M3 12h18M3 18h18', bell: 'M6 17V10a6 6 0 0112 0v7zM4 17h16M10 21h4', plus: 'M12 5v14M5 12h14', user: 'M12 4a4 4 0 100 8 4 4 0 000-8zM4 21c1-5 15-5 16 0', clock: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l4 2' } };
const ikon = n => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="${P.d[n]}"/></svg>`;
const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const tgl = s => { const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${+m[3]} ${BLN[m[2] - 1]} ${m[1]}` : '-'; };
const hariIni = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
const terlambat = d => d.status !== 'Selesai' && d.tenggat < hariIni();
const WARNA = { Draf: '', 'Menunggu Persetujuan': 'y', Disetujui: 'g', Terkirim: 'b', Ditolak: 'r', Dibatalkan: '', Baru: 'y', Didisposisi: 'p', Diproses: 'b', Selesai: 'g', Terlambat: 'r', Diajukan: 'b', Aktif: 'g', Nonaktif: 'r' };
const badge = s => `<span class="badge ${WARNA[s] || ''}">${esc(s)}</span>`;
const PERAN = { admin: 'Super Admin', tu: 'Tata Usaha', pimpinan: 'Kepala Madrasah', staf: 'Wakasek / Guru / Staf' };
const is = (...p) => p.includes(S.user.peran);
const namaUser = id => (S.db.pengguna.find(u => u.id_user === id) || {}).nama || '-';
const namaUnit = id => (S.db.unit.find(u => u.id_unit === id) || {}).nama || '-';
const cariMasuk = id => S.db.masuk.find(x => x.id_surat === id);
const UI = { q: '', tab: {}, sel: {}, mode: 'papan', arsip: {}, buat: null };

const kosong = (pesan, tombol = '') => `<div class="empty"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 6h18v13H3zM3 7l9 7 9-7"/></svg><p>${pesan}</p>${tombol}</div>`;
const hero = (tag, judul, ket, aksi = '') => `<section class="card hero"><div><span class="tag">${tag}</span><h1>${judul}</h1><p>${ket}</p></div><div class="row">${aksi}</div></section>`;
const opsi = (arr, nilai, semua) => (semua ? `<option value="">${semua}</option>` : '') + arr.map(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}"${v === nilai ? ' selected' : ''}>${esc(l)}</option>`; }).join('');
const unitSaya = () => S.db.unit.filter(u => S.user.peran === 'admin' || !S.user.id_unit || u.id_unit === S.user.id_unit).map(u => [u.id_unit, u.nama]);
const tabel = (kepala, baris) => `<div class="tw"><table class="cards"><thead><tr>${kepala.map(k => `<th>${k}</th>`).join('')}</tr></thead><tbody>${baris.map(b => `<tr ${b.attr || ''}>${b.sel.map((s, i) => `<td data-l="${kepala[i]}">${s}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const tabs = (hal, daftar) => `<div class="tabs">${daftar.map(t => `<button class="btn ${(UI.tab[hal] || daftar[0]) === t ? 'on' : ''}" data-act="tab" data-hal="${hal}" data-v="${t}">${t}</button>`).join('')}</div>`;
const saring = (arr, kolom) => !UI.q ? arr : arr.filter(x => kolom.map(k => x[k]).join(' ').toLowerCase().includes(UI.q.toLowerCase()));

function grafik(masuk, keluar, bulanData) {
  const bln = [], now = new Date(hariIni() + 'T00:00:00Z');
  for (let i = 5; i >= 0; i--) bln.push(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1)).toISOString().slice(0, 7));
  const data = bln.map(b => bulanData ? (bulanData[b] || { masuk: 0, keluar: 0 }) : { masuk: masuk.filter(x => x.tgl_terima.startsWith(b)).length, keluar: keluar.filter(x => x.tanggal.startsWith(b)).length });
  const max = Math.max(1, ...data.map(d => Math.max(d.masuk, d.keluar)));
  return `<div class="row"><span class="badge y">Surat Masuk</span><span class="badge b">Surat Keluar</span></div><div class="bars">${data.map((d, i) => `<div class="col"><div class="pair"><i class="y" title="${d.masuk} masuk" style="height:${d.masuk / max * 100}%"></i><i class="b" title="${d.keluar} keluar" style="height:${d.keluar / max * 100}%"></i></div><span>${BLN[+bln[i].slice(5) - 1]}<br>${d.masuk}/${d.keluar}</span></div>`).join('')}</div>`;
}
function komposisi(obj) {
  const a = Object.entries(obj).sort((x, y) => y[1] - x[1]).slice(0, 6), max = a[0] ? a[0][1] : 1, w = ['y', 'b', 'g', 'r', 'p', 'y'];
  return a.length ? a.map(([k, n], i) => `<div class="row between"><small>${esc(k)}</small><small>${n}</small></div><div class="hbar"><i class="${w[i]}" style="width:${n / max * 100}%"></i></div>`).join('') : '<small>Belum ada data.</small>';
}

const HAL = {};
HAL.dashboard = () => {
  const { masuk, keluar, disposisi, permintaan } = S.db;
  const tunggu = keluar.filter(x => x.status === 'Menunggu Persetujuan'), telat = disposisi.filter(terlambat);
  const stat = (w, href, ic, n, l) => `<a class="stat ${w}" href="#/${href}"><div class="ic">${ikon(ic)}</div><span class="num">${n}</span><span class="l">${l}</span></a>`;
  const jenis = {}; keluar.forEach(k => jenis[k.jenis] = (jenis[k.jenis] || 0) + 1);
  const dekat = disposisi.filter(d => d.status !== 'Selesai').sort((a, b) => a.tenggat.localeCompare(b.tenggat)).slice(0, 5);
  const baru = keluar[0];
  const aksi = [];
  if (is('pimpinan')) { if (tunggu.length) aksi.push([`${tunggu.length} surat menunggu persetujuan`, 'keluar']); const n = masuk.filter(m => m.status === 'Baru').length; if (n) aksi.push([`${n} surat masuk belum didisposisi`, 'masuk']); }
  if (is('tu', 'admin')) { const n = permintaan.filter(p => p.status === 'Diajukan').length; if (n) aksi.push([`${n} permintaan surat baru`, 'permintaan']); }
  if (is('staf')) { const n = disposisi.filter(d => d.status !== 'Selesai').length; if (n) aksi.push([`${n} disposisi perlu ditindaklanjuti`, 'disposisi']); }
  return hero('Buat · Setujui · Kirim · Arsip', 'Dashboard Surat', `Halo, ${esc(S.user.nama)} (${PERAN[S.user.peran]}). Pantau surat masuk, keluar, dan disposisi dalam satu layar.`,
    is('tu', 'admin') ? '<a class="btn y" href="#/buat">+ Buat Surat</a><a class="btn b" href="#/masuk">Catat Surat Masuk</a>' : is('staf') ? '<a class="btn y" href="#/permintaan">Ajukan Surat</a>' : '<a class="btn y" href="#/keluar">Periksa Persetujuan</a>') +
    (aksi.length ? `<section class="card r"><h2>Perlu tindakan</h2><div class="row act-big" style="margin-top:10px">${aksi.map(([t, h]) => `<a class="btn y" href="#/${h}">${t} →</a>`).join('')}</div></section>` : '') +
    `<div class="g4">${stat('y', 'masuk', 'mail', S.db.total.masuk, 'Surat Masuk')}${stat('b', 'keluar', 'send', S.db.total.keluar, 'Surat Keluar')}${stat('g', 'keluar', 'clock', tunggu.length, 'Menunggu Persetujuan')}${stat('r', 'disposisi', 'task', telat.length, 'Disposisi Terlambat')}</div>
    <div class="split"><section class="card"><h2>Volume Surat 6 Bulan</h2>${grafik(masuk, keluar)}</section><section class="card"><h2>Jenis Surat Terbanyak</h2><div style="margin-top:12px">${komposisi(jenis)}</div></section></div>
    <div class="split"><section class="card"><h2>Disposisi Mendekati Tenggat</h2><div class="list" style="margin-top:10px">${dekat.map(d => `<a class="item" href="#/disposisi/${d.id_disposisi}"><div class="row between"><b>${esc((cariMasuk(d.id_surat) || {}).perihal || d.instruksi)}</b>${badge(terlambat(d) ? 'Terlambat' : d.status)}</div><small>${esc(namaUser(d.kepada))} · tenggat ${tgl(d.tenggat)}</small></a>`).join('') || kosong('Tidak ada disposisi yang menunggu.')}</div></section>
    <section class="card"><h2>Surat Keluar Terbaru</h2>${baru ? `<div class="list" style="margin-top:10px"><a class="item" href="#/keluar/${baru.id_surat}"><span class="no">${esc(baru.nomor || 'Nomor belum terbit')}</span><b>${esc(baru.perihal)}</b><div>${badge(baru.status)}</div></a></div>` : kosong('Belum ada surat keluar.')}</section></div>`;
};

HAL.masuk = id => {
  const t = UI.tab.masuk || 'Semua';
  const a = saring(S.db.masuk, ['no_agenda', 'no_surat_asal', 'pengirim', 'perihal', 'tgl_terima']).filter(x => t === 'Semua' || x.status === t);
  const x = id && cariMasuk(id);
  let detail = '';
  if (x) {
    const d = S.db.disposisi.filter(v => v.id_surat === x.id_surat);
    detail = `<section class="card list"><div class="row between"><h2>Detail Surat Masuk</h2>${badge(x.status)}</div><dl class="info"><dt>No. Agenda</dt><dd>${esc(x.no_agenda)}</dd><dt>No. Surat</dt><dd>${esc(x.no_surat_asal)}</dd><dt>Pengirim</dt><dd>${esc(x.pengirim)}</dd><dt>Perihal</dt><dd>${esc(x.perihal)}</dd><dt>Tgl surat</dt><dd>${tgl(x.tgl_surat)}</dd><dt>Diterima</dt><dd>${tgl(x.tgl_terima)}</dd><dt>Unit</dt><dd>${esc(namaUnit(x.id_unit))}</dd></dl>
      <div class="row act-big">${x.adaScan ? `<button class="btn" data-act="berkas" data-jenis="masuk" data-id="${x.id_surat}">Lihat Scan</button>` : '<small>Belum ada scan.</small>'}${is('pimpinan') ? `<button class="btn b" data-act="disposisi-form" data-id="${x.id_surat}">Disposisikan</button>` : ''}${is('tu', 'admin') ? `<button class="btn" data-act="masuk-form" data-id="${x.id_surat}">Ubah</button>` : ''}</div>
      ${d.map(v => `<a class="item" href="#/disposisi/${v.id_disposisi}"><div class="row between"><b>${esc(namaUser(v.kepada))}</b>${badge(terlambat(v) ? 'Terlambat' : v.status)}</div><small>${esc(v.instruksi)} · tenggat ${tgl(v.tenggat)}</small></a>`).join('')}</section>`;
  }
  return hero('Agenda Masuk', 'Surat Masuk', 'Buku agenda surat masuk, disposisi pimpinan, dan arsip pindaian.', is('tu', 'admin') ? '<button class="btn r" data-act="masuk-form">+ Catat Surat Masuk</button>' : '') +
    tabs('masuk', ['Semua', 'Baru', 'Didisposisi', 'Diproses', 'Selesai']) +
    `<div class="${x ? 'split' : ''}"><section class="card">${a.length ? tabel(['No. Agenda', 'Pengirim', 'Perihal', 'Diterima', 'Status'], a.map(v => ({ attr: `data-act="buka" data-go="masuk/${v.id_surat}" class="${v.id_surat === id ? 'sel' : ''}"`, sel: [`<span class="no">${esc(v.no_agenda)}</span>`, esc(v.pengirim), esc(v.perihal), tgl(v.tgl_terima), badge(v.status)] }))) : kosong('Belum ada surat masuk.', is('tu', 'admin') ? '<button class="btn y" data-act="masuk-form">Catat surat pertama</button>' : '')}</section>${detail}</div>`;
};

/* Pratinjau dari teks template; isian yang kosong disorot */
function pratinjau(s, tpl) {
  if (!tpl) return '';
  const unit = S.db.unit.find(u => u.id_unit === s.id_unit) || { kop: {} }, data = s.data || {};
  const sis = { NOMOR: s.nomor || '(terbit setelah disetujui)', TANGGAL: tgl(s.tanggal), TAHUN: (s.tanggal || '').slice(0, 4), PERIHAL: s.perihal, TUJUAN: s.tujuan, LEMBAGA: unit.kop.lembaga || unit.nama, YAYASAN: unit.kop.yayasan, ALAMAT: unit.kop.alamat || unit.alamat, UNIT: unit.nama, PEJABAT: unit.pimpinan, JABATAN: unit.jabatan_pimpinan, NIP_PEJABAT: unit.nip_pimpinan, QR: '[ QR ]', LOGO: unit.adaLogo ? '[ LOGO ]' : '' };
  return `<div class="paper">${esc(tpl.teks_pratinjau).replace(/\{\{\s*(\w+)[^}]*\}\}/g, (m, k) => {
    let v = sis[k.toUpperCase()] ?? data[k]; if (/^\d{4}-\d{2}-\d{2}$/.test(v)) v = tgl(v);
    return v ? esc(v) : k.toUpperCase() in sis && sis[k.toUpperCase()] !== undefined ? '' : `<mark>${esc(k)}</mark>`;
  })}</div>`;
}
const sebagaiSurat = x => ({ ...x, data: JSON.parse(x.data_isian || '{}') });

HAL.keluar = id => {
  const t = UI.tab.keluar || 'Semua';
  const a = saring(S.db.keluar, ['nomor', 'jenis', 'perihal', 'tujuan', 'tanggal']).filter(x => t === 'Semua' || (t === 'Ditolak' ? x.status === 'Draf' && x.catatan.startsWith('Ditolak') : x.status === t));
  const x = id && S.db.keluar.find(v => v.id_surat === id);
  let detail = '';
  if (x) {
    const terbit = x.status === 'Disetujui' || x.status === 'Terkirim', b = (act, w, l) => `<button class="btn ${w}" data-act="${act}" data-id="${x.id_surat}">${l}</button>`;
    let aksi = '';
    if (is('pimpinan') && x.status === 'Menunggu Persetujuan') aksi += b('setujui', 'g', '✓ Setujui') + b('tolak', 'r', '✕ Tolak');
    if (is('tu', 'admin') && x.status === 'Draf') aksi += b('ubah-draf', 'y', 'Ubah & Ajukan');
    if (x.adaPdf) aksi += `<button class="btn" data-act="berkas" data-jenis="keluar" data-id="${x.id_surat}">Unduh PDF / Cetak</button>`;
    else if (terbit && is('tu', 'admin', 'pimpinan')) aksi += b('buat-pdf', 'y', 'Buat PDF');
    if (terbit && is('tu', 'admin')) aksi += b('kirim-wa', 'g', 'Kirim WhatsApp') + b('kirim-email', 'b', 'Kirim Email') + (x.status === 'Disetujui' ? b('kirim-manual', '', 'Tandai Terkirim') : '');
    if (terbit && is('admin')) aksi += b('batal', 'r', 'Batalkan Surat');
    detail = `<section class="card list"><div class="row between"><h2>Pratinjau Surat</h2>${badge(x.status)}</div>${x.catatan ? `<p class="err">${esc(x.catatan)}</p>` : ''}${pratinjau(sebagaiSurat(x), S.db.template.find(v => v.id_template === x.id_template))}<div class="row act-big">${aksi}</div>${x.urlVerifikasi ? `<small><a href="${esc(x.urlVerifikasi)}" target="_blank" rel="noopener">Halaman verifikasi ↗</a></small>` : ''}</section>`;
  }
  return hero('Agenda Keluar', 'Surat Keluar', 'Tinjau, setujui, cetak, dan kirim surat resmi.', is('tu', 'admin') ? '<a class="btn y" href="#/buat">+ Buat Surat</a>' : '') +
    tabs('keluar', ['Semua', 'Draf', 'Menunggu Persetujuan', 'Disetujui', 'Terkirim', 'Ditolak', 'Dibatalkan']) +
    `<div class="${x ? 'split' : ''}"><section class="card">${a.length ? tabel(['Nomor Surat', 'Jenis', 'Perihal', 'Tujuan', 'Status'], a.map(v => ({ attr: `data-act="buka" data-go="keluar/${v.id_surat}" class="${v.id_surat === id ? 'sel' : ''}"`, sel: [`<span class="no">${esc(v.nomor || '—')}</span>`, esc(v.jenis), esc(v.perihal), esc(v.tujuan), badge(v.status)] }))) : kosong('Belum ada surat keluar di sini.')}</section>${detail}</div>`;
};

HAL.buat = () => {
  if (!is('tu', 'admin')) return kosong('Hanya Tata Usaha dan Super Admin yang dapat membuat surat.');
  const tpls = S.db.template.filter(t => t.aktif === 'Ya'), units = unitSaya();
  const f = UI.buat || (UI.buat = { langkah: 1, id_template: (tpls[0] || {}).id_template, id_unit: (units[0] || [])[0], tanggal: hariIni(), perihal: '', tujuan: '', data: {} });
  const tpl = S.db.template.find(t => t.id_template === f.id_template);
  if (!tpl) return kosong('Belum ada template aktif. Super Admin dapat menambahkannya di menu Template.');
  const w = ['y', 'b', 'g', 'r'];
  const langkah = `<div class="tabs">${['1 Pilih Jenis', '2 Isi Data', '3 Pratinjau & Ajukan'].map((l, i) => `<button class="btn ${f.langkah === i + 1 ? 'on' : ''}" data-act="langkah" data-v="${i + 1}">${l}</button>`).join('')}</div>`;
  let kiri;
  if (f.langkah === 1) kiri = `<div class="types">${tpls.map((t, i) => `<button class="type ${w[i % 4]} ${t.id_template === f.id_template ? 'on' : ''}" data-act="pilih-tpl" data-id="${t.id_template}"><span class="badge">${esc(t.kode_jenis)}</span><h3>${esc(t.jenis)}</h3></button>`).join('')}</div><button class="btn y" data-act="langkah" data-v="2">Lanjut: Isi Data →</button>`;
  else if (f.langkah === 2) {
    const fields = JSON.parse(tpl.daftar_placeholder || '[]').filter(x => !x.sistem);
    kiri = `<form id="fBuat"><label class="f">Unit<select name="id_unit">${opsi(units, f.id_unit)}</select></label><label class="f">Tanggal surat<input type="date" name="tanggal" value="${f.tanggal}" required></label><label class="f">Perihal<input name="perihal" value="${esc(f.perihal)}" maxlength="200" required></label><label class="f">Tujuan<input name="tujuan" value="${esc(f.tujuan)}" maxlength="200" required></label>
      ${fields.map(x => `<label class="f">${esc(x.label)}${x.tipe === 'textarea' ? `<textarea name="d_${x.kunci}">${esc(f.data[x.kunci])}</textarea>` : `<input type="${x.tipe}" name="d_${x.kunci}" value="${esc(f.data[x.kunci])}">`}</label>`).join('')}<button class="btn y">Lihat Pratinjau →</button></form>`;
  } else kiri = `<p>Periksa pratinjau. Bagian bertanda kuning masih kosong. Nomor surat diterbitkan setelah disetujui.</p><div class="row act-big"><button class="btn y" data-act="simpan-surat" data-ajukan="1">Ajukan Persetujuan</button><button class="btn" data-act="simpan-surat">Simpan Draf</button><button class="btn" data-act="langkah" data-v="2">Ubah Data</button></div>`;
  return hero('Wizard Surat', f.id ? 'Ubah Draf Surat' : 'Buat Surat Baru', 'Tiga langkah singkat dari template resmi.', f.id || f.id_permintaan ? '<button class="btn" data-act="reset-buat">Mulai baru</button>' : '') + langkah +
    `<div class="g2"><section class="card list">${kiri}</section><section class="card list"><h2>Pratinjau Langsung</h2><div id="pratinjau">${pratinjau(f, tpl)}</div></section></div>`;
};

HAL.disposisi = id => {
  const a = saring(S.db.disposisi.map(d => ({ ...d, perihal: (cariMasuk(d.id_surat) || {}).perihal || '', penerima: namaUser(d.kepada) })), ['perihal', 'instruksi', 'penerima']);
  const kartu = d => `<a class="item ${d.id_disposisi === id ? 'sel' : ''}" href="#/disposisi/${d.id_disposisi}"><div class="row between"><b>${esc(d.perihal)}</b>${badge(terlambat(d) ? 'Terlambat' : d.status)}</div><small>${esc(d.instruksi)}</small><small>${esc(d.penerima)} · ${tgl(d.tenggat)}</small></a>`;
  const x = a.find(d => d.id_disposisi === id);
  const detail = x ? `<section class="card list"><div class="row between"><h2>${esc(x.perihal)}</h2>${badge(terlambat(x) ? 'Terlambat' : x.status)}</div><dl class="info"><dt>Instruksi</dt><dd>${esc(x.instruksi)}</dd><dt>Dari</dt><dd>${esc(namaUser(x.dari))}</dd><dt>Penerima</dt><dd>${esc(x.penerima)}</dd><dt>Tenggat</dt><dd>${tgl(x.tenggat)}</dd></dl>
    ${(cariMasuk(x.id_surat) || {}).adaScan ? `<button class="btn" data-act="berkas" data-jenis="masuk" data-id="${x.id_surat}">Lihat Scan Surat</button>` : ''}<div class="timeline">[${esc(x.dibuat.replace('T', ' ').slice(0, 16))}] Didisposisi${x.catatan_tindak_lanjut ? '\n' + esc(x.catatan_tindak_lanjut) : ''}</div>
    ${x.kepada === S.user.id_user && x.status !== 'Selesai' ? `<form id="fLanjut" data-id="${x.id_disposisi}"><label class="f">Catatan tindak lanjut<textarea name="catatan" required></textarea></label><label class="f">Status<select name="status">${opsi(['Diproses', 'Selesai'])}</select></label><button class="btn y">Kirim</button></form>` : ''}</section>` : '';
  const papan = `<div class="board"><section class="card list"><div class="row between"><h3>Baru</h3>${badge(String(S.db.masuk.filter(m => m.status === 'Baru').length))}</div>${S.db.masuk.filter(m => m.status === 'Baru').slice(0, 8).map(m => `<a class="item" href="#/masuk/${m.id_surat}"><b>${esc(m.perihal)}</b><small>${esc(m.pengirim)}</small></a>`).join('') || '<small>Semua sudah didisposisi</small>'}</section>${['Didisposisi', 'Diproses', 'Selesai'].map(s => { const k = a.filter(d => d.status === s); return `<section class="card list"><div class="row between"><h3>${s}</h3>${badge(String(k.length))}</div>${k.map(kartu).join('') || '<small>Kosong</small>'}</section>`; }).join('')}</div>`;
  return hero('Alur Kerja Pimpinan', 'Disposisi Digital', 'Pantau instruksi, penerima, tenggat, dan tindak lanjut.', `<button class="btn ${UI.mode === 'papan' ? 'y' : ''}" data-act="mode" data-v="papan">Papan</button><button class="btn ${UI.mode === 'daftar' ? 'y' : ''}" data-act="mode" data-v="daftar">Daftar</button>${is('pimpinan') ? '<a class="btn y" href="#/masuk">+ Disposisi Baru</a>' : ''}`) +
    `<div class="${x ? 'split' : ''}">${!a.length && !is('pimpinan') ? `<section class="card">${kosong('Belum ada disposisi.')}</section>` : UI.mode === 'papan' ? papan : `<section class="card list">${a.map(kartu).join('') || kosong('Belum ada disposisi.')}</section>`}${detail}</div>`;
};

HAL.permintaan = () => {
  const t = UI.tab.permintaan || 'Semua', semua = S.db.permintaan;
  const a = saring(semua, ['id_permintaan', 'jenis', 'keperluan']).filter(x => t === 'Semua' || x.status === t);
  const form = is('staf') ? `<section class="card list"><h2>Form Pengajuan Surat</h2><form id="fMinta">${S.user.id_unit ? '' : `<label class="f">Unit<select name="id_unit">${opsi(unitSaya())}</select></label>`}<label class="f">Jenis surat<select name="jenis">${opsi(S.db.template.filter(x => x.aktif === 'Ya').map(x => x.jenis))}</select></label><label class="f">Keperluan<textarea name="keperluan" required></textarea></label><button class="btn r">Ajukan Permintaan</button></form></section>` : '';
  const aksi = v => {
    if (is('staf')) { const s = S.db.keluar.find(k => k.id_permintaan === v.id_permintaan); return s && s.adaPdf ? `<a class="btn sm g" href="#/keluar/${s.id_surat}">Unduh</a>` : esc(v.catatan || '—'); }
    if (!is('tu', 'admin') || v.status === 'Selesai' || v.status === 'Ditolak') return esc(v.catatan || '—');
    return `<div class="row"><button class="btn sm y" data-act="minta-buat" data-id="${v.id_permintaan}">Buat surat</button><button class="btn sm g" data-act="minta-selesai" data-id="${v.id_permintaan}">Selesai</button><button class="btn sm r" data-act="minta-tolak" data-id="${v.id_permintaan}">Tolak</button></div>`;
  };
  return hero('Layanan Guru & Staf', 'Permintaan Surat', 'Ajukan permohonan surat dan pantau statusnya.') +
    `<div class="g4">${[['b', semua.length, 'Total'], ['y', semua.filter(x => x.status === 'Diproses').length, 'Diproses'], ['g', semua.filter(x => x.status === 'Selesai').length, 'Selesai'], ['r', semua.filter(x => x.status === 'Ditolak').length, 'Ditolak']].map(([w, n, l]) => `<div class="stat ${w}"><span class="num">${n}</span><span class="l">${l}</span></div>`).join('')}</div>` +
    tabs('permintaan', ['Semua', 'Diajukan', 'Diproses', 'Selesai', 'Ditolak']) +
    `<div class="${form ? 'g2' : ''}">${form}<section class="card">${a.length ? tabel(['Pemohon', 'Jenis & Keperluan', 'Tanggal', 'Status', 'Aksi'], a.map(v => ({ sel: [esc(namaUser(v.pemohon)), `<b>${esc(v.jenis)}</b><br><small>${esc(v.keperluan)}</small>`, tgl(v.dibuat), badge(v.status), aksi(v)] }))) : kosong('Belum ada permintaan surat.')}</section></div>`;
};

HAL.arsip = () => {
  const f = UI.arsip, r = f.hasil;
  const jenis = ['Surat Masuk', ...new Set(S.db.template.map(t => t.jenis))];
  return hero('Buku Agenda & Rekapitulasi', 'Arsip & Laporan Surat', 'Cari seluruh arsip, pantau volume, dan unduh laporan.', '<button class="btn g" data-act="ekspor" data-v="xlsx">Unduh Excel</button><button class="btn r" data-act="ekspor" data-v="pdf">Unduh PDF</button>') +
    `<section class="card"><form id="fArsip"><input name="q" value="${esc(f.q)}" placeholder="Cari nomor, perihal, pengirim, atau tanggal…" aria-label="Cari arsip"><div class="g4"><label class="f">Unit<select name="unit">${opsi(unitSaya(), f.unit, 'Semua Unit')}</select></label><label class="f">Jenis<select name="jenis">${opsi(jenis, f.jenis, 'Semua Jenis')}</select></label><label class="f">Status<select name="status">${opsi(['Draf', 'Menunggu Persetujuan', 'Disetujui', 'Terkirim', 'Dibatalkan', 'Baru', 'Didisposisi', 'Diproses', 'Selesai'], f.status, 'Semua Status')}</select></label><div class="row"><label class="f">Dari<input type="date" name="dari" value="${f.dari || ''}"></label><label class="f">Sampai<input type="date" name="sampai" value="${f.sampai || ''}"></label></div></div></form></section>` +
    (!r ? '<div class="sk"></div><div class="sk"></div>' : `<div class="split"><section class="card"><h2>Volume Arsip</h2>${grafik(null, null, r.bulan)}</section><section class="card"><h2>Komposisi Jenis</h2><div style="margin-top:12px">${komposisi(r.jenis)}</div></section></div>
    <section class="card list"><div class="row between"><h2>Buku Agenda Arsip</h2><small>${r.total} arsip</small></div>${r.baris.length ? tabel(['Nomor Surat', 'Perihal', 'Pengirim / Tujuan', 'Jenis', 'Tanggal', 'Status'], r.baris.map(v => ({ attr: `data-act="buka" data-go="${v.arah === 'Masuk' ? 'masuk' : 'keluar'}/${v.id}"`, sel: [`<span class="no">${esc(v.nomor || '—')}</span>`, esc(v.perihal), esc(v.pihak), esc(v.jenis), tgl(v.tanggal), badge(v.status)] }))) : kosong('Tidak ada arsip yang cocok.')}
    <div class="row between"><small>Halaman ${r.hal} dari ${Math.max(1, Math.ceil(r.total / r.per))}</small><div class="row"><button class="btn sm" data-act="hal" data-v="${r.hal - 1}" ${r.hal < 2 ? 'disabled' : ''}>←</button><button class="btn sm" data-act="hal" data-v="${r.hal + 1}" ${r.hal * r.per >= r.total ? 'disabled' : ''}>→</button></div></div></section>`);
};

HAL.template = () => {
  const w = ['y', 'b', 'g', 'r'];
  return hero('Manajemen Master Surat', 'Template Surat', 'Template berupa Google Docs dengan variabel {{...}}. Tambah variabel di dokumen lalu tekan Pindai Ulang.', is('admin') ? '<button class="btn y" data-act="tpl-form">+ Tambah Template</button>' : '') +
    `<div class="g2">${S.db.template.map((t, i) => `<section class="card list"><div class="row between ${w[i % 4]}" style="padding:8px 10px;border-radius:4px"><h3>${esc(t.jenis)}</h3><span class="badge">${esc(t.kode_jenis)}</span></div><div class="row">${JSON.parse(t.daftar_placeholder || '[]').map(p => `<span class="chip">{{${esc(p.kunci)}}}</span>`).join('')}</div><div class="row between"><small>Diperbarui ${tgl(t.diperbarui)}${t.aktif === 'Ya' ? '' : ' · NONAKTIF'}</small>${is('admin') ? `<div class="row"><a class="btn sm" target="_blank" rel="noopener" href="https://docs.google.com/document/d/${esc(t.id_doc_template)}/edit">Buka Docs</a><button class="btn sm b" data-act="pindai" data-id="${t.id_template}">Pindai Ulang</button><button class="btn sm y" data-act="tpl-form" data-id="${t.id_template}">Edit</button></div>` : ''}</div></section>`).join('')}</div>`;
};

HAL.pengaturan = () => {
  if (!is('admin')) return kosong('Pengaturan hanya untuk Super Admin.');
  const t = UI.tab.atur || 'Profil Lembaga', n = S.db.nomor, ig = S.db.integrasi || {};
  const unit = S.db.unit.find(u => u.id_unit === UI.sel.unit) || S.db.unit[0];
  const pilihUnit = `<div class="tabs">${S.db.unit.map(u => `<button class="btn ${u === unit ? 'on' : ''}" data-act="pilih-unit" data-id="${u.id_unit}">${esc(u.nama)}</button>`).join('')}<button class="btn" data-act="unit-baru">+ Tambah Unit</button></div>`;
  const inp = (l, nm, v, extra = '') => `<label class="f">${l}<input name="${nm}" value="${esc(v)}" ${extra}></label>`;
  let isi;
  if (t === 'Profil Lembaga') isi = pilihUnit + `<div class="g2"><section class="card"><form id="fUnit" data-id="${unit.id_unit}">${inp('Nama lembaga / unit', 'nama', unit.nama, 'required')}${inp('Singkatan / kode (dipakai di nomor surat)', 'kode', unit.kode, 'required')}${inp('NPSN', 'npsn', unit.npsn)}${inp('Alamat', 'alamat', unit.alamat)}${inp('Email resmi', 'email', unit.email)}${inp('Telepon', 'telepon', unit.telepon)}${inp('Nama pimpinan', 'pimpinan', unit.pimpinan)}${inp('Jabatan pimpinan', 'jabatan_pimpinan', unit.jabatan_pimpinan)}${inp('NIP pimpinan', 'nip_pimpinan', unit.nip_pimpinan)}<button class="btn r">Simpan Perubahan</button></form></section>
    <section class="card"><h2>Integrasi</h2><form id="fIntegrasi" style="margin-top:10px">${inp('Alamat aplikasi (untuk QR verifikasi)', 'webUrl', ig.webUrl, 'required type="url"')}<label class="f">Token Fonnte (WhatsApp)<input name="fonnte" type="password" autocomplete="off" placeholder="${ig.adaFonnte ? esc(ig.fonnte) + ' — kosongkan bila tidak diganti' : 'Belum diisi'}"></label><small>Sisa kuota email hari ini: ${esc(ig.sisaEmail)}</small><button class="btn r">Simpan Integrasi</button></form></section></div>`;
  else if (t === 'Kop Surat') isi = pilihUnit + `<div class="g2"><section class="card"><form id="fKop" data-id="${unit.id_unit}">${inp('Baris 1 (yayasan / naungan)', 'yayasan', unit.kop.yayasan)}${inp('Baris 2 (nama lembaga)', 'lembaga', unit.kop.lembaga)}${inp('Baris 3 (alamat & kontak)', 'alamat', unit.kop.alamat)}<label class="f">Logo (PNG/JPG, maks 5 MB)<input type="file" name="logo" accept="image/png,image/jpeg"></label><small>${unit.adaLogo ? 'Logo sudah terpasang.' : 'Belum ada logo.'}</small><button class="btn r">Simpan Kop Surat</button></form></section>
    <section class="card"><h2>Pratinjau Kop</h2><div class="paper" style="text-align:center;margin-top:10px">${esc(unit.kop.yayasan)}\n<b style="font-size:19px">${esc(unit.kop.lembaga)}</b>\n${esc(unit.kop.alamat)}<hr style="border:2px solid #000"></div></section></div>`;
  else if (t === 'Format Penomoran') isi = `<section class="card"><form id="fNomor"><label class="f">Pola format nomor<input name="format" value="${esc(n.format)}" required></label><small>Variabel: {NOMOR} {KODE} {UNIT} {BULAN_ROMAWI} {TAHUN}</small><div class="stat y"><small style="color:inherit">Contoh</small><span class="num" id="contoh" style="font-size:22px;word-break:break-all"></span></div><label class="f">Jumlah digit nomor urut<input type="number" name="digit" min="1" max="6" value="${n.digit}"></label><label class="f">Saat tahun berganti<select name="mode">${opsi([['tahunan', 'Reset ke 001'], ['lanjut', 'Lanjutkan nomor']], n.mode)}</select></label><button class="btn r">Simpan Pengaturan</button></form></section>`;
  else isi = `<section class="card list"><div class="row between"><h2>Akun Pengguna</h2><button class="btn y" data-act="akun-form">+ Tambah Akun</button></div>${tabel(['Nama', 'Username', 'Peran', 'Unit', 'Status', 'Aksi'], saring(S.db.pengguna, ['nama', 'username']).map(u => ({ sel: [esc(u.nama), '@' + esc(u.username), PERAN[u.peran], esc(u.id_unit ? namaUnit(u.id_unit) : 'Semua unit'), badge(u.status), `<button class="btn sm" data-act="akun-form" data-id="${u.id_user}">Edit</button>`] })))}</section>`;
  return hero('Konfigurasi Sistem', 'Pengaturan', 'Identitas lembaga, kop surat, penomoran, dan akun pengguna.') + tabs('atur', ['Profil Lembaga', 'Kop Surat', 'Format Penomoran', 'Akun Pengguna']) + isi;
};
