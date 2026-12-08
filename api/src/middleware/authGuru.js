import jwt from 'jsonwebtoken';

export default function authGuru(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ data: null, pesan: 'Token guru tidak ditemukan' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'dev-secret');
    if (payload.role !== 'guru') {
      return res.status(403).json({ data: null, pesan: 'Akses khusus guru' });
    }
    req.guru = payload;
    next();
  } catch {
    return res.status(401).json({ data: null, pesan: 'Token guru tidak valid atau kedaluwarsa' });
  }
}
