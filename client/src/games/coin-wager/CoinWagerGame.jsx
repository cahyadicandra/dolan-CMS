// Pembuat: Audy. Template Coin Wager (prioritas rendah).
import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getSessionData } from "../../services/smartboard/smartboardService";
import { GameHeader, OptionCard, SessionPodium } from "../shared/GameShared";

export default function CoinWagerGame() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const { session, questions } = useMemo(() => getSessionData(sessionId), [sessionId]);

  const [roundIndex, setRoundIndex] = useState(0);
  const [coins, setCoins] = useState({ a: 1000, b: 1000 });
  const [bets, setBets] = useState({ a: 100, b: 100 });
  const [locked, setLocked] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [resolvedTeams, setResolvedTeams] = useState({ a: false, b: false });
  const [finished, setFinished] = useState(false);

  const currentQuestion = questions[roundIndex];
  const isLastRound = roundIndex >= questions.length - 1;

  function adjustBet(team, delta) {
    if (locked) return;
    setBets((current) => {
      const next = Math.max(0, Math.min(coins[team], current[team] + delta));
      return { ...current, [team]: next };
    });
  }

  function resolveTeam(team, isCorrect) {
    if (!locked || resolvedTeams[team]) return;
    setCoins((current) => ({
      ...current,
      [team]: Math.max(0, current[team] + (isCorrect ? bets[team] : -bets[team])),
    }));
    setResolvedTeams((current) => ({ ...current, [team]: true }));
  }

  function nextRound() {
    if (isLastRound) {
      setFinished(true);
      return;
    }
    setRoundIndex((current) => current + 1);
    setBets({ a: Math.min(100, coins.a), b: Math.min(100, coins.b) });
    setLocked(false);
    setRevealed(false);
    setResolvedTeams({ a: false, b: false });
  }

  function replay() {
    setRoundIndex(0);
    setCoins({ a: 1000, b: 1000 });
    setBets({ a: 100, b: 100 });
    setLocked(false);
    setRevealed(false);
    setResolvedTeams({ a: false, b: false });
    setFinished(false);
  }

  if (finished) {
    return (
      <main className="game-page">
        <SessionPodium
          title={`Coin Wager · ${session.title}`}
          subtitle="Taruhan koin selesai!"
          rows={[
            { id: "ungu", name: "Tim Ungu", score: coins.a },
            { id: "biru", name: "Tim Biru", score: coins.b },
          ]}
          onReplay={replay}
          onBack={() => navigate("/smartboard/beranda")}
        />
      </main>
    );
  }

  return (
    <main className="game-page">
      <GameHeader
        eyebrow={`Coin Wager · Ronde ${roundIndex + 1}/${questions.length}`}
        title={session.title}
        sessionId={session.id}
        onBack={() => navigate("/smartboard/beranda")}
      />

      <div className="coin-arena">
        <section className="sb-card" style={{ padding: 24, marginBottom: 20 }}>
          <h2 style={{ margin: "0 0 16px", color: "var(--purple-900)" }}>{currentQuestion.question}</h2>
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

        <div className="coin-balance">
          {[
            { key: "a", label: "Tim Ungu", cls: "a" },
            { key: "b", label: "Tim Biru", cls: "b" },
          ].map((team) => (
            <section key={team.key} className={`coin-team ${team.cls}`}>
              <span>{team.label} · Taruhan: {bets[team.key]}</span>
              <strong>{coins[team.key]}</strong>
              <div style={{ display: "flex", justifyContent: "center", gap: 8, marginTop: 14 }}>
                <button className="sb-button secondary sm" type="button" onClick={() => adjustBet(team.key, -100)} disabled={locked}>
                  -100
                </button>
                <button className="sb-button secondary sm" type="button" onClick={() => adjustBet(team.key, 100)} disabled={locked}>
                  +100
                </button>
              </div>
              {locked && !resolvedTeams[team.key] && (
                <div style={{ display: "flex", justifyContent: "center", gap: 8, marginTop: 10 }}>
                  <button className="sb-button secondary sm" type="button" onClick={() => resolveTeam(team.key, true)}>
                    Benar (+{bets[team.key]})
                  </button>
                  <button className="sb-button secondary sm" type="button" onClick={() => resolveTeam(team.key, false)}>
                    Salah (-{bets[team.key]})
                  </button>
                </div>
              )}
            </section>
          ))}
        </div>

        <div className="host-controls" style={{ justifyContent: "center" }}>
          <button className="sb-button" type="button" onClick={() => setLocked(true)} disabled={locked}>
            {locked ? "Taruhan Terkunci" : "Konfirmasi Taruhan"}
          </button>
          <button className="sb-button blue" type="button" onClick={() => setRevealed(true)} disabled={!locked || revealed}>
            Buka Jawaban
          </button>
          <button className="sb-button secondary" type="button" onClick={nextRound}>
            {isLastRound ? "Selesai" : "Ronde Berikutnya"}
          </button>
        </div>
      </div>
    </main>
  );
}
