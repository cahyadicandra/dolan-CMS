// Pemilik: Ardy. Data dummy untuk pengembangan UI (pedoman dosen: data dummy di data/dummy.js, bukan di JSX).
// Dipakai saat VITE_PAKAI_DUMMY=true lewat services/mock/db.js.
// Bentuk data mengikuti docs/API.md v0.2 supaya nanti tinggal diganti panggilan API.

export const INITIAL_SEKOLAH = [
  { id: 'sekolah-1', nama: 'SMA Negeri 1 Nusantara' },
  { id: 'sekolah-2', nama: 'SMA Negeri 2 Nusantara' },
  { id: 'sekolah-3', nama: 'SMK Negeri 1 Nusantara' },
];

export const INITIAL_MAPEL = [
  { id: 'mapel-1', nama: 'Matematika' },
  { id: 'mapel-2', nama: 'Fisika' },
  { id: 'mapel-3', nama: 'Informatika' },
];

export const INITIAL_BAB = [
  { id: 'bab-1', mapelId: 'mapel-1', nomor: 1, nama: 'Eksponen & Logaritma' },
  { id: 'bab-2', mapelId: 'mapel-1', nomor: 2, nama: 'Barisan dan Deret' },
  { id: 'bab-3', mapelId: 'mapel-2', nomor: 1, nama: 'Kinematika Gerak' },
  { id: 'bab-4', mapelId: 'mapel-3', nomor: 1, nama: 'Algoritma & Pemrograman' },
  { id: 'bab-5', mapelId: 'mapel-1', nomor: 3, nama: 'Fungsi' },
];

export const INITIAL_KELAS = [
  { id: 'kelas-1', nama: 'XI IPA 2', waliKelas: 'Ardy Pratama, S.Pd.', tahunAjaran: '2026/2027', kodeKelas: 'K7Q29D' },
  { id: 'kelas-2', nama: 'XI IPA 1', waliKelas: 'Siti Rahma, M.Pd.', tahunAjaran: '2026/2027', kodeKelas: 'M4TR8X' },
  { id: 'kelas-3', nama: 'X Merdeka 3', waliKelas: 'Budi Santoso, S.Pd.', tahunAjaran: '2026/2027', kodeKelas: 'B3NZ6H' },
];

export const INITIAL_SISWA = [
  { id: 'siswa-1', kelasId: 'kelas-1', nama: 'Alya Putri', email: 'alya@siswa.dolan.id', nis: '20240101', tim: 'A', bergabungAt: '2026-11-20T07:10:00.000Z' },
  { id: 'siswa-2', kelasId: 'kelas-1', nama: 'Bima Sakti', email: 'bima@siswa.dolan.id', nis: '20240102', tim: 'B', bergabungAt: '2026-11-21T07:11:00.000Z' },
  { id: 'siswa-3', kelasId: 'kelas-1', nama: 'Citra Lestari', email: 'citra@siswa.dolan.id', nis: '20240103', tim: 'A', bergabungAt: '2026-11-22T07:12:00.000Z' },
  { id: 'siswa-4', kelasId: 'kelas-1', nama: 'Dimas Anggara', email: 'dimas@siswa.dolan.id', nis: '20240104', tim: 'B', bergabungAt: '2026-11-23T07:13:00.000Z' },
  { id: 'siswa-5', kelasId: 'kelas-1', nama: 'Eka Wijaya', email: 'eka@siswa.dolan.id', nis: '20240105', tim: null, bergabungAt: '2026-11-24T07:14:00.000Z' },
  { id: 'siswa-6', kelasId: 'kelas-2', nama: 'Fajar Nugroho', email: 'fajar@siswa.dolan.id', nis: '20240201', tim: 'C', bergabungAt: '2026-11-25T07:15:00.000Z' },
  { id: 'siswa-7', kelasId: 'kelas-2', nama: 'Gita Savitri', email: 'gita@siswa.dolan.id', nis: '20240202', tim: 'D', bergabungAt: '2026-11-26T07:16:00.000Z' },
  { id: 'siswa-8', kelasId: 'kelas-2', nama: 'Hana Pertiwi', email: 'hana@siswa.dolan.id', nis: '20240203', tim: null, bergabungAt: '2026-11-27T07:17:00.000Z' },
  { id: 'siswa-9', kelasId: 'kelas-2', nama: 'Ivan Kurniawan', email: 'ivan@siswa.dolan.id', nis: '20240204', tim: null, bergabungAt: '2026-11-20T07:18:00.000Z' },
  { id: 'siswa-10', kelasId: 'kelas-3', nama: 'Joko Susilo', email: 'joko@siswa.dolan.id', nis: '20240301', tim: null, bergabungAt: '2026-11-21T07:19:00.000Z' },
  { id: 'siswa-11', kelasId: 'kelas-3', nama: 'Kirana Dewi', email: 'kirana@siswa.dolan.id', nis: '20240302', tim: null, bergabungAt: '2026-11-22T07:20:00.000Z' },
  { id: 'siswa-12', kelasId: 'kelas-3', nama: 'Luthfi Hakim', email: 'luthfi@siswa.dolan.id', nis: '20240303', tim: null, bergabungAt: '2026-11-23T07:21:00.000Z' },
  // akun tanpa kelas: belum memindai QR kelas
  { id: 'siswa-13', kelasId: null, nama: 'Maya Sari', email: 'maya@siswa.dolan.id', nis: null, tim: null, bergabungAt: null },
];

