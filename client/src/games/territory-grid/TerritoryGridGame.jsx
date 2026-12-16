// Pembuat: Audy. Territory Grid "Rebut Sawah": permainan TIM di papan 5x5.
// Siswa yang gabung di lobi dibagi ke 2–4 tim sungai (Komering, Ogan, Lematang, Musi).
// Tim yang mendapat giliran menjawab soal; kalau benar, tim merebut 1 petak. Petak terbanyak menang.
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { useArenaPaths } from "../../context/arena";
import { bagiTim, finishSession, getSessionData, MODE_DEMO, subscribeSmartboardData } from "../../services/smartboard/smartboardService";
import { GameHeader, Leaderboard, OptionCard, QuestionTypeTag, SessionPodium, TimerRing } from "../shared/GameShared";
import { isJawabanBenar } from "../../utils/soal";
import { useRondeSawahServer } from "./useRondeSawahServer";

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
        <section className="sb-card territory-board-card">
          <span className="sb-eyebrow">{isBoardFull ? "Permainan Selesai" : "Giliran menanam"}</span>
          <h2 className="territory-turn-title">
            {isBoardFull ? winnerText : timAktif.nama}
          </h2>
          <p className="sb-subtitle territory-turn-sub">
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

        <aside className="territory-aside">
          <section className="sb-card territory-question-card">
            <span className="sb-eyebrow territory-question-eyebrow">
              Soal untuk {timAktif.nama}
              <QuestionTypeTag question={currentQuestion} />
            </span>
            <h3 className="territory-question-text">
              {currentQuestion.question}
            </h3>
            <div className="territory-options">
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
  if (!MODE_DEMO) return <TerritoryGridServer />;
  return <TerritoryGridDemo />;
}

function TerritoryGridServer() {
  const { sessionId } = useParams();
  const arena = useArenaPaths();
  const [data, setData] = useState(() => getSessionData(sessionId));

  useEffect(() => {
    setData(getSessionData(sessionId));
    return subscribeSmartboardData(() => setData(getSessionData(sessionId)));
  }, [sessionId]);

  if (data.memuat) {
    return (
      <main className="game-page">
        <section className="sb-card sb-podium">
          <span className="sb-eyebrow">Memuat</span>
          <h1 className="sb-title" style={{ fontSize: 30 }}>Menyiapkan Rebut Sawah...</h1>
        </section>
      </main>
    );
  }

  if (!data.session) {
    return <Navigate to={arena.beranda} replace />;
  }

  if (data.players.length === 0 && data.status === "siap") {
    return (
      <main className="game-page">
        <section className="sb-card sb-podium">
          <span className="sb-eyebrow">Belum ada pemain</span>
          <h1 className="sb-title" style={{ fontSize: 30 }}>Siswa belum bergabung</h1>
          <p className="sb-subtitle" style={{ marginBottom: 20 }}>
            Buka lobi dulu supaya siswa bisa scan QR dan bergabung, lalu mulai permainan dari sana.
          </p>
          <Link to={arena.lobi(sessionId)} className="sb-button" style={{ textDecoration: "none", display: "inline-block" }}>
            Buka lobi
          </Link>
        </section>
      </main>
    );
  }

  return <PapanServer session={data.session} players={data.players} />;
}

