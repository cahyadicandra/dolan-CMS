// Pemilik: Ardy. Isi satu paket soal (satu bab): daftar soal, filter per tipe, tambah soal & buat sesi.
import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import {
  deleteSoal,
  generateSoalAi,
  getBab,
  listSoal,
  subscribeData,
  toggleReviewSoal,
} from '../../../services/dashboard/dashboardService';
import { labelBab, labelTipe, singkatanTipe, teksKunci, TIPE_SOAL } from '../../../utils/soal';
import { useConfirm } from '../../../context/ConfirmContext';

const BLOOM_LEVELS = ['C1', 'C2', 'C3', 'C4', 'C5', 'C6'];
const KESULITAN_LIST = [
  { value: 'mudah', label: 'Mudah' },
  { value: 'sedang', label: 'Sedang' },
  { value: 'sulit', label: 'Sulit' },
];
const labelKesulitan = (v) => KESULITAN_LIST.find((k) => k.value === v)?.label || v;

const PESAN_LOADING_AI = [
  'Menyusun soal dari materi...',
  'Menulis pilihan jawaban...',
  'Menyiapkan pembahasan singkat...',
  'Merapikan format soal...',
];

function LoadingSoalAi({ jumlah }) {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setIdx((i) => (i + 1) % PESAN_LOADING_AI.length);
    }, 2400);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="dash-ai-loading" role="status" aria-live="polite">
      <div className="dash-ai-tiles" aria-hidden="true">
        {['A', 'B', 'C', 'D'].map((huruf, i) => (
          <span key={huruf} className={`dash-ai-tile is-${huruf}`} style={{ animationDelay: `${i * 0.14}s` }}>
            {huruf}
          </span>
        ))}
      </div>
      <strong className="dash-ai-loading-title">Membuat {jumlah} soal...</strong>
      <p className="dash-ai-loading-sub">{PESAN_LOADING_AI[idx]}</p>
    </div>
  );
}

