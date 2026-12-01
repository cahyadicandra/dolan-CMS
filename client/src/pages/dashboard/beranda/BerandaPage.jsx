// Pemilik: Ardy. Halaman Beranda Dashboard Guru.
import { Link, useNavigate } from 'react-router-dom';
import { getBerandaSummary } from '../../../services/dashboard/dashboardService';

// Potongan papan Territory Grid: huruf = petak tim, '.' = kosong, '*' = lumbung padi
const HERO_TILES = ['A', 'A', '.', 'B', 'A', '.', '*', 'B', '.', 'C', '.', 'D', 'C', 'C', 'D', 'D'];

const tileClass = (t) => (t === '.' ? 'is-empty' : t === '*' ? 'is-barn' : `is-${t}`);

export default function BerandaPage() {
  const navigate = useNavigate();
  const { stats, templates } = getBerandaSummary();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <section className="dash-hero">
        <div>
          <p className="dash-hero-eyebrow">Mulai hari ini</p>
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
            <div key={idx} className={`dash-hero-tile ${tileClass(t)}`}>
              {/^[A-D]$/.test(t) ? t : ''}
            </div>
          ))}
        </div>
      </section>

      <section className="dash-grid-3">
        <div className="dash-card dash-stat" style={{ '--stat-color': 'var(--tile-b)' }}>
          <div className="dash-stat-label">Total soal</div>
          <div className="dash-stat-value">{stats.total}</div>
          <div className="dash-stat-note">Tersimpan di bank soal</div>
        </div>
        <div className="dash-card dash-stat" style={{ '--stat-color': 'var(--tile-c)' }}>
          <div className="dash-stat-label">Sudah direview</div>
          <div className="dash-stat-value">{stats.direview}</div>
          <div className="dash-stat-note">Kunci & pembahasan siap</div>
        </div>
        <div className="dash-card dash-stat" style={{ '--stat-color': 'var(--tile-a)' }}>
          <div className="dash-stat-label">Soal HOTS</div>
          <div className="dash-stat-value">{stats.hots}</div>
          <div className="dash-stat-note">Level Bloom C4–C6</div>
        </div>
      </section>

      <section>
        <div className="dash-page-header" style={{ marginBottom: 12 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 24 }}>Template game</h2>
            <p className="dash-page-subtitle">Pilih mode permainan yang sesuai dengan tujuan belajar hari ini.</p>
          </div>
        </div>

        <div className="dash-grid-3">
          {templates.map((tpl) => (
            <div key={tpl.id} className="dash-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                  <span className={`dash-tpl-icon is-${tpl.id}`}>{tpl.kode}</span>
                  <span className="dash-badge">{tpl.badge}</span>
                </div>
                <div className="dash-tpl-name">{tpl.nama}</div>
                <p className="dash-tpl-desc">{tpl.deskripsi}</p>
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
