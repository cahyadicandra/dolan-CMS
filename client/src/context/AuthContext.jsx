// Pemilik: Ardy. Provider autentikasi guru untuk dashboard CMS (dummy & API via saklar PAKAI_DUMMY).
import { useEffect, useState } from 'react';
import { AuthContext } from './auth';
import { ambilToken, PAKAI_DUMMY, panggilApi, simpanToken } from '../services/dashboard/http';
import { listSekolah } from '../services/dashboard/dashboardService';
import { bacaDb, bacaSekolahDummy, tambahSekolahDummy, uid } from '../services/mock/db';

const STORAGE_KEY = 'dolan_guru_auth';
const GURU_LIST_KEY = 'dolan_mock_guru_v1';

function bacaDaftarGuruDummy() {
  try {
    const raw = localStorage.getItem(GURU_LIST_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function simpanDaftarGuruDummy(daftar) {
  try {
    localStorage.setItem(GURU_LIST_KEY, JSON.stringify(daftar));
  } catch {
    // abaikan
  }
}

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
      const cleanEmail = email.trim().toLowerCase();
      const terdaftar = bacaDaftarGuruDummy().find((g) => g.email.toLowerCase() === cleanEmail);
      if (terdaftar) {
        if (terdaftar.password !== password) {
          throw new Error('Email atau kata sandi salah.');
        }
        const { password: _pw, ...guru } = terdaftar;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(guru));
        setUser(guru);
        return guru;
      }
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

  const register = async ({ nama, email, password, sekolahId, namaSekolah }) => {
    const cleanNama = String(nama || '').trim().replace(/\s+/g, ' ');
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPassword = String(password || '');
    const cleanSekolah = String(namaSekolah || '').trim().replace(/\s+/g, ' ');

    if (cleanNama.length < 3) throw new Error('Nama minimal 3 huruf.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) throw new Error('Masukkan email yang valid.');
    if (cleanPassword.length < 6) throw new Error('Kata sandi minimal 6 karakter.');
    if (namaSekolah !== undefined && cleanSekolah && cleanSekolah.length < 3) {
      throw new Error('Nama sekolah minimal 3 huruf.');
    }

    if (PAKAI_DUMMY) {
      const daftar = bacaDaftarGuruDummy();
      if (
        cleanEmail === DEFAULT_GURU.email.toLowerCase() ||
        daftar.some((g) => g.email.toLowerCase() === cleanEmail)
      ) {
        throw new Error('Email sudah terdaftar. Silakan masuk dengan akun tersebut.');
      }

      let sekolahObj = null;
      if (cleanSekolah) {
        const s = tambahSekolahDummy(cleanSekolah);
        sekolahObj = { id: s.id, nama: s.nama };
      } else if (sekolahId !== undefined && sekolahId !== null && sekolahId !== '') {
        const s = bacaSekolahDummy().find((x) => String(x.id) === String(sekolahId));
        if (!s) throw new Error('Sekolah tidak terdaftar.');
        sekolahObj = { id: s.id, nama: s.nama };
      }

      const guruBaru = {
        id: uid('guru'),
        nama: cleanNama,
        email: cleanEmail,
        foto: null,
        sekolah: sekolahObj,
      };
      simpanDaftarGuruDummy([...daftar, { ...guruBaru, password: cleanPassword }]);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(guruBaru));
      bacaDb(); // siapkan ruang kerja kosong milik guru baru ini
      setUser(guruBaru);
      return guruBaru;
    }

    const res = await panggilApi('post', '/auth/register', {
      data: {
        nama: cleanNama,
        email: cleanEmail,
        password: cleanPassword,
        ...(cleanSekolah ? { namaSekolah: cleanSekolah } : { sekolahId: sekolahId || null }),
      },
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
    const updatedUser = {
      ...user,
      nama,
      foto: Object.prototype.hasOwnProperty.call(patch, 'foto') ? patch.foto : (user?.foto ?? null),
    };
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
    const daftar = bacaDaftarGuruDummy();
    if (daftar.some((g) => g.id === updatedUser.id)) {
      simpanDaftarGuruDummy(daftar.map((g) => (g.id === updatedUser.id ? { ...g, ...updatedUser } : g)));
    }
    setUser(updatedUser);
    return updatedUser;
  };

  const changePassword = async ({ passwordLama, passwordBaru }) => {
    const lama = String(passwordLama || '');
    const baru = String(passwordBaru || '');
    if (!lama) throw new Error('Kata sandi lama wajib diisi.');
    if (baru.length < 8) throw new Error('Kata sandi baru minimal 8 karakter.');

    if (!PAKAI_DUMMY) {
      await panggilApi('put', '/pengaturan/password', { data: { passwordLama: lama, passwordBaru: baru } });
      return { ok: true };
    }

    const emailAktif = String(user?.email || '').trim().toLowerCase();
    const daftar = bacaDaftarGuruDummy();
    const indeks = daftar.findIndex((g) => String(g.email || '').toLowerCase() === emailAktif);
    if (indeks >= 0) {
      if (daftar[indeks].password !== lama) {
        throw new Error('Kata sandi lama salah.');
      }
      const salinan = [...daftar];
      salinan[indeks] = { ...salinan[indeks], password: baru };
      simpanDaftarGuruDummy(salinan);
      return { ok: true };
    }

    if (lama !== 'guru123') {
      throw new Error('Kata sandi lama salah.');
    }
    simpanDaftarGuruDummy([...daftar, { ...user, password: baru }]);
    return { ok: true };
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: Boolean(user), login, register, logout, updateProfile, changePassword }}>
      {children}
    </AuthContext.Provider>
  );
}
