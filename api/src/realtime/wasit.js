// Wasit game di server (docs/API.md §4.2 & "Aturan main per template").
// Server yang menentukan timer (endsAt), menilai jawaban, menghitung poin, dan kapan jawaban dibuka.
// Speed Clash & Coin Wager (individu), Rebut Sawah / Territory Grid (tim, docs/EVENTS.md §3).
//
// Keadaan ronde disimpan di memori per sesi; skor & jawaban ditulis ke database setiap reveal,
// jadi laporan tetap utuh dan sesi bisa dilanjutkan kalau server sempat mati.
import { query, satu } from '../config/db.js';
import { keSoal } from '../utils/mapper.js';
import { tambahNotif } from '../models/notifikasi.model.js';
import { catatPoinGame } from '../services/poin.service.js';
import { ambilSesi, daftarPemain, hitungPemenang } from '../services/sesi.service.js';
import { kirimKe } from './io.js';
import { EVENT } from './events.js';
import {
  JUMLAH_PETAK,
  bacaPapan,
  lengkapiTim,
  rebutPetak,
  siapkanPapan,
  skorTim,
  suaraTerbanyak,
  timBermain,
} from './sawah.js';

const KOIN_AWAL = 1000;
const POIN_SAWAH = 100; // poin pribadi tiap jawaban benar di Rebut Sawah
const TEMPLATE_DIDUKUNG = ['speed_clash', 'coin_wager', 'territory_grid'];
const HURUF = ['A', 'B', 'C', 'D'];

const permainan = new Map(); // sesiId -> keadaan ronde
// sesi yang sedang disiapkan (game:start / konek ulang datang bersamaan → hanya satu yang jalan)
const sedangDisiapkan = new Set();

async function denganKunci(sesiId, fn) {
  if (permainan.has(sesiId) || sedangDisiapkan.has(sesiId)) return;
  sedangDisiapkan.add(sesiId);
  try {
    await fn();
  } finally {
    sedangDisiapkan.delete(sesiId);
  }
}

export const ruangSesi = (id) => `sesi:${id}`;
export const ruangHost = (id) => `host:${id}`;
export const ruangPemain = (id) => `pemain:${id}`;

export class GalatGame extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

// ---------- penilaian ----------

const tanpaKunci = ({ kunci, pembahasan, statusReview, createdAt, ...publik }) => publik;

/** Rapikan jawaban siswa; null kalau bentuknya tidak cocok dengan tipe soal. */
function rapikanOpsi(soal, opsi) {
  if (soal.tipeSoal === 'pilihan_ganda_kompleks') {
    if (!Array.isArray(opsi)) return null;
    const daftar = [...new Set(opsi.map((h) => String(h).toUpperCase()))].sort();
    return daftar.length >= 1 && daftar.every((h) => HURUF.includes(h)) ? daftar : null;
  }
  const huruf = String(Array.isArray(opsi) ? opsi[0] : opsi || '').toUpperCase();
  const boleh = soal.tipeSoal === 'benar_salah' ? ['A', 'B'] : HURUF;
  return boleh.includes(huruf) ? huruf : null;
}

function jawabanBenar(soal, opsi) {
  if (soal.tipeSoal === 'pilihan_ganda_kompleks') {
    const kunci = [...soal.kunci].sort();
    return Array.isArray(opsi) && opsi.length === kunci.length && opsi.every((h, i) => h === kunci[i]);
  }
  return opsi === soal.kunci;
}

/** Peringkat: poin tertinggi dulu; seri → yang gabung lebih awal. */
function urutkan(pemain) {
  return [...pemain]
    .sort((a, b) => b.skor - a.skor || new Date(a.joinedAt) - new Date(b.joinedAt))
    .map((p) => ({ id: p.siswaId, nama: p.nama, maskot: p.maskot, poin: p.skor, benar: p.benar ?? 0 }));
}

