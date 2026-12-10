// Buku besar poin (tabel poin_siswa) & peringkat kelas (docs/API.md §5).
// Poin peringkat = poin latihan mandiri + poin game di periode itu. Minggu mulai Senin 00:00 WIB.
import { query, satu } from '../config/db.js';
import { NAMA_TIM, DAFTAR_TIM } from '../utils/mapper.js';
import { awalPeriode, awalPeriodeSebelum } from '../utils/latihan.js';

/**
 * Catat poin game saat sesi selesai. Hanya siswa kelas sendiri (bukan tamu).
 *  - Speed Clash: skor akhir
 *  - Coin Wager: koin yang bertambah dari modal 1000 (modal tidak dihitung, rugi = 0)
 *  - Rebut Sawah: poin pribadi (100 per jawaban benar saat giliran timnya)
 */
export async function catatPoinGame(sesi) {
  const rows = await query(
    `SELECT p.siswa_id, p.skor, s.kelas_id, s.tim FROM pemain_sesi p JOIN siswa s ON s.id = p.siswa_id
      WHERE p.sesi_id = ? AND p.tamu = FALSE`,
    [sesi.id],
  );
  const baris = rows
    .map((r) => ({ ...r, poin: sesi.template === 'coin_wager' ? Math.max(0, r.skor - 1000) : r.skor }))
    .filter((r) => r.poin > 0)
    .map((r) => [r.siswa_id, r.kelas_id, r.tim, 'game', sesi.id, null, r.poin]);
  if (!baris.length) return;
  await query('INSERT INTO poin_siswa (siswa_id, kelas_id, tim, sumber, ref_id, soal_id, poin) VALUES ?', [baris]);
}

/** Soal yang sudah memberi poin latihan ke siswa ini sejak awal minggu (poin dihitung sekali per minggu). */
export async function soalSudahBerpoinMingguIni(siswaId, soalIds) {
  if (!soalIds.length) return new Set();
  const rows = await query(
    `SELECT DISTINCT soal_id FROM poin_siswa
      WHERE siswa_id = ? AND sumber = 'latihan' AND poin > 0 AND soal_id IN (?) AND created_at >= ?`,
    [siswaId, soalIds, awalPeriode('minggu')],
  );
  return new Set(rows.map((r) => r.soal_id));
}

export async function poinSiswa(siswaId, sejak) {
  const row = await satu('SELECT COALESCE(SUM(poin), 0) AS poin FROM poin_siswa WHERE siswa_id = ? AND created_at >= ?', [
    siswaId,
    sejak,
  ]);
  return Number(row.poin);
}

/** Urutkan & beri rank (poin sama → rank sama). */
function beriRank(daftar) {
  const urut = [...daftar].sort((a, b) => b.poin - a.poin || a.nama.localeCompare(b.nama, 'id'));
  let rank = 0;
  let poinLalu = null;
  return urut.map((x, i) => {
    if (x.poin !== poinLalu) {
      rank = i + 1;
      poinLalu = x.poin;
    }
    return { ...x, rank };
  });
}

async function hitung(kelasId, jenis, dari, sampai) {
  if (jenis === 'tim') {
    const rows = await query(
      `SELECT tim, SUM(poin) AS poin FROM poin_siswa
        WHERE kelas_id = ? AND tim IS NOT NULL AND created_at >= ? AND created_at < ? GROUP BY tim`,
      [kelasId, dari, sampai],
    );
    return beriRank(DAFTAR_TIM.map((id) => ({ id, nama: NAMA_TIM[id], poin: Number(rows.find((r) => r.tim === id)?.poin || 0) })));
  }
  const rows = await query(
    `SELECT s.id, s.nama, COALESCE(SUM(ps.poin), 0) AS poin,
            (SELECT p.maskot FROM pemain_sesi p WHERE p.siswa_id = s.id ORDER BY p.joined_at DESC LIMIT 1) AS maskot
       FROM siswa s
       LEFT JOIN poin_siswa ps ON ps.siswa_id = s.id AND ps.kelas_id = s.kelas_id AND ps.created_at >= ? AND ps.created_at < ?
      WHERE s.kelas_id = ?
      GROUP BY s.id`,
    [dari, sampai, kelasId],
  );
  return beriRank(rows.map((r) => ({ id: r.id, nama: r.nama, maskot: r.maskot ?? undefined, poin: Number(r.poin) })));
}

/**
 * Peringkat kelas untuk satu periode. jenis = 'siswa' | 'tim'.
 * → { peringkat: [{ id, nama, maskot?, poin, perubahan }], saya: { rank, poin, selisihKeAtas } | null }
 */
export async function peringkatKelas({ kelasId, periode = 'minggu', jenis = 'siswa', idSaya }) {
  const sekarang = new Date();
  const awal = awalPeriode(periode, sekarang);
  const [kini, lalu] = await Promise.all([
    hitung(kelasId, jenis, awal, new Date(sekarang.getTime() + 60 * 1000)),
    hitung(kelasId, jenis, awalPeriodeSebelum(periode, sekarang), awal),
  ]);
  const rankLalu = new Map(lalu.map((x) => [x.id, x.rank]));
  const peringkat = kini.map((x) => ({ ...x, perubahan: (rankLalu.get(x.id) ?? x.rank) - x.rank }));

  const iSaya = peringkat.findIndex((x) => x.id === idSaya);
  const saya =
    iSaya === -1
      ? null
      : {
          rank: peringkat[iSaya].rank,
          poin: peringkat[iSaya].poin,
          selisihKeAtas: iSaya === 0 ? 0 : peringkat[iSaya - 1].poin - peringkat[iSaya].poin,
        };
  return { peringkat: peringkat.map(({ rank, ...x }) => ({ ...x, rank })), saya };
}
