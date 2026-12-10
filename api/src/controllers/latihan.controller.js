// Latihan mandiri yang disusun guru (§3.12): dibuat dari satu bab, diterbitkan ke satu/lebih kelas.
import { query, satu, transaksi } from '../config/db.js';
import { gagal, kirim, validasi } from '../utils/http.js';
import { STATUS_LATIHAN, TIPE_LATIHAN } from '../utils/latihan.js';
import { tambahNotif } from '../models/notifikasi.model.js';
import {
  barisLatihan,
  daftarBarisLatihan,
  keLatihan,
  laporanLatihan,
  latihanMilikGuru,
  soalLatihan,
} from '../services/latihan.service.js';

const angkaUnik = (daftar) => [...new Set((Array.isArray(daftar) ? daftar : []).map(Number).filter(Number.isInteger))];

/** Validasi body POST/PUT (§3.12) lalu kembalikan kolom siap simpan. */
async function bacaBody(guruId, body = {}, lama = null) {
  const babId = Number(body.babId);
  const soalIds = angkaUnik(body.soalIds);
  const kelasIds = angkaUnik(body.kelasIds);
  const status = body.status || lama?.status || 'draft';
  const tenggat = body.tenggat ? new Date(body.tenggat) : null;

  const bab =
    babId &&
    (await satu('SELECT b.id, b.nama FROM bab b JOIN mapel m ON m.id = b.mapel_id WHERE b.id = ? AND m.guru_id = ?', [
      babId,
      guruId,
    ]));
  validasi({
    babId: !bab && 'Pilih paket (bab) dari bank soal Anda',
    soalIds: !soalIds.length && 'Pilih minimal satu soal',
    kelasIds: !kelasIds.length && 'Pilih minimal satu kelas tujuan',
    status: !STATUS_LATIHAN.includes(status) && 'Status harus draft, terbit, atau ditutup',
    tenggat: tenggat && Number.isNaN(tenggat.getTime()) && 'Tanggal tenggat tidak valid',
  });

  const soal = await query('SELECT id, bab_id, tipe_soal, status_review FROM soal WHERE id IN (?)', [soalIds]);
  const soalValid =
    soal.length === soalIds.length &&
    soal.every((s) => s.bab_id === bab.id && s.status_review === 'direview' && TIPE_LATIHAN.includes(s.tipe_soal));
  if (!soalValid) {
    throw gagal(400, 'Soal latihan harus dari bab ini, sudah direview, dan bertipe pilihan ganda atau benar/salah', {
      soalIds: 'Ada soal yang tidak memenuhi syarat',
    });
  }

  const kelas = await query('SELECT id FROM kelas WHERE id IN (?) AND guru_id = ?', [kelasIds, guruId]);
  if (kelas.length !== kelasIds.length) throw gagal(400, 'Ada kelas yang bukan milik Anda', { kelasIds: 'Kelas tidak valid' });

  return {
    babId: bab.id,
    judul: String(body.judul || '').trim().slice(0, 150) || `Latihan ${bab.nama}`,
    soalIds,
    kelasIds,
    izinkanPetunjuk: body.izinkanPetunjuk !== false,
    tenggat,
    status,
  };
}

async function simpanRelasi(conn, latihanId, { soalIds, kelasIds }, { gantiSoal = true } = {}) {
  await conn.query('DELETE FROM latihan_kelas WHERE latihan_id = ?', [latihanId]);
  await conn.query('INSERT INTO latihan_kelas (latihan_id, kelas_id) VALUES ?', [kelasIds.map((k) => [latihanId, k])]);
  if (!gantiSoal) return;
  await conn.query('DELETE FROM latihan_soal WHERE latihan_id = ?', [latihanId]);
  await conn.query('INSERT INTO latihan_soal (latihan_id, urutan, soal_id) VALUES ?', [
    soalIds.map((s, i) => [latihanId, i + 1, s]),
  ]);
}

const notifTerbit = (guruId, judul) =>
  tambahNotif(guruId, 'soal_baru', 'Latihan diterbitkan', `${judul} kini muncul di aplikasi siswa.`);

