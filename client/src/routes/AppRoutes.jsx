import { Navigate, Routes, Route } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout';
import SmartboardLayout from '../layouts/SmartboardLayout';

// Tiap orang menambah route di file miliknya sendiri:
//   - dashboardRoutes.jsx  -> Ardy  (/dashboard/*)
//   - smartboardRoutes.jsx -> Audy  (/smartboard/*)
// File ini dikunci, JANGAN diubah tanpa kesepakatan tim.
import dashboardRoutes from './dashboardRoutes';
import smartboardRoutes from './smartboardRoutes';

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/dashboard" element={<DashboardLayout />}>{dashboardRoutes}</Route>
      <Route path="/smartboard" element={<SmartboardLayout />}>{smartboardRoutes}</Route>
      {/* Alamat utama & alamat yang tidak dikenal diarahkan ke dashboard guru */}
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
