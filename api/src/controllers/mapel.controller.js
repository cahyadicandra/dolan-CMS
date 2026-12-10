// Mapel & bab milik guru (§3.5). Hapus hanya kalau kosong supaya riwayat sesi & latihan aman.
import { query, satu, transaksi } from '../config/db.js';
import { gagal, kirim, validasi } from '../utils/http.js';

const keMapel = (row) => ({ id: row.id, nama: row.nama });
const keBab = (row) => ({ id: row.id, mapelId: row.mapel_id, nomor: row.nomor, nama: row.nama });

const bacaNama = (body, label, maks) => {
  const nama = String(body.nama || '').trim().replace(/\s+/g, ' ');
  validasi({ nama: (!nama && `Nama ${label} wajib diisi`) || (nama.length > maks && `Nama ${label} maksimal ${maks} karakter`) });
  return nama;
};

async function mapelMilikGuru(guruId, id) {
  const row = await satu('SELECT * FROM mapel WHERE id = ? AND guru_id = ?', [id, guruId]);
  if (!row) throw gagal(404, 'Mapel tidak ditemukan');
  return row;
}

async function babMilikGuru(guruId, id) {
  const row = await satu(
    'SELECT b.* FROM bab b JOIN mapel m ON m.id = b.mapel_id WHERE b.id = ? AND m.guru_id = ?',
    [id, guruId],
  );
  if (!row) throw gagal(404, 'Bab tidak ditemukan');
  return row;
}

async function cekNamaMapel(guruId, nama, kecualiId = 0) {
  const ada = await satu('SELECT id FROM mapel WHERE guru_id = ? AND LOWER(nama) = LOWER(?) AND id <> ?', [
    guruId,
    nama,
    kecualiId,
  ]);
  if (ada) throw gagal(409, `Mapel "${nama}" sudah ada`);
}

async function cekNamaBab(mapelId, nama, kecualiId = 0) {
  const ada = await satu('SELECT id FROM bab WHERE mapel_id = ? AND LOWER(nama) = LOWER(?) AND id <> ?', [
    mapelId,
    nama,
    kecualiId,
  ]);
  if (ada) throw gagal(409, `Bab "${nama}" sudah ada di mapel ini`);
}

/** Jumlah soal, sesi, dan latihan yang memakai bab-bab ini. */
async function isiBab(babIds) {
  if (!babIds.length) return { soal: 0, sesi: 0, latihan: 0 };
  const row = await satu(
    `SELECT (SELECT COUNT(*) FROM soal WHERE bab_id IN (?)) AS soal,
            (SELECT COUNT(*) FROM sesi WHERE bab_id IN (?)) AS sesi,
            (SELECT COUNT(*) FROM latihan WHERE bab_id IN (?)) AS latihan`,
    [babIds, babIds, babIds],
  );
  return { soal: Number(row.soal), sesi: Number(row.sesi), latihan: Number(row.latihan) };
}

function pesanTidakKosong(isi, subjek) {
  const bagian = [
    isi.soal && `${isi.soal} soal`,
    isi.sesi && `${isi.sesi} sesi`,
    isi.latihan && `${isi.latihan} latihan`,
  ].filter(Boolean);
  return bagian.length ? `${subjek} masih dipakai ${bagian.join(', ')}. Pindahkan atau hapus dulu isinya.` : '';
}

const daftarBab = (mapelId) => query('SELECT * FROM bab WHERE mapel_id = ? ORDER BY nomor', [mapelId]);

/** Tulis ulang nomor bab 1..n sesuai urutan id. Dua tahap supaya tidak bentrok UNIQUE (mapel_id, nomor). */
async function nomoriUlang(conn, mapelId, babIds) {
  await conn.query('UPDATE bab SET nomor = nomor + 10000 WHERE mapel_id = ?', [mapelId]);
  for (const [i, id] of babIds.entries()) {
    await conn.query('UPDATE bab SET nomor = ? WHERE id = ?', [i + 1, id]);
  }
}

// --- Mapel ---

export async function daftar(req, res) {
  const rows = await query('SELECT * FROM mapel WHERE guru_id = ? ORDER BY nama', [req.auth.guruId]);
  kirim(res, rows.map(keMapel));
}

export async function buat(req, res) {
  const nama = bacaNama(req.body ?? {}, 'mapel', 100);
  await cekNamaMapel(req.auth.guruId, nama);
  const hasil = await query('INSERT INTO mapel (guru_id, nama) VALUES (?, ?)', [req.auth.guruId, nama]);
  kirim(res, { id: hasil.insertId, nama }, 201);
}

