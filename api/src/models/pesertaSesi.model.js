import db from '../config/db.js';

export async function daftarBySesi(sesiId) {
  const [rows] = await db.query('SELECT * FROM peserta_sesi WHERE sesi_id = ? ORDER BY poin DESC', [sesiId]);
  return rows;
}
