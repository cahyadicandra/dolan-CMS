import { randomInt } from 'crypto';

// Tanpa karakter yang mirip (0/O, 1/I/L) — sama dengan kode pairing & kode kelas di kontrak.
export const ALFABET_KODE = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function kodeHuruf(panjang = 6) {
  let kode = '';
  for (let i = 0; i < panjang; i += 1) kode += ALFABET_KODE[randomInt(ALFABET_KODE.length)];
  return kode;
}

export function kodeAngka(panjang = 6) {
  let kode = '';
  for (let i = 0; i < panjang; i += 1) kode += randomInt(10);
  return kode;
}

/** Bangkitkan kode sampai `sudahDipakai(kode)` bernilai false. */
export async function kodeUnik(bangkitkan, sudahDipakai) {
  for (let i = 0; i < 20; i += 1) {
    const kode = bangkitkan();
    if (!(await sudahDipakai(kode))) return kode;
  }
  throw new Error('Gagal membuat kode unik');
}

/** Terima kode mentah atau isi QR (`DOLAN-KELAS:K7Q29D`) → `K7Q29D`. */
export function bersihkanKode(nilai, awalan) {
  let kode = String(nilai || '').trim().toUpperCase();
  if (awalan && kode.startsWith(awalan)) kode = kode.slice(awalan.length);
  return kode.replace(/[\s-]/g, '');
}