export async function ubah(req, res) {
  const id = Number(req.params.id);
  await mapelMilikGuru(req.auth.guruId, id);
  const nama = bacaNama(req.body ?? {}, 'mapel', 100);
  await cekNamaMapel(req.auth.guruId, nama, id);
  await query('UPDATE mapel SET nama = ? WHERE id = ?', [nama, id]);
  kirim(res, { id, nama });
}

export async function hapus(req, res) {
  const id = Number(req.params.id);
  const mapel = await mapelMilikGuru(req.auth.guruId, id);
  const babIds = (await daftarBab(id)).map((b) => b.id);
  const pesan = pesanTidakKosong(await isiBab(babIds), `Mapel ${mapel.nama}`);
  if (pesan) throw gagal(409, pesan);
  await query('DELETE FROM mapel WHERE id = ?', [id]); // bab kosong ikut terhapus (CASCADE)
  kirim(res, { ok: true });
}

// --- Bab ---

export async function daftarBabMapel(req, res) {
  const id = Number(req.params.id);
  await mapelMilikGuru(req.auth.guruId, id);
  kirim(res, (await daftarBab(id)).map(keBab));
}

export async function buatBab(req, res) {
  const mapelId = Number(req.params.id);
  await mapelMilikGuru(req.auth.guruId, mapelId);
  const nama = bacaNama(req.body ?? {}, 'bab', 150);
  const nomorDiminta = req.body?.nomor === undefined || req.body?.nomor === null || req.body?.nomor === '' ? null : Number(req.body.nomor);
  validasi({ nomor: nomorDiminta !== null && !(Number.isInteger(nomorDiminta) && nomorDiminta >= 1) && 'Nomor bab harus bilangan bulat ≥ 1' });
  await cekNamaBab(mapelId, nama);

  const babId = await transaksi(async (conn) => {
    const [lama] = await conn.query('SELECT id FROM bab WHERE mapel_id = ? ORDER BY nomor FOR UPDATE', [mapelId]);
    const posisi = nomorDiminta === null ? lama.length : Math.min(nomorDiminta - 1, lama.length);
    const [hasil] = await conn.query('INSERT INTO bab (mapel_id, nomor, nama) VALUES (?, ?, ?)', [mapelId, 100000, nama]);
    const urutan = lama.map((b) => b.id);
    urutan.splice(posisi, 0, hasil.insertId);
    await nomoriUlang(conn, mapelId, urutan);
    return hasil.insertId;
  });
  kirim(res, keBab(await satu('SELECT * FROM bab WHERE id = ?', [babId])), 201);
}

export async function urutkanBab(req, res) {
  const mapelId = Number(req.params.id);
  await mapelMilikGuru(req.auth.guruId, mapelId);
  const babIds = Array.isArray(req.body?.babIds) ? req.body.babIds.map(Number) : null;
  const ada = (await daftarBab(mapelId)).map((b) => b.id);
  const cocok =
    babIds &&
    babIds.length === ada.length &&
    new Set(babIds).size === babIds.length &&
    babIds.every((id) => ada.includes(id));
  validasi({ babIds: !cocok && 'babIds harus berisi semua bab mapel ini tepat sekali' });

  await transaksi((conn) => nomoriUlang(conn, mapelId, babIds));
  kirim(res, (await daftarBab(mapelId)).map(keBab));
}

export async function ubahBab(req, res) {
  const id = Number(req.params.id);
  const bab = await babMilikGuru(req.auth.guruId, id);
  const nama = bacaNama(req.body ?? {}, 'bab', 150);
  await cekNamaBab(bab.mapel_id, nama, id);
  await query('UPDATE bab SET nama = ? WHERE id = ?', [nama, id]);
  kirim(res, keBab({ ...bab, nama }));
}

export async function hapusBab(req, res) {
  const id = Number(req.params.id);
  const bab = await babMilikGuru(req.auth.guruId, id);
  const pesan = pesanTidakKosong(await isiBab([id]), `Bab ${bab.nomor}: ${bab.nama}`);
  if (pesan) throw gagal(409, pesan);

  await transaksi(async (conn) => {
    await conn.query('DELETE FROM bab WHERE id = ?', [id]);
    const [sisa] = await conn.query('SELECT id FROM bab WHERE mapel_id = ? ORDER BY nomor', [bab.mapel_id]);
    await nomoriUlang(conn, bab.mapel_id, sisa.map((b) => b.id));
  });
  kirim(res, { ok: true });
}
