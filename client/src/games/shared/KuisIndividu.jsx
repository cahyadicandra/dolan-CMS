// Pembuat: Audy. Tampilan kuis individu untuk smartboard / mode presentasi.
// Dipakai Speed Clash (variant "speed"), host view ("host"), dan Coin Wager ("koin").
//
// Fase soal   : layar bersih — soal, opsi, timer, jumlah siswa yang sudah menjawab.
// Fase reveal : kunci disorot + sebaran jawaban, lalu peringkat dengan poin ronde ini.
import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { useArenaPaths } from '../../context/arena';
import { finishSession, getSessionData, MODE_DEMO, subscribeSmartboardData } from '../../services/smartboard/smartboardService';
import { GameHeader, OptionCard, QuestionTypeTag, SessionPodium, TimerRing } from './GameShared';
import { useRondeKuis } from './useRondeKuis';
import { useRondeKuisServer } from './useRondeKuisServer';
import PeringkatBergerak from './PeringkatBergerak';

// Mode dummy: ronde & jawaban siswa disimulasikan di browser. Mode API: wasit di server (socket).
const useRonde = MODE_DEMO ? useRondeKuis : useRondeKuisServer;

const VARIAN = {
  speed: { label: 'Speed Clash', mode: 'kecepatan', satuan: 'poin' },
  host: { label: 'Kuis', mode: 'kecepatan', satuan: 'poin' },
  koin: { label: 'Coin Wager', mode: 'koin', satuan: 'koin' },
};

// keterangan kenapa jawaban dibuka
const LABEL_ALASAN = {
  semua_menjawab: 'Semua siswa sudah menjawab',
  waktu_habis: 'Waktu habis',
  host: 'Dibuka host',
};

function formatDetik(d) {
  return `${String(d).replace('.', ',')} dtk`;
}

