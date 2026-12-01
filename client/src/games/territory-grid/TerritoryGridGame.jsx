// Pembuat: Audy. Papan Rebut Sawah berukuran 5x5 untuk Territory Grid.
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getSessionData } from "../../services/smartboard/smartboardService";
import { GameHeader, Leaderboard, OptionCard } from "../shared/GameShared";

const TEAMS = {
  ungu: { key: "ungu", name: "Tim Ungu", mark: "U", cellClass: "team-a" },
  biru: { key: "biru", name: "Tim Biru", mark: "B", cellClass: "team-b" },
};

export default function TerritoryGridGame() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const { session, questions } = useMemo(() => getSessionData(sessionId), [sessionId]);

  const [cells, setCells] = useState(() => Array(25).fill(""));
  const [turn, setTurn] = useState("ungu");
  const [questionIndex, setQuestionIndex] = useState(0);
  const [canClaim, setCanClaim] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [revealed, setRevealed] = useState(false);
  const turnTimerRef = useRef(null);

  const activeTeam = TEAMS[turn];
  const currentQuestion = questions[questionIndex % questions.length];
  const scoreUngu = cells.filter((cell) => cell === "ungu").length;
  const scoreBiru = cells.filter((cell) => cell === "biru").length;
  const isBoardFull = cells.every(Boolean);

  useEffect(() => () => {
    if (turnTimerRef.current) window.clearTimeout(turnTimerRef.current);
  }, []);

  function clearPendingTurnTimer() {
    if (turnTimerRef.current) {
      window.clearTimeout(turnTimerRef.current);
      turnTimerRef.current = null;
    }
  }

  function switchTurnAndNextQuestion() {
    setTurn((current) => (current === "ungu" ? "biru" : "ungu"));
    setQuestionIndex((current) => current + 1);
    setCanClaim(false);
    setRevealed(false);
  }

  function handleOptionAnswer(optionKey) {
    if (isBoardFull || canClaim || revealed) return;
    setRevealed(true);
    if (optionKey === currentQuestion.answer) {
      setCanClaim(true);
      setFeedback(`${activeTeam.name} menjawab benar! Pilih 1 petak kosong di papan.`);
      return;
    }
    setFeedback(`Jawaban kurang tepat. Giliran berpindah ke ${turn === "ungu" ? TEAMS.biru.name : TEAMS.ungu.name}.`);
    clearPendingTurnTimer();
    turnTimerRef.current = window.setTimeout(() => {
      turnTimerRef.current = null;
      switchTurnAndNextQuestion();
    }, 900);
  }

  function claimCell(index) {
    if (isBoardFull || cells[index]) return;
    clearPendingTurnTimer();
    setCells((current) => current.map((value, cellIndex) => (cellIndex === index ? turn : value)));
    setFeedback("");
    switchTurnAndNextQuestion();
  }

  function resetBoard() {
    clearPendingTurnTimer();
    setCells(Array(25).fill(""));
    setTurn("ungu");
    setQuestionIndex(0);
    setCanClaim(false);
    setRevealed(false);
    setFeedback("");
  }

  let winnerText = "";
  if (isBoardFull) {
    if (scoreUngu > scoreBiru) winnerText = "Tim Ungu Menang!";
    else if (scoreBiru > scoreUngu) winnerText = "Tim Biru Menang!";
    else winnerText = "Pertandingan Seri!";
  }

  return (
    <main className="game-page">
      <GameHeader
        eyebrow="Territory Grid · Rebut Sawah"
        title={session.title}
        sessionId={session.id}
        onBack={() => navigate("/smartboard/beranda")}
        rightSlot={
          <button type="button" className="sb-button secondary sm" onClick={resetBoard}>
            Reset Papan
          </button>
        }
      />

      <div className="territory-layout">
        <section className="sb-card" style={{ padding: 24, textAlign: "center" }}>
          <span className="sb-eyebrow">{isBoardFull ? "Permainan Selesai" : "Status Giliran"}</span>
          <h2 style={{ margin: "6px 0 4px", color: "var(--purple-900)" }}>
            {isBoardFull ? winnerText : `Giliran ${activeTeam.name}`}
          </h2>
          <p className="sb-subtitle" style={{ fontSize: 14 }}>
            {isBoardFull
              ? "Seluruh 25 petak sawah sudah dikuasai."
              : canClaim
              ? "Klik petak kosong untuk merebut wilayah!"
              : "Jawab soal dengan benar untuk merebut petak, atau klik petak langsung oleh host."}
          </p>

          <div className="territory-board" aria-label="Papan petak 5 kali 5">
            {cells.map((cell, index) => {
              const owner = cell ? TEAMS[cell] : null;
              return (
                <button
                  type="button"
                  className={`territory-cell${owner ? ` ${owner.cellClass}` : ""}`}
                  key={index}
                  onClick={() => claimCell(index)}
                  aria-label={owner ? `Petak ${index + 1}, ${owner.name}` : `Petak kosong ${index + 1}`}
                >
                  {owner ? owner.mark : ""}
                </button>
              );
            })}
          </div>

          {feedback && (
            <p className={`sb-alert ${canClaim ? "success" : "info"}`} role="status">
              {feedback}
            </p>
          )}
        </section>

        <aside style={{ display: "grid", gap: 16 }}>
          <section className="sb-card" style={{ padding: 22 }}>
            <span className="sb-eyebrow">Soal { (questionIndex % questions.length) + 1 }/{questions.length}</span>
            <h3 style={{ margin: "10px 0 16px", color: "var(--purple-900)", lineHeight: 1.35 }}>
              {currentQuestion.question}
            </h3>
            <div style={{ display: "grid", gap: 10 }}>
              {currentQuestion.options.map((option) => (
                <OptionCard
                  key={option.key}
                  option={option}
                  revealed={revealed}
                  correctKey={currentQuestion.answer}
                  onClick={() => handleOptionAnswer(option.key)}
                  disabled={isBoardFull || canClaim || revealed}
                />
              ))}
            </div>
          </section>

          <Leaderboard
            title="Skor Petak"
            rows={[
              { id: "ungu", name: TEAMS.ungu.name, score: scoreUngu },
              { id: "biru", name: TEAMS.biru.name, score: scoreBiru },
            ]}
          />
        </aside>
      </div>
    </main>
  );
}
