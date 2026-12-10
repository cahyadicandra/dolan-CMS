# Event Realtime (Socket.io): DOLAN

Pemilik: **Cahya**. Pasangan dari [API.md](API.md): REST untuk data yang disimpan, Socket.io untuk hal yang terjadi serentak saat bermain.
Versi kontrak sama dengan API.md (**v0.17**); perubahan dicatat di [Riwayat perubahan API.md](API.md#riwayat-perubahan).

**Nama event dan payload mengikuti pedoman dosen** (STRUKTUR-CODEBASE-DOLAN §8). Field dari pedoman selalu ada dengan nama yang sama.
Server boleh menambah field lain (misalnya `sesiId`, `endsAt`); klien yang hanya membaca field pedoman tetap jalan.
Daftar nama ada di `api/src/realtime/events.js` (`EVENT` = pedoman dosen, `EVENT_TAMBAHAN` = tambahan DOLAN).

- Alamat: origin yang sama dengan API (`http://<host>:3000`, path `/socket.io`)
- Token boleh dikirim saat konek (`io(URL, { auth: { token } })`) atau, untuk HP siswa, di payload `room:join`
- Galat dikirim lewat event `error` berbentuk `{ code, pesan }`

**Dua aturan keamanan (pedoman dosen):**
- Kunci jawaban **tidak pernah** dikirim sebelum jawaban dibuka (`question:show` tanpa kunci; kunci baru ada di `answer:result`).
- Poin dihitung **di server**. HP hanya mengirim pilihan (dan taruhan untuk Coin Wager). `waktuMs` dari HP tidak dipakai; waktu jawab diambil dari jam server.

## 1. Event pedoman dosen

Arah: **HP** = aplikasi siswa, **SB** = smartboard (atau laptop guru di mode presentasi = "host"), **S** = server.

| Event | Arah | Payload pedoman | Tambahan DOLAN | Keterangan |
|---|---|---|---|---|
| `room:join` | HP→S | `{ kodeRoom, token }` | `maskot?` | Siswa masuk sesi. `token` = token siswa dari `/mobile/masuk` (atau token sesi dari `/mobile/sesi/gabung`). Kalau belum terdaftar, server mendaftarkannya (sama dengan `POST /mobile/sesi/gabung`; maskot dipilih otomatis kalau kosong). Dibalas `room:state`. Konek ulang: kirim `room:join` lagi |
| `room:player-joined` | S→SB | `{ nama, tim }` | `sesiId, siswaId, maskot, tamu, jumlah` | Siswa baru masuk sesi. `tim` = `null` untuk template individu |
| `game:start` | SB→S | `{ sesiId }` | | Mulai game, status → `berjalan`. Dikirim dobel pun hanya satu yang berlaku. Coin Wager: koin semua pemain diisi 1000. Rebut Sawah: papan disiapkan dan server kirim `sawah:update` (fase `pilih`); soal tampil setelah `sawah:pick` |
| `question:show` | S→semua | `{ nomor, teks, opsi, durasiDetik }` | `sesiId, soalId, total, tipeSoal, levelBloom, endsAt, serverNow, timAktif?, petak?` | **Tanpa** kunci & pembahasan. `endsAt` dari jam server; klien menghitung mundur dengan selisih `serverNow` − jam lokal. Rebut Sawah: `timAktif { timId, nama }` dan `petak { index, baris, kolom }` |
| `answer:submit` | HP→S | `{ soalId, opsi, waktuMs }` | `taruhan` (Coin Wager) | `opsi` = huruf (`"B"`), atau array untuk `pilihan_ganda_kompleks` (`["A","C"]`). Dibalas `answer:ack` |
| `answer:count` | S→SB | `{ sudah, total }` | `sesiId, soalId` | "18 dari 32 siswa sudah menjawab" |
| `answer:reveal` | SB→S | `{ soalId }` | `sesiId?` | Buka jawaban lebih awal. Server juga membuka sendiri saat semua menjawab atau waktu habis |
| `answer:result` | S→HP | `{ benar, poin, kunci, pembahasan }` | `sesiId, soalId, distribusi, alasan, tim?, skorTotal, peringkat` | Hasil pribadi tiap HP (yang tidak menjawab juga dapat, `benar: false, poin: 0`). Host juga menerima `answer:result` **tanpa** `benar/poin` (kunci, pembahasan, `distribusi { A, B, C, D }`, `alasan` = `semua_menjawab` · `waktu_habis` · `host`). `peringkat` = posisi siswa sekarang (1 = teratas) |
| `leaderboard:update` | S→semua | `[{ nama, poin }]` | tiap baris: `sesiId, id, maskot, poinRonde`; khusus host: `benar, sebelum { rank, poin }, ronde { menjawab, benar, detik, taruhan }` | **Array**, urut poin tertinggi. HP menerima 5 besar; host menerima semua pemain. `sebelum` = posisi & poin sebelum soal ini (animasi naik/turun) |
| `sawah:pick` | HP kapten→S | `{ baris, kolom }` | `index?` (= baris × 5 + kolom) | Kapten tim yang dapat giliran memilih petak → lanjut `question:show`. Host juga boleh mengirim (cadangan kalau HP kapten mati). Lihat §3 |
| `sawah:update` | S→semua | `{ petak, timGiliran }` | `sesiId, kapten, musim, fase, index, tim` | Keadaan papan Rebut Sawah. Lihat §3 |
| `question:next` | SB→S | `{}` | `sesiId?` | Soal berikutnya; setelah soal terakhir = mengakhiri sesi. Rebut Sawah: giliran pindah dan server kirim `sawah:update` (fase `pilih`) |
| `game:end` | S→semua | `{ juara, skorAkhir }` | `sesiId, pemain?, peringkatSaya?` | Game selesai, status → `selesai`. `juara = { nama, poin }` atau `null`. `skorAkhir` = `[{ id, nama, maskot, poin, benar }]`; Rebut Sawah: `skorAkhir` per tim `[{ timId, nama, poin, petak }]` dan peringkat pemain di `pemain`. Ke tiap HP ditambah `peringkatSaya { rank, poin, benar }` |

`sesiId` di event dari host boleh dikosongkan: server memakai sesi terakhir yang dimasuki lewat `room:host`.

## 2. Event tambahan DOLAN

Pedoman dosen tidak menyebut nama event untuk hal-hal di bawah ini.

| Event | Arah | Payload | Keterangan |
|---|---|---|---|
| `room:host` | SB/guru→S | `{ sesiId }` | Host masuk room sesi (pedoman: "smartboard masuk room sebagai host"). Dibalas `room:state` dan `room:players`. Kalau sesi `berjalan` tapi server sempat mati, permainan dilanjutkan dari soal pertama yang belum dijawab |
| `room:state` | S→pengirim | `{ sesiId, status, fase, nomor, total, ...isi question:show?, hasil?, leaderboard?, sawah?, sudah?, sudahJawab?, skorTotal?, peringkat }` | Keadaan terkini untuk host / HP yang baru masuk atau konek ulang. `fase` = `soal` · `reveal` · `jeda` · `pilih` (Rebut Sawah: menunggu kapten memilih petak) · `selesai`. Saat `soal`/`reveal` membawa isi `question:show`; saat `reveal` ada `hasil` (isi `answer:result`), dan khusus host `leaderboard`. Rebut Sawah membawa `sawah` (isi `sawah:update`) |
| `room:players` | S→room & guru | `{ sesiId, jumlah, pemain: PemainSesi[] }` | Daftar pemain lengkap tiap kali berubah (gabung, putus, masuk lagi). Juga dikirim ke room `guru:<guruId>` untuk dashboard |
| `answer:ack` | S→HP | `{ sesiId, soalId, diterima, alasan? }` | Balasan `answer:submit`. `diterima: false` + `alasan` kalau ditolak (soal sudah lewat, sudah menjawab, waktu habis, bukan giliran tim, taruhan tidak valid) |
| `error` | S→C | `{ code, pesan }` | Lihat daftar kode di bawah |
| `pairing:wait` | SB→S | `{ pairingId }` | Tunggu guru memasukkan kode pairing |
| `pairing:paired` | S→SB | `{ token, smartboard, guru }` | Pairing berhasil |
| `pairing:expired` | S→SB | `{ pairingId }` | Kode habis, minta kode baru |
| `smartboard:putus` | S→SB | `{ smartboardId }` | Guru memutus smartboard ini; kembali ke layar pairing |
| `sesi:tampil` | S→SB | `{ sesi }` | Guru klik "Tampilkan di smartboard" |
| `sesi:diubah` | S→room | `{ sesi }` | Durasi sesi diubah (`PATCH /sesi/:id`) |
| `sesi:dihapus` | S→SB | `{ sesiId }` | Guru menghapus sesi `siap` yang sedang tampil |

Kode `error`: `TOKEN_TIDAK_VALID`, `SESI_TIDAK_DITEMUKAN`, `SESI_SELESAI`, `DATA_TIDAK_VALID`, `BUKAN_PEMAIN`, `SUDAH_DI_SESI`, `BELUM_MASUK_ROOM`, `BELUM_TERSEDIA` (template belum didukung server), `BELUM_ADA_PEMAIN`, `TIM_KURANG` (Rebut Sawah butuh ≥ 2 tim berisi), `BUKAN_SAWAH`, `BUKAN_KAPTEN`, `PETAK_TIDAK_VALID`, `MASIH_SOAL` (lanjut sebelum jawaban dibuka), `BELUM_MULAI`.

### Koneksi & room

```js
const socket = io(url, { auth: { token } }); // token boleh kosong untuk HP; dikirim lewat room:join
socket.emit('room:join', { kodeRoom: '482913', token: siswaToken });
```

Server memasukkan socket ke room `smartboard:<id>`, `guru:<id>`, `sesi:<id>`, `siswa:<id>`.
**Koneksi putus & masuk lagi:** HP cukup konek ulang lalu kirim `room:join` yang sama; server membalas `room:state`, jadi HP bisa lanjut di tengah soal tanpa kehilangan poin. Host melakukan hal yang sama dengan `room:host`.

## 3. Rebut Sawah (`territory_grid`)

Papan 5×5 = 25 petak, `baris` & `kolom` 0–4 (`index` = baris × 5 + kolom). Petak tengah (baris 2, kolom 2) = **lumbung padi**, nilai 500.

`sawah:update`:

```json
{
  "petak": [{ "index": 12, "baris": 2, "kolom": 2, "nilai": 500, "status": "dimiliki", "pemilik": { "timId": "A", "label": "A" } }],
  "timGiliran": { "timId": "B", "nama": "Tim Ogan" },
  "sesiId": 7,
  "kapten": { "siswaId": 3, "nama": "Bima Sakti" },
  "musim": { "ke": 2, "total": 5 },
  "fase": "pilih",
  "index": null,
  "tim": [{ "timId": "A", "nama": "Tim Komering", "poin": 500, "petak": 1 }]
}
```

- Dikirim saat `game:start`, saat petak dipilih, setelah jawaban dibuka (petak berubah pemilik), saat giliran pindah, dan ikut `room:state`.
- `status` petak: `kosong` · `terkunci` · `dimiliki`. `pemilik`: `null` atau `{ timId, label }`. `index` = petak yang sedang diperebutkan (`null` saat fase `pilih`).
- **Kapten** = anggota tim yang paling awal bergabung ke sesi. Kapten tim yang dapat giliran memilih petak dari HP (`sawah:pick { baris, kolom }`); anggota lain atau kapten tim lain ditolak `BUKAN_KAPTEN`. Host juga boleh memilih.
- Boleh memilih petak kosong atau milik tim lain (direbut); petak milik tim sendiri ditolak `PETAK_TIDAK_VALID`. `sawah:pick` saat fase `reveal` = sekaligus pindah giliran.
- Tim memakai **tim tetap kelas** (`AkunSiswa.tim`). Siswa tanpa tim dan tamu dibagi otomatis ke tim dengan anggota paling sedikit saat `game:start`. Hanya tim yang punya anggota yang ikut bergiliran.
- Saat giliran tim X, semua anggota tim X menjawab dari HP-nya; jawaban tim = **suara terbanyak** (seri → jawaban yang masuk paling awal). Anggota tim lain melihat soal tanpa bisa menjawab (`answer:ack { diterima: false }`). Jawaban dibuka otomatis saat semua anggota tim aktif sudah menjawab.
- Alur satu giliran: `sawah:update` (fase `pilih`) → kapten `sawah:pick` → `question:show` → jawaban tim → `answer:result` (membawa `tim: { timId, nama, jawaban, benar, index }`) + `leaderboard:update` + `sawah:update` → `question:next` atau langsung `sawah:pick` berikutnya.
- Jumlah giliran = `jumlahSoal` sesi. Juara = tim dengan jumlah nilai petak terbesar. Tiap anggota juga dapat poin pribadi 100 per jawaban benar (dipakai peringkat kelas).

## 4. Aturan main per template

| Template | Jenis | Poin |
|---|---|---|
| `speed_clash` | **individu** | `poin = benar ? 100 + round(100 × sisaWaktu / durasi) : 0`. Makin cepat benar, makin besar poinnya |
| `coin_wager` | **individu** | Tiap siswa mulai 1000 koin dan memasang `taruhan` bersama jawabannya. Benar: `+taruhan`, salah: `−taruhan` (minimal 0) |
| `territory_grid` (Rebut Sawah) | **tim** | Tim tetap kelas (A Komering, B Ogan, C Lematang, D Musi); minimal 2 tim berisi. Poin tim = jumlah nilai petak |

`sisaWaktu` dihitung server: `endsAt − waktu jawaban diterima` (detik, dibulatkan ke bawah). Jawaban setelah `endsAt` ditolak dengan `answer:ack { diterima: false }`. Jawaban kedua untuk soal yang sama juga ditolak.

Alur satu soal (template individu):
1. `question:show`: layar hanya menampilkan soal, opsi, timer, dan `answer:count`. **Peringkat tidak ditampilkan.**
2. Server membuka jawaban **otomatis** saat **semua siswa yang gabung sudah menjawab** atau **waktu habis**, atau saat host mengirim `answer:reveal`.
3. Setelah dibuka: `answer:result` (kunci, pembahasan, hasil pribadi), lalu `leaderboard:update`.

Hasil di `GET /laporan/sesi/:id`: template individu berisi baris per siswa (`benar` = jumlah jawaban benar). Rebut Sawah: tiap baris pemain membawa `tim`, ditambah `tim: [{ timId, nama, poin, petak }]` (peringkat tim dari papan).

---
