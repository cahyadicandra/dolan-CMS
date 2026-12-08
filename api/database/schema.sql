CREATE DATABASE IF NOT EXISTS dolan CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE dolan;

CREATE TABLE IF NOT EXISTS guru (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(120) NOT NULL,
  email VARCHAR(120) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  mapel VARCHAR(100),
  sekolah VARCHAR(150),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS kelas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  guru_id INT NOT NULL,
  nama VARCHAR(60) NOT NULL,
  tahun_ajaran VARCHAR(20),
  kode_gabung VARCHAR(20) NOT NULL UNIQUE,
  FOREIGN KEY (guru_id) REFERENCES guru(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS siswa (
  id INT AUTO_INCREMENT PRIMARY KEY,
  kelas_id INT NOT NULL,
  nama VARCHAR(120) NOT NULL,
  nis VARCHAR(30) NOT NULL,
  tim_default CHAR(1) DEFAULT 'A',
  login_terakhir DATETIME NULL,
  FOREIGN KEY (kelas_id) REFERENCES kelas(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS kuis (
  id INT AUTO_INCREMENT PRIMARY KEY,
  guru_id INT NOT NULL,
  judul VARCHAR(160) NOT NULL,
  mapel VARCHAR(100),
  bab VARCHAR(120),
  kelas_sasaran VARCHAR(60),
  status ENUM('draf', 'siap') DEFAULT 'draf',
  FOREIGN KEY (guru_id) REFERENCES guru(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS soal (
  id INT AUTO_INCREMENT PRIMARY KEY,
  kuis_id INT NOT NULL,
  tipe ENUM('pilihan_ganda', 'benar_salah', 'isian') DEFAULT 'pilihan_ganda',
  teks TEXT NOT NULL,
  bloom ENUM('C1', 'C2', 'C3', 'C4', 'C5', 'C6') DEFAULT 'C3',
  kesulitan ENUM('mudah', 'sedang', 'sulit') DEFAULT 'sedang',
  durasi_detik INT DEFAULT 30,
  pembahasan TEXT,
  FOREIGN KEY (kuis_id) REFERENCES kuis(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS opsi (
  id INT AUTO_INCREMENT PRIMARY KEY,
  soal_id INT NOT NULL,
  huruf CHAR(1) NOT NULL,
  teks VARCHAR(255) NOT NULL,
  is_kunci BOOLEAN DEFAULT FALSE,
  FOREIGN KEY (soal_id) REFERENCES soal(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS sesi (
  id INT AUTO_INCREMENT PRIMARY KEY,
  guru_id INT NOT NULL,
  kuis_id INT NOT NULL,
  kelas_id INT NOT NULL,
  nama VARCHAR(120),
  template ENUM('speed_clash', 'rebut_sawah') DEFAULT 'speed_clash',
  mode ENUM('latihan', 'arena') DEFAULT 'latihan',
  kode_room CHAR(6) NOT NULL UNIQUE,
  status ENUM('draf', 'terjadwal', 'berlangsung', 'selesai') DEFAULT 'draf',
  jadwal DATETIME NULL,
  mulai_at DATETIME NULL,
  selesai_at DATETIME NULL,
  FOREIGN KEY (guru_id) REFERENCES guru(id) ON DELETE CASCADE,
  FOREIGN KEY (kuis_id) REFERENCES kuis(id) ON DELETE CASCADE,
  FOREIGN KEY (kelas_id) REFERENCES kelas(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS peserta_sesi (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sesi_id INT NOT NULL,
  siswa_id INT NOT NULL,
  tim CHAR(1) DEFAULT 'A',
  poin INT DEFAULT 0,
  tereliminasi BOOLEAN DEFAULT FALSE,
  FOREIGN KEY (sesi_id) REFERENCES sesi(id) ON DELETE CASCADE,
  FOREIGN KEY (siswa_id) REFERENCES siswa(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS petak_sawah (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sesi_id INT NOT NULL,
  baris TINYINT NOT NULL,
  kolom TINYINT NOT NULL,
  nilai INT DEFAULT 100,
  tim_pemilik CHAR(1) NULL,
  FOREIGN KEY (sesi_id) REFERENCES sesi(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS latihan (
  id INT AUTO_INCREMENT PRIMARY KEY,
  siswa_id INT NOT NULL,
  kuis_id INT NOT NULL,
  skor INT DEFAULT 0,
  mulai_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  selesai_at DATETIME NULL,
  FOREIGN KEY (siswa_id) REFERENCES siswa(id) ON DELETE CASCADE,
  FOREIGN KEY (kuis_id) REFERENCES kuis(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS jawaban (
  id INT AUTO_INCREMENT PRIMARY KEY,
  siswa_id INT NOT NULL,
  soal_id INT NOT NULL,
  opsi_id INT NULL,
  sesi_id INT NULL,
  latihan_id INT NULL,
  isian VARCHAR(255) NULL,
  benar BOOLEAN DEFAULT FALSE,
  waktu_ms INT DEFAULT 0,
  yakin ENUM('ragu', 'cukup', 'yakin') NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (siswa_id) REFERENCES siswa(id) ON DELETE CASCADE,
  FOREIGN KEY (soal_id) REFERENCES soal(id) ON DELETE CASCADE,
  FOREIGN KEY (opsi_id) REFERENCES opsi(id) ON DELETE SET NULL,
  FOREIGN KEY (sesi_id) REFERENCES sesi(id) ON DELETE CASCADE,
  FOREIGN KEY (latihan_id) REFERENCES latihan(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS smartboard (
  id INT AUTO_INCREMENT PRIMARY KEY,
  guru_id INT NOT NULL,
  nama VARCHAR(120) NOT NULL,
  kode_pairing VARCHAR(16) NOT NULL,
  terakhir_aktif DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (guru_id) REFERENCES guru(id) ON DELETE CASCADE
);
