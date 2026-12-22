// Pemilik: Ardy. Halaman login & daftar akun guru untuk mengakses Dashboard CMS.
import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/auth';
import { listSekolah } from '../../services/dashboard/dashboardService';
import usePwaInstall from '../../hooks/usePwaInstall';
import './login.css';

// Papan latar ala Territory Grid ("Rebut Sawah"): 9 kolom x 7 baris.
// Huruf = petak milik tim A/B/C/D, '.' = petak kosong, '*' = lumbung padi.
const PAPAN = [
  'A A . B B . . C .',
  'A . . . B . C C .',
  '. . D . . . . C D',
  'B . D D * A . . D',
  'B B . . . A A . .',
  '. C . A . . . B B',
  'C C . A A . D . B',
].map((baris) => baris.split(' '));

// Pola di atas diulang jadi 14 x 10 petak supaya menutup layar lebar; lumbung cukup satu.
const KOLOM = 14;
const BARIS = 10;
const PETAK = Array.from({ length: KOLOM * BARIS }, (_, i) => {
  const r = Math.floor(i / KOLOM);
  const c = i % KOLOM;
  const petak = PAPAN[r % PAPAN.length][c % PAPAN[0].length];
  return petak === '*' && !(r === 3 && c === 4) ? '.' : petak;
});

function PapanLatar() {
  return (
    <div className="auth-board" aria-hidden="true">
      {PETAK.map((petak, i) => (
        <span key={i} className={`auth-tile ${petak === '.' ? 'is-empty' : petak === '*' ? 'is-barn' : `is-${petak}`}`}>
          {petak !== '.' && petak !== '*' ? petak : ''}
        </span>
      ))}
    </div>
  );
}

function IkonMata({ terbuka }) {
  return terbuka ? (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M10.6 5.1A10.8 10.8 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.2M6.6 6.6A17.4 17.4 0 0 0 2 12s3.5 7 10 7a10 10 0 0 0 5.4-1.6" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
      <path d="M2 2l20 20" />
    </svg>
  );
}

const REGISTER_STEPS = [
  { id: 1, label: 'Data diri' },
  { id: 2, label: 'Sekolah' },
  { id: 3, label: 'Kata sandi' },
];

