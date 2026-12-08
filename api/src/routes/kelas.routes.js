import { Router } from 'express';
import authGuru from '../middleware/authGuru.js';
import * as kelasController from '../controllers/kelas.controller.js';
import * as siswaController from '../controllers/siswa.controller.js';

const router = Router();
router.use(authGuru);

router.get('/', kelasController.daftarKelas);
router.post('/', kelasController.buatKelas);
router.put('/:id', kelasController.ubahKelas);
router.delete('/:id', kelasController.hapusKelas);

router.get('/:id/siswa', siswaController.daftarSiswaKelas);
router.post('/:id/siswa', siswaController.tambahSiswa);

export default router;
