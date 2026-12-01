// Pemilik: Ardy. Halaman login guru untuk mengakses Dashboard CMS.
import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function LoginPage() {
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('ardy@asalink.sch.id');
  const [password, setPassword] = useState('guru123');
  const [error, setError] = useState('');

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Gagal masuk.');
    }
  };

  return (
    <div className="dash-auth-page">
      <div className="dash-auth-card">
        <div className="dash-brand" style={{ padding: '0 0 18px' }}>
          <div className="dash-brand-badge">A</div>
          <div>
            <div className="dash-brand-title">ASALink Arena</div>
            <div className="dash-brand-sub">Masuk Dashboard Guru</div>
          </div>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {error && <div className="dash-alert-error">{error}</div>}

          <div className="dash-field">
            <label className="dash-label" htmlFor="login-email">
              Email Guru
            </label>
            <input
              id="login-email"
              type="email"
              className="dash-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@sekolah.sch.id"
              required
            />
          </div>

          <div className="dash-field">
            <label className="dash-label" htmlFor="login-password">
              Kata Sandi
            </label>
            <input
              id="login-password"
              type="password"
              className="dash-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>

          <button type="submit" className="dash-btn dash-btn-primary" style={{ marginTop: 4 }}>
            Masuk ke Dashboard
          </button>
        </form>

        <p style={{ margin: '14px 0 0', fontSize: 12, color: '#6b7280', textAlign: 'center' }}>
          Mode pengembangan (Minggu 1): gunakan kredensial dummy di atas untuk masuk.
        </p>
      </div>
    </div>
  );
}
