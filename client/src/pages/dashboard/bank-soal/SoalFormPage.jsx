// Pemilik: Ardy. Halaman Tambah / Edit Soal. Mendukung 3 tipe soal (docs/API.md v0.4):
// pilihan ganda, benar/salah, dan pilih lebih dari satu (pilihan ganda kompleks).
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  createSoal,
  getReferensiMateri,
  getSoalById,
  updateSoal,
} from '../../../services/dashboard/dashboardService';
import { HURUF_OPSI, kunciSebagaiArray, labelBab, OPSI_BENAR_SALAH, TIPE_SOAL, validasiSoal } from '../../../utils/soal';

const BLOOM_OPTIONS = [
  { value: 'C1', label: 'C1 - Mengingat' },
  { value: 'C2', label: 'C2 - Memahami' },
  { value: 'C3', label: 'C3 - Menerapkan' },
  { value: 'C4', label: 'C4 - Menganalisis' },
  { value: 'C5', label: 'C5 - Mengevaluasi' },
  { value: 'C6', label: 'C6 - Mencipta' },
];

const OPSI_KOSONG = { A: '', B: '', C: '', D: '' };

// Form menyimpan semua kemungkinan kunci supaya isian tidak hilang saat tipe diganti
function formDariSoal(soal) {
  const tipe = soal.tipeSoal || 'pilihan_ganda';
  return {
    mapelId: soal.mapelId,
    babId: soal.babId,
    tipeSoal: tipe,
    levelBloom: soal.levelBloom || 'C3',
    kesulitan: soal.kesulitan || 'sedang',
    durasi: soal.durasi || 30,
    teks: soal.teks || '',
    opsiTeks: tipe === 'benar_salah' ? { ...OPSI_KOSONG } : { ...OPSI_KOSONG, ...soal.opsi },
    kunciTunggal: tipe === 'pilihan_ganda' ? soal.kunci : 'A',
    kunciBanyak: tipe === 'pilihan_ganda_kompleks' ? kunciSebagaiArray(soal.kunci) : [],
    kunciBS: tipe === 'benar_salah' ? soal.kunci : 'A',
    pembahasan: soal.pembahasan || '',
    statusReview: soal.statusReview || 'draft',
  };
}

// Bentuk akhir sesuai kontrak API
function payloadDariForm(f) {
  const dasar = {
    mapelId: f.mapelId,
    babId: f.babId,
    tipeSoal: f.tipeSoal,
    levelBloom: f.levelBloom,
    kesulitan: f.kesulitan,
    durasi: f.durasi,
    teks: f.teks.trim(),
    pembahasan: f.pembahasan,
    statusReview: f.statusReview,
  };
  if (f.tipeSoal === 'benar_salah') return { ...dasar, opsi: { ...OPSI_BENAR_SALAH }, kunci: f.kunciBS };
  if (f.tipeSoal === 'pilihan_ganda_kompleks') {
    return { ...dasar, opsi: { ...f.opsiTeks }, kunci: [...f.kunciBanyak].sort() };
  }
  return { ...dasar, opsi: { ...f.opsiTeks }, kunci: f.kunciTunggal };
}

