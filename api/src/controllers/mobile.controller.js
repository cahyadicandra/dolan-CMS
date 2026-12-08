// Endpoint khusus aplikasi siswa (Pemrograman Mobile)
export async function masuk(req, res) {
  res.status(501).json({ data: null, pesan: 'Endpoint POST /api/mobile/masuk belum diimplementasikan' });
}

export async function beranda(req, res) {
  res.status(501).json({ data: null, pesan: 'Endpoint GET /api/mobile/beranda belum diimplementasikan' });
}

export async function gabungSesi(req, res) {
  res.status(501).json({ data: null, pesan: 'Endpoint POST /api/mobile/sesi/gabung belum diimplementasikan' });
}

export async function daftarLatihan(req, res) {
  res.status(501).json({ data: null, pesan: 'Endpoint GET /api/mobile/latihan belum diimplementasikan' });
}

export async function mulaiLatihan(req, res) {
  res.status(501).json({ data: null, pesan: 'Endpoint POST /api/mobile/latihan/:kuisId/mulai belum diimplementasikan' });
}

export async function jawabLatihan(req, res) {
  res.status(501).json({ data: null, pesan: 'Endpoint POST /api/mobile/latihan/percobaan/:id/jawab belum diimplementasikan' });
}

export async function hasilLatihan(req, res) {
  res.status(501).json({ data: null, pesan: 'Endpoint GET /api/mobile/latihan/percobaan/:id/hasil belum diimplementasikan' });
}

export async function peringkat(req, res) {
  res.status(501).json({ data: null, pesan: 'Endpoint GET /api/mobile/peringkat belum diimplementasikan' });
}
