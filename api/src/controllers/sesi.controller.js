// Sesi game (§3.8): guru membuat sesi, menampilkannya ke smartboard, siswa gabung dengan kode ruang.
import { query, satu, transaksi } from '../config/db.js';
import { gagal, kirim, kirimList, meta, paginasi, validasi } from '../utils/http.js';
import { buatToken } from '../utils/token.js';
import { kodeAngka, kodeUnik } from '../utils/kode.js';
import { kelasMilikGuru } from '../models/kelas.model.js';
import { tambahNotif } from '../models/notifikasi.model.js';
import {
  MASKOT,
  MODE,
  TEMPLATE,
  ambilSesi,
  daftarSesi,
  gabungkanSiswa,
  sesiUntuk,
  smartboardAktif,
  smartboardGuru,
} from '../services/sesi.service.js';
import { kirimKe, siarkanPemain } from '../realtime/io.js';
import { akhiriSesi } from '../realtime/wasit.js';

const STATUS = ['siap', 'berjalan', 'selesai'];

/** null/kosong = pakai durasi tiap soal; angka harus 5–300 detik. */
function bacaDurasi(nilai) {
  if (nilai === undefined || nilai === null || nilai === '') return { durasi: null, salah: false };
  const durasi = Number(nilai);
  return { durasi, salah: !(Number.isInteger(durasi) && durasi >= 5 && durasi <= 300) };
}

async function sesiGuru(req) {
  if (req.auth.peran === 'smartboard') await smartboardAktif(req.auth);
  return sesiUntuk(req.auth, req.params.id);
}

/** Kirim sesi ke layar smartboard lalu catat waktunya. */
async function tampilkanKe(sesiId, smartboardId) {
  await query('UPDATE sesi SET smartboard_id = ?, tampil_at = NOW() WHERE id = ?', [smartboardId, sesiId]);
  const sesi = await ambilSesi(sesiId);
  kirimKe(`smartboard:${smartboardId}`, 'sesi:tampil', { sesi });
  return sesi;
}

// GET /sesi?status=&kelasId=&page=&limit=
export async function daftar(req, res) {
  const syarat = ['se.guru_id = ?'];
  const nilai = [req.auth.guruId];
  if (STATUS.includes(req.query.status)) {
    syarat.push('se.status = ?');
    nilai.push(req.query.status);
  }
  if (req.query.kelasId) {
    syarat.push('se.kelas_id = ?');
    nilai.push(Number(req.query.kelasId));
  }
  const hal = paginasi(req.query);
  const where = syarat.join(' AND ');
  const total = await satu(`SELECT COUNT(*) AS n FROM sesi se WHERE ${where}`, nilai);
  kirimList(res, await daftarSesi(where, nilai, hal), meta(hal, Number(total.n)));
}

// GET /smartboard/sesi  (sesi siap milik guru yang terhubung)
// ?status=siap (bawaan) | berjalan | selesai | aktif (siap + berjalan) | semua
export async function daftarUntukSmartboard(req, res) {
  await smartboardAktif(req.auth);
  const pilihan = {
    siap: "se.status = 'siap'",
    berjalan: "se.status = 'berjalan'",
    selesai: "se.status = 'selesai'",
    aktif: "se.status <> 'selesai'",
    semua: '1 = 1',
  };
  const syarat = pilihan[req.query.status] || pilihan.siap;
  kirim(res, await daftarSesi(`se.guru_id = ? AND ${syarat}`, [req.auth.guruId], { limit: 50, offset: 0 }));
}

// GET /sesi/:id  (guru / smartboard)
export async function detail(req, res) {
  kirim(res, await sesiGuru(req));
}