function ModalGenerateAi({ mapel, bab, onSukses, onTutup }) {
  const [topik, setTopik] = useState(`${mapel?.nama || ''} — ${bab?.nama || ''}`);
  const [prompt, setPrompt] = useState('');
  const [jumlah, setJumlah] = useState(5);
  const [tipeSoal, setTipeSoal] = useState('pilihan_ganda');
  const [levelBloom, setLevelBloom] = useState('C3');
  const [kesulitan, setKesulitan] = useState('sedang');
  const [durasi, setDurasi] = useState(30);
  const [generating, setGenerating] = useState(false);
  const [err, setErr] = useState('');

  const jalankan = async (e) => {
    e.preventDefault();
    if (prompt.trim().length < 5) {
      setErr('Prompt / arah soal wajib diisi (minimal 5 karakter).');
      return;
    }
    setGenerating(true);
    setErr('');
    try {
      const hasil = await generateSoalAi({
        mapelId: mapel.id,
        babId: bab.id,
        topik: topik.trim(),
        prompt: prompt.trim(),
        jumlah: Number(jumlah),
        tipeSoal,
        levelBloom,
        kesulitan,
        durasi: Number(durasi),
      });
      await onSukses(hasil?.jumlah || jumlah);
    } catch (error) {
      setErr(error.message || 'Gagal membuat soal dengan AI.');
      setGenerating(false);
    }
  };

  return (
    <div
      className="dash-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-ai-judul"
      onClick={(e) => e.target === e.currentTarget && !generating && onTutup()}
    >
      <div className="dash-modal" style={{ maxWidth: 500 }}>
        <div className="dash-modal-head">
          <h2 id="modal-ai-judul" style={{ margin: 0, fontSize: 18 }}>
            Buat soal otomatis (AI)
          </h2>
          <button
            type="button"
            className="dash-btn dash-btn-secondary dash-btn-sm"
            onClick={onTutup}
            disabled={generating}
          >
            Tutup
          </button>
        </div>

        {generating ? (
          <LoadingSoalAi jumlah={jumlah} />
        ) : (
        <form onSubmit={jalankan} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {err && (
            <div className="dash-alert-error" role="alert">
              {err}
            </div>
          )}

          <div className="dash-field">
            <label className="dash-label" htmlFor="ai-topik">
              Topik / materi
            </label>
            <input
              id="ai-topik"
              className="dash-input"
              value={topik}
              onChange={(e) => setTopik(e.target.value)}
              placeholder="Contoh: Barisan aritmetika dalam kehidupan sehari-hari"
              required
            />
          </div>

          <div className="dash-field">
            <label className="dash-label" htmlFor="ai-prompt">
              Prompt / arah soal *
            </label>
            <textarea
              id="ai-prompt"
              className="dash-input"
              rows={4}
              style={{ resize: 'vertical', minHeight: 96, fontFamily: 'inherit', paddingTop: 10, paddingBottom: 10 }}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Contoh: Fokus pada soal cerita penerapan kehidupan sehari-hari untuk kelas XI, gunakan angka bulat sederhana, tingkat analisis, dan berikan pembahasan langkah demi langkah."
              minLength={5}
              required
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div className="dash-field">
              <label className="dash-label" htmlFor="ai-jumlah">
                Jumlah soal
              </label>
              <select
                id="ai-jumlah"
                className="dash-select"
                value={jumlah}
                onChange={(e) => setJumlah(Number(e.target.value))}
              >
                {[1, 3, 5, 8, 10].map((n) => (
                  <option key={n} value={n}>{n} soal</option>
                ))}
              </select>
            </div>

            <div className="dash-field">
              <label className="dash-label" htmlFor="ai-durasi">
                Durasi (detik)
              </label>
              <input
                id="ai-durasi"
                type="number"
                className="dash-input"
                min={10}
                max={300}
                value={durasi}
                onChange={(e) => setDurasi(e.target.value)}
                required
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div className="dash-field">
              <label className="dash-label" htmlFor="ai-tipe">
                Tipe soal
              </label>
              <select
                id="ai-tipe"
                className="dash-select"
                value={tipeSoal}
                onChange={(e) => setTipeSoal(e.target.value)}
              >
                {TIPE_SOAL.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>

            <div className="dash-field">
              <label className="dash-label" htmlFor="ai-kesulitan">
                Kesulitan
              </label>
              <select
                id="ai-kesulitan"
                className="dash-select"
                value={kesulitan}
                onChange={(e) => setKesulitan(e.target.value)}
              >
                {KESULITAN_LIST.map((k) => (
                  <option key={k.value} value={k.value}>{k.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="dash-field">
            <label className="dash-label" htmlFor="ai-bloom">
              Level Bloom
            </label>
            <select
              id="ai-bloom"
              className="dash-select"
              value={levelBloom}
              onChange={(e) => setLevelBloom(e.target.value)}
            >
              {BLOOM_LEVELS.map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
            <button type="button" className="dash-btn dash-btn-secondary" onClick={onTutup} disabled={generating}>
              Batal
            </button>
            <button type="submit" className="dash-btn dash-btn-primary" disabled={generating}>
              Buat soal sekarang
            </button>
          </div>
        </form>
        )}
      </div>
    </div>
  );
}

export default function PaketSoalPage() {
  const confirm = useConfirm();
  const { babId } = useParams();
  const [info, setInfo] = useState(undefined);
  const [semua, setSemua] = useState([]);
  const [soalList, setSoalList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [bukaAi, setBukaAi] = useState(false);
  const [suksesAi, setSuksesAi] = useState('');
  const [sibukMassal, setSibukMassal] = useState(false);
  const [filters, setFilters] = useState({ tipeSoal: '', levelBloom: '', kesulitan: '', statusReview: '', query: '' });

  const muatSemua = useCallback(async () => {
    try {
      const [babInfo, semuaSoal, terfilter] = await Promise.all([
        getBab(babId),
        listSoal({ babId }),
        listSoal({ ...filters, babId }),
      ]);
      setInfo(babInfo);
      setSemua(semuaSoal || []);
      setSoalList(terfilter || []);
      setError('');
    } catch (err) {
      setError(err.message || 'Gagal memuat soal.');
    } finally {
      setLoading(false);
    }
  }, [babId, filters]);

  useEffect(() => {
    muatSemua();
  }, [muatSemua]);

  // render ulang saat data berubah (soal ditambah/diubah/dihapus)
  useEffect(() => subscribeData(muatSemua), [muatSemua]);

  if (info === null && !loading) return <Navigate to="/dashboard/bank-soal" replace />;

  const bab = info?.bab;
  const mapel = info?.mapel;
  const siapMain = semua.filter((s) => s.statusReview === 'direview').length;
  const jumlahDraft = semua.length - siapMain;

  const toggleReview = async (soal) => {
    try {
      const statusBerikutnya = soal.statusReview === 'direview' ? 'draft' : 'direview';
      await toggleReviewSoal(soal.id, statusBerikutnya);
      await muatSemua();
    } catch (err) {
      setError(err.message || 'Gagal mengubah status review.');
    }
  };

  const hapus = async (id) => {
    const ok = await confirm({
      title: 'Hapus soal?',
      message: 'Soal ini akan dihapus dari paket dan tidak bisa dikembalikan.',
      confirmLabel: 'Hapus soal',
      danger: true,
    });
    if (!ok) return;
    try {
      await deleteSoal(id);
      await muatSemua();
    } catch (err) {
      setError(err.message || 'Gagal menghapus soal.');
    }
  };

  const reviewSemua = async () => {
    const daftarDraft = semua.filter((s) => s.statusReview !== 'direview');
    if (!daftarDraft.length) return;
    const ok = await confirm({
      title: 'Review semua soal?',
      message: `${daftarDraft.length} soal draft di paket ini akan ditandai siap main (direview).`,
      confirmLabel: 'Review semua',
    });
    if (!ok) return;
    setSibukMassal(true);
    setError('');
    setSuksesAi('');
    try {
      await Promise.all(daftarDraft.map((s) => toggleReviewSoal(s.id, 'direview')));
      setSuksesAi(`${daftarDraft.length} soal berhasil ditandai direview.`);
      await muatSemua();
    } catch (err) {
      setError(err.message || 'Gagal me-review semua soal.');
    } finally {
      setSibukMassal(false);
    }
  };

  const hapusSemua = async () => {
    if (!semua.length) return;
    const ok = await confirm({
      title: 'Hapus semua soal?',
      message: `${semua.length} soal di paket ini akan dihapus. Soal yang sudah dipakai di sesi atau latihan tidak akan ikut terhapus.`,
      confirmLabel: 'Hapus semua',
      danger: true,
    });
    if (!ok) return;
    setSibukMassal(true);
    setError('');
    setSuksesAi('');
    try {
      const hasil = await Promise.allSettled(semua.map((s) => deleteSoal(s.id)));
      const berhasil = hasil.filter((r) => r.status === 'fulfilled').length;
      const gagalCount = hasil.length - berhasil;
      if (gagalCount > 0) {
        setError(`${berhasil} soal dihapus. ${gagalCount} soal tidak bisa dihapus karena sudah dipakai sesi/latihan.`);
      } else {
        setSuksesAi(`${berhasil} soal berhasil dihapus dari paket.`);
      }
      await muatSemua();
    } finally {
      setSibukMassal(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <nav className="dash-breadcrumb" aria-label="Lokasi">
        <Link to="/dashboard/bank-soal">Bank soal</Link>
        <span aria-hidden="true">/</span>
        <span>{mapel?.nama || '…'}</span>
      </nav>

      <div className="dash-page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="dash-page-title">{bab ? labelBab(bab) : 'Memuat paket...'}</h1>
          <p className="dash-page-subtitle">
            {loading ? 'Memuat soal...' : `${semua.length} soal · ${siapMain} siap main (sudah direview)`}
          </p>
        </div>
        {bab && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="dash-btn dash-btn-secondary"
              onClick={() => {
                setSuksesAi('');
                setBukaAi(true);
              }}
            >
              Buat soal AI
            </button>
            <Link to={`/dashboard/sesi-game?bab=${bab.id}`} className="dash-btn dash-btn-secondary">
              Buat sesi dari paket ini
            </Link>
            <Link to={`/dashboard/bank-soal/tambah?bab=${bab.id}`} className="dash-btn dash-btn-primary">
              Tambah soal
            </Link>
          </div>
        )}
      </div>

      {suksesAi && <div className="dash-alert-success" role="status">{suksesAi}</div>}
      {error && <div className="dash-alert-error" role="alert">{error}</div>}

      {/* Tab tipe soal + aksi massal */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <div className="dash-tabs" role="tablist" aria-label="Filter tipe soal">
          {[{ value: '', label: 'Semua' }, ...TIPE_SOAL].map((t) => {
            const jumlah = t.value ? semua.filter((s) => s.tipeSoal === t.value).length : semua.length;
            return (
              <button
                key={t.value || 'semua'}
                type="button"
                role="tab"
                aria-selected={filters.tipeSoal === t.value}
                className={`dash-tab ${filters.tipeSoal === t.value ? 'is-active' : ''}`}
                onClick={() => setFilters((f) => ({ ...f, tipeSoal: t.value }))}
              >
                {t.label}
                <span>{jumlah}</span>
              </button>
            );
          })}
        </div>

        {semua.length > 0 && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {jumlahDraft > 0 && (
              <button
                type="button"
                className="dash-btn dash-btn-secondary dash-btn-sm"
                onClick={reviewSemua}
                disabled={sibukMassal}
              >
                Review semua ({jumlahDraft})
              </button>
            )}
            <button
              type="button"
              className="dash-btn dash-btn-danger dash-btn-sm"
              onClick={hapusSemua}
              disabled={sibukMassal}
            >
              Hapus semua
            </button>
          </div>
        )}
      </div>

      <div className="dash-card dash-filter-bar">
        <input
          type="text"
          className="dash-input"
          placeholder="Cari teks soal..."
          value={filters.query}
          onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))}
          aria-label="Cari teks soal"
        />
        <select
          className="dash-select"
          value={filters.levelBloom}
          onChange={(e) => setFilters((f) => ({ ...f, levelBloom: e.target.value }))}
          aria-label="Filter level Bloom"
        >
          <option value="">Semua Bloom</option>
          {BLOOM_LEVELS.map((lvl) => (
            <option key={lvl} value={lvl}>
              {lvl}
            </option>
          ))}
        </select>
        <select
          className="dash-select"
          value={filters.kesulitan}
          onChange={(e) => setFilters((f) => ({ ...f, kesulitan: e.target.value }))}
          aria-label="Filter kesulitan"
        >
          <option value="">Semua kesulitan</option>
          {KESULITAN_LIST.map((k) => (
            <option key={k.value} value={k.value}>
              {k.label}
            </option>
          ))}
        </select>
        <select
          className="dash-select"
          value={filters.statusReview}
          onChange={(e) => setFilters((f) => ({ ...f, statusReview: e.target.value }))}
          aria-label="Filter status review"
        >
          <option value="">Semua status</option>
          <option value="direview">Sudah direview</option>
          <option value="draft">Perlu review</option>
        </select>
      </div>

      <div className="dash-card dash-table-wrap" style={{ padding: 0 }}>
        <table className="dash-table">
          <thead>
            <tr>
              <th>Pertanyaan</th>
              <th>Tipe</th>
              <th>Bloom</th>
              <th>Kesulitan</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', color: 'var(--dash-muted)', padding: 28 }}>
                  Memuat daftar soal...
                </td>
              </tr>
            ) : soalList.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', color: 'var(--dash-muted)', padding: 28 }}>
                  {semua.length === 0 && bab ? (
                    <>
                      Paket ini belum punya soal.{' '}
                      <Link to={`/dashboard/bank-soal/tambah?bab=${bab.id}`}>Tambah soal pertama</Link>
                    </>
                  ) : (
                    'Tidak ada soal yang cocok dengan filter.'
                  )}
                </td>
              </tr>
            ) : (
              soalList.map((soal) => (
                <tr key={soal.id}>
                  <td style={{ minWidth: 260 }}>
                    <div style={{ fontWeight: 600, marginBottom: 4 }}>{soal.teks}</div>
                    <div style={{ fontSize: 11, color: 'var(--dash-muted)' }}>
                      Kunci: <strong>{teksKunci(soal)}</strong> · Durasi: {soal.durasi} dtk
                    </div>
                  </td>
                  <td>
                    <span className={`dash-badge dash-tipe-${soal.tipeSoal}`} title={labelTipe(soal.tipeSoal)}>
                      {singkatanTipe(soal.tipeSoal)}
                    </span>
                  </td>
                  <td>
                    <span className="dash-badge dash-badge-primary">{soal.levelBloom}</span>
                  </td>
                  <td>
                    <span
                      className={`dash-badge ${
                        soal.kesulitan === 'sulit' ? 'dash-badge-warning' : soal.kesulitan === 'mudah' ? 'dash-badge-success' : ''
                      }`}
                    >
                      {labelKesulitan(soal.kesulitan)}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className={`dash-badge ${soal.statusReview === 'direview' ? 'dash-badge-success' : 'dash-badge-warning'}`}
                      style={{ cursor: 'pointer' }}
                      onClick={() => toggleReview(soal)}
                      title="Klik untuk mengubah status review"
                    >
                      {soal.statusReview === 'direview' ? 'Sudah direview' : 'Perlu review'}
                    </button>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <Link to={`/dashboard/bank-soal/edit/${soal.id}`} className="dash-btn dash-btn-secondary dash-btn-sm">
                        Edit
                      </Link>
                      <button type="button" className="dash-btn dash-btn-danger dash-btn-sm" onClick={() => hapus(soal.id)}>
                        Hapus
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {bukaAi && mapel && bab && (
        <ModalGenerateAi
          mapel={mapel}
          bab={bab}
          onSukses={async (jml) => {
            setBukaAi(false);
            setSuksesAi(`${jml} soal AI berhasil ditambahkan sebagai draft. Silakan review sebelum dimainkan.`);
            await muatSemua();
          }}
          onTutup={() => setBukaAi(false)}
        />
      )}
    </div>
  );
}
