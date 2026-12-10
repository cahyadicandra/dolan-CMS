import { Router } from 'express';
import { wajibLogin } from '../middleware/auth.js';
import { bungkus } from '../utils/http.js';
import * as mapel from '../controllers/mapel.controller.js';

// /api/mapel (§3.5)
export const mapelRoutes = Router();
mapelRoutes.use(wajibLogin('guru'));
mapelRoutes.get('/', bungkus(mapel.daftar));
mapelRoutes.post('/', bungkus(mapel.buat));
mapelRoutes.put('/:id', bungkus(mapel.ubah));
mapelRoutes.delete('/:id', bungkus(mapel.hapus));
mapelRoutes.get('/:id/bab', bungkus(mapel.daftarBabMapel));
mapelRoutes.post('/:id/bab', bungkus(mapel.buatBab));
mapelRoutes.put('/:id/bab/urutan', bungkus(mapel.urutkanBab));

// /api/bab (§3.5)
export const babRoutes = Router();
babRoutes.use(wajibLogin('guru'));
babRoutes.put('/:id', bungkus(mapel.ubahBab));
babRoutes.delete('/:id', bungkus(mapel.hapusBab));
