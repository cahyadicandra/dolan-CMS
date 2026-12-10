import { Router } from 'express';
import authGuru from '../middleware/authGuru.js';
import { bungkus } from '../utils/http.js';
import * as laporan from '../controllers/laporan.controller.js';
import * as latihan from '../controllers/latihan.controller.js';

// /api/laporan — guru (§3.9, §3.12)
const router = Router();
router.use(authGuru);

router.get('/sesi/:id', bungkus(laporan.laporanSesi));
router.get('/kelas/:id', bungkus(laporan.laporanKelas));
router.get('/latihan/:id', bungkus(latihan.laporan));

export default router;
