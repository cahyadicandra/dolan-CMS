import { Router } from 'express';
import authGuru from '../middleware/authGuru.js';
import { bungkus } from '../utils/http.js';
import * as latihan from '../controllers/latihan.controller.js';

// /api/latihan — latihan mandiri yang disusun guru (§3.12)
const router = Router();
router.use(authGuru);

router.get('/', bungkus(latihan.daftar));
router.post('/', bungkus(latihan.buat));
router.get('/:id', bungkus(latihan.detail));
router.put('/:id', bungkus(latihan.ubah));
router.patch('/:id/status', bungkus(latihan.ubahStatus));
router.delete('/:id', bungkus(latihan.hapus));

export default router;
