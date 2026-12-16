// Pembuat: Audy. Daftar sesi siap dimainkan, kelas aktif, dan riwayat untuk smartboard.
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  getSmartboardDashboardData,
  refreshSmartboardBeranda,
  subscribeConnectionChange,
  subscribeSmartboardData,
  syncSmartboardClass,
  waitForSesiTampil,
} from "../../../services/smartboard/smartboardService";

export default function BerandaPage() {
  const navigate = useNavigate();
  const [dashboard, setDashboard] = useState(() => getSmartboardDashboardData());
  const [selectedClassId, setSelectedClassId] = useState(() => dashboard.activeClassId ?? "Semua");
  const [activeTab, setActiveTab] = useState("ready");
  const userPickedRef = useRef(false);

  // Data ikut berubah saat guru membuat/mengubah sesi atau kelas di CMS dashboard
  useEffect(() => {
    refreshSmartboardBeranda();
    const segarkan = () => setDashboard(getSmartboardDashboardData());
    const lepasData = subscribeSmartboardData(segarkan);
    const lepasKoneksi = subscribeConnectionChange(segarkan);
    return () => {
      lepasData();
      lepasKoneksi();
    };
  }, []);

  // Guru menekan "Tampilkan di smartboard" -> langsung buka lobi sesi itu
  useEffect(() => waitForSesiTampil((sesiId) => navigate(`/smartboard/lobi/${sesiId}`)), [navigate]);

  // Sinkronkan filter kelas saat data API selesai dimuat atau kelas aktif berubah dari CMS
  useEffect(() => {
    if (dashboard.memuat) return;
    if (!userPickedRef.current) {
      setSelectedClassId(dashboard.activeClassId ?? "Semua");
      return;
    }
    if (
      selectedClassId !== "Semua" &&
      !dashboard.classes.some((c) => String(c.id) === String(selectedClassId))
    ) {
      setSelectedClassId(dashboard.activeClassId ?? "Semua");
    }
  }, [dashboard.memuat, dashboard.activeClassId, dashboard.classes, selectedClassId]);

  function handleSelectClass(cls) {
    userPickedRef.current = true;
    if (!cls) {
      setSelectedClassId("Semua");
      return;
    }
    setSelectedClassId(cls.id);
    syncSmartboardClass(cls);
  }

  // Semua sesi lewat lobi dulu supaya siswa bisa scan QR sebelum game dimulai
  function openSession(session) {
    if (session.classId) {
      syncSmartboardClass({ id: session.classId, nama: session.className });
    }
    navigate(`/smartboard/lobi/${session.id}`);
  }

  const filterByClass = (list) =>
    selectedClassId === "Semua"
      ? list
      : list.filter((session) => String(session.classId) === String(selectedClassId));

  const readySessions = filterByClass(dashboard.readySessions);
  const historySessions = filterByClass(dashboard.historySessions);
  const visibleSessions = activeTab === "ready" ? readySessions : historySessions;
  const selectedClassObj = dashboard.classes.find((c) => String(c.id) === String(selectedClassId));
  const activeClassLabel = selectedClassObj?.name || dashboard.activeClass;

  return (
    <main className="sb-page">
      <div className="sb-toolbar">
        <div>
          <span className="sb-eyebrow">Kelas Aktif · {activeClassLabel}</span>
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
            Siap Dimainkan ({readySessions.length})
          </button>
          <button
            type="button"
            className={`sb-tab${activeTab === "history" ? " active" : ""}`}
            onClick={() => setActiveTab("history")}
          >
            Riwayat Sesi ({historySessions.length})
          </button>
        </div>
      </div>

      <div className="sb-tabs" role="group" aria-label="Filter kelas">
        <button
          type="button"
          className={`sb-tab${selectedClassId === "Semua" ? " active" : ""}`}
          onClick={() => handleSelectClass(null)}
        >
          Semua Kelas
        </button>
        {dashboard.classes.map((cls) => (
          <button
            key={cls.id}
            type="button"
            className={`sb-tab${String(selectedClassId) === String(cls.id) ? " active" : ""}`}
            onClick={() => handleSelectClass(cls)}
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
