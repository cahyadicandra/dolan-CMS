# Tugas Lanjutan: Ardy & Audy

Dari: **Cahya** · 10 Desember 2026

Backend (`api/`) sudah selesai untuk semua fitur di pedoman dosen, dan nama event socket sudah mengikuti dokumentasi dosen.
Dokumen ini berisi pekerjaan yang masih tersisa di sisi dashboard (Ardy) dan smartboard (Audy) supaya semuanya tersambung ke server.

Acuan:
- [API.md](API.md): REST (v0.17)
- [EVENTS.md](EVENTS.md): event socket (nama & payload pedoman dosen)

Aturan folder tetap seperti [TASKS.md](../TASKS.md): jangan ubah `api/**`. Kalau butuh data yang belum ada di server, bilang ke Cahya.

---

## 0. Persiapan (berdua)

1. Tarik kode terbaru, lalu `npm install` di `api/` dan `client/`.
2. Nyalakan **MySQL di Laragon** (Start All).
3. Buat database `dolan` (sekali saja), lalu isi tabel & data contoh. Jalankan dari folder proyek:
   ```powershell
   D:\laragon\bin\mysql\mysql-8.0.30-winx64\bin\mysql.exe -uroot -e "CREATE DATABASE IF NOT EXISTS dolan"
   Get-Content api\database\schema.sql, api\database\seed.sql | D:\laragon\bin\mysql\mysql-8.0.30-winx64\bin\mysql.exe -uroot dolan
   ```
   Perintah kedua juga dipakai untuk **mengembalikan data ke awal** (semua isi lama terhapus).
4. Salin `api/.env.example` jadi `api/.env`, lalu jalankan API dari folder `api`: `npm run dev` → `http://localhost:3000/api`.
5. Supaya client memakai server (bukan data dummy), buat file `client/.env.local`:
   ```
   VITE_PAKAI_DUMMY=false
   ```
   Lalu `npm run dev` di `client/`. Vite sudah meneruskan `/api` dan `/socket.io` ke port 3000.
   Hapus file ini (atau isi `true`) kalau ingin kembali ke mode dummy.

Akun contoh dari seed:

| Peran | Masuk | Password |
|---|---|---|
| Guru | `ardy@dolan.sch.id` | `guru123` |
| Siswa | `alya@siswa.dolan.id`, `bima@siswa.dolan.id`, `citra@siswa.dolan.id`, … (20 siswa) | `siswa123` |

**Yang sudah tersambung ke server** (tidak perlu dikerjakan lagi): login guru, beranda, bank soal + paket soal, mapel & bab, kelas & siswa (termasuk tahun ajaran & kode kelas), latihan mandiri + hasilnya, notifikasi, buat sesi & tampilkan ke smartboard, pairing smartboard, lobi, **Speed Clash** dan **Coin Wager** (layar host).

---

## 1. Ardy: Dashboard Guru

### A1. Laporan sesi tidak menampilkan peringkat (bug, prioritas tinggi)

**Masalah:** di mode server, tabel peringkat di halaman Laporan selalu kosong.
`LaporanPage.jsx` mengambil daftar sesi dari `listSesi()` (`GET /sesi`) lalu membaca `activeSesi.peringkat`, padahal `GET /sesi` **tidak** membawa `peringkat`. Field itu hanya ada di data dummy.

**Yang dikerjakan:**
- Tambah fungsi di `services/dashboard/dashboardService.js`, misalnya `getLaporanSesi(id)` → `GET /laporan/sesi/:id` (mode dummy: bentuk dari data yang ada).
- Di `pages/dashboard/laporan/LaporanPage.jsx`, saat guru memilih sesi, panggil fungsi itu dan tampilkan:
  - `ringkasan`: `jumlahPeserta`, `soalDimainkan`, `rataBenar` (0–1, tampilkan sebagai persen)
  - `peringkat`: `nama`, `maskot`, `skor`, `benar`; tandai `tamu: true` (tampilkan `asal.kelas` / `asal.sekolah`; `asal` bisa `null` untuk tamu tanpa kelas)
  - `perSoal`: teks soal, `levelBloom`, `persenBenar`, `distribusi { A, B, C, D }`
  - Rebut Sawah: tiap baris `peringkat` punya `tim`, dan ada `tim: [{ timId, nama, poin, petak }]` untuk peringkat tim
- Contoh response lengkap: API.md §3.9.

**Selesai kalau:** setelah satu sesi dimainkan sampai selesai, halaman Laporan menampilkan peringkat, ringkasan, dan hasil per soal dari server.

### A2. Laporan kelas per level Bloom (pedoman dosen)

Server sudah menyediakan `GET /laporan/kelas/:id`, tapi belum ada tampilan yang memanggilnya.

