// Pemilik: Ardy. Halaman login guru untuk mengakses Dashboard CMS.
import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/auth';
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

export default function LoginPage() {
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [lihatSandi, setLihatSandi] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Gagal masuk.');
    }
  };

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
          <h2 id="auth-title" className="auth-title">
            Masuk
          </h2>
          <p className="auth-subtitle">Lanjutkan ke bank soal dan sesi game kelasmu.</p>

          <form onSubmit={handleSubmit} className="auth-form">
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

            <button type="submit" className="auth-submit">
              Masuk ke arena
              <span aria-hidden="true">→</span>
            </button>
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
            <span className="auth-sb-arrow" aria-hidden="true">→</span>
          </Link>
        </section>
      </main>
    </div>
  );
}
