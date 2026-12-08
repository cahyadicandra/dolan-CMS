import db from '../config/db.js';

export async function daftarByGuru(guruId) {
  const [rows] = await db.query('SELECT * FROM kelas WHERE guru_id = ? ORDER BY id DESC', [guruId]);
  return rows;
}
