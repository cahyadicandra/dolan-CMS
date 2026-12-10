// Pembuat: Audy. Halaman pairing smartboard dan login guru alternatif.
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import QrCodeBox from "../../../components/smartboard/QrCodeBox";
import {
  loginTeacherForSmartboard,
  MODE_DEMO,
  requestPairing,
  simulateTeacherConnect,
  waitForPairing,
} from "../../../services/smartboard/smartboardService";

function sisaDetik(expiresAt) {
  if (!expiresAt) return 0;
  return Math.max(0, Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 1000));
}

// kode diminta ke server (async); sebelum datang tampil kosong
const PAIRING_KOSONG = { pairingId: null, kode: "", expiresAt: null };

// Alur pairing (docs/API.md §3.3): smartboard menampilkan kode dari server,
// guru memasukkan kode itu di dashboard, lalu smartboard otomatis masuk.
export default function LoginPage() {
  const navigate = useNavigate();
  const [pairing, setPairing] = useState(PAIRING_KOSONG);
  const [expiresIn, setExpiresIn] = useState(0);
  const [error, setError] = useState("");

  const [showTeacherModal, setShowTeacherModal] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [teacherError, setTeacherError] = useState("");
  const [submittingTeacher, setSubmittingTeacher] = useState(false);

  // Minta kode pertama saat halaman dibuka
  useEffect(() => {
    refreshPairingCode(false);
  }, []);

  // Hitung mundur masa berlaku kode, minta kode baru saat habis
  useEffect(() => {
    if (!pairing.expiresAt) return undefined;
    const timer = window.setInterval(() => {
      const sisa = sisaDetik(pairing.expiresAt);
      setExpiresIn(sisa);
      if (sisa <= 0) refreshPairingCode();
    }, 1000);
    return () => window.clearInterval(timer);
  }, [pairing.expiresAt]);

  // Tunggu guru memasukkan kode di dashboard
  useEffect(() => {
    if (!pairing.pairingId) return undefined;
    return waitForPairing(pairing.pairingId, () => navigate("/smartboard/beranda"));
  }, [pairing.pairingId, navigate]);

  async function refreshPairingCode(baru = true) {
    try {
      const hasil = await requestPairing({ baru });
      setPairing(hasil);
      setExpiresIn(sisaDetik(hasil.expiresAt));
      setError("");
    } catch (err) {
      setError(err.message || "Gagal meminta kode pairing. Pastikan server menyala.");
    }
  }

  function simulasikanGuru() {
    try {
      simulateTeacherConnect(pairing.kode);
    } catch (err) {
      setError(err.message || "Gagal menghubungkan smartboard.");
    }
  }

  async function submitTeacherLogin(event) {
    event.preventDefault();
    setTeacherError("");
    setSubmittingTeacher(true);
    try {
      await loginTeacherForSmartboard({ email, password });
      setShowTeacherModal(false);
      navigate("/smartboard/beranda");
    } catch (err) {
      setTeacherError(err.message || "Login guru gagal.");
    } finally {
      setSubmittingTeacher(false);
    }
  }

  return (
    <main className="sb-page">
      <div className="pairing-grid">
        <section className="sb-card qr-card" aria-label="QR code smartboard">
          <QrCodeBox
            value={`DOLAN-PAIR:${pairing.kode}`}
            label={`QR code pairing ${pairing.kode}`}
          />
          <div>
            <span className="sb-eyebrow">Kode layar otomatis</span>
            <p style={{ margin: "6px 0 4px", fontSize: 28, fontWeight: 900, letterSpacing: "0.14em", color: "var(--sb-text)" }}>
              {pairing.kode}
            </p>
            <p className="sb-subtitle" style={{ fontSize: 14 }}>
              Berlaku <strong>{expiresIn} detik</strong>
            </p>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button type="button" className="sb-button secondary sm" onClick={refreshPairingCode}>
              Perbarui Kode
            </button>
          </div>
        </section>

        <section className="sb-card" style={{ padding: 30 }}>
          <span className="sb-eyebrow">Hubungkan layar</span>
          <h1 className="sb-title" style={{ fontSize: 34 }}>Masuk ke Arena</h1>
          <p className="sb-subtitle">
            Buka dashboard guru, pilih <strong>Sesi game</strong>, lalu masukkan kode ini di bagian
            Koneksi Smartboard.
          </p>

          <div style={{ marginTop: 24 }}>
            <span style={{ fontWeight: 800 }}>Kode pairing</span>
            <div className="pairing-code" aria-label={`Kode pairing ${pairing.kode}`}>
              {[0, 1, 2, 3, 4, 5].map((index) => (
                <span key={index}>{pairing.kode[index] || ""}</span>
              ))}
            </div>
            <p className="sb-subtitle" role="status" style={{ fontSize: 14, marginTop: 12 }}>
              Menunggu guru menghubungkan dari dashboard…
            </p>
            {error && <p className="sb-alert" role="alert">{error}</p>}
            {import.meta.env.DEV && MODE_DEMO && (
              <button
                className="sb-button"
                type="button"
                onClick={simulasikanGuru}
                style={{ width: "100%", marginTop: 12 }}
              >
                Simulasikan guru menghubungkan (demo)
              </button>
            )}
          </div>

          <button
            className="sb-button secondary"
            type="button"
            onClick={() => {
              setTeacherError("");
              setShowTeacherModal(true);
            }}
            style={{ width: "100%", marginTop: 10 }}
          >
            Masuk dengan akun guru
          </button>

          <p className="sb-subtitle" style={{ marginTop: 18, fontSize: 14, textAlign: "center" }}>
            Bukan layar kelas?{" "}
            <Link to="/dashboard/login" style={{ color: "var(--sb-accent)", fontWeight: 700 }}>
              Buka dashboard guru →
            </Link>
          </p>
        </section>
      </div>

      {showTeacherModal && (
        <div className="sb-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="teacher-login-title">
          <div className="sb-card sb-modal">
            <span className="sb-eyebrow">Akses Guru</span>
            <h2 id="teacher-login-title" style={{ margin: "6px 0 8px", color: "var(--sb-text)" }}>
              Masuk dengan Akun Guru
            </h2>
            <p className="sb-subtitle" style={{ fontSize: 14 }}>
              Masuk tanpa kode pairing menggunakan akun guru terdaftar.
            </p>
            <form onSubmit={submitTeacherLogin} style={{ marginTop: 18, display: "grid", gap: 12 }}>
              <input
                className="sb-input"
                type="email"
                placeholder="guru@sekolah.sch.id"
                aria-label="Email guru"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
              <input
                className="sb-input"
                type="password"
                placeholder="Kata sandi (minimal 6 karakter)"
                aria-label="Kata sandi"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
              {teacherError && <p className="sb-alert" style={{ marginTop: 0 }} role="alert">{teacherError}</p>}
              <div style={{ display: "flex", gap: 10, marginTop: 6 }}>
                <button
                  type="button"
                  className="sb-button secondary"
                  style={{ flex: 1 }}
                  onClick={() => setShowTeacherModal(false)}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="sb-button"
                  style={{ flex: 1 }}
                  disabled={submittingTeacher}
                >
                  {submittingTeacher ? "Memproses..." : "Masuk"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
