// Pemilik: Ardy. Halaman Pengaturan Profil Guru (docs/API.md §3.10).
// Sekolah dipilih dari daftar terdaftar; mapel yang diajar = mapel milik guru di Bank soal.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../../context/auth';
import { getReferensiMateri, listSekolah } from '../../../services/dashboard/dashboardService';

export default function PengaturanPage() {
  const { user, updateProfile } = useAuth();
  const [form, setForm] = useState({
    nama: user?.nama || '',
    sekolahId: user?.sekolah?.id ?? '',
  });
  const [sekolah, setSekolah] = useState([]);
  const [mapel, setMapel] = useState([]);
  const [memuat, setMemuat] = useState(true);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let aktif = true;
    Promise.all([listSekolah(), getReferensiMateri()])
      .then(([daftarSekolah, ref]) => {
        if (!aktif) return;
        setSekolah(daftarSekolah || []);
        setMapel(ref?.mapel || []);
      })
      .catch((err) => {
        if (aktif) setError(err.message || 'Gagal memuat data profil.');
      })
      .finally(() => {
        if (aktif) setMemuat(false);
      });
    return () => {
      aktif = false;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      await updateProfile({ nama: form.nama.trim(), sekolahId: form.sekolahId === '' ? null : form.sekolahId });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      setError(err.message || 'Gagal menyimpan profil.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 640 }}>
      <div className="dash-page-header">
        <div>
          <h1 className="dash-page-title">Pengaturan</h1>
          <p className="dash-page-subtitle">Kelola profil guru dan preferensi akun dashboard.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="dash-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h2 style={{ margin: 0, fontSize: 16 }}>Profil guru</h2>

        {error && <div className="dash-alert-error" role="alert">{error}</div>}
        {saved && <div className="dash-alert-success" role="status">Profil guru berhasil diperbarui.</div>}

        <div className="dash-field">
          <label className="dash-label" htmlFor="p-nama">Nama lengkap</label>
          <input
            id="p-nama"
            type="text"
            className="dash-input"
            value={form.nama}
            onChange={(e) => setForm((f) => ({ ...f, nama: e.target.value }))}
            minLength={3}
            required
          />
        </div>

        <div className="dash-field">
          <label className="dash-label" htmlFor="p-email">Email</label>
          <input id="p-email" type="email" className="dash-input" value={user?.email || ''} readOnly disabled />
          <span className="dash-hint">Email dipakai untuk masuk dan tidak bisa diubah di sini.</span>
        </div>

        <div className="dash-field">
          <label className="dash-label" htmlFor="p-sekolah">Sekolah</label>
          <select
            id="p-sekolah"
            className="dash-select"
            value={form.sekolahId}
            onChange={(e) => setForm((f) => ({ ...f, sekolahId: e.target.value }))}
            disabled={memuat}
          >
            <option value="">{memuat ? 'Memuat daftar sekolah...' : 'Belum memilih sekolah'}</option>
            {sekolah.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nama}
              </option>
            ))}
          </select>
          <span className="dash-hint">Nama sekolah ikut tampil pada kelas Anda di aplikasi siswa.</span>
        </div>

        <div className="dash-field">
          <span className="dash-label">Mata pelajaran yang diajar</span>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
            {memuat ? (
              <span className="dash-hint">Memuat...</span>
            ) : mapel.length ? (
              mapel.map((m) => (
                <span key={m.id} className="dash-badge dash-badge-primary">
                  {m.nama}
                </span>
              ))
            ) : (
              <span className="dash-hint">Belum ada mapel.</span>
            )}
            <Link to="/dashboard/bank-soal" style={{ fontSize: 12, fontWeight: 700, marginLeft: 4 }}>
              Kelola di Bank soal →
            </Link>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" className="dash-btn dash-btn-primary" disabled={saving || memuat}>
            {saving ? 'Menyimpan...' : 'Simpan profil'}
          </button>
        </div>
      </form>
    </div>
  );
}
