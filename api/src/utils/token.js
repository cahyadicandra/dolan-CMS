import jwt from 'jsonwebtoken';

const SECRET = process.env.JWT_SECRET || 'dev-secret';

const MASA_BERLAKU = {
  guru: '7d',
  smartboard: '30d',
  siswa: '30d',
  pemain: '1d', // sesiToken: cukup sampai sesi selesai
};

/** payload wajib punya `peran`: guru | smartboard | siswa | pemain (docs/API.md §1). */
export function buatToken(payload) {
  return jwt.sign(payload, SECRET, { expiresIn: MASA_BERLAKU[payload.peran] || '1d' });
}

/** Payload token, atau null kalau tidak valid / kedaluwarsa. */
export function bacaToken(token) {
  try {
    return jwt.verify(token, SECRET);
  } catch {
    return null;
  }
}