**Yang dikerjakan:**
- Fungsi baru, misalnya `getLaporanKelas(kelasId)` → `GET /laporan/kelas/:id`.
- Tampilan laporan kelas (tab baru di halaman Laporan atau dari halaman Kelas & siswa, silakan pilih):
  - `kelas`: nama, `tahunAjaran`, `jumlahSiswa`
  - `ringkasan`: `sesiSelesai`, `jumlahJawaban`, `akurasi`
  - **`perBloom`**: selalu 6 baris C1–C6 `{ level, jumlahJawaban, persenBenar }`. Tampilkan sebagai grafik batang atau tabel. `persenBenar: null` = belum pernah dijawab (tampilkan "–", jangan 0%).
  - `riwayatSesi`: daftar sesi selesai (bisa diklik ke laporan sesi A1)
  - `perSiswa`: `nama`, `nis`, `sesiDiikuti`, `rataSkorSesi`, `latihanDikerjakan`, `akurasi`
- Contoh response: API.md §3.9. Angka sudah termasuk jawaban game **dan** latihan mandiri; tamu tidak dihitung.

**Selesai kalau:** guru bisa memilih kelas dan melihat akurasi C1–C6, rekap per siswa, dan riwayat sesi.

### A3. Kolom "Nama sesi" di form buat sesi

Pedoman dosen punya `SesiGame.nama`. Server menerima `POST /sesi { nama? }` (opsional, maks 100 karakter). Kalau kosong, `nama` disimpan `null`.

**Yang dikerjakan:**
- Di `pages/dashboard/sesi-game/SesiGamePage.jsx`, tambah input "Nama sesi" (opsional) ke `form`, ikut terkirim lewat `createSesiGame`.
- Tampilkan `nama` di daftar sesi dan di Laporan. Kalau `null`, pakai label bawaan dari template + bab (misalnya "Speed Clash · Bab 2").

**Selesai kalau:** nama yang diketik guru muncul di daftar sesi dan laporan; kalau dikosongkan, sesi tetap bisa dibuat dan tampil dengan label bawaan.

### A4. Cek mode dummy tetap jalan

Setelah A1–A3, coba sekali dengan `VITE_PAKAI_DUMMY=true` (hapus `.env.local`) supaya halaman tidak rusak saat demo tanpa server.
Kalau tampilan dummy aneh karena data lama, hapus localStorage browser untuk `localhost:5173`.

---

## 2. Audy: Smartboard

### B1. Rebut Sawah (Territory Grid) tersambung ke server (prioritas tinggi)

**Sekarang:** di mode server, `games/territory-grid/TerritoryGridGame.jsx` menampilkan "Belum didukung server" (`BelumDidukung`). Permainan hanya jalan di mode dummy (`TerritoryGridDemo`), dengan logika lokal.
**Server sudah siap:** wasit Rebut Sawah (giliran tim, kapten memilih petak, suara terbanyak, nilai petak, juara) sudah jalan dan sudah diuji.

**Contoh yang bisa ditiru:** `games/shared/useRondeKuisServer.js`, hook layar host untuk Speed Clash/Coin Wager. Cara konek, `room:host`, konek ulang lewat `room:state`, dan timer dari `endsAt`/`serverNow` bisa dipakai ulang. Disarankan membuat hook serupa, misalnya `games/territory-grid/useSawahServer.js`.

**Perbedaan penting dengan versi demo:**
- Urutannya **pilih petak dulu, baru soal** (demo: jawab dulu, lalu klaim petak).
- Yang memilih petak adalah **kapten tim dari HP**, bukan layar. Layar menampilkan "Kapten Tim Ogan (Bima) sedang memilih petak…". Layar boleh punya tombol cadangan untuk memilih petak (kalau HP kapten mati) dengan mengirim `sawah:pick` juga.
- Layar **tidak menilai jawaban**. Benar/salah, pemilik petak, dan poin datang dari server.

**Alur event (layar host):**

| Langkah | Layar kirim | Layar terima |
|---|---|---|
| Masuk | `room:host { sesiId }` | `room:state` (keadaan sekarang, termasuk `sawah` kalau sudah mulai), `room:players` |
| Mulai | `game:start { sesiId }` | `sawah:update` dengan `fase: "pilih"`. Galat `TIM_KURANG` kalau tim berisi < 2 |
| Kapten memilih petak | (cadangan: `sawah:pick { baris, kolom }`) | `question:show` + `sawah:update` (`index` = petak yang diperebutkan) |
| Anggota tim menjawab | – | `answer:count { sudah, total }` (total = anggota tim aktif) |
| Buka jawaban | `answer:reveal { soalId }` (opsional; otomatis saat semua anggota menjawab / waktu habis) | `answer:result` (`kunci`, `pembahasan`, `distribusi`, `tim { timId, nama, jawaban, benar, index }`), `leaderboard:update`, `sawah:update` (petak sudah berpindah pemilik kalau benar) |
| Giliran berikutnya | `question:next {}` | `sawah:update` dengan `fase: "pilih"` dan `timGiliran` baru. Setelah giliran terakhir: `game:end` |
| Selesai | – | `game:end { juara, skorAkhir, pemain }` |

