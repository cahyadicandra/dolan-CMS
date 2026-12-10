// Pemilik: Ardy. Hasil satu latihan mandiri: per siswa, per soal, dan miskonsepsi (yakin tapi salah).
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getLaporanLatihan, ubahStatusLatihan } from '../../../services/dashboard/latihanService';
import { subscribeData } from '../../../services/dashboard/dashboardService';
import { STATUS_LATIHAN } from '../../../utils/latihan';
import { labelBab, teksKunci } from '../../../utils/soal';

const formatTanggal = (iso) =>
  iso ? new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : '-';
const persen = (n) => (n === null || n === undefined ? '-' : `${Math.round(n * 100)}%`);

export default function LatihanHasilPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('siswa');

  const muat = useCallback(async () => {
    try {
      setData(await getLaporanLatihan(id));
      setError('');
    } catch (err) {
      setError(err.message || 'Gagal memuat hasil latihan.');
    }
  }, [id]);

  useEffect(() => {
    muat();
  }, [muat]);
  useEffect(() => subscribeData(muat), [muat]);

  const ubahStatus = async (status) => {
    try {
      await ubahStatusLatihan(id, status);
      await muat();
    } catch (err) {
      setError(err.message);
    }
  };

  if (error && !data) return <div className="dash-alert-error" role="alert">{error}</div>;
  if (!data) {
    return (
      <div className="dash-card">
        <p className="dash-page-subtitle" style={{ margin: 0 }}>Memuat hasil latihan...</p>
      </div>
    );
  }

  const { latihan, ringkasan, perSiswa, belumMengerjakan, perSoal } = data;
  const status = STATUS_LATIHAN[latihan.status] || STATUS_LATIHAN.draft;
  const soalRawan = [...perSoal]
    .filter((s) => s.persenBenar !== null)
    .sort((a, b) => a.persenBenar - b.persenBenar || b.yakinTapiSalah - a.yakinTapiSalah)[0];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="dash-page-header">
        <div>
          <nav className="dash-breadcrumb" aria-label="Lokasi">
            <Link to="/dashboard/latihan">Latihan mandiri</Link>
            <span>/</span>
            <span>Hasil</span>
          </nav>
          <h1 className="dash-page-title">{latihan.judul}</h1>
          <p className="dash-page-subtitle">
            {latihan.mapel?.nama} · {labelBab(latihan.bab)} · {latihan.jumlahSoal} soal {latihan.levelRentang} ·{' '}
            {latihan.kelas.map((k) => k.nama).join(', ')}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <span className={`dash-badge ${status.badge}`}>{status.label}</span>
          <Link to={`/dashboard/latihan/edit/${latihan.id}`} className="dash-btn dash-btn-secondary dash-btn-sm">
            Edit
          </Link>
          {latihan.status === 'terbit' ? (
            <button type="button" className="dash-btn dash-btn-secondary dash-btn-sm" onClick={() => ubahStatus('ditutup')}>
              Tutup latihan
            </button>
          ) : (
            <button type="button" className="dash-btn dash-btn-primary dash-btn-sm" onClick={() => ubahStatus('terbit')}>
              {latihan.status === 'ditutup' ? 'Buka lagi' : 'Terbitkan'}
            </button>
          )}
        </div>
      </div>

      {error && <div className="dash-alert-error" role="alert">{error}</div>}
      {latihan.status === 'draft' && (
        <div className="dash-alert-success">Latihan ini masih draf, belum terlihat di aplikasi siswa.</div>
      )}

      <div className="dash-grid-3 dash-grid-4">
        <div className="dash-card dash-stat" style={{ '--stat-color': 'var(--tile-a)' }}>
          <div className="dash-stat-label">Sudah mengerjakan</div>
          <div className="dash-stat-value">
            {ringkasan.siswaMengerjakan}
            <small style={{ fontSize: 18, color: 'var(--dash-muted)' }}>/{ringkasan.totalSiswa}</small>
          </div>
          <div className="dash-stat-note">{belumMengerjakan.length} siswa belum mulai</div>
        </div>
        <div className="dash-card dash-stat" style={{ '--stat-color': 'var(--tile-c)' }}>
          <div className="dash-stat-label">Rata skor</div>
          <div className="dash-stat-value">{ringkasan.rataSkor ?? '-'}</div>
          <div className="dash-stat-note">dari percobaan terakhir tiap siswa</div>
        </div>
        <div className="dash-card dash-stat" style={{ '--stat-color': 'var(--tile-b)' }}>
          <div className="dash-stat-label">Yakin tapi salah</div>
          <div className="dash-stat-value">{ringkasan.yakinTapiSalah}</div>
          <div className="dash-stat-note">jawaban yang menandakan miskonsepsi</div>
        </div>
        <div className="dash-card dash-stat" style={{ '--stat-color': 'var(--tile-d)' }}>
          <div className="dash-stat-label">Percobaan</div>
          <div className="dash-stat-value">{ringkasan.totalPercobaan}</div>
          <div className="dash-stat-note">termasuk latihan ulang</div>
        </div>
      </div>

      {soalRawan && soalRawan.persenBenar < 0.7 && (
        <div className="dash-card" style={{ borderColor: 'var(--tile-b)' }}>
          <strong style={{ fontSize: 13 }}>Perlu dibahas di kelas</strong>
          <p style={{ margin: '6px 0 0', fontSize: 13, lineHeight: 1.5 }}>
            Soal &ldquo;{soalRawan.teks}&rdquo; hanya dijawab benar oleh {persen(soalRawan.persenBenar)} siswa
            {soalRawan.yakinTapiSalah > 0 && `, ${soalRawan.yakinTapiSalah} di antaranya salah padahal yakin`}.
          </p>
        </div>
      )}

      <div className="dash-tabs" role="tablist" aria-label="Tampilan hasil">
        {[
          { value: 'siswa', label: 'Per siswa', n: perSiswa.length },
          { value: 'belum', label: 'Belum mengerjakan', n: belumMengerjakan.length },
          { value: 'soal', label: 'Per soal', n: perSoal.length },
        ].map((t) => (
          <button
            key={t.value}
            type="button"
            role="tab"
            aria-selected={tab === t.value}
            className={`dash-tab ${tab === t.value ? 'is-active' : ''}`}
            onClick={() => setTab(t.value)}
          >
            {t.label} <span>{t.n}</span>
          </button>
        ))}
      </div>

      <div className="dash-card dash-table-wrap" style={{ padding: 0 }}>
        {tab === 'siswa' && (
          <table className="dash-table">
            <thead>
              <tr>
                <th>Siswa</th>
                <th>Skor terbaik</th>
                <th>Skor terakhir</th>
                <th>Percobaan</th>
                <th>Poin</th>
                <th>Yakin tapi salah</th>
                <th>Terakhir</th>
              </tr>
            </thead>
            <tbody>
              {perSiswa.length === 0 ? (
                <tr>
                  <td colSpan={7} className="dash-page-subtitle">Belum ada siswa yang mengirim hasil.</td>
                </tr>
              ) : (
                perSiswa.map((s) => (
                  <tr key={s.siswaId}>
                    <td>
                      <strong>{s.nama}</strong>
                      <div style={{ fontSize: 12, color: 'var(--dash-muted)' }}>{s.kelas}</div>
                    </td>
                    <td style={{ fontWeight: 800 }}>{s.skorTerbaik}</td>
                    <td>{s.skorTerakhir}</td>
                    <td>{s.percobaan}×</td>
                    <td>{s.poin}</td>
                    <td>
                      {s.yakinTapiSalah > 0 ? (
                        <span className="dash-badge dash-badge-warning">{s.yakinTapiSalah} soal</span>
                      ) : (
                        <span style={{ color: 'var(--dash-muted)' }}>-</span>
                      )}
                    </td>
                    <td style={{ fontSize: 12 }}>{formatTanggal(s.terakhirAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}

        {tab === 'belum' && (
          <table className="dash-table">
            <thead>
              <tr>
                <th>Siswa</th>
                <th>Kelas</th>
              </tr>
            </thead>
            <tbody>
              {belumMengerjakan.length === 0 ? (
                <tr>
                  <td colSpan={2} className="dash-page-subtitle">Semua siswa sudah mengerjakan.</td>
                </tr>
              ) : (
                belumMengerjakan.map((s) => (
                  <tr key={s.siswaId}>
                    <td><strong>{s.nama}</strong></td>
                    <td>{s.kelas}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}

        {tab === 'soal' && (
          <table className="dash-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Soal</th>
                <th>Benar</th>
                <th>Distribusi jawaban</th>
                <th>Yakin tapi salah</th>
                <th>Pakai petunjuk</th>
              </tr>
            </thead>
            <tbody>
              {perSoal.map((s, i) => (
                <tr key={s.soalId}>
                  <td>{i + 1}</td>
                  <td style={{ maxWidth: 360 }}>
                    {s.teks}
                    <div style={{ fontSize: 12, color: 'var(--dash-muted)', marginTop: 4 }}>
                      {s.levelBloom} · kunci {teksKunci(s)}
                    </div>
                  </td>
                  <td style={{ minWidth: 110 }}>
                    <strong>{persen(s.persenBenar)}</strong>
                    <div className="dash-bar" aria-hidden="true">
                      <div className="dash-bar-fill" style={{ width: `${Math.round((s.persenBenar || 0) * 100)}%` }} />
                    </div>
                  </td>
                  <td style={{ fontSize: 12, whiteSpace: 'nowrap' }}>
                    {Object.entries(s.distribusi)
                      .filter(([huruf]) => s.tipeSoal !== 'benar_salah' || huruf <= 'B')
                      .map(([huruf, n]) => `${huruf}: ${n}`)
                      .join(' · ')}
                  </td>
                  <td>{s.yakinTapiSalah || '-'}</td>
                  <td>{s.pakaiPetunjuk || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
