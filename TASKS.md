# Pembagian Task: ASALink Arena (Dolan CMS)

Tim: **Cahya** (Backend + Realtime), **Ardy** (Dashboard Guru / CMS), **Audy** (Smartboard + Game)

Aplikasi terdiri dari 2 sisi web:
- **Dashboard guru** (`/dashboard`): CMS bank soal, kelola sesi game, kelas, laporan.
- **Smartboard** (`/smartboard`): layar kelas yang menampilkan sesi game (host view, leaderboard, papan Territory Grid, dll).

> Desain UI di artifact hanya **referensi tampilan**. Ikuti layout & warnanya, tapi isi fitur mengikuti daftar task di bawah.

Prinsip utama: **setiap orang punya folder sendiri.** Kalau perlu mengubah file milik orang lain, bilang ke pemiliknya dulu.

---

## 1. Peta Kepemilikan Folder

| Folder / File | Pemilik | Yang lain |
|---|---|---|
| `server/**` | **Cahya** | Hanya baca |
| `client/src/services/api.js`, `client/src/services/socket.js` | **Cahya** | Hanya pakai (import) |
| `docs/API.md` (REST + event socket) | **Cahya** | Boleh usul |
| `client/src/pages/auth/**` (login guru) | **Ardy** | Tidak |
| `client/src/pages/dashboard/**` | **Ardy** | Tidak |
| `client/src/components/dashboard/**` | **Ardy** | Tidak |
| `client/src/layouts/DashboardLayout.jsx` | **Ardy** | Tidak |
| `client/src/routes/dashboardRoutes.jsx` | **Ardy** | Tidak |
| `client/src/services/dashboard/**` | **Ardy** | Tidak |
| `client/src/context/AuthContext.jsx` | **Ardy** | Hanya pakai |
| `client/src/pages/smartboard/**` | **Audy** | Tidak |
| `client/src/games/**` (Speed Clash, Territory Grid, Coin Wager) | **Audy** | Tidak |
| `client/src/components/smartboard/**` | **Audy** | Tidak |
| `client/src/layouts/SmartboardLayout.jsx` | **Audy** | Tidak |
| `client/src/routes/smartboardRoutes.jsx` | **Audy** | Tidak |
| `client/src/services/smartboard/**` | **Audy** | Tidak |
| `client/src/styles/global.css` (design token) | **Audy** | Usul lewat diskusi |
| `client/src/components/common/**`, `hooks/**`, `utils/**`, `assets/**` | **Bersama** | Lihat §4 |
| `client/package.json`, `server/package.json` | **Bersama** | Lihat §4 |
| `client/src/App.jsx`, `main.jsx`, `routes/AppRoutes.jsx` | **Dikunci** | Ubah hanya dengan kesepakatan tim |

---

## 2. Jobdesk per Orang

### Cahya: Backend (Express) + Database + Realtime (socket.io)

**Area kerja:** `server/`, `docs/API.md`, `client/src/services/api.js`, `client/src/services/socket.js`

- [ ] Pilih database & ORM, setup koneksi di `server/src/config/`
- [ ] Model di `server/src/models/`: `Guru`, `Kelas`, `Siswa`, `Mapel`, `Bab`, `Soal` (teks, tipe, opsi, kunci, level Bloom, kesulitan, durasi, pembahasan), `SesiGame` (kelas, bab, template, mode, jumlah soal, status), `Jawaban`, `Skor`, `Smartboard` (ruang + kode pairing)
- [ ] Auth guru (login email + password, JWT) dan middleware `auth`
- [ ] Pairing smartboard: generate kode/QR berlaku 60 detik, guru menghubungkan dari dashboard, smartboard menerima token
- [ ] REST API per modul (satu set file per modul: `*.routes.js`, `*.controller.js`, `*.service.js`, `*.validator.js`):
  - `auth`, `smartboard`, `kelas`, `siswa`, `mapel-bab`, `soal` (bank soal + filter + review), `sesi` (buat/mulai/akhiri), `laporan`, `pengaturan`
- [ ] Realtime di `server/src/sockets/`: join sesi, tampilkan soal, timer, kirim jawaban (siswa via HP), buka jawaban, soal berikutnya, leaderboard, state papan Territory Grid
- [ ] Tulis **kontrak REST + daftar event socket** di `docs/API.md` **sebelum** Ardy/Audy integrasi
- [ ] Seeder data dummy (guru, kelas XI IPA 2, bab, ±20 soal)

### Ardy: Dashboard Guru (CMS)

**Area kerja:** `pages/auth/`, `pages/dashboard/`, `components/dashboard/`, `layouts/DashboardLayout.jsx`, `routes/dashboardRoutes.jsx`, `services/dashboard/`, `context/AuthContext.jsx`