**Isi `sawah:update`** (lengkapnya di EVENTS.md §3):
- `petak`: 25 petak `{ index, baris, kolom, nilai, status, pemilik }`. Lumbung padi = baris 2 kolom 2, nilai 500.
- `timGiliran { timId, nama }`, `kapten { siswaId, nama }`
- `musim { ke, total }`, `fase` (`pilih` / `soal` / `reveal`), `index` (petak yang sedang diperebutkan, `null` saat `pilih`)
- `tim`: `[{ timId, nama, poin, petak }]` urut poin tertinggi

**Isi `question:show`:** `nomor`, `teks`, `opsi`, `durasiDetik`, `endsAt`, `serverNow`, `tipeSoal`, `timAktif { timId, nama }`, `petak { index, baris, kolom }`. Kunci jawaban **tidak** ada sebelum `answer:result`.

**`game:end` untuk Rebut Sawah:**
- `juara { nama, poin }`: tim pemenang (atau `null` kalau tidak ada petak yang direbut)
- `skorAkhir`: peringkat **tim** `[{ timId, nama, poin, petak }]`
- `pemain`: peringkat pribadi `[{ id, nama, maskot, poin, benar }]`

**Yang dikerjakan:**
1. Hook server (misalnya `useSawahServer.js`) yang mendengarkan event di atas dan menyimpan state papan, soal, timer, hasil, dan peringkat.
2. Di `TerritoryGridGame.jsx`, ganti `BelumDidukung` dengan versi server. Komponen tampilan (`Papan`, `OptionCard`, `Leaderboard`, `SessionPodium`) dipakai ulang; versi demo tetap dipertahankan untuk mode dummy.
3. Tampilan per fase:
   - `pilih`: papan besar, sorot tim yang giliran + nama kapten
   - `soal`: soal + opsi + timer, sorot petak yang diperebutkan, "2 dari 3 anggota Tim Ogan sudah menjawab"
   - `reveal`: kunci & pembahasan, jawaban tim (benar/salah), animasi petak berpindah pemilik, skor tim
   - `selesai`: podium tim (`skorAkhir`) dan daftar pemain (`pemain`)
4. Konek ulang: kalau halaman di-refresh di tengah permainan, `room:state` membawa `fase`, isi soal (kalau sedang soal), `hasil` (kalau reveal), dan `sawah`. Pulihkan tampilan dari situ.
5. Tampilkan pesan dari event `error { code, pesan }` (misalnya `TIM_KURANG`, `PETAK_TIDAK_VALID`).

**Cara mencoba tanpa aplikasi Android:** minta Cahya skrip "HP tiruan" yang masuk ke sesi lewat `room:join` dan menjawab otomatis. Untuk Rebut Sawah, yang bergabung paling awal di tiap tim menjadi kapten.

**Selesai kalau:** satu permainan Rebut Sawah dengan minimal 2 tim bisa dimainkan dari lobi sampai podium di mode server, termasuk refresh di tengah permainan.

### B2. Nama sesi di smartboard (kecil)

Setelah Ardy menambah kolom nama sesi (A3), tampilkan `sesi.nama` di beranda smartboard (daftar sesi siap main) dan di judul lobi. Kalau `null`, tetap pakai judul yang sekarang.

---

## 3. Ringkasan

| Kode | Siapa | Tugas | Prioritas |
|---|---|---|---|
| A1 | Ardy | Laporan sesi memakai `GET /laporan/sesi/:id` (peringkat kosong di mode server) | Tinggi |
| A2 | Ardy | Laporan kelas per level Bloom (`GET /laporan/kelas/:id`) | Tinggi (pedoman dosen) |
| A3 | Ardy | Kolom nama sesi di form buat sesi | Sedang |
| A4 | Ardy | Cek mode dummy tetap jalan | Rendah |
| B1 | Audy | Rebut Sawah tersambung ke server | Tinggi (pedoman dosen) |
| B2 | Audy | Tampilkan nama sesi di smartboard | Rendah |

Pertanyaan soal data atau event: tanya Cahya. Kalau ada field yang kurang, jangan mengubah `api/`; minta ditambahkan supaya API.md / EVENTS.md tetap jadi satu acuan.
