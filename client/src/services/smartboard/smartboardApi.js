// Pembuat: Cahya. Versi API (VITE_PAKAI_DUMMY=false) dari smartboardService milik Audy.
//
// Halaman smartboard membaca data secara sinkron (getLobbyData(), dst.), jadi di sini data server
// disimpan di cache memori lalu halaman diberi tahu lewat event yang sama dengan mode dummy
// (subscribeSmartboardData). Data awal diambil lewat REST, perubahan berikutnya lewat socket.
//
// Token yang dipakai:
//   - layar smartboard (/smartboard/...) : smartboardToken hasil pairing
//   - mode presentasi (/dashboard/...)   : token guru (guru sendiri jadi host di laptopnya)
import { io } from 'socket.io-client';
import api from '../api';
import { TOKEN_KEY } from '../dashboard/http';

const EVENT_DATA = 'sb:api-data';
const STORAGE_KEY = 'dolan_sb_connection';

const cache = {
  sesi: new Map(), // id (string) -> SesiGame
  daftar: null, // SesiGame[] untuk beranda
  kelas: null, // Kelas[] milik guru (dari /smartboard/me)
  kelasAktif: null, // Kelas aktif terakhir di smartboard
  memuat: new Set(), // kunci permintaan yang sedang berjalan
  terputus: false, // guru memutus smartboard / token ditolak
  dicek: false, // token smartboard sudah dicek ke server di muatan halaman ini
};

const sesiDiikuti = new Set(); // sesi yang lobinya sedang dibuka (host:join)
let soket = null;
let tokenSoket = null;

export const beritahu = () => window.dispatchEvent(new Event(EVENT_DATA));

export function langgananData(listener) {
  window.addEventListener(EVENT_DATA, listener);
  return () => window.removeEventListener(EVENT_DATA, listener);
}

const diDashboard = () => window.location.pathname.startsWith('/dashboard');

function bacaKoneksi() {
  try {
    return JSON.parse(window.sessionStorage.getItem(STORAGE_KEY)) || null;
  } catch {
    return null;
  }
}

function tokenArena() {
  if (diDashboard()) {
    try {
      return localStorage.getItem(TOKEN_KEY) || '';
    } catch {
      return '';
    }
  }
  return bacaKoneksi()?.token || '';
}

