// Smartboard & pairing (§3.3). Smartboard tidak punya akun sendiri: ia "dipinjamkan" ke guru lewat kode pairing.
import bcrypt from 'bcryptjs';
import { randomBytes } from 'crypto';
import { query, satu } from '../config/db.js';
import { gagal, kirim, validasi } from '../utils/http.js';
import { buatToken } from '../utils/token.js';
import { bersihkanKode, kodeHuruf, kodeUnik } from '../utils/kode.js';
import { ambilGuru } from '../models/guru.model.js';
import { daftarKelasGuru } from '../models/kelas.model.js';
import { tambahNotif } from '../models/notifikasi.model.js';
import { ambilSesi, keSmartboard, smartboardAktif, smartboardGuru } from '../services/sesi.service.js';
import { kirimKe } from '../realtime/io.js';

const MASA_PAIRING_MS = 60 * 1000;
const NAMA_BAWAAN = 'Smartboard kelas';

const bacaNamaRuang = (nilai) => String(nilai || '').trim().slice(0, 120) || null;

async function namaDefaultRuang(guruId) {
  const kelas = await daftarKelasGuru(guruId);
  return kelas?.[0]?.nama ? `Ruang ${kelas[0].nama}` : NAMA_BAWAAN;
}

/**
 * Pasang smartboard ke guru: satu guru satu smartboard aktif, yang lama diputus.
 * Kembalikan { token, smartboard, guru }.
 */
async function pasangkan(guruId, namaRuang) {
  await query('UPDATE smartboard SET terhubung = FALSE WHERE guru_id = ? AND terhubung = TRUE', [guruId]);
  const nama = namaRuang || (await namaDefaultRuang(guruId));
  const hasil = await query('INSERT INTO smartboard (guru_id, nama, terhubung) VALUES (?, ?, TRUE)', [
    guruId,
    nama,
  ]);
  const smartboard = keSmartboard(await satu('SELECT * FROM smartboard WHERE id = ?', [hasil.insertId]));
  await tambahNotif(guruId, 'smartboard_terhubung', 'Smartboard terhubung', `${smartboard.nama} siap menampilkan sesi.`);
  return {
    token: buatToken({ peran: 'smartboard', smartboardId: smartboard.id, guruId }),
    smartboard,
    guru: await ambilGuru(guruId),
  };
}

// POST /smartboard/pairing  { namaRuang? }  (tanpa token)
export async function pairing(req, res) {
  const kode = await kodeUnik(kodeHuruf, async (k) =>
    Boolean(await satu('SELECT id FROM pairing WHERE kode = ? AND expires_at > NOW()', [k])),
  );
  const pairingId = `pr_${randomBytes(6).toString('hex')}`;
  const expiresAt = new Date(Date.now() + MASA_PAIRING_MS);
  await query('DELETE FROM pairing WHERE expires_at < NOW() - INTERVAL 1 DAY');
  await query('INSERT INTO pairing (id, kode, nama_ruang, expires_at) VALUES (?, ?, ?, ?)', [
    pairingId,
    kode,
    bacaNamaRuang(req.body?.namaRuang),
    expiresAt,
  ]);
  kirim(res, { pairingId, kode, expiresAt: expiresAt.toISOString() });
}

// POST /smartboard/connect  { kode }  (guru mengetik kode yang tampil di smartboard)
export async function connect(req, res) {
  const kode = bersihkanKode(req.body?.kode, 'DOLAN-PAIR:');
  validasi({ kode: kode.length !== 6 && 'Kode pairing berisi 6 karakter' });

  const row = await satu(
    'SELECT * FROM pairing WHERE kode = ? AND expires_at > NOW() AND smartboard_id IS NULL ORDER BY expires_at DESC LIMIT 1',
    [kode],
  );
  if (!row) throw gagal(404, 'Kode tidak valid atau sudah kedaluwarsa');

  const hasil = await pasangkan(req.auth.guruId, row.nama_ruang);
  await query('UPDATE pairing SET smartboard_id = ? WHERE id = ?', [hasil.smartboard.id, row.id]);
  kirimKe(`pairing:${row.id}`, 'pairing:paired', hasil);
  kirim(res, { smartboard: hasil.smartboard });
}

// POST /smartboard/login  { email, password, namaRuang? }  (cadangan kalau tidak bisa pairing)
export async function login(req, res) {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  validasi({ email: !email && 'Email wajib diisi', password: !password && 'Kata sandi wajib diisi' });
  const guru = await satu('SELECT id, password_hash FROM guru WHERE email = ?', [email]);
  if (!guru || !(await bcrypt.compare(password, guru.password_hash))) {
    throw gagal(401, 'Email atau kata sandi salah');
  }
  kirim(res, await pasangkan(guru.id, bacaNamaRuang(req.body?.namaRuang)));
}

// GET /smartboard/me  (smartboard)
export async function me(req, res) {
  const smartboard = await smartboardAktif(req.auth);
  // kelas yang sedang "dibuka" di layar ini: sesi aktif terakhir yang ditampilkan ke smartboard ini
  const aktif = await satu(
    `SELECT id FROM sesi WHERE smartboard_id = ? AND status <> 'selesai' ORDER BY tampil_at DESC LIMIT 1`,
    [smartboard.id],
  );
  const sesi = aktif ? await ambilSesi(aktif.id) : null;
  const kelas = await daftarKelasGuru(req.auth.guruId);
  kirim(res, { smartboard, guru: await ambilGuru(req.auth.guruId), kelasAktif: sesi?.kelas ?? null, kelas });
}

// GET /smartboard/status  (guru)
export async function status(req, res) {
  kirim(res, (await smartboardGuru(req.auth.guruId)) || { terhubung: false });
}

// POST /smartboard/disconnect  (guru memutus smartboard-nya, atau smartboard keluar sendiri)
export async function disconnect(req, res) {
  const { peran, guruId, smartboardId } = req.auth;
  const rows =
    peran === 'smartboard'
      ? await query('SELECT id FROM smartboard WHERE id = ? AND terhubung = TRUE', [smartboardId])
      : await query('SELECT id FROM smartboard WHERE guru_id = ? AND terhubung = TRUE', [guruId]);
  for (const { id } of rows) {
    await query('UPDATE smartboard SET terhubung = FALSE WHERE id = ?', [id]);
    kirimKe(`smartboard:${id}`, 'smartboard:putus', { smartboardId: id });
  }
  kirim(res, { ok: true });
}