async function pemainLengkap(sesiId) {
  const pemain = await daftarPemain(sesiId);
  const benar = await query('SELECT siswa_id, benar FROM pemain_sesi WHERE sesi_id = ?', [sesiId]);
  const peta = new Map(benar.map((r) => [r.siswa_id, r.benar]));
  return pemain.map((p) => ({ ...p, benar: peta.get(p.siswaId) ?? 0 }));
}

// ---------- alur ronde ----------

async function bacaKeadaan(sesi) {
  const soal = (
    await query(
      'SELECT s.* FROM sesi_soal ss JOIN soal s ON s.id = ss.soal_id WHERE ss.sesi_id = ? ORDER BY ss.urutan',
      [sesi.id],
    )
  ).map((r) => keSoal(r));
  return {
    sesiId: sesi.id,
    guruId: sesi.guru.id,
    template: sesi.template,
    durasiSesi: sesi.durasiSoal,
    soal,
    idx: -1,
    fase: 'jeda',
    endsAt: null,
    durasi: null,
    timer: null,
    jawaban: new Map(), // siswaId -> { opsi, taruhan, waktuMs, benar, poin }
    terakhir: null, // { hasil, leaderboard } ronde terakhir, untuk host yang konek ulang
    grid: null, // Rebut Sawah: { tim, giliran, index, petak }
  };
}

// ---------- Rebut Sawah ----------

const timAktif = (k) => (k.grid ? k.grid.tim[k.grid.giliran % k.grid.tim.length] : null);

/** Isi `sawah:update` (pedoman dosen: { petak, timGiliran }) + tambahan untuk layar. */
function sawahState(k) {
  const t = timAktif(k);
  return {
    petak: k.grid.petak,
    timGiliran: { timId: t.timId, nama: t.nama },
    sesiId: k.sesiId,
    kapten: t.kapten,
    musim: { ke: Math.min(k.soal.length, k.fase === 'pilih' ? k.idx + 2 : k.idx + 1), total: k.soal.length },
    fase: k.fase,
    index: k.grid.index,
    tim: skorTim(k.grid.petak, k.grid.tim),
  };
}
const kirimSawah = (k) => kirimKe(ruangSesi(k.sesiId), EVENT.SAWAH_UPDATE, sawahState(k));

/** Siapkan giliran berikutnya: kapten tim berikutnya memilih petak. */
function giliranBerikutnya(k) {
  k.grid.giliran += 1;
  k.grid.index = null;
  k.fase = 'pilih';
  k.terakhir = null;
  kirimSawah(k);
}

/**
 * sawah:pick — kapten tim yang dapat giliran memilih petak dari HP ({ baris, kolom }), lalu soal tampil.
 * Host (smartboard/guru) juga boleh memilih, misalnya kalau HP kapten mati. `index` = baris × 5 + kolom.
 * `dari` = { siswaId } kalau dikirim dari HP.
 */
