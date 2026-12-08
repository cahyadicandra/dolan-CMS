// Pemilik: Ardy. Bar atas Dashboard Guru: status smartboard + lonceng notifikasi (dropdown).
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { getNotifikasi, getSmartboardStatus, subscribeData } from '../../services/dashboard/dashboardService';

const KEY_TERAKHIR_DILIHAT = 'dolan_notif_dilihat';

// createdAt (ISO) -> "10 menit lalu"
function waktuRelatif(iso) {
  const detik = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (detik < 60) return 'Baru saja';
  if (detik < 3600) return `${Math.floor(detik / 60)} menit lalu`;
  if (detik < 86400) return `${Math.floor(detik / 3600)} jam lalu`;
  if (detik < 172800) return 'Kemarin';
  return `${Math.floor(detik / 86400)} hari lalu`;
}

function bacaTerakhirDilihat() {
  try {
    return Number(localStorage.getItem(KEY_TERAKHIR_DILIHAT)) || 0;
  } catch {
    return 0;
  }
}

export default function NotificationPanel() {
  const { pathname } = useLocation();
  const [buka, setBuka] = useState(false);
  const [terakhirDilihat, setTerakhirDilihat] = useState(bacaTerakhirDilihat);
  const wadahRef = useRef(null);

  const [notifikasi, setNotifikasi] = useState([]);
  const [smartboard, setSmartboard] = useState({ id: null, nama: '', terhubung: false });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const muatData = useCallback(async () => {
    try {
      const [notifRes, sbRes] = await Promise.all([getNotifikasi(), getSmartboardStatus()]);
      setNotifikasi((notifRes || []).slice(0, 8));
      setSmartboard(sbRes || { id: null, nama: '', terhubung: false });
      setError('');
    } catch (err) {
      setError(err.message || 'Gagal memuat notifikasi.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    muatData();
  }, [muatData, pathname]);

  // Render ulang saat data berubah (notifikasi baru, smartboard terhubung/terputus dari tab lain)
  useEffect(() => subscribeData(muatData), [muatData]);

  const belumDibaca = notifikasi.filter((n) => new Date(n.createdAt).getTime() > terakhirDilihat).length;

  // tutup saat pindah halaman
  useEffect(() => setBuka(false), [pathname]);

  // tutup saat klik di luar atau tekan Escape
  useEffect(() => {
    if (!buka) return undefined;
    const onKlik = (e) => {
      if (wadahRef.current && !wadahRef.current.contains(e.target)) setBuka(false);
    };
    const onTombol = (e) => {
      if (e.key === 'Escape') setBuka(false);
    };
    document.addEventListener('mousedown', onKlik);
    document.addEventListener('keydown', onTombol);
    return () => {
      document.removeEventListener('mousedown', onKlik);
      document.removeEventListener('keydown', onTombol);
    };
  }, [buka]);

  // Saat dibuka: simpan waktu dilihat. Penanda "baru" tetap tampil selama dropdown terbuka,
  // lalu hilang setelah ditutup.
  useEffect(() => {
    if (!buka) setTerakhirDilihat(bacaTerakhirDilihat());
  }, [buka]);

  const toggle = () => {
    if (!buka) {
      try {
        localStorage.setItem(KEY_TERAKHIR_DILIHAT, String(Date.now()));
      } catch {
        // abaikan
      }
      muatData();
    }
    setBuka(!buka);
  };

  return (
    <div className="dash-topbar">
      <Link
        to="/dashboard/sesi-game"
        className={`dash-sb-chip ${smartboard.terhubung ? 'is-on' : ''}`}
        title="Koneksi smartboard"
      >
        <span className="dash-sb-dot" aria-hidden="true" />
        {smartboard.terhubung ? smartboard.nama : 'Smartboard belum terhubung'}
      </Link>

      <div className="dash-notif" ref={wadahRef}>
        <button
          type="button"
          className={`dash-bell ${buka ? 'is-open' : ''}`}
          onClick={toggle}
          aria-expanded={buka}
          aria-haspopup="true"
          aria-label={belumDibaca ? `Notifikasi, ${belumDibaca} baru` : 'Notifikasi'}
        >
          <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
            <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
          </svg>
          {belumDibaca > 0 && <span className="dash-bell-count">{belumDibaca}</span>}
        </button>

        {buka && (
          <div className="dash-notif-pop" role="dialog" aria-label="Notifikasi">
            <div className="dash-notif-pop-head">
              <h2 className="dash-panel-title">Notifikasi</h2>
              <span className="dash-notif-time">{notifikasi.length} terbaru</span>
            </div>

            {error ? (
              <p className="dash-notif-empty" style={{ color: 'var(--dash-danger)' }}>{error}</p>
            ) : loading ? (
              <p className="dash-notif-empty">Memuat notifikasi...</p>
            ) : notifikasi.length === 0 ? (
              <p className="dash-notif-empty">Belum ada notifikasi.</p>
            ) : (
              <div className="dash-notif-list">
                {notifikasi.map((item) => (
                  <div
                    key={item.id}
                    className={`dash-notif-item is-${item.tipe} ${
                      new Date(item.createdAt).getTime() > terakhirDilihat ? 'is-new' : ''
                    }`}
                  >
                    <div className="dash-notif-head">
                      <span>{item.judul}</span>
                      <span className="dash-notif-time">{waktuRelatif(item.createdAt)}</span>
                    </div>
                    <p className="dash-notif-desc">{item.deskripsi}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
