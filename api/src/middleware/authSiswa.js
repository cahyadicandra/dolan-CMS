// Pedoman dosen: middleware/authSiswa.js → cek token siswa (dipakai aplikasi mobile).
// Isinya memakai wajibLogin dari auth.js supaya aturan token ada di satu tempat.
import { wajibLogin } from './auth.js';

export default wajibLogin('siswa');
