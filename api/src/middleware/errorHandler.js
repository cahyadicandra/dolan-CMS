export default function errorHandler(err, req, res, _next) {
  console.error(err);
  const status = err.status || 500;
  const pesan = err.message || 'Terjadi kesalahan pada server';
  res.status(status).json({ data: null, pesan });
}
