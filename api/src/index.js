import 'dotenv/config';
import http from 'http';
import express from 'express';
import cors from 'cors';
import { Server } from 'socket.io';

import errorHandler from './middleware/errorHandler.js';
import registerRealtime from './realtime/index.js';

import authRoutes from './routes/auth.routes.js';
import kuisRoutes from './routes/kuis.routes.js';
import soalRoutes from './routes/soal.routes.js';
import kelasRoutes from './routes/kelas.routes.js';
import siswaRoutes from './routes/siswa.routes.js';
import sesiRoutes from './routes/sesi.routes.js';
import laporanRoutes from './routes/laporan.routes.js';
import mobileRoutes from './routes/mobile.routes.js';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ data: { status: 'ok' }, pesan: 'DOLAN API aktif' });
});

app.use('/api/auth', authRoutes);
app.use('/api/kuis', kuisRoutes);
app.use('/api/soal', soalRoutes);
app.use('/api/kelas', kelasRoutes);
app.use('/api/siswa', siswaRoutes);
app.use('/api/sesi', sesiRoutes);
app.use('/api/laporan', laporanRoutes);
app.use('/api/mobile', mobileRoutes);

app.use(errorHandler);

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: process.env.CORS_ORIGIN || '*' },
});
registerRealtime(io);

server.listen(PORT, () => {
  console.log(`DOLAN API berjalan di http://localhost:${PORT}`);
});
