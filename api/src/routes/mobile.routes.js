import { Router } from 'express';
import authSiswa from '../middleware/authSiswa.js';
import * as mobileController from '../controllers/mobile.controller.js';

const router = Router();

router.post('/masuk', mobileController.masuk);
router.get('/beranda', authSiswa, mobileController.beranda);
router.post('/sesi/gabung', authSiswa, mobileController.gabungSesi);
router.get('/latihan', authSiswa, mobileController.daftarLatihan);
router.post('/latihan/:kuisId/mulai', authSiswa, mobileController.mulaiLatihan);
router.post('/latihan/percobaan/:id/jawab', authSiswa, mobileController.jawabLatihan);
router.get('/latihan/percobaan/:id/hasil', authSiswa, mobileController.hasilLatihan);
router.get('/peringkat', authSiswa, mobileController.peringkat);

export default router;
