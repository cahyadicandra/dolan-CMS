// Bersama (Pembuat: Cahya). Maskot hewan Nusantara yang dipilih siswa saat gabung (aplikasi Android).
// `id` tetap & dipakai di API (POST /sesi/join { maskot }). Aplikasi Android boleh memakai gambarnya
// sendiri per id; di web ditampilkan sebagai emoji di dalam lingkaran warna petak.

const MASKOT = [
  { id: 'komodo', nama: 'Komodo', emoji: '🦎', warna: 'c' },
  { id: 'harimau', nama: 'Harimau', emoji: '🐯', warna: 'b' },
  { id: 'gajah', nama: 'Gajah', emoji: '🐘', warna: 'a' },
  { id: 'orangutan', nama: 'Orangutan', emoji: '🦧', warna: 'd' },
  { id: 'badak', nama: 'Badak', emoji: '🦏', warna: 'a' },
  { id: 'kakaktua', nama: 'Kakaktua', emoji: '🦜', warna: 'c' },
  { id: 'penyu', nama: 'Penyu', emoji: '🐢', warna: 'b' },
  { id: 'rusa', nama: 'Rusa', emoji: '🦌', warna: 'd' },
];

const PER_ID = Object.fromEntries(MASKOT.map((m) => [m.id, m]));

/** Maskot berdasarkan id. Siswa lama tanpa maskot dapat maskot tetap dari id-nya (tidak acak tiap render). */
export function ambilMaskot(id, cadanganDari = '') {
  if (id && PER_ID[id]) return PER_ID[id];
  let h = 0;
  for (const ch of String(cadanganDari)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return MASKOT[h % MASKOT.length];
}

/** Pilih maskot untuk siswa baru, usahakan belum dipakai siswa lain di sesi yang sama. */
export function pilihMaskotAcak(sudahDipakai = []) {
  const bebas = MASKOT.filter((m) => !sudahDipakai.includes(m.id));
  const daftar = bebas.length ? bebas : MASKOT;
  return daftar[Math.floor(Math.random() * daftar.length)].id;
}