export async function pilihPetak(sesiId, { baris, kolom, index } = {}, dari = {}) {
  const k = permainan.get(sesiId);
  if (!k) throw new GalatGame('BELUM_MULAI', 'Permainan belum dimulai');
  if (!k.grid) throw new GalatGame('BUKAN_SAWAH', 'sawah:pick hanya untuk Rebut Sawah');
  if (k.fase === 'soal') throw new GalatGame('MASIH_SOAL', 'Buka jawaban dulu sebelum memilih petak');
  if (dari.siswaId) {
    // dari HP: hanya kapten tim yang sedang giliran (dicek pada giliran yang akan dimainkan)
    const giliran = k.fase === 'reveal' ? k.grid.tim[(k.grid.giliran + 1) % k.grid.tim.length] : timAktif(k);
    if (giliran.kapten?.siswaId !== dari.siswaId) {
      throw new GalatGame('BUKAN_KAPTEN', `Yang memilih petak adalah kapten ${giliran.nama}`);
    }
  }
  const b = Number(baris);
  const kol = Number(kolom);
  const i = index !== undefined && index !== null ? Number(index) : b * 5 + kol;
  const barisKolomSah = index !== undefined && index !== null ? true : Number.isInteger(b) && Number.isInteger(kol) && b >= 0 && b < 5 && kol >= 0 && kol < 5;
  const petak = k.grid.petak[i];
  if (!barisKolomSah || !Number.isInteger(i) || i < 0 || i >= JUMLAH_PETAK || !petak) {
    throw new GalatGame('PETAK_TIDAK_VALID', 'Petak tidak ditemukan (baris & kolom 0–4)');
  }
  if (k.fase === 'reveal') {
    if (k.idx >= k.soal.length - 1) return akhiriSesi(sesiId);
    giliranBerikutnya(k);
  }
  if (petak.pemilik?.timId === timAktif(k).timId) throw new GalatGame('PETAK_TIDAK_VALID', 'Petak itu sudah milik tim ini');
  k.grid.index = i;
  tampilkanSoal(k, k.idx + 1);
  kirimSawah(k);
  return null;
}

function tampilkanSoal(k, idx) {
  clearTimeout(k.timer);
  const soal = k.soal[idx];
  k.idx = idx;
  k.fase = 'soal';
  k.jawaban = new Map();
  k.terakhir = null;
  k.durasi = k.durasiSesi || soal.durasi || 30;
  k.endsAt = Date.now() + k.durasi * 1000;
  // timer hanya berlaku untuk ronde ini (bukan ronde/permainan lain di sesi yang sama)
  k.timer = setTimeout(() => {
    if (permainan.get(k.sesiId) === k && k.idx === idx) buka(k.sesiId, 'waktu_habis').catch(console.error);
  }, k.durasi * 1000 + 250);
  kirimKe(ruangSesi(k.sesiId), EVENT.QUESTION_SHOW, payloadSoal(k));
}

/** Isi `question:show` (pedoman dosen: { nomor, teks, opsi, durasiDetik }, tanpa kunci) + tambahan. */
function payloadSoal(k) {
  const soal = tanpaKunci(k.soal[k.idx]);
  return {
    nomor: k.idx + 1,
    teks: soal.teks,
    opsi: soal.opsi,
    durasiDetik: k.durasi,
    sesiId: k.sesiId,
    soalId: soal.id,
    total: k.soal.length,
    tipeSoal: soal.tipeSoal,
    levelBloom: soal.levelBloom,
    endsAt: new Date(k.endsAt).toISOString(),
    serverNow: new Date().toISOString(),
    ...(k.grid
      ? {
          timAktif: { timId: timAktif(k).timId, nama: timAktif(k).nama },
          petak: { index: k.grid.index, baris: Math.floor(k.grid.index / 5), kolom: k.grid.index % 5 },
        }
      : {}),
  };
}

const jumlahPemain = async (sesiId) =>
  Number((await satu('SELECT COUNT(*) AS n FROM pemain_sesi WHERE sesi_id = ?', [sesiId])).n);

