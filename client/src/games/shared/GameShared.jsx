// Pembuat: Audy. Komponen bersama antar template game dan host view.
import { useArenaPaths } from "../../context/arena";
import { kunciSebagaiArray } from "../../utils/soal";
import { ambilMaskot } from "../../utils/maskot";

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

/**
 * Maskot hewan siswa (lihat utils/maskot.js). Untuk tim tanpa maskot tampil huruf tim di petak berwarna.
 * size: "sm" | "md" | "lg"
 */
export function MaskotAvatar({ maskot, huruf, nama = "", size = "md" }) {
  const m = maskot ? ambilMaskot(maskot) : null;
  const warna = m ? m.warna : (huruf || "a").toLowerCase();
  return (
    <span className={`maskot maskot-${size} is-${warna}`} role="img" aria-label={m ? `Maskot ${m.nama}` : nama}>
      {m ? m.emoji : huruf || nama.charAt(0).toUpperCase() || "?"}
    </span>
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
          <strong style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
            {(row.maskot || row.huruf) && <MaskotAvatar maskot={row.maskot} huruf={row.huruf} nama={row.name} size="sm" />}
            {row.name}
          </strong>
          <span>{row.score}</span>
        </div>
      ))}
    </section>
  );
}

export function OptionCard({ option, revealed, correctKey, onClick, disabled, selected = false, count }) {
  // correctKey bisa satu huruf ("B") atau array (["A","C"]) untuk soal pilih lebih dari satu
  const benar = kunciSebagaiArray(correctKey).includes(option.key);
  const isCorrect = revealed && benar;
  const isDimmed = revealed && !benar;

  return (
    <button
      type="button"
      className={`option-card${isCorrect ? " correct" : ""}${isDimmed ? " dimmed" : ""}${selected ? " selected" : ""}`}
      aria-pressed={selected || undefined}
      data-option={option.key}
      onClick={onClick}
      disabled={disabled}
    >
      <span className="option-key">{option.key}</span>
      <span>{option.text}</span>
      {count !== undefined && (
        <span className="option-count" aria-label={`${count} siswa memilih ${option.key}`}>
          {count}
        </span>
      )}
    </button>
  );
}

/** Label tipe soal; tidak tampil untuk pilihan ganda biasa. */
export function QuestionTypeTag({ question }) {
  if (!question || question.type === "pilihan_ganda") return null;
  return (
    <span className={`question-type-tag is-${question.type}`}>
      {question.multiple ? "Pilih lebih dari satu" : question.typeLabel}
    </span>
  );
}

export function GameHeader({ eyebrow, title, sessionId, onBack, rightSlot }) {
  const { labelKembali } = useArenaPaths();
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
            {labelKembali}
          </button>
        )}
      </div>
    </header>
  );
}

// Potongan konfeti untuk juara 1 (posisi & jeda acak tapi tetap antar render)
const KONFETI = Array.from({ length: 26 }, (_, i) => ({
  x: (i * 37) % 100,
  jeda: ((i * 13) % 10) / 10,
  putar: (i * 47) % 360,
  warna: ["a", "b", "c", "d", "barn"][i % 5],
}));

const URUTAN_PODIUM = [
  { posisi: 1, rank: 2 },
  { posisi: 0, rank: 1 },
  { posisi: 2, rank: 3 },
];

/**
 * Podium hasil akhir: juara 2 – 1 – 3 dengan animasi balok naik, maskot jatuh,
 * mahkota & konfeti untuk juara 1. Peringkat 4 dst. di daftar bawah.
 * rows: [{ id, name, score, maskot?, huruf? }]
 */
export function SessionPodium({ title, subtitle, rows, onBack, extraActions, satuan = "poin", children }) {
  const { labelKembali } = useArenaPaths();
  const urut = [...rows].sort((a, b) => b.score - a.score);
  const juara = URUTAN_PODIUM.filter(({ posisi }) => urut[posisi]).map((u) => ({ ...u, row: urut[u.posisi] }));
  const sisanya = urut.slice(3);

  return (
    <section className="sb-card sb-podium" aria-label="Hasil akhir sesi">
      <div className="podium-konfeti" aria-hidden="true">
        {KONFETI.map((k, i) => (
          <span
            key={i}
            className={`is-${k.warna}`}
            style={{ "--x": `${k.x}%`, "--jeda": `${k.jeda}s`, "--putar": `${k.putar}deg` }}
          />
        ))}
      </div>

      <span className="sb-eyebrow">Sesi selesai</span>
      <h1 className="podium-title">{title}</h1>
      <p className="sb-subtitle">{subtitle}</p>

      <ol className="podium-stage" aria-label="Tiga besar">
        {juara.map(({ rank, row }) => (
          <li key={row.id || row.name} className={`podium-col is-${rank}`} aria-label={`Juara ${rank}: ${row.name}, ${row.score} ${satuan}`}>
            {rank === 1 && (
              <span className="podium-crown" aria-hidden="true">
                👑
              </span>
            )}
            <MaskotAvatar maskot={row.maskot} huruf={row.huruf} nama={row.name} size="lg" />
            <strong className="podium-name">{row.name}</strong>
            <span className="podium-score">
              {row.score} <small>{satuan}</small>
            </span>
            <div className="podium-block" aria-hidden="true">
              <span>{rank}</span>
            </div>
          </li>
        ))}
      </ol>

      {sisanya.length > 0 && (
        <ol className="podium-rest" start={4}>
          {sisanya.map((row, i) => (
            <li key={row.id || row.name}>
              <span className="leaderboard-rank">{i + 4}</span>
              <MaskotAvatar maskot={row.maskot} huruf={row.huruf} nama={row.name} size="sm" />
              <span className="podium-rest-nama">{row.name}</span>
              <span className="podium-rest-skor">{row.score}</span>
            </li>
          ))}
        </ol>
      )}

      {children}

      <div className="host-controls podium-actions">
        {extraActions}
        {onBack && (
          <button type="button" className="sb-button" onClick={onBack}>
            {labelKembali}
          </button>
        )}
      </div>
    </section>
  );
}
