// Tabel guru (ERD: guru). Query dipakai REST & realtime.
import { satu } from '../config/db.js';
import { keGuru } from '../utils/mapper.js';

export async function ambilGuru(guruId) {
  const row = await satu(
    `SELECT g.*, sk.id AS sekolah_id, sk.nama AS sekolah_nama
       FROM guru g LEFT JOIN sekolah sk ON sk.id = g.sekolah_id WHERE g.id = ?`,
    [guruId],
  );
  return row ? keGuru(row) : null;
}
