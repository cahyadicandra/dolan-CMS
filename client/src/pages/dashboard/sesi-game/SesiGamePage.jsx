// Pemilik: Ardy. Halaman Buat Sesi Game + Hubungkan Smartboard.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Ikon from '../../../components/dashboard/Ikon';
import QrScannerModal from '../../../components/dashboard/QrScannerModal';
import {
  connectSmartboard,
  createSesiGame,
  disconnectSmartboard,
  getReferensiMateri,
  listTemplates,
  getSmartboardStatus,
  hitungSoalSiap,
  subscribeData,
} from '../../../services/dashboard/dashboardService';
import { labelBab, PILIHAN_DURASI } from '../../../utils/soal';

export default function SesiGamePage() {
  const [searchParams] = useSearchParams();
  const initialTemplate = searchParams.get('template') || 'speed_clash';
  const babParam = searchParams.get('bab');

  const [referensi, setReferensi] = useState({ mapel: [], bab: [], kelas: [] });
  const [templates, setTemplates] = useState([]);
  const [smartboard, setSmartboard] = useState({ id: null, nama: '', terhubung: false });
  const [kodePairing, setKodePairing] = useState('');
  const [pairingMsg, setPairingMsg] = useState('');
  const [pairingErr, setPairingErr] = useState('');
  const [scannerOpen, setScannerOpen] = useState(false);

  const [form, setForm] = useState({
    nama: '',
    kelasId: '',
    mapelId: '',
    babId: '',
    jumlahSoal: 10,
    durasiSoal: null,
    template: initialTemplate,
    mode: 'latihan',
  });
  const [createdSesi, setCreatedSesi] = useState(null);
  const navigate = useNavigate();
  const [tujuan, setTujuan] = useState('layar');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [launchErr, setLaunchErr] = useState('');
  const [soalSiap, setSoalSiap] = useState(0);

  useEffect(() => {
    let aktif = true;
    Promise.all([getReferensiMateri(), getSmartboardStatus(), listTemplates()])
      .then(([ref, sb, tpl]) => {
        if (!aktif) return;
        setTemplates(tpl || []);
        const mapel = ref?.mapel || [];
        const bab = ref?.bab || [];
        const kelas = ref?.kelas || [];
        setReferensi({ mapel, bab, kelas });
        setSmartboard(sb || { id: null, nama: '', terhubung: false });
        setTujuan(sb?.terhubung ? 'smartboard' : 'layar');

        const babDariPaket = bab.find((b) => String(b.id) === String(babParam));
        const defaultMapelId = babDariPaket?.mapelId || mapel[0]?.id || '';
        const defaultBabId = babDariPaket?.id || bab.find((b) => String(b.mapelId) === String(defaultMapelId))?.id || '';
        setForm((prev) => ({
          ...prev,
          kelasId: kelas[0]?.id || '',
          mapelId: defaultMapelId,
          babId: defaultBabId,
        }));
      })
      .catch((err) => {
        if (!aktif) return;
        setLaunchErr(err.message || 'Gagal memuat data sesi.');
      })
      .finally(() => {
        if (aktif) setLoading(false);
      });

    return () => {
      aktif = false;
    };
  }, [babParam]);

  const muatUlangStatus = useCallback(async () => {
    try {
      const [sb, n] = await Promise.all([getSmartboardStatus(), hitungSoalSiap(form.babId)]);
      setSmartboard(sb || { id: null, nama: '', terhubung: false });
      setSoalSiap(n);
    } catch {
      // abaikan
    }
  }, [form.babId]);

  useEffect(() => subscribeData(muatUlangStatus), [muatUlangStatus]);

  useEffect(() => {
    if (!form.babId) {
      setSoalSiap(0);
      return undefined;
    }
    let aktif = true;
    hitungSoalSiap(form.babId)
      .then((n) => {
        if (!aktif) return;
        setSoalSiap(n);
        setForm((f) => ({ ...f, jumlahSoal: Math.max(1, Math.min(10, n)) }));
      })
      .catch(() => {
        if (aktif) setSoalSiap(0);
      });
    return () => {
      aktif = false;
    };
  }, [form.babId]);

  const { mapel, bab, kelas } = referensi;
  const babFiltered = useMemo(
    () => bab.filter((b) => String(b.mapelId) === String(form.mapelId)),
    [bab, form.mapelId]
  );

  const selectedTemplate = templates.find((t) => t.id === form.template) || templates[0] || null;
  const selectedKelas = kelas.find((k) => String(k.id) === String(form.kelasId));

  const handleMapelChange = (mapelId) => {
    const firstBab = bab.find((b) => String(b.mapelId) === String(mapelId))?.id || '';
    setForm((prev) => ({ ...prev, mapelId, babId: firstBab }));
  };

  const hubungkanKode = async (kode) => {
    setPairingErr('');
    setPairingMsg('');
    try {
      const res = await connectSmartboard(kode);
      setSmartboard(res);
      setKodePairing('');
      setPairingMsg(`Smartboard ${res.nama} berhasil terhubung.`);
    } catch (err) {
      setPairingErr(err.message);
    }
  };

  const handleConnect = (e) => {
    e.preventDefault();
    hubungkanKode(kodePairing);
  };

  const handleScanDetected = (kode) => {
    setScannerOpen(false);
    hubungkanKode(kode);
  };

  const handleDisconnect = async () => {
    try {
      const res = await disconnectSmartboard();
      setSmartboard(res);
      setKodePairing('');
      setPairingMsg('');
    } catch (err) {
      setPairingErr(err.message);
    }
  };

  const handleLaunch = async (e) => {
    e.preventDefault();
    setLaunchErr('');
    setCreatedSesi(null);
    setSubmitting(true);
    try {
      if (tujuan === 'layar') {
        const sesi = await createSesiGame({ ...form, tampilkan: false });
        navigate(`/dashboard/presentasi/lobi/${sesi.id}`);
        return;
      }
      const sesi = await createSesiGame({ ...form, tampilkan: true });
      setCreatedSesi(sesi);
    } catch (err) {
      setLaunchErr(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="dash-page-header">
        <div>
          <h1 className="dash-page-title">Buat sesi game</h1>
          <p className="dash-page-subtitle">
            Siapkan materi, pilih template permainan, lalu tampilkan di smartboard atau langsung di layar ini.
          </p>
        </div>
        <Link to="/dashboard/sesi-game/riwayat" className="dash-btn dash-btn-secondary">
          Riwayat sesi game
        </Link>
      </div>

      {/* Hubungkan Smartboard */}
      <section className="dash-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 15 }}>Koneksi Smartboard</h2>
            <p className="dash-page-subtitle">
              Masukkan kode pairing atau scan QR yang tampil di layar smartboard kelas. Tidak punya smartboard? Lewati
              bagian ini dan pilih <strong>Layar ini</strong> di langkah 4.
            </p>
          </div>
          <span className={`dash-badge ${smartboard.terhubung ? 'dash-badge-success' : 'dash-badge-warning'}`}>
            {smartboard.terhubung ? `Terhubung (${smartboard.nama})` : 'Belum terhubung'}
          </span>
        </div>

        <form onSubmit={handleConnect} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            type="text"
            className="dash-input"
            style={{ maxWidth: 220 }}
            value={kodePairing}
            onChange={(e) =>
              setKodePairing(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))
            }
            placeholder="Contoh: K7Q29D"
            maxLength={6}
          />
          <button type="submit" className="dash-btn dash-btn-primary dash-btn-sm" disabled={kodePairing.length < 6}>
            Hubungkan smartboard
          </button>
          <button
            type="button"
            className="dash-btn dash-btn-secondary dash-btn-sm"
            onClick={() => setScannerOpen(true)}
          >
            <Ikon nama="scan" ukuran={15} />
            Scan QR
          </button>
          {smartboard.terhubung && (
            <button type="button" className="dash-btn dash-btn-secondary dash-btn-sm" onClick={handleDisconnect}>
              Putuskan
            </button>
          )}
        </form>
        {pairingErr && <div className="dash-alert-error">{pairingErr}</div>}
        {pairingMsg && <div className="dash-alert-success">{pairingMsg}</div>}
      </section>

      {loading ? (
        <div className="dash-card">
          <p className="dash-page-subtitle" style={{ margin: 0 }}>Memuat referensi materi & kelas...</p>
        </div>
      ) : (
        <form onSubmit={handleLaunch} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* 1. Pilih materi */}
          <section className="dash-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h2 style={{ margin: 0, fontSize: 15 }}>1 · Pilih materi</h2>
            <div className="dash-field">
              <label className="dash-label" htmlFor="nama-sesi">Nama sesi <span style={{ color: 'var(--dash-muted)' }}>(opsional)</span></label>
              <input
                id="nama-sesi"
                type="text"
                maxLength={100}
                className="dash-input"
                placeholder="Contoh: Evaluasi Barisan dan Deret"
                value={form.nama}
                onChange={(e) => setForm((f) => ({ ...f, nama: e.target.value }))}
              />
            </div>
            <div className="dash-grid-3">
              <div className="dash-field">
                <label className="dash-label">Kelas</label>
                <select
                  className="dash-select"
                  value={form.kelasId}
                  onChange={(e) => setForm((f) => ({ ...f, kelasId: e.target.value }))}
                >
                  {kelas.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.nama}
                    </option>
                  ))}
                </select>
              </div>

              <div className="dash-field">
                <label className="dash-label">Mapel</label>
                <select
                  className="dash-select"
                  value={form.mapelId}
                  onChange={(e) => handleMapelChange(e.target.value)}
                >
                  {mapel.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nama}
                    </option>
                  ))}
                </select>
              </div>

              <div className="dash-field">
                <label className="dash-label">Bab</label>
                <select
                  className="dash-select"
                  value={form.babId}
                  onChange={(e) => setForm((f) => ({ ...f, babId: e.target.value }))}
                >
                  {babFiltered.map((b) => (
                    <option key={b.id} value={b.id}>
                      {labelBab(b)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="dash-grid-2" style={{ alignItems: 'start' }}>
              <div className="dash-field">
                <label className="dash-label" htmlFor="jumlah-soal">
                  Jumlah soal
                </label>
                <input
                  id="jumlah-soal"
                  type="number"
                  min={1}
                  max={Math.max(1, soalSiap)}
                  className="dash-input"
                  style={{ maxWidth: 200 }}
                  value={form.jumlahSoal}
                  disabled={soalSiap === 0}
                  onChange={(e) => setForm((f) => ({ ...f, jumlahSoal: Number(e.target.value) }))}
                />
                {soalSiap === 0 ? (
                  <span style={{ fontSize: 12, color: 'var(--tile-b)' }}>
                    Belum ada soal yang sudah direview di bab ini.{' '}
                    <Link to="/dashboard/bank-soal">Buka bank soal</Link>
                  </span>
                ) : (
                  <span style={{ fontSize: 12, color: 'var(--dash-muted)' }}>
                    {soalSiap} soal siap main (sudah direview) di bab ini.
                  </span>
                )}
              </div>

              <div className="dash-field">
                <label className="dash-label" htmlFor="durasi-soal">
                  Durasi per soal
                </label>
                <select
                  id="durasi-soal"
                  className="dash-select"
                  style={{ maxWidth: 260 }}
                  value={form.durasiSoal ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, durasiSoal: e.target.value === '' ? null : Number(e.target.value) }))}
                >
                  {PILIHAN_DURASI.map((p) => (
                    <option key={p.label} value={p.value ?? ''}>
                      {p.label}
                    </option>
                  ))}
                </select>
                <span style={{ fontSize: 12, color: 'var(--dash-muted)' }}>
                  {form.durasiSoal
                    ? `Semua soal di sesi ini dijawab dalam ${form.durasiSoal} detik.`
                    : 'Tiap soal memakai durasi yang diisi di bank soal.'}{' '}
                  Masih bisa diubah di lobi sebelum Mulai.
                </span>
              </div>
            </div>
          </section>

          {/* 2. Pilih template */}
          <section className="dash-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h2 style={{ margin: 0, fontSize: 15 }}>2 · Pilih template game</h2>
            <div className="dash-grid-3">
              {templates.map((tpl) => (
                <div
                  key={tpl.id}
                  role="button"
                  tabIndex={0}
                  className={`dash-template-card ${form.template === tpl.id ? 'selected' : ''}`}
                  onClick={() => setForm((f) => ({ ...f, template: tpl.id }))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setForm((f) => ({ ...f, template: tpl.id }));
                    }
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <strong style={{ fontSize: 14 }}>{tpl.nama}</strong>
                    <span className="dash-badge">{tpl.badge}</span>
                  </div>
                  <p style={{ margin: 0, fontSize: 12, color: 'var(--dash-muted)', lineHeight: 1.4 }}>{tpl.deskripsi}</p>
                </div>
              ))}
            </div>
          </section>

          {/* 3. Mode permainan */}
          <section className="dash-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h2 style={{ margin: 0, fontSize: 15 }}>3 · Mode permainan</h2>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {[
                { value: 'latihan', label: 'Latihan · semua siswa main sampai akhir' },
                { value: 'arena', label: 'Arena · eliminasi + revival' },
              ].map((mode) => (
                <button
                  key={mode.value}
                  type="button"
                  className={`dash-btn ${form.mode === mode.value ? 'dash-btn-primary' : 'dash-btn-secondary'}`}
                  onClick={() => setForm((f) => ({ ...f, mode: mode.value }))}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </section>

          {/* 4. Tampilkan di */}
          <section className="dash-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h2 style={{ margin: 0, fontSize: 15 }}>4 · Tampilkan di</h2>
            <div className="dash-grid-2" role="radiogroup" aria-label="Tampilkan sesi di">
              {[
                {
                  value: 'smartboard',
                  nama: 'Smartboard kelas',
                  desk: smartboard.terhubung
                    ? `Dikirim ke ${smartboard.nama}. Lobi & game tampil di layar kelas.`
                    : 'Belum terhubung. Hubungkan dulu lewat kode pairing di atas.',
                },
                {
                  value: 'layar',
                  nama: 'Layar ini (tanpa smartboard)',
                  desk: 'Lobi & game dibuka di sini. Cocok untuk laptop atau proyektor lewat HDMI.',
                },
              ].map((opsi) => (
                <div
                  key={opsi.value}
                  role="radio"
                  aria-checked={tujuan === opsi.value}
                  tabIndex={0}
                  className={`dash-template-card ${tujuan === opsi.value ? 'selected' : ''}`}
                  onClick={() => setTujuan(opsi.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setTujuan(opsi.value);
                    }
                  }}
                >
                  <strong style={{ fontSize: 14 }}>{opsi.nama}</strong>
                  <p style={{ margin: '6px 0 0', fontSize: 12, color: 'var(--dash-muted)', lineHeight: 1.45 }}>
                    {opsi.desk}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Launch Bar */}
          <div className="dash-launch-bar">
            <div style={{ fontSize: 13 }}>
              <strong>{selectedTemplate?.nama}</strong> · Mode {form.mode === 'arena' ? 'Arena' : 'Latihan'} ·{' '}
              {form.jumlahSoal} soal · {form.durasiSoal ? `${form.durasiSoal} dtk/soal` : 'durasi per soal'} ·{' '}
              {selectedKelas?.nama || '-'}
            </div>
            <button type="submit" className="dash-btn dash-btn-primary" disabled={soalSiap === 0 || submitting}>
              {submitting
                ? 'Menyiapkan...'
                : tujuan === 'layar'
                ? 'Mulai di layar ini'
                : smartboard.terhubung
                ? 'Tampilkan di smartboard'
                : 'Buat sesi'}
            </button>
          </div>
        </form>
      )}

      {launchErr && <div className="dash-alert-error">{launchErr}</div>}

      {createdSesi && (
        <div className="dash-alert-success">
          Sesi <strong>{selectedTemplate?.nama}</strong> untuk kelas <strong>{selectedKelas?.nama}</strong> dibuat
          dengan kode ruang <strong>{createdSesi.kodeRuang}</strong>.{' '}
          {createdSesi.smartboardId
            ? `Smartboard ${smartboard.nama} sekarang menampilkan lobi berisi QR. Minta siswa scan QR itu untuk gabung, lalu tekan Mulai di smartboard.`
            : 'Smartboard belum terhubung. Hubungkan smartboard di atas, lalu kirim sesi ini dari Riwayat sesi game.'}{' '}
          Pantau di <Link to="/dashboard/sesi-game/riwayat">Riwayat sesi game</Link> atau lihat hasil di{' '}
          <Link to="/dashboard/laporan">Laporan</Link>.
        </div>
      )}

      <QrScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onDetected={handleScanDetected}
      />
    </div>
  );
}
