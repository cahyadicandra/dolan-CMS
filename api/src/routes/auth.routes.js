import { Router } from 'express';
import authGuru from '../middleware/authGuru.js';
import * as authController from '../controllers/auth.controller.js';

const router = Router();

router.post('/login', authController.login);
router.post('/pairing', authGuru, authController.pairing);

export default router;
