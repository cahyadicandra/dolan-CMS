// Pemilik: Ardy. Halaman Beranda Dashboard Guru.
import { Link, useNavigate } from 'react-router-dom';
import { getBerandaSummary } from '../../../services/dashboard/dashboardService';

const HERO_TILES = [
  { label: 'A', bg: '#4F46E5' },
  { label: '', bg: '#E0E7FF' },
  { label: '', bg: '#C7D2FE' },
  { label: 'B', bg: '#F59E0B' },
  { label: '', bg: '#C7D2FE' },
  { label: '★', bg: '#4338CA' },
  { label: '', bg: '#E0E7FF' },
  { label: '', bg: '#FDE68A' },
  { label: 'C', bg: '#10B981' },
  { label: '', bg: '#D1FAE5' },
  { label: 'D', bg: '#EF4444' },
  { label: '', bg: '#E0E7FF' },
];

export default function BerandaPage() {
  const navigate = useNavigate();
  const { stats, templates } = getBerandaSummary();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <section className="dash-hero">
        <div>
          <h1>Ubah bab jadi arena kelas</h1>
          <p>Pilih bank soal, tentukan template permainan, dan tampilkan langsung ke smartboard kelas.</p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Link to="/dashboard/sesi-game" className="dash-btn dash-btn-primary">
              Buat sesi game →
            </Link>
            <Link to="/dashboard/bank-soal/tambah" className="dash-btn dash-btn-secondary">
              + Tambah soal
            </Link>
          </div>
        </div>

        <div className="dash-hero-grid" aria-hidden="true">
          {HERO_TILES.map((t, idx) => (
            <div key={idx} className="dash-hero-tile" style={{ background: t.bg }}>
              {t.label}
            </div>
          ))}
        </div>
      </section>

      <section className="dash-grid-3">
        <div className="dash-card">
          <div className="dash-stat-label">Total soal</div>
          <div className="dash-stat-value">{stats.totalSoal}</div>
          <div className="dash-stat-note">Tersimpan di bank soal</div>
        </div>
        <div className="dash-card">
          <div className="dash-stat-label">Sudah direview</div>
          <div className="dash-stat-value" style={{ color: '#10b981' }}>
            {stats.sudahDireview}
          </div>
          <div className="dash-stat-note">Kunci & pembahasan siap</div>
        </div>
        <div className="dash-card">
          <div className="dash-stat-label">Soal HOTS</div>
          <div className="dash-stat-value" style={{ color: '#4f46e5' }}>
            {stats.soalHots}
          </div>
          <div className="dash-stat-note">Level Bloom C4–C6</div>
        </div>
      </section>

      <section>
        <div className="dash-page-header" style={{ marginBottom: 12 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 17 }}>Template Game Siap Pakai</h2>
            <p className="dash-page-subtitle">Pilih mode permainan yang sesuai dengan tujuan belajar hari ini.</p>
          </div>
        </div>

        <div className="dash-grid-3">
          {templates.map((tpl) => (
            <div key={tpl.id} className="dash-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                  <span
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 10,
                      background: tpl.warna,
                      color: '#fff',
                      fontWeight: 800,
                      fontSize: 13,
                      display: 'grid',
                      placeItems: 'center',
                    }}
                  >
                    {tpl.kode}
                  </span>
                  <span className="dash-badge dash-badge-primary">{tpl.badge}</span>
                </div>
                <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>{tpl.nama}</div>
                <p style={{ margin: 0, fontSize: 12, color: '#6b7280', lineHeight: 1.45 }}>{tpl.deskripsi}</p>
              </div>
              <button
                type="button"
                className="dash-btn dash-btn-secondary dash-btn-sm"
                onClick={() => navigate(`/dashboard/sesi-game?template=${tpl.id}`)}
              >
                Pakai template
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
