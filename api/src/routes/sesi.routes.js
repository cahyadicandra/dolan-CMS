import { Router } from 'express';
import authGuru from '../middleware/authGuru.js';
import * as sesiController from '../controllers/sesi.controller.js';

const router = Router();
router.use(authGuru);

router.get('/', sesiController.daftarSesi);
router.post('/', sesiController.buatSesi);
router.put('/:id', sesiController.ubahSesi);
router.delete('/:id', sesiController.hapusSesi);

export default router;
