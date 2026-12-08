// TODO: hubungkan dengan kelas.model.js
export async function daftarKelas(req, res) {
  res.status(501).json({ data: null, pesan: 'Endpoint GET /api/kelas belum diimplementasikan' });
}

export async function buatKelas(req, res) {
  res.status(501).json({ data: null, pesan: 'Endpoint POST /api/kelas belum diimplementasikan' });
}

export async function ubahKelas(req, res) {
  res.status(501).json({ data: null, pesan: 'Endpoint PUT /api/kelas/:id belum diimplementasikan' });
}

export async function hapusKelas(req, res) {
  res.status(501).json({ data: null, pesan: 'Endpoint DELETE /api/kelas/:id belum diimplementasikan' });
}
