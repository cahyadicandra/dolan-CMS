// Tabel kelas (ERD: kelas).
import { query, satu } from '../config/db.js';
import { gagal } from '../utils/http.js';
import { keKelas } from '../utils/mapper.js';

const SQL_KELAS = `
  SELECT k.*, sk.id AS sekolah_id, sk.nama AS sekolah_nama,
         (SELECT COUNT(*) FROM siswa s WHERE s.kelas_id = k.id) AS jumlah_siswa
    FROM kelas k
    JOIN guru g ON g.id = k.guru_id
    LEFT JOIN sekolah sk ON sk.id = g.sekolah_id`;

export async function daftarKelasGuru(guruId) {
  const rows = await query(`${SQL_KELAS} WHERE k.guru_id = ? ORDER BY k.nama`, [guruId]);
  return rows.map(keKelas);
}

/** Kelas milik guru; 404 kalau tidak ada, 403 kalau milik guru lain. */
export async function kelasMilikGuru(guruId, kelasId) {
  const row = await satu(`${SQL_KELAS} WHERE k.id = ?`, [kelasId]);
  if (!row) throw gagal(404, 'Kelas tidak ditemukan');
  if (row.guru_id !== guruId) throw gagal(403, 'Kelas ini milik guru lain');
  return keKelas(row);
}

export async function kelasDariKode(kodeKelas) {
  const row = await satu(`${SQL_KELAS} WHERE k.kode_kelas = ?`, [kodeKelas]);
  return row ? { ...keKelas(row), guruId: row.guru_id } : null;
}
