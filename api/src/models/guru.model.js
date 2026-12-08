import db from '../config/db.js';

export async function cariByEmail(email) {
  const [rows] = await db.query('SELECT * FROM guru WHERE email = ?', [email]);
  return rows[0] || null;
}
