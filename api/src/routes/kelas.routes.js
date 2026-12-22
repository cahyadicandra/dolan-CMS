import { Router } from 'express';
import { wajibLogin } from '../middleware/auth.js';
import { bungkus } from '../utils/http.js';
import * as kelas from '../controllers/kelas.controller.js';

// /api/kelas (§3.4)
const router = Router();
router.use(wajibLogin('guru'));

router.get('/', bungkus(kelas.daftar));
router.post('/', bungkus(kelas.buat));
router.get('/:id', bungkus(kelas.detail));
router.put('/:id', bungkus(kelas.ubah));
router.delete('/:id', bungkus(kelas.hapus));
router.post('/:id/kode-baru', bungkus(kelas.kodeBaru));
router.get('/:id/siswa', bungkus(kelas.daftarSiswa));
router.post('/:id/siswa', bungkus(kelas.tambahSiswa));
router.patch('/:id/siswa/:siswaId', bungkus(kelas.ubahSiswa));
router.delete('/:id/siswa/:siswaId', bungkus(kelas.keluarkanSiswa));
router.get('/:id/tim', bungkus(kelas.daftarTim));

export default router;
