// Pembuat: Cahya. Aturan latihan mandiri (docs/API.md §5), sama dengan
// aplikasi siswa DOLAN `src/features/practice/mekanisme.ts`.
import { isJawabanBenar } from './soal';

/** Tipe soal yang bisa dipakai latihan (diperiksa di HP, satu jawaban per soal). */
export const TIPE_LATIHAN = ['pilihan_ganda', 'benar_salah'];

export const STATUS_LATIHAN = {
  draft: { label: 'Draf', badge: '' },
  terbit: { label: 'Terbit', badge: 'dash-badge-success' },
  ditutup: { label: 'Ditutup', badge: 'dash-badge-warning' },
};

export const bisaDilatih = (soal) => soal.statusReview === 'direview' && TIPE_LATIHAN.includes(soal.tipeSoal);

const angkaLevel = (level) => Number(String(level || 'C3').slice(1)) || 3;

/** Poin satu soal benar: C1–C2 10, C3 15, C4–C6 20; pakai petunjuk = setengah (dibulatkan ke atas). */
export function poinSoalLatihan(levelBloom, pakaiPetunjuk) {
  const n = angkaLevel(levelBloom);
  const dasar = n <= 2 ? 10 : n === 3 ? 15 : 20;
  return pakaiPetunjuk ? Math.ceil(dasar / 2) : dasar;
}

/** Rata-rata level: < 2,2 mudah, < 3,2 sedang, selebihnya sulit. */
export function kesulitanLatihan(soalList) {
  if (!soalList.length) return 'sedang';
  const rata = soalList.reduce((t, s) => t + angkaLevel(s.levelBloom), 0) / soalList.length;
  if (rata < 2.2) return 'mudah';
  if (rata < 3.2) return 'sedang';
  return 'sulit';
}

export function levelRentang(soalList) {
  if (!soalList.length) return '-';
  const level = soalList.map((s) => angkaLevel(s.levelBloom));
  const min = Math.min(...level);
  const max = Math.max(...level);
  return min === max ? `C${min}` : `C${min}–C${max}`;
}

/** Nilai satu percobaan dari jawaban mentah → { skor, poin, jawaban berisi benar & poin }. */
export function nilaiPercobaan(soalList, jawabanMentah) {
  const peta = new Map(soalList.map((s) => [String(s.id), s]));
  const jawaban = jawabanMentah
    .filter((j) => peta.has(String(j.soalId)))
    .map((j) => {
      const soal = peta.get(String(j.soalId));
      const benar = isJawabanBenar(soal.kunci, j.opsi);
      return { ...j, benar, poin: benar ? poinSoalLatihan(soal.levelBloom, j.pakaiPetunjuk) : 0 };
    });
  const jumlahBenar = jawaban.filter((j) => j.benar).length;
  return {
    skor: soalList.length ? Math.round((jumlahBenar / soalList.length) * 100) : 0,
    poin: jawaban.reduce((t, j) => t + j.poin, 0),
    jawaban,
  };
}

/** Siswa sasaran latihan: anggota semua kelas tujuan. */
export function siswaSasaran(latihan, semuaSiswa) {
  const kelas = new Set(latihan.kelasIds.map(String));
  return semuaSiswa.filter((s) => kelas.has(String(s.kelasId)));
}

/** Percobaan terakhir & skor terbaik tiap siswa. */
function rekapPerSiswa(percobaanLatihan) {
  const rekap = new Map();
  [...percobaanLatihan]
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
    .forEach((p) => {
      const lama = rekap.get(String(p.siswaId));
      rekap.set(String(p.siswaId), {
        terakhir: p,
        percobaan: (lama?.percobaan || 0) + 1,
        skorTerbaik: Math.max(lama?.skorTerbaik ?? 0, p.skor),
        poin: (lama?.poin || 0) + (p.poinBaru || 0),
      });
    });
  return rekap;
}

const yakinTapiSalah = (jawaban) => jawaban.filter((j) => j.keyakinan === 'yakin' && !j.benar).length;

/** `ringkasan` di objek Latihan. */
export function ringkasanLatihan(latihan, semuaSiswa, semuaPercobaan) {
  const sasaran = siswaSasaran(latihan, semuaSiswa);
  const rekap = rekapPerSiswa(semuaPercobaan.filter((p) => String(p.latihanId) === String(latihan.id)));
  const skor = [...rekap.values()].map((r) => r.terakhir.skor);
  return {
    siswaMengerjakan: rekap.size,
    totalSiswa: sasaran.length,
    rataSkor: skor.length ? Math.round(skor.reduce((a, b) => a + b, 0) / skor.length) : null,
  };
}

/** Isi `GET /laporan/latihan/:id` (docs/API.md §3.12). */
export function laporanLatihan({ latihan, soalList, semuaSiswa, kelasList, semuaPercobaan }) {
  const percobaan = semuaPercobaan.filter((p) => String(p.latihanId) === String(latihan.id));
  const rekap = rekapPerSiswa(percobaan);
  const namaKelas = (id) => kelasList.find((k) => String(k.id) === String(id))?.nama || '-';
  const sasaran = siswaSasaran(latihan, semuaSiswa);

  const perSiswa = [...rekap.entries()]
    .map(([siswaId, r]) => {
      const siswa = semuaSiswa.find((s) => String(s.id) === siswaId);
      return {
        siswaId,
        nama: siswa?.nama || 'Siswa',
        kelas: namaKelas(siswa?.kelasId),
        percobaan: r.percobaan,
        skorTerbaik: r.skorTerbaik,
        skorTerakhir: r.terakhir.skor,
        poin: r.poin,
        yakinTapiSalah: yakinTapiSalah(r.terakhir.jawaban),
        terakhirAt: r.terakhir.createdAt,
      };
    })
    .sort((a, b) => b.skorTerbaik - a.skorTerbaik || a.nama.localeCompare(b.nama));

  const belumMengerjakan = sasaran
    .filter((s) => !rekap.has(String(s.id)))
    .map((s) => ({ siswaId: s.id, nama: s.nama, kelas: namaKelas(s.kelasId) }));

  const jawabanTerakhir = [...rekap.values()].flatMap((r) => r.terakhir.jawaban);
  const perSoal = soalList.map((soal) => {
    const js = jawabanTerakhir.filter((j) => String(j.soalId) === String(soal.id));
    const distribusi = { A: 0, B: 0, C: 0, D: 0 };
    js.forEach((j) => {
      [].concat(j.opsi || []).forEach((h) => {
        if (h in distribusi) distribusi[h] += 1;
      });
    });
    return {
      soalId: soal.id,
      teks: soal.teks,
      tipeSoal: soal.tipeSoal,
      levelBloom: soal.levelBloom,
      kunci: soal.kunci,
      dijawab: js.length,
      persenBenar: js.length ? js.filter((j) => j.benar).length / js.length : null,
      yakinTapiSalah: yakinTapiSalah(js),
      pakaiPetunjuk: js.filter((j) => j.pakaiPetunjuk).length,
      distribusi,
    };
  });

  return {
    ringkasan: {
      ...ringkasanLatihan(latihan, semuaSiswa, semuaPercobaan),
      totalPercobaan: percobaan.length,
      yakinTapiSalah: perSiswa.reduce((t, s) => t + s.yakinTapiSalah, 0),
    },
    perSiswa,
    belumMengerjakan,
    perSoal,
  };
}
