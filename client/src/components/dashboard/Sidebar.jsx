// Pemilik: Ardy. Sidebar navigasi utama Dashboard Guru.
import { useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/auth';
import Ikon from './Ikon';

// Ikon garis sederhana (24x24, stroke currentColor)
const IKON = {
  beranda: <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  soal: (
    <>
      <path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z" />
      <path d="M5 17a3 3 0 0 1 3-3h11" />
    </>
  ),
  sesi: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <path d="M17.5 14v7M14 17.5h7" />
    </>
  ),
  latihan: (
    <>
      <path d="M9 4h10v16H5V8z" />
      <path d="M9 4v4H5M9 13l2 2 4-4" />
    </>
  ),
  kelas: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20a6.5 6.5 0 0 1 13 0" />
      <path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5a6.5 6.5 0 0 1 3.5 5.5" />
    </>
  ),
  laporan: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  pengaturan: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1" />
    </>
  ),
};

// warna = warna tim petak (A/B/C/D) supaya menu senada dengan papan game
const MENU_ITEMS = [
  { to: '/dashboard', label: 'Beranda', end: true, icon: 'beranda', warna: 'is-barn' },
  { to: '/dashboard/bank-soal', label: 'Bank soal', icon: 'soal', warna: 'is-a' },
  { to: '/dashboard/sesi-game', label: 'Sesi game', icon: 'sesi', warna: 'is-b' },
  { to: '/dashboard/latihan', label: 'Latihan', icon: 'latihan', warna: 'is-a' },
  { to: '/dashboard/kelas-siswa', label: 'Kelas & siswa', icon: 'kelas', warna: 'is-c' },
  { to: '/dashboard/laporan', label: 'Laporan', icon: 'laporan', warna: 'is-d' },
  { to: '/dashboard/pengaturan', label: 'Pengaturan', icon: 'pengaturan', warna: 'is-plain' },
];

export default function Sidebar({ mobileOpen = false, onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen, onClose]);

  const handleLogout = () => {
    onClose?.();
    logout();
    navigate('/dashboard/login');
  };

  const inisial = user?.nama
    ? user.nama
        .split(' ')
        .slice(0, 2)
        .map((w) => w[0])
        .join('')
        .toUpperCase()
    : 'GR';

  return (
    <>
      {mobileOpen && <div className="dash-sidebar-backdrop" onClick={onClose} aria-hidden="true" />}
      <aside className={`dash-sidebar${mobileOpen ? ' is-open' : ''}`} aria-label="Navigasi Dashboard">
        <div>
          <div className="dash-brand">
            <div>
              <div className="dash-brand-title">
                dolan<span>.</span>
              </div>
              <div className="dash-brand-sub">Guru</div>
            </div>
            <button
              type="button"
              className="dash-icon-btn dash-drawer-close"
              onClick={onClose}
              aria-label="Tutup menu navigasi"
            >
              <Ikon nama="batal" />
            </button>
          </div>

          <nav className="dash-nav" aria-label="Menu Dashboard">
            {MENU_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => onClose?.()}
                className={({ isActive }) => `dash-nav-link ${isActive ? 'active' : ''}`}
              >
                <span className={`dash-nav-icon ${item.warna}`} aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    {IKON[item.icon]}
                  </svg>
                </span>
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="dash-user-box">
          <div className="dash-user-meta">
            <div className="dash-avatar">
              {user?.foto ? <img src={user.foto} alt={user?.nama || 'Foto guru'} /> : inisial}
            </div>
            <div>
              <div className="dash-user-name">{user?.nama || 'Guru'}</div>
              <div className="dash-user-role">{user?.sekolah?.nama || 'Guru'}</div>
            </div>
          </div>
          <button type="button" className="dash-btn dash-btn-secondary dash-btn-sm" onClick={handleLogout}>
            Keluar
          </button>
        </div>
      </aside>
    </>
  );
}
