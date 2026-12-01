// Bersama (Pembuat: Cahya). Alamat halaman arena (lobi, host, game).
// Lobi & game yang sama dipakai di dua tempat:
//   - smartboard : layar kelas yang di-pairing (/smartboard/...)
//   - presentasi : panel guru tanpa smartboard, mis. laptop + proyektor (/dashboard/presentasi/...)
// Halaman cukup memanggil useArenaPaths(), tidak menulis alamat langsung.
import { createContext, useContext } from 'react';

const ARENA_SMARTBOARD = {
  mode: 'smartboard',
  beranda: '/smartboard/beranda',
  labelKembali: 'Kembali ke Beranda',
  lobi: (id) => `/smartboard/lobi/${id}`,
  host: (id) => `/smartboard/host/${id}`,
  game: (slug, id) => `/smartboard/games/${slug}/${id}`,
};

export const ARENA_PRESENTASI = {
  mode: 'presentasi',
  beranda: '/dashboard/laporan',
  labelKembali: 'Kembali ke Dashboard',
  lobi: (id) => `/dashboard/presentasi/lobi/${id}`,
  host: (id) => `/dashboard/presentasi/host/${id}`,
  game: (slug, id) => `/dashboard/presentasi/games/${slug}/${id}`,
};

// Bawaan = smartboard; PresentasiLayout menggantinya lewat <ArenaContext.Provider>
export const ArenaContext = createContext(ARENA_SMARTBOARD);

export function useArenaPaths() {
  return useContext(ArenaContext);
}
