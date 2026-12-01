// Pemilik: Ardy. Halaman CRUD Kelas & Siswa.
import { useMemo, useState } from 'react';
import {
  createKelas,
  createSiswa,
  deleteKelas,
  deleteSiswa,
  listKelas,
  listSiswaByKelas,
  updateKelas,
  updateSiswa,
} from '../../../services/dashboard/dashboardService';

export default function KelasSiswaPage() {
  const [tick, setTick] = useState(0);
  const kelasList = useMemo(() => listKelas(), [tick]);
  const [selectedKelasId, setSelectedKelasId] = useState(() => kelasList[0]?.id || '');

  const activeKelasId = kelasList.some((k) => k.id === selectedKelasId)
    ? selectedKelasId
    : kelasList[0]?.id || '';

  const siswaList = useMemo(
    () => (activeKelasId ? listSiswaByKelas(activeKelasId) : []),
    [activeKelasId, tick]
  );

  // State form kelas
  const [kelasForm, setKelasForm] = useState({ id: null, nama: '', waliKelas: '' });
  // State form siswa
  const [siswaForm, setSiswaForm] = useState({ id: null, nama: '', nis: '' });

  const reload = () => setTick((t) => t + 1);

  const handleSaveKelas = (e) => {
    e.preventDefault();
    if (!kelasForm.nama.trim()) return;
    if (kelasForm.id) {
      updateKelas(kelasForm.id, { nama: kelasForm.nama.trim(), waliKelas: kelasForm.waliKelas.trim() });
    } else {
      const baru = createKelas({ nama: kelasForm.nama.trim(), waliKelas: kelasForm.waliKelas.trim() });
      setSelectedKelasId(baru.id);
    }
    setKelasForm({ id: null, nama: '', waliKelas: '' });
    reload();
  };

  const handleDeleteKelas = (id) => {
    if (!window.confirm('Hapus kelas beserta seluruh siswanya?')) return;
    deleteKelas(id);
    reload();
  };

  const handleSaveSiswa = (e) => {
    e.preventDefault();
    if (!activeKelasId || !siswaForm.nama.trim()) return;
    if (siswaForm.id) {
      updateSiswa(siswaForm.id, { nama: siswaForm.nama.trim(), nis: siswaForm.nis.trim() });
    } else {
      createSiswa({ kelasId: activeKelasId, nama: siswaForm.nama.trim(), nis: siswaForm.nis.trim() });
    }
    setSiswaForm({ id: null, nama: '', nis: '' });
    reload();
  };

  const handleDeleteSiswa = (id) => {
    if (!window.confirm('Hapus siswa ini?')) return;
    deleteSiswa(id);
    reload();
  };

  const activeKelas = kelasList.find((k) => k.id === activeKelasId);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="dash-page-header">
        <div>
          <h1 className="dash-page-title">Kelas & siswa</h1>
          <p className="dash-page-subtitle">Kelola daftar kelas dan data siswa peserta permainan.</p>
        </div>
      </div>

      <div className="dash-grid-2" style={{ alignItems: 'start' }}>
        {/* Kolom Kelas */}
        <section className="dash-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h2 style={{ margin: 0, fontSize: 16 }}>Daftar Kelas</h2>

          <form onSubmit={handleSaveKelas} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <input
              type="text"
              className="dash-input"
              placeholder="Nama kelas (misal: XI IPA 3)"
              value={kelasForm.nama}
              onChange={(e) => setKelasForm((f) => ({ ...f, nama: e.target.value }))}
              required
            />
            <input
              type="text"
              className="dash-input"
              placeholder="Wali kelas"
              value={kelasForm.waliKelas}
              onChange={(e) => setKelasForm((f) => ({ ...f, waliKelas: e.target.value }))}
            />
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="submit" className="dash-btn dash-btn-primary dash-btn-sm">
                {kelasForm.id ? 'Simpan kelas' : '+ Tambah kelas'}
              </button>
              {kelasForm.id && (
                <button
                  type="button"
                  className="dash-btn dash-btn-secondary dash-btn-sm"
                  onClick={() => setKelasForm({ id: null, nama: '', waliKelas: '' })}
                >
                  Batal
                </button>
              )}
            </div>
          </form>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {kelasList.map((k) => (
              <div
                key={k.id}
                onClick={() => setSelectedKelasId(k.id)}
                style={{
                  padding: 12,
                  borderRadius: 10,
                  border: `1.5px solid ${k.id === activeKelasId ? '#4f46e5' : '#e5e7eb'}`,
                  background: k.id === activeKelasId ? '#eef2ff' : '#fff',
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{k.nama}</div>
                  <div style={{ fontSize: 12, color: '#6b7280' }}>
                    {k.waliKelas || 'Belum ada wali'} · {k.jumlahSiswa} siswa
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6 }} onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    className="dash-btn dash-btn-secondary dash-btn-sm"
                    onClick={() => setKelasForm({ id: k.id, nama: k.nama, waliKelas: k.waliKelas || '' })}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="dash-btn dash-btn-danger dash-btn-sm"
                    onClick={() => handleDeleteKelas(k.id)}
                  >
                    Hapus
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Kolom Siswa */}
        <section className="dash-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h2 style={{ margin: 0, fontSize: 16 }}>
            Siswa {activeKelas ? `— ${activeKelas.nama}` : ''}
          </h2>

          <form onSubmit={handleSaveSiswa} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input
              type="text"
              className="dash-input"
              style={{ flex: '1 1 150px' }}
              placeholder="Nama siswa"
              value={siswaForm.nama}
              onChange={(e) => setSiswaForm((f) => ({ ...f, nama: e.target.value }))}
              required
              disabled={!activeKelasId}
            />
            <input
              type="text"
              className="dash-input"
              style={{ width: 120 }}
              placeholder="NIS"
              value={siswaForm.nis}
              onChange={(e) => setSiswaForm((f) => ({ ...f, nis: e.target.value }))}
              disabled={!activeKelasId}
            />
            <button type="submit" className="dash-btn dash-btn-primary dash-btn-sm" disabled={!activeKelasId}>
              {siswaForm.id ? 'Simpan' : '+ Tambah'}
            </button>
            {siswaForm.id && (
              <button
                type="button"
                className="dash-btn dash-btn-secondary dash-btn-sm"
                onClick={() => setSiswaForm({ id: null, nama: '', nis: '' })}
              >
                Batal
              </button>
            )}
          </form>

          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>NIS</th>
                  <th>Nama Siswa</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {siswaList.length === 0 ? (
                  <tr>
                    <td colSpan={3} style={{ textAlign: 'center', color: '#6b7280' }}>
                      Belum ada siswa di kelas ini.
                    </td>
                  </tr>
                ) : (
                  siswaList.map((s) => (
                    <tr key={s.id}>
                      <td>{s.nis || '-'}</td>
                      <td style={{ fontWeight: 600 }}>{s.nama}</td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            type="button"
                            className="dash-btn dash-btn-secondary dash-btn-sm"
                            onClick={() => setSiswaForm({ id: s.id, nama: s.nama, nis: s.nis || '' })}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="dash-btn dash-btn-danger dash-btn-sm"
                            onClick={() => handleDeleteSiswa(s.id)}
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
        </section>
      </div>
    </div>
  );
}
