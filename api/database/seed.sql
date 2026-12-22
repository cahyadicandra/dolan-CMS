-- Data awal DOLAN (sama dengan data mock di client/src/services/dashboard/mockData.js).
-- Akun uji:  guru  ardy@dolan.sch.id / guru123
--            siswa <nama>@siswa.dolan.id / siswa123  (mis. alya@siswa.dolan.id)
USE dolan_cms;

INSERT INTO sekolah (id, nama) VALUES
(1, 'SMA Negeri 1 Nusantara'),
(2, 'SMA Negeri 2 Nusantara'),
(3, 'SMK Negeri 1 Nusantara');

INSERT INTO guru (id, sekolah_id, nama, email, password_hash) VALUES
(1, 1, 'Ardy Pratama, S.Pd.', 'ardy@dolan.sch.id', '$2a$10$GxHjMmPg/dsJs1yzAGbyK.RHcoFccBnt4RYiHcKeMTLqOb9ui32OS');

INSERT INTO kelas (id, guru_id, nama, wali_kelas, tahun_ajaran, kode_kelas) VALUES
(1, 1, 'XI IPA 2', 'Ardy Pratama, S.Pd.', '2026/2027', 'K7Q29D'),
(2, 1, 'XI IPA 1', 'Siti Rahma, M.Pd.', '2026/2027', 'M4TR8X'),
(3, 1, 'X Merdeka 3', 'Budi Santoso, S.Pd.', '2026/2027', 'B3NZ6H');

-- 20 siswa (pedoman dosen). Semua punya NIS, jadi bisa masuk dengan kode kelas + NIS atau email + kata sandi.
INSERT INTO siswa (id, nama, email, password_hash, kelas_id, tim, nis, bergabung_at) VALUES
(1,  'Alya Putri',     'alya@siswa.dolan.id',   '$2a$10$L0SXUgt8lrJ9fvSuZTbPw.9ZQtHfKk81Hc3wvaP9CR/9fdAEwxHsa', 1, 'A', '20240101', NOW()),
(2,  'Bima Sakti',     'bima@siswa.dolan.id',   '$2a$10$L0SXUgt8lrJ9fvSuZTbPw.9ZQtHfKk81Hc3wvaP9CR/9fdAEwxHsa', 1, 'B', '20240102', NOW()),
(3,  'Citra Lestari',  'citra@siswa.dolan.id',  '$2a$10$L0SXUgt8lrJ9fvSuZTbPw.9ZQtHfKk81Hc3wvaP9CR/9fdAEwxHsa', 1, 'A', '20240103', NOW()),
(4,  'Dimas Anggara',  'dimas@siswa.dolan.id',  '$2a$10$L0SXUgt8lrJ9fvSuZTbPw.9ZQtHfKk81Hc3wvaP9CR/9fdAEwxHsa', 1, 'B', '20240104', NOW()),
(5,  'Eka Wijaya',     'eka@siswa.dolan.id',    '$2a$10$L0SXUgt8lrJ9fvSuZTbPw.9ZQtHfKk81Hc3wvaP9CR/9fdAEwxHsa', 1, NULL, '20240105', NOW()),
(6,  'Fajar Nugroho',  'fajar@siswa.dolan.id',  '$2a$10$L0SXUgt8lrJ9fvSuZTbPw.9ZQtHfKk81Hc3wvaP9CR/9fdAEwxHsa', 2, 'C', '20240201', NOW()),
(7,  'Gita Savitri',   'gita@siswa.dolan.id',   '$2a$10$L0SXUgt8lrJ9fvSuZTbPw.9ZQtHfKk81Hc3wvaP9CR/9fdAEwxHsa', 2, 'D', '20240202', NOW()),
(8,  'Hana Pertiwi',   'hana@siswa.dolan.id',   '$2a$10$L0SXUgt8lrJ9fvSuZTbPw.9ZQtHfKk81Hc3wvaP9CR/9fdAEwxHsa', 2, NULL, '20240203', NOW()),
(9,  'Ivan Kurniawan', 'ivan@siswa.dolan.id',   '$2a$10$L0SXUgt8lrJ9fvSuZTbPw.9ZQtHfKk81Hc3wvaP9CR/9fdAEwxHsa', 2, NULL, '20240204', NOW()),
(10, 'Joko Susilo',    'joko@siswa.dolan.id',   '$2a$10$L0SXUgt8lrJ9fvSuZTbPw.9ZQtHfKk81Hc3wvaP9CR/9fdAEwxHsa', 3, NULL, '20240301', NOW()),
(11, 'Kirana Dewi',    'kirana@siswa.dolan.id', '$2a$10$L0SXUgt8lrJ9fvSuZTbPw.9ZQtHfKk81Hc3wvaP9CR/9fdAEwxHsa', 3, NULL, '20240302', NOW()),
(12, 'Luthfi Hakim',   'luthfi@siswa.dolan.id', '$2a$10$L0SXUgt8lrJ9fvSuZTbPw.9ZQtHfKk81Hc3wvaP9CR/9fdAEwxHsa', 3, NULL, '20240303', NOW()),
(14, 'Nadia Safitri', 'nadia@siswa.dolan.id', '$2a$10$L0SXUgt8lrJ9fvSuZTbPw.9ZQtHfKk81Hc3wvaP9CR/9fdAEwxHsa', 2, NULL, '20240205', NOW()),
(15, 'Oki Pratama', 'oki@siswa.dolan.id', '$2a$10$L0SXUgt8lrJ9fvSuZTbPw.9ZQtHfKk81Hc3wvaP9CR/9fdAEwxHsa', 2, NULL, '20240206', NOW()),
(16, 'Putra Ramadhan', 'putra@siswa.dolan.id', '$2a$10$L0SXUgt8lrJ9fvSuZTbPw.9ZQtHfKk81Hc3wvaP9CR/9fdAEwxHsa', 2, NULL, '20240207', NOW()),
(17, 'Qori Aulia', 'qori@siswa.dolan.id', '$2a$10$L0SXUgt8lrJ9fvSuZTbPw.9ZQtHfKk81Hc3wvaP9CR/9fdAEwxHsa', 3, NULL, '20240304', NOW()),
(18, 'Rizky Maulana', 'rizky@siswa.dolan.id', '$2a$10$L0SXUgt8lrJ9fvSuZTbPw.9ZQtHfKk81Hc3wvaP9CR/9fdAEwxHsa', 3, NULL, '20240305', NOW()),
(19, 'Salsa Bila', 'salsa@siswa.dolan.id', '$2a$10$L0SXUgt8lrJ9fvSuZTbPw.9ZQtHfKk81Hc3wvaP9CR/9fdAEwxHsa', 3, NULL, '20240306', NOW()),
(20, 'Tegar Wibowo', 'tegar@siswa.dolan.id', '$2a$10$L0SXUgt8lrJ9fvSuZTbPw.9ZQtHfKk81Hc3wvaP9CR/9fdAEwxHsa', 3, NULL, '20240307', NOW()),
-- akun tanpa kelas (untuk uji scan QR kelas & ikut sesi sebagai tamu)
(13, 'Maya Sari',      'maya@siswa.dolan.id',   '$2a$10$L0SXUgt8lrJ9fvSuZTbPw.9ZQtHfKk81Hc3wvaP9CR/9fdAEwxHsa', NULL, NULL, NULL, NULL);