export default function SoalFormPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);
  const babParam = searchParams.get('bab');

  const [referensi, setReferensi] = useState({ mapel: [], bab: [] });
  const [form, setForm] = useState(() => ({
    ...formDariSoal({ mapelId: '', babId: '', tipeSoal: 'pilihan_ganda', kunci: 'A' }),
    statusReview: 'direview',
  }));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [pesan, setPesan] = useState('');

  useEffect(() => {
    let aktif = true;
    setLoading(true);
    Promise.all([getReferensiMateri(), id ? getSoalById(id) : Promise.resolve(null)])
      .then(([ref, existing]) => {
        if (!aktif) return;
        const mapel = ref?.mapel || [];
        const bab = ref?.bab || [];
        setReferensi({ mapel, bab });

        if (existing) {
          setForm(formDariSoal(existing));
        } else {
          const babAwal = bab.find((b) => String(b.id) === String(babParam));
          const mapelId = babAwal?.mapelId || mapel[0]?.id || '';
          const babId = babAwal?.id || bab.find((b) => b.mapelId === mapelId)?.id || '';
          setForm({
            ...formDariSoal({ mapelId, babId, tipeSoal: 'pilihan_ganda', kunci: 'A' }),
            statusReview: 'direview',
          });
        }
        setError('');
      })
      .catch((err) => {
        if (!aktif) return;
        setError(err.message || 'Gagal memuat data soal.');
      })
      .finally(() => {
        if (aktif) setLoading(false);
      });

    return () => {
      aktif = false;
    };
  }, [id, babParam]);

  const { mapel, bab } = referensi;
  const babByMapel = useMemo(() => bab.filter((b) => String(b.mapelId) === String(form.mapelId)), [bab, form.mapelId]);
  const ubah = (field, value) => setForm((f) => ({ ...f, [field]: value }));

  const handleMapelChange = (mapelId) => {
    const firstBab = bab.find((b) => String(b.mapelId) === String(mapelId))?.id || '';
    setForm((prev) => ({ ...prev, mapelId, babId: firstBab }));
  };

  const toggleKunciBanyak = (huruf) =>
    setForm((f) => ({
      ...f,
      kunciBanyak: f.kunciBanyak.includes(huruf) ? f.kunciBanyak.filter((h) => h !== huruf) : [...f.kunciBanyak, huruf],
    }));

  const simpan = async (lanjut) => {
    const payload = payloadDariForm(form);
    const pesanError = validasiSoal(payload);
    if (pesanError) {
      setError(pesanError);
      setPesan('');
      return;
    }

    setSaving(true);
    setError('');
    try {
      if (isEdit) await updateSoal(id, payload);
      else await createSoal(payload);

      if (lanjut) {
        // tetap di form: kosongkan isi soal, pertahankan paket & pengaturan
        setForm((f) => ({ ...f, teks: '', opsiTeks: { ...OPSI_KOSONG }, kunciBanyak: [], pembahasan: '' }));
        setPesan('Soal tersimpan. Silakan tulis soal berikutnya.');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      navigate(`/dashboard/bank-soal/bab/${form.babId}`);
    } catch (err) {
      setError(err.message || 'Gagal menyimpan soal.');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    simpan(false);
  };

  const kembaliKe = form.babId ? `/dashboard/bank-soal/bab/${form.babId}` : '/dashboard/bank-soal';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <Link to={kembaliKe} style={{ fontSize: 13, fontWeight: 600, textDecoration: 'none' }}>
          ← Kembali ke paket soal
        </Link>
        <h1 className="dash-page-title" style={{ marginTop: 6 }}>
          {isEdit ? 'Edit soal' : 'Tambah soal'}
        </h1>
      </div>

      {pesan && <div className="dash-alert-success">{pesan}</div>}

      {loading ? (
        <div className="dash-card">
          <p className="dash-page-subtitle" style={{ margin: 0 }}>Memuat form soal...</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <section className="dash-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h2 style={{ margin: 0, fontSize: 15 }}>Paket & identitas soal</h2>

            <div className="dash-grid-3">
              <div className="dash-field">
                <label className="dash-label" htmlFor="f-mapel">Mapel</label>
                <select id="f-mapel" className="dash-select" value={form.mapelId} onChange={(e) => handleMapelChange(e.target.value)} required>
                  {mapel.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nama}
                    </option>
                  ))}
                </select>
              </div>

              <div className="dash-field">
                <label className="dash-label" htmlFor="f-bab">Bab (paket)</label>
                <select id="f-bab" className="dash-select" value={form.babId} onChange={(e) => ubah('babId', e.target.value)} required>
                  {babByMapel.map((b) => (
                    <option key={b.id} value={b.id}>
                      {labelBab(b)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="dash-field">
                <label className="dash-label" htmlFor="f-durasi">Durasi jawab (detik)</label>
                <input
                  id="f-durasi"
                  type="number"
                  min={10}
                  max={300}
                  className="dash-input"
                  value={form.durasi}
                  onChange={(e) => ubah('durasi', Number(e.target.value))}
                  required
                />
              </div>

              <div className="dash-field">
                <label className="dash-label" htmlFor="f-bloom">Level Bloom</label>
                <select id="f-bloom" className="dash-select" value={form.levelBloom} onChange={(e) => ubah('levelBloom', e.target.value)}>
                  {BLOOM_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="dash-field">
                <label className="dash-label" htmlFor="f-kesulitan">Kesulitan</label>
                <select id="f-kesulitan" className="dash-select" value={form.kesulitan} onChange={(e) => ubah('kesulitan', e.target.value)}>
                  <option value="mudah">Mudah</option>
                  <option value="sedang">Sedang</option>
                  <option value="sulit">Sulit</option>
                </select>
              </div>
            </div>
          </section>

          <section className="dash-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h2 style={{ margin: 0, fontSize: 15 }}>Tipe soal</h2>
            <div className="dash-tipe-pilih" role="radiogroup" aria-label="Tipe soal">
              {TIPE_SOAL.map((t) => (
                <div
                  key={t.value}
                  role="radio"
                  tabIndex={0}
                  aria-checked={form.tipeSoal === t.value}
                  className={`dash-template-card ${form.tipeSoal === t.value ? 'selected' : ''}`}
                  onClick={() => ubah('tipeSoal', t.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      ubah('tipeSoal', t.value);
                    }
                  }}
                >
                  <span className={`dash-badge dash-tipe-${t.value}`}>{t.singkat}</span>
                  <strong style={{ display: 'block', marginTop: 8, fontSize: 14 }}>{t.label}</strong>
                  <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--dash-muted)' }}>{t.keterangan}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="dash-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h2 style={{ margin: 0, fontSize: 15 }}>Isi soal</h2>

            <div className="dash-field">
              <label className="dash-label" htmlFor="f-teks">
                {form.tipeSoal === 'benar_salah' ? 'Pernyataan' : 'Teks soal'}
              </label>
              <textarea
                id="f-teks"
                rows={3}
                className="dash-textarea"
                value={form.teks}
                onChange={(e) => ubah('teks', e.target.value)}
                placeholder={
                  form.tipeSoal === 'benar_salah'
                    ? 'Tulis pernyataan yang akan dinilai benar atau salah...'
                    : 'Tuliskan pertanyaan soal di sini...'
                }
                required
              />
            </div>

            {form.tipeSoal === 'benar_salah' && (
              <div className="dash-field">
                <span className="dash-label">Pernyataan ini…</span>
                <div className="dash-bs-pilih" role="radiogroup" aria-label="Kunci benar atau salah">
                  {[
                    ['A', 'Benar'],
                    ['B', 'Salah'],
                  ].map(([huruf, label]) => (
                    <div
                      key={huruf}
                      role="radio"
                      tabIndex={0}
                      aria-checked={form.kunciBS === huruf}
                      className={`dash-template-card ${form.kunciBS === huruf ? 'selected' : ''}`}
                      onClick={() => ubah('kunciBS', huruf)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          ubah('kunciBS', huruf);
                        }
                      }}
                      style={{ display: 'flex', alignItems: 'center', gap: 10 }}
                    >
                      <span className={`dash-opsi-huruf is-${huruf}`}>{huruf === 'A' ? '✓' : '✕'}</span>
                      <strong>{label}</strong>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {form.tipeSoal !== 'benar_salah' && (
              <div className="dash-field">
                <span className="dash-label">
                  {form.tipeSoal === 'pilihan_ganda_kompleks'
                    ? 'Opsi jawaban (centang semua yang benar, minimal 2)'
                    : 'Opsi jawaban (pilih radio untuk kunci yang benar)'}
                </span>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {HURUF_OPSI.map((huruf) => (
                    <div key={huruf} className="dash-opsi-baris">
                      {form.tipeSoal === 'pilihan_ganda_kompleks' ? (
                        <input
                          type="checkbox"
                          checked={form.kunciBanyak.includes(huruf)}
                          onChange={() => toggleKunciBanyak(huruf)}
                          aria-label={`Opsi ${huruf} benar`}
                        />
                      ) : (
                        <input
                          type="radio"
                          name="kunci"
                          checked={form.kunciTunggal === huruf}
                          onChange={() => ubah('kunciTunggal', huruf)}
                          aria-label={`Kunci ${huruf}`}
                        />
                      )}
                      <span className={`dash-opsi-huruf is-${huruf}`}>{huruf}</span>
                      <input
                        type="text"
                        className="dash-input"
                        value={form.opsiTeks[huruf]}
                        onChange={(e) => setForm((f) => ({ ...f, opsiTeks: { ...f.opsiTeks, [huruf]: e.target.value } }))}
                        placeholder={`Jawaban opsi ${huruf}`}
                        aria-label={`Teks opsi ${huruf}`}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="dash-field">
              <label className="dash-label" htmlFor="f-pembahasan">Pembahasan (tampil setelah jawaban dibuka)</label>
              <textarea
                id="f-pembahasan"
                rows={2}
                className="dash-textarea"
                value={form.pembahasan}
                onChange={(e) => ubah('pembahasan', e.target.value)}
                placeholder="Tuliskan langkah penyelesaian atau pembahasan singkat..."
              />
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={form.statusReview === 'direview'}
                onChange={(e) => ubah('statusReview', e.target.checked ? 'direview' : 'draft')}
              />
              Tandai soal sudah direview dan siap dipakai di sesi game
            </label>
          </section>

          {error && (
            <div className="dash-alert-error" role="alert">
              {error}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, flexWrap: 'wrap' }}>
            <Link to={kembaliKe} className="dash-btn dash-btn-secondary">
              Batal
            </Link>
            {!isEdit && (
              <button type="button" className="dash-btn dash-btn-secondary" disabled={saving} onClick={() => simpan(true)}>
                {saving ? 'Menyimpan...' : 'Simpan & tambah lagi'}
              </button>
            )}
            <button type="submit" className="dash-btn dash-btn-primary" disabled={saving}>
              {saving ? 'Menyimpan...' : isEdit ? 'Simpan perubahan' : 'Simpan soal'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