// GET /latihan?status=&kelasId=
export async function daftar(req, res) {
  const syarat = ['l.guru_id = ?'];
  const nilai = [req.auth.guruId];
  if (STATUS_LATIHAN.includes(req.query.status)) {
    syarat.push('l.status = ?');
    nilai.push(req.query.status);
  }
  if (req.query.kelasId) {
    syarat.push('EXISTS (SELECT 1 FROM latihan_kelas lk WHERE lk.latihan_id = l.id AND lk.kelas_id = ?)');
    nilai.push(Number(req.query.kelasId));
  }
  const rows = await daftarBarisLatihan(syarat.join(' AND '), nilai);
  kirim(res, await Promise.all(rows.map(keLatihan)));
}

export async function buat(req, res) {
  const guruId = req.auth.guruId;
  const d = await bacaBody(guruId, req.body);
  const id = await transaksi(async (conn) => {
    const [hasil] = await conn.query(
      `INSERT INTO latihan (guru_id, bab_id, judul, izinkan_petunjuk, tenggat, status, terbit_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [guruId, d.babId, d.judul, d.izinkanPetunjuk, d.tenggat, d.status, d.status === 'terbit' ? new Date() : null],
    );
    await simpanRelasi(conn, hasil.insertId, d);
    return hasil.insertId;
  });
  if (d.status === 'terbit') await notifTerbit(guruId, d.judul);
  kirim(res, await keLatihan(await barisLatihan(id)), 201, 'Latihan tersimpan');
}

// GET /latihan/:id → Latihan + soal
export async function detail(req, res) {
  const row = await latihanMilikGuru(req.auth.guruId, req.params.id);
  kirim(res, { ...(await keLatihan(row)), soal: await soalLatihan(row.id) });
}

export async function ubah(req, res) {
  const guruId = req.auth.guruId;
  const lama = await latihanMilikGuru(guruId, req.params.id);
  const d = await bacaBody(guruId, req.body, lama);

  const soalLama = (await soalLatihan(lama.id)).map((s) => s.id);
  const soalBerubah = soalLama.join() !== d.soalIds.join();
  const sudahDikerjakan = await satu('SELECT id FROM percobaan_latihan WHERE latihan_id = ? LIMIT 1', [lama.id]);
  if (soalBerubah && sudahDikerjakan) {
    throw gagal(409, 'Soal tidak bisa diubah karena sudah ada siswa yang mengerjakan. Buat latihan baru saja.');
  }

  await transaksi(async (conn) => {
    await conn.query(
      `UPDATE latihan SET bab_id = ?, judul = ?, izinkan_petunjuk = ?, tenggat = ?, status = ?,
              terbit_at = COALESCE(terbit_at, ?) WHERE id = ?`,
      [d.babId, d.judul, d.izinkanPetunjuk, d.tenggat, d.status, d.status === 'terbit' ? new Date() : null, lama.id],
    );
    await simpanRelasi(conn, lama.id, d, { gantiSoal: soalBerubah });
  });
  if (d.status === 'terbit' && lama.status !== 'terbit') await notifTerbit(guruId, d.judul);
  kirim(res, await keLatihan(await barisLatihan(lama.id)));
}

// PATCH /latihan/:id/status { status }
export async function ubahStatus(req, res) {
  const lama = await latihanMilikGuru(req.auth.guruId, req.params.id);
  const status = req.body?.status;
  validasi({ status: !STATUS_LATIHAN.includes(status) && 'Status harus draft, terbit, atau ditutup' });
  await query('UPDATE latihan SET status = ?, terbit_at = COALESCE(terbit_at, ?) WHERE id = ?', [
    status,
    status === 'terbit' ? new Date() : null,
    lama.id,
  ]);
  if (status === 'terbit' && lama.status !== 'terbit') await notifTerbit(req.auth.guruId, lama.judul);
  const pesan = { terbit: 'Latihan diterbitkan', ditutup: 'Latihan ditutup', draft: 'Latihan dijadikan draf' }[status];
  kirim(res, await keLatihan(await barisLatihan(lama.id)), 200, pesan);
}

// DELETE /latihan/:id (hasil siswa ikut terhapus, poin yang sudah didapat tetap di poin_siswa)
export async function hapus(req, res) {
  const lama = await latihanMilikGuru(req.auth.guruId, req.params.id);
  await query('DELETE FROM latihan WHERE id = ?', [lama.id]);
  kirim(res, { ok: true }, 200, 'Latihan dihapus');
}

// GET /laporan/latihan/:id
export async function laporan(req, res) {
  const row = await latihanMilikGuru(req.auth.guruId, req.params.id);
  kirim(res, await laporanLatihan(row));
}
