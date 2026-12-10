import { Router } from 'express';
import { wajibLogin } from '../middleware/auth.js';
import { bungkus } from '../utils/http.js';
import * as sesi from '../controllers/sesi.controller.js';

// /api/sesi (§3.8)
const router = Router();

router.post('/join', wajibLogin('siswa'), bungkus(sesi.join));
router.get('/', wajibLogin('guru'), bungkus(sesi.daftar));
router.post('/', wajibLogin('guru'), bungkus(sesi.buat));
router.get('/:id', wajibLogin('guru', 'smartboard'), bungkus(sesi.detail));
router.patch('/:id', wajibLogin('guru', 'smartboard'), bungkus(sesi.ubah));
router.post('/:id/tampilkan', wajibLogin('guru'), bungkus(sesi.tampilkan));
router.post('/:id/akhiri', wajibLogin('guru', 'smartboard'), bungkus(sesi.akhiri));
router.delete('/:id', wajibLogin('guru'), bungkus(sesi.hapus));

export default router;
