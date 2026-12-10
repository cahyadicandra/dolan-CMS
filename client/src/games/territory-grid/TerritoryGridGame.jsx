// Pembuat: Audy. Territory Grid "Rebut Sawah": permainan TIM di papan 5x5.
// Siswa yang gabung di lobi dibagi ke 2–4 tim sungai (Komering, Ogan, Lematang, Musi).
// Mode server: kapten memilih petak (sawah:pick) -> soal tampil -> anggota tim menjawab (suara terbanyak)
// -> jawaban dibuka (answer:result) & petak berpindah pemilik (sawah:update).
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { useArenaPaths } from "../../context/arena";
import {
  bagiTim,
  finishSession,
  getSessionData,
  MODE_DEMO,
  subscribeSmartboardData,
} from "../../services/smartboard/smartboardService";
import {
  GameHeader,
  Leaderboard,
  MaskotAvatar,
  OptionCard,
  QuestionTypeTag,
  SessionPodium,
  TimerRing,
} from "../shared/GameShared";
import { isJawabanBenar } from "../../utils/soal";
import { useSawahServer } from "./useSawahServer";

const JUMLAH_PETAK = 25;
const LUMBUNG_INDEX = 12;

const LABEL_ALASAN = {
  semua_menjawab: "Semua anggota tim sudah menjawab",
  waktu_habis: "Waktu habis",
  host: "Dibuka host",
};

function formatJawabanTim(jawaban) {
  if (Array.isArray(jawaban)) return jawaban.length ? jawaban.join(", ") : "Tidak ada jawaban";
  return jawaban || "Tidak ada jawaban";
}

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

