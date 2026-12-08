import { Router } from 'express';
import authGuru from '../middleware/authGuru.js';
import * as soalController from '../controllers/soal.controller.js';

const router = Router();
router.use(authGuru);

router.post('/', soalController.buatSoal);
router.put('/:id', soalController.ubahSoal);
router.delete('/:id', soalController.hapusSoal);

export default router;
