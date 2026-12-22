// Pemilik: Ardy. Route di bawah /dashboard
import { Route } from 'react-router-dom';
import ProtectedRoute from '../components/dashboard/ProtectedRoute';
import LoginPage from '../pages/auth/LoginPage';
import BerandaPage from '../pages/dashboard/beranda/BerandaPage';
import BankSoalPage from '../pages/dashboard/bank-soal/BankSoalPage';
import SoalFormPage from '../pages/dashboard/bank-soal/SoalFormPage';
import PaketSoalPage from '../pages/dashboard/bank-soal/PaketSoalPage';
import SesiGamePage from '../pages/dashboard/sesi-game/SesiGamePage';
import RiwayatSesiPage from '../pages/dashboard/sesi-game/RiwayatSesiPage';
import LatihanPage from '../pages/dashboard/latihan/LatihanPage';
import LatihanFormPage from '../pages/dashboard/latihan/LatihanFormPage';
import LatihanHasilPage from '../pages/dashboard/latihan/LatihanHasilPage';
import KelasSiswaPage from '../pages/dashboard/kelas-siswa/KelasSiswaPage';
import KelasDetailPage from '../pages/dashboard/kelas-siswa/KelasDetailPage';
import LaporanPage from '../pages/dashboard/laporan/LaporanPage';
import PengaturanPage from '../pages/dashboard/pengaturan/PengaturanPage';
// Mode presentasi (tanpa smartboard): pakai ulang lobi & game milik smartboard
import PresentasiLayout from '../layouts/PresentasiLayout';
import LobiPage from '../pages/smartboard/lobi/LobiPage';
import HostPage from '../pages/smartboard/host/HostPage';
import SpeedClashGame from '../games/speed-clash/SpeedClashGame';
import TerritoryGridGame from '../games/territory-grid/TerritoryGridGame';
import CoinWagerGame from '../games/coin-wager/CoinWagerGame';

const dashboardRoutes = [
  <Route key="login" path="login" element={<LoginPage />} />,
  <Route key="protected" element={<ProtectedRoute />}>
    <Route index element={<BerandaPage />} />
    <Route path="bank-soal" element={<BankSoalPage />} />
    <Route path="bank-soal/bab/:babId" element={<PaketSoalPage />} />
    <Route path="bank-soal/tambah" element={<SoalFormPage />} />
    <Route path="bank-soal/edit/:id" element={<SoalFormPage />} />
    <Route path="sesi-game" element={<SesiGamePage />} />
    <Route path="sesi-game/riwayat" element={<RiwayatSesiPage />} />
    <Route path="latihan" element={<LatihanPage />} />
    <Route path="latihan/buat" element={<LatihanFormPage />} />
    <Route path="latihan/edit/:id" element={<LatihanFormPage />} />
    <Route path="latihan/:id" element={<LatihanHasilPage />} />
    <Route path="kelas-siswa" element={<KelasSiswaPage />} />
    <Route path="kelas-siswa/:kelasId" element={<KelasDetailPage />} />
    <Route path="laporan" element={<LaporanPage />} />
    <Route path="pengaturan" element={<PengaturanPage />} />
    <Route path="presentasi" element={<PresentasiLayout />}>
      <Route path="lobi/:sessionId" element={<LobiPage />} />
      <Route path="host/:sessionId" element={<HostPage />} />
      <Route path="games/speed-clash/:sessionId" element={<SpeedClashGame />} />
      <Route path="games/territory-grid/:sessionId" element={<TerritoryGridGame />} />
      <Route path="games/coin-wager/:sessionId" element={<CoinWagerGame />} />
    </Route>
  </Route>,
];

export default dashboardRoutes;
