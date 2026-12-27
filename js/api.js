/* api.js — komunikasi ke GAS, sesi, dan cache lokal (tampil instan, segarkan di belakang) */
const S = { token: '', user: null, db: null, v: '' };
const KUNCI = 'esurat_v1';
function simpanLokal() { try { localStorage.setItem(KUNCI, JSON.stringify({ token: S.token, user: S.user, db: S.db, v: S.v })); } catch (e) {} }
function muatLokal() { try { Object.assign(S, JSON.parse(localStorage.getItem(KUNCI) || '{}')); } catch (e) {} }
function keluarSesi() { Object.assign(S, { token: '', user: null, db: null, v: '' }); try { localStorage.removeItem(KUNCI); } catch (e) {} }

const _jalan = {};
async function kirim(action, data) {
  const url = window.APP_CONFIG.GAS_URL;
  if (!/^https:\/\//.test(url)) throw new Error('Alamat server belum diisi di js/config.js');
  let res;
  try {
    /* text/plain agar tidak memicu preflight CORS yang ditolak GAS */
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action, token: S.token, data: data || {} }) });
    res = await r.json();
  } catch (e) { throw new Error('Tidak dapat terhubung ke server. Periksa koneksi internet.'); }
  if (!res.success) { const e = new Error(res.message); e.kode = res.kode; if (res.kode === 'SESI') { keluarSesi(); location.hash = '#/login'; } throw e; }
  return res.data;
}
/* Permintaan baca yang kembar menumpang promise yang sama */
function api(action, data) {
  if (!/^(boot|arsip|berkas)$/.test(action)) return kirim(action, data);
  const k = action + JSON.stringify(data || {});
  if (!_jalan[k]) _jalan[k] = kirim(action, data).finally(() => delete _jalan[k]);
  return _jalan[k];
}
let _epoch = 0;
async function segarkan() {
  if (!S.token) return false;
  const e = _epoch, d = await api('boot', { v: S.v });
  if (e !== _epoch || !S.token || d.tetap) return false;
  S.db = d; S.v = d.v; S.user = d.user; simpanLokal();
  return true;
}
/* Aksi tulis: batalkan hasil baca lama, lalu sinkronkan di belakang */
async function tulis(action, data) {
  _epoch++;
  const hasil = await api(action, data);
  S.v = ''; _epoch++;
  return hasil;
}
function upsert(koleksi, kunci, rec) {
  const a = S.db[koleksi], i = a.findIndex(x => x[kunci] === rec[kunci]);
  if (i < 0) a.unshift(rec); else a[i] = rec;
  simpanLokal();
}
