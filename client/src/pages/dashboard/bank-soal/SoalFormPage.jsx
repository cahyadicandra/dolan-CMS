// Pemilik: Ardy. Halaman Tambah / Edit Soal.
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  createSoal,
  getReferensiMateri,
  getSoalById,
  updateSoal,
} from '../../../services/dashboard/dashboardService';

const BLOOM_OPTIONS = [
  { value: 'C1', label: 'C1 - Mengingat' },
  { value: 'C2', label: 'C2 - Memahami' },
  { value: 'C3', label: 'C3 - Menerapkan' },
  { value: 'C4', label: 'C4 - Menganalisis' },
  { value: 'C5', label: 'C5 - Mengevaluasi' },
  { value: 'C6', label: 'C6 - Mencipta' },
];

export default function SoalFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);
  const { mapel, bab } = useMemo(() => getReferensiMateri(), []);

  const existing = useMemo(() => (id ? getSoalById(id) : null), [id]);

  const [form, setForm] = useState(() => {
    if (existing) {
      return {
        mapelId: existing.mapelId,
        babId: existing.babId,
        tipe: existing.tipe || 'Pilihan ganda',
        levelBloom: existing.levelBloom || 'C3',
        kesulitan: existing.kesulitan || 'Sedang',
        durasi: existing.durasi || 30,
        teks: existing.teks || '',
        opsi: existing.opsi || { A: '', B: '', C: '', D: '' },
        kunci: existing.kunci || 'A',
        pembahasan: existing.pembahasan || '',
        sudahDireview: Boolean(existing.sudahDireview),
      };
    }
    const defaultMapel = mapel[0]?.id || '';
    const defaultBab = bab.find((b) => b.mapelId === defaultMapel)?.id || '';
    return {
      mapelId: defaultMapel,
      babId: defaultBab,
      tipe: 'Pilihan ganda',
      levelBloom: 'C3',
      kesulitan: 'Sedang',
      durasi: 30,
      teks: '',
      opsi: { A: '', B: '', C: '', D: '' },
      kunci: 'A',
      pembahasan: '',
      sudahDireview: true,
    };
  });

  const babByMapel = useMemo(
    () => bab.filter((b) => b.mapelId === form.mapelId),
    [bab, form.mapelId]
  );

  const handleMapelChange = (mapelId) => {
    const firstBab = bab.find((b) => b.mapelId === mapelId)?.id || '';
    setForm((prev) => ({ ...prev, mapelId, babId: firstBab }));
  };

  const handleOpsiChange = (key, value) => {
    setForm((prev) => ({ ...prev, opsi: { ...prev.opsi, [key]: value } }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isEdit) {
      updateSoal(id, form);
    } else {
      createSoal(form);
    }
    navigate('/dashboard/bank-soal');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <Link to="/dashboard/bank-soal" style={{ fontSize: 13, color: '#4f46e5', textDecoration: 'none' }}>
          ← Kembali ke bank soal
        </Link>
        <h1 className="dash-page-title" style={{ marginTop: 6 }}>
          {isEdit ? 'Edit soal' : 'Tambah soal'}
        </h1>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <section className="dash-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h2 style={{ margin: 0, fontSize: 15 }}>Identitas soal</h2>

          <div className="dash-grid-3">
            <div className="dash-field">
              <label className="dash-label">Mapel</label>
              <select
                className="dash-select"
                value={form.mapelId}
                onChange={(e) => handleMapelChange(e.target.value)}
                required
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
                required
              >
                {babByMapel.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.nama}
                  </option>
                ))}
              </select>
            </div>

            <div className="dash-field">
              <label className="dash-label">Tipe soal</label>
              <select
                className="dash-select"
                value={form.tipe}
                onChange={(e) => setForm((f) => ({ ...f, tipe: e.target.value }))}
              >
                <option value="Pilihan ganda">Pilihan ganda</option>
              </select>
            </div>

            <div className="dash-field">
              <label className="dash-label">Level Bloom</label>
              <select
                className="dash-select"
                value={form.levelBloom}
                onChange={(e) => setForm((f) => ({ ...f, levelBloom: e.target.value }))}
              >
                {BLOOM_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="dash-field">
              <label className="dash-label">Kesulitan</label>
              <select
                className="dash-select"
                value={form.kesulitan}
                onChange={(e) => setForm((f) => ({ ...f, kesulitan: e.target.value }))}
              >
                <option value="Mudah">Mudah</option>
                <option value="Sedang">Sedang</option>
                <option value="Sulit">Sulit</option>
              </select>
            </div>

            <div className="dash-field">
              <label className="dash-label">Durasi jawab (detik)</label>
              <input
                type="number"
                min={10}
                max={180}
                className="dash-input"
                value={form.durasi}
                onChange={(e) => setForm((f) => ({ ...f, durasi: Number(e.target.value) }))}
                required
              />
            </div>
          </div>
        </section>

        <section className="dash-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h2 style={{ margin: 0, fontSize: 15 }}>Isi soal</h2>

          <div className="dash-field">
            <label className="dash-label">Teks soal</label>
            <textarea
              rows={3}
              className="dash-textarea"
              value={form.teks}
              onChange={(e) => setForm((f) => ({ ...f, teks: e.target.value }))}
              placeholder="Tuliskan pertanyaan soal di sini..."
              required
            />
          </div>

          <div className="dash-field">
            <label className="dash-label">Opsi jawaban (pilih radio untuk kunci yang benar)</label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {['A', 'B', 'C', 'D'].map((huruf) => (
                <div key={huruf} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <input
                    type="radio"
                    name="kunci"
                    checked={form.kunci === huruf}
                    onChange={() => setForm((f) => ({ ...f, kunci: huruf }))}
                    aria-label={`Kunci ${huruf}`}
                  />
                  <span style={{ width: 22, fontWeight: 700, fontSize: 13 }}>{huruf}</span>
                  <input
                    type="text"
                    className="dash-input"
                    value={form.opsi[huruf]}
                    onChange={(e) => handleOpsiChange(huruf, e.target.value)}
                    placeholder={`Jawaban opsi ${huruf}`}
                    required
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="dash-field">
            <label className="dash-label">Pembahasan (tampil setelah jawaban dibuka)</label>
            <textarea
              rows={2}
              className="dash-textarea"
              value={form.pembahasan}
              onChange={(e) => setForm((f) => ({ ...f, pembahasan: e.target.value }))}
              placeholder="Tuliskan langkah penyelesaian atau pembahasan singkat..."
            />
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={form.sudahDireview}
              onChange={(e) => setForm((f) => ({ ...f, sudahDireview: e.target.checked }))}
            />
            Tandai soal sudah direview dan siap dipakai di sesi game
          </label>
        </section>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <Link to="/dashboard/bank-soal" className="dash-btn dash-btn-secondary">
            Batal
          </Link>
          <button type="submit" className="dash-btn dash-btn-primary">
            {isEdit ? 'Simpan perubahan' : 'Simpan soal'}
          </button>
        </div>
      </form>
    </div>
  );
}