function Ronde({ session, questions, players, varian }) {
  const navigate = useNavigate();
  const arena = useArenaPaths();
  const cfg = VARIAN[varian];
  const r = useRonde({ sesiId: session.id, questions, players, mode: cfg.mode });

  // Simpan hasil per siswa ke laporan saat permainan selesai
  useEffect(() => {
    if (r.fase === 'selesai') finishSession(session.id, r.peringkat);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [r.fase]);

  if (r.fase === 'selesai') {
    return (
      <main className="game-page">
        <SessionPodium
          title={`${cfg.label} · ${session.title}`}
          subtitle={`${players.length} siswa · ${r.total || questions.length} soal selesai`}
          rows={r.peringkat}
          satuan={cfg.satuan}
          onBack={() => navigate(arena.beranda)}
        />
      </main>
    );
  }

  // Mode API: menunggu soal pertama dari server (atau server menolak, mis. template belum didukung)
  if (!r.soal) {
    return (
      <main className="game-page">
        <section className="sb-card sb-podium">
          <span className="sb-eyebrow">{cfg.label}</span>
          <h1 className="sb-title" style={{ fontSize: 30 }}>{r.galat ? 'Permainan belum bisa dimulai' : 'Menyiapkan soal...'}</h1>
          <p className="sb-subtitle" style={{ marginBottom: 20 }}>
            {r.galat || 'Menghubungkan layar ini ke server permainan.'}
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

  const { soal, hasilRonde } = r;
  const reveal = r.fase === 'reveal';
  const persenMenjawab = r.jumlahPemain ? Math.round((r.sudahMenjawab / r.jumlahPemain) * 100) : 0;
  const deltaById = Object.fromEntries((hasilRonde?.per || []).map((p) => [p.id, p]));

  return (
    <main className="game-page">
      <GameHeader
        eyebrow={`${cfg.label} · Soal ${r.nomor}/${r.total}`}
        title={session.title}
        sessionId={session.id}
        onBack={() => navigate(arena.beranda)}
        rightSlot={!reveal ? <TimerRing seconds={r.sisa} /> : null}
      />

      <div className={`kuis-layout${reveal ? ' is-reveal' : ''}`}>
        <section className="sb-card kuis-soal">
          <div className="kuis-soal-head">
            <QuestionTypeTag question={soal} />
            {varian === 'koin' && !reveal && <span className="kuis-hint">Siswa memasang taruhan koin, lalu menjawab</span>}
          </div>
          <h2 className="kuis-teks">{soal.question}</h2>

          <div className="options-grid">
            {soal.options.map((option) => (
              <OptionCard
                key={option.key}
                option={option}
                revealed={reveal}
                correctKey={soal.answer}
                count={reveal ? hasilRonde.distribusi[option.key] : undefined}
                disabled
              />
            ))}
          </div>

          {reveal ? (
            soal.explanation && (
              <div className="host-explanation" role="status">
                <strong>Pembahasan ({soal.answerLabel}):</strong> {soal.explanation}
              </div>
            )
          ) : (
            <div className="kuis-progress" role="status" aria-live="polite">
              <div className="kuis-progress-text">
                <strong>{r.sudahMenjawab}</strong> dari {r.jumlahPemain} siswa sudah menjawab
              </div>
              <div className="kuis-progress-bar" aria-hidden="true">
                <span style={{ width: `${persenMenjawab}%` }} />
              </div>
              <button type="button" className="sb-button secondary" onClick={() => r.buka('host')}>
                Buka jawaban
              </button>
            </div>
          )}
        </section>

        {reveal && (
          <aside className="sb-card kuis-peringkat" aria-label="Peringkat setelah soal ini">
            <div className="kuis-peringkat-head">
              <span className="sb-eyebrow">Peringkat</span>
              <span className={`kuis-alasan is-${hasilRonde.alasan}`}>{LABEL_ALASAN[hasilRonde.alasan]}</span>
            </div>

            {hasilRonde.tercepat ? (
              <p className="kuis-tercepat">
                {cfg.mode === 'koin' ? 'Taruhan terbesar yang benar' : 'Tercepat benar'}:{' '}
                <strong>{hasilRonde.tercepat.nama}</strong>
                {cfg.mode === 'koin'
                  ? ` · +${hasilRonde.tercepat.delta} koin`
                  : ` · ${formatDetik(hasilRonde.tercepat.detik)} · +${hasilRonde.tercepat.delta}`}
              </p>
            ) : (
              <p className="kuis-tercepat">Belum ada yang menjawab benar di soal ini.</p>
            )}

            <PeringkatBergerak
              sebelum={hasilRonde.sebelum}
              sesudah={r.peringkat}
              deltaById={deltaById}
              satuan={cfg.satuan}
            />

            <button type="button" className="sb-button kuis-next" onClick={r.lanjut}>
              {r.nomor >= r.total ? 'Lihat hasil akhir' : 'Soal berikutnya →'}
            </button>
          </aside>
        )}
      </div>

      {r.galat && <p className="sb-alert info" style={{ margin: '12px auto', maxWidth: 720 }}>{r.galat}</p>}

      {import.meta.env.DEV && MODE_DEMO && (
        <p className="kuis-demo-note">Demo: jawaban siswa disimulasikan sampai aplikasi siswa tersedia.</p>
      )}
    </main>
  );
}

export default function KuisIndividu({ varian = 'speed' }) {
  const { sessionId } = useParams();
  const arena = useArenaPaths();
  const [data, setData] = useState(() => getSessionData(sessionId));
  // mode API: data sesi datang dari server, halaman diberi tahu saat cache terisi
  useEffect(() => {
    setData(getSessionData(sessionId));
    if (MODE_DEMO) return undefined;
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

  // mode API: soal tidak dimuat di awal (dikirim server satu per satu)
  if (!data.session || (MODE_DEMO && data.questions.length === 0)) {
    return <Navigate to={arena.beranda} replace />;
  }

  // Permainan individu butuh siswa yang sudah gabung lewat lobi
  // mode API: sesi yang sudah berjalan tetap dibuka walau daftar pemain belum termuat (konek ulang)
  if (data.players.length === 0 && (MODE_DEMO || data.status === 'siap')) {
    return (
      <main className="game-page">
        <section className="sb-card sb-podium">
          <span className="sb-eyebrow">Belum ada pemain</span>
          <h1 className="sb-title" style={{ fontSize: 30 }}>Siswa belum bergabung</h1>
          <p className="sb-subtitle" style={{ marginBottom: 20 }}>
            Buka lobi dulu supaya siswa bisa scan QR dan bergabung, lalu mulai permainan dari sana.
          </p>
          <Link to={arena.lobi(sessionId)} className="sb-button" style={{ textDecoration: 'none', display: 'inline-block' }}>
            Buka lobi
          </Link>
        </section>
      </main>
    );
  }

  return <Ronde session={data.session} questions={data.questions} players={data.players} varian={varian} />;
}
