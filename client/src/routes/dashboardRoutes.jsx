// Pemilik: Ardy. Route di bawah /dashboard
import { Route } from 'react-router-dom';
import ProtectedRoute from '../components/dashboard/ProtectedRoute';
import LoginPage from '../pages/auth/LoginPage';
import BerandaPage from '../pages/dashboard/beranda/BerandaPage';
import BankSoalPage from '../pages/dashboard/bank-soal/BankSoalPage';
import SoalFormPage from '../pages/dashboard/bank-soal/SoalFormPage';
import SesiGamePage from '../pages/dashboard/sesi-game/SesiGamePage';
import KelasSiswaPage from '../pages/dashboard/kelas-siswa/KelasSiswaPage';
import LaporanPage from '../pages/dashboard/laporan/LaporanPage';
import PengaturanPage from '../pages/dashboard/pengaturan/PengaturanPage';

const dashboardRoutes = [
  <Route key="login" path="login" element={<LoginPage />} />,
  <Route key="protected" element={<ProtectedRoute />}>
    <Route index element={<BerandaPage />} />
    <Route path="bank-soal" element={<BankSoalPage />} />
    <Route path="bank-soal/tambah" element={<SoalFormPage />} />
    <Route path="bank-soal/edit/:id" element={<SoalFormPage />} />
    <Route path="sesi-game" element={<SesiGamePage />} />
    <Route path="kelas-siswa" element={<KelasSiswaPage />} />
    <Route path="laporan" element={<LaporanPage />} />
    <Route path="pengaturan" element={<PengaturanPage />} />
  </Route>,
];

export default dashboardRoutes;
