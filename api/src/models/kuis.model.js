import db from '../config/db.js';

export async function daftarByGuru(guruId) {
  const [rows] = await db.query('SELECT * FROM kuis WHERE guru_id = ? ORDER BY id DESC', [guruId]);
  return rows;
}
