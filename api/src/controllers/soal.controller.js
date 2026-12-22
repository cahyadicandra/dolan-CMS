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

function ekstrakArrayJson(teks) {
  const bersih = String(teks || '')
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim();
  const mulai = bersih.indexOf('[');
  const akhir = bersih.lastIndexOf(']');
  if (mulai === -1 || akhir === -1 || akhir <= mulai) return null;
  try {
    const parsed = JSON.parse(bersih.slice(mulai, akhir + 1));
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

// POST /soal/generate-ai { mapelId, babId, topik?, jumlah?, tipeSoal?, levelBloom?, kesulitan?, durasi? }
export async function generateAi(req, res) {
  const apiKey = String(process.env.OPENROUTER_API_KEY || '').trim();
  if (!apiKey) {
    throw gagal(400, 'OPENROUTER_API_KEY belum diisi di api/.env. Isi key OpenRouter lalu restart server API.');
  }

  const body = req.body || {};
  const mapelId = Number(body.mapelId);
  const babId = Number(body.babId);
  const jumlah = Math.min(10, Math.max(1, Number(body.jumlah) || 5));
  const tipeSoal = body.tipeSoal || 'pilihan_ganda';
  const levelBloom = body.levelBloom || 'C3';
  const kesulitan = body.kesulitan || 'sedang';
  const durasi = body.durasi === undefined || body.durasi === '' ? 30 : Number(body.durasi);
  const topikInput = String(body.topik || '').trim();
  const promptTambahan = String(body.prompt || '').trim();

  const bab =
    Number.isInteger(mapelId) &&
    Number.isInteger(babId) &&
    (await satu(
      'SELECT b.id, b.nama AS bab_nama, m.nama AS mapel_nama FROM bab b JOIN mapel m ON m.id = b.mapel_id WHERE b.id = ? AND b.mapel_id = ? AND m.guru_id = ?',
      [babId, mapelId, req.auth.guruId],
    ));

  validasi({
    babId: !bab && 'Bab tidak ditemukan di mapel ini',
    prompt: promptTambahan.length < 5 && 'Prompt / arah soal wajib diisi (minimal 5 karakter)',
    tipeSoal: !TIPE.includes(tipeSoal) && 'Tipe soal tidak dikenal',
    levelBloom: !LEVEL.includes(levelBloom) && 'Level Bloom harus C1–C6',
    kesulitan: !KESULITAN.includes(kesulitan) && 'Kesulitan harus mudah, sedang, atau sulit',
    durasi: !(Number.isInteger(durasi) && durasi >= 10 && durasi <= 300) && 'Durasi harus 10–300 detik',
  });

  const topik = topikInput || `${bab.mapel_nama} — ${bab.bab_nama}`;
  const model = String(process.env.OPENROUTER_MODEL || 'openrouter/free').trim();

  const formatKunci =
    tipeSoal === 'benar_salah'
      ? `"opsi": { "A": "Benar", "B": "Salah" }, "kunci": "A" (atau "B")`
      : tipeSoal === 'pilihan_ganda_kompleks'
        ? `"opsi": { "A": "...", "B": "...", "C": "...", "D": "..." }, "kunci": ["A", "C"] (minimal 2 huruf benar)`
        : `"opsi": { "A": "...", "B": "...", "C": "...", "D": "..." }, "kunci": "A" (satu huruf benar A-D)`;

  const prompt = [
    `ARAH & INSTRUKSI UTAMA DARI GURU (PRIORITAS TERTINGGI, WAJIB DIIKUTI SECARA KETAT):`,
    `${promptTambahan}`,
    ``,
    `Detail paket soal:`,
    `- Jumlah soal: tepat ${jumlah} soal (berbahasa Indonesia)`,
    `- Mata pelajaran: ${bab.mapel_nama}`,
    `- Bab: ${bab.bab_nama}`,
    `- Topik / materi: ${topik}`,
    `- Tipe soal: ${tipeSoal}`,
    `- Level Bloom: ${levelBloom}`,
    `- Tingkat kesulitan: ${kesulitan}`,
    ``,
    `Pastikan seluruh pertanyaan, pilihan jawaban, dan pembahasan benar-benar mengikuti arah & instruksi guru di atas.`,
    `Aturan output: BALAS HANYA DENGAN ARRAY JSON VALID tanpa teks tambahan atau markdown.`,
    `Format setiap item: { "teks": "pertanyaan", ${formatKunci}, "pembahasan": "penjelasan singkat" }`,
  ].join('\n');

  const maxTokens = Math.min(2800, jumlah * 320 + 250);
  const daftarModel = [...new Set([model, 'nvidia/nemotron-3.5-lightning:free', 'openrouter/free'])];

  let aiText = '';
  let lastErr = '';
  for (const kandidat of daftarModel) {
    try {
      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'X-Title': 'DOLAN CMS',
        },
        body: JSON.stringify({
          model: kandidat,
          messages: [
            {
              role: 'system',
              content: 'Kamu adalah pembuat soal pendidikan profesional berbahasa Indonesia. Balas hanya JSON array valid tanpa penjelasan tambahan.',
            },
            { role: 'user', content: prompt },
          ],
          temperature: 0.6,
          max_tokens: maxTokens,
          reasoning: { enabled: false },
        }),
        signal: AbortSignal.timeout(35000),
      });

      const data = await response.json().catch(() => null);
      if (!response.ok) {
        lastErr = data?.error?.message || `OpenRouter error (${response.status})`;
        continue;
      }
      const teks = data?.choices?.[0]?.message?.content || '';
      if (teks.trim()) {
        aiText = teks;
        break;
      }
      lastErr = 'Respons AI kosong.';
    } catch (err) {
      lastErr = err.name === 'TimeoutError' ? 'Model terlalu lama merespons (timeout 35 detik).' : err.message;
    }
  }

  if (!aiText) {
    throw gagal(400, `Gagal membuat soal via OpenRouter: ${lastErr || 'Coba lagi beberapa saat.'}`);
  }

  const rawList = ekstrakArrayJson(aiText);
  if (!rawList || !rawList.length) {
    throw gagal(502, 'Format respons AI tidak valid. Coba klik buat ulang atau kurangi jumlah soal.');
  }

  const tersimpan = [];
  for (const item of rawList.slice(0, jumlah)) {
    const teks = String(item?.teks || '').trim();
    if (!teks) continue;
    const pembahasan = String(item?.pembahasan || '').trim() || null;

    let opsi = null;
    let kunci = null;
    if (tipeSoal === 'benar_salah') {
      opsi = { ...OPSI_BENAR_SALAH };
      const k = String(item?.kunci || '').toUpperCase().trim();
      kunci = ['A', 'B'].includes(k) ? k : 'A';
    } else {
      const sumber = item?.opsi && typeof item.opsi === 'object' ? item.opsi : {};
      opsi = Object.fromEntries(HURUF.map((h) => [h, String(sumber[h] ?? '').trim()]));
      if (HURUF.some((h) => !opsi[h])) continue;
      if (tipeSoal === 'pilihan_ganda_kompleks') {
        const arr = Array.isArray(item?.kunci)
          ? [...new Set(item.kunci.map((h) => String(h).toUpperCase().trim()).filter((h) => HURUF.includes(h)))].sort()
          : [];
        if (arr.length < 2) continue;
        kunci = arr;
      } else {
        const k = String(Array.isArray(item?.kunci) ? item.kunci[0] : item?.kunci || '')
          .toUpperCase()
          .trim();
        if (!HURUF.includes(k)) continue;
        kunci = k;
      }
    }

    const hasil = await query(
      `INSERT INTO soal (mapel_id, bab_id, tipe_soal, level_bloom, kesulitan, durasi, teks, opsi, kunci, pembahasan, status_review)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft')`,
      [
        mapelId,
        babId,
        tipeSoal,
        levelBloom,
        kesulitan,
        durasi,
        teks,
        JSON.stringify(opsi),
        JSON.stringify(kunci),
        pembahasan,
      ],
    );
    tersimpan.push(await ambilSoal(hasil.insertId));
  }

  if (!tersimpan.length) {
    throw gagal(502, 'AI tidak menghasilkan soal yang valid sesuai format. Silakan coba lagi.');
  }

  await tambahNotif(
    req.auth.guruId,
    'soal_baru',
    `${tersimpan.length} soal AI dibuat`,
    `${bab.mapel_nama} · ${bab.bab_nama} (disimpan sebagai draft untuk direview).`,
  );

  kirim(res, { jumlah: tersimpan.length, soal: tersimpan }, 201, `${tersimpan.length} soal berhasil dibuat AI`);
}
