// Pemilik: Cahya. Mock database bersama untuk dashboard (Ardy) & smartboard (Audy).
// Satu sumber data supaya alurnya nyambung seperti nanti pakai backend:
//   guru buat sesi -> smartboard menampilkan -> siswa gabung -> main -> hasil masuk laporan.
// Disimpan di localStorage, jadi tab dashboard dan tab smartboard melihat data yang sama.
// Saat backend siap, file ini dibuang dan service memanggil REST/socket di docs/API.md.

import {
  INITIAL_BAB,
  INITIAL_KELAS,
  INITIAL_MAPEL,
  INITIAL_NOTIFIKASI,
  INITIAL_SESI,
  INITIAL_SISWA,
  INITIAL_SOAL,
} from '../dashboard/mockData';

const KEY = 'dolan_mock_db_v1';
const EVENT = 'dolan:db-change';

export const SMARTBOARD_TERPUTUS = { id: null, nama: '', terhubung: false };

function seed() {
  return {
    versi: VERSI_DATA,
    mapel: INITIAL_MAPEL,
    bab: INITIAL_BAB,
    kelas: INITIAL_KELAS,
    siswa: INITIAL_SISWA,
    soal: INITIAL_SOAL,
    sesi: INITIAL_SESI,
    notifikasi: INITIAL_NOTIFIKASI,
    smartboard: SMARTBOARD_TERPUTUS,
  };
}

// Naikkan saat data contoh bertambah. Data lama di browser ditambahi tanpa menghapus isinya.
const VERSI_DATA = 2;

function migrasi(db) {
  if ((db.versi || 1) >= VERSI_DATA) return db;
  // v2: tipe soal benar_salah & pilihan_ganda_kompleks + bab baru
  const tambah = (daftar, contoh) => {
    const ada = new Set(daftar.map((x) => x.id));
    contoh.forEach((x) => {
      if (!ada.has(x.id)) daftar.push(x);
    });
  };
  tambah(db.bab, INITIAL_BAB);
  tambah(db.soal, INITIAL_SOAL);
  db.versi = VERSI_DATA;
  tulisDb(db);
  return db;
}

export function bacaDb() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return migrasi(JSON.parse(raw));
  } catch {
    // data rusak / storage diblokir -> pakai seed
  }
  const awal = seed();
  tulisDb(awal);
  return awal;
}

export function tulisDb(db) {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    // abaikan
  }
  // event `storage` hanya sampai ke tab lain, jadi tab ini diberi tahu lewat event sendiri
  window.dispatchEvent(new Event(EVENT));
}

/** Baca, ubah lewat fn(db), lalu simpan. Mengembalikan hasil fn. */
export function ubahDb(fn) {
  const db = bacaDb();
  const hasil = fn(db);
  tulisDb(db);
  return hasil;
}

/** Panggil cb setiap data berubah (dari tab ini atau tab lain). Mengembalikan fungsi berhenti. */
export function langgananDb(cb) {
  const onStorage = (e) => {
    if (e.key === KEY) cb();
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(EVENT, cb);
  };
}

export function uid(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

/** Soal yang boleh dipakai di sesi: sesuai bab dan sudah direview. */
export function soalSiapMain(db, babId) {
  return db.soal.filter((s) => s.babId === babId && s.statusReview === 'direview');
}

export function tambahNotif(db, { judul, deskripsi, tipe }) {
  db.notifikasi.unshift({
    id: uid('notif'),
    judul,
    deskripsi,
    tipe,
    createdAt: new Date().toISOString(),
  });
}
