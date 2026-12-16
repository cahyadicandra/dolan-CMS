// Kelas & siswa dari sisi guru (§3.4). Siswa bergabung sendiri lewat kode kelas.
import { query, satu } from '../config/db.js';
import { gagal, kirim, kirimList, meta, paginasi, validasi } from '../utils/http.js';
import { kodeHuruf, kodeUnik } from '../utils/kode.js';
import { DAFTAR_TIM, keSiswa } from '../utils/mapper.js';
import { daftarKelasGuru, kelasMilikGuru } from '../models/kelas.model.js';
import { daftarTimKelas } from '../models/siswa.model.js';
import { smartboardGuru } from '../services/sesi.service.js';
import { kirimKe } from '../realtime/io.js';

async function kabariSmartboardKelas(guruId) {
  const sb = await smartboardGuru(guruId);
  if (sb) kirimKe(`smartboard:${sb.id}`, 'kelas:diubah', {});
}

const kodeKelasBaru = () =>
  kodeUnik(kodeHuruf, async (kode) => Boolean(await satu('SELECT id FROM kelas WHERE kode_kelas = ?', [kode])));

function bacaBodyKelas(body = {}) {
  const nama = String(body.nama || '').trim();
  validasi({ nama: !nama && 'Nama kelas wajib diisi' });
  const tahunAjaran = body.tahunAjaran ? String(body.tahunAjaran).trim() : null;
  validasi({ tahunAjaran: tahunAjaran && !/^\d{4}\/\d{4}$/.test(tahunAjaran) && 'Tahun ajaran berformat 2026/2027' });
  return { nama, waliKelas: body.waliKelas ? String(body.waliKelas).trim() : null, tahunAjaran };
}

export async function daftar(req, res) {
  kirim(res, await daftarKelasGuru(req.auth.guruId));
}

export async function buat(req, res) {
  const { nama, waliKelas, tahunAjaran } = bacaBodyKelas(req.body);
  const hasil = await query(
    'INSERT INTO kelas (guru_id, nama, wali_kelas, tahun_ajaran, kode_kelas) VALUES (?, ?, ?, ?, ?)',
    [req.auth.guruId, nama, waliKelas, tahunAjaran, await kodeKelasBaru()],
  );
  const sb = await smartboardGuru(req.auth.guruId);
  if (sb && sb.nama === 'Smartboard kelas') {
    await query('UPDATE smartboard SET nama = ? WHERE id = ?', [`Ruang ${nama}`, sb.id]);
  }
  await kabariSmartboardKelas(req.auth.guruId);
  kirim(res, await kelasMilikGuru(req.auth.guruId, hasil.insertId), 201);
}

export async function detail(req, res) {
  kirim(res, await kelasMilikGuru(req.auth.guruId, Number(req.params.id)));
}

export async function ubah(req, res) {
  const id = Number(req.params.id);
  await kelasMilikGuru(req.auth.guruId, id);
  const { nama, waliKelas, tahunAjaran } = bacaBodyKelas(req.body);
  await query('UPDATE kelas SET nama = ?, wali_kelas = ?, tahun_ajaran = ? WHERE id = ?', [nama, waliKelas, tahunAjaran, id]);
  await kabariSmartboardKelas(req.auth.guruId);
  kirim(res, await kelasMilikGuru(req.auth.guruId, id));
}

export async function hapus(req, res) {
  const id = Number(req.params.id);
  await kelasMilikGuru(req.auth.guruId, id);
  // Akun siswa tidak ikut terhapus: FK siswa.kelas_id ON DELETE SET NULL. Tim dikosongkan manual.
  await query('UPDATE siswa SET tim = NULL, bergabung_at = NULL WHERE kelas_id = ?', [id]);
  await query('DELETE FROM kelas WHERE id = ?', [id]);
  await kabariSmartboardKelas(req.auth.guruId);
  kirim(res, { ok: true });
}

export async function kodeBaru(req, res) {
  const id = Number(req.params.id);
  await kelasMilikGuru(req.auth.guruId, id);
  await query('UPDATE kelas SET kode_kelas = ? WHERE id = ?', [await kodeKelasBaru(), id]);
  kirim(res, await kelasMilikGuru(req.auth.guruId, id));
}

export async function daftarSiswa(req, res) {
  const id = Number(req.params.id);
  await kelasMilikGuru(req.auth.guruId, id);
  const hal = paginasi(req.query);
  const q = `%${String(req.query.q || '').trim()}%`;

  const where = 'WHERE kelas_id = ? AND (nama LIKE ? OR email LIKE ? OR IFNULL(nis, "") LIKE ?)';
  const params = [id, q, q, q];
  const { total } = await satu(`SELECT COUNT(*) AS total FROM siswa ${where}`, params);
  const rows = await query(`SELECT * FROM siswa ${where} ORDER BY nama LIMIT ? OFFSET ?`, [
    ...params,
    hal.limit,
    hal.offset,
  ]);
  kirimList(res, rows.map(keSiswa), meta(hal, Number(total)));
}

async function siswaDiKelas(kelasId, siswaId) {
  const row = await satu('SELECT * FROM siswa WHERE id = ? AND kelas_id = ?', [siswaId, kelasId]);
  if (!row) throw gagal(404, 'Siswa tidak ada di kelas ini');
  return row;
}

export async function ubahSiswa(req, res) {
  const kelasId = Number(req.params.id);
  const siswaId = Number(req.params.siswaId);
  await kelasMilikGuru(req.auth.guruId, kelasId);
  await siswaDiKelas(kelasId, siswaId);

  const { nis, tim } = req.body || {};
  const timBaru = tim === null || tim === '' ? null : tim === undefined ? undefined : String(tim).toUpperCase();
  validasi({ tim: timBaru && !DAFTAR_TIM.includes(timBaru) && 'Tim harus A, B, C, D, atau kosong' });

  if (nis !== undefined) await query('UPDATE siswa SET nis = ? WHERE id = ?', [nis ? String(nis).trim() : null, siswaId]);
  if (timBaru !== undefined) await query('UPDATE siswa SET tim = ? WHERE id = ?', [timBaru, siswaId]);
  kirim(res, keSiswa(await siswaDiKelas(kelasId, siswaId)));
}

export async function keluarkanSiswa(req, res) {
  const kelasId = Number(req.params.id);
  const siswaId = Number(req.params.siswaId);
  await kelasMilikGuru(req.auth.guruId, kelasId);
  await siswaDiKelas(kelasId, siswaId);
  await query('UPDATE siswa SET kelas_id = NULL, tim = NULL, bergabung_at = NULL WHERE id = ?', [siswaId]);
  kirim(res, { ok: true });
}

export async function daftarTim(req, res) {
  const id = Number(req.params.id);
  await kelasMilikGuru(req.auth.guruId, id);
  kirim(res, await daftarTimKelas(id));
}
