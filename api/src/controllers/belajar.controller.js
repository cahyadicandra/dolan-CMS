// Fitur belajar di aplikasi siswa (§3.11, §5): beranda, latihan mandiri, peringkat.
// Dipasang di /api/siswa/... dan /api/mobile/....
import { query, transaksi } from '../config/db.js';
import { gagal, kirim, validasi } from '../utils/http.js';
import { KEYAKINAN, awalPeriode, jawabanBenar, kesulitanLatihan, levelRentang, poinSoalLatihan } from '../utils/latihan.js';
import { ambilAkunSiswa } from '../models/siswa.model.js';
import { daftarSesi } from '../services/sesi.service.js';
import { daftarBarisLatihan, latihanUntukSiswa, soalLatihan } from '../services/latihan.service.js';
import { peringkatKelas, poinSiswa, soalSudahBerpoinMingguIni } from '../services/poin.service.js';

async function wajibKelas(siswaId) {
  const akun = await ambilAkunSiswa(siswaId);
  if (!akun.kelas) throw gagal(409, 'Gabung ke kelas dulu dengan memindai QR kelas dari guru');
  return akun;
}

/** Akurasi semua jawaban siswa (game + latihan), 0–1 atau null. */
async function akurasiSiswa(siswaId) {
  const [row] = await query(
    `SELECT SUM(benar) AS benar, COUNT(*) AS total FROM (
       SELECT benar FROM jawaban_sesi WHERE siswa_id = ?
       UNION ALL
       SELECT j.benar FROM jawaban_latihan j JOIN percobaan_latihan p ON p.id = j.percobaan_id WHERE p.siswa_id = ?
     ) x`,
    [siswaId, siswaId],
  );
  const total = Number(row.total);
  return total ? Math.round((Number(row.benar) / total) * 100) / 100 : null;
}

// GET /siswa/beranda
export async function beranda(req, res) {
  const siswaId = req.auth.siswaId;
  const akun = await ambilAkunSiswa(siswaId);
  const kelasId = akun.kelas?.id;

  const [sesiLive, poinMinggu, akurasi, terakhir, peringkat] = await Promise.all([
    kelasId ? daftarSesi("se.kelas_id = ? AND se.status <> 'selesai'", [kelasId], { limit: 10, offset: 0 }) : [],
    poinSiswa(siswaId, awalPeriode('minggu')),
    akurasiSiswa(siswaId),
    query(
      `SELECT p.latihan_id, l.judul, p.skor, p.poin_baru, p.created_at FROM percobaan_latihan p
         JOIN latihan l ON l.id = p.latihan_id WHERE p.siswa_id = ? ORDER BY p.created_at DESC, p.id DESC LIMIT 3`,
      [siswaId],
    ),
    kelasId ? peringkatKelas({ kelasId, idSaya: siswaId }) : null,
  ]);

  kirim(res, {
    sesiLive,
    statistik: { poinMinggu, peringkatKelas: peringkat?.saya?.rank ?? null, akurasi },
    latihanTerakhir: terakhir.map((p) => ({
      latihanId: p.latihan_id,
      judul: p.judul,
      skor: p.skor,
      poinBaru: p.poin_baru,
      createdAt: p.created_at,
    })),
  });
}

// GET /siswa/latihan → LatihanSiswa[] (latihan terbit untuk kelas siswa)
export async function daftarLatihan(req, res) {
  const siswaId = req.auth.siswaId;
  const akun = await ambilAkunSiswa(siswaId);
  if (!akun.kelas) return kirim(res, []);

  const rows = await daftarBarisLatihan(
    "l.status = 'terbit' AND EXISTS (SELECT 1 FROM latihan_kelas lk WHERE lk.latihan_id = l.id AND lk.kelas_id = ?)",
    [akun.kelas.id],
  );
  const hasil = await Promise.all(
    rows.map(async (row) => {
      const soal = await soalLatihan(row.id);
      const [rekap] = await query(
        'SELECT COUNT(*) AS percobaan, MAX(skor) AS terbaik FROM percobaan_latihan WHERE latihan_id = ? AND siswa_id = ?',
        [row.id, siswaId],
      );
      const percobaan = Number(rekap.percobaan);
      return {
        id: row.id,
        judul: row.judul,
        mapel: { id: row.mapel_id, nama: row.mapel_nama },
        bab: { id: row.bab_id, nomor: row.bab_nomor, nama: row.bab_nama },
        jumlahSoal: soal.length,
        levelRentang: levelRentang(soal),
        kesulitan: kesulitanLatihan(soal),
        izinkanPetunjuk: Boolean(row.izinkan_petunjuk),
        tenggat: row.tenggat ?? null,
        status: percobaan ? 'selesai' : 'baru',
        skorTerbaik: percobaan ? Number(rekap.terbaik) : null,
        percobaan,
      };
    }),
  );
  kirim(res, hasil);
}

// GET /siswa/latihan/:id/soal → Soal[] lengkap dengan kunci & pembahasan (diperiksa di HP)
export async function soalLatihanSiswa(req, res) {
  const akun = await wajibKelas(req.auth.siswaId);
  const row = await latihanUntukSiswa(akun.kelas.id, req.params.id);
  const soal = await soalLatihan(row.id);
  kirim(res, soal.map(({ statusReview, createdAt, ...s }) => s));
}

