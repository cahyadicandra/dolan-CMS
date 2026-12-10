// Pembuat: Audy. Lobi sesi: siswa scan QR (aplikasi siswa) atau ketik kode ruang untuk gabung,
// lalu guru menekan Mulai. Alur: beranda -> lobi -> game.
// Tata letak selalu muat satu layar (tanpa scroll) di smartboard/laptop.
import { useEffect, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { useArenaPaths } from "../../../context/arena";
import QrCodeBox from "../../../components/smartboard/QrCodeBox";
import { MaskotAvatar } from "../../../games/shared/GameShared";
import { PILIHAN_DURASI } from "../../../utils/soal";
import { TIM } from "../../../utils/tim";
import {
  bagiTim,
  getLobbyData,
  MODE_DEMO,
  setSessionDuration,
  simulateStudentJoin,
  startSession,
  subscribeSmartboardData,
  TEMPLATE_ROUTES,
} from "../../../services/smartboard/smartboardService";

const TIM_SERVER = TIM.map((t) => ({ id: t.id, nama: t.nama, huruf: t.id }));

/** Kelompokkan pemain menurut `tim` dari server; tim tanpa anggota tidak ditampilkan. */
function timDariServer(players) {
  return TIM_SERVER.map((t) => ({ ...t, anggota: players.filter((p) => p.tim === t.id) })).filter((t) => t.anggota.length);
}

export default function LobiPage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const arena = useArenaPaths();
  const [lobi, setLobi] = useState(() => getLobbyData(sessionId));
  const [pesan, setPesan] = useState("");

  // Daftar siswa bertambah otomatis saat ada yang gabung (nanti: event socket `room:players`)
  useEffect(() => {
    setLobi(getLobbyData(sessionId));
    return subscribeSmartboardData(() => setLobi(getLobbyData(sessionId)));
  }, [sessionId]);

  if (lobi?.memuat) {
    return (
      <main className="lobi">
        <p className="sb-subtitle" style={{ margin: "auto" }}>Memuat lobi...</p>
      </main>
    );
  }

  if (!lobi || lobi.status === "selesai") {
    return <Navigate to={arena.beranda} replace />;
  }

  const { session, status, roomCode, qrValue, players, classSize, durasiSoal } = lobi;

  async function ubahDurasi(nilai) {
    try {
      await setSessionDuration(session.id, nilai === "" ? null : Number(nilai));
      setPesan("");
    } catch (err) {
      setPesan(err.message);
    }
  }
  const sudahBerjalan = status === "berjalan";

  function mulai() {
    startSession(session.id);
    const slug = TEMPLATE_ROUTES[session.template];
    navigate(slug ? arena.game(slug, session.id) : arena.host(session.id));
  }

  function simulasiGabung() {
    const siswa = simulateStudentJoin(session.id);
    setPesan(siswa ? "" : "Semua siswa di kelas ini sudah bergabung.");
  }

  return (
    <main className="lobi">
      <header className="lobi-head">
        <div className="lobi-head-text">
          <span className="sb-eyebrow">
            {session.subject}
            {session.customName ? ` · ${session.babTitle}` : ""} · {session.className} · {session.template}
          </span>
          <h1 className="lobi-title">{session.title}</h1>
          <p className="sb-subtitle">
            {session.questionsCount} soal · {durasiSoal ? `${durasiSoal} dtk/soal` : "durasi per soal"} ·{" "}
            {sudahBerjalan ? "Permainan sedang berjalan" : "Menunggu siswa bergabung"}
          </p>
        </div>
        <button type="button" className="sb-button secondary" onClick={() => navigate(arena.beranda)}>
          {arena.labelKembali}
        </button>
      </header>

      <div className="lobi-body">
        <section className="sb-card lobi-qr" aria-label="QR gabung sesi">
          <span className="sb-eyebrow">Scan untuk gabung</span>
          <div className="lobi-qr-box">
            <QrCodeBox value={qrValue} label={`QR gabung sesi, kode ruang ${roomCode}`} />
          </div>
          <p className="lobi-hint">
            Buka aplikasi <strong>DOLAN</strong> di HP, lalu scan QR ini atau ketik kode ruang:
          </p>
          <div className="pairing-code lobi-code" aria-label={`Kode ruang ${roomCode}`}>
            {roomCode.split("").map((angka, i) => (
              <span key={i}>{angka}</span>
            ))}
          </div>
        </section>

        <section className="sb-card lobi-players">
          <div className="lobi-count">
            <span className="sb-eyebrow">Siswa bergabung</span>
            <p>
              {players.length}
              <span> / {classSize}</span>
            </p>
          </div>

          <div className="lobi-list" role="status" aria-live="polite">
            {players.length === 0 ? (
              <p className="sb-subtitle">Belum ada siswa. Daftar ini bertambah otomatis saat siswa scan QR.</p>
            ) : session.template === "Rebut Sawah" ? (
              // permainan tim: tampilkan pembagian tim sungai
              // mode API: tim sudah ditentukan server saat siswa gabung (tim tetap kelas / otomatis)
              (MODE_DEMO ? bagiTim(players) : timDariServer(players)).map((t) => (
                <div key={t.id} className={`lobi-tim is-${t.huruf.toLowerCase()}`}>
                  <strong>{t.nama}</strong>
                  <span>{t.anggota.map((a) => a.nama).join(", ") || "belum ada anggota"}</span>
                </div>
              ))
            ) : (
              players.map((p) => (
                <span key={p.siswaId} className="lobi-chip">
                  <MaskotAvatar maskot={p.maskot} nama={p.nama} size="sm" />
                  {p.nama}
                </span>
              ))
            )}
          </div>

          {pesan && <p className="sb-alert info" style={{ margin: 0 }}>{pesan}</p>}

          <div className="lobi-durasi">
            <label htmlFor="lobi-durasi">Durasi per soal</label>
            {sudahBerjalan ? (
              <strong>{durasiSoal ? `${durasiSoal} detik` : "Ikuti tiap soal"}</strong>
            ) : (
              <select id="lobi-durasi" className="sb-input" value={durasiSoal ?? ""} onChange={(e) => ubahDurasi(e.target.value)}>
                {PILIHAN_DURASI.map((p) => (
                  <option key={p.label} value={p.value ?? ""}>
                    {p.label}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="lobi-actions">
            {import.meta.env.DEV && MODE_DEMO && !sudahBerjalan && (
              <button type="button" className="sb-button secondary" onClick={simulasiGabung}>
                Simulasikan siswa gabung (demo)
              </button>
            )}
            <button
              type="button"
              className="sb-button lobi-start"
              onClick={mulai}
              disabled={!sudahBerjalan && players.length === 0}
            >
              {sudahBerjalan ? "Lanjutkan Permainan" : "Mulai Permainan"}
            </button>
            {!sudahBerjalan && players.length === 0 && (
              <p className="lobi-note">Tombol aktif setelah minimal 1 siswa bergabung.</p>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
