// Pemilik: Ardy. Mode presentasi: guru menjalankan lobi & game langsung dari panel guru,
// tanpa smartboard (mis. laptop sendiri atau proyektor lewat HDMI).
// Memakai halaman lobi & game yang sama dengan smartboard, hanya alamat dan penjaganya berbeda:
// di sini cukup login guru (ProtectedRoute), tidak perlu pairing.
import { useEffect, useState } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { ARENA_PRESENTASI, ArenaContext } from '../context/arena';

export default function PresentasiLayout() {
  const [layarPenuh, setLayarPenuh] = useState(() => Boolean(document.fullscreenElement));

  useEffect(() => {
    const onUbah = () => setLayarPenuh(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onUbah);
    return () => document.removeEventListener('fullscreenchange', onUbah);
  }, []);

  const toggleLayarPenuh = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen?.();
    } else {
      document.documentElement.requestFullscreen?.().catch(() => {
        // browser menolak (mis. di iframe) -> abaikan
      });
    }
  };

  return (
    <ArenaContext.Provider value={ARENA_PRESENTASI}>
      <div className="sb-shell">
        <header className="sb-topbar">
          <div className="sb-brand">
            <span>
              dolan<span className="sb-brand-dot">.</span>
            </span>
            <span className="sb-brand-tag">Mode presentasi</span>
          </div>
          <div className="sb-status">
            <span className="sb-status-dot" />
            <span className="sb-status-text">Layar guru · tanpa smartboard</span>
            <div className="sb-status-actions">
              <button type="button" className="sb-link-btn" onClick={toggleLayarPenuh}>
                {layarPenuh ? 'Keluar layar penuh' : 'Layar penuh'}
              </button>
              <Link to="/dashboard" className="sb-link-btn" style={{ textDecoration: 'none' }}>
                Dashboard
              </Link>
            </div>
          </div>
        </header>
        <Outlet />
      </div>
    </ArenaContext.Provider>
  );
}
