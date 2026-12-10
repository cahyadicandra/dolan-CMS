// Pemilik: Ardy. Form tulis soal singkat di dalam halaman lain (mis. buat latihan).
// Soal langsung masuk bank soal bab yang sama dengan status "direview" (ditulis guru sendiri).
// Hanya pilihan ganda & benar/salah, sama dengan tipe yang bisa dipakai latihan.
import { useState } from 'react';
import { createSoal } from '../../services/dashboard/dashboardService';
import { HURUF_OPSI, OPSI_BENAR_SALAH, labelTipe, validasiSoal } from '../../utils/soal';

const OPSI_KOSONG = { A: '', B: '', C: '', D: '' };
const TIPE = ['pilihan_ganda', 'benar_salah'];
const LEVEL = ['C1', 'C2', 'C3', 'C4', 'C5', 'C6'];

const formKosong = (sebelumnya) => ({
  tipeSoal: sebelumnya?.tipeSoal || 'pilihan_ganda',
  levelBloom: sebelumnya?.levelBloom || 'C3',
  kesulitan: sebelumnya?.kesulitan || 'sedang',
  teks: '',
  opsi: { ...OPSI_KOSONG },
  kunci: 'A',
  pembahasan: '',
});

export default function SoalCepatForm({ mapelId, babId, onTersimpan }) {
  const [form, setForm] = useState(() => formKosong());
  const [menyimpan, setMenyimpan] = useState(false);
  const [error, setError] = useState('');
  const ubah = (field, value) => setForm((f) => ({ ...f, [field]: value }));
  const bs = form.tipeSoal === 'benar_salah';

  const simpan = async () => {
    const payload = {
      mapelId,
      babId,
      tipeSoal: form.tipeSoal,
      levelBloom: form.levelBloom,
      kesulitan: form.kesulitan,
      durasi: 30,
      teks: form.teks.trim(),
      opsi: bs ? { ...OPSI_BENAR_SALAH } : { ...form.opsi },
      kunci: form.kunci,
      pembahasan: form.pembahasan.trim(),
      statusReview: 'direview',
    };
    const pesanError = validasiSoal(payload);
    if (pesanError) {
      setError(pesanError);
      return;
    }
    setMenyimpan(true);
    setError('');
    try {
      const soal = await createSoal(payload);
      onTersimpan(soal);
      // pertahankan tipe & level supaya menulis beberapa soal berurutan lebih cepat
      setForm((f) => formKosong(f));
    } catch (err) {
      setError(err.message || 'Gagal menyimpan soal.');
    } finally {
      setMenyimpan(false);
    }
  };

  return (
    <div className="dash-soal-cepat">
      <div className="dash-grid-3">
        <div className="dash-field">
          <span className="dash-label">Tipe soal</span>
          <div className="dash-segmen" role="radiogroup" aria-label="Tipe soal">
            {TIPE.map((t) => (
              <button
                key={t}
                type="button"
                role="radio"
                aria-checked={form.tipeSoal === t}
                className={form.tipeSoal === t ? 'is-active' : ''}
                onClick={() => setForm((f) => ({ ...f, tipeSoal: t, kunci: 'A' }))}
              >
                {labelTipe(t)}
              </button>
            ))}
          </div>
        </div>
        <div className="dash-field">
          <label className="dash-label" htmlFor="sc-level">Level Bloom</label>
          <select id="sc-level" className="dash-select" value={form.levelBloom} onChange={(e) => ubah('levelBloom', e.target.value)}>
            {LEVEL.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
        </div>
        <div className="dash-field">
          <label className="dash-label" htmlFor="sc-kesulitan">Kesulitan</label>
          <select id="sc-kesulitan" className="dash-select" value={form.kesulitan} onChange={(e) => ubah('kesulitan', e.target.value)}>
            <option value="mudah">Mudah</option>
            <option value="sedang">Sedang</option>
            <option value="sulit">Sulit</option>
          </select>
        </div>
      </div>

      <div className="dash-field">
        <label className="dash-label" htmlFor="sc-teks">{bs ? 'Pernyataan' : 'Teks soal'}</label>
        <textarea
          id="sc-teks"
          rows={2}
          className="dash-textarea"
          value={form.teks}
          onChange={(e) => ubah('teks', e.target.value)}
          placeholder={bs ? 'Tulis pernyataan yang dinilai benar atau salah...' : 'Tuliskan pertanyaan soal...'}
        />
      </div>

      {bs ? (
        <div className="dash-field">
          <span className="dash-label">Kunci jawaban</span>
          <div className="dash-segmen" role="radiogroup" aria-label="Kunci benar atau salah">
            {Object.entries(OPSI_BENAR_SALAH).map(([huruf, label]) => (
              <button
                key={huruf}
                type="button"
                role="radio"
                aria-checked={form.kunci === huruf}
                className={form.kunci === huruf ? 'is-active' : ''}
                onClick={() => ubah('kunci', huruf)}
              >
                {huruf === 'A' ? '✓' : '✕'} {label}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="dash-field">
          <span className="dash-label">Opsi jawaban (pilih bulatan pada kunci yang benar)</span>
          <div className="dash-grid-2" style={{ gap: 8 }}>
            {HURUF_OPSI.map((huruf) => (
              <div key={huruf} className="dash-opsi-baris">
                <input
                  type="radio"
                  name="sc-kunci"
                  checked={form.kunci === huruf}
                  onChange={() => ubah('kunci', huruf)}
                  aria-label={`Kunci ${huruf}`}
                />
                <span className={`dash-opsi-huruf is-${huruf}`}>{huruf}</span>
                <input
                  type="text"
                  className="dash-input"
                  value={form.opsi[huruf]}
                  onChange={(e) => setForm((f) => ({ ...f, opsi: { ...f.opsi, [huruf]: e.target.value } }))}
                  placeholder={`Opsi ${huruf}`}
                  aria-label={`Teks opsi ${huruf}`}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="dash-field">
        <label className="dash-label" htmlFor="sc-pembahasan">Pembahasan (tampil di HP setelah siswa memeriksa jawaban)</label>
        <textarea
          id="sc-pembahasan"
          rows={2}
          className="dash-textarea"
          value={form.pembahasan}
          onChange={(e) => ubah('pembahasan', e.target.value)}
          placeholder="Langkah penyelesaian singkat..."
        />
      </div>

      {error && <div className="dash-alert-error" role="alert">{error}</div>}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <span style={{ fontSize: 12, color: 'var(--dash-muted)' }}>
          Tersimpan juga di bank soal bab ini, jadi bisa dipakai lagi di sesi game.
        </span>
        <button type="button" className="dash-btn dash-btn-primary dash-btn-sm" disabled={menyimpan} onClick={simpan}>
          {menyimpan ? 'Menyimpan...' : '+ Simpan & masukkan ke latihan'}
        </button>
      </div>
    </div>
  );
}
