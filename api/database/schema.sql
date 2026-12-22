-- Schema DOLAN, sesuai kontrak docs/API.md v0.8.
-- Jalankan ulang file ini akan MENGHAPUS semua data (DROP TABLE), lalu impor seed.sql.
CREATE DATABASE IF NOT EXISTS dolan_cms CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE dolan_cms;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS notifikasi, poin_siswa, jawaban_latihan, percobaan_latihan, latihan_soal,
  latihan_kelas, latihan, petak_grid, jawaban_sesi,
  pemain_sesi, sesi_soal, sesi, soal, bab, mapel, siswa, kelas, pairing, smartboard, guru, sekolah,
  -- tabel lama (sebelum v0.8)
  kuis, opsi, peserta_sesi, petak_sawah, jawaban;
SET FOREIGN_KEY_CHECKS = 1;

-- ---------- Pengguna ----------

CREATE TABLE sekolah (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(150) NOT NULL
);

CREATE TABLE guru (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sekolah_id INT NULL,
  nama VARCHAR(120) NOT NULL,
  email VARCHAR(120) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  foto MEDIUMTEXT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (sekolah_id) REFERENCES sekolah(id) ON DELETE SET NULL
);

CREATE TABLE smartboard (
  id INT AUTO_INCREMENT PRIMARY KEY,
  guru_id INT NULL,
  nama VARCHAR(120) NOT NULL,
  terhubung BOOLEAN NOT NULL DEFAULT FALSE,
  terakhir_aktif DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (guru_id) REFERENCES guru(id) ON DELETE SET NULL
);

-- Kode pairing 6 karakter, berlaku 60 detik.
CREATE TABLE pairing (
  id VARCHAR(20) PRIMARY KEY,
  kode CHAR(6) NOT NULL,
  nama_ruang VARCHAR(120) NULL,
  expires_at DATETIME NOT NULL,
  smartboard_id INT NULL,
  INDEX idx_pairing_kode (kode),
  FOREIGN KEY (smartboard_id) REFERENCES smartboard(id) ON DELETE CASCADE
);

CREATE TABLE kelas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  guru_id INT NOT NULL,
  nama VARCHAR(60) NOT NULL,
  wali_kelas VARCHAR(120) NULL,
  tahun_ajaran VARCHAR(20) NULL, -- mis. '2026/2027' (ERD dosen)
  kode_kelas CHAR(6) NOT NULL UNIQUE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (guru_id) REFERENCES guru(id) ON DELETE CASCADE
);

-- Akun siswa dibuat sendiri dari aplikasi Android; kelas diisi lewat QR kelas.
CREATE TABLE siswa (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(120) NOT NULL,
  email VARCHAR(120) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  kelas_id INT NULL,
  tim ENUM('A', 'B', 'C', 'D') NULL,
  nis VARCHAR(30) NULL, -- diisi guru; dipakai masuk dengan kode kelas + NIS (pedoman dosen)
  bergabung_at DATETIME NULL,
  login_terakhir DATETIME NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (kelas_id) REFERENCES kelas(id) ON DELETE SET NULL
);

-- ---------- Bank soal ----------

-- mapel milik guru yang membuatnya (§3.5)
CREATE TABLE mapel (
  id INT AUTO_INCREMENT PRIMARY KEY,
  guru_id INT NULL,
  nama VARCHAR(100) NOT NULL,
  UNIQUE KEY uq_mapel_guru (guru_id, nama),
  FOREIGN KEY (guru_id) REFERENCES guru(id) ON DELETE CASCADE
);

CREATE TABLE bab (
  id INT AUTO_INCREMENT PRIMARY KEY,
  mapel_id INT NOT NULL,
  nomor INT NOT NULL,
  nama VARCHAR(150) NOT NULL,
  UNIQUE KEY uq_bab_nomor (mapel_id, nomor),
  FOREIGN KEY (mapel_id) REFERENCES mapel(id) ON DELETE CASCADE
);

-- opsi: {"A":"..","B":"..",...}; kunci: "B" atau ["A","C"] (pilihan_ganda_kompleks)
CREATE TABLE soal (
  id INT AUTO_INCREMENT PRIMARY KEY,
  guru_id INT NULL,
  mapel_id INT NOT NULL,
  bab_id INT NOT NULL,
  tipe_soal ENUM('pilihan_ganda', 'benar_salah', 'pilihan_ganda_kompleks') NOT NULL DEFAULT 'pilihan_ganda',
  level_bloom ENUM('C1', 'C2', 'C3', 'C4', 'C5', 'C6') NOT NULL DEFAULT 'C3',
  kesulitan ENUM('mudah', 'sedang', 'sulit') NOT NULL DEFAULT 'sedang',
  durasi INT NOT NULL DEFAULT 30,
  teks TEXT NOT NULL,
  opsi JSON NOT NULL,
  kunci JSON NOT NULL,
  pembahasan TEXT NULL,
  status_review ENUM('draft', 'direview') NOT NULL DEFAULT 'draft',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_soal_bab (bab_id, status_review),
  FOREIGN KEY (guru_id) REFERENCES guru(id) ON DELETE SET NULL,
  FOREIGN KEY (mapel_id) REFERENCES mapel(id) ON DELETE CASCADE,
  FOREIGN KEY (bab_id) REFERENCES bab(id) ON DELETE CASCADE
);

