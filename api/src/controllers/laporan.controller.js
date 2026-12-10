// Laporan guru (§3.9): ringkasan satu sesi, rekap satu kelas (termasuk akurasi per level Bloom), hasil latihan.
import { query } from '../config/db.js';
import { kirim } from '../utils/http.js';
import { ambilSesi, sesiUntuk } from '../services/sesi.service.js';
import { kelasMilikGuru } from '../models/kelas.model.js';
import { bacaPapan, skorTim, timBermain } from '../realtime/sawah.js';

const LEVEL = ['C1', 'C2', 'C3', 'C4', 'C5', 'C6'];
const opsiDari = (j) => j.opsi; // kolom JSON sudah di-parse mysql2: 'B' atau ['A','C']
const rasio = (benar, total) => (total ? Math.round((benar / total) * 100) / 100 : null);

/** Ringkasan satu sesi dari jawaban_sesi. */
async function ringkasSesi(sesiId) {
  const [pemain, jawaban, soal] = await Promise.all([
    query(
      `SELECT p.*, s.nama FROM pemain_sesi p JOIN siswa s ON s.id = p.siswa_id
        WHERE p.sesi_id = ? ORDER BY p.skor DESC, p.joined_at`,
      [sesiId],
    ),
    query('SELECT * FROM jawaban_sesi WHERE sesi_id = ?', [sesiId]),
    query(
      `SELECT s.id, s.teks, s.level_bloom, s.tipe_soal FROM sesi_soal ss JOIN soal s ON s.id = ss.soal_id
        WHERE ss.sesi_id = ? ORDER BY ss.urutan`,
      [sesiId],
    ),
  ]);
  const dimainkan = soal.filter((s) => jawaban.some((j) => j.soal_id === s.id));
  const perSoal = dimainkan.map((s) => {
    const js = jawaban.filter((j) => j.soal_id === s.id);
    const distribusi = Object.fromEntries((s.tipe_soal === 'benar_salah' ? ['A', 'B'] : ['A', 'B', 'C', 'D']).map((h) => [h, 0]));
    js.forEach((j) => [].concat(opsiDari(j) || []).forEach((h) => h in distribusi && (distribusi[h] += 1)));
    return {
      soalId: s.id,
      teks: s.teks,
      levelBloom: s.level_bloom,
      persenBenar: rasio(js.filter((j) => j.benar).length, pemain.length),
      distribusi,
    };
  });
  const totalBenar = pemain.reduce((t, p) => t + p.benar, 0);
  return {
    ringkasan: {
      jumlahPeserta: pemain.length,
      soalDimainkan: dimainkan.length,
      rataBenar: rasio(totalBenar, pemain.length * dimainkan.length),
    },
    peringkat: pemain.map((p) => ({
      siswaId: p.siswa_id,
      nama: p.nama,
      maskot: p.maskot,
      tim: p.tim ?? null,
      skor: p.skor,
      benar: p.benar,
      tamu: Boolean(p.tamu),
      asal: p.asal_kelas || p.asal_sekolah ? { kelas: p.asal_kelas ?? '', sekolah: p.asal_sekolah ?? '' } : null,
    })),
    perSoal,
  };
}

// GET /laporan/sesi/:id
export async function laporanSesi(req, res) {
  const sesi = await sesiUntuk(req.auth, req.params.id);
  // Rebut Sawah: peringkat tim dari papan (jumlah nilai petak)
  const tim =
    sesi.template === 'territory_grid' ? { tim: skorTim(await bacaPapan(sesi.id), await timBermain(sesi.id)) } : {};
  kirim(res, {
    sesi: { id: sesi.id, template: sesi.template, status: sesi.status, kelas: sesi.kelas, bab: sesi.bab, selesaiAt: sesi.selesaiAt },
    ...(await ringkasSesi(sesi.id)),
    ...tim,
  });
}

// GET /laporan/kelas/:id → riwayat sesi + rata-rata per siswa + akurasi per level Bloom
export async function laporanKelas(req, res) {
  const kelas = await kelasMilikGuru(req.auth.guruId, Number(req.params.id));

  const sesiRows = await query("SELECT id FROM sesi WHERE kelas_id = ? AND status = 'selesai' ORDER BY selesai_at DESC", [kelas.id]);
  const riwayat = await Promise.all(
    sesiRows.map(async ({ id }) => {
      const sesi = await ambilSesi(id);
      const { ringkasan } = await ringkasSesi(id);
      return {
        id: sesi.id,
        template: sesi.template,
        mode: sesi.mode,
        bab: sesi.bab,
        selesaiAt: sesi.selesaiAt,
        jumlahPeserta: ringkasan.jumlahPeserta,
        rataBenar: ringkasan.rataBenar,
        pemenang: sesi.pemenang,
      };
    }),
  );

  // Semua jawaban (sesi + latihan) dari siswa yang sekarang ada di kelas ini — satu query, seperti contoh dosen.
  const jawaban = await query(
    `SELECT j.siswa_id, j.benar, s.level_bloom, 'sesi' AS sumber, j.sesi_id AS ref_id
       FROM jawaban_sesi j JOIN soal s ON s.id = j.soal_id JOIN siswa sw ON sw.id = j.siswa_id
      WHERE sw.kelas_id = ?
     UNION ALL
     SELECT p.siswa_id, j.benar, s.level_bloom, 'latihan' AS sumber, p.latihan_id AS ref_id
       FROM jawaban_latihan j JOIN percobaan_latihan p ON p.id = j.percobaan_id
       JOIN soal s ON s.id = j.soal_id JOIN siswa sw ON sw.id = p.siswa_id
      WHERE sw.kelas_id = ?`,
    [kelas.id, kelas.id],
  );

  const perBloom = LEVEL.map((level) => {
    const js = jawaban.filter((j) => j.level_bloom === level);
    return { level, jumlahJawaban: js.length, persenBenar: rasio(js.filter((j) => j.benar).length, js.length) };
  });

  const siswa = await query('SELECT id, nama, nis FROM siswa WHERE kelas_id = ? ORDER BY nama', [kelas.id]);
  const skorSesi = await query(
    `SELECT p.siswa_id, COUNT(*) AS sesi, AVG(p.skor) AS rata FROM pemain_sesi p
       JOIN sesi se ON se.id = p.sesi_id WHERE se.kelas_id = ? AND se.status = 'selesai' GROUP BY p.siswa_id`,
    [kelas.id],
  );
  const perSiswa = siswa.map((s) => {
    const js = jawaban.filter((j) => j.siswa_id === s.id);
    const sesi = skorSesi.find((x) => x.siswa_id === s.id);
    return {
      siswaId: s.id,
      nama: s.nama,
      nis: s.nis ?? null,
      sesiDiikuti: Number(sesi?.sesi || 0),
      rataSkorSesi: sesi ? Math.round(Number(sesi.rata)) : null,
      latihanDikerjakan: new Set(js.filter((j) => j.sumber === 'latihan').map((j) => j.ref_id)).size,
      jumlahJawaban: js.length,
      akurasi: rasio(js.filter((j) => j.benar).length, js.length),
    };
  });

  kirim(res, {
    kelas: { id: kelas.id, nama: kelas.nama, tahunAjaran: kelas.tahunAjaran, jumlahSiswa: kelas.jumlahSiswa },
    ringkasan: {
      sesiSelesai: riwayat.length,
      jumlahJawaban: jawaban.length,
      akurasi: rasio(jawaban.filter((j) => j.benar).length, jawaban.length),
    },
    perBloom,
    riwayatSesi: riwayat,
    perSiswa,
  });
}
