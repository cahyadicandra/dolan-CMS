import { Router } from 'express';
import { wajibLogin } from '../middleware/auth.js';
import { bungkus } from '../utils/http.js';
import * as soal from '../controllers/soal.controller.js';

// /api/soal (§3.6)
const router = Router();
router.use(wajibLogin('guru'));

router.get('/paket', bungkus(soal.paket));
router.get('/stats', bungkus(soal.stats));
router.post('/generate-ai', bungkus(soal.generateAi));
router.get('/', bungkus(soal.daftar));
router.post('/', bungkus(soal.buat));
router.get('/:id', bungkus(soal.detail));
router.put('/:id', bungkus(soal.ubah));
router.patch('/:id/review', bungkus(soal.review));
router.delete('/:id', bungkus(soal.hapus));

export default router;