export default function LoginPage() {
  const { isAuthenticated, login, register } = useAuth();
  const navigate = useNavigate();
  const { bisaPasang, pasang } = usePwaInstall();
  const [mode, setMode] = useState('login'); // login | register
  const [regStep, setRegStep] = useState(1);
  const [nama, setNama] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [sekolahList, setSekolahList] = useState([]);
  const [sekolahId, setSekolahId] = useState('');
  const [namaSekolah, setNamaSekolah] = useState('');
  const [lihatSandi, setLihatSandi] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  useEffect(() => {
    let aktif = true;
    listSekolah()
      .then((daftar) => {
        if (!aktif) return;
        const list = daftar || [];
        setSekolahList(list);
        if (list.length > 0) setSekolahId(String(list[0].id));
        else setSekolahId('__baru__');
      })
      .catch(() => {
        if (aktif) setSekolahId('__baru__');
      });
    return () => {
      aktif = false;
    };
  }, []);

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const gantiMode = (nextMode) => {
    setMode(nextMode);
    setRegStep(1);
    setError('');
    setInfo('');
  };

  const isRegister = mode === 'register';
  const showSekolahBaru = isRegister && (sekolahId === '__baru__' || sekolahList.length === 0);
  const selectedSekolahLabel = showSekolahBaru
    ? namaSekolah.trim()
    : sekolahList.find((s) => String(s.id) === String(sekolahId))?.nama || '';

  const validasiStep = (step) => {
    if (step === 1) {
      if (nama.trim().length < 3) {
        return 'Nama lengkap minimal 3 karakter.';
      }
      const emailTrim = email.trim();
      if (!emailTrim || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrim)) {
        return 'Masukkan alamat email yang valid.';
      }
    }
    if (step === 2) {
      if (showSekolahBaru) {
        if (namaSekolah.trim().length < 3) {
          return 'Nama sekolah baru minimal 3 karakter.';
        }
      } else if (!sekolahId) {
        return 'Pilih sekolah terlebih dahulu.';
      }
    }
    if (step === 3) {
      if (password.length < 6) {
        return 'Kata sandi minimal 6 karakter.';
      }
    }
    return '';
  };

  const handleNextStep = () => {
    const pesan = validasiStep(regStep);
    if (pesan) {
      setError(pesan);
      return;
    }
    setError('');
    setInfo('');
    setRegStep((prev) => Math.min(prev + 1, REGISTER_STEPS.length));
  };

  const handlePrevStep = () => {
    setError('');
    setInfo('');
    setRegStep((prev) => Math.max(prev - 1, 1));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');

    if (mode === 'register' && regStep < REGISTER_STEPS.length) {
      handleNextStep();
      return;
    }

    if (mode === 'register') {
      const pesan = validasiStep(3);
      if (pesan) {
        setError(pesan);
        return;
      }
    }

    setSubmitting(true);
    try {
      if (mode === 'register') {
        const pakaiSekolahBaru = sekolahId === '__baru__' || sekolahList.length === 0;
        await register({
          nama: nama.trim(),
          email: email.trim(),
          password,
          ...(pakaiSekolahBaru ? { namaSekolah: namaSekolah.trim() } : { sekolahId }),
        });
      } else {
        await login(email, password);
      }
      navigate('/dashboard');
    } catch (err) {
      const msg = err.message || (mode === 'register' ? 'Gagal mendaftar.' : 'Gagal masuk.');
      if (mode === 'register') {
        const lower = msg.toLowerCase();
        if (lower.includes('email') || lower.includes('nama lengkap') || (lower.includes('nama') && !lower.includes('sekolah'))) {
          setRegStep(1);
        } else if (lower.includes('sekolah')) {
          setRegStep(2);
        }
      }
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const currentStepMeta = REGISTER_STEPS[regStep - 1];

  return (
    <div className="auth-page">
      <PapanLatar />
      <div className="auth-vignette" aria-hidden="true" />

      <main className="auth-layout">
        <section className="auth-brand">
          <p className="auth-eyebrow">Dashboard guru</p>
          <h1 className="auth-wordmark">
            dolan<span>.</span>
          </h1>
          <p className="auth-tagline">
            Bab jadi permainan.
            <br />
            Kelas jadi arena.
          </p>
        </section>

        <section className="auth-glass" aria-labelledby="auth-title">
          <div className="auth-mode-tabs" role="tablist" aria-label="Pilih masuk atau daftar akun">
            <button
              type="button"
              role="tab"
              aria-selected={!isRegister}
              className={`auth-mode-tab ${!isRegister ? 'is-active' : ''}`}
              onClick={() => gantiMode('login')}
            >
              Masuk
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isRegister}
              className={`auth-mode-tab ${isRegister ? 'is-active' : ''}`}
              onClick={() => gantiMode('register')}
            >
              Daftar akun
            </button>
          </div>

          <h2 id="auth-title" className="auth-title">
            {isRegister ? 'Daftar guru' : 'Masuk'}
          </h2>
          <p className="auth-subtitle">
            {isRegister
              ? 'Buat akun baru untuk sekolah dan kelasmu sendiri.'
              : 'Lanjutkan ke bank soal dan sesi game kelasmu.'}
          </p>

          <form onSubmit={handleSubmit} className="auth-form" noValidate={isRegister}>
            {isRegister && (
              <div className="auth-stepper" aria-label={`Langkah ${regStep} dari ${REGISTER_STEPS.length}: ${currentStepMeta.label}`}>
                <div className="auth-stepper-meta">
                  <span>
                    Langkah <strong>{regStep}</strong> dari {REGISTER_STEPS.length}
                  </span>
                  <strong>{currentStepMeta.label}</strong>
                </div>
                <div className="auth-stepper-bars" aria-hidden="true">
                  {REGISTER_STEPS.map((step) => (
                    <span
                      key={step.id}
                      className={`auth-stepper-bar ${step.id < regStep ? 'is-done' : step.id === regStep ? 'is-active' : ''}`}
                    />
                  ))}
                </div>
              </div>
            )}

            {error && (
              <div className="auth-msg is-error" role="alert">
                {error}
              </div>
            )}
            {info && (
              <div className="auth-msg" role="status">
                {info}
              </div>
            )}

            {!isRegister && (
              <>
                <div className="auth-field">
                  <label htmlFor="login-email">Email</label>
                  <input
                    id="login-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@sekolah.sch.id"
                    autoComplete="email"
                    required
                  />
                </div>

                <div className="auth-field">
                  <div className="auth-field-head">
                    <label htmlFor="login-password">Kata sandi</label>
                    <button
                      type="button"
                      className="auth-link"
                      onClick={() => {
                        setError('');
                        setInfo('Reset kata sandi belum tersedia. Hubungi admin sekolah.');
                      }}
                    >
                      Lupa?
                    </button>
                  </div>
                  <div className="auth-password">
                    <input
                      id="login-password"
                      type={lihatSandi ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      autoComplete="current-password"
                      required
                    />
                    <button
                      type="button"
                      className="auth-eye"
                      onClick={() => setLihatSandi((v) => !v)}
                      aria-label={lihatSandi ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    >
                      <IkonMata terbuka={lihatSandi} />
                    </button>
                  </div>
                </div>

                <button type="submit" className="auth-submit" disabled={submitting}>
                  {submitting ? 'Memproses...' : 'Masuk ke arena'}
                </button>
              </>
            )}

            {isRegister && regStep === 1 && (
              <div key="step-1" className="auth-step-panel">
                <div className="auth-field">
                  <label htmlFor="reg-nama">Nama lengkap</label>
                  <input
                    id="reg-nama"
                    type="text"
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                    placeholder="Contoh: Siti Rahma, S.Pd."
                    minLength={3}
                    autoComplete="name"
                    autoFocus
                    required
                  />
                </div>

                <div className="auth-field">
                  <label htmlFor="login-email">Email</label>
                  <input
                    id="login-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@sekolah.sch.id"
                    autoComplete="email"
                    required
                  />
                </div>

                <div className="auth-actions">
                  <button type="submit" className="auth-submit">
                    Lanjut
                  </button>
                </div>
              </div>
            )}

            {isRegister && regStep === 2 && (
              <div key="step-2" className="auth-step-panel">
                <div className="auth-field">
                  <label htmlFor="reg-sekolah">Sekolah</label>
                  <select
                    id="reg-sekolah"
                    value={sekolahId}
                    onChange={(e) => setSekolahId(e.target.value)}
                    autoFocus
                  >
                    {sekolahList.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nama}
                      </option>
                    ))}
                    <option value="__baru__">Sekolah lain (tulis nama sekolah)</option>
                  </select>
                </div>

                {showSekolahBaru && (
                  <div className="auth-field">
                    <label htmlFor="reg-sekolah-baru">Nama sekolah baru</label>
                    <input
                      id="reg-sekolah-baru"
                      type="text"
                      value={namaSekolah}
                      onChange={(e) => setNamaSekolah(e.target.value)}
                      placeholder="Contoh: SMA Negeri 5 Bandung"
                      minLength={3}
                      required
                    />
                  </div>
                )}

                <div className="auth-actions">
                  <button type="button" className="auth-back" onClick={handlePrevStep}>
                    Kembali
                  </button>
                  <button type="submit" className="auth-submit">
                    Lanjut
                  </button>
                </div>
              </div>
            )}

            {isRegister && regStep === 3 && (
              <div key="step-3" className="auth-step-panel">
                <div className="auth-reg-summary">
                  Mendaftar sebagai <strong>{nama.trim()}</strong> ({email.trim()})
                  {selectedSekolahLabel ? (
                    <>
                      {' '}di <strong>{selectedSekolahLabel}</strong>
                    </>
                  ) : null}
                </div>

                <div className="auth-field">
                  <label htmlFor="login-password">Kata sandi</label>
                  <div className="auth-password">
                    <input
                      id="login-password"
                      type={lihatSandi ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimal 6 karakter"
                      minLength={6}
                      autoComplete="new-password"
                      autoFocus
                      required
                    />
                    <button
                      type="button"
                      className="auth-eye"
                      onClick={() => setLihatSandi((v) => !v)}
                      aria-label={lihatSandi ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    >
                      <IkonMata terbuka={lihatSandi} />
                    </button>
                  </div>
                </div>

                <div className="auth-actions">
                  <button
                    type="button"
                    className="auth-back"
                    onClick={handlePrevStep}
                    disabled={submitting}
                  >
                    Kembali
                  </button>
                  <button type="submit" className="auth-submit" disabled={submitting}>
                    {submitting ? 'Memproses...' : 'Buat akun guru'}
                  </button>
                </div>
              </div>
            )}
          </form>

          <div className="auth-divider">
            <span>atau</span>
          </div>

          {/* Untuk layar kelas (smartboard / proyektor): tidak perlu kata sandi, cukup pairing */}
          <Link to="/smartboard/login" className="auth-sb-link">
            <span className="auth-sb-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="4" width="20" height="13" rx="2" />
                <path d="M8 21h8M12 17v4" />
              </svg>
            </span>
            <span className="auth-sb-text">
              <strong>Buka tampilan smartboard</strong>
              <small>Untuk layar kelas. Tanpa kata sandi, cukup hubungkan dengan kode.</small>
            </span>
          </Link>

          {bisaPasang && (
            <button type="button" className="auth-install-btn" onClick={pasang}>
              Pasang aplikasi DOLAN
            </button>
          )}
        </section>
      </main>
    </div>
  );
}