export const INITIAL_SOAL = [
  {
    id: 'soal-1',
    mapelId: 'mapel-1',
    babId: 'bab-2',
    tipeSoal: 'pilihan_ganda',
    levelBloom: 'C3',
    kesulitan: 'sedang',
    durasi: 30,
    statusReview: 'direview',
    teks: 'Jumlah 10 suku pertama deret 2 + 4 + 6 + ... adalah?',
    opsi: { A: '100', B: '110', C: '120', D: '90' },
    kunci: 'B',
    pembahasan: 'S10 = 10/2 × (2×2 + (10 - 1)×2) = 5 × 22 = 110.',
  },
  {
    id: 'soal-2',
    mapelId: 'mapel-1',
    babId: 'bab-2',
    tipeSoal: 'pilihan_ganda',
    levelBloom: 'C4',
    kesulitan: 'sulit',
    durasi: 45,
    statusReview: 'direview',
    teks: 'Suku ke-3 dan suku ke-7 barisan aritmatika berturut-turut adalah 11 dan 27. Suku ke-15 barisan tersebut adalah...',
    opsi: { A: '55', B: '59', C: '63', D: '67' },
    kunci: 'B',
    pembahasan: '4b = 27 - 11 = 16 → b = 4, a = 3. U15 = 3 + 14(4) = 59.',
  },
  {
    id: 'soal-3',
    mapelId: 'mapel-1',
    babId: 'bab-2',
    tipeSoal: 'pilihan_ganda',
    levelBloom: 'C2',
    kesulitan: 'mudah',
    durasi: 25,
    statusReview: 'direview',
    teks: 'Rasio dari barisan geometri 3, 9, 27, 81, ... adalah?',
    opsi: { A: '2', B: '3', C: '6', D: '9' },
    kunci: 'B',
    pembahasan: 'r = U2 / U1 = 9 / 3 = 3.',
  },
  {
    id: 'soal-4',
    mapelId: 'mapel-1',
    babId: 'bab-1',
    tipeSoal: 'pilihan_ganda',
    levelBloom: 'C5',
    kesulitan: 'sulit',
    durasi: 60,
    statusReview: 'draft',
    teks: 'Jika 2^x = 16 dan 3^(x-y) = 9, maka nilai dari x + y adalah...',
    opsi: { A: '4', B: '6', C: '8', D: '2' },
    kunci: 'B',
    pembahasan: 'x = 4, lalu x - y = 2 → y = 2. Jadi x + y = 6.',
  },
  {
    id: 'soal-5',
    mapelId: 'mapel-2',
    babId: 'bab-3',
    tipeSoal: 'pilihan_ganda',
    levelBloom: 'C4',
    kesulitan: 'sedang',
    durasi: 40,
    statusReview: 'direview',
    teks: 'Sebuah mobil bergerak dengan kecepatan awal 10 m/s dan percepatan 2 m/s². Jarak tempuh setelah 5 detik adalah...',
    opsi: { A: '50 m', B: '65 m', C: '75 m', D: '100 m' },
    kunci: 'C',
    pembahasan: 's = v0·t + 1/2·a·t² = 10(5) + 0.5(2)(25) = 50 + 25 = 75 m.',
  },
  {
    id: 'soal-6',
    mapelId: 'mapel-3',
    babId: 'bab-4',
    tipeSoal: 'pilihan_ganda',
    levelBloom: 'C4',
    kesulitan: 'sedang',
    durasi: 35,
    statusReview: 'draft',
    teks: 'Kompleksitas waktu dari algoritma binary search pada array terurut berukuran n adalah...',
    opsi: { A: 'O(n)', B: 'O(log n)', C: 'O(n²)', D: 'O(1)' },
    kunci: 'B',
    pembahasan: 'Binary search membagi ruang pencarian menjadi dua setiap langkah sehingga O(log n).',
  },
  // --- Tipe benar/salah: opsi tetap { A: 'Benar', B: 'Salah' } ---
  {
    id: 'soal-7',
    mapelId: 'mapel-1',
    babId: 'bab-2',
    tipeSoal: 'benar_salah',
    levelBloom: 'C2',
    kesulitan: 'mudah',
    durasi: 20,
    statusReview: 'direview',
    teks: 'Barisan 2, 5, 8, 11, ... adalah barisan aritmetika dengan beda 3.',
    opsi: { A: 'Benar', B: 'Salah' },
    kunci: 'A',
    pembahasan: 'Selisih tiap suku berurutan selalu 3, jadi barisan aritmetika dengan b = 3.',
  },
  // --- Tipe pilihan ganda kompleks: kunci berupa array ---
  {
    id: 'soal-8',
    mapelId: 'mapel-1',
    babId: 'bab-2',
    tipeSoal: 'pilihan_ganda_kompleks',
    levelBloom: 'C3',
    kesulitan: 'sedang',
    durasi: 40,
    statusReview: 'direview',
    teks: 'Manakah yang merupakan barisan geometri? (pilih semua yang benar)',
    opsi: { A: '2, 4, 8, 16', B: '1, 3, 5, 7', C: '81, 27, 9, 3', D: '5, 10, 15, 20' },
    kunci: ['A', 'C'],
    pembahasan: 'Barisan geometri punya rasio tetap: A (r = 2) dan C (r = 1/3). B dan D aritmetika.',
  },
  {
    id: 'soal-9',
    mapelId: 'mapel-2',
    babId: 'bab-3',
    tipeSoal: 'benar_salah',
    levelBloom: 'C2',
    kesulitan: 'mudah',
    durasi: 20,
    statusReview: 'direview',
    teks: 'Benda yang bergerak lurus beraturan memiliki percepatan nol.',
    opsi: { A: 'Benar', B: 'Salah' },
    kunci: 'A',
    pembahasan: 'Pada GLB kecepatan tetap, sehingga percepatannya nol.',
  },
];

