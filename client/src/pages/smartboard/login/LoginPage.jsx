// Pembuat: Audy. Halaman pairing smartboard dan login guru alternatif.
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import QrCodeBox from "../../../components/smartboard/QrCodeBox";
import {
  generatePairingCode,
  loginTeacherForSmartboard,
  pairWithCode,
} from "../../../services/smartboard/smartboardService";

export default function LoginPage() {
  const navigate = useNavigate();
  const [pairing, setPairing] = useState(() => generatePairingCode());
  const [code, setCode] = useState("");
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState("");

  const [showTeacherModal, setShowTeacherModal] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [teacherError, setTeacherError] = useState("");
  const [submittingTeacher, setSubmittingTeacher] = useState(false);

  useEffect(() => {
    if (pairing.expiresIn <= 0) {
      setPairing(generatePairingCode());
      return undefined;
    }
    const timer = window.setTimeout(() => {
      setPairing((current) => ({ ...current, expiresIn: current.expiresIn - 1 }));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [pairing.expiresIn]);

  function refreshPairingCode() {
    setPairing(generatePairingCode());
  }

  async function joinBoard(event) {
    event.preventDefault();
    setError("");
    setJoining(true);
    try {
      await pairWithCode(code);
      navigate("/smartboard/beranda");
    } catch (err) {
      setError(err.message || "Gagal menghubungkan smartboard.");
    } finally {
      setJoining(false);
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
            value={`ASALINK-PAIR:${pairing.code}`}
            label={`QR code pairing ${pairing.code}`}
          />
          <div>
            <span className="sb-eyebrow">Kode layar otomatis</span>
            <p style={{ margin: "6px 0 4px", fontSize: 28, fontWeight: 900, letterSpacing: "0.14em", color: "var(--purple-900)" }}>
              {pairing.code}
            </p>
            <p className="sb-subtitle" style={{ fontSize: 14 }}>
              Berlaku <strong>{pairing.expiresIn} detik</strong>
            </p>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button type="button" className="sb-button secondary sm" onClick={refreshPairingCode}>
              Perbarui Kode
            </button>
            <button type="button" className="sb-button sm" onClick={() => setCode(pairing.code)}>
              Gunakan Kode Ini
            </button>
          </div>
        </section>

        <section className="sb-card" style={{ padding: 30 }}>
          <span className="sb-eyebrow">Hubungkan layar</span>
          <h1 className="sb-title" style={{ fontSize: 34 }}>Masuk ke Arena</h1>
          <p className="sb-subtitle">Pindai QR dari dashboard guru atau masukkan kode ruang.</p>

          <form onSubmit={joinBoard} style={{ marginTop: 24 }}>
            <label htmlFor="pairing-code" style={{ fontWeight: 800 }}>Kode ruang</label>
            <div className="pairing-code" id="pairing-code" aria-hidden="true">
              {[0, 1, 2, 3, 4, 5].map((index) => (
                <span key={index}>{code[index] || ""}</span>
              ))}
            </div>
            <input
              className="sb-input"
              value={code}
              onChange={(event) =>
                setCode(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6))
              }
              placeholder="Contoh: AR264A"
              aria-label="Kode pairing"
              autoComplete="off"
            />
            {error && <p className="sb-alert" role="alert">{error}</p>}
            <button
              className="sb-button"
              type="submit"
              disabled={code.length < 6 || joining}
              style={{ width: "100%", marginTop: 12 }}
            >
              {joining ? "Menghubungkan..." : "Hubungkan Smartboard"}
            </button>
          </form>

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
        </section>
      </div>

      {showTeacherModal && (
        <div className="sb-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="teacher-login-title">
          <div className="sb-card sb-modal">
            <span className="sb-eyebrow">Akses Guru</span>
            <h2 id="teacher-login-title" style={{ margin: "6px 0 8px", color: "var(--purple-900)" }}>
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
