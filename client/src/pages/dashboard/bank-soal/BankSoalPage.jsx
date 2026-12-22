// Pemilik: Ardy. Bank soal dikelompokkan per paket: mapel -> bab.
// Guru memilih paket (bab) dulu, lalu melihat & menambah soal di dalamnya (PaketSoalPage).
// Guru juga mengelola mapel & bab miliknya di sini (docs/API.md §3.5).
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  createBab,
  createMapel,
  deleteBab,
  deleteMapel,
  getPaketSoal,
  subscribeData,
  updateBab,
  updateMapel,
  urutkanBab,
} from '../../../services/dashboard/dashboardService';
import { singkatanTipe, TIPE_SOAL } from '../../../utils/soal';
import Ikon from '../../../components/dashboard/Ikon';
import { useConfirm } from '../../../context/ConfirmContext';

// warna petak per mapel, berulang A-B-C-D
const WARNA_MAPEL = ['var(--tile-a)', 'var(--tile-b)', 'var(--tile-c)', 'var(--tile-d)'];

/** Form satu baris untuk menulis / mengganti nama (mapel atau bab). */
function FormNama({ awal = '', placeholder, label, labelSimpan = 'Simpan', onSimpan, onBatal, ringkas = false }) {
  const [nama, setNama] = useState(awal);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const simpan = async (e) => {
    e.preventDefault();
    if (nama.trim() === awal.trim() && awal) {
      onBatal();
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSimpan(nama);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <form onSubmit={simpan} className={`dash-paket-baru ${ringkas ? 'is-ringkas' : ''}`}>
      <input
        className="dash-input"
        value={nama}
        onChange={(e) => setNama(e.target.value)}
        onKeyDown={(e) => e.key === 'Escape' && onBatal()}
        placeholder={placeholder}
        aria-label={label}
        maxLength={150}
        autoFocus
        disabled={saving}
      />
      {ringkas ? (
        <div className="dash-aksi">
          <button type="submit" className="dash-icon-btn is-sm is-primary" title="Simpan" aria-label="Simpan" disabled={saving}>
            <Ikon nama="simpan" ukuran={15} />
          </button>
          <button type="button" className="dash-icon-btn is-sm" title="Batal" aria-label="Batal" onClick={onBatal} disabled={saving}>
            <Ikon nama="batal" ukuran={15} />
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', gap: 6 }}>
          <button type="submit" className="dash-btn dash-btn-primary dash-btn-sm" disabled={saving}>
            {saving ? 'Menyimpan...' : labelSimpan}
          </button>
          <button type="button" className="dash-btn dash-btn-secondary dash-btn-sm" onClick={onBatal} disabled={saving}>
            Batal
          </button>
        </div>
      )}
      {error && <span className="dash-paket-error">{error}</span>}
    </form>
  );
}

function KartuBab({ bab, jumlahSoal, direview, perTipe, warna }) {
  const persen = jumlahSoal ? Math.round((direview / jumlahSoal) * 100) : 0;
  return (
    <Link to={`/dashboard/bank-soal/bab/${bab.id}`} className="dash-paket-card" style={{ '--paket-warna': warna }}>
      <div className="dash-paket-top">
        <span className="dash-paket-nomor">
          <small>Bab</small>
          {bab.nomor || '•'}
        </span>
        <span className="dash-paket-jumlah">
          <strong>{jumlahSoal}</strong> soal
        </span>
      </div>
      <div className="dash-paket-judul">{bab.nama}</div>

      {jumlahSoal === 0 ? (
        <p className="dash-paket-kosong">Paket masih kosong. Klik untuk menambah soal pertama.</p>
      ) : (
        <>
          <div className="dash-paket-tipe">
            {TIPE_SOAL.filter((t) => perTipe[t.value]).map((t) => (
              <span key={t.value} className="dash-badge">
                {singkatanTipe(t.value)} {perTipe[t.value]}
              </span>
            ))}
          </div>
          <div className="dash-paket-review">
            <div className="dash-paket-bar" aria-hidden="true">
              <span style={{ width: `${persen}%` }} />
            </div>
            <span>
              {direview}/{jumlahSoal} siap main
            </span>
          </div>
        </>
      )}
    </Link>
  );
}

export default function BankSoalPage() {
  const confirm = useConfirm();
  const [daftar, setDaftar] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pesan, setPesan] = useState({ tipe: '', teks: '' });
  // form yang sedang terbuka: { jenis: 'mapel-baru' | 'mapel' | 'bab-baru' | 'bab', id }
  const [form, setForm] = useState(null);
  const [sibuk, setSibuk] = useState(false);

  const muatPaket = useCallback(async () => {
    try {
      const res = await getPaketSoal();
      setDaftar(res || []);
      setError('');
    } catch (err) {
      setError(err.message || 'Gagal memuat paket soal.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    muatPaket();
  }, [muatPaket]);

  useEffect(() => subscribeData(muatPaket), [muatPaket]);

  const formTerbuka = (jenis, id = null) => form?.jenis === jenis && form?.id === id;
  const tutupForm = () => setForm(null);
  const kabari = (tipe, teks) => setPesan({ tipe, teks });

  // simpan dari FormNama: tutup form & muat ulang kalau berhasil, lempar error supaya tampil di form
  const simpanLalu = (aksi, teksBerhasil) => async (nama) => {
    await aksi(nama);
    setForm(null);
    kabari('success', teksBerhasil(nama.trim()));
    await muatPaket();
  };

  const jalankan = async (aksi, teksBerhasil) => {
    setSibuk(true);
    try {
      await aksi();
      if (teksBerhasil) kabari('success', teksBerhasil);
      await muatPaket();
    } catch (err) {
      kabari('error', err.message);
    } finally {
      setSibuk(false);
    }
  };

  const hapusMapel = async (mapel, paket) => {
    const info = paket.length ? ` beserta ${paket.length} bab kosongnya` : '';
    const ok = await confirm({
      title: 'Hapus mapel?',
      message: `Mapel "${mapel.nama}"${info} akan dihapus permanen.`,
      confirmLabel: 'Hapus mapel',
      danger: true,
    });
    if (!ok) return;
    jalankan(() => deleteMapel(mapel.id), `Mapel ${mapel.nama} dihapus.`);
  };

  const hapusBab = async (bab) => {
    const ok = await confirm({
      title: 'Hapus bab?',
      message: `Bab ${bab.nomor}: ${bab.nama} akan dihapus. Nomor bab sesudahnya akan bergeser.`,
      confirmLabel: 'Hapus bab',
      danger: true,
    });
    if (!ok) return;
    jalankan(() => deleteBab(bab.id), `Bab ${bab.nama} dihapus.`);
  };

  const geserBab = (mapelId, paket, index, arah) => {
    const ids = paket.map((p) => p.bab.id);
    const tujuan = index + arah;
    [ids[index], ids[tujuan]] = [ids[tujuan], ids[index]];
    jalankan(() => urutkanBab(mapelId, ids));
  };

  const totalSoal = daftar.reduce((n, g) => n + g.paket.reduce((m, p) => m + p.jumlahSoal, 0), 0);
  const totalPaket = daftar.reduce((n, g) => n + g.paket.length, 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 26 }}>
      <div className="dash-page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="dash-page-title">Bank soal</h1>
          <p className="dash-page-subtitle">
            {loading
              ? 'Memuat daftar paket soal...'
              : `${totalSoal} soal dalam ${totalPaket} paket. Pilih paket (mapel & bab) untuk melihat atau menambah soal.`}
          </p>
        </div>
        {!loading && (
          <button type="button" className="dash-btn dash-btn-primary" onClick={() => setForm({ jenis: 'mapel-baru', id: null })}>
            Mapel baru
          </button>
        )}
      </div>

      {error && <div className="dash-alert-error" role="alert">{error}</div>}
      {pesan.teks && (
        <div className={pesan.tipe === 'error' ? 'dash-alert-error' : 'dash-alert-success'} role="status">
          {pesan.teks}
        </div>
      )}

      {formTerbuka('mapel-baru') && (
        <FormNama
          label="Nama mapel baru"
          placeholder="Nama mapel baru, mis. Kimia"
          labelSimpan="Tambah mapel"
          onSimpan={simpanLalu(createMapel, (n) => `Mapel ${n} ditambahkan. Lanjut tambah bab pertamanya.`)}
          onBatal={tutupForm}
        />
      )}

      {!loading && daftar.length === 0 && (
        <div className="dash-card">
          <p className="dash-page-subtitle" style={{ margin: 0 }}>
            Belum ada mapel. Tambahkan mapel yang Anda ajar, lalu susun bab dan soalnya.
          </p>
        </div>
      )}

      {!loading &&
        daftar.map(({ mapel, paket }, i) => (
          <section key={mapel.id} className="dash-paket-grup">
            {formTerbuka('mapel', mapel.id) ? (
              <FormNama
                ringkas
                awal={mapel.nama}
                label="Nama mapel"
                onSimpan={simpanLalu((nama) => updateMapel(mapel.id, nama), (n) => `Nama mapel diganti jadi ${n}.`)}
                onBatal={tutupForm}
              />
            ) : (
              <div className="dash-paket-grup-head">
                <span className="dash-paket-mapel-dot" style={{ background: WARNA_MAPEL[i % 4] }} aria-hidden="true" />
                <h2>{mapel.nama}</h2>
                <span className="dash-paket-count">{paket.length} paket</span>
                <div className="dash-aksi" style={{ marginLeft: 'auto' }}>
                  <button
                    type="button"
                    className="dash-icon-btn is-sm"
                    title="Ganti nama mapel"
                    aria-label={`Ganti nama mapel ${mapel.nama}`}
                    onClick={() => setForm({ jenis: 'mapel', id: mapel.id })}
                  >
                    <Ikon nama="edit" ukuran={15} />
                  </button>
                  <button
                    type="button"
                    className="dash-icon-btn is-sm is-danger"
                    title="Hapus mapel"
                    aria-label={`Hapus mapel ${mapel.nama}`}
                    disabled={sibuk}
                    onClick={() => hapusMapel(mapel, paket)}
                  >
                    <Ikon nama="hapus" ukuran={15} />
                  </button>
                  <button
                    type="button"
                    className="dash-btn dash-btn-secondary dash-btn-sm"
                    onClick={() => setForm(formTerbuka('bab-baru', mapel.id) ? null : { jenis: 'bab-baru', id: mapel.id })}
                  >
                    Bab baru
                  </button>
                </div>
              </div>
            )}

            {formTerbuka('bab-baru', mapel.id) && (
              <FormNama
                label="Nama bab baru"
                placeholder={`Nama Bab ${paket.length + 1}, mis. Fungsi Kuadrat`}
                onSimpan={simpanLalu((nama) => createBab(mapel.id, nama), (n) => `Bab ${n} ditambahkan ke ${mapel.nama}.`)}
                onBatal={tutupForm}
              />
            )}

            {paket.length === 0 ? (
              <p className="dash-page-subtitle">Belum ada bab di mapel ini.</p>
            ) : (
              <div className="dash-paket-grid">
                {paket.map((p, index) =>
                  formTerbuka('bab', p.bab.id) ? (
                    <div key={p.bab.id} className="dash-paket-card is-edit" style={{ '--paket-warna': WARNA_MAPEL[i % 4] }}>
                      <span className="dash-paket-nomor">
                        <small>Bab</small>
                        {p.bab.nomor}
                      </span>
                      <FormNama
                        ringkas
                        awal={p.bab.nama}
                        label={`Nama bab ${p.bab.nomor}`}
                        onSimpan={simpanLalu((nama) => updateBab(p.bab.id, nama), (n) => `Nama bab diganti jadi ${n}.`)}
                        onBatal={tutupForm}
                      />
                    </div>
                  ) : (
                    <div key={p.bab.id} className="dash-paket-item">
                      <KartuBab {...p} warna={WARNA_MAPEL[i % 4]} />
                      <div className="dash-paket-alat" role="group" aria-label={`Kelola Bab ${p.bab.nomor}`}>
                        <button
                          type="button"
                          className="dash-icon-btn is-xs"
                          title="Pindah ke kiri"
                          aria-label={`Pindahkan ${mapel.nama} Bab ${p.bab.nomor} ke kiri`}
                          disabled={sibuk || index === 0}
                          onClick={() => geserBab(mapel.id, paket, index, -1)}
                        >
                          <Ikon nama="kiri" ukuran={14} />
                        </button>
                        <button
                          type="button"
                          className="dash-icon-btn is-xs"
                          title="Pindah ke kanan"
                          aria-label={`Pindahkan ${mapel.nama} Bab ${p.bab.nomor} ke kanan`}
                          disabled={sibuk || index === paket.length - 1}
                          onClick={() => geserBab(mapel.id, paket, index, 1)}
                        >
                          <Ikon nama="kanan" ukuran={14} />
                        </button>
                        <button
                          type="button"
                          className="dash-icon-btn is-xs"
                          title="Ganti nama bab"
                          aria-label={`Ganti nama ${mapel.nama} Bab ${p.bab.nomor}`}
                          onClick={() => setForm({ jenis: 'bab', id: p.bab.id })}
                        >
                          <Ikon nama="edit" ukuran={14} />
                        </button>
                        <button
                          type="button"
                          className="dash-icon-btn is-xs is-danger"
                          title="Hapus bab"
                          aria-label={`Hapus ${mapel.nama} Bab ${p.bab.nomor}`}
                          disabled={sibuk}
                          onClick={() => hapusBab(p.bab)}
                        >
                          <Ikon nama="hapus" ukuran={14} />
                        </button>
                      </div>
                    </div>
                  ),
                )}
              </div>
            )}
          </section>
        ))}
    </div>
  );
}
