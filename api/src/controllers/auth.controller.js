// TODO: hubungkan dengan guru.model.js & smartboard.model.js
export async function login(req, res) {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ data: null, pesan: 'Email dan kata sandi wajib diisi' });
  }
  res.status(501).json({ data: null, pesan: 'Endpoint POST /api/auth/login belum diimplementasikan' });
}

export async function pairing(req, res) {
  res.status(501).json({ data: null, pesan: 'Endpoint POST /api/auth/pairing belum diimplementasikan' });
}
