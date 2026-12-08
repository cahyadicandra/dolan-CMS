import db from '../config/db.js';

export async function daftarByGuru(guruId) {
  const [rows] = await db.query('SELECT * FROM smartboard WHERE guru_id = ? ORDER BY terakhir_aktif DESC', [guruId]);
  return rows;
}