INSERT INTO mapel (id, guru_id, nama) VALUES
(1, 1, 'Matematika'),
(2, 1, 'Fisika'),
(3, 1, 'Informatika');

INSERT INTO bab (id, mapel_id, nomor, nama) VALUES
(1, 1, 1, 'Eksponen & Logaritma'),
(2, 1, 2, 'Barisan dan Deret'),
(3, 2, 1, 'Kinematika Gerak'),
(4, 3, 1, 'Algoritma & Pemrograman'),
(5, 1, 3, 'Fungsi');

INSERT INTO soal (id, guru_id, mapel_id, bab_id, tipe_soal, level_bloom, kesulitan, durasi, status_review, teks, opsi, kunci, pembahasan) VALUES
(1, 1, 1, 2, 'pilihan_ganda', 'C3', 'sedang', 30, 'direview',
  'Jumlah 10 suku pertama deret 2 + 4 + 6 + ... adalah?',
  '{"A":"100","B":"110","C":"120","D":"90"}', '"B"',
  'S10 = 10/2 × (2×2 + (10 - 1)×2) = 5 × 22 = 110.'),
(2, 1, 1, 2, 'pilihan_ganda', 'C4', 'sulit', 45, 'direview',
  'Suku ke-3 dan suku ke-7 barisan aritmatika berturut-turut adalah 11 dan 27. Suku ke-15 barisan tersebut adalah...',
  '{"A":"55","B":"59","C":"63","D":"67"}', '"B"',
  '4b = 27 - 11 = 16 → b = 4, a = 3. U15 = 3 + 14(4) = 59.'),
(3, 1, 1, 2, 'pilihan_ganda', 'C2', 'mudah', 25, 'direview',
  'Rasio dari barisan geometri 3, 9, 27, 81, ... adalah?',
  '{"A":"2","B":"3","C":"6","D":"9"}', '"B"',
  'r = U2 / U1 = 9 / 3 = 3.'),
