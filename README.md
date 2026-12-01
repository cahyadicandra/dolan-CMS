# ASALink Arena (Dolan CMS)

CMS bank soal + game kelas di smartboard. **React (Vite)** untuk frontend, **Express + socket.io** untuk backend.

## Struktur

```
Dolan-cms/
├── client/                      # React + Vite (port 5173)
│   └── src/
│       ├── assets/              # bersama
│       ├── components/
│       │   ├── common/          # bersama
│       │   ├── dashboard/       # Ardy
│       │   └── smartboard/      # Audy
│       ├── context/             # AuthContext (Ardy)
│       ├── games/               # Audy
│       │   ├── speed-clash/
│       │   ├── territory-grid/
│       │   ├── coin-wager/
│       │   └── shared/
│       ├── hooks/               # bersama
│       ├── layouts/             # DashboardLayout (Ardy), SmartboardLayout (Audy)
│       ├── pages/
│       │   ├── auth/            # Ardy: login guru
│       │   ├── dashboard/       # Ardy
│       │   │   ├── beranda/
│       │   │   ├── bank-soal/
│       │   │   ├── sesi-game/
│       │   │   ├── kelas-siswa/
│       │   │   ├── laporan/
│       │   │   └── pengaturan/
│       │   └── smartboard/      # Audy
│       │       ├── login/
│       │       ├── beranda/
│       │       └── host/
│       ├── routes/              # AppRoutes (dikunci), dashboardRoutes (Ardy), smartboardRoutes (Audy)
│       ├── services/            # api.js + socket.js (Cahya), dashboard/ (Ardy), smartboard/ (Audy)
│       ├── styles/              # Audy
│       └── utils/               # bersama
├── server/                      # Express + socket.io (port 5000), milik Cahya
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middlewares/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── sockets/             # event realtime sesi game
│   │   ├── utils/
│   │   └── validators/
│   └── uploads/
├── docs/API.md                  # kontrak REST + event socket (Cahya)
└── TASKS.md                     # pembagian tugas
```

## Menjalankan

```bash
# backend
cd server
cp .env.example .env
npm install
npm run dev

# frontend (terminal lain)
cd client
npm install
npm run dev
```

Frontend: `http://localhost:5173/dashboard` (guru) dan `http://localhost:5173/smartboard` (layar kelas). Request `/api` dan `/socket.io` diteruskan ke port 5000 lewat proxy Vite.

Pembagian tugas ada di [TASKS.md](TASKS.md).
