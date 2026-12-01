// Pemilik: Ardy. Sidebar + konten dashboard guru + panel notifikasi kanan.
import { Outlet, useLocation } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import Sidebar from '../components/dashboard/Sidebar';
import NotificationPanel from '../components/dashboard/NotificationPanel';
import '../components/dashboard/dashboard.css';

export default function DashboardLayout() {
  const { pathname } = useLocation();
  const isLoginPage = pathname === '/dashboard/login';

  return (
    <AuthProvider>
      {isLoginPage ? (
        <Outlet />
      ) : (
        <div className="dash-shell">
          <Sidebar />
          <main className="dash-main">
            <Outlet />
          </main>
          <NotificationPanel />
        </div>
      )}
    </AuthProvider>
  );
}
