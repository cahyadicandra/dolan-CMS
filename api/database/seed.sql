USE dolan;

-- 1 guru contoh (password: guru123)
INSERT INTO guru (id, nama, email, password_hash, mapel, sekolah) VALUES
(1, 'Ardy Pratama, S.Pd.', 'ardy@dolan.sch.id', '$2a$10$dummyhashplaceholderforseedonly', 'Matematika', 'SMA Negeri 1 Nusantara');

-- 2 kelas
INSERT INTO kelas (id, guru_id, nama, tahun_ajaran, kode_gabung) VALUES
(1, 1, 'XI IPA 1', '2026/2027', 'KLS-1A1'),
(2, 1, 'XI IPA 2', '2026/2027', 'KLS-7Q2');

-- 20 siswa (10 per kelas)
INSERT INTO siswa (kelas_id, nama, nis, tim_default) VALUES
(1, 'Adi Nugroho', '20261001', 'A'),
(1, 'Bella Kusuma', '20261002', 'B'),
(1, 'Candra Wijaya', '20261003', 'C'),
(1, 'Dewi Lestari', '20261004', 'D'),
(1, 'Eko Prasetyo', '20261005', 'A'),
(1, 'Fitri Handayani', '20261006', 'B'),
(1, 'Gilang Ramadhan', '20261007', 'C'),
(1, 'Hana Pertiwi', '20261008', 'D'),
(1, 'Ivan Kurniawan', '20261009', 'A'),
(1, 'Jihan Aulia', '20261010', 'B'),
(2, 'Raka Pratama', '20261031', 'A'),
(2, 'Rara Anggraini', '20261040', 'A'),
(2, 'Bima Sakti', '20261041', 'B'),
(2, 'Citra Kirana', '20261042', 'B'),
(2, 'Dimas Anggara', '20261043', 'C'),
(2, 'Eka Putri', '20261044', 'C'),
(2, 'Fajar Hidayat', '20261045', 'D'),
(2, 'Gita Savitri', '20261046', 'D'),
(2, 'Hendra Gunawan', '20261047', 'A'),
(2, 'Intan Permata', '20261048', 'B');

-- 3 kuis
INSERT INTO kuis (id, guru_id, judul, mapel, bab, kelas_sasaran, status) VALUES
(1, 1, 'Barisan dan Deret Aritmatika', 'Matematika', 'Bab 2: Barisan dan Deret', 'XI IPA 2', 'siap'),
(2, 1, 'Eksponen dan Logaritma', 'Matematika', 'Bab 1: Eksponen', 'XI IPA 1', 'siap'),
(3, 1, 'Matriks Dasar', 'Matematika', 'Bab 3: Matriks', 'XI IPA 2', 'draf');