-- ---------- Sesi game ----------

CREATE TABLE sesi (
  id INT AUTO_INCREMENT PRIMARY KEY,
  guru_id INT NOT NULL,
  kelas_id INT NOT NULL,
  mapel_id INT NOT NULL,
  bab_id INT NOT NULL,
  nama VARCHAR(100) NULL, -- opsional; kosong = '<Template> · <Bab>' di tampilan
  template ENUM('speed_clash', 'territory_grid', 'coin_wager') NOT NULL DEFAULT 'speed_clash',
  mode ENUM('latihan', 'arena') NOT NULL DEFAULT 'latihan',
  jumlah_soal INT NOT NULL,
  durasi_soal INT NULL,
  kode_ruang CHAR(6) NOT NULL,
  status ENUM('siap', 'berjalan', 'selesai') NOT NULL DEFAULT 'siap',
  smartboard_id INT NULL,
  tampil_at DATETIME NULL,
  mulai_at DATETIME NULL,
  selesai_at DATETIME NULL,
  pemenang JSON NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  -- kode_ruang unik di antara sesi yang belum selesai: dijaga di kode (MySQL tidak punya partial index)
  INDEX idx_sesi_kode (kode_ruang, status),
  FOREIGN KEY (guru_id) REFERENCES guru(id) ON DELETE CASCADE,
  FOREIGN KEY (kelas_id) REFERENCES kelas(id) ON DELETE CASCADE,
  FOREIGN KEY (mapel_id) REFERENCES mapel(id),
  FOREIGN KEY (bab_id) REFERENCES bab(id),
  FOREIGN KEY (smartboard_id) REFERENCES smartboard(id) ON DELETE SET NULL
);

-- Soal yang dipilih server saat sesi dibuat, berurutan.
CREATE TABLE sesi_soal (
  sesi_id INT NOT NULL,
  urutan INT NOT NULL,
  soal_id INT NOT NULL,
  PRIMARY KEY (sesi_id, urutan),
  FOREIGN KEY (sesi_id) REFERENCES sesi(id) ON DELETE CASCADE,
  FOREIGN KEY (soal_id) REFERENCES soal(id) ON DELETE CASCADE
);

CREATE TABLE pemain_sesi (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sesi_id INT NOT NULL,
  siswa_id INT NOT NULL,
  maskot ENUM('komodo', 'harimau', 'gajah', 'orangutan', 'badak', 'kakaktua', 'penyu', 'rusa') NOT NULL,
  tim ENUM('A', 'B', 'C', 'D') NULL,
  tamu BOOLEAN NOT NULL DEFAULT FALSE,
  asal_kelas VARCHAR(60) NULL,
  asal_sekolah VARCHAR(150) NULL,
  skor INT NOT NULL DEFAULT 0,
  koin INT NULL,
  benar INT NOT NULL DEFAULT 0,
  joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_pemain (sesi_id, siswa_id),
  FOREIGN KEY (sesi_id) REFERENCES sesi(id) ON DELETE CASCADE,
  FOREIGN KEY (siswa_id) REFERENCES siswa(id) ON DELETE CASCADE
);

CREATE TABLE jawaban_sesi (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sesi_id INT NOT NULL,
  soal_id INT NOT NULL,
  siswa_id INT NOT NULL,
  opsi JSON NOT NULL,
  taruhan INT NULL,
  benar BOOLEAN NOT NULL DEFAULT FALSE,
  poin INT NOT NULL DEFAULT 0,
  waktu_ms INT NOT NULL DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_jawaban (sesi_id, soal_id, siswa_id),
  FOREIGN KEY (sesi_id) REFERENCES sesi(id) ON DELETE CASCADE,
  FOREIGN KEY (soal_id) REFERENCES soal(id) ON DELETE CASCADE,
  FOREIGN KEY (siswa_id) REFERENCES siswa(id) ON DELETE CASCADE
);

-- Papan Territory Grid 5x5 (idx 0-24, idx 12 = lumbung padi).
CREATE TABLE petak_grid (
  sesi_id INT NOT NULL,
  idx TINYINT NOT NULL,
  nilai INT NOT NULL DEFAULT 100,
  status ENUM('kosong', 'terkunci', 'dimiliki') NOT NULL DEFAULT 'kosong',
  tim_pemilik ENUM('A', 'B', 'C', 'D') NULL,
  PRIMARY KEY (sesi_id, idx),
  FOREIGN KEY (sesi_id) REFERENCES sesi(id) ON DELETE CASCADE
);

