// TODO: hubungkan dengan kuis.model.js
export async function daftarKuis(req, res) {
  res.status(501).json({ data: null, pesan: 'Endpoint GET /api/kuis belum diimplementasikan' });
}

export async function buatKuis(req, res) {
  res.status(501).json({ data: null, pesan: 'Endpoint POST /api/kuis belum diimplementasikan' });
}

export async function detailKuis(req, res) {
  res.status(501).json({ data: null, pesan: 'Endpoint GET /api/kuis/:id belum diimplementasikan' });
}

export async function ubahKuis(req, res) {
  res.status(501).json({ data: null, pesan: 'Endpoint PUT /api/kuis/:id belum diimplementasikan' });
}

export async function hapusKuis(req, res) {
  res.status(501).json({ data: null, pesan: 'Endpoint DELETE /api/kuis/:id belum diimplementasikan' });
}