// POST /sesi  { kelasId, babId, jumlahSoal, template, mode, nama?, durasiSoal?, tampilkan? }
export async function buat(req, res) {
  const b = req.body || {};
  const guruId = req.auth.guruId;
  const jumlahSoal = Number(b.jumlahSoal);
  const { durasi, salah } = bacaDurasi(b.durasiSoal);
  const template = b.template || 'speed_clash';
  const mode = b.mode || 'latihan';
  const nama = b.nama ? String(b.nama).trim().slice(0, 100) || null : null;

  const bab =
    b.babId &&
    (await satu('SELECT b.id, b.mapel_id FROM bab b JOIN mapel m ON m.id = b.mapel_id WHERE b.id = ? AND m.guru_id = ?', [
      Number(b.babId),
      guruId,
    ]));
  validasi({
    kelasId: !b.kelasId && 'Pilih kelas',
    babId: !bab && 'Pilih bab dari bank soal Anda',
    template: !TEMPLATE.includes(template) && 'Template tidak dikenal',
    mode: !MODE.includes(mode) && 'Mode harus latihan atau arena',
    jumlahSoal: !(Number.isInteger(jumlahSoal) && jumlahSoal >= 1) && 'Jumlah soal minimal 1',
    durasiSoal: salah && 'Durasi per soal 5–300 detik, atau kosongkan untuk durasi masing-masing soal',
  });
  const kelas = await kelasMilikGuru(guruId, Number(b.kelasId));

  const siap = await query("SELECT id FROM soal WHERE bab_id = ? AND status_review = 'direview' ORDER BY RAND()", [bab.id]);
  if (!siap.length) throw gagal(400, 'Belum ada soal yang sudah direview di bab ini');
  if (jumlahSoal > siap.length) throw gagal(400, `Soal siap main di bab ini hanya ${siap.length}`);

  const kodeRuang = await kodeUnik(kodeAngka, async (k) =>
    Boolean(await satu("SELECT id FROM sesi WHERE kode_ruang = ? AND status <> 'selesai'", [k])),
  );

  const sesiId = await transaksi(async (conn) => {
    const [hasil] = await conn.query(
      `INSERT INTO sesi (guru_id, kelas_id, mapel_id, bab_id, nama, template, mode, jumlah_soal, durasi_soal, kode_ruang)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [guruId, kelas.id, bab.mapel_id, bab.id, nama, template, mode, jumlahSoal, durasi, kodeRuang],
    );
    const baris = siap.slice(0, jumlahSoal).map((s, i) => [hasil.insertId, i + 1, s.id]);
    await conn.query('INSERT INTO sesi_soal (sesi_id, urutan, soal_id) VALUES ?', [baris]);
    return hasil.insertId;
  });

  let sesi = await ambilSesi(sesiId);
  const terhubung = await smartboardGuru(guruId);
  if (b.tampilkan && terhubung) {
    sesi = await tampilkanKe(sesiId, terhubung.id);
  } else if (terhubung) {
    kirimKe(`smartboard:${terhubung.id}`, 'sesi:dibuat', { sesi });
  }

  await tambahNotif(
    guruId,
    'sesi_dibuat',
    'Sesi game dibuat',
    b.tampilkan && terhubung
      ? `Sesi ${kelas.nama} dikirim ke ${terhubung.nama}. Kode ruang ${kodeRuang}.`
      : `Sesi ${kelas.nama} siap dengan kode ruang ${kodeRuang}.`,
  );
  kirim(res, sesi, 201);
}

// PATCH /sesi/:id  { durasiSoal }  (hanya saat siap)
export async function ubah(req, res) {
  const sesi = await sesiGuru(req);
  if (sesi.status !== 'siap') throw gagal(409, 'Durasi hanya bisa diubah sebelum sesi dimulai');
  const { durasi, salah } = bacaDurasi(req.body?.durasiSoal);
  validasi({ durasiSoal: salah && 'Durasi per soal 5–300 detik, atau kosongkan untuk durasi masing-masing soal' });
  await query('UPDATE sesi SET durasi_soal = ? WHERE id = ?', [durasi, sesi.id]);
  const baru = await ambilSesi(sesi.id);
  kirimKe(`sesi:${sesi.id}`, 'sesi:diubah', { sesi: baru });
  kirim(res, baru);
}

// POST /sesi/:id/tampilkan  { smartboardId? }  (bawaan: smartboard yang terhubung ke guru)
export async function tampilkan(req, res) {
  const sesi = await sesiGuru(req);
  if (sesi.status === 'selesai') throw gagal(409, 'Sesi sudah selesai');
  const terhubung = await smartboardGuru(req.auth.guruId);
  const diminta = req.body?.smartboardId ? Number(req.body.smartboardId) : terhubung?.id;
  if (!terhubung || diminta !== terhubung.id) {
    throw gagal(409, 'Smartboard belum terhubung. Hubungkan dulu dengan kode pairing.');
  }
  kirim(res, await tampilkanKe(sesi.id, terhubung.id));
}

// POST /sesi/:id/akhiri  (guru / smartboard)
export async function akhiri(req, res) {
  const sesi = await sesiGuru(req);
  // sama dengan akhir game di socket: hentikan ronde, hitung pemenang, kirim game:end
  kirim(res, await akhiriSesi(sesi.id));
}

// DELETE /sesi/:id  (hanya saat siap)
export async function hapus(req, res) {
  const sesi = await sesiUntuk(req.auth, req.params.id);
  if (sesi.status !== 'siap') throw gagal(409, 'Sesi yang sudah dimulai tidak bisa dihapus. Akhiri saja supaya hasilnya tersimpan.');
  await query('DELETE FROM sesi WHERE id = ?', [sesi.id]);
  const terhubung = await smartboardGuru(req.auth.guruId);
  const targetSbId = terhubung?.id || sesi.smartboardId;
  if (targetSbId) kirimKe(`smartboard:${targetSbId}`, 'sesi:dihapus', { sesiId: sesi.id });
  kirim(res, { ok: true });
}

// POST /sesi/join  { kodeRuang | kodeRoom, maskot }  (siswa). Socket `room:join` memakai logika yang sama.
export async function join(req, res) {
  const kode = req.body?.kodeRoom ?? req.body?.kodeRuang;
  const maskot = String(req.body?.maskot || '').toLowerCase();
  validasi({ maskot: !MASKOT.includes(maskot) && 'Pilih maskot dulu' });

  const siswaId = req.auth.siswaId;
  const { sesi, akun, baru } = await gabungkanSiswa({ siswaId, kode, maskot });
  await siarkanPemain(sesi.id, sesi.guru.id, baru ? siswaId : null);
  kirim(res, {
    token: buatToken({ peran: 'pemain', siswaId, sesiId: sesi.id }),
    sesi,
    siswa: akun,
  });
}
