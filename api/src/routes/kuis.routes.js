import { Router } from 'express';
import authGuru from '../middleware/authGuru.js';
import * as kuisController from '../controllers/kuis.controller.js';

const router = Router();
router.use(authGuru);

router.get('/', kuisController.daftarKuis);
router.post('/', kuisController.buatKuis);
router.get('/:id', kuisController.detailKuis);
router.put('/:id', kuisController.ubahKuis);
router.delete('/:id', kuisController.hapusKuis);

export default router;
