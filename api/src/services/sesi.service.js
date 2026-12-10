// Query bersama sesi game & smartboard (dipakai REST & realtime).
import { query, satu } from '../config/db.js';
import { gagal } from '../utils/http.js';
import { DAFTAR_TIM, NAMA_TIM } from '../utils/mapper.js';
import { bersihkanKode } from '../utils/kode.js';
import { ambilAkunSiswa } from '../models/siswa.model.js';
import { pemainTerhubung } from '../realtime/kehadiran.js';

export const TEMPLATE = ['speed_clash', 'territory_grid', 'coin_wager'];
export const MODE = ['latihan', 'arena'];
export const MASKOT = ['komodo', 'harimau', 'gajah', 'orangutan', 'badak', 'kakaktua', 'penyu', 'rusa'];

const SQL_SESI = `
  SELECT se.*, k.nama AS kelas_nama,
         (SELECT COUNT(*) FROM siswa s WHERE s.kelas_id = k.id) AS kelas_jumlah,
         m.nama AS mapel_nama, b.nomor AS bab_nomor, b.nama AS bab_nama, g.nama AS guru_nama
    FROM sesi se
    JOIN kelas k ON k.id = se.kelas_id
    JOIN mapel m ON m.id = se.mapel_id
    JOIN bab b ON b.id = se.bab_id
    JOIN guru g ON g.id = se.guru_id`;

/** Pemain sesi, urut masuk. Bentuk `pemain[]` di kontrak SesiGame. */
export async function daftarPemain(sesiId) {
  const rows = await query(
    `SELECT p.*, s.nama FROM pemain_sesi p JOIN siswa s ON s.id = p.siswa_id
      WHERE p.sesi_id = ? ORDER BY p.joined_at, p.id`,
    [sesiId],
  );
  return rows.map((r) => ({
    siswaId: r.siswa_id,
    nama: r.nama,
    maskot: r.maskot,
    tim: r.tim ?? null,
    asal: r.asal_kelas || r.asal_sekolah ? { kelas: r.asal_kelas ?? '', sekolah: r.asal_sekolah ?? '' } : null,
    tamu: Boolean(r.tamu),
    terhubung: pemainTerhubung(sesiId, r.siswa_id),
    joinedAt: r.joined_at,
    skor: r.skor,
  }));
}

function keSesi(row, pemain) {
  const pemenang = typeof row.pemenang === 'string' ? JSON.parse(row.pemenang) : row.pemenang;
  return {
    id: row.id,
    kelasId: row.kelas_id,
    mapelId: row.mapel_id,
    babId: row.bab_id,
    kelas: { id: row.kelas_id, nama: row.kelas_nama, jumlahSiswa: Number(row.kelas_jumlah) },
    mapel: { id: row.mapel_id, nama: row.mapel_nama },
    bab: { id: row.bab_id, nomor: row.bab_nomor, nama: row.bab_nama },
    nama: row.nama ?? null,
    template: row.template,
    mode: row.mode,
    jumlahSoal: row.jumlah_soal,
    durasiSoal: row.durasi_soal ?? null,
    kodeRuang: row.kode_ruang,
    kodeRoom: row.kode_ruang, // nama di pedoman dosen; isinya sama dengan kodeRuang
    status: row.status,
    smartboardId: row.smartboard_id ?? null,
    tampilAt: row.tampil_at ?? null,
    pemain: pemain.map(({ skor, ...p }) => p),
    guru: { id: row.guru_id, nama: row.guru_nama },
    createdAt: row.created_at,
    selesaiAt: row.selesai_at ?? null,
    pemenang: pemenang ?? null,
  };
}

/** Tim dengan anggota paling sedikit di sesi ini (untuk tamu / siswa yang belum pilih tim). */
async function timTersepi(sesiId) {
  const rows = await query('SELECT tim, COUNT(*) AS n FROM pemain_sesi WHERE sesi_id = ? AND tim IS NOT NULL GROUP BY tim', [
    sesiId,
  ]);
  const jumlah = Object.fromEntries(rows.map((r) => [r.tim, Number(r.n)]));
  return [...DAFTAR_TIM].sort((a, b) => (jumlah[a] || 0) - (jumlah[b] || 0))[0];
}

/**
 * Siswa bergabung ke sesi dengan kode ruang (dipakai REST `POST /sesi/join` dan socket `room:join`).
 * maskot kosong → maskot pertama yang belum dipakai di sesi itu.
 * → { sesi, akun, baru } ; galat HTTP 400/404/409 seperti REST.
 */
