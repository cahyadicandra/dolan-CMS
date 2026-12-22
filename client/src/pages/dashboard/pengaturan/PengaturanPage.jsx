// Pemilik: Ardy. Halaman Pengaturan Profil Guru (docs/API.md §3.10).
// Sekolah dipilih dari daftar terdaftar; mapel yang diajar = mapel milik guru di Bank soal.
import { useEffect, useRef, useState } from 'react';
import usePwaInstall from '../../../hooks/usePwaInstall';
import { Link } from 'react-router-dom';
import { useAuth } from '../../../context/auth';
import { getReferensiMateri, listSekolah } from '../../../services/dashboard/dashboardService';
import { convertImageToWebp } from '../../../utils/imageWebp';

export default function PengaturanPage() {
  const { user, updateProfile, changePassword } = useAuth();
  const { bisaPasang, terpasang, pasang } = usePwaInstall();
  const fileInputRef = useRef(null);
  const [form, setForm] = useState({
    nama: user?.nama || '',
    sekolahId: user?.sekolah?.id ?? '',
    foto: user?.foto ?? null,
  });
  const [sekolah, setSekolah] = useState([]);
  const [mapel, setMapel] = useState([]);
  const [memuat, setMemuat] = useState(true);
  const [convertingFoto, setConvertingFoto] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [pwdForm, setPwdForm] = useState({
    passwordLama: '',
    passwordBaru: '',
    konfirmasi: '',
  });
  const [pwdSaving, setPwdSaving] = useState(false);
  const [pwdSaved, setPwdSaved] = useState(false);
  const [pwdError, setPwdError] = useState('');

  useEffect(() => {
    setForm({
      nama: user?.nama || '',
      sekolahId: user?.sekolah?.id ?? '',
      foto: user?.foto ?? null,
    });
  }, [user]);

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

  const inisial = (form.nama || user?.nama || 'GR')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  const handlePhotoSelect = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setConvertingFoto(true);
    setError('');
    setSaved(false);
    try {
      const webpUrl = await convertImageToWebp(file, { maxSize: 256, quality: 0.85 });
      setForm((f) => ({ ...f, foto: webpUrl }));
    } catch (err) {
      setError(err.message || 'Gagal memproses foto ke format WebP.');
    } finally {
      setConvertingFoto(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      await updateProfile({
        nama: form.nama.trim(),
        sekolahId: form.sekolahId === '' ? null : form.sekolahId,
        foto: form.foto ?? null,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      setError(err.message || 'Gagal menyimpan profil.');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPwdError('');
    setPwdSaved(false);
    if (pwdForm.passwordBaru.length < 8) {
      setPwdError('Kata sandi baru minimal 6 karakter.');
      return;
    }
    if (pwdForm.passwordBaru !== pwdForm.konfirmasi) {
      setPwdError('Konfirmasi kata sandi baru tidak cocok.');
      return;
    }
    setPwdSaving(true);
    try {
      await changePassword({
        passwordLama: pwdForm.passwordLama,
        passwordBaru: pwdForm.passwordBaru,
      });
      setPwdForm({ passwordLama: '', passwordBaru: '', konfirmasi: '' });
      setPwdSaved(true);
      setTimeout(() => setPwdSaved(false), 3000);
    } catch (err) {
      setPwdError(err.message || 'Gagal mengubah kata sandi.');
    } finally {
      setPwdSaving(false);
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
          <span className="dash-label">Foto profil</span>
          <div className="dash-profile-photo-row">
            <div className="dash-avatar dash-avatar-lg">
              {form.foto ? <img src={form.foto} alt={form.nama || 'Foto guru'} /> : inisial}
            </div>
            <div className="dash-profile-photo-actions">
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoSelect}
                  style={{ display: 'none' }}
                  aria-label="Pilih foto profil"
                />
                <button
                  type="button"
                  className="dash-btn dash-btn-secondary dash-btn-sm"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={convertingFoto}
                >
                  {convertingFoto ? 'Mengonversi ke WebP...' : form.foto ? 'Ganti foto' : 'Pilih foto'}
                </button>
                {form.foto && (
                  <button
                    type="button"
                    className="dash-btn dash-btn-ghost dash-btn-sm"
                    onClick={() => setForm((f) => ({ ...f, foto: null }))}
                    disabled={convertingFoto}
                  >
                    Hapus foto
                  </button>
                )}
              </div>
              <span className="dash-hint">
                Gambar PNG, JPG, atau WebP otomatis dikonversi menjadi WebP (256×256 px).
              </span>
            </div>
          </div>
        </div>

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
              Kelola di Bank soal
            </Link>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" className="dash-btn dash-btn-primary" disabled={saving || memuat || convertingFoto}>
            {saving ? 'Menyimpan...' : 'Simpan profil'}
          </button>
        </div>
      </form>

      <form onSubmit={handlePasswordSubmit} className="dash-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h2 style={{ margin: 0, fontSize: 16 }}>Keamanan akun</h2>

        {pwdError && <div className="dash-alert-error" role="alert">{pwdError}</div>}
        {pwdSaved && <div className="dash-alert-success" role="status">Kata sandi berhasil diubah.</div>}

        <div className="dash-field">
          <label className="dash-label" htmlFor="p-pass-lama">Kata sandi lama</label>
          <input
            id="p-pass-lama"
            type="password"
            className="dash-input"
            value={pwdForm.passwordLama}
            onChange={(e) => setPwdForm((f) => ({ ...f, passwordLama: e.target.value }))}
            autoComplete="current-password"
            required
          />
        </div>

        <div className="dash-field">
          <label className="dash-label" htmlFor="p-pass-baru">Kata sandi baru</label>
          <input
            id="p-pass-baru"
            type="password"
            className="dash-input"
            value={pwdForm.passwordBaru}
            onChange={(e) => setPwdForm((f) => ({ ...f, passwordBaru: e.target.value }))}
            autoComplete="new-password"
            minLength={6}
            placeholder="Minimal 6 karakter"
            required
          />
        </div>

        <div className="dash-field">
          <label className="dash-label" htmlFor="p-pass-konfirmasi">Konfirmasi kata sandi baru</label>
          <input
            id="p-pass-konfirmasi"
            type="password"
            className="dash-input"
            value={pwdForm.konfirmasi}
            onChange={(e) => setPwdForm((f) => ({ ...f, konfirmasi: e.target.value }))}
            autoComplete="new-password"
            minLength={6}
            placeholder="Ulangi kata sandi baru"
            required
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" className="dash-btn dash-btn-secondary" disabled={pwdSaving}>
            {pwdSaving ? 'Mengubah...' : 'Ubah kata sandi'}
          </button>
        </div>
      </form>

      <section className="dash-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
        <div>
          <h2 style={{ margin: '0 0 4px', fontSize: 16 }}>Aplikasi (PWA)</h2>
          <p className="dash-page-subtitle" style={{ margin: 0 }}>
            {terpasang
              ? 'DOLAN sudah terpasang di perangkat ini.'
              : bisaPasang
                ? 'Pasang DOLAN ke layar utama agar tampil penuh tanpa bilah alamat browser.'
                : 'Untuk memasang lewat Chrome/Edge, buka versi build (npm run preview) atau lewat HTTPS lalu pilih Install app di menu browser.'}
          </p>
        </div>
        {bisaPasang && (
          <button type="button" className="dash-btn dash-btn-primary" onClick={pasang}>
            Pasang aplikasi
          </button>
        )}
      </section>
    </div>
  );
}
