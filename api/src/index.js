import 'dotenv/config';
import http from 'http';
import os from 'os';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';

import errorHandler, { tidakDitemukan } from './middleware/errorHandler.js';
import { authRoutes, pengaturanRoutes, referensiRoutes } from './routes/auth.routes.js';
import kelasRoutes from './routes/kelas.routes.js';
import siswaRoutes from './routes/siswa.routes.js';
import mobileRoutes from './routes/mobile.routes.js';
import latihanRoutes from './routes/latihan.routes.js';
import laporanRoutes from './routes/laporan.routes.js';
import { babRoutes, mapelRoutes } from './routes/mapel.routes.js';
import soalRoutes from './routes/soal.routes.js';
import notifikasiRoutes from './routes/notifikasi.routes.js';
import smartboardRoutes from './routes/smartboard.routes.js';
import sesiRoutes from './routes/sesi.routes.js';
import { pasangRealtime } from './realtime/index.js';

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const CORS_ORIGIN = process.env.CORS_ORIGIN || '*';

app.use(cors({ origin: CORS_ORIGIN }));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => res.json({ data: { status: 'ok' }, pesan: 'API berjalan' }));

app.use('/api/auth', authRoutes);
app.use('/api/pengaturan', pengaturanRoutes);
app.use('/api/kelas', kelasRoutes);
app.use('/api/siswa', siswaRoutes);
app.use('/api/mobile', mobileRoutes); // alias untuk aplikasi siswa (pedoman dosen)
app.use('/api/mapel', mapelRoutes);
app.use('/api/bab', babRoutes);
app.use('/api/soal', soalRoutes);
app.use('/api/notifikasi', notifikasiRoutes);
app.use('/api/smartboard', smartboardRoutes);
app.use('/api/sesi', sesiRoutes);
app.use('/api/latihan', latihanRoutes);
app.use('/api/laporan', laporanRoutes);
app.use('/api', referensiRoutes);

app.use('/api', tidakDitemukan);

// Produksi (mis. cPanel): layani hasil build React/PWA dari ../client/dist bila ada.
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDist = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(path.join(clientDist, 'index.html'))) {
  app.use(
    express.static(clientDist, {
      setHeaders(res, filePath) {
        if (filePath.endsWith('sw.js') || filePath.endsWith('manifest.webmanifest')) {
          res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        }
      },
    }),
  );
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) return next();
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.use(errorHandler);

const server = http.createServer(app);
pasangRealtime(server);

/** Alamat IPv4 LAN, untuk EXPO_PUBLIC_API_URL di aplikasi Android. */
function alamatLan() {
  return Object.values(os.networkInterfaces())
    .flat()
    .filter((n) => n && n.family === 'IPv4' && !n.internal)
    .map((n) => n.address);
}

server.listen(PORT, '0.0.0.0', () => {
  console.log(`DOLAN API berjalan di http://localhost:${PORT}/api`);
  for (const ip of alamatLan()) console.log(`  dari HP (Wi-Fi sama): http://${ip}:${PORT}/api`);
});
