// Pemilik: Ardy. Provider autentikasi guru untuk dashboard CMS (dummy & API via saklar PAKAI_DUMMY).
import { useEffect, useState } from 'react';
import { AuthContext } from './auth';
import { ambilToken, PAKAI_DUMMY, panggilApi, simpanToken } from '../services/dashboard/http';
import { listSekolah } from '../services/dashboard/dashboardService';

const STORAGE_KEY = 'dolan_guru_auth';

// Akun contoh mode dummy, bentuknya sama dengan objek Guru di kontrak
const DEFAULT_GURU = {
  id: 'guru-1',
  nama: 'Ardy Pratama, S.Pd.',
  email: 'ardy@dolan.sch.id',
  foto: null,
  sekolah: { id: 'sekolah-1', nama: 'SMA Negeri 1 Nusantara' },
};

/** Data login lama menyimpan sekolah sebagai teks & mapelUtama; ubah ke bentuk kontrak. */
function rapikanGuru(guru) {
  if (!guru) return guru;
  const { mapelUtama: _lama, ...sisa } = guru;
  if (typeof sisa.sekolah === 'string') {
    sisa.sekolah = sisa.sekolah === DEFAULT_GURU.sekolah.nama ? DEFAULT_GURU.sekolah : null;
  }
  return sisa;
}

function loadInitialUser() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? rapikanGuru(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(loadInitialUser);

  // Saat mode API aktif dan token tersimpan, sinkronkan profil dari GET /auth/me
  useEffect(() => {
    if (PAKAI_DUMMY) return undefined;
    const token = ambilToken();
    if (!token) return undefined;

    let aktif = true;
    panggilApi('get', '/auth/me')
      .then((guru) => {
        if (!aktif || !guru) return;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(guru));
        setUser(guru);
      })
      .catch(() => {
        if (!aktif) return;
        simpanToken('');
        localStorage.removeItem(STORAGE_KEY);
        setUser(null);
      });

    return () => {
      aktif = false;
    };
  }, []);

  const login = async (email, password) => {
    if (!email || !password) {
      throw new Error('Email dan kata sandi wajib diisi.');
    }

    if (PAKAI_DUMMY) {
      const loggedInUser = {
        ...DEFAULT_GURU,
        email: email.trim(),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(loggedInUser));
      setUser(loggedInUser);
      return loggedInUser;
    }

    const res = await panggilApi('post', '/auth/login', {
      data: { email: email.trim(), password },
    });
    simpanToken(res.token);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(res.guru));
    setUser(res.guru);
    return res.guru;
  };

  const logout = () => {
    simpanToken('');
    localStorage.removeItem(STORAGE_KEY);
    setUser(null);
  };

  const updateProfile = async (patch) => {
    if (!PAKAI_DUMMY) {
      const updated = await panggilApi('put', '/pengaturan/profil', { data: patch });
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      setUser(updated);
      return updated;
    }

    // Dummy meniru PUT /pengaturan/profil: { nama, foto?, sekolahId? } -> Guru
    const nama = String(patch.nama || '').trim();
    if (nama.length < 3) throw new Error('Nama minimal 3 huruf.');
    const updatedUser = { ...user, nama, foto: patch.foto ?? user?.foto ?? null };
    if ('sekolahId' in patch) {
      if (patch.sekolahId === null || patch.sekolahId === '') {
        updatedUser.sekolah = null;
      } else {
        const sekolah = (await listSekolah()).find((s) => String(s.id) === String(patch.sekolahId));
        if (!sekolah) throw new Error('Sekolah tidak terdaftar.');
        updatedUser.sekolah = { id: sekolah.id, nama: sekolah.nama };
      }
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedUser));
    setUser(updatedUser);
    return updatedUser;
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: Boolean(user), login, logout, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}
