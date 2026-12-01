# Kontrak API: ASALink Arena

Pemilik: **Cahya**. Dokumen ini jadi acuan Ardy (dashboard) dan Audy (smartboard) untuk membuat data dummy sebelum backend selesai.

- Base URL REST: `/api`
- Realtime: socket.io di origin yang sama (`/socket.io`)
- Semua body & response berformat JSON
- Status kontrak: **v0.1 (draft)**. Perubahan dicatat di bagian [Changelog](#changelog).

---

## 1. Konvensi Umum

### Autentikasi

Ada 3 jenis token (JWT), dikirim lewat header:

```
Authorization: Bearer <token>
```

| Token | Didapat dari | Dipakai oleh |
|---|---|---|
| `guruToken` | `POST /auth/login` | Dashboard guru |
| `smartboardToken` | pairing / `POST /smartboard/login` | Smartboard |
| `siswaToken` | `POST /sesi/join` | Aplikasi siswa (HP) |

Kolom **Auth** di setiap endpoint: `-` (tanpa token), `guru`, `smartboard`, `siswa`.

### Format response sukses

```json
{ "data": { } }
```

Untuk list dengan pagination:

```json
{
  "data": [ ],
  "meta": { "page": 1, "limit": 10, "total": 57, "totalPages": 6 }
}
```

### Format response error

```json
{
  "message": "Validasi gagal",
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
| `tipeSoal` | `pilihan_ganda` |
| `levelBloom` | `C1` `C2` `C3` `C4` `C5` `C6` (C4–C6 = HOTS) |
| `kesulitan` | `mudah` `sedang` `sulit` |
| `statusReview` | `draft` `direview` |
| `template` | `speed_clash` `territory_grid` `coin_wager` |
| `mode` | `latihan` (semua siswa main sampai akhir) · `arena` (eliminasi + revival) |
| `statusSesi` | `siap` `berjalan` `selesai` |
| `opsi` | `A` `B` `C` `D` |

Format tanggal: ISO 8601 (`2026-12-01T08:00:00.000Z`).

---

## 2. Objek Data

### Guru
```json
{ "id": 1, "nama": "Bu Rina", "email": "rina@sekolah.sch.id", "foto": null }
```

### Kelas
```json
{ "id": 1, "nama": "XI IPA 2", "jumlahSiswa": 32 }
```

### Siswa
```json
{ "id": 10, "kelasId": 1, "nama": "Raka", "nis": "2023001" }
```

### Mapel & Bab
```json
{ "id": 1, "nama": "Matematika" }
{ "id": 3, "mapelId": 1, "nomor": 3, "nama": "Barisan dan deret" }
```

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
  "opsi": [
    { "label": "A", "teks": "100" },
    { "label": "B", "teks": "110" },
    { "label": "C", "teks": "120" },
    { "label": "D", "teks": "90" }
  ],
  "kunci": "B",
  "pembahasan": "S10 = 10/2 × (2×2 + 9×2) = 5 × 22 = 110",
  "statusReview": "direview",
  "createdAt": "2026-12-01T08:00:00.000Z"
}
```

> **Penting:** ke smartboard & siswa, soal dikirim **tanpa** `kunci` dan `pembahasan` sampai jawaban dibuka.

### Sesi Game
```json
{
  "id": 7,
  "kelas": { "id": 1, "nama": "XI IPA 2" },
  "mapel": { "id": 1, "nama": "Matematika" },
  "bab": { "id": 3, "nama": "Barisan dan deret" },
  "template": "speed_clash",
  "mode": "latihan",
  "jumlahSoal": 10,
  "kodeRuang": "482913",
  "status": "siap",
  "smartboardId": null,
  "createdAt": "2026-12-01T08:00:00.000Z"
}
```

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
Salah password → 401 `{ "message": "Email atau kata sandi salah" }`

### 3.3 Smartboard & pairing

Alur pairing (QR / kode):
1. Smartboard memanggil `POST /smartboard/pairing` → dapat `kode` (berlaku 60 detik) lalu menampilkannya sebagai QR + teks.
2. Smartboard konek socket dan emit `pairing:wait` dengan `pairingId`.
3. Guru di dashboard memasukkan kode → `POST /smartboard/connect`.
4. Server emit `pairing:paired` ke smartboard berisi `smartboardToken`.
5. Kalau kode kedaluwarsa, smartboard minta kode baru (ulang langkah 1).

| Method | Path | Auth | Body | Response `data` |
|---|---|---|---|---|
| POST | `/smartboard/pairing` | - | `{ namaRuang? }` | `{ pairingId, kode, expiresAt }` |
| POST | `/smartboard/connect` | guru | `{ kode }` | `{ smartboard }` |
| POST | `/smartboard/login` | - | `{ email, password }` (akun guru) | `{ token, guru, smartboard }` |
| GET | `/smartboard/me` | smartboard | - | `{ smartboard, guru, kelasAktif }` |
| POST | `/smartboard/disconnect` | guru / smartboard | - | `{ ok: true }` |

Contoh `POST /smartboard/pairing` → 200:
```json
{ "data": { "pairingId": "pr_8f2a", "kode": "K7Q-29D", "expiresAt": "2026-12-01T08:01:00.000Z" } }
```
Kode salah / kedaluwarsa di `/smartboard/connect` → 404 `{ "message": "Kode tidak valid atau sudah kedaluwarsa" }`

### 3.4 Kelas & siswa

| Method | Path | Auth | Body / Query | Response `data` |
|---|---|---|---|---|
| GET | `/kelas` | guru | - | `Kelas[]` |
| POST | `/kelas` | guru | `{ nama }` | `Kelas` |
| GET | `/kelas/:id` | guru | - | `Kelas` |
| PUT | `/kelas/:id` | guru | `{ nama }` | `Kelas` |
| DELETE | `/kelas/:id` | guru | - | `{ ok: true }` |
| GET | `/kelas/:id/siswa` | guru | `?q=&page=&limit=` | `Siswa[]` + `meta` |
| POST | `/kelas/:id/siswa` | guru | `{ nama, nis }` | `Siswa` |
| PUT | `/siswa/:id` | guru | `{ nama, nis }` | `Siswa` |
| DELETE | `/siswa/:id` | guru | - | `{ ok: true }` |

### 3.5 Mapel & bab

| Method | Path | Auth | Body | Response `data` |
|---|---|---|---|---|
| GET | `/mapel` | guru | - | `Mapel[]` |
| GET | `/mapel/:id/bab` | guru | - | `Bab[]` |
| POST | `/mapel/:id/bab` | guru | `{ nomor, nama }` | `Bab` |

### 3.6 Bank soal

| Method | Path | Auth | Body / Query | Response `data` |
|---|---|---|---|---|
| GET | `/soal` | guru | `?mapelId=&babId=&levelBloom=&kesulitan=&statusReview=&q=&page=&limit=` | `Soal[]` + `meta` |
| GET | `/soal/stats` | guru | - | lihat contoh di bawah |
| GET | `/soal/:id` | guru | - | `Soal` |
| POST | `/soal` | guru | `Soal` tanpa `id`, `statusReview`, `createdAt` | `Soal` |
| PUT | `/soal/:id` | guru | sama dengan POST | `Soal` |
| PATCH | `/soal/:id/review` | guru | - | `Soal` (statusReview = `direview`) |
| DELETE | `/soal/:id` | guru | - | `{ ok: true }` |

Validasi `POST /soal`:
- `teks` wajib, `opsi` tepat 4 item (A–D) dan tidak kosong
- `kunci` salah satu dari A–D
- `durasi` 10–300 detik
- `babId` harus milik `mapelId`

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
    { "kode": "speed_clash", "nama": "Speed Clash", "deskripsi": "Tercepat menjawab benar dapat poin terbanyak.", "level": "C1–C3", "jenis": "individu", "status": "mvp" },
    { "kode": "territory_grid", "nama": "Territory Grid", "deskripsi": "Tim merebut petak papan di smartboard.", "level": "C3–C5", "jenis": "tim", "status": "bonus" },
    { "kode": "coin_wager", "nama": "Coin Wager", "deskripsi": "Siswa mempertaruhkan koin sesuai keyakinan.", "level": "C4–C6", "jenis": "metakognisi", "status": "segera" }
  ]
}
```

### 3.8 Sesi game

| Method | Path | Auth | Body / Query | Response `data` |
|---|---|---|---|---|
| GET | `/sesi` | guru | `?status=&kelasId=&page=&limit=` | `SesiGame[]` + `meta` |
| POST | `/sesi` | guru | `{ kelasId, babId, jumlahSoal, template, mode }` | `SesiGame` (status `siap`) |
| GET | `/sesi/:id` | guru / smartboard | - | `SesiGame` |
| POST | `/sesi/:id/tampilkan` | guru | `{ smartboardId }` | `SesiGame` (lalu server emit `sesi:tampil` ke smartboard) |
| POST | `/sesi/:id/akhiri` | guru / smartboard | - | `SesiGame` (status `selesai`) |
| DELETE | `/sesi/:id` | guru | - | `{ ok: true }` (hanya jika status `siap`) |
| GET | `/smartboard/sesi` | smartboard | - | `SesiGame[]` status `siap` milik guru yang terhubung |
| POST | `/sesi/join` | - | `{ kodeRuang, siswaId }` | `{ token, sesi, siswa }` |

Validasi `POST /sesi`: jumlah soal di bab tersebut harus ≥ `jumlahSoal`, kalau kurang → 400 `{ "message": "Soal di bab ini hanya 6" }`.

### 3.9 Laporan

| Method | Path | Auth | Response `data` |
|---|---|---|---|
| GET | `/laporan/sesi/:id` | guru | ringkasan 1 sesi |
| GET | `/laporan/kelas/:id` | guru | riwayat sesi + rata-rata per siswa |

Contoh `GET /laporan/sesi/7`:
```json
{
  "data": {
    "sesi": { "id": 7, "template": "speed_clash", "status": "selesai" },
    "ringkasan": { "jumlahPeserta": 32, "rataBenar": 0.72 },
    "peringkat": [ { "siswaId": 10, "nama": "Raka", "skor": 820, "benar": 8 } ],
    "perSoal": [ { "soalId": 101, "persenBenar": 0.81, "distribusi": { "A": 2, "B": 26, "C": 3, "D": 1 } } ]
  }
}
```

### 3.10 Pengaturan & notifikasi

| Method | Path | Auth | Body | Response `data` |
|---|---|---|---|---|
| PUT | `/pengaturan/profil` | guru | `{ nama, foto? }` | `Guru` |
| PUT | `/pengaturan/password` | guru | `{ passwordLama, passwordBaru }` | `{ ok: true }` |
| GET | `/notifikasi` | guru | - | `[{ id, tipe, judul, deskripsi, dibaca, createdAt }]` |
| PATCH | `/notifikasi/:id/baca` | guru | - | `{ ok: true }` |

`tipe` notifikasi: `sesi_selesai` · `soal_perlu_review` · `smartboard_terhubung`

---

## 4. Event Socket

### Koneksi

```js
io({ auth: { token } }) // guruToken / smartboardToken / siswaToken
```

Tanpa token hanya boleh `pairing:wait`. Server memasukkan socket ke room:
- `smartboard:<smartboardId>`, `guru:<guruId>`, `sesi:<sesiId>`

Nama event: `namespace:aksi`. Arah: **C→S** = client ke server, **S→C** = server ke client.

### 4.1 Pairing

| Event | Arah | Payload | Keterangan |
|---|---|---|---|
| `pairing:wait` | smartboard C→S | `{ pairingId }` | Tunggu guru memasukkan kode |
| `pairing:paired` | S→smartboard | `{ token, smartboard, guru }` | Pairing berhasil |
| `pairing:expired` | S→smartboard | `{ pairingId }` | Kode habis, minta kode baru |

### 4.2 Alur sesi (host = smartboard)

| Event | Arah | Payload | Keterangan |
|---|---|---|---|
| `sesi:tampil` | S→smartboard | `{ sesi }` | Guru klik "Tampilkan di smartboard" |
| `host:join` | smartboard C→S | `{ sesiId }` | Smartboard masuk room sesi |
| `siswa:join` | siswa C→S | `{ sesiId }` | Siswa masuk room (setelah `POST /sesi/join`) |
| `sesi:pemain` | S→host | `{ jumlah, pemain: [{ siswaId, nama, tim? }] }` | Daftar pemain berubah |
| `host:start` | smartboard C→S | `{ sesiId }` | Mulai game, status → `berjalan` |
| `soal:show` | S→room | `{ nomor, total, soal, durasi, endsAt }` | `soal` **tanpa** kunci & pembahasan |
| `jawaban:submit` | siswa C→S | `{ soalId, opsi }` | Hanya diterima sebelum `endsAt` |
| `jawaban:ack` | S→siswa | `{ soalId, diterima: true }` | Konfirmasi ke HP siswa |
| `jawaban:progress` | S→host | `{ sudah, total }` | "18 dari 32 siswa sudah menjawab" |
| `host:reveal` | smartboard C→S | `{ sesiId }` | Buka jawaban (otomatis juga saat timer habis) |
| `soal:reveal` | S→room | `{ soalId, kunci, pembahasan, distribusi: { A, B, C, D } }` | |
| `jawaban:hasil` | S→siswa | `{ soalId, benar, poin, skorTotal }` | Hasil pribadi siswa |
| `leaderboard:update` | S→room | `{ peringkat: [{ id, nama, skor }] }` | Top 5 (siswa atau tim) |
| `host:next` | smartboard C→S | `{ sesiId }` | Soal berikutnya |
| `sesi:end` | S→room | `{ peringkat }` | Game selesai, status → `selesai` |
| `error` | S→C | `{ code, message }` | Misal `SESI_TIDAK_DITEMUKAN` |

### 4.3 Khusus Territory Grid

Papan 5×5 = 25 petak, index 0–24. Petak tengah (index 12) = **lumbung padi**, nilai 500.

| Event | Arah | Payload | Keterangan |
|---|---|---|---|
| `grid:state` | S→room | `{ petak: [{ index, nilai, pemilik, status }], giliran: { timId, nama }, musim: { ke, total } }` | Dikirim saat join & setiap perubahan |
| `grid:pick` | smartboard C→S | `{ sesiId, index }` | Tim yang dapat giliran memilih petak → lanjut `soal:show` |
| `grid:update` | S→room | `{ index, pemilik, status }` | Setelah `soal:reveal` |

- `status` petak: `kosong` · `terkunci` (bertanda tunas, harus dibuka) · `dimiliki`
- `pemilik`: `null` atau `{ timId, label: "A" }`

### Skor Speed Clash

`poin = benar ? 100 + round(100 × sisaWaktu / durasi) : 0`

---

## Changelog

| Versi | Tanggal | Perubahan |
|---|---|---|
| v0.1 | 2026-12-01 | Draft pertama: auth, pairing, kelas/siswa, soal, sesi, laporan, socket |
