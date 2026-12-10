// Notifikasi guru (§3.10). Dibuat otomatis oleh fitur lain lewat tambahNotif() di models/notifikasi.model.js.
import { query, satu } from '../config/db.js';
import { gagal, kirim } from '../utils/http.js';
import { keNotifikasi } from '../utils/mapper.js';

// GET /notifikasi?limit=  (terbaru dulu, bawaan 20, maks 50)
export async function daftar(req, res) {
  const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 50);
  const rows = await query(
    'SELECT * FROM notifikasi WHERE guru_id = ? ORDER BY created_at DESC, id DESC LIMIT ?',
    [req.auth.guruId, limit],
  );
  kirim(res, rows.map(keNotifikasi));
}

// PATCH /notifikasi/:id/baca
export async function baca(req, res) {
  const id = Number(req.params.id);
  const row = await satu('SELECT id FROM notifikasi WHERE id = ? AND guru_id = ?', [id, req.auth.guruId]);
  if (!row) throw gagal(404, 'Notifikasi tidak ditemukan');
  await query('UPDATE notifikasi SET dibaca = TRUE WHERE id = ?', [id]);
  kirim(res, { ok: true });
}

// PATCH /notifikasi/baca-semua  (dipanggil saat guru membuka lonceng)
export async function bacaSemua(req, res) {
  const hasil = await query('UPDATE notifikasi SET dibaca = TRUE WHERE guru_id = ? AND dibaca = FALSE', [
    req.auth.guruId,
  ]);
  kirim(res, { ok: true, jumlah: hasil.affectedRows });
}
