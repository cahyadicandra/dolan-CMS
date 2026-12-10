// Bank soal milik guru (§3.6). Soal ikut mapel guru; hapus ditolak kalau sudah dipakai sesi/latihan.
import { query, satu } from '../config/db.js';
import { gagal, kirim, kirimList, meta, paginasi, validasi } from '../utils/http.js';
import { keSoal } from '../utils/mapper.js';
import { tambahNotif } from '../models/notifikasi.model.js';
import { soalMilikGuru } from '../models/soal.model.js';

const TIPE = ['pilihan_ganda', 'benar_salah', 'pilihan_ganda_kompleks'];
const LEVEL = ['C1', 'C2', 'C3', 'C4', 'C5', 'C6'];
const KESULITAN = ['mudah', 'sedang', 'sulit'];
const STATUS = ['draft', 'direview'];
const HURUF = ['A', 'B', 'C', 'D'];
const OPSI_BENAR_SALAH = { A: 'Benar', B: 'Salah' };

/** Validasi body POST/PUT lalu kembalikan kolom siap simpan. */
async function bacaBodySoal(guruId, body = {}) {
  const tipeSoal = body.tipeSoal || 'pilihan_ganda';
  const levelBloom = body.levelBloom || 'C3';
  const kesulitan = body.kesulitan || 'sedang';
  const durasi = body.durasi === undefined || body.durasi === null || body.durasi === '' ? 30 : Number(body.durasi);
  const statusReview = body.statusReview || 'draft';
  const teks = String(body.teks || '').trim();
  const pembahasan = String(body.pembahasan || '').trim() || null;
  const mapelId = Number(body.mapelId);
  const babId = Number(body.babId);

  let opsi = null;
  let kunci = null;
  const errors = {
    teks: !teks && 'Teks soal wajib diisi',
    tipeSoal: !TIPE.includes(tipeSoal) && 'Tipe soal tidak dikenal',
    levelBloom: !LEVEL.includes(levelBloom) && 'Level Bloom harus C1–C6',
    kesulitan: !KESULITAN.includes(kesulitan) && 'Kesulitan harus mudah, sedang, atau sulit',
    durasi: !(Number.isInteger(durasi) && durasi >= 10 && durasi <= 300) && 'Durasi harus 10–300 detik',
    statusReview: !STATUS.includes(statusReview) && 'Status review harus draft atau direview',
  };

  if (tipeSoal === 'benar_salah') {
    opsi = { ...OPSI_BENAR_SALAH };
    kunci = String(body.kunci || '').toUpperCase();
    errors.kunci = !['A', 'B'].includes(kunci) && 'Kunci benar/salah harus A (Benar) atau B (Salah)';
  } else if (TIPE.includes(tipeSoal)) {
    const sumber = body.opsi && typeof body.opsi === 'object' ? body.opsi : {};
    opsi = Object.fromEntries(HURUF.map((h) => [h, String(sumber[h] ?? '').trim()]));
    const kosong = HURUF.filter((h) => !opsi[h]);
    errors.opsi = kosong.length > 0 && `Opsi ${kosong.join(', ')} belum diisi`;
    if (tipeSoal === 'pilihan_ganda_kompleks') {
      const daftar = Array.isArray(body.kunci) ? body.kunci.map((h) => String(h).toUpperCase()) : [];
      kunci = [...new Set(daftar)].sort();
      errors.kunci =
        !(kunci.length >= 2 && kunci.length === daftar.length && kunci.every((h) => HURUF.includes(h))) &&
        'Kunci pilih lebih dari satu: 2–4 huruf unik dari A–D';
    } else {
      kunci = String(body.kunci || '').toUpperCase();
      errors.kunci = !HURUF.includes(kunci) && 'Kunci harus satu huruf A–D';
    }
  }

  // bab harus milik mapel, dan mapel milik guru
  const bab =
    Number.isInteger(mapelId) &&
    Number.isInteger(babId) &&
    (await satu(
      'SELECT b.id FROM bab b JOIN mapel m ON m.id = b.mapel_id WHERE b.id = ? AND b.mapel_id = ? AND m.guru_id = ?',
      [babId, mapelId, guruId],
    ));
  errors.babId = !bab && 'Bab tidak ditemukan di mapel ini';

  validasi(errors);
  return { mapelId, babId, tipeSoal, levelBloom, kesulitan, durasi, teks, opsi, kunci, pembahasan, statusReview };
}