/** Buka jawaban: nilai semua jawaban, simpan skor, kirim hasil ke layar & HP. */
export async function buka(sesiId, alasan) {
  const k = permainan.get(sesiId);
  if (!k || k.fase !== 'soal') return;
  k.fase = 'reveal'; // kunci dulu supaya timer & "semua menjawab" tidak membuka dua kali
  clearTimeout(k.timer);
  const soal = k.soal[k.idx];

  const sebelum = urutkan(await pemainLengkap(sesiId));
  const distribusi = Object.fromEntries((soal.tipeSoal === 'benar_salah' ? ['A', 'B'] : HURUF).map((h) => [h, 0]));

  for (const [siswaId, j] of k.jawaban) {
    [].concat(j.opsi).forEach((h) => {
      if (h in distribusi) distribusi[h] += 1;
    });
    j.benar = jawabanBenar(soal, j.opsi);
    if (k.template === 'coin_wager') {
      j.poin = j.benar ? j.taruhan : -j.taruhan;
    } else if (k.grid) {
      j.poin = j.benar ? POIN_SAWAH : 0;
    } else {
      const sisaDetik = Math.max(0, Math.floor((k.endsAt - j.waktuMs) / 1000));
      j.poin = j.benar ? 100 + Math.round((100 * sisaDetik) / k.durasi) : 0;
    }
    await query(
      `INSERT INTO jawaban_sesi (sesi_id, soal_id, siswa_id, opsi, taruhan, benar, poin, waktu_ms)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE opsi = VALUES(opsi), benar = VALUES(benar), poin = VALUES(poin)`,
      [sesiId, soal.id, siswaId, JSON.stringify(j.opsi), j.taruhan ?? null, j.benar, j.poin, j.waktuMs - (k.endsAt - k.durasi * 1000)],
    );
    await query(
      `UPDATE pemain_sesi SET skor = GREATEST(0, skor + ?), benar = benar + ?${k.template === 'coin_wager' ? ', koin = GREATEST(0, skor)' : ''}
        WHERE sesi_id = ? AND siswa_id = ?`,
      [j.poin, j.benar ? 1 : 0, sesiId, siswaId],
    );
  }

  const sesudah = urutkan(await pemainLengkap(sesiId));
  // answer:result untuk layar host: kunci, pembahasan, sebaran jawaban
  const hasil = { sesiId, soalId: soal.id, kunci: soal.kunci, pembahasan: soal.pembahasan, distribusi, alasan };

  // Rebut Sawah: jawaban tim = suara terbanyak; benar → petak pilihan kapten jadi milik tim
  if (k.grid) {
    const t = timAktif(k);
    const suara = suaraTerbanyak([...k.jawaban.values()]);
    const benarTim = Boolean(suara && jawabanBenar(soal, suara.opsi));
    if (benarTim) {
      await rebutPetak(sesiId, k.grid.index, t.timId);
      k.grid.petak = k.grid.petak.map((p) =>
        p.index === k.grid.index ? { ...p, status: 'dimiliki', pemilik: { timId: t.timId, label: t.timId } } : p,
      );
    }
    hasil.tim = { timId: t.timId, nama: t.nama, jawaban: suara?.opsi ?? null, benar: benarTim, index: k.grid.index };
  }

  // leaderboard:update (pedoman dosen: [{ nama, poin }]). Layar host: semua pemain + rincian ronde
  // (untuk "tercepat benar" & animasi naik/turun). HP: 5 besar.
  const rankSebelum = new Map(sebelum.map((p, i) => [p.id, { rank: i + 1, poin: p.poin }]));
  const leaderboardHost = sesudah.map((p) => {
      const j = k.jawaban.get(p.id);
      return {
        ...p,
        sesiId,
        sebelum: rankSebelum.get(p.id) ?? { rank: null, poin: 0 },
        poinRonde: j ? j.poin : 0,
        ronde: j
          ? {
              menjawab: true,
              benar: j.benar,
              detik: Math.round((j.waktuMs - (k.endsAt - k.durasi * 1000)) / 100) / 10,
              taruhan: j.taruhan ?? null,
            }
          : { menjawab: false, benar: false, detik: null, taruhan: null },
      };
    });
  k.terakhir = { hasil, leaderboard: leaderboardHost };

  // answer:result pribadi ke tiap HP (pedoman dosen: { benar, poin, kunci, pembahasan }); yang tidak menjawab juga diberi tahu
  sesudah.forEach((p, i) => {
    const j = k.jawaban.get(p.id);
    kirimKe(`siswa:${p.id}`, EVENT.ANSWER_RESULT, {
      benar: Boolean(j?.benar),
      poin: j ? j.poin : 0,
      kunci: soal.kunci,
      pembahasan: soal.pembahasan,
      ...hasil,
      skorTotal: p.poin,
      peringkat: i + 1,
    });
  });
  kirimKe(ruangHost(sesiId), EVENT.ANSWER_RESULT, hasil);
  kirimKe(ruangHost(sesiId), EVENT.LEADERBOARD_UPDATE, leaderboardHost);
  kirimKe(
    ruangPemain(sesiId),
    EVENT.LEADERBOARD_UPDATE,
    leaderboardHost.slice(0, 5).map(({ nama, poin, id, maskot, poinRonde }) => ({ nama, poin, id, maskot, poinRonde, sesiId })),
  );
  if (k.grid) kirimSawah(k);
}