export async function gabungkanSiswa({ siswaId, kode, maskot }) {
  const kodeBersih = bersihkanKode(kode, 'DOLAN-JOIN:');
  if (!/^\d{6}$/.test(kodeBersih)) throw gagal(400, 'Kode ruang berisi 6 angka', { kodeRuang: 'Kode ruang berisi 6 angka' });
  const row = await satu(
    "SELECT id FROM sesi WHERE kode_ruang = ? ORDER BY status = 'selesai', created_at DESC LIMIT 1",
    [kodeBersih],
  );
  if (!row) throw gagal(404, 'Kode ruang tidak ditemukan');
  const sesi = await ambilSesi(row.id);
  if (sesi.status === 'selesai') throw gagal(409, 'Sesi sudah selesai');

  let pilihan = String(maskot || '').toLowerCase();
  if (pilihan && !MASKOT.includes(pilihan)) throw gagal(400, 'Pilih maskot dulu', { maskot: 'Maskot tidak dikenal' });
  if (!pilihan) {
    const dipakai = new Set(sesi.pemain.map((p) => p.maskot));
    pilihan = MASKOT.find((m) => !dipakai.has(m)) || MASKOT[0];
  }

  const akun = await ambilAkunSiswa(siswaId);
  const lama = await satu('SELECT id FROM pemain_sesi WHERE sesi_id = ? AND siswa_id = ?', [sesi.id, siswaId]);
  if (lama) {
    // gabung lagi: skor tetap, maskot boleh diganti selama belum mulai (kalau dikirim)
    if (maskot && sesi.status === 'siap') await query('UPDATE pemain_sesi SET maskot = ? WHERE id = ?', [pilihan, lama.id]);
  } else {
    const tamu = akun.kelas?.id !== sesi.kelasId;
    let tim = null;
    if (sesi.template === 'territory_grid') tim = !tamu && akun.tim ? akun.tim : await timTersepi(sesi.id);
    await query(
      `INSERT INTO pemain_sesi (sesi_id, siswa_id, maskot, tim, tamu, asal_kelas, asal_sekolah)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [sesi.id, siswaId, pilihan, tim, tamu, akun.kelas?.nama ?? null, akun.kelas?.sekolah?.nama || null],
    );
  }
  return { sesi: await ambilSesi(sesi.id), akun, baru: !lama };
}

/** SesiGame lengkap, atau null. */
export async function ambilSesi(id) {
  const row = await satu(`${SQL_SESI} WHERE se.id = ?`, [id]);
  return row ? keSesi(row, await daftarPemain(row.id)) : null;
}

export async function daftarSesi(syarat, nilai, { limit, offset }) {
  const rows = await query(
    `${SQL_SESI} WHERE ${syarat} ORDER BY se.created_at DESC, se.id DESC LIMIT ? OFFSET ?`,
    [...nilai, limit, offset],
  );
  return Promise.all(rows.map(async (r) => keSesi(r, await daftarPemain(r.id))));
}

/**
 * Sesi yang boleh diakses token ini: guru pembuat, atau smartboard yang terhubung ke guru itu.
 * 404 kalau tidak ada / bukan miliknya (tidak membocorkan sesi guru lain).
 */
export async function sesiUntuk(auth, id) {
  const sesi = await ambilSesi(Number(id));
  if (!sesi || sesi.guru.id !== auth.guruId) throw gagal(404, 'Sesi tidak ditemukan');
  return sesi;
}

/** Pemenang saat sesi diakhiri: tim dengan skor total tertinggi (Territory Grid) atau pemain teratas. */
export function hitungPemenang(template, pemain) {
  if (!pemain.length) return null;
  if (template === 'territory_grid') {
    const total = {};
    for (const p of pemain) if (p.tim) total[p.tim] = (total[p.tim] || 0) + p.skor;
    const [tim, skor] = Object.entries(total).sort((a, b) => b[1] - a[1])[0] || [];
    return tim ? { nama: NAMA_TIM[tim], skor } : null;
  }
  const teratas = [...pemain].sort((a, b) => b.skor - a.skor || new Date(a.joinedAt) - new Date(b.joinedAt))[0];
  return { nama: teratas.nama, skor: teratas.skor };
}

// ---------- Smartboard ----------

export const keSmartboard = (row) => ({ id: row.id, nama: row.nama, terhubung: Boolean(row.terhubung) });

/** Smartboard yang sedang terhubung ke guru (paling baru), atau null. */
export async function smartboardGuru(guruId) {
  const row = await satu(
    'SELECT * FROM smartboard WHERE guru_id = ? AND terhubung = TRUE ORDER BY terakhir_aktif DESC, id DESC LIMIT 1',
    [guruId],
  );
  return row ? keSmartboard(row) : null;
}

/** Untuk request bertoken smartboard: tolak kalau guru sudah memutusnya. */
export async function smartboardAktif(auth) {
  const row = await satu('SELECT * FROM smartboard WHERE id = ? AND guru_id = ?', [auth.smartboardId, auth.guruId]);
  if (!row || !row.terhubung) throw gagal(401, 'Smartboard sudah diputus. Hubungkan lagi dengan kode pairing.');
  await query('UPDATE smartboard SET terakhir_aktif = NOW() WHERE id = ?', [row.id]);
  return keSmartboard(row);
}