-- ---------- Latihan mandiri & poin ----------

-- Latihan disusun guru dari satu bab, lalu diterbitkan ke satu/lebih kelas.
CREATE TABLE latihan (
  id INT AUTO_INCREMENT PRIMARY KEY,
  guru_id INT NOT NULL,
  bab_id INT NOT NULL,
  judul VARCHAR(150) NOT NULL,
  izinkan_petunjuk BOOLEAN NOT NULL DEFAULT TRUE,
  tenggat DATETIME NULL,
  status ENUM('draft', 'terbit', 'ditutup') NOT NULL DEFAULT 'draft',
  terbit_at DATETIME NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (guru_id) REFERENCES guru(id) ON DELETE CASCADE,
  FOREIGN KEY (bab_id) REFERENCES bab(id) ON DELETE CASCADE
);

CREATE TABLE latihan_kelas (
  latihan_id INT NOT NULL,
  kelas_id INT NOT NULL,
  PRIMARY KEY (latihan_id, kelas_id),
  FOREIGN KEY (latihan_id) REFERENCES latihan(id) ON DELETE CASCADE,
  FOREIGN KEY (kelas_id) REFERENCES kelas(id) ON DELETE CASCADE
);

CREATE TABLE latihan_soal (
  latihan_id INT NOT NULL,
  urutan INT NOT NULL,
  soal_id INT NOT NULL,
  PRIMARY KEY (latihan_id, urutan),
  FOREIGN KEY (latihan_id) REFERENCES latihan(id) ON DELETE CASCADE,
  FOREIGN KEY (soal_id) REFERENCES soal(id) ON DELETE CASCADE
);

-- Satu kali siswa mengirim hasil latihan.
CREATE TABLE percobaan_latihan (
  id INT AUTO_INCREMENT PRIMARY KEY,
  latihan_id INT NOT NULL,
  siswa_id INT NOT NULL,
  skor INT NOT NULL DEFAULT 0,
  poin_baru INT NOT NULL DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_percobaan (latihan_id, siswa_id),
  FOREIGN KEY (latihan_id) REFERENCES latihan(id) ON DELETE CASCADE,
  FOREIGN KEY (siswa_id) REFERENCES siswa(id) ON DELETE CASCADE
);

CREATE TABLE jawaban_latihan (
  id INT AUTO_INCREMENT PRIMARY KEY,
  percobaan_id INT NOT NULL,
  soal_id INT NOT NULL,
  opsi JSON NULL,
  benar BOOLEAN NOT NULL DEFAULT FALSE,
  keyakinan ENUM('ragu', 'cukup', 'yakin') NULL,
  pakai_petunjuk BOOLEAN NOT NULL DEFAULT FALSE,
  detik INT NOT NULL DEFAULT 0,
  poin INT NOT NULL DEFAULT 0,
  FOREIGN KEY (percobaan_id) REFERENCES percobaan_latihan(id) ON DELETE CASCADE,
  FOREIGN KEY (soal_id) REFERENCES soal(id) ON DELETE CASCADE
);

-- Buku besar poin: sumber peringkat mingguan/bulanan (siswa & tim).
-- kelas_id & tim disalin saat poin didapat, supaya pindah kelas/tim tidak mengubah riwayat.
CREATE TABLE poin_siswa (
  id INT AUTO_INCREMENT PRIMARY KEY,
  siswa_id INT NOT NULL,
  kelas_id INT NULL,
  tim ENUM('A', 'B', 'C', 'D') NULL,
  sumber ENUM('game', 'latihan') NOT NULL,
  ref_id INT NOT NULL,
  soal_id INT NULL,
  poin INT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_poin_periode (kelas_id, created_at),
  INDEX idx_poin_siswa (siswa_id, created_at),
  FOREIGN KEY (siswa_id) REFERENCES siswa(id) ON DELETE CASCADE
);

-- ---------- Notifikasi guru ----------

CREATE TABLE notifikasi (
  id INT AUTO_INCREMENT PRIMARY KEY,
  guru_id INT NOT NULL,
  tipe ENUM('sesi_dibuat', 'sesi_selesai', 'soal_perlu_review', 'soal_baru', 'smartboard_terhubung', 'siswa_bergabung') NOT NULL,
  judul VARCHAR(150) NOT NULL,
  deskripsi VARCHAR(255) NULL,
  dibaca BOOLEAN NOT NULL DEFAULT FALSE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_notif_guru (guru_id, created_at),
  FOREIGN KEY (guru_id) REFERENCES guru(id) ON DELETE CASCADE
);
