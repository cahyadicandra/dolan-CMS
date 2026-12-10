// Aturan latihan mandiri & peringkat (docs/API.md §5). Sama dengan client/src/utils/latihan.js
// dan aplikasi siswa, supaya angka di HP, dashboard, dan server selalu cocok.

/** Tipe soal yang bisa dipakai latihan (diperiksa di HP, satu jawaban per soal). */
export const TIPE_LATIHAN = ['pilihan_ganda', 'benar_salah'];
export const STATUS_LATIHAN = ['draft', 'terbit', 'ditutup'];
export const KEYAKINAN = ['ragu', 'cukup', 'yakin'];

const angkaLevel = (level) => Number(String(level || 'C3').slice(1)) || 3;

/** Poin satu soal benar: C1–C2 10, C3 15, C4–C6 20; pakai petunjuk = setengah (dibulatkan ke atas). */
export function poinSoalLatihan(levelBloom, pakaiPetunjuk) {
  const n = angkaLevel(levelBloom);
  const dasar = n <= 2 ? 10 : n === 3 ? 15 : 20;
  return pakaiPetunjuk ? Math.ceil(dasar / 2) : dasar;
}

/** Rata-rata level: < 2,2 mudah, < 3,2 sedang, selebihnya sulit. */
export function kesulitanLatihan(soalList) {
  if (!soalList.length) return 'sedang';
  const rata = soalList.reduce((t, s) => t + angkaLevel(s.levelBloom), 0) / soalList.length;
  if (rata < 2.2) return 'mudah';
  if (rata < 3.2) return 'sedang';
  return 'sulit';
}

export function levelRentang(soalList) {
  if (!soalList.length) return '-';
  const level = soalList.map((s) => angkaLevel(s.levelBloom));
  const min = Math.min(...level);
  const max = Math.max(...level);
  return min === max ? `C${min}` : `C${min}–C${max}`;
}

const sebagaiArray = (x) => (Array.isArray(x) ? x : x ? [x] : []);

/** Benar jika pilihan sama persis dengan kunci (tanpa nilai sebagian). */
export function jawabanBenar(kunci, pilihan) {
  const a = sebagaiArray(kunci).map(String).sort().join(',');
  const b = sebagaiArray(pilihan).map((h) => String(h).toUpperCase()).sort().join(',');
  return a.length > 0 && a === b;
}

// ---------- periode peringkat (minggu mulai Senin 00:00 WIB) ----------

const WIB_MS = 7 * 60 * 60 * 1000;

/** Awal periode yang memuat `waktu`, sebagai Date. periode = 'minggu' | 'bulan'. */
export function awalPeriode(periode, waktu = new Date()) {
  const wib = new Date(waktu.getTime() + WIB_MS); // jam dinding WIB dibaca lewat getUTC*
  let awal;
  if (periode === 'bulan') {
    awal = Date.UTC(wib.getUTCFullYear(), wib.getUTCMonth(), 1);
  } else {
    const hariKe = (wib.getUTCDay() + 6) % 7; // Senin = 0
    awal = Date.UTC(wib.getUTCFullYear(), wib.getUTCMonth(), wib.getUTCDate() - hariKe);
  }
  return new Date(awal - WIB_MS);
}

/** Awal periode sebelumnya (untuk `perubahan` peringkat). */
export function awalPeriodeSebelum(periode, waktu = new Date()) {
  const awal = awalPeriode(periode, waktu);
  return awalPeriode(periode, new Date(awal.getTime() - 1));
}
