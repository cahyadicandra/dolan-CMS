// Siapa yang sedang tersambung lewat socket (di memori; cukup untuk satu proses server).
// Satu siswa bisa punya beberapa socket (HP + tab lain), jadi dihitung per socket.

const pemainSesi = new Map(); // sesiId -> Map(siswaId -> jumlah socket)

export function pemainMasuk(sesiId, siswaId) {
  const daftar = pemainSesi.get(sesiId) || new Map();
  daftar.set(siswaId, (daftar.get(siswaId) || 0) + 1);
  pemainSesi.set(sesiId, daftar);
}

/** true kalau socket terakhir siswa itu baru saja putus. */
export function pemainKeluar(sesiId, siswaId) {
  const daftar = pemainSesi.get(sesiId);
  if (!daftar?.has(siswaId)) return false;
  const sisa = daftar.get(siswaId) - 1;
  if (sisa > 0) {
    daftar.set(siswaId, sisa);
    return false;
  }
  daftar.delete(siswaId);
  if (daftar.size === 0) pemainSesi.delete(sesiId);
  return true;
}

export function pemainTerhubung(sesiId, siswaId) {
  return Boolean(pemainSesi.get(sesiId)?.has(siswaId));
}