export const TEMPLATE_GAMES = [
  {
    id: 'speed_clash',
    kode: 'SC',
    nama: 'Speed Clash',
    deskripsi: 'Siswa menjawab benar lebih cepat untuk poin lebih tinggi. Cocok untuk pemanasan.',
    level: 'C1–C3',
    jenis: 'individu',
    badge: 'Populer',
    warna: '#F59E0B',
  },
  {
    id: 'territory_grid',
    kode: 'TG',
    nama: 'Rebut Sawah',
    deskripsi: 'Tim merebut petak papan 5×5 di smartboard. Nilai sulit bernilai lebih tinggi.',
    level: 'C3–C5',
    jenis: 'tim',
    badge: 'Tim',
    warna: '#4F46E5',
  },
  {
    id: 'coin_wager',
    kode: 'CW',
    nama: 'Coin Wager',
    deskripsi: 'Siswa mempertaruhkan koin sesuai keyakinan sebelum menjawab soal.',
    level: 'C4–C6',
    jenis: 'metakognisi',
    badge: 'Menyusul',
    warna: '#10B981',
  },
];

// Field sesi: lihat SesiGame di docs/API.md. Tambahan untuk alur:
//   soalIds  = soal yang dipakai (diambil dari bank soal bab ini saat sesi dibuat)
//   pemain   = siswa yang sudah gabung lewat scan QR / kode ruang
//   tampilAt = kapan guru menekan "Tampilkan di smartboard"
export const INITIAL_SESI = [
  {
    id: 'sesi-3',
    createdAt: '2026-12-01T01:00:00.000Z',
    kelasId: 'kelas-1',
    mapelId: 'mapel-1',
    babId: 'bab-2',
    template: 'speed_clash',
    mode: 'latihan',
    jumlahSoal: 3,
    soalIds: ['soal-1', 'soal-2', 'soal-3'],
    kodeRuang: '482913',
    status: 'siap',
    smartboardId: null,
    tampilAt: null,
    pemain: [],
    selesaiAt: null,
    pemenang: null,
    peringkat: [],
  },
  {
    id: 'sesi-1',
    createdAt: '2026-11-28T02:15:00.000Z',
    kelasId: 'kelas-1',
    mapelId: 'mapel-1',
    babId: 'bab-2',
    template: 'speed_clash',
    mode: 'arena',
    jumlahSoal: 10,
    soalIds: ['soal-1', 'soal-2', 'soal-3'],
    kodeRuang: '715204',
    status: 'selesai',
    smartboardId: 2,
    tampilAt: '2026-11-28T02:16:00.000Z',
    pemain: [],
    selesaiAt: '2026-11-28T02:40:00.000Z',
    pemenang: { nama: 'Alya Putri', skor: 940 },
    peringkat: [
      { siswaId: 'siswa-1', nama: 'Alya Putri', benar: 9, skor: 940 },
      { siswaId: 'siswa-2', nama: 'Bima Sakti', benar: 8, skor: 860 },
      { siswaId: 'siswa-3', nama: 'Citra Lestari', benar: 8, skor: 810 },
      { siswaId: 'siswa-4', nama: 'Dimas Anggara', benar: 7, skor: 720 },
      { siswaId: 'siswa-5', nama: 'Eka Wijaya', benar: 6, skor: 630 },
    ],
  },
  {
    id: 'sesi-2',
    createdAt: '2026-11-30T06:00:00.000Z',
    kelasId: 'kelas-2',
    mapelId: 'mapel-2',
    babId: 'bab-3',
    template: 'territory_grid',
    mode: 'latihan',
    jumlahSoal: 8,
    soalIds: ['soal-5'],
    kodeRuang: '390871',
    status: 'selesai',
    smartboardId: 2,
    tampilAt: '2026-11-30T06:01:00.000Z',
    pemain: [],
    selesaiAt: '2026-11-30T06:35:00.000Z',
    pemenang: { nama: 'Fajar Nugroho', skor: 780 },
    peringkat: [
      { siswaId: 'siswa-6', nama: 'Fajar Nugroho', benar: 7, skor: 780 },
      { siswaId: 'siswa-7', nama: 'Gita Savitri', benar: 7, skor: 750 },
      { siswaId: 'siswa-8', nama: 'Hana Pertiwi', benar: 6, skor: 640 },
      { siswaId: 'siswa-9', nama: 'Ivan Kurniawan', benar: 5, skor: 510 },
    ],
  },
];

