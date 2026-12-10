// Tabel siswa (ERD: siswa): akun siswa & tim tetap kelas.
import { query, satu } from '../config/db.js';
import { gagal } from '../utils/http.js';
import { DAFTAR_TIM, NAMA_TIM, keAkunSiswa } from '../utils/mapper.js';

const SQL_AKUN_SISWA = `
  SELECT s.*, k.nama AS kelas_nama, k.wali_kelas, sk.id AS sekolah_id, sk.nama AS sekolah_nama
    FROM siswa s
    LEFT JOIN kelas k ON k.id = s.kelas_id
    LEFT JOIN guru g ON g.id = k.guru_id
    LEFT JOIN sekolah sk ON sk.id = g.sekolah_id`;

export async function ambilAkunSiswa(siswaId) {
  const row = await satu(`${SQL_AKUN_SISWA} WHERE s.id = ?`, [siswaId]);
  if (!row) throw gagal(401, 'Akun tidak ditemukan, silakan masuk lagi');
  return keAkunSiswa(row);
}

/** 4 tim tetap kelas beserta anggotanya (docs/API.md §2 Tim). */
export async function daftarTimKelas(kelasId) {
  const rows = await query(
    'SELECT id, nama, tim FROM siswa WHERE kelas_id = ? AND tim IS NOT NULL ORDER BY nama',
    [kelasId],
  );
  return DAFTAR_TIM.map((id) => ({
    id,
    nama: NAMA_TIM[id],
    anggota: rows.filter((r) => r.tim === id).map((r) => ({ id: r.id, nama: r.nama })),
  }));
}
