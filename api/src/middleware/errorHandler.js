import { bodyGagal } from '../utils/http.js';
// Error → { data: null, pesan, errors? } (docs/API.md §1).
export default function errorHandler(err, req, res, _next) {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json(bodyGagal('Body JSON tidak valid'));
  }
  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json(bodyGagal('Data sudah ada'));
  }

  const status = err.status || 500;
  if (status >= 500) console.error(err);

  res.status(status).json(bodyGagal(status >= 500 ? 'Terjadi kesalahan pada server' : err.message, err.errors));
}

export function tidakDitemukan(req, res) {
  res.status(404).json(bodyGagal(`Endpoint ${req.method} ${req.originalUrl} tidak ada`));
}