/** REST dengan token arena; membuka bungkus { data }. 401 dari smartboard = sudah diputus. */
async function panggil(method, url, data, token = tokenArena()) {
  try {
    const res = await api.request({
      method,
      url,
      data,
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    return res.data?.data ?? res.data;
  } catch (err) {
    if (err?.response?.status === 401 && !diDashboard()) {
      cache.terputus = true;
      beritahu();
    }
    const body = err?.response?.data;
    const pertama = body?.errors && Object.values(body.errors).find(Boolean);
    throw new Error(pertama || body?.pesan || body?.message || err.message || 'Gagal menghubungi server.');
  }
}

/** Jalankan fetch sekali per kunci; hasilnya mengisi cache lalu memberi tahu halaman. */
function muatSekali(kunci, fn) {
  if (cache.memuat.has(kunci)) return;
  cache.memuat.add(kunci);
  fn()
    .catch((err) => console.warn(`[smartboard] ${kunci}:`, err.message))
    .finally(() => {
      cache.memuat.delete(kunci);
      beritahu();
    });
}

function simpanSesi(sesi) {
  if (!sesi) return;
  cache.sesi.set(String(sesi.id), sesi);
  if (cache.daftar) {
    const ada = cache.daftar.some((s) => s.id === sesi.id);
    cache.daftar = ada ? cache.daftar.map((s) => (s.id === sesi.id ? sesi : s)) : [sesi, ...cache.daftar];
  }
}

// ---------------------------------------------------------------------------
// Socket
// ---------------------------------------------------------------------------

/** Socket host bersama (smartboard atau guru). Dibuat ulang kalau token berganti. */
export function socketArena() {
  const token = tokenArena();
  if (soket && tokenSoket === token) return soket;
  soket?.close();
  tokenSoket = token;
  soket = io({ auth: { token }, transports: ['websocket'] });

  soket.on('connect', () => {
    // konek ulang: masuk lagi ke lobi yang sedang dibuka
    sesiDiikuti.forEach((id) => soket.emit('room:host', { sesiId: Number(id) }));
  });
  soket.on('connect_error', (err) => {
    if (!diDashboard() && /diputus|tidak valid|kedaluwarsa/i.test(err.message)) {
      cache.terputus = true;
      beritahu();
    }
  });
  soket.on('smartboard:putus', () => {
    cache.terputus = true;
    beritahu();
  });
  soket.on('room:players', ({ sesiId, pemain }) => {
    const sesi = cache.sesi.get(String(sesiId));
    if (sesi) simpanSesi({ ...sesi, pemain });
    beritahu();
  });
  soket.on('sesi:diubah', ({ sesi }) => {
    simpanSesi(sesi);
    beritahu();
  });
  soket.on('sesi:dibuat', ({ sesi }) => {
    simpanSesi(sesi);
    beritahu();
  });
  soket.on('kelas:diubah', () => {
    cache.daftar = null;
    cache.kelas = null;
    beritahu();
  });
  soket.on('room:state', ({ sesiId, status }) => {
    const sesi = cache.sesi.get(String(sesiId));
    if (sesi && sesi.status !== status) {
      simpanSesi({ ...sesi, status });
      beritahu();
    }
  });
  soket.on('sesi:tampil', ({ sesi }) => {
    if (sesi?.kelas) cache.kelasAktif = sesi.kelas;
    simpanSesi(sesi);
    beritahu();
  });
  soket.on('sesi:dihapus', ({ sesiId }) => {
    cache.sesi.delete(String(sesiId));
    if (cache.daftar) cache.daftar = cache.daftar.filter((s) => s.id !== sesiId);
    beritahu();
  });
  soket.on('game:end', ({ sesiId }) => {
    const sesi = cache.sesi.get(String(sesiId));
    if (sesi) simpanSesi({ ...sesi, status: 'selesai' });
    cache.daftar = null; // ambil ulang supaya pemenang & riwayat terbaru
    beritahu();
  });
  return soket;
}

/** Ikuti lobi satu sesi supaya daftar pemain bertambah otomatis. */
function ikutiSesi(id) {
  const kunci = String(id);
  if (sesiDiikuti.has(kunci)) return;
  sesiDiikuti.add(kunci);
  const s = socketArena();
  if (s.connected) s.emit('room:host', { sesiId: Number(id) });
}

// ---------------------------------------------------------------------------
// Koneksi & pairing
// ---------------------------------------------------------------------------

export async function requestPairing() {
  return panggil('post', '/smartboard/pairing', {}, '');
}

/** Tunggu `pairing:paired`. onPaired({ token, smartboard, guru }). Return fungsi berhenti. */
export function waitForPairing(pairingId, onPaired, onExpired) {
  const s = io({ transports: ['websocket'], forceNew: true });
  s.on('connect', () => s.emit('pairing:wait', { pairingId }));
  s.on('pairing:paired', (data) => {
    cache.terputus = false;
    cache.dicek = true;
    onPaired(data);
    s.close();
  });
  s.on('pairing:expired', () => onExpired?.());
  return () => s.close();
}

export async function loginTeacher({ email, password }) {
  const hasil = await panggil('post', '/smartboard/login', { email, password }, '');
  cache.terputus = false;
  cache.dicek = true;
  return hasil;
}

export function lupakanKoneksi() {
  cache.sesi.clear();
  cache.daftar = null;
  cache.kelas = null;
  cache.kelasAktif = null;
  sesiDiikuti.clear();
  soket?.close();
  soket = null;
  tokenSoket = null;
}

/** Smartboard memutus dirinya sendiri. */
export function putuskan(token) {
  panggil('post', '/smartboard/disconnect', null, token).catch(() => {});
  lupakanKoneksi();
}

/** Masih tersambung? Sekali per muatan halaman token dicek ke server (bisa saja sudah diputus). */
export function masihTerhubung() {
  if (diDashboard()) return true;
  if (!cache.dicek && bacaKoneksi()?.token) {
    cache.dicek = true;
    panggil('get', '/smartboard/me')
      .then((res) => {
        if (res?.kelasAktif !== undefined) cache.kelasAktif = res.kelasAktif;
        if (Array.isArray(res?.kelas)) cache.kelas = res.kelas;
        beritahu();
      })
      .catch(() => {});
    socketArena();
  }
  return !cache.terputus;
}

export function kelasAktif() {
  return cache.kelasAktif;
}

export function daftarKelas() {
  return cache.kelas;
}

export function tandaiTersambung() {
  cache.terputus = false;
}

/** Callback saat guru menekan "Tampilkan di smartboard". Return fungsi berhenti. */
export function waitForSesiTampil(onTampil) {
  const s = socketArena();
  const h = ({ sesi }) => onTampil(String(sesi.id), sesi);
  s.on('sesi:tampil', h);
  return () => s.off('sesi:tampil', h);
}

/** Ambil ulang daftar sesi & info kelas terbaru dari server (saat membuka beranda smartboard). */
export function segarkanBeranda() {
  if (diDashboard()) return;
  panggil('get', '/smartboard/me')
    .then((res) => {
      if (res?.kelasAktif !== undefined) cache.kelasAktif = res.kelasAktif;
      if (Array.isArray(res?.kelas)) cache.kelas = res.kelas;
      beritahu();
    })
    .catch(() => {});
  muatSekali('daftar:refresh', async () => {
    const daftar = await panggil('get', '/smartboard/sesi?status=semua');
    cache.daftar = Array.isArray(daftar) ? daftar : [];
    cache.daftar.forEach((s) => cache.sesi.set(String(s.id), s));
  });
}

// ---------------------------------------------------------------------------
// Data halaman (sinkron dari cache; undefined = sedang dimuat)
// ---------------------------------------------------------------------------

/** Semua sesi untuk beranda. undefined selama memuat. */
export function daftarSesi() {
  if (!cache.daftar) {
    muatSekali('daftar', async () => {
      const daftar = diDashboard()
        ? await panggil('get', '/sesi', undefined)
        : await panggil('get', '/smartboard/sesi?status=semua');
      cache.daftar = Array.isArray(daftar) ? daftar : [];
      cache.daftar.forEach((s) => cache.sesi.set(String(s.id), s));
    });
    socketArena();
    return undefined;
  }
  return cache.daftar;
}

/** Satu sesi. undefined = memuat, null = tidak ada. Sekalian ikut lobinya lewat socket. */
export function satuSesi(id) {
  const kunci = String(id);
  if (cache.sesi.has(kunci)) {
    ikutiSesi(kunci);
    return cache.sesi.get(kunci);
  }
  if (cache.sesi.get(`x${kunci}`) === null) return null;
  muatSekali(`sesi:${kunci}`, async () => {
    try {
      simpanSesi(await panggil('get', `/sesi/${kunci}`));
      ikutiSesi(kunci);
    } catch (err) {
      cache.sesi.set(`x${kunci}`, null); // tandai tidak ditemukan
      throw err;
    }
  });
  return undefined;
}

export async function ubahDurasi(id, durasiSoal) {
  const sesi = await panggil('patch', `/sesi/${id}`, { durasiSoal });
  simpanSesi(sesi);
  beritahu();
  return sesi;
}
