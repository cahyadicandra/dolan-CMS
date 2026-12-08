import * as Soal from '../models/soal.model.js';

export async function buatSoal(req, res) {
  const { kuisId, teks, opsi } = req.body;

  if (!teks || !kuisId) {
    return res.status(400).json({ data: null, pesan: 'Teks soal dan kuis wajib diisi' });
  }
  if (!opsi || opsi.filter((o) => o.kunci).length !== 1) {
    return res.status(400).json({ data: null, pesan: 'Harus ada tepat satu kunci jawaban' });
  }

  const soal = await Soal.simpan({ ...req.body, guruId: req.guru.id });
  res.status(201).json({ data: soal, pesan: 'Soal tersimpan' });
}

export async function ubahSoal(req, res) {
  res.status(501).json({ data: null, pesan: 'Endpoint PUT /api/soal/:id belum diimplementasikan' });
}

export async function hapusSoal(req, res) {
  res.status(501).json({ data: null, pesan: 'Endpoint DELETE /api/soal/:id belum diimplementasikan' });
}
