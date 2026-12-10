// Tabel soal (ERD: soal; opsi & kunci disimpan sebagai JSON di baris soal).
import { satu } from '../config/db.js';
import { gagal } from '../utils/http.js';

/** Baris soal milik guru (lewat mapel). 404 kalau tidak ada / milik guru lain. */
export async function soalMilikGuru(guruId, id) {
  const row = await satu(
    'SELECT s.* FROM soal s JOIN mapel m ON m.id = s.mapel_id WHERE s.id = ? AND m.guru_id = ?',
    [id, guruId],
  );
  if (!row) throw gagal(404, 'Soal tidak ditemukan');
  return row;
}
