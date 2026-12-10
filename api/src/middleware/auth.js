import { bodyGagal } from '../utils/http.js';
import { bacaToken } from '../utils/token.js';

/**
 * Middleware token: `wajibLogin('guru')`, `wajibLogin('guru', 'smartboard')`, `wajibLogin('siswa')`.
 * Payload disimpan di `req.auth` ({ peran, guruId?, smartboardId?, siswaId? }).
 */
export function wajibLogin(...peran) {
  return (req, res, next) => {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return res.status(401).json(bodyGagal('Token tidak ditemukan, silakan masuk dulu'));

    const payload = bacaToken(token);
    if (!payload) return res.status(401).json(bodyGagal('Sesi login kedaluwarsa, silakan masuk lagi'));
    if (!peran.includes(payload.peran)) return res.status(403).json(bodyGagal('Akses ditolak untuk akun ini'));

    req.auth = payload;
    next();
  };
}
