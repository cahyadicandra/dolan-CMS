import db from '../config/db.js';

export async function daftarByKelas(kelasId) {
  const [rows] = await db.query('SELECT * FROM siswa WHERE kelas_id = ? ORDER BY nama ASC', [kelasId]);
  return rows;
}
