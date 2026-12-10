// Papan Rebut Sawah (Territory Grid): 5×5 = 25 petak, petak tengah = lumbung padi (nilai 500).
// Disimpan di tabel petak_grid supaya papan tetap utuh kalau server sempat mati.
import { query } from '../config/db.js';
import { DAFTAR_TIM, NAMA_TIM } from '../utils/mapper.js';

export const JUMLAH_PETAK = 25;
export const LUMBUNG = 12;
const NILAI_PETAK = 100;
const NILAI_LUMBUNG = 500;

export async function siapkanPapan(sesiId) {
  await query('DELETE FROM petak_grid WHERE sesi_id = ?', [sesiId]);
  const baris = Array.from({ length: JUMLAH_PETAK }, (_, i) => [
    sesiId,
    i,
    i === LUMBUNG ? NILAI_LUMBUNG : NILAI_PETAK,
    'kosong',
    null,
  ]);
  await query('INSERT INTO petak_grid (sesi_id, idx, nilai, status, tim_pemilik) VALUES ?', [baris]);
}

const kePetak = (r) => ({
  index: r.idx,
  baris: Math.floor(r.idx / 5),
  kolom: r.idx % 5,
  nilai: r.nilai,
  status: r.status,
  pemilik: r.tim_pemilik ? { timId: r.tim_pemilik, label: r.tim_pemilik } : null,
});

export async function bacaPapan(sesiId) {
  const rows = await query('SELECT * FROM petak_grid WHERE sesi_id = ? ORDER BY idx', [sesiId]);
  return rows.map(kePetak);
}

export async function rebutPetak(sesiId, index, timId) {
  await query("UPDATE petak_grid SET status = 'dimiliki', tim_pemilik = ? WHERE sesi_id = ? AND idx = ?", [
    timId,
    sesiId,
    index,
  ]);
}

/** Siswa tanpa tim (atau tamu) dibagi ke tim dengan anggota paling sedikit. */
export async function lengkapiTim(sesiId) {
  const pemain = await query('SELECT id, tim FROM pemain_sesi WHERE sesi_id = ? ORDER BY joined_at, id', [sesiId]);
  const jumlah = Object.fromEntries(DAFTAR_TIM.map((t) => [t, 0]));
  pemain.forEach((p) => p.tim && (jumlah[p.tim] += 1));
  for (const p of pemain.filter((x) => !x.tim)) {
    const tim = DAFTAR_TIM.reduce((a, b) => (jumlah[b] < jumlah[a] ? b : a));
    jumlah[tim] += 1;
    await query('UPDATE pemain_sesi SET tim = ? WHERE id = ?', [tim, p.id]);
  }
}

/**
 * Tim yang punya anggota di sesi ini, urut A–D: [{ timId, nama, anggota, kapten }].
 * Kapten = anggota tim yang paling awal bergabung ke sesi; dialah yang memilih petak (sawah:pick).
 */
export async function timBermain(sesiId) {
  const rows = await query(
    `SELECT p.tim, p.siswa_id, s.nama FROM pemain_sesi p JOIN siswa s ON s.id = p.siswa_id
      WHERE p.sesi_id = ? AND p.tim IS NOT NULL ORDER BY p.joined_at, p.id`,
    [sesiId],
  );
  return DAFTAR_TIM.filter((t) => rows.some((r) => r.tim === t)).map((t) => {
    const anggota = rows.filter((r) => r.tim === t);
    return {
      timId: t,
      nama: NAMA_TIM[t],
      anggota: anggota.length,
      kapten: { siswaId: anggota[0].siswa_id, nama: anggota[0].nama },
    };
  });
}

/** Poin tim = jumlah nilai petak yang dimiliki. Urut tertinggi dulu. */
export function skorTim(petak, tim) {
  return tim
    .map((t) => {
      const milik = petak.filter((p) => p.pemilik?.timId === t.timId);
      return { timId: t.timId, nama: t.nama, poin: milik.reduce((s, p) => s + p.nilai, 0), petak: milik.length };
    })
    .sort((a, b) => b.poin - a.poin || b.petak - a.petak || a.timId.localeCompare(b.timId));
}

/** Jawaban tim = suara terbanyak; seri → jawaban yang masuk paling awal. null kalau tidak ada yang menjawab. */
export function suaraTerbanyak(jawaban) {
  const suara = new Map();
  for (const j of jawaban) {
    const kunci = [].concat(j.opsi).join(',');
    const s = suara.get(kunci) || { opsi: j.opsi, jumlah: 0, pertama: j.waktuMs };
    s.jumlah += 1;
    s.pertama = Math.min(s.pertama, j.waktuMs);
    suara.set(kunci, s);
  }
  const urut = [...suara.values()].sort((a, b) => b.jumlah - a.jumlah || a.pertama - b.pertama);
  return urut[0] || null;
}
