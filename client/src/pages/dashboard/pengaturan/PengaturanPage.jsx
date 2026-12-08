// Pemilik: Ardy. Halaman Pengaturan Profil Guru.
import { useState } from 'react';
import { useAuth } from '../../../context/auth';

export default function PengaturanPage() {
  const { user, updateProfile } = useAuth();
  const [form, setForm] = useState({
    nama: user?.nama || '',
    email: user?.email || '',
    mapelUtama: user?.mapelUtama || '',
    sekolah: user?.sekolah || '',
  });
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await updateProfile(form);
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
        <h2 style={{ margin: 0, fontSize: 16 }}>Profil Guru</h2>

        {error && <div className="dash-alert-error" role="alert">{error}</div>}
        {saved && <div className="dash-alert-success">Profil guru berhasil diperbarui.</div>}

        <div className="dash-field">
          <label className="dash-label">Nama lengkap</label>
          <input
            type="text"
            className="dash-input"
            value={form.nama}
            onChange={(e) => setForm((f) => ({ ...f, nama: e.target.value }))}
            required
          />
        </div>

        <div className="dash-field">
          <label className="dash-label">Email</label>
          <input
            type="email"
            className="dash-input"
            value={form.email}
            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            required
          />
        </div>

        <div className="dash-field">
          <label className="dash-label">Mata pelajaran utama</label>
          <input
            type="text"
            className="dash-input"
            value={form.mapelUtama}
            onChange={(e) => setForm((f) => ({ ...f, mapelUtama: e.target.value }))}
          />
        </div>

        <div className="dash-field">
          <label className="dash-label">Nama sekolah</label>
          <input
            type="text"
            className="dash-input"
            value={form.sekolah}
            onChange={(e) => setForm((f) => ({ ...f, sekolah: e.target.value }))}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" className="dash-btn dash-btn-primary" disabled={saving}>
            {saving ? 'Menyimpan...' : 'Simpan profil'}
          </button>
        </div>
      </form>
    </div>
  );
}
