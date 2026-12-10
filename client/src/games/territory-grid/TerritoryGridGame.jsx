// Pembuat: Audy. Territory Grid "Rebut Sawah": permainan TIM di papan 5x5.
// Siswa yang gabung di lobi dibagi ke 2–4 tim sungai (Komering, Ogan, Lematang, Musi).
// Tim yang mendapat giliran menjawab soal; kalau benar, tim merebut 1 petak. Petak terbanyak menang.
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { useArenaPaths } from "../../context/arena";
import { bagiTim, finishSession, getSessionData, MODE_DEMO } from "../../services/smartboard/smartboardService";
import { GameHeader, Leaderboard, OptionCard, QuestionTypeTag, SessionPodium } from "../shared/GameShared";
import { isJawabanBenar } from "../../utils/soal";

const JUMLAH_PETAK = 25;

function Papan({ session, questions, tim }) {
  const navigate = useNavigate();
  const arena = useArenaPaths();
  const timById = useMemo(() => Object.fromEntries(tim.map((t) => [t.id, t])), [tim]);

  const [cells, setCells] = useState(() => Array(JUMLAH_PETAK).fill(""));
  const [giliran, setGiliran] = useState(0);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [canClaim, setCanClaim] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [revealed, setRevealed] = useState(false);
  // soal pilih lebih dari satu: host menandai beberapa opsi dulu, lalu mengunci jawaban
  const [pilihan, setPilihan] = useState([]);
  // setelah papan penuh tampil podium; host bisa kembali melihat papan
  const [lihatPapan, setLihatPapan] = useState(false);
  const turnTimerRef = useRef(null);

  const timAktif = tim[giliran % tim.length];
  const timBerikutnya = tim[(giliran + 1) % tim.length];
  const currentQuestion = questions[questionIndex % questions.length];
  const isBoardFull = cells.every(Boolean);
  const skorTim = tim.map((t) => ({
    id: t.id,
    name: t.nama,
    huruf: t.huruf,
    score: cells.filter((c) => c === t.id).length,
  }));

  useEffect(() => () => {
    if (turnTimerRef.current) window.clearTimeout(turnTimerRef.current);
  }, []);

  // Simpan hasil ke laporan saat semua petak terisi (per tim, lengkap dengan anggotanya)
  useEffect(() => {
    if (!isBoardFull) return;
    finishSession(
      session.id,
      tim.map((t) => ({
        id: t.id,
        name: `${t.nama} (${t.anggota.map((a) => a.nama).join(", ") || "tanpa anggota"})`,
        score: cells.filter((c) => c === t.id).length,
      }))
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isBoardFull]);

  function clearPendingTurnTimer() {
    if (turnTimerRef.current) {
      window.clearTimeout(turnTimerRef.current);
      turnTimerRef.current = null;
    }
  }

  function switchTurnAndNextQuestion() {
    setGiliran((g) => g + 1);
    setQuestionIndex((current) => current + 1);
    setCanClaim(false);
    setRevealed(false);
    setPilihan([]);
  }

  function handleOptionAnswer(optionKey) {
    if (isBoardFull || canClaim || revealed) return;
    if (currentQuestion.multiple) {
      setPilihan((p) => (p.includes(optionKey) ? p.filter((k) => k !== optionKey) : [...p, optionKey]));
      return;
    }
    nilaiJawaban([optionKey]);
  }

  function nilaiJawaban(keys) {
    if (isBoardFull || canClaim || revealed) return;
    setRevealed(true);
    if (isJawabanBenar(currentQuestion.answer, keys)) {
      setCanClaim(true);
      setFeedback(`${timAktif.nama} menjawab benar! Pilih 1 petak kosong di papan.`);
      return;
    }
    setFeedback(`Jawaban kurang tepat. Giliran berpindah ke ${timBerikutnya.nama}.`);
    clearPendingTurnTimer();
    turnTimerRef.current = window.setTimeout(() => {
      turnTimerRef.current = null;
      switchTurnAndNextQuestion();
    }, 1200);
  }

  function claimCell(index) {
    if (isBoardFull || cells[index] || !canClaim) return;
    clearPendingTurnTimer();
    setCells((current) => current.map((value, cellIndex) => (cellIndex === index ? timAktif.id : value)));
    setFeedback("");
    switchTurnAndNextQuestion();
  }

  function resetBoard() {
    clearPendingTurnTimer();
    setCells(Array(JUMLAH_PETAK).fill(""));
    setGiliran(0);
    setQuestionIndex(0);
    setCanClaim(false);
    setRevealed(false);
    setPilihan([]);
    setFeedback("");
  }

  let winnerText = "";
  if (isBoardFull) {
    const urut = [...skorTim].sort((a, b) => b.score - a.score);
    winnerText = urut[0].score === urut[1]?.score ? "Pertandingan Seri!" : `${urut[0].name} Menang!`;
  }

  if (isBoardFull && !lihatPapan) {
    return (
      <main className="game-page">
        <SessionPodium
          title={`Rebut Sawah · ${session.title}`}
          subtitle={winnerText}
          rows={skorTim}
          satuan="petak"
          onBack={() => navigate(arena.beranda)}
          extraActions={
            <button type="button" className="sb-button secondary" onClick={() => setLihatPapan(true)}>
              Lihat papan
            </button>
          }
        />
      </main>
    );
  }

  return (
    <main className="game-page">
      <GameHeader
        eyebrow="Rebut Sawah"
        title={session.title}
        sessionId={session.id}
        onBack={() => navigate(arena.beranda)}
        rightSlot={
          isBoardFull ? null : (
            <button type="button" className="sb-button secondary sm" onClick={resetBoard}>
              Reset Papan
            </button>
          )
        }
      />

      <div className="territory-layout">
        <section className="sb-card" style={{ padding: 24, textAlign: "center" }}>
          <span className="sb-eyebrow">{isBoardFull ? "Permainan Selesai" : "Giliran menanam"}</span>
          <h2 style={{ margin: "6px 0 4px", color: "var(--sb-text)" }}>
            {isBoardFull ? winnerText : timAktif.nama}
          </h2>
          <p className="sb-subtitle" style={{ fontSize: 14 }}>
            {isBoardFull
              ? "Seluruh 25 petak sawah sudah dikuasai."
              : canClaim
              ? "Jawaban benar! Kapten tim memilih 1 petak kosong."
              : `Anggota: ${timAktif.anggota.map((a) => a.nama).join(", ") || "-"}`}
          </p>

          <div className="territory-board" aria-label="Papan petak 5 kali 5">
            {cells.map((cell, index) => {
              const owner = cell ? timById[cell] : null;
              return (
                <button
                  type="button"
                  className={`territory-cell${owner ? ` team-${owner.huruf.toLowerCase()}` : ""}${
                    canClaim && !owner ? " can-claim" : ""
                  }`}
                  key={index}
                  onClick={() => claimCell(index)}
                  disabled={!canClaim || Boolean(owner)}
                  aria-label={owner ? `Petak ${index + 1}, ${owner.nama}` : `Petak kosong ${index + 1}`}
                >
                  {owner ? owner.huruf : ""}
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
            <span className="sb-eyebrow" style={{ display: "flex", alignItems: "center", gap: 10 }}>
              Soal untuk {timAktif.nama}
              <QuestionTypeTag question={currentQuestion} />
            </span>
            <h3 style={{ margin: "10px 0 16px", color: "var(--sb-text)", lineHeight: 1.35 }}>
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
                  selected={!revealed && pilihan.includes(option.key)}
                />
              ))}
            </div>
            {currentQuestion.multiple && !revealed && !canClaim && (
              <button
                type="button"
                className="sb-button"
                style={{ width: "100%", marginTop: 12 }}
                disabled={pilihan.length === 0}
                onClick={() => nilaiJawaban(pilihan)}
              >
                Kunci jawaban ({pilihan.length} dipilih)
              </button>
            )}
          </section>

          <Leaderboard title="Petak dikuasai" rows={skorTim} />
        </aside>
      </div>
    </main>
  );
}

export default function TerritoryGridGame() {
  // mode API: wasit Territory Grid belum ada di server
  if (!MODE_DEMO) return <BelumDidukung />;
  return <TerritoryGridDemo />;
}

function BelumDidukung() {
  const navigate = useNavigate();
  const arena = useArenaPaths();
  return (
    <main className="game-page">
      <section className="sb-card sb-podium">
        <span className="sb-eyebrow">Rebut Sawah</span>
        <h1 className="sb-title" style={{ fontSize: 30 }}>Belum didukung server</h1>
        <p className="sb-subtitle" style={{ marginBottom: 20 }}>
          Permainan tim ini masih dikerjakan di server. Untuk sekarang pakai Speed Clash atau Coin Wager.
        </p>
        <button type="button" className="sb-button" onClick={() => navigate(arena.beranda)}>
          {arena.labelKembali}
        </button>
      </section>
    </main>
  );
}

function TerritoryGridDemo() {
  const { sessionId } = useParams();
  const arena = useArenaPaths();
  const data = useMemo(() => getSessionData(sessionId), [sessionId]);
  const tim = useMemo(() => bagiTim(data.players || []), [data]);

  if (!data.session || data.questions.length === 0) {
    return <Navigate to={arena.beranda} replace />;
  }

  // Permainan tim butuh siswa yang sudah gabung lewat lobi untuk dibagi ke tim
  if (data.players.length === 0) {
    return (
      <main className="game-page">
        <section className="sb-card sb-podium">
          <span className="sb-eyebrow">Belum ada pemain</span>
          <h1 className="sb-title" style={{ fontSize: 30 }}>Siswa belum bergabung</h1>
          <p className="sb-subtitle" style={{ marginBottom: 20 }}>
            Buka lobi dulu supaya siswa bisa scan QR. Tim dibentuk otomatis dari siswa yang bergabung.
          </p>
          <Link to={arena.lobi(sessionId)} className="sb-button" style={{ textDecoration: "none", display: "inline-block" }}>
            Buka lobi
          </Link>
        </section>
      </main>
    );
  }

  return <Papan session={data.session} questions={data.questions} tim={tim} />;
}
