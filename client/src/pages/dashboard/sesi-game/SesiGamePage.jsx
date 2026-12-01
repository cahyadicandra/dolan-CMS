// Pemilik: Ardy. Halaman Buat Sesi Game + Hubungkan Smartboard.
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { TEMPLATE_GAMES } from '../../../services/dashboard/mockData';
import {
  connectSmartboard,
  createSesiGame,
  disconnectSmartboard,
  getReferensiMateri,
  getSmartboardStatus,
} from '../../../services/dashboard/dashboardService';

export default function SesiGamePage() {
  const [searchParams] = useSearchParams();
  const initialTemplate = searchParams.get('template') || 'speed-clash';
  const { mapel, bab, kelas } = useMemo(() => getReferensiMateri(), []);

  const [smartboard, setSmartboard] = useState(() => getSmartboardStatus());
  const [kodePairing, setKodePairing] = useState(smartboard.kode || '');
  const [pairingMsg, setPairingMsg] = useState('');
  const [pairingErr, setPairingErr] = useState('');

  const [form, setForm] = useState({
    kelasId: kelas[0]?.id || '',
    mapelId: mapel[0]?.id || '',
    babId: bab.find((b) => b.mapelId === mapel[0]?.id)?.id || '',
    jumlahSoal: 10,
    template: initialTemplate,
    mode: 'Latihan',
  });
  const [createdSesi, setCreatedSesi] = useState(null);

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
      setPairingMsg(`Smartboard ${res.kode} berhasil terhubung.`);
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
    const sesi = createSesiGame(form);
    setCreatedSesi(sesi);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="dash-page-header">
        <div>
          <h1 className="dash-page-title">Buat sesi game</h1>
          <p className="dash-page-subtitle">Siapkan materi, pilih template permainan, lalu tampilkan di smartboard.</p>
        </div>
      </div>

      {/* Hubungkan Smartboard */}
      <section className="dash-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 15 }}>Koneksi Smartboard</h2>
            <p className="dash-page-subtitle">Masukkan kode pairing yang tampil di layar smartboard kelas.</p>
          </div>
          <span className={`dash-badge ${smartboard.connected ? 'dash-badge-success' : 'dash-badge-warning'}`}>
            {smartboard.connected ? `Terhubung (${smartboard.kode})` : 'Belum terhubung'}
          </span>
        </div>

        <form onSubmit={handleConnect} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            type="text"
            className="dash-input"
            style={{ maxWidth: 220 }}
            value={kodePairing}
            onChange={(e) => setKodePairing(e.target.value)}
            placeholder="Contoh: SB-4821"
          />
          <button type="submit" className="dash-btn dash-btn-primary dash-btn-sm">
            Hubungkan smartboard
          </button>
          {smartboard.connected && (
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

          <div className="dash-field" style={{ maxWidth: 200 }}>
            <label className="dash-label">Jumlah soal</label>
            <input
              type="number"
              min={1}
              max={50}
              className="dash-input"
              value={form.jumlahSoal}
              onChange={(e) => setForm((f) => ({ ...f, jumlahSoal: Number(e.target.value) }))}
            />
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
                <p style={{ margin: 0, fontSize: 12, color: '#6b7280', lineHeight: 1.4 }}>{tpl.deskripsi}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 3. Mode permainan */}
        <section className="dash-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: 15 }}>3 · Mode permainan</h2>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {[
              { value: 'Latihan', label: 'Latihan — tanpa memasukkan ke nilai' },
              { value: 'Asli', label: 'Asli — nilai masuk ke laporan' },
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

        {/* Launch Bar */}
        <div className="dash-launch-bar">
          <div style={{ fontSize: 13 }}>
            <strong>{selectedTemplate.nama}</strong> · Mode {form.mode} · {form.jumlahSoal} soal ·{' '}
            {selectedKelas?.nama || '-'}
          </div>
          <button type="submit" className="dash-btn" style={{ background: '#f59e0b', color: '#111827' }}>
            Tampilkan di smartboard
          </button>
        </div>
      </form>

      {createdSesi && (
        <div className="dash-alert-success">
          Sesi <strong>{selectedTemplate.nama}</strong> untuk kelas <strong>{selectedKelas?.nama}</strong> berhasil
          dibuat dan dikirim ke smartboard ({createdSesi.smartboardKode}). Cek hasil akhirnya di menu Laporan.
        </div>
      )}
    </div>
  );
}
