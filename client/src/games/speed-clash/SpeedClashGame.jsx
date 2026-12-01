// Pembuat: Audy. Template permainan cepat-tepat Speed Clash.
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getSessionData } from "../../services/smartboard/smartboardService";
import {
  GameHeader,
  OptionCard,
  SessionPodium,
  TimerRing,
} from "../shared/GameShared";

const INITIAL_TEAMS = [
  { id: "aster", name: "Tim Aster", progress: 20, score: 400 },
  { id: "orion", name: "Tim Orion", progress: 20, score: 400 },
  { id: "nova", name: "Tim Nova", progress: 20, score: 400 },
  { id: "lyra", name: "Tim Lyra", progress: 20, score: 400 },
];

export default function SpeedClashGame() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const { session, questions } = useMemo(() => getSessionData(sessionId), [sessionId]);

  const [roundIndex, setRoundIndex] = useState(0);
  const [seconds, setSeconds] = useState(() => questions[0]?.duration || 20);
  const [revealed, setRevealed] = useState(false);
  const [teams, setTeams] = useState(() => INITIAL_TEAMS.map((t) => ({ ...t })));
  const [finished, setFinished] = useState(false);

  const currentQuestion = questions[roundIndex];
  const isLastRound = roundIndex >= questions.length - 1;

  useEffect(() => {
    if (finished || revealed) return undefined;
    if (seconds <= 0) {
      setRevealed(true);
      return undefined;
    }
    const timer = window.setTimeout(() => setSeconds((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [seconds, revealed, finished]);

  function boostTeam(teamIndex) {
    if (revealed || finished) return;
    setTeams((current) =>
      current.map((team, index) =>
        index === teamIndex
          ? {
              ...team,
              progress: Math.min(100, team.progress + 20),
              score: team.score + 250 + seconds * 10,
            }
          : team
      )
    );
  }

  function nextRound() {
    if (isLastRound) {
      setFinished(true);
      return;
    }
    const nextIdx = roundIndex + 1;
    setRoundIndex(nextIdx);
    setSeconds(questions[nextIdx]?.duration || 20);
    setRevealed(false);
  }

  function replay() {
    setRoundIndex(0);
    setSeconds(questions[0]?.duration || 20);
    setRevealed(false);
    setTeams(INITIAL_TEAMS.map((t) => ({ ...t })));
    setFinished(false);
  }

  if (finished) {
    return (
      <main className="game-page">
        <SessionPodium
          title={`Speed Clash · ${session.title}`}
          subtitle="Balapan cepat-tepat selesai!"
          rows={teams}
          onReplay={replay}
          onBack={() => navigate("/smartboard/beranda")}
        />
      </main>
    );
  }

  return (
    <main className="game-page">
      <GameHeader
        eyebrow={`Speed Clash · Putaran ${roundIndex + 1}/${questions.length}`}
        title={session.title}
        sessionId={session.id}
        onBack={() => navigate("/smartboard/beranda")}
        rightSlot={<TimerRing seconds={seconds} />}
      />

      <div className="speed-arena">
        <section className="sb-card" style={{ padding: 24, marginBottom: 20 }}>
          <p className="sb-eyebrow">Jawab secepat mungkin sebelum timer habis!</p>
          <h2 style={{ margin: "10px 0 20px", fontSize: "clamp(20px, 2.2vw, 30px)", color: "var(--purple-900)" }}>
            {currentQuestion.question}
          </h2>
          <div className="options-grid">
            {currentQuestion.options.map((option) => (
              <OptionCard
                key={option.key}
                option={option}
                revealed={revealed}
                correctKey={currentQuestion.answer}
              />
            ))}
          </div>
        </section>

        <div className="speed-race">
          {teams.map((team, index) => (
            <button
              type="button"
              className="speed-lane"
              key={team.id}
              onClick={() => boostTeam(index)}
              disabled={revealed}
              aria-label={`${team.name}, kemajuan ${team.progress} persen, skor ${team.score}`}
            >
              <div
                style={{
                  width: "100%",
                  height: `${team.progress}%`,
                  minHeight: 54,
                  display: "grid",
                  placeItems: "center",
                  background: "rgba(255,255,255,0.22)",
                  borderRadius: 12,
                  padding: 8,
                }}
              >
                <span>{team.name}</span>
                <small style={{ fontWeight: 700, opacity: 0.92 }}>{team.score} pts</small>
              </div>
            </button>
          ))}
        </div>

        <div className="host-controls" style={{ justifyContent: "center" }}>
          <button
            className="sb-button blue"
            type="button"
            onClick={() => setRevealed(true)}
            disabled={revealed}
          >
            {revealed ? "Jawaban Terbuka" : "Buka Jawaban"}
          </button>
          <button className="sb-button" type="button" onClick={nextRound}>
            {isLastRound ? "Lihat Pemenang" : "Putaran Berikutnya"}
          </button>
        </div>
      </div>
    </main>
  );
}
