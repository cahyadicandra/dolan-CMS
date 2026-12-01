// Pemilik: Ardy. Halaman Laporan Riwayat Sesi & Skor per Siswa.
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { TEMPLATE_GAMES } from '../../../services/dashboard/mockData';
import { ambilMaskot } from '../../../utils/maskot';
import {
  getReferensiMateri,
  listSesi,
  subscribeData,
  tampilkanSesi,
} from '../../../services/dashboard/dashboardService';

export default function LaporanPage() {
  const [sesiList, setSesiList] = useState(() => listSesi());
  const { kelas, mapel, bab } = useMemo(() => getReferensiMateri(), []);
  const [selectedSesiId, setSelectedSesiId] = useState(() => sesiList[0]?.id || '');
  const [pesan, setPesan] = useState({ tipe: '', teks: '' });

  // Hasil game dari smartboard langsung masuk tanpa refresh
  useEffect(() => subscribeData(() => setSesiList(listSesi())), []);

  const kirimKeSmartboard = (id) => {
    try {
      tampilkanSesi(id);
      setPesan({ tipe: 'success', teks: 'Sesi dikirim ke smartboard. Layar smartboard akan membuka lobi.' });
    } catch (err) {
      setPesan({ tipe: 'error', teks: err.message });
    }
  };

  const activeSesi = sesiList.find((s) => s.id === selectedSesiId) || sesiList[0] || null;

  const getKelasName = (id) => kelas.find((k) => k.id === id)?.nama || '-';
  const getMapelName = (id) => mapel.find((m) => m.id === id)?.nama || '-';
  const getBabName = (id) => bab.find((b) => b.id === id)?.nama || '-';
  const getTemplateName = (id) => TEMPLATE_GAMES.find((t) => t.id === id)?.nama || id;
  const formatTanggal = (iso) =>
    iso
      ? new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })
      : '-';
  const LABEL_MODE = { latihan: 'Latihan', arena: 'Arena' };
  const LABEL_STATUS = { siap: 'Siap', berjalan: 'Berjalan', selesai: 'Selesai' };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="dash-page-header">
        <div>
          <h1 className="dash-page-title">Laporan</h1>
          <p className="dash-page-subtitle">Riwayat sesi permainan dan rekap skor per siswa.</p>
        </div>
      </div>

      <section className="dash-card dash-table-wrap" style={{ padding: 0 }}>
        <table className="dash-table">
          <thead>
            <tr>
              <th>Tanggal</th>
              <th>Kelas</th>
              <th>Materi</th>
              <th>Template</th>
              <th>Mode</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {sesiList.map((s) => (
              <tr
                key={s.id}
                onClick={() => setSelectedSesiId(s.id)}
                className={activeSesi?.id === s.id ? 'is-active' : ''}
                style={{ cursor: 'pointer' }}
              >
                <td>{formatTanggal(s.createdAt)}</td>
                <td style={{ fontWeight: 600 }}>{getKelasName(s.kelasId)}</td>
                <td>
                  <div>{getMapelName(s.mapelId)}</div>
                  <div style={{ fontSize: 12, color: 'var(--dash-muted)' }}>{getBabName(s.babId)}</div>
                </td>
                <td>{getTemplateName(s.template)}</td>
                <td>
                  <span className={`dash-badge ${s.mode === 'arena' ? 'dash-badge-primary' : ''}`}>
                    {LABEL_MODE[s.mode] || s.mode}
                  </span>
                </td>
                <td>
                  <span className={`dash-badge ${s.status === 'selesai' ? 'dash-badge-success' : 'dash-badge-warning'}`}>
                    {LABEL_STATUS[s.status] || s.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {activeSesi && (
        <section className="dash-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <div>
              <h2 style={{ margin: 0, fontSize: 20 }}>
                Hasil — {getKelasName(activeSesi.kelasId)} ({getTemplateName(activeSesi.template)})
              </h2>
              <p className="dash-page-subtitle">
                {getMapelName(activeSesi.mapelId)} · {getBabName(activeSesi.babId)} · {activeSesi.jumlahSoal} soal ·
                Kode ruang {activeSesi.kodeRuang || '-'}
              </p>
            </div>
            {activeSesi.status !== 'selesai' && (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {activeSesi.status === 'siap' && (
                  <button
                    type="button"
                    className="dash-btn dash-btn-secondary dash-btn-sm"
                    onClick={() => kirimKeSmartboard(activeSesi.id)}
                  >
                    Tampilkan di smartboard
                  </button>
                )}
                {/* Tanpa smartboard: buka lobi/game di layar ini (mode presentasi) */}
                <Link to={`/dashboard/presentasi/lobi/${activeSesi.id}`} className="dash-btn dash-btn-primary dash-btn-sm">
                  {activeSesi.status === 'berjalan' ? 'Lanjutkan di layar ini' : 'Mainkan di layar ini'}
                </Link>
              </div>
            )}
          </div>

          {pesan.teks && (
            <div className={pesan.tipe === 'error' ? 'dash-alert-error' : 'dash-alert-success'}>{pesan.teks}</div>
          )}

          {activeSesi.status !== 'selesai' ? (
            <p className="dash-page-subtitle" style={{ margin: 0 }}>
              {activeSesi.status === 'berjalan'
                ? `Sedang dimainkan · ${(activeSesi.pemain || []).length} siswa bergabung. Hasil muncul setelah sesi diakhiri.`
                : `Belum dimainkan · ${(activeSesi.pemain || []).length} siswa sudah bergabung di lobi.`}
            </p>
          ) : (
          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Peringkat</th>
                  <th>Nama</th>
                  <th>Jawaban Benar</th>
                  <th>Total Skor</th>
                </tr>
              </thead>
              <tbody>
                {[...(activeSesi.peringkat || [])]
                  .sort((a, b) => b.skor - a.skor)
                  .map((row, idx) => (
                    <tr key={row.siswaId}>
                      <td style={{ fontWeight: 700 }}>#{idx + 1}</td>
                      <td style={{ fontWeight: 600 }}>
                        {row.maskot && (
                          <span role="img" aria-label={`Maskot ${ambilMaskot(row.maskot).nama}`} style={{ marginRight: 8 }}>
                            {ambilMaskot(row.maskot).emoji}
                          </span>
                        )}
                        {row.nama}
                      </td>
                      <td>{row.benar == null ? '-' : `${row.benar} / ${activeSesi.jumlahSoal}`}</td>
                      <td>
                        <span className="dash-badge dash-badge-primary">{row.skor} pts</span>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
          )}
        </section>
      )}
    </div>
  );
}
