// Format response sesuai docs/API.md §1 (aturan dosen: selalu { data, pesan }):
//   sukses { data, pesan } / { data, meta, pesan }, error { data: null, pesan, errors? }.

export class HttpError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

export const gagal = (status, message, errors) => new HttpError(status, message, errors);

/** Membungkus handler async supaya error diteruskan ke errorHandler. */
export const bungkus = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

/** Pesan bawaan menurut method, dipakai kalau controller tidak memberi pesan sendiri. */
function pesanBawaan(res, status) {
  const method = res.req?.method;
  if (status === 201 || method === 'POST') return status === 201 ? 'Data tersimpan' : 'Berhasil';
  if (method === 'PUT' || method === 'PATCH') return 'Perubahan tersimpan';
  if (method === 'DELETE') return 'Data dihapus';
  return 'Berhasil';
}

export function kirim(res, data, status = 200, pesan) {
  res.status(status).json({ data, pesan: pesan || pesanBawaan(res, status) });
}

export function kirimList(res, data, meta, pesan) {
  res.json({ data, meta, pesan: pesan || 'Berhasil' });
}

/** Body error standar. */
export const bodyGagal = (pesan, errors) => (errors ? { data: null, pesan, errors } : { data: null, pesan });

/** `?page=&limit=` → { page, limit, offset } (limit maks 100). */
export function paginasi(q = {}) {
  const page = Math.max(1, parseInt(q.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(q.limit, 10) || 10));
  return { page, limit, offset: (page - 1) * limit };
}

export function meta({ page, limit }, total) {
  return { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) };
}

/** Validasi sederhana: kumpulkan pesan per field, lempar 400 kalau ada. */
export function validasi(aturan) {
  const errors = {};
  for (const [field, pesan] of Object.entries(aturan)) {
    if (pesan) errors[field] = pesan;
  }
  if (Object.keys(errors).length) throw gagal(400, 'Validasi gagal', errors);
}

export const POLA_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
