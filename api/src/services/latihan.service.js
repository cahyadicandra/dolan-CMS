// Query bersama latihan mandiri (dipakai guru §3.12, laporan, dan aplikasi siswa §3.11).
import { query, satu } from '../config/db.js';
import { gagal } from '../utils/http.js';
import { keSoal } from '../utils/mapper.js';
import { kesulitanLatihan, levelRentang } from '../utils/latihan.js';

const SQL_LATIHAN = `
  SELECT l.*, b.nomor AS bab_nomor, b.nama AS bab_nama, m.id AS mapel_id, m.nama AS mapel_nama
    FROM latihan l
    JOIN bab b ON b.id = l.bab_id
    JOIN mapel m ON m.id = b.mapel_id`;

/** Soal latihan berurutan (lengkap dengan kunci). */
export async function soalLatihan(latihanId) {
  const rows = await query(
    `SELECT s.* FROM latihan_soal ls JOIN soal s ON s.id = ls.soal_id WHERE ls.latihan_id = ? ORDER BY ls.urutan`,
    [latihanId],
  );
  return rows.map((r) => keSoal(r));
}

export async function kelasLatihan(latihanId) {
  return query(
    'SELECT k.id, k.nama FROM latihan_kelas lk JOIN kelas k ON k.id = lk.kelas_id WHERE lk.latihan_id = ? ORDER BY k.nama',
    [latihanId],
  );
}

/** Siswa di kelas-kelas tujuan latihan. */
export async function siswaSasaran(kelasIds) {
  if (!kelasIds.length) return [];
  return query('SELECT s.id, s.nama, s.kelas_id FROM siswa s WHERE s.kelas_id IN (?) ORDER BY s.nama', [kelasIds]);
}

/** Percobaan latihan, terlama dulu. Dengan `jawaban` kalau diminta. */
export async function percobaanLatihan(latihanId, { denganJawaban = false } = {}) {
  const rows = await query(
    'SELECT * FROM percobaan_latihan WHERE latihan_id = ? ORDER BY created_at, id',
    [latihanId],
  );
  if (!denganJawaban || !rows.length) return rows.map((r) => ({ ...r, jawaban: [] }));
  const jawaban = await query('SELECT * FROM jawaban_latihan WHERE percobaan_id IN (?) ORDER BY id', [rows.map((r) => r.id)]);
  return rows.map((r) => ({ ...r, jawaban: jawaban.filter((j) => j.percobaan_id === r.id) }));
}

/** Percobaan terakhir & skor terbaik tiap siswa. */
export function rekapPerSiswa(percobaan) {
  const rekap = new Map();
  for (const p of percobaan) {
    const lama = rekap.get(p.siswa_id);
    rekap.set(p.siswa_id, {
      terakhir: p,
      percobaan: (lama?.percobaan || 0) + 1,
      skorTerbaik: Math.max(lama?.skorTerbaik ?? 0, p.skor),
      poin: (lama?.poin || 0) + (p.poin_baru || 0),
    });
  }
  return rekap;
}

/** Objek Latihan sesuai kontrak (§2 Latihan). */
export async function keLatihan(row) {
  const [soal, kelas] = await Promise.all([soalLatihan(row.id), kelasLatihan(row.id)]);
  const sasaran = await siswaSasaran(kelas.map((k) => k.id));
  const rekap = rekapPerSiswa(await percobaanLatihan(row.id));
  const skor = [...rekap.values()].map((r) => r.terakhir.skor);
  return {
    id: row.id,
    judul: row.judul,
    mapel: { id: row.mapel_id, nama: row.mapel_nama },
    bab: { id: row.bab_id, nomor: row.bab_nomor, nama: row.bab_nama },
    babId: row.bab_id,
    kelas,
    kelasIds: kelas.map((k) => k.id),
    soalIds: soal.map((s) => s.id),
    jumlahSoal: soal.length,
    levelRentang: levelRentang(soal),
    kesulitan: kesulitanLatihan(soal),
    izinkanPetunjuk: Boolean(row.izinkan_petunjuk),
    tenggat: row.tenggat ?? null,
    status: row.status,
    ringkasan: {
      siswaMengerjakan: rekap.size,
      totalSiswa: sasaran.length,
      rataSkor: skor.length ? Math.round(skor.reduce((a, b) => a + b, 0) / skor.length) : null,
    },
    createdAt: row.created_at,
    terbitAt: row.terbit_at ?? null,
  };
}

