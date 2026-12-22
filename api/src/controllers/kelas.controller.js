// Kelas & siswa dari sisi guru (§3.4). Siswa bisa ditambahkan guru atau bergabung sendiri lewat kode kelas.
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { query, satu } from '../config/db.js';
import { POLA_EMAIL, gagal, kirim, kirimList, meta, paginasi, validasi } from '../utils/http.js';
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

async function emailSiswaOtomatis(nis, kodeKelas) {
  const domain = String(process.env.SISWA_EMAIL_DOMAIN || 'siswa.dolan.id').trim().replace(/^@/, '');
  const base = `${nis}.${kodeKelas}`
    .toLowerCase()
    .replace(/[^a-z0-9.]+/g, '')
    .replace(/^\.+|\.+$/g, '') || 'siswa';
  let kandidat = `${base}@${domain}`;
  let urut = 1;
  while (await satu('SELECT id FROM siswa WHERE email = ?', [kandidat])) {
    urut += 1;
    kandidat = `${base}.${urut}@${domain}`;
  }
  return kandidat;
}

export async function tambahSiswa(req, res) {
  const kelasId = Number(req.params.id);
  const kelas = await kelasMilikGuru(req.auth.guruId, kelasId);

  const body = req.body || {};
  const nama = String(body.nama || '').trim().replace(/\s+/g, ' ');
  const nis = String(body.nis || '').trim();
  const emailInput = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');
  const timBaru =
    body.tim === null || body.tim === '' || body.tim === undefined ? null : String(body.tim).toUpperCase();

  validasi({
    nama: nama.length < 3 && 'Nama siswa minimal 3 huruf',
    nis: (!nis && 'NIS wajib diisi agar siswa bisa langsung masuk') || (nis.length > 30 && 'NIS maksimal 30 karakter'),
    email: emailInput && !POLA_EMAIL.test(emailInput) && 'Format email tidak valid',
    password: password && password.length < 6 && 'Kata sandi minimal 6 karakter',
    tim: timBaru && !DAFTAR_TIM.includes(timBaru) && 'Tim harus A, B, C, D, atau kosong',
  });

  const nisDipakai = await satu('SELECT id, nama FROM siswa WHERE kelas_id = ? AND nis = ?', [kelasId, nis]);
  if (nisDipakai) {
    throw gagal(409, `NIS ${nis} sudah dipakai oleh ${nisDipakai.nama} di kelas ini.`, {
      nis: 'NIS sudah dipakai di kelas ini',
    });
  }

  let email = emailInput;
  if (email) {
    if (await satu('SELECT id FROM siswa WHERE email = ?', [email])) {
      throw gagal(409, 'Email sudah terdaftar.', { email: 'Email sudah terdaftar' });
    }
  } else {
    email = await emailSiswaOtomatis(nis, kelas.kodeKelas);
  }

  const secret = password || crypto.randomBytes(16).toString('hex');
  const hash = await bcrypt.hash(secret, 10);

  const hasil = await query(
    'INSERT INTO siswa (nama, email, password_hash, kelas_id, tim, nis, bergabung_at) VALUES (?, ?, ?, ?, ?, ?, NOW())',
    [nama, email, hash, kelasId, timBaru, nis],
  );
  await kabariSmartboardKelas(req.auth.guruId);
  kirim(res, keSiswa(await siswaDiKelas(kelasId, hasil.insertId)), 201, 'Siswa berhasil ditambahkan');
}

export async function ubahSiswa(req, res) {
  const kelasId = Number(req.params.id);
  const siswaId = Number(req.params.siswaId);
  await kelasMilikGuru(req.auth.guruId, kelasId);
  await siswaDiKelas(kelasId, siswaId);

  const { nis, tim } = req.body || {};
  const timBaru = tim === null || tim === '' ? null : tim === undefined ? undefined : String(tim).toUpperCase();
  validasi({ tim: timBaru && !DAFTAR_TIM.includes(timBaru) && 'Tim harus A, B, C, D, atau kosong' });

  if (nis !== undefined) {
    const nisBaru = nis ? String(nis).trim() : null;
    if (nisBaru) {
      if (nisBaru.length > 30) throw gagal(400, 'NIS maksimal 30 karakter', { nis: 'NIS maksimal 30 karakter' });
      const bentrok = await satu('SELECT id, nama FROM siswa WHERE kelas_id = ? AND nis = ? AND id <> ?', [
        kelasId,
        nisBaru,
        siswaId,
      ]);
      if (bentrok) {
        throw gagal(409, `NIS ${nisBaru} sudah dipakai oleh ${bentrok.nama} di kelas ini.`, {
          nis: 'NIS sudah dipakai di kelas ini',
        });
      }
    }
    await query('UPDATE siswa SET nis = ? WHERE id = ?', [nisBaru, siswaId]);
  }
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