/**
 * answer:submit dari HP { soalId, opsi, waktuMs, taruhan? }. Kembalikan payload answer:ack.
 * `waktuMs` dari HP tidak dipakai menghitung poin: waktu diambil dari jam server saat jawaban diterima,
 * supaya poin tidak bisa dicurangi (pedoman: poin dihitung di server).
 */
export async function terimaJawaban(sesiId, siswaId, { soalId, opsi, taruhan } = {}) {
  const k = permainan.get(sesiId);
  const tolak = (alasan) => ({ sesiId, soalId, diterima: false, alasan });
  if (!k || k.fase !== 'soal') return tolak('Belum ada soal yang dibuka');
  const soal = k.soal[k.idx];
  if (Number(soalId) !== soal.id) return tolak('Soal ini sudah lewat');
  if (Date.now() > k.endsAt) return tolak('Waktu habis');
  if (k.jawaban.has(siswaId)) return tolak('Kamu sudah menjawab soal ini');

  let total;
  if (k.grid) {
    const t = timAktif(k);
    const p = await satu('SELECT tim FROM pemain_sesi WHERE sesi_id = ? AND siswa_id = ?', [sesiId, siswaId]);
    if (p?.tim !== t.timId) return tolak(`Sekarang giliran ${t.nama}`);
    total = t.anggota;
  }

  const rapi = rapikanOpsi(soal, opsi);
  if (!rapi) return tolak('Pilihan jawaban tidak sesuai tipe soal');

  let nilaiTaruhan = null;
  if (k.template === 'coin_wager') {
    const p = await satu('SELECT skor FROM pemain_sesi WHERE sesi_id = ? AND siswa_id = ?', [sesiId, siswaId]);
    nilaiTaruhan = Number(taruhan);
    if (!Number.isInteger(nilaiTaruhan) || nilaiTaruhan < 0 || nilaiTaruhan > (p?.skor ?? 0)) {
      return tolak(`Taruhan harus 0–${p?.skor ?? 0} koin`);
    }
  }

  k.jawaban.set(siswaId, { opsi: rapi, taruhan: nilaiTaruhan, waktuMs: Date.now() });
  total ??= await jumlahPemain(sesiId);
  kirimKe(ruangHost(sesiId), EVENT.ANSWER_COUNT, { sudah: k.jawaban.size, total, sesiId, soalId: soal.id });
  if (k.jawaban.size >= total) buka(sesiId, 'semua_menjawab').catch(console.error);
  return { sesiId, soalId: soal.id, diterima: true };
}

