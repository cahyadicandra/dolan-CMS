// Akun siswa untuk aplikasi Android (§3.11): daftar, masuk, kelas, tim.
import bcrypt from 'bcryptjs';
import { query, satu } from '../config/db.js';
import { POLA_EMAIL, gagal, kirim, validasi } from '../utils/http.js';
import { buatToken } from '../utils/token.js';
import { bersihkanKode } from '../utils/kode.js';
import { DAFTAR_TIM } from '../utils/mapper.js';
import { ambilAkunSiswa, daftarTimKelas } from '../models/siswa.model.js';
import { kelasDariKode } from '../models/kelas.model.js';
import { tambahNotif } from '../models/notifikasi.model.js';

const responsAuth = async (siswaId) => ({
  token: buatToken({ peran: 'siswa', siswaId }),
  akun: await ambilAkunSiswa(siswaId),
});

export async function daftar(req, res) {
  const nama = String(req.body?.nama || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  validasi({
    nama: nama.length < 3 && 'Nama minimal 3 huruf',
    email: !POLA_EMAIL.test(email) && 'Format email tidak valid',
    password: password.length < 6 && 'Kata sandi minimal 6 karakter',
  });

  if (await satu('SELECT id FROM siswa WHERE email = ?', [email])) {
    throw gagal(409, 'Email sudah terdaftar', { email: 'Email sudah terdaftar' });
  }
  const hash = await bcrypt.hash(password, 10);
  const hasil = await query('INSERT INTO siswa (nama, email, password_hash) VALUES (?, ?, ?)', [nama, email, hash]);
  kirim(res, await responsAuth(hasil.insertId), 201);
}

/**
 * Dua cara masuk:
 *  - { email, password }      akun siswa biasa
 *  - { kodeKelas, nis }       pedoman dosen: tanpa kata sandi, NIS diisi guru di halaman Kelas & Siswa
 */
export async function masuk(req, res) {
  if (req.body?.kodeKelas !== undefined || req.body?.nis !== undefined) return masukNis(req, res);
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  validasi({
    email: !email && 'Email wajib diisi',
    password: !password && 'Kata sandi wajib diisi',
  });

  const row = await satu('SELECT id, password_hash FROM siswa WHERE email = ?', [email]);
  if (!row || !(await bcrypt.compare(password, row.password_hash))) {
    throw gagal(401, 'Email atau kata sandi salah');
  }
  await query('UPDATE siswa SET login_terakhir = NOW() WHERE id = ?', [row.id]);
  kirim(res, await responsAuth(row.id), 200, 'Berhasil masuk');
}

async function masukNis(req, res) {
  const kode = bersihkanKode(req.body?.kodeKelas, 'DOLAN-KELAS:');
  const nis = String(req.body?.nis || '').trim();
  validasi({
    kodeKelas: !kode && 'Kode kelas wajib diisi',
    nis: !nis && 'NIS wajib diisi',
  });
  const baris = await query(
    'SELECT s.id FROM siswa s JOIN kelas k ON k.id = s.kelas_id WHERE k.kode_kelas = ? AND s.nis = ?',
    [kode, nis],
  );
  if (!baris.length) throw gagal(404, 'Kode kelas atau NIS tidak ditemukan');
  if (baris.length > 1) throw gagal(409, 'NIS ini dipakai lebih dari satu siswa di kelas. Minta guru membetulkannya.');
  await query('UPDATE siswa SET login_terakhir = NOW() WHERE id = ?', [baris[0].id]);
  kirim(res, await responsAuth(baris[0].id), 200, 'Berhasil masuk');
}

export async function me(req, res) {
  kirim(res, await ambilAkunSiswa(req.auth.siswaId));
}

export async function ubahMe(req, res) {
  const nama = String(req.body?.nama || '').trim();
  validasi({ nama: nama.length < 3 && 'Nama minimal 3 huruf' });
  await query('UPDATE siswa SET nama = ? WHERE id = ?', [nama, req.auth.siswaId]);
  kirim(res, await ambilAkunSiswa(req.auth.siswaId));
}

export async function gabungKelas(req, res) {
  const kode = bersihkanKode(req.body?.kodeKelas, 'DOLAN-KELAS:');
  validasi({ kodeKelas: kode.length !== 6 && 'Kode kelas berisi 6 karakter' });

  const kelas = await kelasDariKode(kode);
  if (!kelas) throw gagal(404, 'Kode kelas tidak ditemukan');

  const akun = await ambilAkunSiswa(req.auth.siswaId);
  if (akun.kelas?.id !== kelas.id) {
    if (akun.nis) {
      const bentrok = await satu(
        'SELECT id, nama FROM siswa WHERE kelas_id = ? AND nis = ? AND id <> ?',
        [kelas.id, akun.nis, req.auth.siswaId],
      );
      if (bentrok) {
        throw gagal(
          409,
          `NIS ${akun.nis} sudah dipakai oleh ${bentrok.nama} di kelas ${kelas.nama}. Minta guru membetulkan NIS terlebih dahulu.`,
        );
      }
    }
    // Pindah kelas: tim lama tidak berlaku di kelas baru.
    await query('UPDATE siswa SET kelas_id = ?, tim = NULL, bergabung_at = NOW() WHERE id = ?', [
      kelas.id,
      req.auth.siswaId,
    ]);
    await tambahNotif(kelas.guruId, 'siswa_bergabung', `${akun.nama} bergabung ke ${kelas.nama}`, akun.email);
  }
  kirim(res, await ambilAkunSiswa(req.auth.siswaId));
}

export async function keluarKelas(req, res) {
  await query('UPDATE siswa SET kelas_id = NULL, tim = NULL, bergabung_at = NULL WHERE id = ?', [req.auth.siswaId]);
  kirim(res, await ambilAkunSiswa(req.auth.siswaId));
}

async function wajibPunyaKelas(siswaId) {
  const akun = await ambilAkunSiswa(siswaId);
  if (!akun.kelas) throw gagal(409, 'Gabung ke kelas dulu dengan memindai QR kelas dari guru');
  return akun;
}

export async function daftarTim(req, res) {
  const akun = await wajibPunyaKelas(req.auth.siswaId);
  kirim(res, await daftarTimKelas(akun.kelas.id));
}

export async function gabungTim(req, res) {
  const timId = String(req.body?.timId || '').toUpperCase();
  validasi({ timId: !DAFTAR_TIM.includes(timId) && 'Tim harus A, B, C, atau D' });
  await wajibPunyaKelas(req.auth.siswaId);
  await query('UPDATE siswa SET tim = ? WHERE id = ?', [timId, req.auth.siswaId]);
  kirim(res, await ambilAkunSiswa(req.auth.siswaId));
}

export async function keluarTim(req, res) {
  await query('UPDATE siswa SET tim = NULL WHERE id = ?', [req.auth.siswaId]);
  kirim(res, await ambilAkunSiswa(req.auth.siswaId));
}
