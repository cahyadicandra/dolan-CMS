import db from '../config/db.js';

export async function daftarBySesi(sesiId) {
  const [rows] = await db.query('SELECT * FROM petak_sawah WHERE sesi_id = ? ORDER BY baris ASC, kolom ASC', [sesiId]);
  return rows;
}
