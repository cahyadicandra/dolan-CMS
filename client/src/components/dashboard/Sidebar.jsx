// Pemilik: Ardy. Sidebar navigasi utama Dashboard Guru.
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const MENU_ITEMS = [
  { to: '/dashboard', label: 'Beranda', end: true, icon: '🏠' },
  { to: '/dashboard/bank-soal', label: 'Bank soal', icon: '📚' },
  { to: '/dashboard/sesi-game', label: 'Sesi game', icon: '🎮' },
  { to: '/dashboard/kelas-siswa', label: 'Kelas & siswa', icon: '👥' },
  { to: '/dashboard/laporan', label: 'Laporan', icon: '📊' },
  { to: '/dashboard/pengaturan', label: 'Pengaturan', icon: '⚙️' },
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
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
    <aside className="dash-sidebar">
      <div>
        <div className="dash-brand">
          <div className="dash-brand-badge">A</div>
          <div>
            <div className="dash-brand-title">ASALink Arena</div>
            <div className="dash-brand-sub">Dashboard Guru</div>
          </div>
        </div>

        <nav className="dash-nav" aria-label="Menu Dashboard">
          {MENU_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `dash-nav-link ${isActive ? 'active' : ''}`}
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="dash-user-box">
        <div className="dash-user-meta">
          <div className="dash-avatar">{inisial}</div>
          <div>
            <div className="dash-user-name">{user?.nama || 'Guru'}</div>
            <div className="dash-user-role">{user?.mapelUtama || 'Pengajar'}</div>
          </div>
        </div>
        <button type="button" className="dash-btn dash-btn-secondary dash-btn-sm" onClick={handleLogout}>
          Keluar
        </button>
      </div>
    </aside>
  );
}
