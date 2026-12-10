// Bersama (Pembuat: Cahya). Aturan tipe soal sesuai docs/API.md v0.4, dipakai dashboard & game.

export const TIPE_SOAL = [
  {
    value: 'pilihan_ganda',
    label: 'Pilihan ganda',
    singkat: 'PG',
    keterangan: '4 opsi, 1 jawaban benar',
  },
  {
    value: 'benar_salah',
    label: 'Benar / salah',
    singkat: 'B/S',
    keterangan: 'Pernyataan dinilai benar atau salah',
  },
  {
    value: 'pilihan_ganda_kompleks',
    label: 'Pilih lebih dari satu',
    singkat: 'PGK',
    keterangan: '4 opsi, minimal 2 jawaban benar',
  },
];

export const OPSI_BENAR_SALAH = { A: 'Benar', B: 'Salah' };
export const HURUF_OPSI = ['A', 'B', 'C', 'D'];

/** Bab ditampilkan "Bab 2: Barisan dan Deret" (kontrak menyimpan nomor & nama terpisah). */
export const labelBab = (bab) => (bab ? (bab.nomor ? `Bab ${bab.nomor}: ${bab.nama}` : bab.nama) : '-');

export const labelTipe = (tipe) => TIPE_SOAL.find((t) => t.value === tipe)?.label || tipe;
export const singkatanTipe = (tipe) => TIPE_SOAL.find((t) => t.value === tipe)?.singkat || tipe;

/** Huruf opsi yang dipakai tipe ini. */
export function hurufUntukTipe(tipe) {
  return tipe === 'benar_salah' ? ['A', 'B'] : HURUF_OPSI;
}

/** Kunci dalam bentuk array, apa pun tipenya. */
export function kunciSebagaiArray(kunci) {
  if (Array.isArray(kunci)) return kunci;
  return kunci ? [kunci] : [];
}

/** Teks kunci untuk ditampilkan, mis. "B", "A, C", atau "Benar". */
export function teksKunci(soal) {
  if (soal.tipeSoal === 'benar_salah') return OPSI_BENAR_SALAH[soal.kunci] || soal.kunci;
  return kunciSebagaiArray(soal.kunci).join(', ');
}

/** Benar jika pilihan sama persis dengan kunci (tanpa nilai sebagian). */
export function isJawabanBenar(kunci, pilihan) {
  const a = [...kunciSebagaiArray(kunci)].sort().join(',');
  const b = [...kunciSebagaiArray(pilihan)].sort().join(',');
  return a.length > 0 && a === b;
}

/**
 * Durasi per soal untuk satu sesi. null = ikuti durasi yang diisi di tiap soal (bank soal),
 * angka = semua soal di sesi itu memakai durasi yang sama (detik).
 */
export const PILIHAN_DURASI = [
  { value: null, label: 'Ikuti durasi tiap soal' },
  { value: 10, label: '10 detik' },
  { value: 15, label: '15 detik' },
  { value: 20, label: '20 detik' },
  { value: 30, label: '30 detik' },
  { value: 45, label: '45 detik' },
  { value: 60, label: '60 detik' },
  { value: 90, label: '90 detik' },
];

/** Normalisasi isian durasi sesi: null (ikuti soal) atau bilangan bulat 5–300. */
export function normalisasiDurasiSesi(nilai) {
  if (nilai === null || nilai === undefined || nilai === '' || nilai === 'soal') return null;
  const n = Math.round(Number(nilai));
  if (!Number.isFinite(n) || n < 5 || n > 300) throw new Error('Durasi per soal harus 5–300 detik.');
  return n;
}

/**
 * Poin Speed Clash (docs/API.md "Skor Speed Clash"):
 * benar ? 100 + round(100 × sisaWaktu / durasi) : 0  -> makin cepat benar, makin besar poinnya.
 */
export function poinKecepatan(benar, detikJawab, durasi) {
  if (!benar) return 0;
  const sisa = Math.max(0, durasi - detikJawab);
  return 100 + Math.round((100 * sisa) / durasi);
}

/** Validasi isian form soal. Mengembalikan pesan error atau '' kalau valid. */
export function validasiSoal(soal) {
  if (!soal.teks?.trim()) return 'Teks soal wajib diisi.';
  if (soal.tipeSoal === 'benar_salah') {
    return ['A', 'B'].includes(soal.kunci) ? '' : 'Pilih apakah pernyataan ini Benar atau Salah.';
  }
  const kosong = HURUF_OPSI.filter((h) => !soal.opsi?.[h]?.trim());
  if (kosong.length) return `Opsi ${kosong.join(', ')} belum diisi.`;
  if (soal.tipeSoal === 'pilihan_ganda_kompleks') {
    const k = kunciSebagaiArray(soal.kunci);
    return k.length >= 2 ? '' : 'Pilih minimal 2 jawaban benar untuk soal pilih lebih dari satu.';
  }
  return HURUF_OPSI.includes(soal.kunci) ? '' : 'Pilih satu kunci jawaban.';
}
