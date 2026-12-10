# DOLAN — Digital Olah Logika Ajar Nusantara

Platform game edukasi berbasis kuis untuk kelas SMA/SMK. Guru menyusun soal per bab di **dashboard**, kelas bertanding di **smartboard** (atau proyektor), dan siswa bermain lewat **aplikasi Android** (menyusul).

- Frontend: React 18 + Vite + React Router
- Backend: Express + socket.io (kerangka, dikerjakan sesuai [docs/API.md](docs/API.md))
- Kontrak API & alur sistem: [docs/API.md](docs/API.md) · event realtime: [docs/EVENTS.md](docs/EVENTS.md) · koleksi Postman: `docs/dolan.postman_collection.json`
- Pembagian tugas tim: [TASKS.md](TASKS.md)

## Alur singkat

1. Guru login → menyusun **bank soal** per paket (mapel → bab) dengan 3 tipe soal: pilihan ganda, benar/salah, pilih lebih dari satu.
2. Guru membuat **sesi game** (kelas, bab, template, mode, durasi per soal) lalu menampilkannya:
   - di **smartboard** yang sudah di-pairing dengan kode/QR, atau
   - langsung di **layar ini** (mode presentasi, tanpa smartboard).
3. **Lobi** menampilkan QR `DOLAN-JOIN:<kodeRuang>`; siswa scan dari aplikasi dan memilih maskot.
4. Permainan: soal tampil bersih → jawaban dibuka (waktu habis / semua siswa menjawab) → peringkat bergerak.
5. Podium juara 1–3, hasil per siswa masuk ke **Laporan**.

Template game: **Speed Clash** (individu, makin cepat benar makin besar poin), **Coin Wager** (individu, taruhan koin), **Territory Grid** (tim, rebut petak sawah).

## Struktur

```
Dolan-cms/
├── client/                         # React + Vite (port 5173)
│   ├── eslint.config.js
│   └── src/
│       ├── main.jsx, App.jsx
│       ├── routes/                 # AppRoutes, dashboardRoutes, smartboardRoutes
│       ├── layouts/                # Dashboard, Smartboard, Presentasi (tanpa smartboard)
│       ├── context/                # auth (login guru), arena (alamat lobi/game per mode)
│       ├── pages/
│       │   ├── auth/               # login guru
│       │   ├── dashboard/          # beranda, bank-soal, sesi-game, kelas-siswa, laporan, pengaturan
│       │   └── smartboard/         # login (pairing), beranda, lobi, host
│       ├── games/
│       │   ├── shared/             # KuisIndividu, useRondeKuis, PeringkatBergerak, GameShared (podium, opsi, timer)
│       │   ├── speed-clash/        # individu
│       │   ├── coin-wager/         # individu
│       │   └── territory-grid/     # tim
│       ├── components/             # komponen khusus dashboard & smartboard
│       ├── services/
│       │   ├── dashboard/          # service dashboard + data awal
│       │   ├── smartboard/         # service smartboard
│       │   ├── mock/               # pengganti backend sementara (db bersama di localStorage, pairing)
│       │   ├── api.js, socket.js   # klien REST & socket.io untuk integrasi backend
│       ├── utils/                  # aturan tipe soal & skor, maskot
│       └── styles/global.css       # tema smartboard / arena
├── api/                            # Express + MySQL + socket.io (port 3000)
│   ├── database/                   # schema.sql & seed.sql
│   └── src/ (config, routes, controllers, models, services, middleware, realtime, utils)
├── docs/API.md                     # kontrak REST (format { data, pesan })
├── docs/EVENTS.md                  # event Socket.io
├── docs/dolan.postman_collection.json  # koleksi Postman (impor ke Postman)
└── TASKS.md
```

> **Catatan mock:** sebelum backend selesai, data disimpan di `localStorage` lewat `client/src/services/mock/`. Dashboard dan smartboard di browser yang sama memakai data yang sama. Saat integrasi, service cukup diganti memanggil `api.js` / `socket.js` sesuai [docs/API.md](docs/API.md).

## Menjalankan

```bash
# frontend
cd client
npm install
npm run dev        # http://localhost:5173
npm run lint       # cek kode (ESLint)
npm run build      # build produksi

# backend (terminal lain)
cd api
cp .env.example .env   # isi DB_* & JWT_SECRET; impor database/schema.sql lalu seed.sql ke MySQL
npm install
npm run dev        # http://localhost:3000/api/health
```

Halaman utama:
- `/dashboard` — dashboard guru (login dummy: email & kata sandi apa saja)
- `/smartboard` — layar kelas (pairing dengan kode dari dashboard → menu Sesi game)
