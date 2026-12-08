import db from '../config/db.js';

export async function akurasiBloomKelas(kelasId) {
  const [rows] = await db.query(
    `SELECT s.bloom,
            ROUND(AVG(j.benar) * 100) AS persen_benar,
            COUNT(*) AS jumlah_jawaban
     FROM jawaban j
     JOIN soal s ON s.id = j.soal_id
     JOIN siswa sw ON sw.id = j.siswa_id
     WHERE sw.kelas_id = ?
     GROUP BY s.bloom
     ORDER BY s.bloom`,
    [kelasId]
  );
  return rows;
}