/** game:start — sesi siap → berjalan, tampilkan soal pertama. */
export async function mulai(sesi) {
  if (!TEMPLATE_DIDUKUNG.includes(sesi.template)) {
    throw new GalatGame('BELUM_TERSEDIA', 'Template game ini belum didukung server');
  }
  if (sesi.status === 'selesai') throw new GalatGame('SESI_SELESAI', 'Sesi sudah selesai');
  if (sesi.status === 'berjalan') return lanjutkan(sesi);
  if (!sesi.pemain.length) throw new GalatGame('BELUM_ADA_PEMAIN', 'Belum ada siswa yang bergabung');
  if (sesi.template === 'territory_grid') {
    await lengkapiTim(sesi.id);
    if ((await timBermain(sesi.id)).length < 2) {
      throw new GalatGame('TIM_KURANG', 'Rebut Sawah butuh minimal 2 tim yang punya anggota');
    }
  }

  await denganKunci(sesi.id, async () => {
    // hanya satu permintaan yang berhasil mengubah siap → berjalan
    const ubah = await query("UPDATE sesi SET status = 'berjalan', mulai_at = NOW() WHERE id = ? AND status = 'siap'", [sesi.id]);
    if (!ubah.affectedRows) return;
    if (sesi.template === 'coin_wager') {
      await query('UPDATE pemain_sesi SET skor = ?, koin = ? WHERE sesi_id = ?', [KOIN_AWAL, KOIN_AWAL, sesi.id]);
    }
    const k = await bacaKeadaan({ ...sesi, status: 'berjalan' });
    permainan.set(sesi.id, k);
    if (sesi.template === 'territory_grid') {
      await siapkanPapan(sesi.id);
      k.grid = { tim: await timBermain(sesi.id), giliran: 0, index: null, petak: await bacaPapan(sesi.id) };
      k.fase = 'pilih'; // kapten memilih petak dulu (sawah:pick), baru soal tampil
      kirimSawah(k);
      return;
    }
    tampilkanSoal(k, 0);
  });
}

/**
 * Sesi berjalan tapi keadaan ronde tidak ada di memori (server sempat mati):
 * lanjut dari soal pertama yang belum punya jawaban.
 */
async function lanjutkan(sesi) {
  await denganKunci(sesi.id, async () => {
    const k = await bacaKeadaan(sesi);
    const sudah = await query('SELECT DISTINCT soal_id FROM jawaban_sesi WHERE sesi_id = ?', [sesi.id]);
    const dimainkan = new Set(sudah.map((r) => r.soal_id));
    const idx = k.soal.findIndex((s) => !dimainkan.has(s.id));
    permainan.set(sesi.id, k);
    if (idx === -1) await akhiriSesi(sesi.id);
    else if (sesi.template === 'territory_grid') {
      // papan diambil dari database; giliran berlanjut, host memilih petak lagi
      k.grid = { tim: await timBermain(sesi.id), giliran: idx, index: null, petak: await bacaPapan(sesi.id) };
      k.idx = idx - 1;
      k.fase = 'pilih';
      kirimSawah(k);
    } else tampilkanSoal(k, idx);
  });
}

/** question:next — soal berikutnya, atau akhiri setelah soal terakhir. */
export async function berikutnya(sesiId) {
  const k = permainan.get(sesiId);
  if (!k) throw new GalatGame('BELUM_MULAI', 'Permainan belum dimulai');
  if (k.fase === 'soal') throw new GalatGame('MASIH_SOAL', 'Buka jawaban dulu sebelum lanjut');
  if (k.idx >= k.soal.length - 1) return akhiriSesi(sesiId);
  if (k.grid) {
    // Rebut Sawah: giliran pindah, kapten memilih petak (sawah:pick) sebelum soal berikutnya
    if (k.fase === 'reveal') giliranBerikutnya(k);
    return null;
  }
  tampilkanSoal(k, k.idx + 1);
  return null;
}