export const INITIAL_NOTIFIKASI = [
  {
    id: 'notif-1',
    judul: 'Soal siap direview',
    deskripsi: '2 soal baru belum dicek kunci & pembahasannya.',
    createdAt: '2026-12-01T01:50:00.000Z',
    tipe: 'soal_perlu_review',
  },
  {
    id: 'notif-2',
    judul: 'Smartboard terhubung',
    deskripsi: 'Ruang XI IPA 2 terhubung lewat kode pairing.',
    createdAt: '2026-12-01T01:00:00.000Z',
    tipe: 'smartboard_terhubung',
  },
  {
    id: 'notif-3',
    judul: 'Sesi selesai direkap',
    deskripsi: 'Laporan Speed Clash kelas XI IPA 2 sudah tersedia.',
    createdAt: '2026-11-30T03:00:00.000Z',
    tipe: 'sesi_selesai',
  },
];

// Latihan mandiri yang disusun guru (docs/API.md §2 Latihan). Siswa mengerjakan di aplikasi Android.
export const INITIAL_LATIHAN = [
  {
    id: 'latihan-1',
    judul: 'Latihan Barisan dan Deret',
    babId: 'bab-2',
    kelasIds: ['kelas-1', 'kelas-2'],
    soalIds: ['soal-3', 'soal-7', 'soal-1', 'soal-2'],
    izinkanPetunjuk: true,
    tenggat: null,
    status: 'terbit',
    createdAt: '2026-12-05T01:00:00.000Z',
    terbitAt: '2026-12-05T01:05:00.000Z',
  },
  {
    id: 'latihan-2',
    judul: 'Latihan Kinematika Gerak',
    babId: 'bab-3',
    kelasIds: ['kelas-1'],
    soalIds: ['soal-9', 'soal-5'],
    izinkanPetunjuk: false,
    tenggat: null,
    status: 'draft',
    createdAt: '2026-12-06T02:00:00.000Z',
    terbitAt: null,
  },
];