const ambilSoal = async (id) => keSoal(await satu('SELECT * FROM soal WHERE id = ?', [id]));

// GET /soal/paket
export async function paket(req, res) {
  const mapel = await query('SELECT id, nama FROM mapel WHERE guru_id = ? ORDER BY nama', [req.auth.guruId]);
  const bab = await query(
    `SELECT b.id, b.mapel_id, b.nomor, b.nama,
            COUNT(s.id) AS jumlah,
            COALESCE(SUM(s.status_review = 'direview'), 0) AS direview,
            COALESCE(SUM(s.tipe_soal = 'pilihan_ganda'), 0) AS pg,
            COALESCE(SUM(s.tipe_soal = 'benar_salah'), 0) AS bs,
            COALESCE(SUM(s.tipe_soal = 'pilihan_ganda_kompleks'), 0) AS pgk
       FROM bab b JOIN mapel m ON m.id = b.mapel_id
       LEFT JOIN soal s ON s.bab_id = b.id
      WHERE m.guru_id = ?
      GROUP BY b.id ORDER BY b.nomor`,
    [req.auth.guruId],
  );
  kirim(
    res,
    mapel.map((m) => ({
      mapel: { id: m.id, nama: m.nama },
      paket: bab
        .filter((b) => b.mapel_id === m.id)
        .map((b) => ({
          bab: { id: b.id, mapelId: b.mapel_id, nomor: b.nomor, nama: b.nama },
          jumlahSoal: Number(b.jumlah),
          direview: Number(b.direview),
          perTipe: { pilihan_ganda: Number(b.pg), benar_salah: Number(b.bs), pilihan_ganda_kompleks: Number(b.pgk) },
        })),
    })),
  );
}

// GET /soal/stats
export async function stats(req, res) {
  const row = await satu(
    `SELECT COUNT(*) AS total,
            COALESCE(SUM(s.status_review = 'direview'), 0) AS direview,
            COALESCE(SUM(s.level_bloom IN ('C4', 'C5', 'C6')), 0) AS hots
       FROM soal s JOIN mapel m ON m.id = s.mapel_id WHERE m.guru_id = ?`,
    [req.auth.guruId],
  );
  kirim(res, { total: Number(row.total), direview: Number(row.direview), hots: Number(row.hots) });
}

// GET /soal
export async function daftar(req, res) {
  const q = req.query;
  const syarat = ['m.guru_id = ?'];
  const nilai = [req.auth.guruId];
  const filter = [
    ['mapelId', 's.mapel_id', Number],
    ['babId', 's.bab_id', Number],
    ['tipeSoal', 's.tipe_soal', String],
    ['levelBloom', 's.level_bloom', String],
    ['kesulitan', 's.kesulitan', String],
    ['statusReview', 's.status_review', String],
  ];
  for (const [param, kolom, ubah] of filter) {
    if (q[param] !== undefined && q[param] !== '') {
      syarat.push(`${kolom} = ?`);
      nilai.push(ubah(q[param]));
    }
  }
  if (q.q) {
    syarat.push('s.teks LIKE ?');
    nilai.push(`%${String(q.q).trim()}%`);
  }

  const hal = paginasi(q);
  const where = syarat.join(' AND ');
  const total = await satu(`SELECT COUNT(*) AS n FROM soal s JOIN mapel m ON m.id = s.mapel_id WHERE ${where}`, nilai);
  const rows = await query(
    `SELECT s.* FROM soal s JOIN mapel m ON m.id = s.mapel_id WHERE ${where}
      ORDER BY s.created_at DESC, s.id DESC LIMIT ? OFFSET ?`,
    [...nilai, hal.limit, hal.offset],
  );
  kirimList(res, rows.map((r) => keSoal(r)), meta(hal, Number(total.n)));
}