// POST /siswa/latihan/:id/hasil { jawaban: [{ soalId, opsi, keyakinan, pakaiPetunjuk, detik }] }
// Server menghitung ulang semua angka dari jawaban mentah.
export async function kirimHasil(req, res) {
  const siswaId = req.auth.siswaId;
  const akun = await wajibKelas(siswaId);
  const row = await latihanUntukSiswa(akun.kelas.id, req.params.id);
  const soal = await soalLatihan(row.id);
  const peta = new Map(soal.map((s) => [s.id, s]));

  const mentah = req.body?.jawaban;
  validasi({ jawaban: (!Array.isArray(mentah) || !mentah.length) && 'Kirim minimal satu jawaban' });

  // satu jawaban per soal (yang terakhir dipakai); soal di luar latihan diabaikan
  const perSoal = new Map();
  for (const j of mentah) {
    const s = peta.get(Number(j?.soalId));
    if (!s) continue;
    const huruf = String(Array.isArray(j.opsi) ? j.opsi[0] : j.opsi || '').toUpperCase();
    const boleh = s.tipeSoal === 'benar_salah' ? ['A', 'B'] : ['A', 'B', 'C', 'D'];
    const opsi = boleh.includes(huruf) ? huruf : null;
    const pakaiPetunjuk = Boolean(row.izinkan_petunjuk) && Boolean(j.pakaiPetunjuk);
    const benar = opsi !== null && jawabanBenar(s.kunci, opsi);
    perSoal.set(s.id, {
      soal: s,
      opsi,
      benar,
      keyakinan: KEYAKINAN.includes(j.keyakinan) ? j.keyakinan : null,
      pakaiPetunjuk,
      detik: Math.max(0, Math.min(3600, Math.round(Number(j.detik) || 0))),
      poin: benar ? poinSoalLatihan(s.levelBloom, pakaiPetunjuk) : 0,
    });
  }
  if (!perSoal.size) throw gagal(400, 'Jawaban tidak cocok dengan soal latihan ini');

  const jawaban = [...perSoal.values()];
  const jumlahBenar = jawaban.filter((j) => j.benar).length;
  const skor = Math.round((jumlahBenar / soal.length) * 100); // soal yang tidak dijawab dihitung salah
  const poin = jawaban.reduce((t, j) => t + j.poin, 0);

  const sudah = await soalSudahBerpoinMingguIni(siswaId, jawaban.filter((j) => j.poin > 0).map((j) => j.soal.id));
  const berpoin = jawaban.filter((j) => j.poin > 0 && !sudah.has(j.soal.id));
  const poinBaru = berpoin.reduce((t, j) => t + j.poin, 0);

  await transaksi(async (conn) => {
    const [p] = await conn.query('INSERT INTO percobaan_latihan (latihan_id, siswa_id, skor, poin_baru) VALUES (?, ?, ?, ?)', [
      row.id,
      siswaId,
      skor,
      poinBaru,
    ]);
    await conn.query(
      `INSERT INTO jawaban_latihan (percobaan_id, soal_id, opsi, benar, keyakinan, pakai_petunjuk, detik, poin) VALUES ?`,
      [jawaban.map((j) => [p.insertId, j.soal.id, JSON.stringify(j.opsi), j.benar, j.keyakinan, j.pakaiPetunjuk, j.detik, j.poin])],
    );
    if (berpoin.length) {
      await conn.query('INSERT INTO poin_siswa (siswa_id, kelas_id, tim, sumber, ref_id, soal_id, poin) VALUES ?', [
        berpoin.map((j) => [siswaId, akun.kelas.id, akun.tim, 'latihan', p.insertId, j.soal.id, j.poin]),
      ]);
    }
  });

  // rekap per level Bloom
  const level = new Map();
  soal.forEach((s) => {
    const x = level.get(s.levelBloom) || { level: s.levelBloom, benar: 0, total: 0 };
    x.total += 1;
    if (perSoal.get(s.id)?.benar) x.benar += 1;
    level.set(s.levelBloom, x);
  });
  const perLevel = [...level.values()].sort((a, b) => a.level.localeCompare(b.level));

  // umpan balik metakognisi: yakin tapi salah = miskonsepsi, ragu tapi benar = perlu penguatan
  const yakinTapiSalah = jawaban.filter((j) => j.keyakinan === 'yakin' && !j.benar).map((j) => j.soal.id);
  const raguTapiBenar = jawaban.filter((j) => j.keyakinan === 'ragu' && j.benar).map((j) => j.soal.id);
  let pesan = 'Bagus, terus berlatih!';
  if (skor === 100) pesan = 'Sempurna! Semua jawaban benar.';
  if (raguTapiBenar.length) pesan = `${raguTapiBenar.length} soal kamu jawab benar walau ragu. Ulangi supaya makin yakin.`;
  if (yakinTapiSalah.length) pesan = `${yakinTapiSalah.length} soal kamu yakini tapi salah. Baca lagi pembahasannya, mungkin ada konsep yang tertukar.`;

  kirim(
    res,
    { skor, poin, poinBaru, perLevel, umpanBalik: { yakinTapiSalah, raguTapiBenar, pesan } },
    201,
    poinBaru ? `Hasil tersimpan, +${poinBaru} poin` : 'Hasil tersimpan',
  );
}

// GET /siswa/peringkat?periode=minggu|bulan&jenis=siswa|tim
export async function peringkat(req, res) {
  const akun = await wajibKelas(req.auth.siswaId);
  const periode = req.query.periode || 'minggu';
  const jenis = req.query.jenis || 'siswa';
  validasi({
    periode: !['minggu', 'bulan'].includes(periode) && 'periode harus minggu atau bulan',
    jenis: !['siswa', 'tim'].includes(jenis) && 'jenis harus siswa atau tim',
  });
  kirim(
    res,
    await peringkatKelas({ kelasId: akun.kelas.id, periode, jenis, idSaya: jenis === 'tim' ? akun.tim : akun.id }),
  );
}
