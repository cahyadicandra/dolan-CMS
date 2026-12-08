import db from '../config/db.js';

export async function simpan({ kuisId, tipe = 'pilihan_ganda', teks, bloom = 'C3', kesulitan = 'sedang', durasiDetik = 30, pembahasan = '', opsi = [] }) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const [res] = await conn.query(
      'INSERT INTO soal (kuis_id, tipe, teks, bloom, kesulitan, durasi_detik, pembahasan) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [kuisId, tipe, teks, bloom, kesulitan, durasiDetik, pembahasan]
    );
    const soalId = res.insertId;
    for (const item of opsi) {
      await conn.query(
        'INSERT INTO opsi (soal_id, huruf, teks, is_kunci) VALUES (?, ?, ?, ?)',
        [soalId, item.huruf, item.teks, Boolean(item.kunci)]
      );
    }
    await conn.commit();
    return { id: soalId, kuisId, tipe, teks, bloom, kesulitan, durasiDetik, pembahasan, opsi };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
