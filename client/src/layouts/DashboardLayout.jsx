// Pemilik: Ardy. Sidebar + konten dashboard guru + panel notifikasi kanan.
import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import Sidebar from '../components/dashboard/Sidebar';
import NotificationPanel from '../components/dashboard/NotificationPanel';
import '../components/dashboard/dashboard.css';

export default function DashboardLayout() {
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const isLoginPage = pathname === '/dashboard/login';
  // Mode presentasi tampil layar penuh tanpa sidebar (lihat PresentasiLayout)
  const isPresentasi = pathname.startsWith('/dashboard/presentasi');

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  return (
    <AuthProvider>
      {isLoginPage || isPresentasi ? (
        <Outlet />
      ) : (
        <div className="dash-shell">
          <Sidebar mobileOpen={menuOpen} onClose={() => setMenuOpen(false)} />
          <main className="dash-main">
            <NotificationPanel menuOpen={menuOpen} onOpenMenu={() => setMenuOpen((v) => !v)} />
            <Outlet />
          </main>
        </div>
      )}
    </AuthProvider>
  );
}
