import { Router } from 'express';
import { wajibLogin } from '../middleware/auth.js';
import { bungkus } from '../utils/http.js';
import * as auth from '../controllers/auth.controller.js';

// /api/auth (§3.2)
export const authRoutes = Router();
authRoutes.post('/login', bungkus(auth.login));
authRoutes.post('/register', bungkus(auth.register));
authRoutes.get('/me', wajibLogin('guru'), bungkus(auth.me));

// /api/pengaturan (§3.10)
export const pengaturanRoutes = Router();
pengaturanRoutes.use(wajibLogin('guru'));
pengaturanRoutes.put('/profil', bungkus(auth.ubahProfil));
pengaturanRoutes.put('/password', bungkus(auth.ubahPassword));

// /api/sekolah (§3.10) & /api/templates (§3.7)
export const referensiRoutes = Router();
referensiRoutes.get('/sekolah', bungkus(auth.daftarSekolah));
referensiRoutes.get('/templates', wajibLogin('guru'), bungkus(auth.daftarTemplate));
