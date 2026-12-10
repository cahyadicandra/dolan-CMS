# Kontrak API: DOLAN

Pemilik: **Cahya**. Dokumen ini jadi acuan Ardy (dashboard) dan Audy (smartboard) untuk membuat data dummy sebelum backend selesai.

- Base URL REST: `/api` (backend: folder `api/`, port pengembangan **3000**, mis. `http://192.168.1.10:3000/api` dari HP)
- Realtime: socket.io di origin yang sama (`/socket.io`)
- Semua body & response berformat JSON
- Status kontrak: **v0.17**. Perubahan dicatat di bagian [Riwayat perubahan](#riwayat-perubahan).
- Dokumen pendamping: [EVENTS.md](EVENTS.md) (event realtime) dan `dolan.postman_collection.json` (koleksi Postman)
- Klien: dashboard guru & smartboard (`client/`), aplikasi siswa Android (repo `DOLAN`, Expo)

---

## 0. Alur Sistem

```
GURU (dashboard)            SERVER                     SMARTBOARD (layar kelas)        SISWA (aplikasi Android)
────────────────            ──────                     ────────────────────────        ───────────────────────
                                                                                       a. daftar / masuk akun
                            POST /siswa/daftar|masuk ◄──────────────────────────────────  { nama, email, password }
b. buka kelas, tampilkan QR "DOLAN-KELAS:<kodeKelas>"                                   c. scan QR kelas
                            POST /siswa/kelas        ◄──────────────────────────────────  { kodeKelas }
                                                       1. POST /smartboard/pairing
                                                          tampilkan QR + kode pairing
2. ketik kode pairing  ──►  POST /smartboard/connect ──► pairing:paired (masuk beranda)
3. buat sesi           ──►  POST /sesi {tampilkan}   ──► sesi:tampil  -> buka LOBI
                                                          tampilkan QR gabung
                                                          "DOLAN-JOIN:<kodeRuang>"
                                                                                  ◄──  4. scan QR / ketik kode ruang
                            room:join (socket)       ◄──────────────────────────────────  { kodeRoom, token }
                            (atau POST /mobile/sesi/gabung lalu room:join)
                            room:player-joined       ──► daftar siswa bertambah
                                                       5. game:start (Mulai)
                            question:show            ──► soal tampil di layar   ──►  pilihan A–D di HP
                            answer:submit            ◄──────────────────────────────────  siswa menjawab
                            answer:result / leaderboard:update ──► layar & HP
                                                       6. game:end
7. Laporan  ◄──  GET /laporan/sesi/:id  (status selesai, peringkat, pemenang)
```

Status sesi: `siap` (dibuat, siswa boleh gabung) → `berjalan` (host menekan Mulai) → `selesai` (game berakhir, hasil terkunci).
Siswa boleh gabung ke sesi `siap` maupun `berjalan` (terlambat / koneksi putus lalu masuk lagi).
Siswa dari kelas atau sekolah lain **boleh ikut** sebagai **tamu** selama punya kode ruang; lobi & laporan menandainya.

**Server adalah wasit.** Timer (`endsAt`), penilaian jawaban, poin, dan kapan jawaban dibuka ditentukan server. Smartboard dan HP hanya menampilkan event yang diterima.

---

## 1. Konvensi Umum

### Autentikasi

Ada 4 jenis token (JWT), dikirim lewat header:

```
Authorization: Bearer <token>
```

| Token | Didapat dari | Dipakai untuk | Isi (payload) |
|---|---|---|---|
| `guruToken` | `POST /auth/login` | REST & socket dashboard guru | `{ peran: "guru", guruId }` |
| `smartboardToken` | pairing / `POST /smartboard/login` | REST & socket smartboard | `{ peran: "smartboard", smartboardId, guruId }` |
| `siswaToken` | `POST /siswa/daftar` · `POST /siswa/masuk` | **Semua REST siswa** (akun, kelas, tim, join, latihan, peringkat) | `{ peran: "siswa", siswaId }` |
| `sesiToken` | `POST /sesi/join` | **Hanya socket** satu sesi game | `{ peran: "pemain", siswaId, sesiId }` |

Kolom **Auth** di setiap endpoint: `-` (tanpa token), `guru`, `smartboard`, `siswa`.
`siswaToken` berlaku 30 hari; `sesiToken` berlaku sampai sesi `selesai` (dipakai lagi saat koneksi putus).

Semua response, berhasil maupun gagal, berbentuk **`{ data, pesan }`** (pedoman dosen). `pesan` selalu berupa teks yang boleh langsung ditampilkan ke pengguna.

### Format response sukses

```json
{ "data": { "id": 12, "teks": "..." }, "pesan": "Data tersimpan" }
```

`pesan` bawaan: `GET` → "Berhasil", `POST` baru (201) → "Data tersimpan", `PUT`/`PATCH` → "Perubahan tersimpan", `DELETE` → "Data dihapus".

Untuk list dengan pagination:

```json
{
  "data": [ ],
  "meta": { "page": 1, "limit": 10, "total": 57, "totalPages": 6 },
  "pesan": "Berhasil"
}
```

### Format response error

```json
{ "data": null, "pesan": "Email atau kata sandi salah" }
```

Galat validasi menambahkan `errors` per kolom (untuk ditampilkan di bawah tiap input form):

```json
{
  "data": null,
  "pesan": "Validasi gagal",
  "errors": { "email": "Email wajib diisi" }
}
```

| Status | Arti |
|---|---|
| 400 | Body/query tidak valid |
| 401 | Token tidak ada / kedaluwarsa |
| 403 | Bukan miliknya (misal guru lain) |
| 404 | Data tidak ditemukan |
| 409 | Konflik (misal email sudah dipakai, sesi sudah berjalan) |
| 500 | Error server |

### Query pagination (semua endpoint list)

`?page=1&limit=10` (default `page=1`, `limit=10`, maksimal `limit=100`)

### Nilai enum

| Field | Nilai |
|---|---|
| `tipeSoal` | `pilihan_ganda` · `benar_salah` · `pilihan_ganda_kompleks` (jawaban lebih dari satu) |
| `levelBloom` | `C1` `C2` `C3` `C4` `C5` `C6` (C4–C6 = HOTS) |
| `kesulitan` | `mudah` `sedang` `sulit` |
| `statusReview` | `draft` `direview` |
| `template` | `speed_clash` `territory_grid` `coin_wager` |
| `mode` | `latihan` (semua siswa main sampai akhir) · `arena` (eliminasi + revival) |
| `statusSesi` | `siap` `berjalan` `selesai` |
| `opsi` | `A` `B` `C` `D` |
| `maskot` | `komodo` `harimau` `gajah` `orangutan` `badak` `kakaktua` `penyu` `rusa` (hewan Nusantara, dipilih siswa saat gabung) |
| `timId` | `A` (Tim Komering) · `B` (Tim Ogan) · `C` (Tim Lematang) · `D` (Tim Musi). Tim **tetap per kelas**, warna di bagian [Tim](#tim) |
| `alasan` reveal | `semua_menjawab` · `waktu_habis` · `host` |
| `keyakinan` latihan | `ragu` · `cukup` · `yakin` |
| `periode` peringkat | `minggu` · `bulan` |

Format tanggal: ISO 8601 (`2026-12-01T08:00:00.000Z`).

---

## 2. Objek Data

### Guru
```json
{ "id": 1, "nama": "Bu Rina", "email": "rina@sekolah.sch.id", "foto": null, "sekolah": { "id": 1, "nama": "SMA Nusantara" } }
```

### Sekolah
```json
{ "id": 1, "nama": "SMA Nusantara" }
```
Sekolah diambil dari profil guru (`Guru.sekolah`); kelas mewarisi sekolah gurunya.
Guru memilih sekolahnya dari daftar sekolah terdaftar (`GET /sekolah`), tidak mengetik nama bebas.

### Kelas
```json
{
  "id": 1, "nama": "XI IPA 2", "waliKelas": "Bu Rina, S.Pd.", "tahunAjaran": "2026/2027", "jumlahSiswa": 32,
  "sekolah": { "id": 1, "nama": "SMA Nusantara" },
  "kodeKelas": "K7Q29D"
}
```
- `tahunAjaran`: opsional, format `2026/2027` (ERD dosen: `kelas.tahun_ajaran`).
- `kodeKelas`: 6 karakter dari `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`, unik, **tidak kedaluwarsa**, bisa diganti guru (`POST /kelas/:id/kode-baru`).
- QR kelas berisi teks **`DOLAN-KELAS:<kodeKelas>`** (beda dengan QR lobi `DOLAN-JOIN:` dan QR pairing `DOLAN-PAIR:`).

### AkunSiswa
Siswa **mendaftar sendiri** di aplikasi, lalu bergabung ke kelas lewat QR kelas.
```json
{
  "id": 10, "nama": "Raka", "email": "raka@mail.com",
  "kelas": { "id": 1, "nama": "XI IPA 2", "waliKelas": "Bu Rina", "sekolah": { "id": 1, "nama": "SMA Nusantara" } },
  "tim": "A", "nis": "20240101",
  "createdAt": "2026-12-01T08:00:00.000Z"
}
```
- `kelas`: `null` sampai siswa memindai QR kelas. Siswa hanya ada di **satu kelas**; gabung kelas lain = pindah.
- `tim`: `timId` di dalam kelasnya, `null` jika belum memilih. Pindah kelas mengosongkan `tim`.

### Siswa (dilihat guru)
Baris di `GET /kelas/:id/siswa`:
```json
{ "id": 10, "nama": "Raka", "email": "raka@mail.com", "nis": null, "tim": "A", "bergabungAt": "2026-12-01T08:00:00.000Z", "loginTerakhir": null }
```
`nis` opsional, diisi guru. Setelah NIS terisi, siswa juga bisa masuk dengan **kode kelas + NIS** (lihat §3.11). `loginTerakhir` diperbarui setiap siswa masuk.

### Tim
```json
{ "id": "A", "nama": "Tim Komering", "anggota": [{ "id": 10, "nama": "Raka" }] }
```
Warna tim **tetap dan tidak boleh diubah**, karena web dan aplikasi mobile harus sama (web: `client/src/theme/tokens.js`):

| Tim | Nama | Latar (`bg`) | Teks (`fg`) |
|---|---|---|---|
| `A` | Komering | `#A5B4FC` | `#1E1B4B` |
| `B` | Ogan | `#FDBA74` | `#431407` |
| `C` | Lematang | `#5EEAD4` | `#042F2E` |
| `D` | Musi | `#F9A8D4` | `#500724` |

Setiap kelas otomatis punya 4 tim (`A`–`D`). Siswa memilih timnya sendiri; siswa tanpa tim dibagi otomatis saat sesi Territory Grid dimulai (ke tim dengan anggota paling sedikit), tanpa mengubah `AkunSiswa.tim`.

### Mapel & Bab
```json
{ "id": 1, "nama": "Matematika" }
{ "id": 3, "mapelId": 1, "nomor": 3, "nama": "Barisan dan deret" }
```
Mapel **milik guru** yang membuatnya. `Bab.nama` tanpa awalan nomor; klien menampilkannya sebagai `Bab {nomor}: {nama}`.

### Soal
```json
{
  "id": 101,
  "mapelId": 1,
  "babId": 3,
  "tipeSoal": "pilihan_ganda",
  "levelBloom": "C3",
  "kesulitan": "sedang",
  "durasi": 30,
  "teks": "Jumlah 10 suku pertama deret 2 + 4 + 6 + ... adalah?",
  "opsi": { "A": "100", "B": "110", "C": "120", "D": "90" },
  "kunci": "B",
  "pembahasan": "S10 = 10/2 × (2×2 + 9×2) = 5 × 22 = 110",
  "statusReview": "direview",
  "createdAt": "2026-12-01T08:00:00.000Z"
}
```

Bentuk `opsi` dan `kunci` tergantung `tipeSoal`:

| `tipeSoal` | `opsi` | `kunci` | Contoh |
|---|---|---|---|
| `pilihan_ganda` | `{ A, B, C, D }` | 1 huruf | `"kunci": "B"` |
| `benar_salah` | `{ "A": "Benar", "B": "Salah" }` (tetap) | `"A"` (Benar) atau `"B"` (Salah) | `"kunci": "A"` |
| `pilihan_ganda_kompleks` | `{ A, B, C, D }` | array huruf, minimal 2, urut | `"kunci": ["A", "C"]` |

Penilaian `pilihan_ganda_kompleks`: benar hanya jika pilihan siswa **sama persis** dengan `kunci` (tidak ada nilai sebagian).

> **Penting:** ke smartboard & siswa, soal dikirim **tanpa** `kunci` dan `pembahasan` sampai jawaban dibuka.

### Sesi Game
```json
{
  "id": 7,
  "kelasId": 1,
  "mapelId": 1,
  "babId": 3,
  "kelas": { "id": 1, "nama": "XI IPA 2", "jumlahSiswa": 32 },
  "mapel": { "id": 1, "nama": "Matematika" },
  "bab": { "id": 3, "nama": "Barisan dan deret" },
  "template": "speed_clash",
  "mode": "latihan",
  "jumlahSoal": 10,
  "durasiSoal": 20,
  "kodeRuang": "482913",
  "kodeRoom": "482913",
  "status": "siap",
  "smartboardId": null,
  "tampilAt": null,
  "pemain": [
    {
      "siswaId": 10, "nama": "Raka", "maskot": "komodo", "tim": "A",
      "asal": { "kelas": "XI IPA 2", "sekolah": "SMA Nusantara" }, "tamu": false,
      "terhubung": true, "joinedAt": "2026-12-01T08:02:00.000Z"
    }
  ],
  "guru": { "id": 1, "nama": "Bu Rina" },
  "createdAt": "2026-12-01T08:00:00.000Z",
  "selesaiAt": null,
  "pemenang": null
}
```

- `durasiSoal`: `null` = tiap soal memakai durasinya sendiri dari bank soal; angka (5–300 detik) = semua soal di sesi ini memakai durasi yang sama.
- `kodeRuang` / `kodeRoom` (nama di pedoman dosen; isinya sama): 6 angka, unik di antara sesi yang belum `selesai`.
- `tampilAt`: kapan sesi terakhir dikirim ke smartboard (`POST /sesi/:id/tampilkan` atau `POST /sesi` dengan `tampilkan: true`).
- `pemain`: siswa yang sudah gabung lewat `POST /sesi/join`.
  - `asal`: kelas & sekolah siswa saat gabung, `null` jika siswa belum punya kelas.
  - `tamu`: `true` jika siswa bukan anggota kelas sesi.
  - `tim`: hanya untuk Territory Grid (tim tetap siswa, atau hasil pembagian otomatis bagi yang belum punya tim / tamu).
  - `terhubung`: `false` saat socket siswa putus (tetap dihitung pemain, skornya tidak hilang).
- `guru`: pembuat sesi, ditampilkan di lobi aplikasi.
- Untuk sesi `selesai`: `selesaiAt` berisi tanggal dan `pemenang` berisi `{ "nama": "Tim Komering", "skor": 860 }`.
- Soal yang dipakai sesi dipilih server saat sesi dibuat, dari soal bab tersebut yang `statusReview = direview`.

### Latihan
Latihan mandiri **dibuat guru** di CMS dari satu paket (bab), lalu diterbitkan ke kelas. Siswa mengerjakannya di HP tanpa batas waktu.
```json
{
  "id": 4,
  "judul": "Latihan Barisan dan Deret",
  "mapel": { "id": 1, "nama": "Matematika" },
  "bab": { "id": 2, "nomor": 2, "nama": "Barisan dan Deret" },
  "kelas": [{ "id": 1, "nama": "XI IPA 2" }],
  "soalIds": [1, 2, 3, 7],
  "jumlahSoal": 4,
  "levelRentang": "C2–C4",
  "kesulitan": "sedang",
  "izinkanPetunjuk": true,
  "tenggat": null,
  "status": "terbit",
  "ringkasan": { "siswaMengerjakan": 3, "totalSiswa": 5, "rataSkor": 75 },
  "createdAt": "2026-12-09T08:00:00.000Z",
  "terbitAt": "2026-12-09T08:05:00.000Z"
}
```
- `status`: `draft` (belum terlihat siswa) → `terbit` (muncul di HP siswa kelas tujuan) → `ditutup` (hilang dari HP, hasil tetap tersimpan). Guru boleh membuka lagi (`terbit`).
- Soal latihan hanya `pilihan_ganda` dan `benar_salah` yang `direview` (latihan diperiksa di HP satu jawaban per soal).
- `kesulitan` dihitung dari rata-rata level Bloom soal: < 2,2 `mudah`, < 3,2 `sedang`, selebihnya `sulit`.
- `izinkanPetunjuk`: `false` menyembunyikan tombol Petunjuk di HP.
- `tenggat`: opsional, hanya ditampilkan sebagai pengingat (latihan tetap bisa dikerjakan setelahnya sampai ditutup).

### Smartboard
```json
{ "id": 2, "nama": "Ruang XI IPA 2", "terhubung": true }
```

---

## 3. Endpoint REST

### 3.1 Health

| Method | Path | Auth | Keterangan |
|---|---|---|---|
| GET | `/health` | - | Cek server hidup → `{ "status": "ok" }` |

### 3.2 Auth guru

| Method | Path | Auth | Body | Response `data` |
|---|---|---|---|---|
| POST | `/auth/login` | - | `{ email, password }` | `{ token, guru }` |
| GET | `/auth/me` | guru | - | `Guru` |

Contoh `POST /auth/login` → 200:
```json
{ "data": { "token": "eyJhbGci...", "guru": { "id": 1, "nama": "Bu Rina", "email": "rina@sekolah.sch.id", "foto": null } } }
```
Salah password → 401 `{ "data": null, "pesan": "Email atau kata sandi salah" }`

### 3.3 Smartboard & pairing

Alur pairing (QR / kode):
1. Smartboard memanggil `POST /smartboard/pairing` → dapat `kode` (berlaku 60 detik) lalu menampilkannya sebagai QR + teks. Smartboard **tidak** mengetik kode apa pun.
2. Smartboard konek socket dan emit `pairing:wait` dengan `pairingId`.
3. Guru di dashboard memasukkan kode → `POST /smartboard/connect`.
4. Server emit `pairing:paired` ke smartboard berisi `smartboardToken`.
5. Kalau kode kedaluwarsa, smartboard minta kode baru (ulang langkah 1).

| Method | Path | Auth | Body | Response `data` |
|---|---|---|---|---|
| POST | `/smartboard/pairing` | - | `{ namaRuang? }` | `{ pairingId, kode, expiresAt }` |
| POST | `/smartboard/connect` | guru | `{ kode }` | `{ smartboard }` |
| POST | `/smartboard/login` | - | `{ email, password, namaRuang? }` (akun guru) | `{ token, guru, smartboard }` |
| GET | `/smartboard/me` | smartboard | - | `{ smartboard, guru, kelasAktif }` |
| GET | `/smartboard/status` | guru | - | `Smartboard` yang terhubung ke guru, atau `{ "terhubung": false }` |
| POST | `/smartboard/disconnect` | guru / smartboard | - | `{ ok: true }` |

Contoh `POST /smartboard/pairing` → 200:
```json
{ "data": { "pairingId": "pr_8f2a", "kode": "K7Q29D", "expiresAt": "2026-12-01T08:01:00.000Z" } }
```

Format `kode`: **6 karakter** huruf besar & angka, tanpa karakter yang mirip (`ABCDEFGHJKLMNPQRSTUVWXYZ23456789`), tanpa tanda strip. QR berisi teks `DOLAN-PAIR:<kode>`.
Kode salah / kedaluwarsa di `/smartboard/connect` → 404 `{ "data": null, "pesan": "Kode tidak valid atau sudah kedaluwarsa" }`

Aturan tambahan:
- `kode` di `/smartboard/connect` boleh huruf kecil atau isi QR utuh (`DOLAN-PAIR:K7Q29D`). Kode hanya bisa dipakai sekali.
- Nama smartboard = `namaRuang` dari `/smartboard/pairing` (atau `/smartboard/login`), bawaan `"Smartboard kelas"`.
- Satu guru satu smartboard aktif: pairing baru memutus smartboard lama.
- Setelah diputus (`/smartboard/disconnect`), `smartboardToken` lama ditolak `401` di REST maupun socket, dan server emit `smartboard:putus` ke smartboard itu.
- `GET /smartboard/me` → `kelasAktif` = kelas dari sesi belum selesai yang terakhir ditampilkan ke smartboard ini, atau `null`.

### 3.4 Kelas & siswa

| Method | Path | Auth | Body / Query | Response `data` |
|---|---|---|---|---|
| GET | `/kelas` | guru | - | `Kelas[]` |
| POST | `/kelas` | guru | `{ nama, waliKelas?, tahunAjaran? }` | `Kelas` (dengan `kodeKelas` baru) |
| GET | `/kelas/:id` | guru | - | `Kelas` (dengan `kodeKelas` & `sekolah`, untuk QR kelas) |
| PUT | `/kelas/:id` | guru | `{ nama, waliKelas?, tahunAjaran? }` | `Kelas` |
| DELETE | `/kelas/:id` | guru | - | `{ ok: true }` (siswanya jadi tanpa kelas, akun tidak terhapus) |
| POST | `/kelas/:id/kode-baru` | guru | - | `Kelas` dengan `kodeKelas` baru (QR lama tidak berlaku) |
| GET | `/kelas/:id/siswa` | guru | `?q=&page=&limit=` | `Siswa[]` + `meta` (siswa yang bergabung lewat kode) |
| PATCH | `/kelas/:id/siswa/:siswaId` | guru | `{ nis?, tim? }` | `Siswa` (guru mengisi NIS / memindah tim) |
| DELETE | `/kelas/:id/siswa/:siswaId` | guru | - | `{ ok: true }` (mengeluarkan siswa dari kelas) |
| GET | `/kelas/:id/tim` | guru | - | `Tim[]` (4 tim beserta anggotanya) |

Guru **tidak lagi membuat siswa**; siswa mendaftar sendiri di aplikasi lalu memindai QR kelas.
Endpoint lama `POST /kelas/:id/siswa`, `PUT /siswa/:id`, `DELETE /siswa/:id` dihapus.

### 3.5 Mapel & bab

| Method | Path | Auth | Body | Response `data` |
|---|---|---|---|---|
| GET | `/mapel` | guru | - | `Mapel[]` milik guru, urut nama |
| POST | `/mapel` | guru | `{ nama }` | `Mapel` (201) |
| PUT | `/mapel/:id` | guru | `{ nama }` | `Mapel` |
| DELETE | `/mapel/:id` | guru | - | `{ ok: true }` |
| GET | `/mapel/:id/bab` | guru | - | `Bab[]` urut `nomor` |
| POST | `/mapel/:id/bab` | guru | `{ nama, nomor? }` | `Bab` (201) |
| PUT | `/mapel/:id/bab/urutan` | guru | `{ babIds: [3, 1, 2] }` | `Bab[]` dengan nomor baru 1..n |
| PUT | `/bab/:id` | guru | `{ nama }` | `Bab` |
| DELETE | `/bab/:id` | guru | - | `{ ok: true }` |

Aturan:
- Nama mapel unik per guru (tanpa beda huruf besar/kecil) → bentrok `409`. Nama bab unik dalam satu mapel → `409`.
- `nomor` bab boleh dikosongkan → otomatis nomor terakhir + 1. Kalau diisi dan sudah terpakai, bab lain bergeser ke bawah.
- `urutan`: `babIds` harus berisi **semua** bab mapel itu tepat sekali, kalau tidak `400`.
- **Hapus hanya kalau kosong**, supaya riwayat sesi & latihan tidak rusak:
  - `DELETE /bab/:id` → `409` kalau bab masih punya soal, sesi, atau latihan. Setelah terhapus, nomor bab sesudahnya turun satu.
  - `DELETE /mapel/:id` → `409` kalau salah satu babnya tidak kosong. Bab kosong ikut terhapus.
- Mapel/bab milik guru lain → `404`.

### 3.6 Bank soal

Bank soal dikelompokkan per **paket** = satu bab dalam satu mapel. Guru memilih paket dulu, baru melihat/menambah soal di dalamnya.

| Method | Path | Auth | Query | Response `data` |
|---|---|---|---|---|
| GET | `/soal/paket` | guru | - | daftar mapel beserta paket (bab) dan ringkasan isinya |

Contoh `GET /soal/paket` → 200:
```json
{
  "data": [
    {
      "mapel": { "id": 1, "nama": "Matematika" },
      "paket": [
        {
          "bab": { "id": 3, "nomor": 2, "nama": "Barisan dan Deret" },
          "jumlahSoal": 5,
          "direview": 5,
          "perTipe": { "pilihan_ganda": 3, "benar_salah": 1, "pilihan_ganda_kompleks": 1 }
        }
      ]
    }
  ]
}
```

| Method | Path | Auth | Body / Query | Response `data` |
|---|---|---|---|---|
| GET | `/soal` | guru | `?mapelId=&babId=&tipeSoal=&levelBloom=&kesulitan=&statusReview=&q=&page=&limit=` (limit maks 100, urut terbaru) | `Soal[]` + `meta` |
| GET | `/soal/stats` | guru | - | lihat contoh di bawah |
| GET | `/soal/:id` | guru | - | `Soal` |
| POST | `/soal` | guru | `Soal` tanpa `id`, `createdAt` (`statusReview` opsional, bawaan `draft`) | `Soal` (201) |
| PUT | `/soal/:id` | guru | sama dengan POST (isi lengkap) | `Soal` |
| PATCH | `/soal/:id/review` | guru | `{ statusReview? }` (bawaan `direview`) | `Soal` |
| DELETE | `/soal/:id` | guru | - | `{ ok: true }`; `409` kalau soal sudah dipakai sesi atau latihan |

Validasi `POST /soal`:
- `teks` wajib, `tipeSoal` salah satu dari enum
- `pilihan_ganda`: `opsi` berisi `A`–`D` tidak kosong, `kunci` satu huruf A–D
- `benar_salah`: `opsi` diisi server `{ A: "Benar", B: "Salah" }`, `kunci` `"A"` atau `"B"`
- `pilihan_ganda_kompleks`: `opsi` berisi `A`–`D` tidak kosong, `kunci` array 2–4 huruf unik dari A–D
- `durasi` 10–300 detik
- `babId` harus milik `mapelId`, dan mapel harus milik guru
- `levelBloom` C1–C6 (bawaan C3), `kesulitan` mudah/sedang/sulit (bawaan sedang), `durasi` bawaan 30
- Huruf `kunci` boleh kecil, server menyimpannya huruf besar; kunci `pilihan_ganda_kompleks` diurutkan

Soal hanya terlihat oleh guru pemilik mapelnya. Membuat soal menambah notifikasi `soal_baru` (atau `soal_perlu_review` kalau masih draft).

Contoh `GET /soal/stats` → 200:
```json
{ "data": { "total": 24, "direview": 18, "hots": 9 } }
```

### 3.7 Template game

| Method | Path | Auth | Response `data` |
|---|---|---|---|
| GET | `/templates` | guru | daftar template |

```json
{
  "data": [
    { "id": "speed_clash", "kode": "SC", "nama": "Speed Clash", "deskripsi": "Siswa menjawab benar lebih cepat untuk poin lebih tinggi. Cocok untuk pemanasan.", "level": "C1–C3", "jenis": "individu", "badge": "Populer" },
    { "id": "territory_grid", "kode": "TG", "nama": "Territory Grid", "deskripsi": "Tim merebut petak papan 5×5 di smartboard. Nilai sulit bernilai lebih tinggi.", "level": "C3–C5", "jenis": "tim", "badge": "Tim" },
    { "id": "coin_wager", "kode": "CW", "nama": "Coin Wager", "deskripsi": "Siswa mempertaruhkan koin sesuai keyakinan sebelum menjawab soal.", "level": "C4–C6", "jenis": "metakognisi", "badge": "Menyusul" }
  ]
}
```
Daftar template ditentukan server (tiap template punya layar game sendiri). Klien **tidak** menyimpan salinan daftar ini; nama, deskripsi, dan badge selalu diambil dari `GET /templates`.

### 3.8 Sesi game

| Method | Path | Auth | Body / Query | Response `data` |
|---|---|---|---|---|
| GET | `/sesi` | guru | `?status=&kelasId=&page=&limit=` | `SesiGame[]` + `meta` |
| POST | `/sesi` | guru | `{ kelasId, babId, jumlahSoal, template, mode, durasiSoal?, tampilkan?, nama? }` | `SesiGame` (status `siap`). Jika `tampilkan: true`, langsung dikirim ke smartboard yang terhubung |
| GET | `/sesi/:id` | guru / smartboard | - | `SesiGame` |
| PATCH | `/sesi/:id` | guru / smartboard | `{ durasiSoal }` | `SesiGame`. Hanya saat status `siap` (dari lobi, sebelum Mulai); selain itu 409 |
| POST | `/sesi/:id/tampilkan` | guru | `{ smartboardId? }` (bawaan: smartboard yang terhubung) | `SesiGame` (lalu server emit `sesi:tampil` ke smartboard). `409` kalau smartboard belum terhubung |
| POST | `/sesi/:id/akhiri` | guru / smartboard | - | `SesiGame` (status `selesai`) |
| DELETE | `/sesi/:id` | guru | - | `{ ok: true }` (hanya jika status `siap`, selain itu `409`). Server emit `sesi:dihapus` ke smartboard |
| GET | `/smartboard/sesi?status=` | smartboard | - | `SesiGame[]` milik guru yang terhubung. `status` = `siap` (bawaan), `berjalan`, `selesai`, `aktif` (siap + berjalan), atau `semua` (untuk riwayat di beranda smartboard) |
| POST | `/sesi/join` | siswa | `{ kodeRoom, maskot }` (nama lama `kodeRuang` tetap diterima) | `{ token, sesi, siswa }`. `token` = `sesiToken` untuk socket. Lalu server emit `room:player-joined` & `room:players` ke smartboard |

Validasi `POST /sesi`:
- `babId` wajib dan punya minimal 1 soal `direview`, kalau tidak → 400 `{ "data": null, "pesan": "Belum ada soal yang sudah direview di bab ini" }`
- `jumlahSoal` ≥ 1 dan ≤ jumlah soal `direview` di bab, kalau lebih → 400 `{ "data": null, "pesan": "Soal siap main di bab ini hanya 6" }`

Validasi `POST /sesi/join`:
- Siswa dikenali dari `siswaToken` (tidak ada `siswaId` di body)
- `kodeRuang` tidak ditemukan → 404 `{ "data": null, "pesan": "Kode ruang tidak ditemukan" }`
- Sesi sudah `selesai` → 409 `{ "data": null, "pesan": "Sesi sudah selesai" }`
- Sesi `siap` atau `berjalan` → 200. Siswa yang **bukan anggota kelas sesi tetap diterima** sebagai `tamu: true`
- Gabung dua kali dengan siswa yang sama → 200, data pemain tidak dobel, skor tetap (maskot boleh diganti selama sesi `siap`)
- `maskot` wajib salah satu dari enum `maskot`. Boleh sama dengan siswa lain, tapi aplikasi sebaiknya menandai maskot yang sudah dipakai di sesi itu
- Template `coin_wager` dari HP: diterima, tapi aplikasi yang belum punya layar taruhan boleh menolak sendiri dengan pesan

Validasi lain `POST /sesi`: `kelasId` milik guru, `template` & `mode` sesuai enum, `durasiSoal` kosong atau 5–300. Soal diambil **acak** dari soal `direview` di bab itu.

`POST /sesi/join`: `kodeRuang` boleh isi QR utuh (`DOLAN-JOIN:482913`). Territory Grid: anggota kelas memakai tim tetapnya; tamu dan siswa yang belum punya tim masuk ke tim dengan pemain paling sedikit.

`POST /sesi`: `nama` opsional (maks 100 karakter, ERD dosen: `sesi.nama`), ikut di `SesiGame.nama`.

`POST /sesi/:id/akhiri`: `pemenang` = tim dengan **nilai petak** terbesar (Rebut Sawah; `null` kalau belum ada petak direbut) atau pemain dengan skor tertinggi (template lain); `null` kalau tidak ada pemain. Memanggilnya lagi pada sesi `selesai` tidak mengubah apa pun.

**QR gabung siswa** (tampil di lobi smartboard): teks `DOLAN-JOIN:<kodeRuang>`, contoh `DOLAN-JOIN:482913`.
Aplikasi siswa membaca QR, mengambil `kodeRuang`, lalu memanggil `POST /sesi/join`. Kode ruang yang sama juga bisa diketik manual.

### 3.9 Laporan

| Method | Path | Auth | Response `data` |
|---|---|---|---|
| GET | `/laporan/sesi/:id` | guru | ringkasan 1 sesi |
| GET | `/laporan/kelas/:id` | guru | riwayat sesi, rekap per siswa, **akurasi per level Bloom** |
| GET | `/laporan/latihan/:id` | guru | hasil latihan mandiri (§3.12) |

Contoh `GET /laporan/sesi/7`:
```json
{
  "data": {
    "sesi": { "id": 7, "template": "speed_clash", "status": "selesai", "kelas": { "id": 1, "nama": "XI IPA 2" }, "bab": { "id": 2, "nomor": 2, "nama": "Barisan dan Deret" }, "selesaiAt": "2026-12-10T03:00:00.000Z" },
    "ringkasan": { "jumlahPeserta": 32, "soalDimainkan": 10, "rataBenar": 0.72 },
    "peringkat": [
      { "siswaId": 10, "nama": "Raka", "maskot": "komodo", "skor": 820, "benar": 8, "tamu": false, "asal": { "kelas": "XI IPA 2", "sekolah": "SMA Nusantara" } }
    ],
    "perSoal": [ { "soalId": 101, "teks": "...", "levelBloom": "C3", "persenBenar": 0.81, "distribusi": { "A": 2, "B": 26, "C": 3, "D": 1 } } ]
  }
}
```
`perSoal` hanya soal yang sudah dimainkan. `rataBenar` dan `persenBenar` bernilai 0–1 (atau `null`). Rebut Sawah: tiap baris `peringkat` membawa `tim`, ditambah `tim: [{ timId, nama, poin, petak }]` (peringkat tim dari nilai petak).

Contoh `GET /laporan/kelas/1` (pedoman dosen: laporan per Bloom):
```json
{
  "data": {
    "kelas": { "id": 1, "nama": "XI IPA 2", "tahunAjaran": "2026/2027", "jumlahSiswa": 32 },
    "ringkasan": { "sesiSelesai": 4, "jumlahJawaban": 512, "akurasi": 0.68 },
    "perBloom": [
      { "level": "C1", "jumlahJawaban": 120, "persenBenar": 0.86 },
      { "level": "C4", "jumlahJawaban": 64, "persenBenar": 0.41 }
    ],
    "riwayatSesi": [
      { "id": 7, "template": "speed_clash", "mode": "latihan", "bab": { "id": 2, "nomor": 2, "nama": "Barisan dan Deret" }, "selesaiAt": "...", "jumlahPeserta": 30, "rataBenar": 0.72, "pemenang": { "nama": "Raka", "skor": 820 } }
    ],
    "perSiswa": [
      { "siswaId": 10, "nama": "Raka", "nis": "20240101", "sesiDiikuti": 4, "rataSkorSesi": 640, "latihanDikerjakan": 2, "jumlahJawaban": 30, "akurasi": 0.8 }
    ]
  }
}
```
`perBloom` selalu berisi 6 baris (C1–C6) dari **semua jawaban** siswa kelas itu: game (`jawaban_sesi`) + latihan mandiri (`jawaban_latihan`). `persenBenar: null` kalau level itu belum pernah dijawab.

### 3.10 Pengaturan & notifikasi

| Method | Path | Auth | Body | Response `data` |
|---|---|---|---|---|
| PUT | `/pengaturan/profil` | guru | `{ nama, foto?, sekolahId? }` | `Guru` |
| GET | `/sekolah` | guru | - | `Sekolah[]` urut nama |
| PUT | `/pengaturan/password` | guru | `{ passwordLama, passwordBaru }` | `{ ok: true }` |
| GET | `/notifikasi` | guru | `?limit=` (bawaan 20, maks 50) | `[{ id, tipe, judul, deskripsi, dibaca, createdAt }]` terbaru dulu |
| PATCH | `/notifikasi/:id/baca` | guru | - | `{ ok: true }` |
| PATCH | `/notifikasi/baca-semua` | guru | - | `{ ok: true, jumlah }` (jumlah yang baru ditandai) |

Profil: `sekolahId` tidak dikirim = tidak berubah, `null` = dikosongkan, angka = harus ada di `GET /sekolah` (kalau tidak `400`). Email tidak bisa diubah lewat profil (dipakai untuk masuk). Mapel yang diajar guru = daftar `GET /mapel` miliknya, tidak disimpan terpisah di profil.

`tipe` notifikasi: `sesi_dibuat` · `sesi_selesai` · `soal_perlu_review` · `soal_baru` · `smartboard_terhubung` · `siswa_bergabung`. Waktu relatif ("10 menit lalu") dihitung frontend dari `createdAt`. Angka di lonceng = jumlah `dibaca: false`; dashboard memanggil `baca-semua` saat lonceng dibuka, jadi status baca sama di semua perangkat guru.

Laporan kelas (`GET /laporan/kelas/:id`) hanya menghitung anggota kelas; laporan sesi memuat semua pemain termasuk tamu.

### 3.11 Siswa (aplikasi Android)

Semua endpoint di bawah memakai `siswaToken`, kecuali daftar & masuk.

**Pintu `/api/mobile`** (pedoman dosen). Aplikasi siswa sebaiknya memakai alamat ini. Controllernya sama dengan alamat lama, jadi body dan response identik; alamat lama tetap berlaku.

| `/api/mobile/...` | Sama dengan | Status |
|---|---|---|
| `POST /mobile/daftar` | `POST /siswa/daftar` | jalan |
| `POST /mobile/masuk` | `POST /siswa/masuk` | jalan (email + kata sandi, **atau** kode kelas + NIS) |
| `GET` / `PUT /mobile/me` | `/siswa/me` | jalan |
| `POST` / `DELETE /mobile/kelas` | `/siswa/kelas` | jalan |
| `GET` / `POST` / `DELETE /mobile/tim` | `/siswa/tim` | jalan |
| `POST /mobile/sesi/gabung` | `POST /sesi/join` | jalan |
| `GET /mobile/beranda` | `GET /siswa/beranda` | jalan |
| `GET /mobile/latihan`, `GET /mobile/latihan/:id/soal`, `POST /mobile/latihan/:id/hasil` | `/siswa/latihan...` | jalan |
| `GET /mobile/peringkat` | `GET /siswa/peringkat` | jalan |

Perbedaan dengan contoh di pedoman dosen: cara masuk utama tetap **email + kata sandi** (siswa mendaftar sendiri), kode kelas + NIS disediakan sebagai cara kedua; latihan dikirim **sekali di akhir** (`/latihan/:id/hasil`), bukan per jawaban.

**Akun, kelas & tim**

| Method | Path | Auth | Body / Query | Response `data` | Galat |
|---|---|---|---|---|---|
| POST | `/siswa/daftar` | - | `{ nama, email, password }` | `{ token, akun }` | 400 validasi (nama ≥ 3, email valid, password ≥ 8) · 409 email sudah terdaftar |
| POST | `/siswa/masuk` | - | `{ email, password }` **atau** `{ kodeKelas, nis }` | `{ token, akun }` | 401 "Email atau kata sandi salah" · 404 "Kode kelas atau NIS tidak ditemukan" · 409 NIS dobel di kelas itu |
| GET | `/siswa/me` | siswa | - | `AkunSiswa` | 401 token kedaluwarsa |
| PUT | `/siswa/me` | siswa | `{ nama }` | `AkunSiswa` | |
| POST | `/siswa/kelas` | siswa | `{ kodeKelas }` | `AkunSiswa` (kelas terisi, `tim` dikosongkan) | 404 kode tidak ditemukan |
| DELETE | `/siswa/kelas` | siswa | - | `AkunSiswa` (kelas & tim `null`) | |
| GET | `/siswa/tim` | siswa | - | `Tim[]` di kelas siswa | 409 belum punya kelas |
| POST | `/siswa/tim` | siswa | `{ timId }` | `AkunSiswa` | 409 belum punya kelas · 400 `timId` bukan A–D |
| DELETE | `/siswa/tim` | siswa | - | `AkunSiswa` (`tim: null`) | |

**Beranda**

| Method | Path | Auth | Response `data` |
|---|---|---|---|
| GET | `/siswa/beranda` | siswa | `{ sesiLive: SesiGame[], statistik: { poinMinggu, peringkatKelas, akurasi }, latihanTerakhir: [...] }` |

`sesiLive`: sesi `siap`/`berjalan` di kelas siswa (bisa langsung gabung tanpa scan QR). `poinMinggu` = poin sejak Senin 00:00 WIB; `peringkatKelas` = rank mingguan (`null` kalau belum punya kelas); `akurasi` 0–1 dari semua jawaban game + latihan (`null` kalau belum pernah menjawab).
`latihanTerakhir`: 3 percobaan terbaru `[{ latihanId, judul, skor, poinBaru, createdAt }]`.

**Latihan mandiri** (dibuat guru di §3.12, aturan poin di §5)

| Method | Path | Auth | Body | Response `data` |
|---|---|---|---|---|
| GET | `/siswa/latihan` | siswa | - | latihan berstatus `terbit` untuk kelas siswa: `LatihanSiswa[]` (siswa tanpa kelas → `[]`) |
| GET | `/siswa/latihan/:id/soal` | siswa | - | `Soal[]` **lengkap dengan** `kunci` & `pembahasan`, urut sesuai pilihan guru |
| POST | `/siswa/latihan/:id/hasil` | siswa | `{ jawaban: [{ soalId, opsi, keyakinan, pakaiPetunjuk, detik }] }` | `{ skor, poin, poinBaru, perLevel, umpanBalik }` — server **menghitung ulang** poin dari jawaban mentah |

`LatihanSiswa`:
```json
{
  "id": 4, "judul": "Latihan Barisan dan Deret",
  "mapel": { "id": 1, "nama": "Matematika" }, "bab": { "id": 2, "nomor": 2, "nama": "Barisan dan Deret" },
  "jumlahSoal": 4, "levelRentang": "C2–C4", "kesulitan": "sedang", "izinkanPetunjuk": true, "tenggat": null,
  "status": "baru", "skorTerbaik": null, "percobaan": 0
}
```
`status` di sisi siswa: `baru` (belum pernah dikirim) · `selesai` (sudah pernah dikirim). Progres "lanjutkan" disimpan di HP.
Latihan `draft`/`ditutup` atau bukan untuk kelas siswa → 404 di `/soal` dan `/hasil`. Siswa tanpa kelas → 409.

Contoh response `POST /siswa/latihan/4/hasil` (201):
```json
{
  "data": {
    "skor": 75, "poin": 45, "poinBaru": 45,
    "perLevel": [{ "level": "C2", "benar": 2, "total": 2 }, { "level": "C4", "benar": 1, "total": 2 }],
    "umpanBalik": { "yakinTapiSalah": [2], "raguTapiBenar": [], "pesan": "1 soal kamu yakini tapi salah. Baca lagi pembahasannya, mungkin ada konsep yang tertukar." }
  },
  "pesan": "Hasil tersimpan, +45 poin"
}
```
`opsi` = satu huruf; soal yang tidak dikirim dihitung salah; `pakaiPetunjuk` diabaikan kalau latihan tidak mengizinkan petunjuk; `keyakinan` = `ragu` · `cukup` · `yakin`.

**Peringkat**

| Method | Path | Auth | Query | Response `data` |
|---|---|---|---|---|
| GET | `/siswa/peringkat` | siswa | `?periode=minggu\|bulan&jenis=siswa\|tim` | `{ peringkat: [{ id, nama, maskot?, poin, perubahan }], saya: { rank, poin, selisihKeAtas } }` |

409 jika siswa belum punya kelas (peringkat kelas butuh kelas). Bawaan `periode=minggu`, `jenis=siswa`. Untuk `jenis=tim`, `id` = `timId` (`"A"`–`"D"`), `saya` = tim siswa (`null` kalau belum punya tim). Poin sama → rank sama.

### 3.12 Latihan mandiri (guru)

| Method | Path | Auth | Body / Query | Response `data` |
|---|---|---|---|---|
| GET | `/latihan` | guru | `?status=&kelasId=` | `Latihan[]` milik guru (dengan `ringkasan`) |
| POST | `/latihan` | guru | `{ judul?, babId, soalIds, kelasIds, izinkanPetunjuk?, tenggat?, status? }` | `Latihan` (`status` default `draft`; kirim `terbit` untuk langsung terbit) |
| GET | `/latihan/:id` | guru | - | `Latihan` + `soal: Soal[]` |
| PUT | `/latihan/:id` | guru | sama dengan POST | `Latihan`. `soalIds` hanya boleh diubah selama belum ada siswa yang mengirim hasil, kalau tidak → 409 |
| PATCH | `/latihan/:id/status` | guru | `{ status }` (`terbit` / `ditutup` / `draft`) | `Latihan` |
| DELETE | `/latihan/:id` | guru | - | `{ ok: true }` (hasil siswa ikut terhapus, poin yang sudah didapat tetap) |
| GET | `/laporan/latihan/:id` | guru | - | hasil latihan, lihat contoh |

Validasi `POST /latihan`:
- `babId` wajib; `soalIds` minimal 1, semua milik bab itu, `direview`, dan bertipe `pilihan_ganda`/`benar_salah` → kalau tidak 400
- `kelasIds` minimal 1 kelas milik guru
- `judul` kosong → diisi `"Latihan <nama bab>"`

Contoh `GET /laporan/latihan/4`:
```json
{
  "data": {
    "latihan": { "id": 4, "judul": "Latihan Barisan dan Deret", "status": "terbit", "jumlahSoal": 4 },
    "ringkasan": { "siswaMengerjakan": 3, "totalSiswa": 5, "rataSkor": 75, "totalPercobaan": 4, "yakinTapiSalah": 2 },
    "perSiswa": [
      { "siswaId": 1, "nama": "Alya Putri", "kelas": "XI IPA 2", "percobaan": 2, "skorTerbaik": 100, "skorTerakhir": 100, "poin": 55, "yakinTapiSalah": 0, "terakhirAt": "2026-12-09T09:00:00.000Z" }
    ],
    "belumMengerjakan": [{ "siswaId": 5, "nama": "Eka Wijaya", "kelas": "XI IPA 2" }],
    "perSoal": [
      { "soalId": 2, "teks": "Suku ke-3 dan ...", "tipeSoal": "pilihan_ganda", "levelBloom": "C4", "kunci": "B", "dijawab": 4, "persenBenar": 0.5, "yakinTapiSalah": 1, "pakaiPetunjuk": 1, "distribusi": { "A": 1, "B": 2, "C": 1, "D": 0 } }
    ]
  }
}
```
`perSiswa` & `perSoal` dihitung dari **percobaan terakhir** tiap siswa (`skorTerbaik` dari semua percobaan).

---

## 4. Event Socket

Daftar event realtime ada di **[EVENTS.md](EVENTS.md)**. Nama event & payload **mengikuti pedoman dosen** (`room:join`, `question:show`, `answer:submit`, `answer:result`, `leaderboard:update`, `sawah:pick`, `game:end`, dst.), ditambah beberapa event tambahan DOLAN.

---

## 5. Aturan latihan mandiri & peringkat

Latihan mandiri **disusun guru** di CMS (§3.12) dan dikerjakan siswa sendiri di HP (tanpa smartboard).

| Level Bloom | Poin benar | Poin benar + pakai petunjuk |
|---|---|---|
| C1–C2 | 10 | 5 |
| C3 | 15 | 8 |
| C4–C6 | 20 | 10 |

- Salah = 0 poin. `skor` latihan = persentase jawaban benar (0–100).
- Poin satu soal hanya dihitung **sekali per periode minggu**; mengulang latihan tetap menaikkan `skor` terbaik, tapi `poinBaru` hanya dari soal yang belum pernah benar minggu ini.
- `keyakinan` tidak mengubah poin; dipakai untuk `umpanBalik` metakognisi (yakin tapi salah = miskonsepsi, ragu tapi benar = perlu penguatan) dan untuk laporan guru.
- Server **selalu menghitung ulang** dari `jawaban` mentah; angka poin dari HP diabaikan.

**Poin peringkat** (`GET /siswa/peringkat`) = poin latihan mandiri + poin game di periode itu. Poin game dicatat saat sesi selesai, hanya untuk anggota kelas (bukan tamu):

| Template | Poin game |
|---|---|
| Speed Clash | skor akhir |
| Coin Wager | koin di atas modal 1000 (rugi = 0) |
| Rebut Sawah | 100 per jawaban benar saat giliran timnya |

Peringkat tim = jumlah poin anggota tim. Minggu dimulai Senin 00:00 WIB.
`perubahan` = selisih rank dibanding periode sebelumnya (positif = naik).

---

## Riwayat perubahan

| Versi | Tanggal | Perubahan |
|---|---|---|
| v0.17 | 2026-12-10 | **Event socket memakai nama & payload pedoman dosen** (EVENTS.md §1): `room:join { kodeRoom, token }` (HP bisa masuk sesi langsung lewat socket), `room:player-joined`, `game:start`, `question:show { nomor, teks, opsi, durasiDetik }` (soal tidak lagi bersarang di `soal`), `answer:submit`, `answer:count`, `answer:reveal`, `answer:result { benar, poin, kunci, pembahasan }` (menggantikan `soal:reveal` + `jawaban:hasil`), `leaderboard:update` jadi **array** `[{ nama, poin }]` (`skor` → `poin`), `sawah:pick { baris, kolom }` dari **HP kapten** (host tetap boleh), `sawah:update { petak, timGiliran }`, `question:next`, `game:end { juara, skorAkhir }`. Event tambahan: `room:host`, `room:state`, `room:players`, `answer:ack`. Nama lama (`host:*`, `siswa:join`, `soal:*`, `jawaban:*`, `grid:*`, `sesi:state`, `sesi:pemain`, `sesi:end`) dihapus. REST: `SesiGame.kodeRoom` (alias `kodeRuang`), `POST /sesi/join` menerima `kodeRoom`; peringkat tim Rebut Sawah di laporan memakai `poin` (sebelumnya `skor`) |
| v0.1 | 2026-12-01 | Draft pertama: auth, pairing, kelas/siswa, soal, sesi, laporan, socket |
| v0.2 | 2026-12-01 | Menyesuaikan UI minggu 1: `opsi` jadi object `{A,B,C,D}`; kode pairing 6 karakter tanpa strip; `Kelas.waliKelas`; `SesiGame` punya `kelasId/mapelId/babId`, `selesaiAt`, `pemenang`; template punya `id` (enum), `kode` (singkatan), `badge`; `POST /sesi` menerima `tampilkan`; `GET /smartboard/status`; notifikasi `soal_baru` |
| v0.3 | 2026-12-01 | Alur sistem (bagian 0); `SesiGame.tampilAt` & `pemain`; validasi `POST /sesi` (soal direview) & `POST /sesi/join`; format QR gabung `DOLAN-JOIN:<kodeRuang>`; notifikasi `sesi_dibuat` |
| v0.4 | 2026-12-01 | Tipe soal `benar_salah` & `pilihan_ganda_kompleks` (bentuk `opsi`/`kunci` per tipe); bank soal per paket: `GET /soal/paket`; filter `tipeSoal`; `jawaban:submit` menerima array |
| v0.5 | 2026-12-01 | Aturan main per template: Speed Clash & Coin Wager **individu**, Territory Grid **tim** (tim sungai dari siswa yang gabung); reveal saat waktu habis / semua menjawab; `taruhan` di `jawaban:submit` Coin Wager |
| v0.6 | 2026-12-01 | Maskot hewan: enum `maskot`, `POST /sesi/join` menerima `maskot`, `pemain[].maskot`; maskot ikut di peringkat & laporan |
| v0.7 | 2026-12-01 | `SesiGame.durasiSoal` (durasi seragam per sesi), `PATCH /sesi/:id`; `soal:reveal.alasan` |
| v0.16 | 2026-12-10 | Melengkapi pedoman dosen: `Kelas.tahunAjaran`, `SesiGame.nama` (`POST /sesi { nama? }`), `Siswa.loginTerakhir`, `AkunSiswa.nis`; **masuk dengan kode kelas + NIS**. Server untuk **latihan mandiri guru** (§3.12), **laporan sesi/kelas** dengan **akurasi per level Bloom**, beranda/latihan/peringkat siswa (tidak ada lagi 501). Poin game dicatat ke peringkat. **Wasit Rebut Sawah** di server (`grid:state` / `grid:pick` / `grid:update`, lihat EVENTS.md). Seed: 20 siswa ber-NIS, 3 bab siap main |
| v0.15 | 2026-12-10 | Menyesuaikan pedoman dosen. **Format response jadi `{ data, pesan }`** untuk berhasil maupun gagal (galat: `{ data: null, pesan, errors? }`, sebelumnya `{ message }`); event socket `error` jadi `{ code, pesan }`. **Urutan tim: C = Lematang, D = Musi** (sebelumnya tertukar) + warna tim tetap. Pintu **`/api/mobile/*`** untuk aplikasi siswa. Port API **3000** (sebelumnya 5000). Event realtime dipindah ke `EVENTS.md`; koleksi Postman `dolan.postman_collection.json`. Status 501 untuk endpoint yang belum dibuat |
| v0.14 | 2026-12-10 | Wasit Speed Clash & Coin Wager di server. Guru bisa jadi host (mode presentasi). Semua event sesi membawa `sesiId`; `soal:show.serverNow`; `sesi:state.fase` + `reveal`/`leaderboard` untuk konek ulang; `leaderboard:update` ke host membawa `benar` & `ronde`; `jawaban:ack` bisa `diterima: false`; kode error game; `GET /smartboard/sesi?status=`. Territory Grid belum didukung server |
| v0.13 | 2026-12-09 | Smartboard & sesi dipasang di backend (REST + socket lobi). Event baru `smartboard:putus`, `sesi:diubah`, `sesi:dihapus`; `sesi:pemain` membawa `sesiId` dan juga dikirim ke dashboard guru. `namaRuang` di `/smartboard/login`, `smartboardId` opsional di `/tampilkan`, kode QR utuh diterima di connect & join, aturan pemenang & tim otomatis |
| v0.12 | 2026-12-09 | Notifikasi dipasang di backend: `GET /notifikasi?limit=`, `PATCH /notifikasi/baca-semua`; lonceng memakai `dibaca` dari server |
| v0.11 | 2026-12-09 | Bank soal dipasang di backend: `statusReview` opsional di POST/PUT, `PATCH /soal/:id/review` menerima `{ statusReview? }` untuk menandai atau membatalkan review, `DELETE /soal/:id` → 409 kalau soal sudah dipakai sesi/latihan, soal dibatasi ke mapel milik guru |
| v0.10 | 2026-12-09 | `GET /sekolah`; `PUT /pengaturan/profil` menerima `sekolahId`. Contoh `/templates` disamakan dengan server (badge, deskripsi) dan ditegaskan sebagai satu-satunya sumber daftar template |
| v0.9 | 2026-12-09 | **Kelola mapel & bab**: mapel milik guru; `POST/PUT/DELETE /mapel`, `PUT /mapel/:id/bab/urutan`, `PUT/DELETE /bab/:id`; `POST /mapel/:id/bab` `nomor` opsional; hapus hanya kalau kosong (409). `Bab.nama` tanpa awalan "Bab N:" |
| v0.8 | 2026-12-09 | Integrasi aplikasi Android. Backend resmi = `api/` port 5000. **Akun siswa** (`/siswa/daftar`, `/siswa/masuk`, `/siswa/me`); `siswaToken` dari login, `sesiToken` dari `POST /sesi/join` khusus socket. `POST /sesi/join` jadi `{ kodeRuang, maskot }` + auth siswa (tanpa `siswaId`). Siswa **tamu** boleh ikut sesi (`pemain[].tamu`, `asal`); sesi `selesai` → 409. `Kelas.kodeKelas` + QR `DOLAN-KELAS:`, `POST /kelas/:id/kode-baru`, siswa gabung kelas sendiri; guru tidak membuat siswa lagi. **Tim tetap per kelas** (`/siswa/tim`, `GET /kelas/:id/tim`); Territory Grid: host memilih petak, jawaban tim = suara terbanyak. `SesiGame.guru`, `Guru.sekolah`. Socket: `sesi:state` untuk konek ulang, `jawaban:hasil.peringkat`, `sesi:end.peringkatSaya`, `leaderboard:update.sebelum`, `soal:show.timAktif`. Endpoint siswa: beranda, latihan mandiri, peringkat (§5). **Latihan dibuat guru** (objek `Latihan`, §3.12 `/latihan`, `/laporan/latihan/:id`); siswa mengakses lewat `/siswa/latihan/:id` |
