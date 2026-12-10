import mysql from 'mysql2/promise';

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS || '',
  database: process.env.DB_NAME || 'dolan',
  waitForConnections: true,
  connectionLimit: 10,
  charset: 'utf8mb4',
});

/** Semua baris hasil query. */
export async function query(sql, params = []) {
  const [rows] = await pool.query(sql, params);
  return rows;
}

/** Baris pertama, atau null. */
export async function satu(sql, params = []) {
  const rows = await query(sql, params);
  return rows[0] ?? null;
}

/** Jalankan beberapa query dalam satu transaksi. `fn` menerima koneksi. */
export async function transaksi(fn) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const hasil = await fn(conn);
    await conn.commit();
    return hasil;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export default pool;
