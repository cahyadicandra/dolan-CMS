// Pemilik: Ardy. Service layer Dashboard Guru (dummy store + localStorage).
// Bentuk data & nama field mengikuti docs/API.md v0.2.
import { bacaDb, soalSiapMain, tambahNotif, tulisDb, uid } from '../mock/db';
import { connectWithKode, putuskanSmartboard } from '../mock/pairingMock';
import { TEMPLATE_GAMES } from './mockData';
import { normalisasiDurasiSesi } from '../../utils/soal';

// Data diambil dari mock database bersama (services/mock/db.js) supaya sesi yang dibuat
// di sini langsung terlihat di smartboard. Nanti diganti panggilan API (docs/API.md).
const loadStore = bacaDb;
const saveStore = tulisDb;

export { langgananDb as subscribeData } from '../mock/db';

// --- Ringkasan & Referensi ---
export function getBerandaSummary() {
  const store = loadStore();
  const totalSoal = store.soal.length;
  const sudahDireview = store.soal.filter((s) => s.statusReview === 'direview').length;
  const soalHots = store.soal.filter((s) => ['C4', 'C5', 'C6'].includes(s.levelBloom)).length;

  return {
    // sama dengan GET /soal/stats
    stats: { total: totalSoal, direview: sudahDireview, hots: soalHots },
    templates: TEMPLATE_GAMES,
    notifikasi: store.notifikasi,
    smartboard: store.smartboard,
  };
}

export function getReferensiMateri() {
  const store = loadStore();
  return { mapel: store.mapel, bab: store.bab, kelas: store.kelas };
}

// --- Paket soal (mapel -> bab). Sama dengan GET /soal/paket ---
export function getPaketSoal() {
  const store = loadStore();
  return store.mapel.map((mapel) => ({
    mapel,
    paket: store.bab
      .filter((b) => b.mapelId === mapel.id)
      .map((bab) => {
        const soal = store.soal.filter((s) => s.babId === bab.id);
        const perTipe = { pilihan_ganda: 0, benar_salah: 0, pilihan_ganda_kompleks: 0 };
        soal.forEach((s) => {
          perTipe[s.tipeSoal] = (perTipe[s.tipeSoal] || 0) + 1;
        });
        return {
          bab,
          jumlahSoal: soal.length,
          direview: soal.filter((s) => s.statusReview === 'direview').length,
          perTipe,
        };
      }),
  }));
}

export function getBab(babId) {
  const store = loadStore();
  const bab = store.bab.find((b) => b.id === babId) || null;
  const mapel = bab ? store.mapel.find((m) => m.id === bab.mapelId) : null;
  return bab ? { bab, mapel } : null;
}

