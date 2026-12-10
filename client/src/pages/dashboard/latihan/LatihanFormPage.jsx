// Pemilik: Ardy. Form buat / edit latihan mandiri (dipilih dari satu paket bab).
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { getReferensiMateri, listSoal } from '../../../services/dashboard/dashboardService';
import { getLatihan, simpanLatihan } from '../../../services/dashboard/latihanService';
import { bisaDilatih, kesulitanLatihan, levelRentang } from '../../../utils/latihan';
import { labelBab, labelTipe } from '../../../utils/soal';
import SoalCepatForm from '../../../components/dashboard/SoalCepatForm';

const sama = (a, b) => String(a) === String(b);
const LABEL_KESULITAN = { mudah: 'Mudah', sedang: 'Sedang', sulit: 'Sulit' };

function alasanTidakBisa(soal) {
  if (soal.tipeSoal === 'pilihan_ganda_kompleks') return 'Pilih lebih dari satu hanya untuk sesi game';
  if (soal.statusReview !== 'direview') return 'Belum direview';
  return '';
}

export default function LatihanFormPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const modeEdit = Boolean(id);

  const [referensi, setReferensi] = useState({ mapel: [], bab: [], kelas: [] });
  const [form, setForm] = useState({
    judul: '',
    mapelId: '',
    babId: '',
    soalIds: [],
    kelasIds: [],
    izinkanPetunjuk: true,
    tenggat: '',
  });
  const [soalBab, setSoalBab] = useState([]);
  const [sumberSoal, setSumberSoal] = useState('bank');
  const [soalBaruIds, setSoalBaruIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [menyimpan, setMenyimpan] = useState(false);
  const [error, setError] = useState('');

  // Muat referensi + latihan lama (mode edit)
  useEffect(() => {
    let aktif = true;
    Promise.all([getReferensiMateri(), modeEdit ? getLatihan(id) : null])
      .then(([ref, lama]) => {
        if (!aktif) return;
        const mapel = ref?.mapel || [];
        const bab = ref?.bab || [];
        const kelas = ref?.kelas || [];
        setReferensi({ mapel, bab, kelas });

        if (lama) {
          const babLama = bab.find((b) => sama(b.id, lama.bab?.id ?? lama.babId));
          setForm({
            judul: lama.judul,
            mapelId: babLama?.mapelId || '',
            babId: babLama?.id || '',
            soalIds: lama.soalIds,
            kelasIds: lama.kelas.map((k) => k.id),
            izinkanPetunjuk: lama.izinkanPetunjuk,
            tenggat: lama.tenggat ? String(lama.tenggat).slice(0, 10) : '',
          });
          return;
        }
        const babAwal = bab.find((b) => sama(b.id, searchParams.get('bab'))) || bab[0];
        setForm((f) => ({
          ...f,
          mapelId: babAwal?.mapelId || mapel[0]?.id || '',
          babId: babAwal?.id || '',
          kelasIds: kelas[0] ? [kelas[0].id] : [],
        }));
      })
      .catch((err) => aktif && setError(err.message || 'Gagal memuat data.'))
      .finally(() => aktif && setLoading(false));
    return () => {
      aktif = false;
    };
  }, [id, modeEdit, searchParams]);

  // Soal di bab terpilih
  useEffect(() => {
    if (!form.babId) {
      setSoalBab([]);
      return undefined;
    }
    let aktif = true;
    listSoal({ babId: form.babId })
      .then((list) => aktif && setSoalBab(list || []))
      .catch(() => aktif && setSoalBab([]));
    return () => {
      aktif = false;
    };
  }, [form.babId]);

  const { mapel, bab, kelas } = referensi;
  const babDiMapel = useMemo(() => bab.filter((b) => sama(b.mapelId, form.mapelId)), [bab, form.mapelId]);
  const soalBisa = useMemo(() => soalBab.filter(bisaDilatih), [soalBab]);
  const soalTerpilih = useMemo(
    () => form.soalIds.map((sid) => soalBab.find((s) => sama(s.id, sid))).filter(Boolean),
    [form.soalIds, soalBab],
  );
  const babAktif = bab.find((b) => sama(b.id, form.babId));

  const gantiMapel = (mapelId) => {
    const babPertama = bab.find((b) => sama(b.mapelId, mapelId));
    setForm((f) => ({ ...f, mapelId, babId: babPertama?.id || '', soalIds: [] }));
    setSoalBaruIds([]);
  };
  const gantiBab = (babId) => {
    setForm((f) => ({ ...f, babId, soalIds: [] }));
    setSoalBaruIds([]);
  };

  const toggleSoal = (soalId) =>
    setForm((f) => ({
      ...f,
      soalIds: f.soalIds.some((x) => sama(x, soalId)) ? f.soalIds.filter((x) => !sama(x, soalId)) : [...f.soalIds, soalId],
    }));
  // Soal yang ditulis langsung di sini: masuk bank soal bab ini & langsung jadi nomor terakhir latihan
  const tambahSoalBaru = (soal) => {
    setSoalBab((daftar) => [...daftar, soal]);
    setSoalBaruIds((ids) => [...ids, soal.id]);
    setForm((f) => ({ ...f, soalIds: [...f.soalIds, soal.id] }));
  };

  const pilihSemua = () => setForm((f) => ({ ...f, soalIds: soalBisa.map((s) => s.id) }));
  const kosongkan = () => setForm((f) => ({ ...f, soalIds: [] }));

  const toggleKelas = (kelasId) =>
    setForm((f) => ({
      ...f,
      kelasIds: f.kelasIds.some((x) => sama(x, kelasId)) ? f.kelasIds.filter((x) => !sama(x, kelasId)) : [...f.kelasIds, kelasId],
    }));

  const simpan = async (status) => {
    setError('');
    setMenyimpan(true);
    try {
      const hasil = await simpanLatihan(
        {
          judul: form.judul,
          babId: form.babId,
          soalIds: form.soalIds,
          kelasIds: form.kelasIds,
          izinkanPetunjuk: form.izinkanPetunjuk,
          tenggat: form.tenggat || null,
          status,
        },
        id,
      );
      navigate(modeEdit ? `/dashboard/latihan/${hasil.id}` : '/dashboard/latihan');
    } catch (err) {
      setError(err.message);
    } finally {
      setMenyimpan(false);
    }
  };

  if (loading) {
    return (
      <div className="dash-card">
        <p className="dash-page-subtitle" style={{ margin: 0 }}>Memuat bank soal & kelas...</p>
      </div>
    );
  }

  const judulBawaan = babAktif ? `Latihan ${babAktif.nama}` : 'Judul latihan';
  const bisaSimpan = form.babId && form.soalIds.length > 0 && form.kelasIds.length > 0 && !menyimpan;

  return (
    <form
      style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
      onSubmit={(e) => {
        e.preventDefault();
        simpan('terbit');
      }}
    >
      <div className="dash-page-header">
        <div>
          <nav className="dash-breadcrumb" aria-label="Lokasi">
            <Link to="/dashboard/latihan">Latihan mandiri</Link>
            <span>/</span>
            <span>{modeEdit ? 'Edit' : 'Buat baru'}</span>
          </nav>
          <h1 className="dash-page-title">{modeEdit ? 'Edit latihan' : 'Buat latihan'}</h1>
          <p className="dash-page-subtitle">
            Pilih paket soal dan kelas tujuan. Setelah diterbitkan, latihan langsung muncul di tab Latihan aplikasi
            siswa.
          </p>
        </div>
      </div>

      {/* 1. Paket */}
      <section className="dash-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2 style={{ margin: 0, fontSize: 15 }}>1 · Paket soal</h2>
        <div className="dash-grid-3">
          <div className="dash-field">
            <label className="dash-label" htmlFor="lat-mapel">Mapel</label>
            <select id="lat-mapel" className="dash-select" value={form.mapelId} onChange={(e) => gantiMapel(e.target.value)}>
              {mapel.map((m) => (
                <option key={m.id} value={m.id}>{m.nama}</option>
              ))}
            </select>
          </div>
          <div className="dash-field">
            <label className="dash-label" htmlFor="lat-bab">Bab</label>
            <select id="lat-bab" className="dash-select" value={form.babId} onChange={(e) => gantiBab(e.target.value)}>
              {babDiMapel.map((b) => (
                <option key={b.id} value={b.id}>{labelBab(b)}</option>
              ))}
            </select>
          </div>
          <div className="dash-field">
            <label className="dash-label" htmlFor="lat-judul">Judul</label>
            <input
              id="lat-judul"
              className="dash-input"
              value={form.judul}
              placeholder={judulBawaan}
              maxLength={150}
              onChange={(e) => setForm((f) => ({ ...f, judul: e.target.value }))}
            />
          </div>
        </div>
      </section>

      {/* 2. Soal */}
      <section className="dash-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 15 }}>2 · Soal latihan</h2>
          <p className="dash-page-subtitle" style={{ margin: '4px 0 0' }}>
            Ambil dari bank soal atau tulis soal baru. Urutan soal di HP mengikuti urutan nomor.
          </p>
        </div>

        <div className="dash-tabs" role="tablist" aria-label="Sumber soal">
          <button
            type="button"
            role="tab"
            aria-selected={sumberSoal === 'bank'}
            className={`dash-tab ${sumberSoal === 'bank' ? 'is-active' : ''}`}
            onClick={() => setSumberSoal('bank')}
          >
            Dari bank soal <span>{soalBisa.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={sumberSoal === 'baru'}
            className={`dash-tab ${sumberSoal === 'baru' ? 'is-active' : ''}`}
            onClick={() => setSumberSoal('baru')}
          >
            + Tulis soal baru {soalBaruIds.length > 0 && <span>{soalBaruIds.length}</span>}
          </button>
        </div>

        {sumberSoal === 'baru' ? (
          <>
            {soalBaruIds.length > 0 && (
              <div className="dash-alert-success">
                {soalBaruIds.length} soal baru sudah masuk latihan ini (nomor{' '}
                {soalBaruIds.map((sid) => form.soalIds.findIndex((x) => sama(x, sid)) + 1).filter((n) => n > 0).join(', ')}).
                Lanjut menulis, atau buka tab <strong>Dari bank soal</strong> untuk mengatur urutannya.
              </div>
            )}
            {form.babId ? (
              <SoalCepatForm mapelId={form.mapelId} babId={form.babId} onTersimpan={tambahSoalBaru} />
            ) : (
              <p className="dash-page-subtitle" style={{ margin: 0 }}>Pilih paket (bab) dulu di langkah 1.</p>
            )}
          </>
        ) : (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 12, color: 'var(--dash-muted)' }}>
                Hanya pilihan ganda & benar/salah yang sudah direview.
              </span>
              <div style={{ display: 'flex', gap: 6 }}>
                <button type="button" className="dash-btn dash-btn-secondary dash-btn-sm" onClick={pilihSemua} disabled={!soalBisa.length}>
                  Pilih semua ({soalBisa.length})
                </button>
                <button type="button" className="dash-btn dash-btn-secondary dash-btn-sm" onClick={kosongkan} disabled={!form.soalIds.length}>
                  Kosongkan
                </button>
              </div>
            </div>

            {soalBab.length === 0 ? (
              <p className="dash-page-subtitle" style={{ margin: 0 }}>
                Bank soal bab ini masih kosong.{' '}
                <button type="button" className="dash-link-btn" onClick={() => setSumberSoal('baru')}>
                  Tulis soal baru
                </button>
              </p>
            ) : (
              <div className="dash-soal-pilih">
                {soalBab.map((soal) => {
                  const urutan = form.soalIds.findIndex((x) => sama(x, soal.id));
                  const alasan = alasanTidakBisa(soal);
                  const dipilih = urutan !== -1;
                  const baru = soalBaruIds.some((x) => sama(x, soal.id));
                  return (
                    <label
                      key={soal.id}
                      className={`dash-pick dash-soal-baris ${dipilih ? 'is-active' : ''} ${alasan ? 'is-disabled' : ''}`}
                    >
                      <input
                        type="checkbox"
                        checked={dipilih}
                        disabled={Boolean(alasan) && !dipilih}
                        onChange={() => toggleSoal(soal.id)}
                      />
                      <span className="dash-soal-urutan" aria-hidden="true">{dipilih ? urutan + 1 : ''}</span>
                      <span style={{ flex: 1, minWidth: 0 }}>
                        <span className="dash-soal-teks">{soal.teks}</span>
                        <span style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
                          {baru && <span className="dash-badge dash-badge-success">Baru</span>}
                          <span className={`dash-badge dash-tipe-${soal.tipeSoal}`}>{labelTipe(soal.tipeSoal)}</span>
                          <span className="dash-badge dash-badge-primary">{soal.levelBloom}</span>
                          <span className="dash-badge">{LABEL_KESULITAN[soal.kesulitan]}</span>
                          {alasan && <span className="dash-badge dash-badge-warning">{alasan}</span>}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
          </>
        )}
      </section>

      {/* 3. Kelas */}
      <section className="dash-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2 style={{ margin: 0, fontSize: 15 }}>3 · Kelas tujuan</h2>
        <div className="dash-grid-3">
          {kelas.map((k) => {
            const dipilih = form.kelasIds.some((x) => sama(x, k.id));
            return (
              <label key={k.id} className={`dash-pick dash-soal-baris ${dipilih ? 'is-active' : ''}`}>
                <input type="checkbox" checked={dipilih} onChange={() => toggleKelas(k.id)} />
                <span>
                  <strong style={{ fontSize: 14 }}>{k.nama}</strong>
                  <span style={{ display: 'block', fontSize: 12, color: 'var(--dash-muted)' }}>
                    {k.jumlahSiswa ?? 0} siswa
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </section>

      {/* 4. Pengaturan */}
      <section className="dash-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2 style={{ margin: 0, fontSize: 15 }}>4 · Pengaturan</h2>
        <div className="dash-grid-2" style={{ alignItems: 'start' }}>
          <label className={`dash-pick dash-soal-baris ${form.izinkanPetunjuk ? 'is-active' : ''}`}>
            <input
              type="checkbox"
              checked={form.izinkanPetunjuk}
              onChange={(e) => setForm((f) => ({ ...f, izinkanPetunjuk: e.target.checked }))}
            />
            <span>
              <strong style={{ fontSize: 14 }}>Izinkan petunjuk</strong>
              <span style={{ display: 'block', fontSize: 12, color: 'var(--dash-muted)', lineHeight: 1.45 }}>
                Siswa boleh mencoret satu opsi salah. Poin soal itu jadi setengah.
              </span>
            </span>
          </label>
          <div className="dash-field">
            <label className="dash-label" htmlFor="lat-tenggat">Tenggat (opsional)</label>
            <input
              id="lat-tenggat"
              type="date"
              className="dash-input"
              style={{ maxWidth: 220 }}
              value={form.tenggat}
              onChange={(e) => setForm((f) => ({ ...f, tenggat: e.target.value }))}
            />
            <span style={{ fontSize: 12, color: 'var(--dash-muted)' }}>
              Hanya pengingat di HP. Latihan tetap bisa dikerjakan sampai Anda menutupnya.
            </span>
          </div>
        </div>
      </section>

      {error && <div className="dash-alert-error" role="alert">{error}</div>}

      <div className="dash-launch-bar">
        <div style={{ fontSize: 13 }}>
          <strong>{form.judul.trim() || judulBawaan}</strong> · {soalTerpilih.length} soal
          {soalTerpilih.length > 0 &&
            ` · ${levelRentang(soalTerpilih)} · ${LABEL_KESULITAN[kesulitanLatihan(soalTerpilih)]}`}{' '}
          · {form.kelasIds.length} kelas
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="dash-btn dash-btn-secondary" disabled={!bisaSimpan} onClick={() => simpan(modeEdit ? undefined : 'draft')}>
            {modeEdit ? 'Simpan perubahan' : 'Simpan draf'}
          </button>
          <button type="submit" className="dash-btn dash-btn-primary" disabled={!bisaSimpan}>
            {menyimpan ? 'Menyimpan...' : 'Terbitkan ke siswa'}
          </button>
        </div>
      </div>
    </form>
  );
}
