// Pemilik: Ardy. Halaman daftar kelas (grid full-width). Klik kartu kelas untuk membuka QR & daftar siswanya.
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  createKelas,
  deleteKelas,
  listKelas,
  subscribeData,
  updateKelas,
} from '../../../services/dashboard/dashboardService';
import Ikon from '../../../components/dashboard/Ikon';
import { useConfirm } from '../../../context/ConfirmContext';

const FORM_KOSONG = { id: null, nama: '', waliKelas: '', tahunAjaran: '' };

function ModalFormKelas({ awal, onSimpan, onBatal }) {
  const [form, setForm] = useState(awal);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const simpan = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await onSimpan(form);
    } catch (err) {
      setError(err.message || 'Gagal menyimpan kelas.');
      setSaving(false);
    }
  };

  return (
    <div
      className="dash-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-kelas-judul"
      onClick={(e) => e.target === e.currentTarget && !saving && onBatal()}
    >
      <div className="dash-modal" style={{ maxWidth: 440 }}>
        <div className="dash-modal-head">
          <h2 id="modal-kelas-judul" style={{ margin: 0, fontSize: 18 }}>
            {form.id ? 'Edit kelas' : 'Buat kelas baru'}
          </h2>
          <button type="button" className="dash-icon-btn is-sm" onClick={onBatal} disabled={saving} aria-label="Tutup">
            <Ikon nama="tutup" ukuran={16} />
          </button>
        </div>

        <form onSubmit={simpan} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {error && (
            <div className="dash-alert-error" role="alert">
              {error}
            </div>
          )}

          <div className="dash-field">
            <label className="dash-label" htmlFor="kelas-nama">Nama kelas *</label>
            <input
              id="kelas-nama"
              className="dash-input"
              placeholder="Contoh: XI IPA 3"
              value={form.nama}
              onChange={(e) => setForm((f) => ({ ...f, nama: e.target.value }))}
              autoFocus
              required
            />
          </div>

          <div className="dash-field">
            <label className="dash-label" htmlFor="kelas-wali">Wali kelas (opsional)</label>
            <input
              id="kelas-wali"
              className="dash-input"
              placeholder="Contoh: Siti Rahma, S.Pd."
              value={form.waliKelas}
              onChange={(e) => setForm((f) => ({ ...f, waliKelas: e.target.value }))}
            />
          </div>

          <div className="dash-field">
            <label className="dash-label" htmlFor="kelas-tahun">Tahun ajaran (opsional)</label>
            <input
              id="kelas-tahun"
              className="dash-input"
              placeholder="Contoh: 2026/2027"
              value={form.tahunAjaran}
              onChange={(e) => setForm((f) => ({ ...f, tahunAjaran: e.target.value }))}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
            <button type="button" className="dash-btn dash-btn-secondary" onClick={onBatal} disabled={saving}>
              Batal
            </button>
            <button type="submit" className="dash-btn dash-btn-primary" disabled={saving}>
              {saving ? 'Menyimpan...' : form.id ? 'Simpan perubahan' : 'Buat kelas'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function KelasSiswaPage() {
  const confirm = useConfirm();
  const [kelasList, setKelasList] = useState([]);
  const [formKelas, setFormKelas] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pesan, setPesan] = useState({ tipe: '', teks: '' });

  const kabari = (tipe, teks) => setPesan({ tipe, teks });

  const muatKelas = useCallback(async () => {
    try {
      setKelasList((await listKelas()) || []);
    } catch (err) {
      kabari('error', err.message || 'Gagal memuat daftar kelas.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    muatKelas();
  }, [muatKelas]);

  useEffect(() => subscribeData(muatKelas), [muatKelas]);

  const simpanKelas = async (form) => {
    if (form.id) {
      await updateKelas(form.id, form);
      kabari('success', `Kelas ${form.nama.trim()} diperbarui.`);
    } else {
      const baru = await createKelas(form);
      kabari('success', `Kelas ${baru.nama} dibuat. Klik kartunya untuk membuka QR dan menambahkan siswa.`);
    }
    setFormKelas(null);
    await muatKelas();
  };

  const hapusKelas = async (e, kelas) => {
    e.preventDefault();
    e.stopPropagation();
    const info = kelas.jumlahSiswa
      ? ` ${kelas.jumlahSiswa} siswa akan keluar dari kelas, tapi akun mereka tetap ada dan bisa bergabung ke kelas lain.`
      : '';
    const ok = await confirm({
      title: `Hapus kelas ${kelas.nama}?`,
      message: `Kelas akan dihapus permanen.${info}`,
      confirmLabel: 'Hapus kelas',
      danger: true,
    });
    if (!ok) return;
    try {
      await deleteKelas(kelas.id);
      kabari('success', `Kelas ${kelas.nama} dihapus.`);
      await muatKelas();
    } catch (err) {
      kabari('error', err.message || 'Gagal menghapus kelas.');
    }
  };

  const bukaEdit = (e, k) => {
    e.preventDefault();
    e.stopPropagation();
    setFormKelas({
      id: k.id,
      nama: k.nama,
      waliKelas: k.waliKelas || '',
      tahunAjaran: k.tahunAjaran || '',
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="dash-page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="dash-page-title">Kelas & siswa</h1>
          <p className="dash-page-subtitle">
            Pilih salah satu kelas untuk membuka QR code dan mengelola daftar siswanya secara layar penuh.
          </p>
        </div>
        <button
          type="button"
          className="dash-btn dash-btn-primary"
          onClick={() => setFormKelas(FORM_KOSONG)}
        >
          Kelas baru
        </button>
      </div>

      {pesan.teks && (
        <div className={pesan.tipe === 'error' ? 'dash-alert-error' : 'dash-alert-success'} role="status">
          {pesan.teks}
        </div>
      )}

      {loading ? (
        <div className="dash-card" style={{ padding: 28 }}>
          <p className="dash-page-subtitle" style={{ margin: 0 }}>Memuat daftar kelas...</p>
        </div>
      ) : kelasList.length === 0 ? (
        <div className="dash-card" style={{ padding: 36, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: 18 }}>Belum ada kelas</h2>
          <p className="dash-page-subtitle" style={{ margin: 0, maxWidth: 380 }}>
            Buat kelas pertamamu untuk mendapatkan kode kelas, QR code, dan menambahkan siswa.
          </p>
          <button
            type="button"
            className="dash-btn dash-btn-primary"
            onClick={() => setFormKelas(FORM_KOSONG)}
          >
            Buat kelas pertama
          </button>
        </div>
      ) : (
        <div className="dash-kelas-grid">
          {kelasList.map((k) => (
            <Link key={k.id} to={`/dashboard/kelas-siswa/${k.id}`} className="dash-card dash-kelas-card">
              <div className="dash-kelas-card-top">
                <div>
                  <h2 className="dash-kelas-card-title">{k.nama}</h2>
                  <p className="dash-kelas-card-meta">
                    {k.waliKelas || 'Belum ada wali kelas'}
                    {k.tahunAjaran ? ` · ${k.tahunAjaran}` : ''}
                  </p>
                </div>
                <div className="dash-aksi">
                  <button
                    type="button"
                    className="dash-icon-btn is-sm"
                    title="Edit kelas"
                    aria-label={`Edit kelas ${k.nama}`}
                    onClick={(e) => bukaEdit(e, k)}
                  >
                    <Ikon nama="edit" ukuran={15} />
                  </button>
                  <button
                    type="button"
                    className="dash-icon-btn is-sm is-danger"
                    title="Hapus kelas"
                    aria-label={`Hapus kelas ${k.nama}`}
                    onClick={(e) => hapusKelas(e, k)}
                  >
                    <Ikon nama="hapus" ukuran={15} />
                  </button>
                </div>
              </div>

              <div className="dash-kelas-card-foot">
                <span className="dash-kelas-card-stat">
                  <strong>{k.jumlahSiswa}</strong> siswa
                </span>
                <span className="dash-kelas-card-kode">
                  Kode <code>{k.kodeKelas}</code>
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      {formKelas && (
        <ModalFormKelas
          awal={formKelas}
          onSimpan={simpanKelas}
          onBatal={() => setFormKelas(null)}
        />
      )}
    </div>
  );
}
