import { Router } from 'express';
import { wajibLogin } from '../middleware/auth.js';
import { bungkus } from '../utils/http.js';
import * as notifikasi from '../controllers/notifikasi.controller.js';

// /api/notifikasi (§3.10)
const router = Router();
router.use(wajibLogin('guru'));

router.get('/', bungkus(notifikasi.daftar));
router.patch('/baca-semua', bungkus(notifikasi.bacaSemua));
router.patch('/:id/baca', bungkus(notifikasi.baca));

export default router;