export async function barisLatihan(id) {
  return satu(`${SQL_LATIHAN} WHERE l.id = ?`, [id]);
}

export async function daftarBarisLatihan(syarat, nilai) {
  return query(`${SQL_LATIHAN} WHERE ${syarat} ORDER BY l.created_at DESC, l.id DESC`, nilai);
}

/** Latihan milik guru; 404 kalau tidak ada / milik guru lain. */
export async function latihanMilikGuru(guruId, id) {
  const row = await barisLatihan(Number(id));
  if (!row || row.guru_id !== guruId) throw gagal(404, 'Latihan tidak ditemukan');
  return row;
}

/** Latihan yang boleh dikerjakan siswa: terbit dan untuk kelasnya. 404 kalau tidak. */
export async function latihanUntukSiswa(kelasId, id) {
  const row = await satu(
    `${SQL_LATIHAN} JOIN latihan_kelas lk ON lk.latihan_id = l.id
      WHERE l.id = ? AND l.status = 'terbit' AND lk.kelas_id = ?`,
    [Number(id), kelasId],
  );
  if (!row) throw gagal(404, 'Latihan tidak ditemukan atau sudah ditutup');
  return row;
}

const yakinTapiSalah = (jawaban) => jawaban.filter((j) => j.keyakinan === 'yakin' && !j.benar).length;
const opsiDari = (j) => j.opsi; // kolom JSON sudah di-parse mysql2: 'B' atau ['A','C']

/** Isi `GET /laporan/latihan/:id` (§3.12): dihitung dari percobaan terakhir tiap siswa. */
export async function laporanLatihan(row) {
  const latihan = await keLatihan(row);
  const soal = await soalLatihan(row.id);
  const sasaran = await siswaSasaran(latihan.kelasIds);
  const percobaan = await percobaanLatihan(row.id, { denganJawaban: true });
  const rekap = rekapPerSiswa(percobaan);
  const namaKelas = new Map(latihan.kelas.map((k) => [k.id, k.nama]));
  const siswa = new Map(
    (rekap.size ? await query('SELECT id, nama, kelas_id FROM siswa WHERE id IN (?)', [[...rekap.keys()]]) : []).map((s) => [s.id, s]),
  );

  const perSiswa = [...rekap.entries()]
    .map(([siswaId, r]) => ({
      siswaId,
      nama: siswa.get(siswaId)?.nama || 'Siswa',
      kelas: namaKelas.get(siswa.get(siswaId)?.kelas_id) || '-',
      percobaan: r.percobaan,
      skorTerbaik: r.skorTerbaik,
      skorTerakhir: r.terakhir.skor,
      poin: r.poin,
      yakinTapiSalah: yakinTapiSalah(r.terakhir.jawaban),
      terakhirAt: r.terakhir.created_at,
    }))
    .sort((a, b) => b.skorTerbaik - a.skorTerbaik || a.nama.localeCompare(b.nama));

  const belumMengerjakan = sasaran
    .filter((s) => !rekap.has(s.id))
    .map((s) => ({ siswaId: s.id, nama: s.nama, kelas: namaKelas.get(s.kelas_id) || '-' }));

  const jawabanTerakhir = [...rekap.values()].flatMap((r) => r.terakhir.jawaban);
  const perSoal = soal.map((s) => {
    const js = jawabanTerakhir.filter((j) => j.soal_id === s.id);
    const distribusi = { A: 0, B: 0, C: 0, D: 0 };
    js.forEach((j) => [].concat(opsiDari(j) || []).forEach((h) => h in distribusi && (distribusi[h] += 1)));
    return {
      soalId: s.id,
      teks: s.teks,
      tipeSoal: s.tipeSoal,
      levelBloom: s.levelBloom,
      kunci: s.kunci,
      dijawab: js.length,
      persenBenar: js.length ? js.filter((j) => j.benar).length / js.length : null,
      yakinTapiSalah: yakinTapiSalah(js),
      pakaiPetunjuk: js.filter((j) => j.pakai_petunjuk).length,
      distribusi,
    };
  });

  return {
    latihan: { id: latihan.id, judul: latihan.judul, status: latihan.status, jumlahSoal: latihan.jumlahSoal },
    ringkasan: {
      ...latihan.ringkasan,
      totalPercobaan: percobaan.length,
      yakinTapiSalah: perSiswa.reduce((t, s) => t + s.yakinTapiSalah, 0),
    },
    perSiswa,
    belumMengerjakan,
    perSoal,
  };
}