function PapanServer({ session, players }) {
  const navigate = useNavigate();
  const arena = useArenaPaths();
  const r = useRondeSawahServer({ sesiId: session.id, players });
  const [lihatPapan, setLihatPapan] = useState(false);

  const leaderboardRows = r.skorTim.map((t) => ({
    id: t.timId,
    name: `${t.nama} (${t.petak})`,
    huruf: t.timId,
    score: t.poin,
  }));

  const podiumRows = r.skorTim.map((t) => ({
    id: t.timId,
    name: t.nama,
    huruf: t.timId,
    score: t.poin,
  }));

  const winnerText = r.juara
    ? `${r.juara.nama} Menang!`
    : podiumRows[0] && podiumRows[1] && podiumRows[0].score === podiumRows[1].score
    ? "Pertandingan Seri!"
    : podiumRows[0]?.score > 0
    ? `${podiumRows[0].name} Menang!`
    : "Permainan Selesai";

  if ((r.fase === "menunggu" || r.petak.length === 0) && r.fase !== "selesai") {
    return (
      <main className="game-page">
        <section className="sb-card sb-podium">
          <span className="sb-eyebrow">Rebut Sawah</span>
          <h1 className="sb-title" style={{ fontSize: 30 }}>
            {r.galat ? "Permainan belum bisa dimulai" : "Menyiapkan papan..."}
          </h1>
          <p className="sb-subtitle" style={{ marginBottom: 20 }}>
            {r.galat || "Menghubungkan layar ini ke wasit permainan di server."}
          </p>
          {r.galat && (
            <button type="button" className="sb-button" onClick={() => navigate(arena.beranda)}>
              {arena.labelKembali}
            </button>
          )}
        </section>
      </main>
    );
  }

  if (r.fase === "selesai" && !lihatPapan) {
    return (
      <main className="game-page">
        <SessionPodium
          title={`Rebut Sawah · ${session.title}`}
          subtitle={winnerText}
          rows={podiumRows}
          satuan="poin"
          onBack={() => navigate(arena.beranda)}
          extraActions={
            r.petak.length > 0 ? (
              <button type="button" className="sb-button secondary" onClick={() => setLihatPapan(true)}>
                Lihat papan
              </button>
            ) : null
          }
        />
      </main>
    );
  }

  const reveal = r.fase === "reveal";
  const selesai = r.fase === "selesai";
  const timAktifId = r.timGiliran?.timId;
  const timAktifNama = r.timGiliran?.nama || "Tim";
  const petakDipilih = r.selectedIndex !== null && r.selectedIndex !== undefined ? r.petak[r.selectedIndex] : null;
  const persenMenjawab = r.jumlahPemain ? Math.round((r.sudahMenjawab / r.jumlahPemain) * 100) : 0;
  const eyebrow =
    r.fase === "soal" || reveal
      ? `Rebut Sawah · Soal ${r.nomor}/${r.total || r.musim.total}`
      : selesai
      ? "Rebut Sawah · Selesai"
      : `Rebut Sawah · Ronde ${r.musim.ke || 1}/${r.musim.total || r.total}`;

  return (
    <main className="game-page">
      <GameHeader
        eyebrow={eyebrow}
        title={session.title}
        sessionId={session.id}
        onBack={() => navigate(arena.beranda)}
        rightSlot={
          r.fase === "soal" ? (
            <TimerRing seconds={r.sisa} />
          ) : selesai ? (
            <button type="button" className="sb-button secondary sm" onClick={() => setLihatPapan(false)}>
              Lihat podium
            </button>
          ) : null
        }
      />

      <div className="territory-layout">
        <section className="sb-card territory-board-card">
          <span className="sb-eyebrow">
            {selesai
              ? "Permainan Selesai"
              : r.fase === "pilih"
              ? "Giliran memilih petak"
              : reveal
              ? "Hasil perebutan petak"
              : "Memperebutkan petak"}
          </span>
          <h2 className="territory-turn-title">
            {selesai ? winnerText : timAktifNama}
          </h2>
          <p className="sb-subtitle territory-turn-sub">
            {selesai
              ? "Rekap akhir papan sawah tercatat di laporan."
              : r.fase === "pilih"
              ? `Kapten ${r.kapten?.nama || "-"} memilih petak di HP (atau klik petak target di papan).`
              : petakDipilih
              ? `Target: baris ${petakDipilih.baris + 1}, kolom ${petakDipilih.kolom + 1} (${petakDipilih.index === 12 ? "Lumbung Padi · " : ""}${petakDipilih.nilai} poin)`
              : "Soal sedang berlangsung untuk tim aktif."}
          </p>

          <div className="territory-board" aria-label="Papan petak 5 kali 5">
            {r.petak.map((cell) => {
              const owner = cell.pemilik;
              const bisaDipilih = r.fase === "pilih" && owner?.timId !== timAktifId;
              const isTarget = r.selectedIndex === cell.index && (r.fase === "soal" || reveal);
              const isLumbung = cell.index === 12 && !owner;
              return (
                <button
                  type="button"
                  key={cell.index}
                  className={`territory-cell${owner ? ` team-${owner.timId.toLowerCase()}` : ""}${
                    bisaDipilih ? " can-claim" : ""
                  }${isTarget ? " is-target" : ""}${isLumbung ? " is-lumbung" : ""}`}
                  onClick={() => r.pilihPetak(cell.index)}
                  disabled={!bisaDipilih}
                  aria-label={
                    owner
                      ? `Petak ${cell.index + 1}, milik Tim ${owner.timId}, ${cell.nilai} poin`
                      : `Petak ${cell.index + 1}${cell.index === 12 ? " Lumbung Padi" : ""}, ${cell.nilai} poin`
                  }
                >
                  {owner ? owner.timId : cell.index === 12 ? "500" : ""}
                </button>
              );
            })}
          </div>

          {r.galat && (
            <p className="sb-alert error" role="alert">
              {r.galat}
            </p>
          )}
          {!r.galat && reveal && r.hasilTim && (
            <p className={`sb-alert ${r.hasilTim.benar ? "success" : "info"}`} role="status">
              {r.hasilTim.benar
                ? `${r.hasilTim.nama} menjawab benar dan merebut petak (${petakDipilih ? petakDipilih.nilai : 100} poin)!`
                : `Jawaban ${r.hasilTim.nama} kurang tepat. Petak belum berhasil direbut.`}
            </p>
          )}
        </section>

        <aside className="territory-aside">
          {r.fase === "pilih" ? (
            <section className="sb-card territory-question-card">
              <span className="sb-eyebrow territory-question-eyebrow">Menunggu petak dipilih</span>
              <h3 className="territory-question-text" style={{ marginBottom: 8 }}>
                Giliran {timAktifNama}
              </h3>
              <p className="sb-subtitle" style={{ margin: 0 }}>
                Kapten tim ({r.kapten?.nama || "-"}) dapat memilih petak kosong atau milik lawan lewat aplikasi siswa, atau host dapat memilihkan langsung di papan sebelah kiri.
              </p>
            </section>
          ) : r.soal ? (
            <section className="sb-card territory-question-card">
              <span className="sb-eyebrow territory-question-eyebrow">
                Soal untuk {timAktifNama}
                <QuestionTypeTag question={r.soal} />
              </span>
              <h3 className="territory-question-text">{r.soal.question}</h3>
              <div className="territory-options">
                {r.soal.options.map((option) => (
                  <OptionCard
                    key={option.key}
                    option={option}
                    revealed={reveal}
                    correctKey={r.soal.answer}
                    count={reveal ? r.distribusi?.[option.key] : undefined}
                    disabled
                  />
                ))}
              </div>

              {reveal ? (
                <div style={{ display: "grid", gap: 10, marginTop: 12 }}>
                  {r.soal.explanation && (
                    <div className="host-explanation" role="status" style={{ marginTop: 0 }}>
                      <strong>Pembahasan ({r.soal.answerLabel}):</strong> {r.soal.explanation}
                    </div>
                  )}
                  <button type="button" className="sb-button" style={{ width: "100%" }} onClick={r.lanjut}>
                    {r.nomor >= r.total ? "Selesai & Lihat Podium" : "Giliran berikutnya"}
                  </button>
                </div>
              ) : (
                <div className="kuis-progress" role="status" aria-live="polite" style={{ marginTop: 12 }}>
                  <div className="kuis-progress-text">
                    <strong>{r.sudahMenjawab}</strong>
                    {r.jumlahPemain > 0 ? ` dari ${r.jumlahPemain}` : ""} anggota tim sudah menjawab
                  </div>
                  {r.jumlahPemain > 0 && (
                    <div className="kuis-progress-bar" aria-hidden="true">
                      <span style={{ width: `${persenMenjawab}%` }} />
                    </div>
                  )}
                  <button type="button" className="sb-button secondary" onClick={r.buka}>
                    Buka jawaban
                  </button>
                </div>
              )}
            </section>
          ) : null}

          <Leaderboard title="Poin petak tim" rows={leaderboardRows} />
        </aside>
      </div>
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
