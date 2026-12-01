// Pembuat: Audy. Komponen bersama antar template game dan host view.

export function TimerRing({ seconds }) {
  const isWarning = seconds <= 5;
  return (
    <div
      className={`timer-ring${isWarning ? " warning" : ""}`}
      aria-label={`${seconds} detik tersisa`}
    >
      {seconds}
    </div>
  );
}

export function Leaderboard({ rows, title = "Peringkat" }) {
  const sortedRows = [...rows].sort((a, b) => b.score - a.score);

  return (
    <section className="sb-card leaderboard" aria-label="Papan peringkat">
      <span className="sb-eyebrow">{title}</span>
      {sortedRows.map((row, index) => (
        <div className="leaderboard-row" key={row.id || row.name}>
          <span className="leaderboard-rank">{index + 1}</span>
          <strong>{row.name}</strong>
          <span>{row.score}</span>
        </div>
      ))}
    </section>
  );
}

export function OptionCard({ option, revealed, correctKey, onClick, disabled }) {
  const isCorrect = revealed && option.key === correctKey;
  const isDimmed = revealed && option.key !== correctKey;

  return (
    <button
      type="button"
      className={`option-card${isCorrect ? " correct" : ""}${isDimmed ? " dimmed" : ""}`}
      data-option={option.key}
      onClick={onClick}
      disabled={disabled}
    >
      <span className="option-key">{option.key}</span>
      <span>{option.text}</span>
    </button>
  );
}

export function GameHeader({ eyebrow, title, sessionId, onBack, rightSlot }) {
  return (
    <header className="sb-game-header">
      <div>
        <span className="sb-eyebrow">{eyebrow}{sessionId ? ` · ${sessionId}` : ""}</span>
        <h1 className="sb-title" style={{ marginBottom: 0, fontSize: "clamp(22px, 2.2vw, 32px)" }}>
          {title}
        </h1>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        {rightSlot}
        {onBack && (
          <button type="button" className="sb-button secondary sm" onClick={onBack}>
            Kembali ke Beranda
          </button>
        )}
      </div>
    </header>
  );
}

export function SessionPodium({ title, subtitle, rows, onReplay, onBack }) {
  return (
    <section className="sb-card sb-podium" aria-label="Ringkasan hasil sesi">
      <span className="sb-eyebrow">Sesi Selesai</span>
      <h1 className="sb-title" style={{ fontSize: 34 }}>{title}</h1>
      <p className="sb-subtitle" style={{ marginBottom: 22 }}>{subtitle}</p>
      <Leaderboard rows={rows} title="Hasil Akhir" />
      <div className="host-controls" style={{ justifyContent: "center", marginTop: 22 }}>
        {onReplay && (
          <button type="button" className="sb-button" onClick={onReplay}>
            Main Lagi
          </button>
        )}
        {onBack && (
          <button type="button" className="sb-button secondary" onClick={onBack}>
            Kembali ke Beranda
          </button>
        )}
      </div>
    </section>
  );
}