const j = (soalId, opsi, benar, keyakinan, pakaiPetunjuk = false) => ({ soalId, opsi, benar, keyakinan, pakaiPetunjuk });

// Hasil kiriman siswa dari HP (contoh). skor = % benar, poinBaru = poin soal yang baru benar periode ini.
export const INITIAL_PERCOBAAN_LATIHAN = [
  {
    id: 'pl-1', latihanId: 'latihan-1', siswaId: 'siswa-1', skor: 75, poinBaru: 35, createdAt: '2026-12-05T08:00:00.000Z',
    jawaban: [j('soal-3', 'B', true, 'yakin'), j('soal-7', 'A', true, 'yakin'), j('soal-1', 'B', true, 'cukup'), j('soal-2', 'C', false, 'yakin')],
  },
  {
    id: 'pl-2', latihanId: 'latihan-1', siswaId: 'siswa-1', skor: 100, poinBaru: 10, createdAt: '2026-12-06T08:00:00.000Z',
    jawaban: [j('soal-3', 'B', true, 'yakin'), j('soal-7', 'A', true, 'yakin'), j('soal-1', 'B', true, 'yakin'), j('soal-2', 'B', true, 'cukup', true)],
  },
  {
    id: 'pl-3', latihanId: 'latihan-1', siswaId: 'siswa-2', skor: 75, poinBaru: 45, createdAt: '2026-12-06T09:30:00.000Z',
    jawaban: [j('soal-3', 'B', true, 'cukup'), j('soal-7', 'B', false, 'yakin'), j('soal-1', 'B', true, 'ragu'), j('soal-2', 'B', true, 'ragu')],
  },
  {
    id: 'pl-4', latihanId: 'latihan-1', siswaId: 'siswa-3', skor: 50, poinBaru: 20, createdAt: '2026-12-07T10:15:00.000Z',
    jawaban: [j('soal-3', 'B', true, 'cukup'), j('soal-7', 'A', true, 'cukup'), j('soal-1', 'A', false, 'yakin'), j('soal-2', 'D', false, 'yakin')],
  },
  {
    id: 'pl-5', latihanId: 'latihan-1', siswaId: 'siswa-6', skor: 100, poinBaru: 55, createdAt: '2026-12-07T13:00:00.000Z',
    jawaban: [j('soal-3', 'B', true, 'yakin'), j('soal-7', 'A', true, 'yakin'), j('soal-1', 'B', true, 'cukup'), j('soal-2', 'B', true, 'ragu')],
  },
];
