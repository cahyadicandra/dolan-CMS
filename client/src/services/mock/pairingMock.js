// Pemilik: Cahya. Mock server pairing smartboard sesuai docs/API.md §3.3 (v0.2).
// Dipakai dashboard (Ardy) dan smartboard (Audy) sebelum backend jadi.
// Data disimpan di localStorage supaya dua tab (dashboard & smartboard) bisa saling terhubung.
// Nanti diganti: requestPairing -> POST /smartboard/pairing, connectWithKode -> POST /smartboard/connect,
// waitForPairing -> event socket `pairing:paired`.

import { SMARTBOARD_TERPUTUS, ubahDb } from './db';

const KEY = 'dolan_mock_pairing_v1';
const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const BERLAKU_MS = 60 * 1000;

const MOCK_GURU = { id: 1, nama: 'Bu Rina', email: 'rina@sekolah.sch.id', foto: null };
const MOCK_SMARTBOARD = { id: 2, nama: 'Ruang XI IPA 2', terhubung: true };

function read() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || null;
  } catch {
    return null;
  }
}

function write(value) {
  try {
    localStorage.setItem(KEY, JSON.stringify(value));
  } catch {
    // abaikan
  }
}

function buatKode() {
  let kode = '';
  for (let i = 0; i < 6; i += 1) kode += CHARS[Math.floor(Math.random() * CHARS.length)];
  return kode;
}

/**
 * Smartboard: minta kode. Sama dengan POST /smartboard/pairing.
 * Kode yang masih berlaku (>5 detik) dipakai ulang, kecuali { baru: true }.
 */
export function requestPairing({ baru = false } = {}) {
  const lama = read();
  if (!baru && lama && lama.status === 'pending' && new Date(lama.expiresAt).getTime() - Date.now() > 5000) {
    return { pairingId: lama.pairingId, kode: lama.kode, expiresAt: lama.expiresAt };
  }
  const data = {
    pairingId: `pr_${Math.random().toString(36).slice(2, 8)}`,
    kode: buatKode(),
    expiresAt: new Date(Date.now() + BERLAKU_MS).toISOString(),
    status: 'pending',
  };
  write(data);
  return { pairingId: data.pairingId, kode: data.kode, expiresAt: data.expiresAt };
}

function bacaGuruAktif() {
  try {
    const raw = localStorage.getItem('dolan_guru_auth');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.email) {
        return {
          id: parsed.id ?? 1,
          nama: parsed.nama || MOCK_GURU.nama,
          email: parsed.email,
          foto: parsed.foto ?? null,
          sekolah: parsed.sekolah ?? null,
        };
      }
    }
  } catch {
    // abaikan jika JSON tidak valid
  }
  return MOCK_GURU;
}

/** Guru (dashboard): masukkan kode yang tampil di smartboard. Sama dengan POST /smartboard/connect */
export function connectWithKode(rawKode) {
  const kode = String(rawKode || '').trim().toUpperCase();
  const data = read();
  const valid =
    data && data.status === 'pending' && data.kode === kode && new Date(data.expiresAt).getTime() > Date.now();
  if (!valid) {
    throw new Error('Kode tidak valid atau sudah kedaluwarsa');
  }
  let smartboard = MOCK_SMARTBOARD;
  ubahDb((db) => {
    const namaKelasAwal = db.kelas?.[0]?.nama;
    const nama = data.namaRuang || (namaKelasAwal ? `Ruang ${namaKelasAwal}` : 'Smartboard kelas');
    smartboard = { id: 2, nama, terhubung: true };
    db.smartboard = smartboard;
  });
  const guru = bacaGuruAktif();
  write({ ...data, status: 'paired', token: `mock-sb-token-${data.pairingId}`, smartboard, guru });
  return { smartboard };
}

/** Putuskan smartboard, dari dashboard maupun dari layar smartboard. Nanti: POST /smartboard/disconnect */
export function putuskanSmartboard() {
  ubahDb((db) => {
    db.smartboard = SMARTBOARD_TERPUTUS;
  });
}

/**
 * Smartboard: tunggu guru memasukkan kode. Sama dengan event socket `pairing:paired`.
 * onPaired dipanggil dengan { token, smartboard, guru }. Return fungsi untuk berhenti menunggu.
 */
export function waitForPairing(pairingId, onPaired) {
  let selesai = false;
  const cek = () => {
    if (selesai) return;
    const data = read();
    if (data && data.pairingId === pairingId && data.status === 'paired') {
      selesai = true;
      onPaired({
        token: data.token,
        smartboard: data.smartboard || MOCK_SMARTBOARD,
        guru: data.guru || MOCK_GURU,
      });
    }
  };
  const onStorage = (event) => {
    if (event.key === KEY) cek();
  };
  window.addEventListener('storage', onStorage);
  const timer = window.setInterval(cek, 1000);
  cek();
  return () => {
    selesai = true;
    window.removeEventListener('storage', onStorage);
    window.clearInterval(timer);
  };
}