- [ ] Login guru + `AuthContext` + `ProtectedRoute`
- [ ] `DashboardLayout`: sidebar (Beranda, Bank soal, Sesi game, Kelas & siswa, Laporan, Pengaturan) + panel notifikasi kanan
- [ ] `pages/dashboard/beranda`: kartu ringkasan (total soal, sudah direview, soal HOTS), daftar template game, notifikasi
- [ ] `pages/dashboard/bank-soal`: list soal + filter (mapel, bab, level Bloom, kesulitan) + halaman **Tambah/Edit soal** (identitas soal, isi soal, opsi A–D + kunci, pembahasan)
- [ ] `pages/dashboard/sesi-game`: **Buat sesi game** (1. pilih materi, 2. pilih template, 3. pilih mode) + tombol "Tampilkan di smartboard" + hubungkan smartboard (input kode)
- [ ] `pages/dashboard/kelas-siswa`: CRUD kelas & siswa
- [ ] `pages/dashboard/laporan`: riwayat sesi & skor per siswa
- [ ] `pages/dashboard/pengaturan`: profil guru

### Audy: Smartboard + Template Game + Styling

**Area kerja:** `pages/smartboard/`, `games/`, `components/smartboard/`, `layouts/SmartboardLayout.jsx`, `routes/smartboardRoutes.jsx`, `services/smartboard/`, `styles/global.css`

- [ ] Design token di `global.css` (warna ungu/biru, warna opsi A/B/C/D, font, radius), dipakai juga oleh Ardy
- [ ] `pages/smartboard/login`: QR + kode pairing, opsi masuk dengan akun guru
- [ ] `pages/smartboard/beranda`: daftar sesi siap dimainkan, kelas aktif, riwayat sesi
- [ ] `pages/smartboard/host`: host view (soal besar, 4 opsi berwarna, timer, jumlah siswa menjawab, papan peringkat, tombol buka jawaban/soal berikutnya)
- [ ] `games/speed-clash/`: tampilan permainan cepat-tepat
- [ ] `games/territory-grid/`: papan petak 5×5 (Rebut Sawah), giliran tim, skor tim
- [ ] `games/coin-wager/`: (menyusul, prioritas rendah)
- [ ] `games/shared/`: komponen bersama antar game (timer, leaderboard, kartu opsi)

---

## 3. Urutan Kerja

1. **Minggu 1**
   - Cahya: tulis `docs/API.md` dulu (REST + event socket), lalu auth, model, seeder.
   - Ardy & Audy: bangun UI dengan **data dummy** di folder `services/` masing-masing, mengikuti `docs/API.md`.
2. **Minggu 2**: Cahya menyelesaikan CRUD + socket; Ardy menyambungkan dashboard ke API; Audy menyambungkan smartboard ke socket.
3. **Minggu 3**: tes alur penuh (guru buat sesi → tampil di smartboard → main → laporan), bug fixing, deploy.

---

## 4. Aturan Anti-Konflik

### Git
- Branch: `main` (stabil), `develop` (integrasi).
- Branch kerja:
  - Cahya → `be/<fitur>` (contoh `be/soal-crud`, `be/socket-sesi`)
  - Ardy → `dash/<fitur>` (contoh `dash/bank-soal`)
  - Audy → `sb/<fitur>` (contoh `sb/territory-grid`)
- Jangan push langsung ke `main`/`develop`. Selalu Pull Request, di-review minimal 1 orang.
- `git pull origin develop` setiap mulai kerja.
- Format commit: `feat(dash): form tambah soal`, `fix(be): validasi kode pairing`, `feat(sb): host view`.

### File bersama
- `components/common/`, `hooks/`, `utils/`, `assets/`: **boleh menambah file baru**, tapi jangan mengubah file buatan orang lain tanpa bilang. Tulis `// Pembuat: <nama>` di baris pertama.
- `package.json`: kabari grup sebelum menambah library. Kalau `package-lock.json` bentrok, ambil versi `develop` lalu `npm install` ulang.

### Backend
- Satu modul = satu set file. `server/src/routes/index.js` hanya ditambah **satu baris per modul**.
- Perubahan bentuk response atau nama event socket wajib dicatat di `docs/API.md` dan dikabari ke Ardy & Audy.

### Penamaan
- Komponen React: `PascalCase.jsx` (contoh `SoalTable.jsx`, `HostView.jsx`)
- Hook: `useNamaHook.js`; service: `soalService.js`
- Backend: `soal.routes.js`, `soal.controller.js`, `soal.service.js`
- Event socket: `namespace:aksi` (contoh `sesi:join`, `soal:next`, `jawaban:submit`)

---

## 5. Definition of Done

- [ ] Jalan tanpa error di lokal (`npm run dev` di client & server)
- [ ] Sudah PR ke `develop` dan di-approve
- [ ] Tidak mengubah file di luar area kerja (kecuali sudah disepakati)
- [ ] Endpoint / event baru tercatat di `docs/API.md`
