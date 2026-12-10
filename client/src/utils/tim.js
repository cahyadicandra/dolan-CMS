// Tim tetap per kelas (docs/API.md "Tim"). Nama sungai Sumatera Selatan; nama & warna dari theme/tokens.js.
import { ID_TIM, TIM as TOKEN_TIM } from '../theme/tokens';

/** [{ id: 'A', nama: 'Tim Komering', warna: '#A5B4FC', teks: '#1E1B4B' }, ...] */
export const TIM = ID_TIM.map((id) => ({
  id,
  nama: `Tim ${TOKEN_TIM[id].nama}`,
  warna: TOKEN_TIM[id].bg,
  teks: TOKEN_TIM[id].fg,
}));

export const namaTim = (id) => TIM.find((t) => t.id === id)?.nama || 'Belum pilih tim';

/** Kode kelas & kode ruang: 6 karakter tanpa huruf/angka yang mirip (I, O, 0, 1). */
const ALFABET_KODE = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function kodeAcak(panjang = 6) {
  let kode = '';
  for (let i = 0; i < panjang; i++) kode += ALFABET_KODE[Math.floor(Math.random() * ALFABET_KODE.length)];
  return kode;
}

/** Isi QR kelas yang dipindai aplikasi siswa. */
export const QR_KELAS = (kodeKelas) => `DOLAN-KELAS:${kodeKelas}`;