function PapanServer({ session, players }) {
  const navigate = useNavigate();
  const arena = useArenaPaths();
  const s = useSawahServer({ sesiId: session.id, players });
  const [lihatPapan, setLihatPapan] = useState(false);

  const sawah = s.sawah;
  const timGiliran = sawah?.timGiliran;
  const kapten = sawah?.kapten;
  const musim = sawah?.musim;
  const petak = sawah?.petak || [];
  const targetIndex = sawah?.index ?? null;
  const targetPetak = targetIndex !== null ? petak.find((p) => p.index === targetIndex) : null;

  const leaderboardTimRows = useMemo(
    () =>
      (s.timSkor || []).map((t) => ({
        id: t.timId,
        huruf: t.timId,
        name: `${t.nama} (${t.petak} petak)`,
        score: t.poin,
      })),
    [s.timSkor]
  );

  // Layar tunggu / gagal sebelum papan diterima dari server
  if (!sawah && s.fase !== "selesai") {
    return (
      <main className="game-page">
        <section className="sb-card sb-podium">
          <span className="sb-eyebrow">Rebut Sawah</span>
          <h1 className="sb-title" style={{ fontSize: 30 }}>
            {s.galat ? "Permainan belum bisa dimulai" : "Menyiapkan papan sawah..."}
          </h1>
          <p className="sb-subtitle" style={{ marginBottom: 20 }}>
            {s.galat || "Menghubungkan layar ini ke server permainan."}
          </p>
          {s.galat && (
            <div className="host-controls" style={{ justifyContent: "center" }}>
              <Link to={arena.lobi(session.id)} className="sb-button secondary" style={{ textDecoration: "none" }}>
                Kembali ke Lobi
              </Link>
              <button type="button" className="sb-button" onClick={() => navigate(arena.beranda)}>
                {arena.labelKembali}
              </button>
            </div>
          )}
        </section>
      </main>
    );
  }

  // Fase selesai: podium tim + daftar peringkat pemain
  if (s.fase === "selesai" && !lihatPapan) {
    const urut = [...(s.timSkor || [])].sort((a, b) => b.poin - a.poin);
    const seri = urut.length >= 2 && urut[0].poin > 0 && urut[0].poin === urut[1].poin;
    const subtitle = !s.juara
      ? "Permainan selesai tanpa pemenang."
      : seri
      ? `Pertandingan Seri (${s.juara.poin} poin)!`
      : `${s.juara.nama} menang dengan ${s.juara.poin} poin!`;

    return (
      <main className="game-page">
        <SessionPodium
          title={`Rebut Sawah · ${session.title}`}
          subtitle={subtitle}
          rows={leaderboardTimRows}
          satuan="poin"
          onBack={() => navigate(arena.beranda)}
          extraActions={
            petak.length > 0 && (
              <button type="button" className="sb-button secondary" onClick={() => setLihatPapan(true)}>
                Lihat papan
              </button>
            )
          }
        >
          {s.pemainPeringkat.length > 0 && (
            <div className="sawah-pemain-akhir" aria-label="Peringkat individu pemain">
              <span className="sb-eyebrow">Peringkat Pemain</span>
              <ol className="sawah-pemain-list">
                {s.pemainPeringkat.map((p, i) => (
                  <li key={p.id}>
                    <span className="leaderboard-rank">{i + 1}</span>
                    <MaskotAvatar maskot={p.maskot} nama={p.name} size="sm" />
                    <span className="podium-rest-nama">{p.name}</span>
                    <span className="sawah-pemain-benar">{p.correct} benar</span>
                    <span className="podium-rest-skor">{p.score} poin</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </SessionPodium>
      </main>
    );
  }

  const isPilih = s.fase === "pilih";
  const isSoal = s.fase === "soal";
  const isReveal = s.fase === "reveal";
  const isSelesai = s.fase === "selesai";
  const timHasil = s.hasilRonde?.tim;
  const giliranTerakhir = Boolean(musim && musim.ke >= musim.total);
  const persenMenjawab = s.jumlahAnggota ? Math.min(100, Math.round((s.sudahMenjawab / s.jumlahAnggota) * 100)) : 0;

  let eyebrowHeader = "Rebut Sawah";
  if (musim?.total) eyebrowHeader = `Rebut Sawah · Giliran ${musim.ke}/${musim.total}`;
  if (isSelesai) eyebrowHeader = "Rebut Sawah · Selesai";

  return (
    <main className="game-page">
      <GameHeader
        eyebrow={eyebrowHeader}
        title={session.title}
        sessionId={session.id}
        onBack={() => navigate(arena.beranda)}
        rightSlot={
          isSoal ? (
            <TimerRing seconds={s.sisa} />
          ) : isSelesai ? (
            <button type="button" className="sb-button secondary sm" onClick={() => setLihatPapan(false)}>
              Kembali ke Podium
            </button>
          ) : timGiliran ? (
            <span className={`sawah-tim-pill team-${timGiliran.timId.toLowerCase()}`}>
              {timGiliran.nama}
            </span>
          ) : null
        }
      />

      <div className="territory-layout">
        <section className="sb-card" style={{ padding: 24, textAlign: "center" }}>
          <span className="sb-eyebrow">
            {isSelesai
              ? "Hasil Papan Akhir"
              : isPilih
              ? "Tahap Pilih Petak"
              : isSoal
              ? `Perebutan Petak · ${targetPetak?.nilai ?? 100} poin`
              : "Hasil Giliran"}
          </span>

          <h2 style={{ margin: "6px 0 4px", color: "var(--sb-text)" }}>
            {isSelesai
              ? s.juara
                ? `${s.juara.nama} Memimpin Papan`
                : "Permainan Selesai"
              : timGiliran?.nama || "-"}
          </h2>

          <p className="sb-subtitle" style={{ fontSize: 14 }}>
            {isSelesai
              ? "Papan akhir 5×5 Rebut Sawah."
              : isPilih
              ? `Kapten ${timGiliran?.nama} (${kapten?.nama || "-"}) sedang memilih petak di HP…`
              : isSoal
              ? targetIndex === LUMBUNG_INDEX
                ? `Memperebutkan 🌾 Lumbung Padi (500 poin) · Anggota ${timGiliran?.nama} menjawab dari HP`
                : `Memperebutkan petak baris ${(targetPetak?.baris ?? 0) + 1} kolom ${(targetPetak?.kolom ?? 0) + 1} (${targetPetak?.nilai ?? 100} poin)`
              : timHasil
              ? timHasil.benar
                ? `${timHasil.nama} berhasil merebut petak!`
                : `${timHasil.nama} belum berhasil merebut petak.`
              : "Menunggu giliran berikutnya."}
          </p>

          <div className="territory-board" aria-label="Papan petak 5 kali 5">
            {petak.map((cell) => {
              const owner = cell.pemilik;
              const isLumbung = cell.index === LUMBUNG_INDEX;
              const isTarget = targetIndex === cell.index && (isSoal || isReveal);
              const isCaptured = isReveal && Boolean(timHasil?.benar) && timHasil?.index === cell.index;
              const milikTimGiliran = Boolean(timGiliran && owner?.timId === timGiliran.timId);
              const bisaDipilihHost = isPilih && !milikTimGiliran;

              return (
                <button
                  type="button"
                  key={cell.index}
                  className={[
                    "territory-cell",
                    owner ? `team-${owner.timId.toLowerCase()}` : "",
                    isLumbung ? "is-lumbung" : "",
                    bisaDipilihHost ? "can-claim" : "",
                    isTarget ? "is-target" : "",
                    isCaptured ? "is-captured" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  onClick={() => s.pilihPetak(cell.baris, cell.kolom)}
                  disabled={!bisaDipilihHost}
                  title={
                    bisaDipilihHost
                      ? `Pilih petak (${cell.baris + 1}, ${cell.kolom + 1}) — ${cell.nilai} poin`
                      : undefined
                  }
                  aria-label={
                    owner
                      ? `Petak baris ${cell.baris + 1} kolom ${cell.kolom + 1}, nilai ${cell.nilai}, milik Tim ${owner.label}`
                      : `Petak baris ${cell.baris + 1} kolom ${cell.kolom + 1}, nilai ${cell.nilai}, kosong`
                  }
                >
                  {owner ? (
                    <span className="territory-cell-owner">{owner.label}</span>
                  ) : (
                    <span className="territory-cell-val">{isLumbung ? "🌾" : cell.nilai}</span>
                  )}
                  {isLumbung && (
                    <span className="territory-lumbung-tag" aria-hidden="true">
                      {owner ? "🌾 500" : "500"}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {s.galat && (
            <p className="sb-alert info" role="alert" style={{ cursor: "pointer" }} onClick={s.clearGalat}>
              {s.galat}
            </p>
          )}

          {!s.galat && isReveal && timHasil && (
            <p className={`sb-alert ${timHasil.benar ? "success" : "info"}`} role="status">
              {timHasil.benar
                ? `${timHasil.nama} menjawab benar (${formatJawabanTim(timHasil.jawaban)})! Petak berpindah ke ${timHasil.nama}.`
                : `${timHasil.nama} menjawab ${formatJawabanTim(timHasil.jawaban)} (kurang tepat). Petak tetap aman.`}
            </p>
          )}
        </section>

        <aside style={{ display: "grid", gap: 16 }}>
          {isPilih && (
            <section className="sb-card sawah-side-card">
              <span className="sb-eyebrow">Menunggu Kapten</span>
              <h3 style={{ margin: "8px 0 8px", color: "var(--sb-text)" }}>
                {kapten?.nama || "Kapten tim"}
              </h3>
              <p className="sb-subtitle" style={{ fontSize: 14, margin: 0 }}>
                Kapten {timGiliran?.nama} memilih petak kosong atau merebut petak lawan lewat aplikasi HP.
                Petak tengah 🌾 Lumbung Padi bernilai <strong>500 poin</strong>, petak lain 100 poin.
              </p>
              <p className="sawah-backup-hint">
                Cadangan host: jika HP kapten bermasalah, guru dapat langsung mengklik petak yang disorot di papan.
              </p>
            </section>
          )}

          {(isSoal || isReveal) && s.soal && (
            <section className="sb-card sawah-side-card">
              <div className="kuis-peringkat-head" style={{ marginBottom: 6 }}>
                <span className="sb-eyebrow" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  Soal {s.nomor}/{s.total} · {timGiliran?.nama}
                  <QuestionTypeTag question={s.soal} />
                </span>
                {isReveal && s.hasilRonde?.alasan && (
                  <span className={`kuis-alasan is-${s.hasilRonde.alasan}`}>
                    {LABEL_ALASAN[s.hasilRonde.alasan] || "Jawaban dibuka"}
                  </span>
                )}
              </div>

              <h3 style={{ margin: "8px 0 14px", color: "var(--sb-text)", lineHeight: 1.35 }}>
                {s.soal.question}
              </h3>

              <div style={{ display: "grid", gap: 10 }}>
                {s.soal.options.map((option) => (
                  <OptionCard
                    key={option.key}
                    option={option}
                    revealed={isReveal}
                    correctKey={s.soal.answer}
                    count={isReveal ? s.hasilRonde?.distribusi?.[option.key] : undefined}
                    disabled
                  />
                ))}
              </div>

              {isSoal && (
                <div className="sawah-progress" role="status" aria-live="polite">
                  <div className="sawah-progress-text">
                    <strong>{s.sudahMenjawab}</strong>
                    {s.jumlahAnggota ? ` dari ${s.jumlahAnggota}` : ""} anggota {timGiliran?.nama} sudah menjawab
                  </div>
                  <div className="kuis-progress-bar" aria-hidden="true">
                    <span style={{ width: `${persenMenjawab}%` }} />
                  </div>
                  <button type="button" className="sb-button secondary sm" onClick={s.buka}>
                    Buka jawaban
                  </button>
                </div>
              )}

              {isReveal && (
                <>
                  {s.soal.explanation && (
                    <div className="host-explanation" role="status">
                      <strong>Pembahasan ({s.soal.answerLabel}):</strong> {s.soal.explanation}
                    </div>
                  )}
                  <button
                    type="button"
                    className="sb-button kuis-next"
                    style={{ marginTop: 12 }}
                    onClick={s.lanjut}
                  >
                    {giliranTerakhir ? "Lihat hasil akhir" : "Giliran berikutnya →"}
                  </button>
                </>
              )}
            </section>
          )}

          <Leaderboard title="Skor Tim" rows={leaderboardTimRows} />
        </aside>
      </div>
    </main>
  );
}

export default function TerritoryGridGame() {
  if (MODE_DEMO) return <TerritoryGridDemo />;
  return <TerritoryGridServer />;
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
          <h1 className="sb-title" style={{ fontSize: 30 }}>Menyiapkan permainan...</h1>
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
