import db from '../config/db.js';

export async function daftarBySiswa(siswaId) {
  const [rows] = await db.query('SELECT * FROM latihan WHERE siswa_id = ? ORDER BY mulai_at DESC', [siswaId]);
  return rows;
}
