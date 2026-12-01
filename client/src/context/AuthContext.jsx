// Pemilik: Ardy. Provider autentikasi guru untuk dashboard CMS (data dummy sampai backend siap).
import { useState } from 'react';
import { AuthContext } from './auth';

const STORAGE_KEY = 'dolan_guru_auth';

const DEFAULT_GURU = {
  id: 'guru-1',
  nama: 'Ardy Pratama, S.Pd.',
  email: 'ardy@dolan.sch.id',
  mapelUtama: 'Matematika',
  sekolah: 'SMA Negeri 1 Nusantara',
};

function loadInitialUser() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(loadInitialUser);

  const login = async (email, password) => {
    if (!email || !password) {
      throw new Error('Email dan kata sandi wajib diisi.');
    }
    // Dummy auth untuk Minggu 1; akan disambungkan ke POST /api/auth/login
    const loggedInUser = {
      ...DEFAULT_GURU,
      email: email.trim(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(loggedInUser));
    setUser(loggedInUser);
    return loggedInUser;
  };

  const logout = () => {
    localStorage.removeItem(STORAGE_KEY);
    setUser(null);
  };

  const updateProfile = (patch) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, ...patch };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: Boolean(user), login, logout, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}
