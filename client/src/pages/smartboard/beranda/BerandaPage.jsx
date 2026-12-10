// Pembuat: Audy. Daftar sesi siap dimainkan, kelas aktif, dan riwayat untuk smartboard.
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  getSmartboardConnection,
  getSmartboardDashboardData,
  setSmartboardConnection,
  subscribeSmartboardData,
  waitForSesiTampil,
} from "../../../services/smartboard/smartboardService";

export default function BerandaPage() {
  const navigate = useNavigate();
  const [dashboard, setDashboard] = useState(() => getSmartboardDashboardData());

  // Data ikut berubah saat guru membuat/mengubah sesi di dashboard
  useEffect(() => subscribeSmartboardData(() => setDashboard(getSmartboardDashboardData())), []);

  // Guru menekan "Tampilkan di smartboard" -> langsung buka lobi sesi itu
  useEffect(() => waitForSesiTampil((sesiId) => navigate(`/smartboard/lobi/${sesiId}`)), [navigate]);
  const [selectedClass, setSelectedClass] = useState("Semua");
  const [activeTab, setActiveTab] = useState("ready");
  const [activeClass, setActiveClass] = useState(dashboard.activeClass);

  function handleSelectClass(className) {
    setSelectedClass(className);
    if (className !== "Semua") {
      setActiveClass(className);
      const current = getSmartboardConnection() || { connected: true, mode: "pairing" };
      setSmartboardConnection({ ...current, connected: true, className });
    }
  }

  // Semua sesi lewat lobi dulu supaya siswa bisa scan QR sebelum game dimulai
  function openSession(session) {
    navigate(`/smartboard/lobi/${session.id}`);
  }

  const visibleSessions = (
    activeTab === "ready" ? dashboard.readySessions : dashboard.historySessions
  ).filter((session) => selectedClass === "Semua" || session.className === selectedClass);

  return (
    <main className="sb-page">
      <div className="sb-toolbar">
        <div>
          <span className="sb-eyebrow">Kelas Aktif · {activeClass === "-" ? dashboard.activeClass : activeClass}</span>
          <h1 className="sb-title">
            {activeTab === "ready" ? "Pilih Sesi Game" : "Riwayat Sesi Smartboard"}
          </h1>
          <p className="sb-subtitle">
            {activeTab === "ready"
              ? "Sesi yang sudah disiapkan guru untuk layar smartboard."
              : "Ringkasan sesi yang telah dimainkan di kelas."}
          </p>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          <button
            type="button"
            className={`sb-tab${activeTab === "ready" ? " active" : ""}`}
            onClick={() => setActiveTab("ready")}
          >
            Siap Dimainkan ({dashboard.readySessions.length})
          </button>
          <button
            type="button"
            className={`sb-tab${activeTab === "history" ? " active" : ""}`}
            onClick={() => setActiveTab("history")}
          >
            Riwayat Sesi ({dashboard.historySessions.length})
          </button>
        </div>
      </div>

      <div className="sb-tabs" role="group" aria-label="Filter kelas">
        <button
          type="button"
          className={`sb-tab${selectedClass === "Semua" ? " active" : ""}`}
          onClick={() => handleSelectClass("Semua")}
        >
          Semua Kelas
        </button>
        {dashboard.classes.map((cls) => (
          <button
            key={cls.id}
            type="button"
            className={`sb-tab${selectedClass === cls.name ? " active" : ""}`}
            onClick={() => handleSelectClass(cls.name)}
          >
            {cls.name} ({cls.students} siswa)
          </button>
        ))}
      </div>

      {visibleSessions.length === 0 ? (
        <section className="sb-card" style={{ padding: 28, marginTop: 24, textAlign: "center" }}>
          <p className="sb-subtitle">
            {activeTab === "ready"
              ? "Belum ada sesi siap. Buat sesi dari dashboard guru (menu Sesi game), lalu tekan Tampilkan di smartboard."
              : "Belum ada sesi yang selesai dimainkan."}
          </p>
        </section>
      ) : (
        <div className="session-grid">
          {visibleSessions.map((session) => {
            const tagClass =
              session.status === "Selesai"
                ? "session-tag done"
                : session.status === "Aktif"
                ? "session-tag active"
                : "session-tag";

            return (
              <article className="sb-card session-card" key={session.id}>
                <div className="session-card-head">
                  <div>
                    <span className="sb-eyebrow">
                      {session.customName ? `${session.subject} · ${session.babTitle}` : session.subject}
                    </span>
                    <h2 style={{ margin: "8px 0 4px", color: "var(--sb-text)" }}>{session.title}</h2>
                  </div>
                  <span className={tagClass}>{session.status}</span>
                </div>

                <p className="session-meta">
                  {session.className} · {session.template} · {session.questionsCount} soal
                </p>

                {session.status === "Selesai" ? (
                  <p className="session-meta" style={{ marginTop: -8 }}>
                    {session.playedAt} · Pemenang: <strong>{session.winner}</strong> ({session.topScore})
                  </p>
                ) : null}

                {session.status !== "Selesai" && (
                  <div className="session-actions">
                    <button className="sb-button" type="button" onClick={() => openSession(session)}>
                      {session.status === "Aktif" ? "Lanjutkan" : "Buka Lobi"}
                    </button>
                    <span className="session-meta" style={{ margin: 0 }}>
                      Kode ruang <strong>{session.roomCode}</strong>
                    </span>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
