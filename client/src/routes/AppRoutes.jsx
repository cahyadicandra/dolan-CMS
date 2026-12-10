import { Navigate, Routes, Route, useLocation } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout';
import SmartboardLayout from '../layouts/SmartboardLayout';

// Tiap orang menambah route di file miliknya sendiri:
//   - dashboardRoutes.jsx  -> Ardy  (/dashboard/*)
//   - smartboardRoutes.jsx -> Audy  (/smartboard/*)
// File ini dikunci, JANGAN diubah tanpa kesepakatan tim.
import dashboardRoutes from './dashboardRoutes';
import smartboardRoutes from './smartboardRoutes';

// Alamat versi pedoman dosen (/guru, /arena) diarahkan ke alamat proyek ini.
const ALIAS_GURU = { '': '', kelas: 'kelas-siswa', sesi: 'sesi-game', 'sesi/baru': 'sesi-game', 'soal/baru': 'bank-soal/tambah' };

function AliasDosen({ dari, ke }) {
  const { pathname } = useLocation();
  let sisa = pathname.slice(dari.length).replace(/^\/+|\/+$/g, '');
  if (dari === '/guru') {
    const edit = sisa.match(/^soal\/([^/]+)\/edit$/);
    sisa = edit ? `bank-soal/edit/${edit[1]}` : (ALIAS_GURU[sisa] ?? sisa);
  } else if (dari === '/arena') {
    sisa = sisa === '' ? 'login' : sisa;
  }
  return <Navigate to={sisa ? `${ke}/${sisa}` : ke} replace />;
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/dashboard" element={<DashboardLayout />}>{dashboardRoutes}</Route>
      <Route path="/smartboard" element={<SmartboardLayout />}>{smartboardRoutes}</Route>
      <Route path="/guru/*" element={<AliasDosen dari="/guru" ke="/dashboard" />} />
      <Route path="/arena/*" element={<AliasDosen dari="/arena" ke="/smartboard" />} />
      {/* Alamat utama & alamat yang tidak dikenal diarahkan ke dashboard guru */}
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
