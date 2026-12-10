// Pemilik: Ardy. Isi satu paket soal (satu bab): daftar soal, filter per tipe, tambah soal & buat sesi.
import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import {
  deleteSoal,
  getBab,
  listSoal,
  subscribeData,
  toggleReviewSoal,
} from '../../../services/dashboard/dashboardService';
import { labelBab, labelTipe, singkatanTipe, teksKunci, TIPE_SOAL } from '../../../utils/soal';

const BLOOM_LEVELS = ['C1', 'C2', 'C3', 'C4', 'C5', 'C6'];
const KESULITAN_LIST = [
  { value: 'mudah', label: 'Mudah' },
  { value: 'sedang', label: 'Sedang' },
  { value: 'sulit', label: 'Sulit' },
];
const labelKesulitan = (v) => KESULITAN_LIST.find((k) => k.value === v)?.label || v;

export default function PaketSoalPage() {
  const { babId } = useParams();
  const [info, setInfo] = useState(undefined);
  const [semua, setSemua] = useState([]);
  const [soalList, setSoalList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ tipeSoal: '', levelBloom: '', kesulitan: '', statusReview: '', query: '' });

  const muatSemua = useCallback(async () => {
    try {
      const [babInfo, semuaSoal, terfilter] = await Promise.all([
        getBab(babId),
        listSoal({ babId }),
        listSoal({ ...filters, babId }),
      ]);
      setInfo(babInfo);
      setSemua(semuaSoal || []);
      setSoalList(terfilter || []);
      setError('');
    } catch (err) {
      setError(err.message || 'Gagal memuat soal.');
    } finally {
      setLoading(false);
    }
  }, [babId, filters]);

  useEffect(() => {
    muatSemua();
  }, [muatSemua]);

  // render ulang saat data berubah (soal ditambah/diubah/dihapus)
  useEffect(() => subscribeData(muatSemua), [muatSemua]);

  if (info === null && !loading) return <Navigate to="/dashboard/bank-soal" replace />;

  const bab = info?.bab;
  const mapel = info?.mapel;
  const siapMain = semua.filter((s) => s.statusReview === 'direview').length;

  const toggleReview = async (soal) => {
    try {
      const statusBerikutnya = soal.statusReview === 'direview' ? 'draft' : 'direview';
      await toggleReviewSoal(soal.id, statusBerikutnya);
      await muatSemua();
    } catch (err) {
      setError(err.message || 'Gagal mengubah status review.');
    }
  };

  const hapus = async (id) => {
    if (!window.confirm('Hapus soal ini dari paket?')) return;
    try {
      await deleteSoal(id);
      await muatSemua();
    } catch (err) {
      setError(err.message || 'Gagal menghapus soal.');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <nav className="dash-breadcrumb" aria-label="Lokasi">
        <Link to="/dashboard/bank-soal">Bank soal</Link>
        <span aria-hidden="true">/</span>
        <span>{mapel?.nama || '…'}</span>
      </nav>

      <div className="dash-page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="dash-page-title">{bab ? labelBab(bab) : 'Memuat paket...'}</h1>
          <p className="dash-page-subtitle">
            {loading ? 'Memuat soal...' : `${semua.length} soal · ${siapMain} siap main (sudah direview)`}
          </p>
        </div>
        {bab && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Link to={`/dashboard/sesi-game?bab=${bab.id}`} className="dash-btn dash-btn-secondary">
              Buat sesi dari paket ini
            </Link>
            <Link to={`/dashboard/bank-soal/tambah?bab=${bab.id}`} className="dash-btn dash-btn-primary">
              + Tambah soal
            </Link>
          </div>
        )}
      </div>

      {error && <div className="dash-alert-error" role="alert">{error}</div>}

      {/* Tab tipe soal */}
      <div className="dash-tabs" role="tablist" aria-label="Filter tipe soal">
        {[{ value: '', label: 'Semua' }, ...TIPE_SOAL].map((t) => {
          const jumlah = t.value ? semua.filter((s) => s.tipeSoal === t.value).length : semua.length;
          return (
            <button
              key={t.value || 'semua'}
              type="button"
              role="tab"
              aria-selected={filters.tipeSoal === t.value}
              className={`dash-tab ${filters.tipeSoal === t.value ? 'is-active' : ''}`}
              onClick={() => setFilters((f) => ({ ...f, tipeSoal: t.value }))}
            >
              {t.label}
              <span>{jumlah}</span>
            </button>
          );
        })}
      </div>

      <div className="dash-card dash-filter-bar">
        <input
          type="text"
          className="dash-input"
          placeholder="Cari teks soal..."
          value={filters.query}
          onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))}
          aria-label="Cari teks soal"
        />
        <select
          className="dash-select"
          value={filters.levelBloom}
          onChange={(e) => setFilters((f) => ({ ...f, levelBloom: e.target.value }))}
          aria-label="Filter level Bloom"
        >
          <option value="">Semua Bloom</option>
          {BLOOM_LEVELS.map((lvl) => (
            <option key={lvl} value={lvl}>
              {lvl}
            </option>
          ))}
        </select>
        <select
          className="dash-select"
          value={filters.kesulitan}
          onChange={(e) => setFilters((f) => ({ ...f, kesulitan: e.target.value }))}
          aria-label="Filter kesulitan"
        >
          <option value="">Semua kesulitan</option>
          {KESULITAN_LIST.map((k) => (
            <option key={k.value} value={k.value}>
              {k.label}
            </option>
          ))}
        </select>
        <select
          className="dash-select"
          value={filters.statusReview}
          onChange={(e) => setFilters((f) => ({ ...f, statusReview: e.target.value }))}
          aria-label="Filter status review"
        >
          <option value="">Semua status</option>
          <option value="direview">Sudah direview</option>
          <option value="draft">Perlu review</option>
        </select>
      </div>

      <div className="dash-card dash-table-wrap" style={{ padding: 0 }}>
        <table className="dash-table">
          <thead>
            <tr>
              <th>Pertanyaan</th>
              <th>Tipe</th>
              <th>Bloom</th>
              <th>Kesulitan</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', color: 'var(--dash-muted)', padding: 28 }}>
                  Memuat daftar soal...
                </td>
              </tr>
            ) : soalList.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', color: 'var(--dash-muted)', padding: 28 }}>
                  {semua.length === 0 && bab ? (
                    <>
                      Paket ini belum punya soal.{' '}
                      <Link to={`/dashboard/bank-soal/tambah?bab=${bab.id}`}>Tambah soal pertama</Link>
                    </>
                  ) : (
                    'Tidak ada soal yang cocok dengan filter.'
                  )}
                </td>
              </tr>
            ) : (
              soalList.map((soal) => (
                <tr key={soal.id}>
                  <td style={{ minWidth: 260 }}>
                    <div style={{ fontWeight: 600, marginBottom: 4 }}>{soal.teks}</div>
                    <div style={{ fontSize: 11, color: 'var(--dash-muted)' }}>
                      Kunci: <strong>{teksKunci(soal)}</strong> · Durasi: {soal.durasi} dtk
                    </div>
                  </td>
                  <td>
                    <span className={`dash-badge dash-tipe-${soal.tipeSoal}`} title={labelTipe(soal.tipeSoal)}>
                      {singkatanTipe(soal.tipeSoal)}
                    </span>
                  </td>
                  <td>
                    <span className="dash-badge dash-badge-primary">{soal.levelBloom}</span>
                  </td>
                  <td>
                    <span
                      className={`dash-badge ${
                        soal.kesulitan === 'sulit' ? 'dash-badge-warning' : soal.kesulitan === 'mudah' ? 'dash-badge-success' : ''
                      }`}
                    >
                      {labelKesulitan(soal.kesulitan)}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className={`dash-badge ${soal.statusReview === 'direview' ? 'dash-badge-success' : 'dash-badge-warning'}`}
                      style={{ cursor: 'pointer' }}
                      onClick={() => toggleReview(soal)}
                      title="Klik untuk mengubah status review"
                    >
                      {soal.statusReview === 'direview' ? 'Sudah direview' : 'Perlu review'}
                    </button>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <Link to={`/dashboard/bank-soal/edit/${soal.id}`} className="dash-btn dash-btn-secondary dash-btn-sm">
                        Edit
                      </Link>
                      <button type="button" className="dash-btn dash-btn-danger dash-btn-sm" onClick={() => hapus(soal.id)}>
                        Hapus
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
