// Pemilik: Ardy. Saklar PAKAI_DUMMY + klien HTTP terpusat untuk Dashboard Guru.
import api from '../api';
import { kabariPerubahan } from '../mock/db';

// Set VITE_PAKAI_DUMMY=false di client/.env saat backend sudah siap.
export const PAKAI_DUMMY = import.meta.env.VITE_PAKAI_DUMMY !== 'false';

export const TOKEN_KEY = 'dolan_guru_token';

export function ambilToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function simpanToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // abaikan error storage
  }
}

function ekstrakPesanError(err) {
  const data = err?.response?.data;
  if (data?.errors && typeof data.errors === 'object') {
    const pertama = Object.values(data.errors).find(Boolean);
    if (pertama) return String(pertama);
  }
  return data?.pesan || data?.message || err?.message || 'Terjadi kesalahan saat menghubungi server.';
}

/**
 * Memanggil endpoint REST menggunakan instance axios bersama (services/api.js).
 * Otomatis menyisipkan token guru dan membuka bungkus `{ data }` / `{ data, meta }`.
 */
export async function panggilApiPenuh(method, url, { data, params } = {}) {
  const token = ambilToken();
  try {
    const res = await api.request({
      method,
      url,
      data,
      params,
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    if (String(method).toLowerCase() !== 'get') kabariPerubahan();
    return res.data;
  } catch (err) {
    throw new Error(ekstrakPesanError(err));
  }
}

export async function panggilApi(method, url, options = {}) {
  const body = await panggilApiPenuh(method, url, options);
  if (body && typeof body === 'object' && 'data' in body) {
    return body.data;
  }
  return body;
}
