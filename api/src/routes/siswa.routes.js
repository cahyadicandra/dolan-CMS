import { Router } from 'express';
import authGuru from '../middleware/authGuru.js';
import * as siswaController from '../controllers/siswa.controller.js';

const router = Router();
router.use(authGuru);

router.put('/:id', siswaController.ubahSiswa);
router.delete('/:id', siswaController.hapusSiswa);

export default router;
