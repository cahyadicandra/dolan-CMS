// Pedoman dosen: middleware/authGuru.js → cek token JWT guru.
// Isinya memakai wajibLogin dari auth.js supaya aturan token ada di satu tempat.
import { wajibLogin } from './auth.js';

export default wajibLogin('guru');
