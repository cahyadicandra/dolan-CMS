import { Router } from 'express';
import authGuru from '../middleware/authGuru.js';
import * as laporanController from '../controllers/laporan.controller.js';

const router = Router();
router.use(authGuru);

router.get('/kelas/:id', laporanController.laporanKelas);

export default router;
