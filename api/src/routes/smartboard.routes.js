import { Router } from 'express';
import { wajibLogin } from '../middleware/auth.js';
import { bungkus } from '../utils/http.js';
import * as smartboard from '../controllers/smartboard.controller.js';
import * as sesi from '../controllers/sesi.controller.js';

// /api/smartboard (§3.3, §3.8)
const router = Router();

router.post('/pairing', bungkus(smartboard.pairing));
router.post('/login', bungkus(smartboard.login));
router.post('/connect', wajibLogin('guru'), bungkus(smartboard.connect));
router.get('/status', wajibLogin('guru'), bungkus(smartboard.status));
router.get('/me', wajibLogin('smartboard'), bungkus(smartboard.me));
router.get('/sesi', wajibLogin('smartboard'), bungkus(sesi.daftarUntukSmartboard));
router.post('/disconnect', wajibLogin('guru', 'smartboard'), bungkus(smartboard.disconnect));

export default router;
