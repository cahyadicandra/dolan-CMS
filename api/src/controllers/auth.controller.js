// Auth guru (§3.2) & pengaturan profil (§3.10).
import bcrypt from 'bcryptjs';
import { query, satu } from '../config/db.js';
import { gagal, kirim, validasi } from '../utils/http.js';
import { buatToken } from '../utils/token.js';
import { ambilGuru } from '../models/guru.model.js';
import { TEMPLATE_GAME } from '../utils/template.js';

export async function login(req, res) {
  const { email, password } = req.body || {};
  validasi({
    email: !email && 'Email wajib diisi',
    password: !password && 'Kata sandi wajib diisi',
  });

  const row = await satu('SELECT id, password_hash FROM guru WHERE email = ?', [String(email).trim().toLowerCase()]);
  if (!row || !(await bcrypt.compare(String(password), row.password_hash))) {
    throw gagal(401, 'Email atau kata sandi salah');
  }

  const token = buatToken({ peran: 'guru', guruId: row.id });
  kirim(res, { token, guru: await ambilGuru(row.id) });
}

export async function me(req, res) {
  const guru = await ambilGuru(req.auth.guruId);
  if (!guru) throw gagal(401, 'Akun guru tidak ditemukan');
  kirim(res, guru);
}

export async function ubahProfil(req, res) {
  const body = req.body || {};
  const { nama, foto } = body;
  validasi({ nama: (!nama || String(nama).trim().length < 3) && 'Nama minimal 3 huruf' });

  // sekolahId opsional: tidak dikirim = tetap, null = kosongkan, angka = harus terdaftar
  const kirimSekolah = Object.prototype.hasOwnProperty.call(body, 'sekolahId');
  const sekolahId = body.sekolahId === null || body.sekolahId === '' ? null : Number(body.sekolahId);
  if (kirimSekolah && sekolahId !== null) {
    const ada = Number.isInteger(sekolahId) && (await satu('SELECT id FROM sekolah WHERE id = ?', [sekolahId]));
    validasi({ sekolahId: !ada && 'Sekolah tidak terdaftar' });
  }

  await query(
    `UPDATE guru SET nama = ?, foto = ?${kirimSekolah ? ', sekolah_id = ?' : ''} WHERE id = ?`,
    [String(nama).trim(), foto ?? null, ...(kirimSekolah ? [sekolahId] : []), req.auth.guruId],
  );
  kirim(res, await ambilGuru(req.auth.guruId));
}

export async function daftarSekolah(req, res) {
  kirim(res, await query('SELECT id, nama FROM sekolah ORDER BY nama'));
}

export function daftarTemplate(req, res) {
  kirim(res, TEMPLATE_GAME);
}

export async function ubahPassword(req, res) {
  const { passwordLama, passwordBaru } = req.body || {};
  validasi({
    passwordLama: !passwordLama && 'Kata sandi lama wajib diisi',
    passwordBaru: (!passwordBaru || String(passwordBaru).length < 8) && 'Kata sandi baru minimal 8 karakter',
  });

  const row = await satu('SELECT password_hash FROM guru WHERE id = ?', [req.auth.guruId]);
  if (!row || !(await bcrypt.compare(String(passwordLama), row.password_hash))) {
    throw gagal(400, 'Kata sandi lama salah', { passwordLama: 'Kata sandi lama salah' });
  }
  const hash = await bcrypt.hash(String(passwordBaru), 10);
  await query('UPDATE guru SET password_hash = ? WHERE id = ?', [hash, req.auth.guruId]);
  kirim(res, { ok: true });
}
