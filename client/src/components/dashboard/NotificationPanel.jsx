// Pemilik: Ardy. Bar atas Dashboard Guru: status smartboard + lonceng notifikasi (dropdown).
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { bacaSemuaNotifikasi, getNotifikasi, getSmartboardStatus, subscribeData } from '../../services/dashboard/dashboardService';
import { useTema } from '../../utils/tema';
import Ikon from './Ikon';

// createdAt (ISO) -> "10 menit lalu"
function waktuRelatif(iso) {
  const detik = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (detik < 60) return 'Baru saja';
  if (detik < 3600) return `${Math.floor(detik / 60)} menit lalu`;
  if (detik < 86400) return `${Math.floor(detik / 3600)} jam lalu`;
  if (detik < 172800) return 'Kemarin';
  return `${Math.floor(detik / 86400)} hari lalu`;
}

export default function NotificationPanel({ onOpenMenu, menuOpen = false }) {
  const { pathname } = useLocation();
  const [buka, setBuka] = useState(false);
  // id yang belum dibaca saat lonceng dibuka: tetap disorot "baru" selama dropdown terbuka
  const [sorot, setSorot] = useState(() => new Set());
  const wadahRef = useRef(null);
  const { tema, gantiTema } = useTema();
  const terang = tema === 'terang';

  const [notifikasi, setNotifikasi] = useState([]);
  const [smartboard, setSmartboard] = useState({ id: null, nama: '', terhubung: false });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const muatData = useCallback(async () => {
    // dimuat terpisah: smartboard yang gagal tidak boleh ikut menyembunyikan notifikasi
    const [notifRes, sbRes] = await Promise.allSettled([getNotifikasi(), getSmartboardStatus()]);
    if (notifRes.status === 'fulfilled') {
      setNotifikasi(notifRes.value || []);
      setError('');
    } else {
      setError(notifRes.reason?.message || 'Gagal memuat notifikasi.');
    }
    setSmartboard(
      (sbRes.status === 'fulfilled' && sbRes.value) || { id: null, nama: '', terhubung: false },
    );
    setLoading(false);
  }, []);

  useEffect(() => {
    muatData();
  }, [muatData, pathname]);

  // Render ulang saat data berubah (notifikasi baru, smartboard terhubung/terputus dari tab lain)
  useEffect(() => subscribeData(muatData), [muatData]);

  const belumDibaca = notifikasi.filter((n) => !n.dibaca).length;
  const tampil = notifikasi.slice(0, 8);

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

  // Saat dibuka: ingat yang belum dibaca untuk disorot, lalu tandai semua dibaca di server.
  const toggle = async () => {
    if (buka) {
      setBuka(false);
      return;
    }
    setSorot(new Set(notifikasi.filter((n) => !n.dibaca).map((n) => n.id)));
    setBuka(true);
    if (belumDibaca > 0) {
      try {
        await bacaSemuaNotifikasi();
      } catch {
        // gagal menandai bukan masalah besar; lonceng tetap bisa dibuka
      }
    }
    muatData();
  };

  return (
    <div className="dash-topbar">
      <div className="dash-topbar-left">
        <button
          type="button"
          className="dash-icon-btn dash-menu-btn"
          onClick={onOpenMenu}
          aria-expanded={menuOpen}
          aria-label="Buka menu navigasi"
        >
          <Ikon nama="menu" />
        </button>
        <Link to="/dashboard" className="dash-mobile-brand">
          dolan<span>.</span>
        </Link>
      </div>

      <div className="dash-topbar-right">
        <Link
          to="/dashboard/sesi-game"
          className={`dash-sb-chip ${smartboard.terhubung ? 'is-on' : ''}`}
          title={smartboard.terhubung ? `Terhubung: ${smartboard.nama}` : 'Smartboard belum terhubung'}
        >
          <span className="dash-sb-dot" aria-hidden="true" />
          <span className="dash-sb-text">{smartboard.terhubung ? smartboard.nama : 'Belum terhubung'}</span>
        </Link>

        <button
          type="button"
          className="dash-tema-btn"
          onClick={gantiTema}
          aria-label={terang ? 'Ganti ke mode gelap' : 'Ganti ke mode terang'}
          title={terang ? 'Mode gelap' : 'Mode terang'}
        >
          <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {terang ? (
              <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
            ) : (
              <>
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
              </>
            )}
          </svg>
        </button>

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
                <span className="dash-notif-time">{tampil.length} terbaru</span>
              </div>

              {error ? (
                <p className="dash-notif-empty" style={{ color: 'var(--dash-danger)' }}>{error}</p>
              ) : loading ? (
                <p className="dash-notif-empty">Memuat notifikasi...</p>
              ) : tampil.length === 0 ? (
                <p className="dash-notif-empty">Belum ada notifikasi.</p>
              ) : (
                <div className="dash-notif-list">
                  {tampil.map((item) => (
                    <div
                      key={item.id}
                      className={`dash-notif-item is-${item.tipe} ${sorot.has(item.id) ? 'is-new' : ''}`}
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
    </div>
  );
}
