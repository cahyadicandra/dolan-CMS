// Pemilik: Ardy. Daftar latihan mandiri yang guru terbitkan ke aplikasi siswa.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { hapusLatihan, listLatihan, ubahStatusLatihan } from '../../../services/dashboard/latihanService';
import { subscribeData } from '../../../services/dashboard/dashboardService';
import { STATUS_LATIHAN } from '../../../utils/latihan';
import { labelBab } from '../../../utils/soal';
import Ikon from '../../../components/dashboard/Ikon';
import { useConfirm } from '../../../context/ConfirmContext';

const TAB = [
  { value: '', label: 'Semua' },
  { value: 'terbit', label: 'Terbit' },
  { value: 'draft', label: 'Draf' },
  { value: 'ditutup', label: 'Ditutup' },
];

const LABEL_KESULITAN = { mudah: 'Mudah', sedang: 'Sedang', sulit: 'Sulit' };

export default function LatihanPage() {
  const confirm = useConfirm();
  const [daftar, setDaftar] = useState([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [pesan, setPesan] = useState({ tipe: '', teks: '' });

  const muat = useCallback(async () => {
    try {
      setDaftar((await listLatihan()) || []);
    } catch (err) {
      setPesan({ tipe: 'error', teks: err.message || 'Gagal memuat latihan.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    muat();
  }, [muat]);
  useEffect(() => subscribeData(muat), [muat]);

  const tampil = useMemo(() => daftar.filter((l) => !filter || l.status === filter), [daftar, filter]);
  const jumlah = (status) => daftar.filter((l) => !status || l.status === status).length;

  const ubahStatus = async (latihan, status) => {
    try {
      await ubahStatusLatihan(latihan.id, status);
      setPesan({
        tipe: 'success',
        teks:
          status === 'terbit'
            ? `"${latihan.judul}" sekarang muncul di aplikasi siswa.`
            : status === 'ditutup'
              ? `"${latihan.judul}" ditutup. Hasil siswa tetap tersimpan.`
              : `"${latihan.judul}" dikembalikan ke draf.`,
      });
      await muat();
    } catch (err) {
      setPesan({ tipe: 'error', teks: err.message });
    }
  };

  const hapus = async (latihan) => {
    const dikerjakan = latihan.ringkasan?.siswaMengerjakan || 0;
    const ok = await confirm({
      title: 'Hapus latihan?',
      message: dikerjakan
        ? `"${latihan.judul}" beserta hasil ${dikerjakan} siswa akan ikut terhapus.`
        : `"${latihan.judul}" akan dihapus permanen.`,
      confirmLabel: 'Hapus latihan',
      danger: true,
    });
    if (!ok) return;
    try {
      await hapusLatihan(latihan.id);
      setPesan({ tipe: 'success', teks: 'Latihan dihapus.' });
      await muat();
    } catch (err) {
      setPesan({ tipe: 'error', teks: err.message });
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="dash-page-header">
        <div>
          <h1 className="dash-page-title">Latihan mandiri</h1>
          <p className="dash-page-subtitle">
            Susun latihan dari bank soal, terbitkan ke kelas, lalu pantau hasilnya. Siswa mengerjakan di aplikasi
            DOLAN tanpa batas waktu.
          </p>
        </div>
        <Link to="/dashboard/latihan/buat" className="dash-btn dash-btn-primary">
          Buat latihan
        </Link>
      </div>

      <div className="dash-tabs" role="tablist" aria-label="Filter status latihan">
        {TAB.map((t) => (
          <button
            key={t.label}
            type="button"
            role="tab"
            aria-selected={filter === t.value}
            className={`dash-tab ${filter === t.value ? 'is-active' : ''}`}
            onClick={() => setFilter(t.value)}
          >
            {t.label} <span>{jumlah(t.value)}</span>
          </button>
        ))}
      </div>

      {pesan.teks && (
        <div className={pesan.tipe === 'error' ? 'dash-alert-error' : 'dash-alert-success'} role="status">
          {pesan.teks}
        </div>
      )}

      <div className="dash-card dash-table-wrap dash-table-solid" style={{ padding: 0 }}>
        <table className="dash-table dash-table-latihan">
          <thead>
            <tr>
              <th>Latihan</th>
              <th>Kelas</th>
              <th>Soal</th>
              <th>Pengerjaan</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="dash-page-subtitle">Memuat latihan...</td>
              </tr>
            ) : tampil.length === 0 ? (
              <tr>
                <td colSpan={6} className="dash-page-subtitle">
                  {daftar.length === 0 ? 'Belum ada latihan. Buat latihan pertama dari bank soal.' : 'Tidak ada latihan dengan status ini.'}
                </td>
              </tr>
            ) : (
              tampil.map((l) => {
                const r = l.ringkasan || {};
                const persen = r.totalSiswa ? Math.round((r.siswaMengerjakan / r.totalSiswa) * 100) : 0;
                const status = STATUS_LATIHAN[l.status] || STATUS_LATIHAN.draft;
                return (
                  <tr key={l.id}>
                    <td style={{ minWidth: 180 }}>
                      <Link to={`/dashboard/latihan/${l.id}`} style={{ fontWeight: 700, color: 'inherit' }}>
                        {l.judul}
                      </Link>
                      <div style={{ fontSize: 12, color: 'var(--dash-muted)' }}>
                        {l.mapel?.nama || '-'} · {labelBab(l.bab)}
                      </div>
                    </td>
                    <td style={{ fontSize: 12 }}>{l.kelas.map((k) => k.nama).join(', ') || '-'}</td>
                    <td style={{ fontSize: 12, whiteSpace: 'nowrap' }}>
                      {l.jumlahSoal} soal · {l.levelRentang}
                      <div style={{ color: 'var(--dash-muted)' }}>
                        {LABEL_KESULITAN[l.kesulitan]}
                        {l.izinkanPetunjuk ? ' · petunjuk aktif' : ''}
                      </div>
                    </td>
                    <td style={{ minWidth: 140, whiteSpace: 'nowrap' }}>
                      <div style={{ fontSize: 12 }}>
                        {r.siswaMengerjakan ?? 0}/{r.totalSiswa ?? 0} siswa
                        {r.rataSkor !== null && r.rataSkor !== undefined && (
                          <span style={{ color: 'var(--dash-muted)' }}> · rata <strong style={{ color: 'var(--dash-text)' }}>{r.rataSkor}</strong></span>
                        )}
                      </div>
                      <div className="dash-bar" aria-hidden="true">
                        <div className="dash-bar-fill" style={{ width: `${persen}%` }} />
                      </div>
                    </td>
                    <td>
                      <span className={`dash-badge ${status.badge}`}>{status.label}</span>
                    </td>
                    <td>
                      <div className="dash-aksi">
                        <Link to={`/dashboard/latihan/${l.id}`} className="dash-icon-btn" title="Lihat hasil" aria-label="Lihat hasil">
                          <Ikon nama="hasil" />
                        </Link>
                        <Link to={`/dashboard/latihan/edit/${l.id}`} className="dash-icon-btn" title="Edit" aria-label="Edit">
                          <Ikon nama="edit" />
                        </Link>
                        {l.status === 'terbit' ? (
                          <button type="button" className="dash-icon-btn" title="Tutup latihan" aria-label="Tutup latihan" onClick={() => ubahStatus(l, 'ditutup')}>
                            <Ikon nama="tutup" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="dash-icon-btn is-primary"
                            title={l.status === 'ditutup' ? 'Buka lagi' : 'Terbitkan'}
                            aria-label={l.status === 'ditutup' ? 'Buka lagi' : 'Terbitkan'}
                            onClick={() => ubahStatus(l, 'terbit')}
                          >
                            <Ikon nama="terbit" />
                          </button>
                        )}
                        <button type="button" className="dash-icon-btn is-danger" title="Hapus" aria-label="Hapus" onClick={() => hapus(l)}>
                          <Ikon nama="hapus" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
