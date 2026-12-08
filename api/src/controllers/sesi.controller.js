// TODO: hubungkan dengan sesi.model.js
export async function daftarSesi(req, res) {
  res.status(501).json({ data: null, pesan: 'Endpoint GET /api/sesi belum diimplementasikan' });
}

export async function buatSesi(req, res) {
  res.status(501).json({ data: null, pesan: 'Endpoint POST /api/sesi belum diimplementasikan' });
}

export async function ubahSesi(req, res) {
  res.status(501).json({ data: null, pesan: 'Endpoint PUT /api/sesi/:id belum diimplementasikan' });
}

export async function hapusSesi(req, res) {
  res.status(501).json({ data: null, pesan: 'Endpoint DELETE /api/sesi/:id belum diimplementasikan' });
}
