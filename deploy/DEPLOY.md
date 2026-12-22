# Panduan Deploy Dolan-cms ke `cms.dolanapp.web.id`

## 1. Persiapan Server (Ubuntu/Debian VPS)
Pastikan sudah terpasang:
- Node.js **20+** (`node -v`)
- MySQL **8+** / MariaDB **10.6+**
- Nginx & Certbot (`sudo apt install nginx certbot python3-certbot-nginx`)
- PM2 (`sudo npm install -g pm2`)

Arahkan DNS **A Record** domain `cms.dolanapp.web.id` ke **IP publik VPS**.

---

## 2. Clone / Upload Project
```bash
sudo mkdir -p /var/www/dolan-cms
sudo chown -R $USER:$USER /var/www/dolan-cms
cd /var/www/dolan-cms
git clone <URL_REPO_KAMU> .
```

---

## 3. Siapkan Database MySQL (`dolan_cms`)
```bash
mysql -u root -p < api/database/schema.sql
# Opsional (data awal / akun demo guru ardy@dolan.sch.id / guru123):
mysql -u root -p < api/database/seed.sql
```

---

## 4. Konfigurasi & Jalankan Backend (`api`)
```bash
cd /var/www/dolan-cms/api
npm ci --omit=dev
cp .env.example .env
nano .env
```
Isi `api/.env`:
```env
PORT=3000
DB_HOST=127.0.0.1
DB_USER=root
DB_PASS=PASSWORD_MYSQL_KAMU
DB_NAME=dolan_cms
JWT_SECRET=GANTI_DENGAN_TEKS_ACAK_PANJANG
CORS_ORIGIN=https://cms.dolanapp.web.id
SISWA_EMAIL_DOMAIN=siswa.dolan.id
OPENROUTER_API_KEY=sk-or-v1-XXXX
OPENROUTER_MODEL=openrouter/free
```
Jalankan dengan PM2 (wajib `instances: 1` untuk state Socket.IO):
```bash
cd /var/www/dolan-cms
pm2 start deploy/ecosystem.config.cjs
pm2 save
pm2 startup
```
Cek API berjalan:
```bash
curl http://127.0.0.1:3000/api/health
```

---

## 5. Build Frontend + PWA (`client`)
`client/.env.production` sudah disiapkan (`VITE_API_URL=/api` dan `VITE_PAKAI_DUMMY=false`).
```bash
cd /var/www/dolan-cms/client
npm ci
npm run build
```
Hasil build berada di `/var/www/dolan-cms/client/dist`.

---

## 6. Pasang Nginx + HTTPS (Wajib untuk PWA & Install App)
```bash
sudo cp /var/www/dolan-cms/deploy/nginx-cms.dolanapp.web.id.conf /etc/nginx/sites-available/cms.dolanapp.web.id
sudo ln -s /etc/nginx/sites-available/cms.dolanapp.web.id /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
sudo certbot --nginx -d cms.dolanapp.web.id
```

---

## 7. Sambungkan Aplikasi Mobile (`DOLANapp`) ke Produksi
Ubah `D:\Tugas\DOLANapp\.env` (atau env EAS Build) menjadi:
```env
EXPO_PUBLIC_API_URL=https://cms.dolanapp.web.id/api
```

---

## 8. Cara Update Saat Ada Perubahan Kode
```bash
cd /var/www/dolan-cms
git pull
cd api && npm ci --omit=dev && pm2 restart dolan-api
cd ../client && npm ci && npm run build
```
