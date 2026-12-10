import { Router } from 'express';
import { wajibLogin } from '../middleware/auth.js';
import { bungkus } from '../utils/http.js';
import * as siswa from '../controllers/siswa.controller.js';
import * as sesi from '../controllers/sesi.controller.js';
import * as belajar from '../controllers/belajar.controller.js';

// /api/mobile — pintu khusus aplikasi siswa (Pemrograman Mobile), sesuai pedoman dosen.
// Memakai controller yang sama dengan /api/siswa dan /api/sesi/join, jadi perilakunya identik.
// Daftar lengkap & contoh: docs/API.md §3.11.
const router = Router();

router.post('/daftar', bungkus(siswa.daftar));
router.post('/masuk', bungkus(siswa.masuk));

router.use(wajibLogin('siswa'));
router.get('/me', bungkus(siswa.me));
router.put('/me', bungkus(siswa.ubahMe));
router.post('/kelas', bungkus(siswa.gabungKelas));
router.delete('/kelas', bungkus(siswa.keluarKelas));
router.get('/tim', bungkus(siswa.daftarTim));
router.post('/tim', bungkus(siswa.gabungTim));
router.delete('/tim', bungkus(siswa.keluarTim));
router.post('/sesi/gabung', bungkus(sesi.join));

router.get('/beranda', bungkus(belajar.beranda));
router.get('/latihan', bungkus(belajar.daftarLatihan));
router.get('/latihan/:id/soal', bungkus(belajar.soalLatihanSiswa));
router.post('/latihan/:id/hasil', bungkus(belajar.kirimHasil));
router.get('/peringkat', bungkus(belajar.peringkat));

export default router;
