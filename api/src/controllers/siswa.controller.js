// TODO: hubungkan dengan siswa.model.js
export async function daftarSiswaKelas(req, res) {
  res.status(501).json({ data: null, pesan: 'Endpoint GET /api/kelas/:id/siswa belum diimplementasikan' });
}

export async function tambahSiswa(req, res) {
  res.status(501).json({ data: null, pesan: 'Endpoint POST /api/kelas/:id/siswa belum diimplementasikan' });
}

export async function ubahSiswa(req, res) {
  res.status(501).json({ data: null, pesan: 'Endpoint PUT /api/siswa/:id belum diimplementasikan' });
}

export async function hapusSiswa(req, res) {
  res.status(501).json({ data: null, pesan: 'Endpoint DELETE /api/siswa/:id belum diimplementasikan' });
}
