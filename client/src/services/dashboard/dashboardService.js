// Pemilik: Ardy. Service layer Dashboard Guru (Minggu 1: dummy store + localStorage).
import {
  INITIAL_BAB,
  INITIAL_KELAS,
  INITIAL_MAPEL,
  INITIAL_NOTIFIKASI,
  INITIAL_SESI,
  INITIAL_SISWA,
  INITIAL_SOAL,
  TEMPLATE_GAMES,
} from './mockData';

const STORE_KEY = 'asalink_dashboard_store_v1';

function loadStore() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // Abaikan error storage
  }
  const initial = {
    mapel: INITIAL_MAPEL,
    bab: INITIAL_BAB,
    kelas: INITIAL_KELAS,
    siswa: INITIAL_SISWA,
    soal: INITIAL_SOAL,
    sesi: INITIAL_SESI,
    notifikasi: INITIAL_NOTIFIKASI,
    smartboard: { connected: true, kode: 'SB-4821', ruang: 'Ruang XI IPA 2' },
  };
  localStorage.setItem(STORE_KEY, JSON.stringify(initial));
  return initial;
}

function saveStore(store) {
  localStorage.setItem(STORE_KEY, JSON.stringify(store));
}

function uid(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

// --- Ringkasan & Referensi ---
export function getBerandaSummary() {
  const store = loadStore();
  const totalSoal = store.soal.length;
  const sudahDireview = store.soal.filter((s) => s.sudahDireview).length;
  const soalHots = store.soal.filter((s) => ['C4', 'C5', 'C6'].includes(s.levelBloom)).length;

  return {
    stats: { totalSoal, sudahDireview, soalHots },
    templates: TEMPLATE_GAMES,
    notifikasi: store.notifikasi,
    smartboard: store.smartboard,
  };
}

export function getReferensiMateri() {
  const store = loadStore();
  return { mapel: store.mapel, bab: store.bab, kelas: store.kelas };
}

export function getNotifikasi() {
  return loadStore().notifikasi;
}

// --- Bank Soal ---
export function listSoal(filters = {}) {
  const store = loadStore();
  return store.soal.filter((item) => {
    if (filters.mapelId && item.mapelId !== filters.mapelId) return false;
    if (filters.babId && item.babId !== filters.babId) return false;
    if (filters.levelBloom && item.levelBloom !== filters.levelBloom) return false;
    if (filters.kesulitan && item.kesulitan !== filters.kesulitan) return false;
    if (filters.query) {
      const q = filters.query.toLowerCase();
      if (!item.teks.toLowerCase().includes(q)) return false;
    }
    return true;
  });
}

export function getSoalById(id) {
  return loadStore().soal.find((s) => s.id === id) || null;
}

export function createSoal(payload) {
  const store = loadStore();
  const newSoal = {
    ...payload,
    id: uid('soal'),
    sudahDireview: Boolean(payload.sudahDireview),
  };
  store.soal.unshift(newSoal);
  store.notifikasi.unshift({
    id: uid('notif'),
    judul: 'Soal baru ditambahkan',
    deskripsi: newSoal.teks.slice(0, 60) + (newSoal.teks.length > 60 ? '...' : ''),
    waktu: 'Baru saja',
    tipe: 'info',
  });
  saveStore(store);
  return newSoal;
}

export function updateSoal(id, payload) {
  const store = loadStore();
  const idx = store.soal.findIndex((s) => s.id === id);
  if (idx === -1) throw new Error('Soal tidak ditemukan');
  store.soal[idx] = { ...store.soal[idx], ...payload };
  saveStore(store);
  return store.soal[idx];
}

export function deleteSoal(id) {
  const store = loadStore();
  store.soal = store.soal.filter((s) => s.id !== id);
  saveStore(store);
}

// --- Sesi Game & Smartboard ---
export function getSmartboardStatus() {
  return loadStore().smartboard;
}

export function connectSmartboard(kode) {
  const clean = (kode || '').trim().toUpperCase();
  if (clean.length < 4) {
    throw new Error('Kode pairing smartboard minimal 4 karakter.');
  }
  const store = loadStore();
  store.smartboard = {
    connected: true,
    kode: clean,
    ruang: `Smartboard (${clean})`,
  };
  store.notifikasi.unshift({
    id: uid('notif'),
    judul: 'Smartboard terhubung',
    deskripsi: `Kode pairing ${clean} berhasil dihubungkan.`,
    waktu: 'Baru saja',
    tipe: 'success',
  });
  saveStore(store);
  return store.smartboard;
}

export function disconnectSmartboard() {
  const store = loadStore();
  store.smartboard = { connected: false, kode: '', ruang: '' };
  saveStore(store);
  return store.smartboard;
}

export function listSesi() {
  return loadStore().sesi;
}

export function createSesiGame(payload) {
  const store = loadStore();
  const siswaKelas = store.siswa.filter((s) => s.kelasId === payload.kelasId);
  const newSesi = {
    id: uid('sesi'),
    tanggal: new Date().toISOString().slice(0, 16).replace('T', ' '),
    kelasId: payload.kelasId,
    mapelId: payload.mapelId,
    babId: payload.babId,
    template: payload.template,
    mode: payload.mode,
    jumlahSoal: Number(payload.jumlahSoal) || 10,
    status: 'Aktif di Smartboard',
    smartboardKode: store.smartboard.connected ? store.smartboard.kode : 'Belum terhubung',
    skorSiswa: siswaKelas.map((s) => ({
      siswaId: s.id,
      nama: s.nama,
      benar: 0,
      skor: 0,
    })),
  };
  store.sesi.unshift(newSesi);
  store.notifikasi.unshift({
    id: uid('notif'),
    judul: 'Sesi game dimulai',
    deskripsi: `Template ${payload.template} ditampilkan ke smartboard.`,
    waktu: 'Baru saja',
    tipe: 'success',
  });
  saveStore(store);
  return newSesi;
}

// --- Kelas & Siswa ---
export function listKelas() {
  const store = loadStore();
  return store.kelas.map((k) => ({
    ...k,
    jumlahSiswa: store.siswa.filter((s) => s.kelasId === k.id).length,
  }));
}

export function createKelas(payload) {
  const store = loadStore();
  const baru = { id: uid('kelas'), ...payload };
  store.kelas.push(baru);
  saveStore(store);
  return baru;
}

export function updateKelas(id, payload) {
  const store = loadStore();
  const idx = store.kelas.findIndex((k) => k.id === id);
  if (idx === -1) throw new Error('Kelas tidak ditemukan');
  store.kelas[idx] = { ...store.kelas[idx], ...payload };
  saveStore(store);
  return store.kelas[idx];
}

export function deleteKelas(id) {
  const store = loadStore();
  store.kelas = store.kelas.filter((k) => k.id !== id);
  store.siswa = store.siswa.filter((s) => s.kelasId !== id);
  saveStore(store);
}

export function listSiswaByKelas(kelasId) {
  return loadStore().siswa.filter((s) => s.kelasId === kelasId);
}

export function createSiswa(payload) {
  const store = loadStore();
  const baru = { id: uid('siswa'), ...payload };
  store.siswa.push(baru);
  saveStore(store);
  return baru;
}

export function updateSiswa(id, payload) {
  const store = loadStore();
  const idx = store.siswa.findIndex((s) => s.id === id);
  if (idx === -1) throw new Error('Siswa tidak ditemukan');
  store.siswa[idx] = { ...store.siswa[idx], ...payload };
  saveStore(store);
  return store.siswa[idx];
}

export function deleteSiswa(id) {
  const store = loadStore();
  store.siswa = store.siswa.filter((s) => s.id !== id);
  saveStore(store);
}