/** Tambah paket (bab) baru di satu mapel. Nanti: POST /mapel/:id/bab */
export function createBab(mapelId, nama) {
  const bersih = String(nama || '').trim();
  if (!bersih) throw new Error('Nama bab wajib diisi.');
  const store = loadStore();
  const nomor = store.bab.filter((b) => b.mapelId === mapelId).length + 1;
  const baru = { id: uid('bab'), mapelId, nama: `Bab ${nomor}: ${bersih}` };
  store.bab.push(baru);
  saveStore(store);
  return baru;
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
    if (filters.tipeSoal && item.tipeSoal !== filters.tipeSoal) return false;
    if (filters.statusReview && item.statusReview !== filters.statusReview) return false;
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
    statusReview: payload.statusReview || 'draft',
    createdAt: new Date().toISOString(),
  };
  store.soal.unshift(newSoal);
  store.notifikasi.unshift({
    id: uid('notif'),
    judul: 'Soal baru ditambahkan',
    deskripsi: newSoal.teks.slice(0, 60) + (newSoal.teks.length > 60 ? '...' : ''),
    createdAt: new Date().toISOString(),
    tipe: 'soal_baru',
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

// Kode pairing tampil di layar smartboard (6 karakter). Nanti: POST /smartboard/connect
export function connectSmartboard(kode) {
  const clean = (kode || '').trim().toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(clean)) {
    throw new Error('Kode pairing harus 6 karakter huruf atau angka.');
  }
  const { smartboard } = connectWithKode(clean);
  const store = loadStore();
  tambahNotif(store, {
    judul: 'Smartboard terhubung',
    deskripsi: `${smartboard.nama} terhubung lewat kode ${clean}.`,
    tipe: 'smartboard_terhubung',
  });
  saveStore(store);
  return store.smartboard;
}

export function disconnectSmartboard() {
  putuskanSmartboard();
  return loadStore().smartboard;
}

/** Jumlah soal siap main (sudah direview) di satu bab. */
export function hitungSoalSiap(babId) {
  return soalSiapMain(loadStore(), babId).length;
}

export function listSesi() {
  return loadStore().sesi;
}

// Body sama dengan POST /sesi: { kelasId, babId, jumlahSoal, template, mode, tampilkan }
export function createSesiGame(payload) {
  const store = loadStore();
  const bab = store.bab.find((b) => b.id === payload.babId);
  const jumlahSoal = Number(payload.jumlahSoal) || 0;

  // Validasi sama dengan POST /sesi (docs/API.md §3.8)
  const soalSiap = soalSiapMain(store, payload.babId);
  if (!bab) throw new Error('Pilih bab terlebih dahulu.');
  if (soalSiap.length === 0) {
    throw new Error('Belum ada soal yang sudah direview di bab ini. Tambah atau review soal dulu.');
  }
  if (jumlahSoal < 1) throw new Error('Jumlah soal minimal 1.');
  if (jumlahSoal > soalSiap.length) {
    throw new Error(`Soal siap main di bab ini hanya ${soalSiap.length}. Kurangi jumlah soal.`);
  }
  // null = ikuti durasi tiap soal, angka = durasi seragam untuk semua soal di sesi ini
  const durasiSoal = normalisasiDurasiSesi(payload.durasiSoal);

  const kodeDipakai = new Set(store.sesi.filter((s) => s.status !== 'selesai').map((s) => s.kodeRuang));
  let kodeRuang;
  do {
    kodeRuang = String(Math.floor(100000 + Math.random() * 900000));
  } while (kodeDipakai.has(kodeRuang));

  const tampil = Boolean(payload.tampilkan && store.smartboard.terhubung);
  const newSesi = {
    id: uid('sesi'),
    kelasId: payload.kelasId,
    mapelId: bab.mapelId,
    babId: payload.babId,
    template: payload.template,
    mode: payload.mode,
    jumlahSoal,
    durasiSoal,
    soalIds: soalSiap.slice(0, jumlahSoal).map((s) => s.id),
    kodeRuang,
    status: 'siap',
    smartboardId: tampil ? store.smartboard.id : null,
    tampilAt: tampil ? new Date().toISOString() : null,
    pemain: [],
    createdAt: new Date().toISOString(),
    selesaiAt: null,
    pemenang: null,
    peringkat: [],
  };
  store.sesi.unshift(newSesi);
  tambahNotif(store, {
    judul: 'Sesi game dibuat',
    deskripsi: tampil
      ? `Sesi dikirim ke ${store.smartboard.nama}. Kode ruang ${kodeRuang}.`
      : `Sesi siap dengan kode ruang ${kodeRuang}. Smartboard belum terhubung.`,
    tipe: 'sesi_dibuat',
  });
  saveStore(store);
  return newSesi;
}

/** Kirim ulang sesi yang masih "siap" ke smartboard. Nanti: POST /sesi/:id/tampilkan */
export function tampilkanSesi(sesiId) {
  const store = loadStore();
  if (!store.smartboard.terhubung) throw new Error('Hubungkan smartboard terlebih dahulu.');
  const sesi = store.sesi.find((s) => s.id === sesiId);
  if (!sesi || sesi.status === 'selesai') throw new Error('Sesi sudah selesai.');
  sesi.smartboardId = store.smartboard.id;
  sesi.tampilAt = new Date().toISOString();
  saveStore(store);
  return sesi;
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