// GET /soal/:id
export async function detail(req, res) {
  kirim(res, keSoal(await soalMilikGuru(req.auth.guruId, Number(req.params.id))));
}

// POST /soal
export async function buat(req, res) {
  const s = await bacaBodySoal(req.auth.guruId, req.body);
  const hasil = await query(
    `INSERT INTO soal (guru_id, mapel_id, bab_id, tipe_soal, level_bloom, kesulitan, durasi, teks, opsi, kunci, pembahasan, status_review)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      req.auth.guruId,
      s.mapelId,
      s.babId,
      s.tipeSoal,
      s.levelBloom,
      s.kesulitan,
      s.durasi,
      s.teks,
      JSON.stringify(s.opsi),
      JSON.stringify(s.kunci),
      s.pembahasan,
      s.statusReview,
    ],
  );
  const potong = s.teks.length > 60 ? `${s.teks.slice(0, 60)}...` : s.teks;
  await tambahNotif(req.auth.guruId, s.statusReview === 'direview' ? 'soal_baru' : 'soal_perlu_review', s.statusReview === 'direview' ? 'Soal baru ditambahkan' : 'Soal baru perlu direview', potong);
  kirim(res, await ambilSoal(hasil.insertId), 201);
}

// PUT /soal/:id
export async function ubah(req, res) {
  const id = Number(req.params.id);
  await soalMilikGuru(req.auth.guruId, id);
  const s = await bacaBodySoal(req.auth.guruId, req.body);
  await query(
    `UPDATE soal SET mapel_id = ?, bab_id = ?, tipe_soal = ?, level_bloom = ?, kesulitan = ?, durasi = ?,
                     teks = ?, opsi = ?, kunci = ?, pembahasan = ?, status_review = ? WHERE id = ?`,
    [
      s.mapelId,
      s.babId,
      s.tipeSoal,
      s.levelBloom,
      s.kesulitan,
      s.durasi,
      s.teks,
      JSON.stringify(s.opsi),
      JSON.stringify(s.kunci),
      s.pembahasan,
      s.statusReview,
      id,
    ],
  );
  kirim(res, await ambilSoal(id));
}

// PATCH /soal/:id/review  body { statusReview? } (bawaan: direview)
export async function review(req, res) {
  const id = Number(req.params.id);
  await soalMilikGuru(req.auth.guruId, id);
  const status = req.body?.statusReview || 'direview';
  validasi({ statusReview: !STATUS.includes(status) && 'Status review harus draft atau direview' });
  await query('UPDATE soal SET status_review = ? WHERE id = ?', [status, id]);
  kirim(res, await ambilSoal(id));
}

// DELETE /soal/:id
export async function hapus(req, res) {
  const id = Number(req.params.id);
  await soalMilikGuru(req.auth.guruId, id);
  const pakai = await satu(
    `SELECT (SELECT COUNT(*) FROM sesi_soal WHERE soal_id = ?) AS sesi,
            (SELECT COUNT(*) FROM latihan_soal WHERE soal_id = ?) AS latihan`,
    [id, id],
  );
  const bagian = [Number(pakai.sesi) && `${pakai.sesi} sesi`, Number(pakai.latihan) && `${pakai.latihan} latihan`].filter(Boolean);
  if (bagian.length) {
    throw gagal(409, `Soal ini sudah dipakai ${bagian.join(' dan ')}, jadi tidak bisa dihapus supaya riwayat nilai tetap utuh.`);
  }
  await query('DELETE FROM soal WHERE id = ?', [id]);
  kirim(res, { ok: true });
}