(4, 1, 1, 1, 'pilihan_ganda', 'C5', 'sulit', 60, 'draft',
  'Jika 2^x = 16 dan 3^(x-y) = 9, maka nilai dari x + y adalah...',
  '{"A":"4","B":"6","C":"8","D":"2"}', '"B"',
  'x = 4, lalu x - y = 2 → y = 2. Jadi x + y = 6.'),
(5, 1, 2, 3, 'pilihan_ganda', 'C4', 'sedang', 40, 'direview',
  'Sebuah mobil bergerak dengan kecepatan awal 10 m/s dan percepatan 2 m/s². Jarak tempuh setelah 5 detik adalah...',
  '{"A":"50 m","B":"65 m","C":"75 m","D":"100 m"}', '"C"',
  's = v0·t + 1/2·a·t² = 10(5) + 0.5(2)(25) = 50 + 25 = 75 m.'),
(6, 1, 3, 4, 'pilihan_ganda', 'C4', 'sedang', 35, 'draft',
  'Kompleksitas waktu dari algoritma binary search pada array terurut berukuran n adalah...',
  '{"A":"O(n)","B":"O(log n)","C":"O(n²)","D":"O(1)"}', '"B"',
  'Binary search membagi ruang pencarian menjadi dua setiap langkah sehingga O(log n).'),
(7, 1, 1, 2, 'benar_salah', 'C2', 'mudah', 20, 'direview',
  'Barisan 2, 5, 8, 11, ... adalah barisan aritmetika dengan beda 3.',
  '{"A":"Benar","B":"Salah"}', '"A"',
  'Selisih tiap suku berurutan selalu 3, jadi barisan aritmetika dengan b = 3.'),
(8, 1, 1, 2, 'pilihan_ganda_kompleks', 'C3', 'sedang', 40, 'direview',
  'Manakah yang merupakan barisan geometri? (pilih semua yang benar)',
  '{"A":"2, 4, 8, 16","B":"1, 3, 5, 7","C":"81, 27, 9, 3","D":"5, 10, 15, 20"}', '["A","C"]',
  'Barisan geometri punya rasio tetap: A (r = 2) dan C (r = 1/3). B dan D aritmetika.'),
(9, 1, 2, 3, 'benar_salah', 'C2', 'mudah', 20, 'direview',
  'Benda yang bergerak lurus beraturan memiliki percepatan nol.',
  '{"A":"Benar","B":"Salah"}', '"A"',
  'Pada GLB kecepatan tetap, sehingga percepatannya nol.'),
(10, 1, 3, 4, 'pilihan_ganda', 'C2', 'mudah', 30, 'direview',
  'Urutan langkah yang logis dan terbatas untuk menyelesaikan masalah disebut?',
  '{"A":"Program","B":"Algoritma","C":"Variabel","D":"Kompiler"}', '"B"',
  'Algoritma adalah urutan langkah logis dan terbatas; program adalah algoritma yang ditulis dalam bahasa pemrograman.'),
(11, 1, 3, 4, 'benar_salah', 'C1', 'mudah', 20, 'direview',
  'Flowchart memakai simbol belah ketupat untuk percabangan (keputusan).',
  '{"A":"Benar","B":"Salah"}', '"A"',
  'Simbol belah ketupat (decision) dipakai untuk percabangan ya/tidak.'),
(12, 1, 3, 4, 'pilihan_ganda', 'C3', 'sedang', 40, 'direview',
  'Jika x = 3, berapa nilai x setelah perintah x = x * 2 + 1 dijalankan?',
  '{"A":"6","B":"7","C":"8","D":"9"}', '"B"',
  'x * 2 + 1 = 3 * 2 + 1 = 7, lalu hasilnya disimpan lagi ke x.');

-- Latihan mandiri contoh: satu sudah terbit (muncul di HP siswa XI IPA 2), satu masih draft.
INSERT INTO latihan (id, guru_id, bab_id, judul, izinkan_petunjuk, status, terbit_at) VALUES
(1, 1, 2, 'Latihan Barisan dan Deret', TRUE, 'terbit', NOW()),
(2, 1, 3, 'Latihan Kinematika Gerak', FALSE, 'draft', NULL);
INSERT INTO latihan_kelas (latihan_id, kelas_id) VALUES (1, 1), (1, 2), (2, 1);
INSERT INTO latihan_soal (latihan_id, urutan, soal_id) VALUES
(1, 1, 3), (1, 2, 7), (1, 3, 1), (1, 4, 2),
(2, 1, 9), (2, 2, 5);

INSERT INTO notifikasi (guru_id, tipe, judul, deskripsi) VALUES
(1, 'soal_perlu_review', '2 soal menunggu review', 'Eksponen & Logaritma, Algoritma & Pemrograman');
