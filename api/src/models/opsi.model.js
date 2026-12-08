import db from '../config/db.js';

export async function daftarBySoal(soalId) {
  const [rows] = await db.query('SELECT * FROM opsi WHERE soal_id = ? ORDER BY huruf ASC', [soalId]);
  return rows;
}
