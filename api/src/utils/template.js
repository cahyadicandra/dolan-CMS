// Daftar template game (§3.7). Ditentukan sistem: tiap template punya layar game sendiri
// di smartboard & HP, jadi daftarnya ikut kode, bukan diisi guru.
export const TEMPLATE_GAME = [
  {
    id: 'speed_clash',
    kode: 'SC',
    nama: 'Speed Clash',
    deskripsi: 'Siswa menjawab benar lebih cepat untuk poin lebih tinggi. Cocok untuk pemanasan.',
    level: 'C1–C3',
    jenis: 'individu',
    badge: 'Populer',
  },
  {
    id: 'territory_grid',
    kode: 'TG',
    nama: 'Rebut Sawah',
    deskripsi: 'Tim merebut petak papan 5×5 di smartboard. Nilai sulit bernilai lebih tinggi.',
    level: 'C3–C5',
    jenis: 'tim',
    badge: 'Tim',
  },
  {
    id: 'coin_wager',
    kode: 'CW',
    nama: 'Coin Wager',
    deskripsi: 'Siswa mempertaruhkan koin sesuai keyakinan sebelum menjawab soal.',
    level: 'C4–C6',
    jenis: 'metakognisi',
    badge: 'Menyusul',
  },
];
