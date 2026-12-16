// Pemilik: Cahya. Mock database bersama untuk dashboard (Ardy) & smartboard (Audy).
// Satu sumber data supaya alurnya nyambung seperti nanti pakai backend:
//   guru buat sesi -> smartboard menampilkan -> siswa gabung -> main -> hasil masuk laporan.
// Disimpan di localStorage, jadi tab dashboard dan tab smartboard melihat data yang sama.
// Saat backend siap, file ini dibuang dan service memanggil REST/socket di docs/API.md.

import {
  INITIAL_BAB,
  INITIAL_KELAS,
  INITIAL_LATIHAN,
  INITIAL_MAPEL,
  INITIAL_NOTIFIKASI,
  INITIAL_PERCOBAAN_LATIHAN,
  INITIAL_SEKOLAH,
  INITIAL_SESI,
  INITIAL_SISWA,
  INITIAL_SOAL,
} from '../dashboard/mockData';
import { kodeAcak } from '../../utils/tim';

const KEY = 'dolan_mock_db_v1';
const SEKOLAH_KEY = 'dolan_mock_sekolah_v1';
const AUTH_STORAGE_KEY = 'dolan_guru_auth';
const EVENT = 'dolan:db-change';

export const SMARTBOARD_TERPUTUS = { id: null, nama: '', terhubung: false };

function activeDbKey() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    const guru = raw ? JSON.parse(raw) : null;
    if (guru?.id && guru.id !== 'guru-1') return `${KEY}_${guru.id}`;
  } catch {
    // abaikan
  }
  return KEY;
}

export function bacaSekolahDummy() {
  try {
    const raw = localStorage.getItem(SEKOLAH_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length) return parsed;
    }
  } catch {
    // abaikan
  }
  const awal = [...INITIAL_SEKOLAH];
  try {
    localStorage.setItem(SEKOLAH_KEY, JSON.stringify(awal));
  } catch {
    // abaikan
  }
  return awal;
}

export function tambahSekolahDummy(nama) {
  const bersih = String(nama || '').trim().replace(/\s+/g, ' ');
  if (bersih.length < 3) throw new Error('Nama sekolah minimal 3 huruf.');
  const daftar = bacaSekolahDummy();
  const ada = daftar.find((s) => s.nama.toLowerCase() === bersih.toLowerCase());
  if (ada) return ada;
  const baru = { id: uid('sekolah'), nama: bersih };
  daftar.push(baru);
  try {
    localStorage.setItem(SEKOLAH_KEY, JSON.stringify(daftar));
  } catch {
    // abaikan
  }
  return baru;
}

function seed(kosong = false) {
  const sekolah = bacaSekolahDummy();
  if (kosong) {
    return {
      versi: VERSI_DATA,
      sekolah,
      mapel: [],
      bab: [],
      kelas: [],
      siswa: [],
      soal: [],
      sesi: [],
      notifikasi: [
        {
          id: uid('notif'),
          judul: 'Selamat datang di DOLAN',
          deskripsi: 'Mulai dengan membuat kelas di menu Kelas & siswa dan menambah mapel di Bank soal.',
          tipe: 'soal_baru',
          createdAt: new Date().toISOString(),
        },
      ],
      latihan: [],
      percobaanLatihan: [],
      smartboard: SMARTBOARD_TERPUTUS,
    };
  }
  return {
    versi: VERSI_DATA,
    sekolah,
    mapel: INITIAL_MAPEL,
    bab: INITIAL_BAB,
    kelas: INITIAL_KELAS,
    siswa: INITIAL_SISWA,
    soal: INITIAL_SOAL,
    sesi: INITIAL_SESI,
    notifikasi: INITIAL_NOTIFIKASI,
    latihan: INITIAL_LATIHAN,
    percobaanLatihan: INITIAL_PERCOBAAN_LATIHAN,
    smartboard: SMARTBOARD_TERPUTUS,
  };
}

// Naikkan saat data contoh bertambah. Data lama di browser ditambahi tanpa menghapus isinya.
const VERSI_DATA = 7;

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
  // v3: latihan mandiri yang disusun guru
  db.latihan = db.latihan || [];
  db.percobaanLatihan = db.percobaanLatihan || [];
  tambah(db.latihan, INITIAL_LATIHAN);
  tambah(db.percobaanLatihan, INITIAL_PERCOBAAN_LATIHAN);
  // v4-v5: nomor bab dipisah dari nama ("Bab 2: Barisan" -> nomor 2, nama "Barisan")
  db.bab.forEach((b) => {
    const m = /^Bab\s+(\d+)\s*:\s*(.*)$/i.exec(b.nama || '');
    if (m) {
      b.nama = m[2];
      if (!b.nomor) b.nomor = Number(m[1]);
    }
    b.nomor = b.nomor || 0;
  });
  const mapelIds = [...new Set(db.bab.map((b) => b.mapelId))];
  mapelIds.forEach((mid) =>
    db.bab
      .filter((b) => b.mapelId === mid)
      .sort((a, b) => a.nomor - b.nomor)
      .forEach((b, i) => {
        b.nomor = i + 1;
      }),
  );
  // v6: daftar sekolah untuk profil guru
  db.sekolah = db.sekolah || [];
  tambah(db.sekolah, INITIAL_SEKOLAH);
  // v7: kode kelas, akun siswa (email, tim, waktu gabung) sesuai kontrak v0.8
  db.kelas.forEach((k) => {
    const contoh = INITIAL_KELAS.find((x) => x.id === k.id);
    if (!k.kodeKelas) k.kodeKelas = contoh?.kodeKelas || kodeAcak();
    delete k.jumlahSiswa;
  });
  db.siswa.forEach((s) => {
    const contoh = INITIAL_SISWA.find((x) => x.id === s.id);
    if (s.email === undefined) s.email = contoh?.email || `${s.id}@siswa.dolan.id`;
    if (s.tim === undefined) s.tim = contoh?.tim ?? null;
    if (s.bergabungAt === undefined) s.bergabungAt = s.kelasId ? contoh?.bergabungAt || new Date().toISOString() : null;
  });
  tambah(db.siswa, INITIAL_SISWA);
  db.versi = VERSI_DATA;
  tulisDb(db);
  return db;
}

export function bacaDb() {
  const dbKey = activeDbKey();
  try {
    const raw = localStorage.getItem(dbKey);
    if (raw) return migrasi(JSON.parse(raw));
  } catch {
    // data rusak / storage diblokir -> pakai seed
  }
  const awal = seed(dbKey !== KEY);
  tulisDb(awal);
  return awal;
}

export function tulisDb(db) {
  try {
    localStorage.setItem(activeDbKey(), JSON.stringify(db));
  } catch {
    // abaikan
  }
  // event `storage` hanya sampai ke tab lain, jadi tab ini diberi tahu lewat event sendiri
  kabariPerubahan();
}

/** Beri tahu pelanggan `langgananDb` bahwa data berubah (dipakai juga oleh mode API setelah POST/PUT/PATCH/DELETE). */
export function kabariPerubahan() {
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
    if (e.key === activeDbKey() || e.key === AUTH_STORAGE_KEY) cb();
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
