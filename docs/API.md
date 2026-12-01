# Kontrak API: DOLAN

Pemilik: **Cahya**. Dokumen ini jadi acuan Ardy (dashboard) dan Audy (smartboard) untuk membuat data dummy sebelum backend selesai.

- Base URL REST: `/api`
- Realtime: socket.io di origin yang sama (`/socket.io`)
- Semua body & response berformat JSON
- Status kontrak: **v0.7**. Perubahan dicatat di bagian [Changelog](#changelog).

---

## 0. Alur Sistem

```
GURU (dashboard)            SERVER                     SMARTBOARD (layar kelas)        SISWA (aplikasi mobile)
────────────────            ──────                     ────────────────────────        ───────────────────────
                                                       1. POST /smartboard/pairing
                                                          tampilkan QR + kode pairing
2. ketik kode pairing  ──►  POST /smartboard/connect ──► pairing:paired (masuk beranda)
3. buat sesi           ──►  POST /sesi {tampilkan}   ──► sesi:tampil  -> buka LOBI
                                                          tampilkan QR gabung
                                                          "DOLAN-JOIN:<kodeRuang>"
                                                                                  ◄──  4. scan QR / ketik kode ruang
                            POST /sesi/join          ◄──────────────────────────────────  { kodeRuang, siswaId }
                            sesi:pemain              ──► daftar siswa bertambah
                                                       5. host:start (Mulai)
                            soal:show                ──► soal tampil di layar   ──►  pilihan A–D di HP
                            jawaban:submit           ◄──────────────────────────────────  siswa menjawab
                            soal:reveal / leaderboard:update ──► layar & HP
                                                       6. sesi:end
7. Laporan  ◄──  GET /laporan/sesi/:id  (status selesai, peringkat, pemenang)
```

Status sesi: `siap` (dibuat, siswa boleh gabung) → `berjalan` (host menekan Mulai) → `selesai` (game berakhir, hasil terkunci).
Siswa hanya bisa gabung ke sesi `siap`/`berjalan` dan hanya jika terdaftar di kelas sesi tersebut.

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
| `tipeSoal` | `pilihan_ganda` · `benar_salah` · `pilihan_ganda_kompleks` (jawaban lebih dari satu) |
| `levelBloom` | `C1` `C2` `C3` `C4` `C5` `C6` (C4–C6 = HOTS) |
| `kesulitan` | `mudah` `sedang` `sulit` |
| `statusReview` | `draft` `direview` |
| `template` | `speed_clash` `territory_grid` `coin_wager` |
| `mode` | `latihan` (semua siswa main sampai akhir) · `arena` (eliminasi + revival) |
| `statusSesi` | `siap` `berjalan` `selesai` |
| `opsi` | `A` `B` `C` `D` |
| `maskot` | `komodo` `harimau` `gajah` `orangutan` `badak` `kakaktua` `penyu` `rusa` (hewan Nusantara, dipilih siswa saat gabung) |

Format tanggal: ISO 8601 (`2026-12-01T08:00:00.000Z`).

---

## 2. Objek Data

### Guru
```json
{ "id": 1, "nama": "Bu Rina", "email": "rina@sekolah.sch.id", "foto": null }
```

### Kelas
```json
{ "id": 1, "nama": "XI IPA 2", "waliKelas": "Bu Rina, S.Pd.", "jumlahSiswa": 32 }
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
  "status": "siap",
  "smartboardId": null,
  "tampilAt": null,
  "pemain": [{ "siswaId": 10, "nama": "Raka", "maskot": "komodo", "joinedAt": "2026-12-01T08:02:00.000Z" }],
  "createdAt": "2026-12-01T08:00:00.000Z",
  "selesaiAt": null,
  "pemenang": null
}
```

- `durasiSoal`: `null` = tiap soal memakai durasinya sendiri dari bank soal; angka (5–300 detik) = semua soal di sesi ini memakai durasi yang sama.
- `kodeRuang`: 6 angka, unik di antara sesi yang belum `selesai`.
- `tampilAt`: kapan sesi terakhir dikirim ke smartboard (`POST /sesi/:id/tampilkan` atau `POST /sesi` dengan `tampilkan: true`).
- `pemain`: siswa yang sudah gabung lewat `POST /sesi/join`.
- Untuk sesi `selesai`: `selesaiAt` berisi tanggal dan `pemenang` berisi `{ "nama": "Tim Komering", "skor": 860 }`.
- Soal yang dipakai sesi dipilih server saat sesi dibuat, dari soal bab tersebut yang `statusReview = direview`.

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
1. Smartboard memanggil `POST /smartboard/pairing` → dapat `kode` (berlaku 60 detik) lalu menampilkannya sebagai QR + teks. Smartboard **tidak** mengetik kode apa pun.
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
| GET | `/smartboard/status` | guru | - | `Smartboard` yang terhubung ke guru, atau `{ "terhubung": false }` |
| POST | `/smartboard/disconnect` | guru / smartboard | - | `{ ok: true }` |

Contoh `POST /smartboard/pairing` → 200:
```json
{ "data": { "pairingId": "pr_8f2a", "kode": "K7Q29D", "expiresAt": "2026-12-01T08:01:00.000Z" } }
```

Format `kode`: **6 karakter** huruf besar & angka, tanpa karakter yang mirip (`ABCDEFGHJKLMNPQRSTUVWXYZ23456789`), tanpa tanda strip. QR berisi teks `DOLAN-PAIR:<kode>`.
Kode salah / kedaluwarsa di `/smartboard/connect` → 404 `{ "message": "Kode tidak valid atau sudah kedaluwarsa" }`

### 3.4 Kelas & siswa

| Method | Path | Auth | Body / Query | Response `data` |
|---|---|---|---|---|
| GET | `/kelas` | guru | - | `Kelas[]` |
| POST | `/kelas` | guru | `{ nama, waliKelas? }` | `Kelas` |
| GET | `/kelas/:id` | guru | - | `Kelas` |
| PUT | `/kelas/:id` | guru | `{ nama, waliKelas? }` | `Kelas` |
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
| GET | `/soal` | guru | `?mapelId=&babId=&tipeSoal=&levelBloom=&kesulitan=&statusReview=&q=&page=&limit=` | `Soal[]` + `meta` |
| GET | `/soal/stats` | guru | - | lihat contoh di bawah |
| GET | `/soal/:id` | guru | - | `Soal` |
| POST | `/soal` | guru | `Soal` tanpa `id`, `statusReview`, `createdAt` | `Soal` |
| PUT | `/soal/:id` | guru | sama dengan POST | `Soal` |
| PATCH | `/soal/:id/review` | guru | - | `Soal` (statusReview = `direview`) |
| DELETE | `/soal/:id` | guru | - | `{ ok: true }` |

Validasi `POST /soal`:
- `teks` wajib, `tipeSoal` salah satu dari enum
- `pilihan_ganda`: `opsi` berisi `A`–`D` tidak kosong, `kunci` satu huruf A–D
- `benar_salah`: `opsi` diisi server `{ A: "Benar", B: "Salah" }`, `kunci` `"A"` atau `"B"`
- `pilihan_ganda_kompleks`: `opsi` berisi `A`–`D` tidak kosong, `kunci` array 2–4 huruf unik dari A–D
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
    { "id": "speed_clash", "kode": "SC", "nama": "Speed Clash", "deskripsi": "Tercepat menjawab benar dapat poin terbanyak.", "level": "C1–C3", "jenis": "individu", "badge": "MVP" },
    { "id": "territory_grid", "kode": "TG", "nama": "Territory Grid", "deskripsi": "Tim merebut petak papan di smartboard.", "level": "C3–C5", "jenis": "tim", "badge": "Bonus" },
    { "id": "coin_wager", "kode": "CW", "nama": "Coin Wager", "deskripsi": "Siswa mempertaruhkan koin sesuai keyakinan.", "level": "C4–C6", "jenis": "metakognisi", "badge": "Segera" }
  ]
}
```

### 3.8 Sesi game

| Method | Path | Auth | Body / Query | Response `data` |
|---|---|---|---|---|
| GET | `/sesi` | guru | `?status=&kelasId=&page=&limit=` | `SesiGame[]` + `meta` |
| POST | `/sesi` | guru | `{ kelasId, babId, jumlahSoal, template, mode, durasiSoal?, tampilkan? }` | `SesiGame` (status `siap`). Jika `tampilkan: true`, langsung dikirim ke smartboard yang terhubung |
| GET | `/sesi/:id` | guru / smartboard | - | `SesiGame` |
| PATCH | `/sesi/:id` | guru / smartboard | `{ durasiSoal }` | `SesiGame`. Hanya saat status `siap` (dari lobi, sebelum Mulai); selain itu 409 |
| POST | `/sesi/:id/tampilkan` | guru | `{ smartboardId }` | `SesiGame` (lalu server emit `sesi:tampil` ke smartboard) |
| POST | `/sesi/:id/akhiri` | guru / smartboard | - | `SesiGame` (status `selesai`) |
| DELETE | `/sesi/:id` | guru | - | `{ ok: true }` (hanya jika status `siap`) |
| GET | `/smartboard/sesi` | smartboard | - | `SesiGame[]` status `siap` milik guru yang terhubung |
| POST | `/sesi/join` | - | `{ kodeRuang, siswaId, maskot }` | `{ token, sesi, siswa }` (lalu server emit `sesi:pemain` ke smartboard) |

Validasi `POST /sesi`:
- `babId` wajib dan punya minimal 1 soal `direview`, kalau tidak → 400 `{ "message": "Belum ada soal yang sudah direview di bab ini" }`
- `jumlahSoal` ≥ 1 dan ≤ jumlah soal `direview` di bab, kalau lebih → 400 `{ "message": "Soal siap main di bab ini hanya 6" }`

Validasi `POST /sesi/join`:
- `kodeRuang` milik sesi `siap`/`berjalan`, kalau tidak → 404 `{ "message": "Kode ruang tidak ditemukan atau sesi sudah selesai" }`
- `siswaId` terdaftar di kelas sesi, kalau tidak → 403 `{ "message": "Kamu tidak terdaftar di kelas ini" }`
- Gabung dua kali dengan siswa yang sama → 200, data pemain tidak dobel (maskot boleh diganti)
- `maskot` wajib salah satu dari enum `maskot`. Boleh sama dengan siswa lain, tapi aplikasi sebaiknya menandai maskot yang sudah dipakai di sesi itu

**QR gabung siswa** (tampil di lobi smartboard): teks `DOLAN-JOIN:<kodeRuang>`, contoh `DOLAN-JOIN:482913`.
Aplikasi siswa membaca QR, mengambil `kodeRuang`, lalu memanggil `POST /sesi/join`. Kode ruang yang sama juga bisa diketik manual.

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

`tipe` notifikasi: `sesi_dibuat` · `sesi_selesai` · `soal_perlu_review` · `soal_baru` · `smartboard_terhubung`. Waktu relatif ("10 menit lalu") dihitung frontend dari `createdAt`.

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
| `jawaban:submit` | siswa C→S | `{ soalId, opsi }` | `opsi` = huruf (`"B"`), atau array untuk `pilihan_ganda_kompleks` (`["A","C"]`). Hanya diterima sebelum `endsAt` |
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

### Aturan main per template

| Template | Jenis | Skor |
|---|---|---|
| `speed_clash` | **individu** | `poin = benar ? 100 + round(100 × sisaWaktu / durasi) : 0`. Makin cepat benar, makin besar poinnya |
| `coin_wager` | **individu** | Tiap siswa mulai 1000 koin dan memasang `taruhan` bersama jawabannya. Benar: `+taruhan`, salah: `−taruhan` (minimal 0) |
| `territory_grid` | **tim** | Siswa yang gabung dibagi rata ke 2–4 tim (±2 siswa per tim): Komering, Ogan, Musi, Lematang. Tim bergiliran menjawab; benar = merebut 1 petak. Skor tim = jumlah petak |

Alur satu soal (template individu):
1. `soal:show`: layar hanya menampilkan soal, opsi, timer, dan `jawaban:progress` ("18 dari 32 siswa sudah menjawab"). **Peringkat tidak ditampilkan.**
2. Server membuka jawaban (`soal:reveal`) **otomatis** saat **semua siswa yang gabung sudah menjawab** atau **waktu habis**, atau saat host menekan "Buka jawaban". `soal:reveal` membawa `alasan`: `semua_menjawab` · `waktu_habis` · `host`.
3. Setelah reveal: kunci, `distribusi` jawaban, lalu `leaderboard:update` berisi total skor dan poin ronde ini.

Untuk Coin Wager, `jawaban:submit` membawa taruhan: `{ soalId, opsi, taruhan }`.

Hasil di `GET /laporan/sesi/:id`: template individu berisi baris per siswa (`benar` = jumlah jawaban benar). Territory Grid berisi baris per tim beserta anggotanya.

---

## Changelog

| Versi | Tanggal | Perubahan |
|---|---|---|
| v0.1 | 2026-12-01 | Draft pertama: auth, pairing, kelas/siswa, soal, sesi, laporan, socket |
| v0.2 | 2026-12-01 | Menyesuaikan UI minggu 1: `opsi` jadi object `{A,B,C,D}`; kode pairing 6 karakter tanpa strip; `Kelas.waliKelas`; `SesiGame` punya `kelasId/mapelId/babId`, `selesaiAt`, `pemenang`; template punya `id` (enum), `kode` (singkatan), `badge`; `POST /sesi` menerima `tampilkan`; `GET /smartboard/status`; notifikasi `soal_baru` |
| v0.3 | 2026-12-01 | Alur sistem (bagian 0); `SesiGame.tampilAt` & `pemain`; validasi `POST /sesi` (soal direview) & `POST /sesi/join`; format QR gabung `DOLAN-JOIN:<kodeRuang>`; notifikasi `sesi_dibuat` |
| v0.4 | 2026-12-01 | Tipe soal `benar_salah` & `pilihan_ganda_kompleks` (bentuk `opsi`/`kunci` per tipe); bank soal per paket: `GET /soal/paket`; filter `tipeSoal`; `jawaban:submit` menerima array |
| v0.5 | 2026-12-01 | Aturan main per template: Speed Clash & Coin Wager **individu**, Territory Grid **tim** (tim sungai dari siswa yang gabung); reveal saat waktu habis / semua menjawab; `taruhan` di `jawaban:submit` Coin Wager |
| v0.6 | 2026-12-01 | Maskot hewan: enum `maskot`, `POST /sesi/join` menerima `maskot`, `pemain[].maskot`; maskot ikut di peringkat & laporan |
| v0.7 | 2026-12-01 | `SesiGame.durasiSoal` (durasi seragam per sesi), `PATCH /sesi/:id`; `soal:reveal.alasan` |
