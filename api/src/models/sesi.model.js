import db from '../config/db.js';

export async function daftarByGuru(guruId) {
  const [rows] = await db.query('SELECT * FROM sesi WHERE guru_id = ? ORDER BY id DESC', [guruId]);
  return rows;
}
