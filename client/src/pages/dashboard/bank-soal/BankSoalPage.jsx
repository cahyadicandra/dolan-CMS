// Pemilik: Ardy. Halaman Bank Soal dengan filter & aksi CRUD.
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  deleteSoal,
  getReferensiMateri,
  listSoal,
  updateSoal,
} from '../../../services/dashboard/dashboardService';

const BLOOM_LEVELS = ['C1', 'C2', 'C3', 'C4', 'C5', 'C6'];
const KESULITAN_LIST = ['Mudah', 'Sedang', 'Sulit'];

export default function BankSoalPage() {
  const { mapel, bab } = useMemo(() => getReferensiMateri(), []);
  const [filters, setFilters] = useState({
    mapelId: '',
    babId: '',
    levelBloom: '',
    kesulitan: '',
    query: '',
  });
  const [refreshTick, setRefreshTick] = useState(0);

  const babFiltered = useMemo(
    () => (filters.mapelId ? bab.filter((b) => b.mapelId === filters.mapelId) : bab),
    [bab, filters.mapelId]
  );

  const soalList = useMemo(() => listSoal(filters), [filters, refreshTick]);

  const getMapelName = (id) => mapel.find((m) => m.id === id)?.nama || '-';
  const getBabName = (id) => bab.find((b) => b.id === id)?.nama || '-';

  const handleToggleReview = (soal) => {
    updateSoal(soal.id, { sudahDireview: !soal.sudahDireview });
    setRefreshTick((t) => t + 1);
  };

  const handleDelete = (id) => {
    if (!window.confirm('Hapus soal ini dari bank soal?')) return;
    deleteSoal(id);
    setRefreshTick((t) => t + 1);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="dash-page-header">
        <div>
          <h1 className="dash-page-title">Bank soal</h1>
          <p className="dash-page-subtitle">Kelola soal per mapel, bab, level Bloom, dan tingkat kesulitan.</p>
        </div>
        <Link to="/dashboard/bank-soal/tambah" className="dash-btn dash-btn-primary">
          + Tambah soal
        </Link>
      </div>

      <div className="dash-card" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
        <input
          type="text"
          className="dash-input"
          placeholder="Cari teks soal..."
          value={filters.query}
          onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))}
        />

        <select
          className="dash-select"
          value={filters.mapelId}
          onChange={(e) => setFilters((f) => ({ ...f, mapelId: e.target.value, babId: '' }))}
        >
          <option value="">Semua mapel</option>
          {mapel.map((m) => (
            <option key={m.id} value={m.id}>
              {m.nama}
            </option>
          ))}
        </select>

        <select
          className="dash-select"
          value={filters.babId}
          onChange={(e) => setFilters((f) => ({ ...f, babId: e.target.value }))}
        >
          <option value="">Semua bab</option>
          {babFiltered.map((b) => (
            <option key={b.id} value={b.id}>
              {b.nama}
            </option>
          ))}
        </select>

        <select
          className="dash-select"
          value={filters.levelBloom}
          onChange={(e) => setFilters((f) => ({ ...f, levelBloom: e.target.value }))}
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
        >
          <option value="">Semua kesulitan</option>
          {KESULITAN_LIST.map((k) => (
            <option key={k} value={k}>
              {k}
            </option>
          ))}
        </select>
      </div>

      <div className="dash-card dash-table-wrap" style={{ padding: 0 }}>
        <table className="dash-table">
          <thead>
            <tr>
              <th>Pertanyaan</th>
              <th>Mapel / Bab</th>
              <th>Bloom</th>
              <th>Kesulitan</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {soalList.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', color: '#6b7280', padding: 24 }}>
                  Tidak ada soal yang cocok dengan filter.
                </td>
              </tr>
            ) : (
              soalList.map((soal) => (
                <tr key={soal.id}>
                  <td style={{ maxWidth: 300 }}>
                    <div style={{ fontWeight: 600, marginBottom: 4 }}>{soal.teks}</div>
                    <div style={{ fontSize: 11, color: '#6b7280' }}>
                      Kunci: <strong>{soal.kunci}</strong> · Durasi: {soal.durasi} dtk
                    </div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 500 }}>{getMapelName(soal.mapelId)}</div>
                    <div style={{ fontSize: 12, color: '#6b7280' }}>{getBabName(soal.babId)}</div>
                  </td>
                  <td>
                    <span className="dash-badge dash-badge-primary">{soal.levelBloom}</span>
                  </td>
                  <td>
                    <span
                      className={`dash-badge ${
                        soal.kesulitan === 'Sulit'
                          ? 'dash-badge-warning'
                          : soal.kesulitan === 'Mudah'
                          ? 'dash-badge-success'
                          : ''
                      }`}
                    >
                      {soal.kesulitan}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className={`dash-badge ${soal.sudahDireview ? 'dash-badge-success' : 'dash-badge-warning'}`}
                      style={{ border: 'none', cursor: 'pointer' }}
                      onClick={() => handleToggleReview(soal)}
                    >
                      {soal.sudahDireview ? 'Sudah direview' : 'Perlu review'}
                    </button>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <Link to={`/dashboard/bank-soal/edit/${soal.id}`} className="dash-btn dash-btn-secondary dash-btn-sm">
                        Edit
                      </Link>
                      <button
                        type="button"
                        className="dash-btn dash-btn-danger dash-btn-sm"
                        onClick={() => handleDelete(soal.id)}
                      >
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
