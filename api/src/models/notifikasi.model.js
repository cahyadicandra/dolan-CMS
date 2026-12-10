// Tabel notifikasi guru. Dibuat otomatis oleh fitur lain lewat tambahNotif().
import { query } from '../config/db.js';

export async function tambahNotif(guruId, tipe, judul, deskripsi = null) {
  await query('INSERT INTO notifikasi (guru_id, tipe, judul, deskripsi) VALUES (?, ?, ?, ?)', [
    guruId,
    tipe,
    judul,
    deskripsi,
  ]);
}
