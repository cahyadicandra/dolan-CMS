// Baris MySQL (snake_case) → objek kontrak docs/API.md §2 (camelCase).

// urutan tetap dari dosen (sama dengan aplikasi mobile): A Komering, B Ogan, C Lematang, D Musi
export const NAMA_TIM = { A: 'Tim Komering', B: 'Tim Ogan', C: 'Tim Lematang', D: 'Tim Musi' };
export const DAFTAR_TIM = Object.keys(NAMA_TIM);

const sekolahDari = (row) => (row.sekolah_id ? { id: row.sekolah_id, nama: row.sekolah_nama } : null);

export function keGuru(row) {
  return { id: row.id, nama: row.nama, email: row.email, foto: row.foto ?? null, sekolah: sekolahDari(row) };
}

export function keKelas(row) {
  return {
    id: row.id,
    nama: row.nama,
    waliKelas: row.wali_kelas ?? null,
    tahunAjaran: row.tahun_ajaran ?? null,
    jumlahSiswa: Number(row.jumlah_siswa ?? 0),
    sekolah: sekolahDari(row),
    kodeKelas: row.kode_kelas,
  };
}

/** Akun siswa untuk aplikasi Android. `row` hasil SQL_AKUN_SISWA. */
export function keAkunSiswa(row) {
  return {
    id: row.id,
    nama: row.nama,
    email: row.email,
    kelas: row.kelas_id
      ? {
          id: row.kelas_id,
          nama: row.kelas_nama,
          waliKelas: row.wali_kelas ?? undefined,
          sekolah: sekolahDari(row) ?? { id: 0, nama: '' },
        }
      : null,
    tim: row.tim ?? null,
    nis: row.nis ?? null,
    createdAt: row.created_at,
  };
}

/** Siswa dilihat guru di halaman kelas. */
export function keSiswa(row) {
  return {
    id: row.id,
    nama: row.nama,
    email: row.email,
    nis: row.nis ?? null,
    tim: row.tim ?? null,
    bergabungAt: row.bergabung_at,
    loginTerakhir: row.login_terakhir ?? null,
  };
}

export function keSoal(row, { publik = false } = {}) {
  const soal = {
    id: row.id,
    mapelId: row.mapel_id,
    babId: row.bab_id,
    tipeSoal: row.tipe_soal,
    levelBloom: row.level_bloom,
    kesulitan: row.kesulitan,
    durasi: row.durasi,
    teks: row.teks,
    opsi: row.opsi,
  };
  if (publik) return soal;
  return {
    ...soal,
    kunci: row.kunci,
    pembahasan: row.pembahasan ?? '',
    statusReview: row.status_review,
    createdAt: row.created_at,
  };
}

export function keNotifikasi(row) {
  return {
    id: row.id,
    tipe: row.tipe,
    judul: row.judul,
    deskripsi: row.deskripsi ?? '',
    dibaca: Boolean(row.dibaca),
    createdAt: row.created_at,
  };
}
