// Pemilik: Ardy. Halaman Buat Sesi Game + Hubungkan Smartboard.
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { TEMPLATE_GAMES } from '../../../services/dashboard/mockData';
import {
  connectSmartboard,
  createSesiGame,
  disconnectSmartboard,
  getReferensiMateri,
  getSmartboardStatus,
  hitungSoalSiap,
  subscribeData,
} from '../../../services/dashboard/dashboardService';
import { PILIHAN_DURASI } from '../../../utils/soal';

export default function SesiGamePage() {
  const [searchParams] = useSearchParams();
  const initialTemplate = searchParams.get('template') || 'speed_clash';
  const { mapel, bab, kelas } = useMemo(() => getReferensiMateri(), []);

  const [smartboard, setSmartboard] = useState(() => getSmartboardStatus());
  const [kodePairing, setKodePairing] = useState('');
  const [pairingMsg, setPairingMsg] = useState('');
  const [pairingErr, setPairingErr] = useState('');

  // Dibuka dari paket soal (?bab=...) -> mapel & bab langsung terpilih
  const babDariPaket = bab.find((b) => b.id === searchParams.get('bab'));
  const [form, setForm] = useState({
    kelasId: kelas[0]?.id || '',
    mapelId: babDariPaket?.mapelId || mapel[0]?.id || '',
    babId: babDariPaket?.id || bab.find((b) => b.mapelId === mapel[0]?.id)?.id || '',
    jumlahSoal: 10,
    durasiSoal: null, // null = ikuti durasi tiap soal
    template: initialTemplate,
    mode: 'latihan',
  });
  const [createdSesi, setCreatedSesi] = useState(null);
  const navigate = useNavigate();
  // 'smartboard' = kirim ke layar kelas yang di-pairing
  // 'layar'      = tanpa smartboard: jalankan di layar ini (laptop / proyektor lewat HDMI)
  const [tujuan, setTujuan] = useState(() => (getSmartboardStatus().terhubung ? 'smartboard' : 'layar'));
  const [launchErr, setLaunchErr] = useState('');
  const [soalSiap, setSoalSiap] = useState(() => hitungSoalSiap(form.babId));

  // Status smartboard & jumlah soal ikut berubah kalau diubah dari tab lain (mis. smartboard diputus)
  useEffect(
    () =>
      subscribeData(() => {
        setSmartboard(getSmartboardStatus());
        setSoalSiap(hitungSoalSiap(form.babId));
      }),
    [form.babId]
  );

  // Ganti bab -> hitung ulang soal siap & isi jumlah soal sebanyak yang tersedia (maks. 10)
  useEffect(() => {
    const n = hitungSoalSiap(form.babId);
    setSoalSiap(n);
    setForm((f) => ({ ...f, jumlahSoal: Math.max(1, Math.min(10, n)) }));
  }, [form.babId]);

  const babFiltered = useMemo(
    () => bab.filter((b) => b.mapelId === form.mapelId),
    [bab, form.mapelId]
  );

  const selectedTemplate = TEMPLATE_GAMES.find((t) => t.id === form.template) || TEMPLATE_GAMES[0];
  const selectedKelas = kelas.find((k) => k.id === form.kelasId);

  const handleMapelChange = (mapelId) => {
    const firstBab = bab.find((b) => b.mapelId === mapelId)?.id || '';
    setForm((prev) => ({ ...prev, mapelId, babId: firstBab }));
  };

  const handleConnect = (e) => {
    e.preventDefault();
    setPairingErr('');
    setPairingMsg('');
    try {
      const res = connectSmartboard(kodePairing);
      setSmartboard(res);
      setKodePairing('');
      setPairingMsg(`Smartboard ${res.nama} berhasil terhubung.`);
    } catch (err) {
      setPairingErr(err.message);
    }
  };

  const handleDisconnect = () => {
    const res = disconnectSmartboard();
    setSmartboard(res);
    setKodePairing('');
    setPairingMsg('');
  };

  const handleLaunch = (e) => {
    e.preventDefault();
    setLaunchErr('');
    setCreatedSesi(null);
    try {
      if (tujuan === 'layar') {
        // Tanpa smartboard: buka lobi (QR gabung siswa) di mode presentasi panel guru
        const sesi = createSesiGame({ ...form, tampilkan: false });
        navigate(`/dashboard/presentasi/lobi/${sesi.id}`);
        return;
      }
      const sesi = createSesiGame({ ...form, tampilkan: true });
      setCreatedSesi(sesi);
    } catch (err) {
      setLaunchErr(err.message);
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
      </div>

      {/* Hubungkan Smartboard */}
      <section className="dash-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 15 }}>Koneksi Smartboard</h2>
            <p className="dash-page-subtitle">
              Masukkan kode pairing yang tampil di layar smartboard kelas. Tidak punya smartboard? Lewati bagian ini
              dan pilih <strong>Layar ini</strong> di langkah 4.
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
          {smartboard.terhubung && (
            <button type="button" className="dash-btn dash-btn-secondary dash-btn-sm" onClick={handleDisconnect}>
              Putuskan
            </button>
          )}
        </form>
        {pairingErr && <div className="dash-alert-error">{pairingErr}</div>}
        {pairingMsg && <div className="dash-alert-success">{pairingMsg}</div>}
      </section>

      <form onSubmit={handleLaunch} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* 1. Pilih materi */}
        <section className="dash-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: 15 }}>1 · Pilih materi</h2>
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
                    {b.nama}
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
            {TEMPLATE_GAMES.map((tpl) => (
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
            <strong>{selectedTemplate.nama}</strong> · Mode {form.mode === 'arena' ? 'Arena' : 'Latihan'} ·{' '}
            {form.jumlahSoal} soal · {form.durasiSoal ? `${form.durasiSoal} dtk/soal` : 'durasi per soal'} ·{' '}
            {selectedKelas?.nama || '-'}
          </div>
          <button type="submit" className="dash-btn dash-btn-primary" disabled={soalSiap === 0}>
            {tujuan === 'layar'
              ? 'Mulai di layar ini →'
              : smartboard.terhubung
              ? 'Tampilkan di smartboard'
              : 'Buat sesi'}
          </button>
        </div>
      </form>

      {launchErr && <div className="dash-alert-error">{launchErr}</div>}

      {createdSesi && (
        <div className="dash-alert-success">
          Sesi <strong>{selectedTemplate.nama}</strong> untuk kelas <strong>{selectedKelas?.nama}</strong> dibuat
          dengan kode ruang <strong>{createdSesi.kodeRuang}</strong>.{' '}
          {createdSesi.smartboardId
            ? `Smartboard ${smartboard.nama} sekarang menampilkan lobi berisi QR. Minta siswa scan QR itu untuk gabung, lalu tekan Mulai di smartboard.`
            : 'Smartboard belum terhubung. Hubungkan smartboard di atas, lalu kirim sesi ini dari menu Laporan.'}{' '}
          Hasil akhir masuk ke <Link to="/dashboard/laporan">Laporan</Link>.
        </div>
      )}
    </div>
  );
}