/** Akhiri sesi (dari game atau REST): kunci hasil, umumkan pemenang. Aman dipanggil dua kali. */
export async function akhiriSesi(sesiId) {
  const k = permainan.get(sesiId);
  if (k) clearTimeout(k.timer);
  permainan.delete(sesiId);

  const sesi = await ambilSesi(sesiId);
  if (!sesi || sesi.status === 'selesai') return sesi;

  const pemain = await pemainLengkap(sesiId);
  // Rebut Sawah: pemenang = tim dengan nilai petak terbesar (bukan jumlah poin pribadi)
  const timAkhir =
    sesi.template === 'territory_grid' ? skorTim(await bacaPapan(sesiId), await timBermain(sesiId)) : null;
  const pemenang = timAkhir
    ? timAkhir[0] && timAkhir[0].poin > 0
      ? { nama: timAkhir[0].nama, skor: timAkhir[0].poin }
      : null
    : hitungPemenang(sesi.template, pemain);
  await query("UPDATE sesi SET status = 'selesai', selesai_at = NOW(), pemenang = ? WHERE id = ?", [
    pemenang ? JSON.stringify(pemenang) : null,
    sesiId,
  ]);
  await catatPoinGame(sesi);

  // game:end (pedoman dosen: { juara, skorAkhir }). Rebut Sawah: juara & skorAkhir per tim, pemain di `pemain`.
  const peringkat = urutkan(pemain);
  const akhir = {
    juara: pemenang ? { nama: pemenang.nama, poin: pemenang.skor } : null,
    skorAkhir: timAkhir || peringkat,
    sesiId,
    ...(timAkhir ? { pemain: peringkat } : {}),
  };
  kirimKe(ruangHost(sesiId), EVENT.GAME_END, akhir);
  peringkat.forEach((p, i) => {
    kirimKe(`siswa:${p.id}`, EVENT.GAME_END, { ...akhir, peringkatSaya: { rank: i + 1, poin: p.poin, benar: p.benar } });
  });
  await tambahNotif(
    sesi.guru.id,
    'sesi_selesai',
    'Sesi game selesai',
    pemenang ? `${sesi.kelas.nama}: pemenang ${pemenang.nama} (${pemenang.skor} poin).` : pemain.length ? `${sesi.kelas.nama}: selesai tanpa pemenang.` : `${sesi.kelas.nama}: tanpa pemain.`,
  );
  return ambilSesi(sesiId);
}

/** Keadaan terkini untuk host / HP yang baru masuk atau konek ulang (room:state). */
export async function keadaanSesi(sesi, siswaId = null) {
  const k = permainan.get(sesi.id);
  const pemain = await pemainLengkap(sesi.id);
  const peringkat = urutkan(pemain);
  const saya = siswaId ? pemain.find((p) => p.siswaId === siswaId) : null;
  const state = {
    sesiId: sesi.id,
    status: sesi.status,
    fase: k?.fase ?? (sesi.status === 'selesai' ? 'selesai' : 'jeda'),
    nomor: k ? k.idx + 1 : 0,
    total: sesi.jumlahSoal,
    sudahJawab: Boolean(siswaId && k?.jawaban.has(siswaId)),
    skorTotal: saya ? saya.skor : undefined,
    peringkat: siswaId ? peringkat.slice(0, 5) : peringkat,
  };
  // soal yang sedang tampil / baru dibuka (isi sama dengan question:show)
  if (k?.fase === 'soal' || (k?.fase === 'reveal' && k.terakhir)) Object.assign(state, payloadSoal(k), { fase: k.fase });
  if (k?.fase === 'reveal' && k.terakhir) {
    state.hasil = k.terakhir.hasil; // isi answer:result
    if (!siswaId) state.leaderboard = k.terakhir.leaderboard; // isi leaderboard:update
  }
  if (!siswaId && k?.fase === 'soal') state.sudah = k.jawaban.size;
  if (k?.grid) state.sawah = sawahState(k); // isi sawah:update
  else if (sesi.template === 'territory_grid' && sesi.status === 'selesai') {
    const petak = await bacaPapan(sesi.id);
    state.sawah = { petak, sesiId: sesi.id, tim: skorTim(petak, await timBermain(sesi.id)) };
  }
  return state;
}

/** Ada ronde berjalan di memori? (dipakai host:join untuk memulihkan sesi setelah restart) */
export const adaPermainan = (sesiId) => permainan.has(sesiId);
export { lanjutkan as lanjutkanPermainan };
