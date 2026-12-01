// Pemilik: Ardy. Panel notifikasi kanan pada Dashboard Guru.
import { Link } from 'react-router-dom';
import { getNotifikasi, getSmartboardStatus } from '../../services/dashboard/dashboardService';

export default function NotificationPanel() {
  const notifikasi = getNotifikasi().slice(0, 5);
  const smartboard = getSmartboardStatus();

  return (
    <aside className="dash-panel">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 className="dash-panel-title">Notifikasi</h2>
        <span className={`dash-badge ${smartboard.connected ? 'dash-badge-success' : 'dash-badge-warning'}`}>
          {smartboard.connected ? `SB: ${smartboard.kode}` : 'SB: Terputus'}
        </span>
      </div>

      <div className="dash-notif-list">
        {notifikasi.map((item) => (
          <div key={item.id} className="dash-notif-item">
            <div className="dash-notif-head">
              <span>{item.judul}</span>
              <span className="dash-notif-time">{item.waktu}</span>
            </div>
            <p className="dash-notif-desc">{item.deskripsi}</p>
          </div>
        ))}
      </div>

      <div className="dash-card" style={{ background: '#eef2ff', borderColor: '#c7d2fe' }}>
        <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 4, color: '#1e1b4b' }}>
          Tips hari ini
        </div>
        <p style={{ margin: '0 0 10px', fontSize: 12, color: '#4338ca', lineHeight: 1.45 }}>
          Campurkan soal C2–C3 untuk pemanasan Speed Clash dan soal C4–C5 di Territory Grid.
        </p>
        <Link to="/dashboard/sesi-game" className="dash-btn dash-btn-primary dash-btn-sm">
          Mulai sesi cepat
        </Link>
      </div>
    </aside>
  );
}
