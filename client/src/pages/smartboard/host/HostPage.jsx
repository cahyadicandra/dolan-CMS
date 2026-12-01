// Pembuat: Audy. Tampilan host soal, timer, pembahasan jawaban, dan leaderboard.
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getSessionData } from "../../../services/smartboard/smartboardService";
import {
  GameHeader,
  Leaderboard,
  OptionCard,
  SessionPodium,
  TimerRing,
} from "../../../games/shared/GameShared";

function initialAnsweredCount(totalStudents) {
  return Math.max(1, Math.round(totalStudents * 0.65));
}

export default function HostPage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const { session, questions, leaderboard } = useMemo(
    () => getSessionData(sessionId),
    [sessionId]
  );

  const [currentIndex, setCurrentIndex] = useState(0);
  const [seconds, setSeconds] = useState(() => questions[0]?.duration || 30);
  const [revealed, setRevealed] = useState(false);
  const [answeredCount, setAnsweredCount] = useState(() =>
    initialAnsweredCount(session.studentsCount)
  );
  const [finished, setFinished] = useState(false);

  const currentQuestion = questions[currentIndex];
  const isLastQuestion = currentIndex >= questions.length - 1;

  useEffect(() => {
    setCurrentIndex(0);
    setSeconds(questions[0]?.duration || 30);
    setRevealed(false);
    setAnsweredCount(initialAnsweredCount(session.studentsCount));
    setFinished(false);
  }, [sessionId, questions, session.studentsCount]);

  useEffect(() => {
    if (finished || revealed) return undefined;
    if (seconds <= 0) {
      setRevealed(true);
      setAnsweredCount(session.studentsCount);
      return undefined;
    }
    const timer = window.setTimeout(() => setSeconds((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [seconds, revealed, finished, session.studentsCount]);

  function handleReveal() {
    setRevealed(true);
    setAnsweredCount(session.studentsCount);
  }

  function handleNext() {
    if (isLastQuestion) {
      setFinished(true);
      return;
    }
    const nextIndex = currentIndex + 1;
    setCurrentIndex(nextIndex);
    setSeconds(questions[nextIndex]?.duration || 30);
    setRevealed(false);
    setAnsweredCount(initialAnsweredCount(session.studentsCount));
  }

  function handleReplay() {
    setCurrentIndex(0);
    setSeconds(questions[0]?.duration || 30);
    setRevealed(false);
    setAnsweredCount(initialAnsweredCount(session.studentsCount));
    setFinished(false);
  }

  if (finished) {
    return (
      <main className="sb-page">
        <SessionPodium
          title={session.title}
          subtitle={`${session.className} · ${questions.length} soal selesai`}
          rows={leaderboard}
          onReplay={handleReplay}
          onBack={() => navigate("/smartboard/beranda")}
        />
      </main>
    );
  }

  return (
    <main className="sb-page">
      <GameHeader
        eyebrow={`${session.subject} · ${session.className}`}
        title={session.title}
        sessionId={session.id}
        onBack={() => navigate("/smartboard/beranda")}
      />

      <div className="host-layout">
        <section className="sb-card host-question">
          <div className="host-question-head">
            <div className="host-progress">
              <span style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }} />
            </div>
            <span style={{ fontWeight: 800 }}>
              Soal {currentIndex + 1}/{questions.length}
            </span>
          </div>

          <h2>{currentQuestion.question}</h2>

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

          {revealed && (
            <div className="host-explanation" role="status">
              <strong>Pembahasan ({currentQuestion.answer}):</strong> {currentQuestion.explanation}
            </div>
          )}

          <div className="host-controls">
            <button
              className="sb-button blue"
              type="button"
              onClick={handleReveal}
              disabled={revealed}
            >
              {revealed ? "Jawaban Terbuka" : "Buka Jawaban"}
            </button>
            <button className="sb-button secondary" type="button" onClick={handleNext}>
              {isLastQuestion ? "Akhiri Sesi" : "Soal Berikutnya"}
            </button>
          </div>
        </section>

        <aside className="host-sidebar">
          <section className="sb-card host-stat">
            <div style={{ width: "100%", textAlign: "center" }}>
              <span className="sb-eyebrow">Waktu</span>
              <div style={{ marginTop: 10 }}>
                <TimerRing seconds={seconds} />
              </div>
            </div>
          </section>
          <section className="sb-card host-stat">
            <div><span className="sb-eyebrow">Siswa menjawab</span></div>
            <strong>{answeredCount}/{session.studentsCount}</strong>
          </section>
          <section className="sb-card host-stat">
            <div>
              <span className="sb-eyebrow">Template</span>
              <strong style={{ display: "block", fontSize: 18, marginTop: 6 }}>{session.template}</strong>
            </div>
          </section>
          <Leaderboard rows={leaderboard} />
        </aside>
      </div>
    </main>
  );
}
