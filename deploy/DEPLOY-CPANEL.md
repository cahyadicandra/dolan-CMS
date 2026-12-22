# Panduan Deploy Dolan-cms di cPanel (`cms.dolanapp.web.id`)

> **Syarat hosting cPanel:** Pastikan ada menu **Setup Node.js App**, **MySQL Databases**, **phpMyAdmin**, dan **SSL/TLS (AutoSSL)**.

---

## Langkah 1 — Siapkan Database MySQL di cPanel
1. Buka **MySQL® Databases**.
2. Buat database baru (contoh: `usercpanel_dolan_cms`).
3. Buat user database baru + password kuat, lalu **Add User to Database** dengan akses **ALL PRIVILEGES**.
4. Buka **phpMyAdmin**, pilih database tersebut, lalu **Import**:
   - `api/database/schema.sql` *(hapus/abaikan baris `CREATE DATABASE` & `USE dolan_cms;` jika phpMyAdmin menolak izin buat database)*
   - Opsional: `api/database/seed.sql` *(hapus baris `USE dolan_cms;` sebelum import)*

---

## Langkah 2 — Build Frontend (`client`) di Laptop
```powershell
cd D:\Tugas\Dolan-cms\client
npm run build
```
Hasilnya ada di `D:\Tugas\Dolan-cms\client\dist` (sudah termasuk PWA & `.htaccess`).

---

## Langkah 3 — Upload File ke cPanel (File Manager)
1. Buat folder di luar `public_html`, misalnya:
   ```text
   /home/usercpanel/dolan-cms/
   ├── api/            (upload isi folder api TANPA node_modules & TANPA .env lokal)
   └── client/dist/    (upload isi folder client/dist hasil npm run build)
   ```
   *(Tips: zip dulu di laptop, upload zip-nya, lalu klik **Extract** di File Manager agar cepat.)*

---

## Langkah 4 — Jalankan Backend di **Setup Node.js App**
1. Buka **Setup Node.js App** → **Create Application**.
2. Isi:
   - **Node.js version:** `20.x` atau `22.x`
   - **Application mode:** `Production`
   - **Application root:** `dolan-cms/api`
   - **Application URL:** `cms.dolanapp.web.id`
   - **Application startup file:** `src/index.js`
3. Klik **Create**, lalu di bagian bawah halaman klik **Run NPM Install**.
4. Tambahkan **Environment Variables**:
   | Name | Value |
   |---|---|
   | `DB_HOST` | `localhost` |
   | `DB_USER` | `usercpanel_namadbuser` |
   | `DB_PASS` | `PASSWORD_DB_KAMU` |
   | `DB_NAME` | `usercpanel_dolan_cms` |
   | `JWT_SECRET` | `(teks acak panjang, minimal 32 karakter)` |
   | `CORS_ORIGIN` | `https://cms.dolanapp.web.id` |
   | `SISWA_EMAIL_DOMAIN` | `siswa.dolan.id` |
   | `OPENROUTER_API_KEY` | `sk-or-v1-XXXX` |
   | `OPENROUTER_MODEL` | `openrouter/free` |
5. Klik **Save**, lalu **Restart** aplikasi.

---

## Langkah 5 — Aktifkan HTTPS (AutoSSL)
1. Pastikan subdomain **`cms.dolanapp.web.id`** sudah dibuat di **Domains** dan diarahkan ke server cPanel.
2. Buka **SSL/TLS Status** → centang `cms.dolanapp.web.id` → klik **Run AutoSSL**.
3. Setelah hijau (HTTPS aktif), buka:
   - `https://cms.dolanapp.web.id/api/health` → harus tampil `{"data":{"status":"ok"},"pesan":"API berjalan"}`
   - `https://cms.dolanapp.web.id` → halaman login Dolan CMS + tombol Install PWA!

---

## Langkah 6 — Update Aplikasi Mobile (`DOLANapp`)
Ubah `D:\Tugas\DOLANapp\.env` (atau env saat EAS Build) menjadi:
```env
EXPO_PUBLIC_API_URL=https://cms.dolanapp.web.id/api
```

---

## Catatan Penting Shared Hosting cPanel
- **Socket.IO di cPanel:** Beberapa shared hosting membatasi WebSocket pada Phusion Passenger. Aplikasi mobile (`DOLANapp`) sudah dikonfigurasi `transports: ['websocket', 'polling']`, sehingga otomatis tetap jalan lewat HTTP polling bila WebSocket dibatasi.
- **Performa AI:** Pastikan `OPENROUTER_API_KEY` sudah terisi di Environment Variables cPanel agar fitur **Buat soal AI** berjalan normal.
- **File `client/dist`:** Server Express di `api/src/index.js` otomatis melayani `../client/dist` bila folder tersebut ada, jadi kamu cukup memakai **1 subdomain (`cms.dolanapp.web.id`)** tanpa perlu setting reverse proxy manual.
