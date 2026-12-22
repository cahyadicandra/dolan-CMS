// Pemilik: Ardy. Halaman detail kelas: QR & Kode kelas di kiri, daftar siswa di kanan.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  deleteKelas,
  keluarkanSiswa,
  kodeKelasBaru,
  listKelas,
  listSiswaByKelas,
  listTimKelas,
  subscribeData,
  tambahSiswaKelas,
  ubahSiswaKelas,
} from '../../../services/dashboard/dashboardService';
import QrCodeBox from '../../../components/smartboard/QrCodeBox';
import Ikon from '../../../components/dashboard/Ikon';
import { QR_KELAS, TIM } from '../../../utils/tim';
import { useConfirm } from '../../../context/ConfirmContext';

const sama = (a, b) => String(a) === String(b);

const formatTanggal = (iso) =>
  iso ? new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';

function ModalTambahSiswa({ kelas, onSimpan, onTutup }) {
  const [nama, setNama] = useState('');
  const [nis, setNis] = useState('');
  const [tim, setTim] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const simpan = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await onSimpan({
        nama: nama.trim(),
        nis: nis.trim(),
        tim: tim || null,
        email: email.trim() || undefined,
        password: password || undefined,
      });
    } catch (err) {
      setError(err.message || 'Gagal menambahkan siswa.');
      setSaving(false);
    }
  };

  return (
    <div
      className="dash-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-tambah-siswa-judul"
      onClick={(e) => e.target === e.currentTarget && !saving && onTutup()}
    >
      <div className="dash-modal" style={{ maxWidth: 460 }}>
        <div className="dash-modal-head">
          <h2 id="modal-tambah-siswa-judul" style={{ margin: 0, fontSize: 18 }}>
            Tambah siswa ke {kelas.nama}
          </h2>
          <button
            type="button"
            className="dash-icon-btn is-sm"
            onClick={onTutup}
            disabled={saving}
            aria-label="Tutup form tambah siswa"
          >
            <Ikon nama="tutup" ukuran={16} />
          </button>
        </div>

        <p className="dash-page-subtitle" style={{ margin: '0 0 14px' }}>
          Siswa tidak perlu membuat akun sendiri. Setelah ditambahkan, siswa langsung login di aplikasi dengan kode kelas{' '}
          <code>{kelas.kodeKelas}</code> dan <strong>NIS</strong>.
        </p>

        <form onSubmit={simpan} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {error && (
            <div className="dash-alert-error" role="alert">
              {error}
            </div>
          )}

          <div className="dash-field">
            <label className="dash-label" htmlFor="tambah-siswa-nama">
              Nama lengkap *
            </label>
            <input
              id="tambah-siswa-nama"
              className="dash-input"
              placeholder="Contoh: Budi Santoso"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              minLength={3}
              autoFocus
              required
            />
          </div>

          <div className="dash-field">
            <label className="dash-label" htmlFor="tambah-siswa-nis">
              NIS *
            </label>
            <input
              id="tambah-siswa-nis"
              className="dash-input"
              placeholder="Contoh: 20240115"
              value={nis}
              onChange={(e) => setNis(e.target.value)}
              maxLength={30}
              required
            />
          </div>

          <div className="dash-field">
            <label className="dash-label" htmlFor="tambah-siswa-tim">
              Tim (opsional)
            </label>
            <select
              id="tambah-siswa-tim"
              className="dash-select"
              value={tim}
              onChange={(e) => setTim(e.target.value)}
            >
              <option value="">Belum pilih tim</option>
              {TIM.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.id} · {t.nama}
                </option>
              ))}
            </select>
          </div>

          <div className="dash-field">
            <label className="dash-label" htmlFor="tambah-siswa-email">
              Email (opsional)
            </label>
            <input
              id="tambah-siswa-email"
              type="email"
              className="dash-input"
              placeholder="Kosongkan untuk dibuat otomatis"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="dash-field">
            <label className="dash-label" htmlFor="tambah-siswa-password">
              Kata sandi (opsional)
            </label>
            <input
              id="tambah-siswa-password"
              type="password"
              className="dash-input"
              placeholder="Opsional (min. 6 karakter)"
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
            <button type="button" className="dash-btn dash-btn-secondary" onClick={onTutup} disabled={saving}>
              Batal
            </button>
            <button type="submit" className="dash-btn dash-btn-primary" disabled={saving}>
              {saving ? 'Menyimpan...' : 'Tambah siswa'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ModalQrKelas({ kelas, disalin, onSalin, onGantiKode, onTutup }) {
  return (
    <div
      className="dash-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-qr-kelas-judul"
      onClick={(e) => e.target === e.currentTarget && onTutup()}
    >
      <div className="dash-modal" style={{ maxWidth: 420 }}>
        <div className="dash-modal-head">
          <h2 id="modal-qr-kelas-judul" style={{ margin: 0, fontSize: 18 }}>
            QR & Kode kelas {kelas.nama}
          </h2>
          <button
            type="button"
            className="dash-icon-btn is-sm"
            onClick={onTutup}
            aria-label="Tutup QR kelas"
          >
            <Ikon nama="tutup" ukuran={16} />
          </button>
        </div>

        <div className="dash-qr-modal-body">
          <QrCodeBox value={QR_KELAS(kelas.kodeKelas)} label={`QR kelas ${kelas.nama}`} ukuran={210} />

          <div className="dash-kode-kelas" aria-label={`Kode kelas ${kelas.kodeKelas.split('').join(' ')}`}>
            {kelas.kodeKelas.split('').map((c, i) => (
              <span key={i}>{c}</span>
            ))}
          </div>

          <ol className="dash-langkah">
            <li>
              Siswa yang sudah ditambahkan guru langsung masuk pakai <strong>Kode kelas + NIS</strong>.
            </li>
            <li>
              Siswa baru bisa pindai QR ini lewat menu <strong>Gabung kelas</strong> di aplikasi DOLAN.
            </li>
          </ol>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
            <button type="button" className="dash-btn dash-btn-primary dash-btn-sm" onClick={onSalin}>
              {disalin ? '✓ Kode disalin' : 'Salin kode'}
            </button>
            <button type="button" className="dash-btn dash-btn-secondary dash-btn-sm" onClick={onGantiKode}>
              Buat kode baru
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function KelasDetailPage() {
  const confirm = useConfirm();
  const { kelasId } = useParams();
  const navigate = useNavigate();
  const [kelas, setKelas] = useState(null);
  const [siswaList, setSiswaList] = useState([]);
  const [timList, setTimList] = useState([]);
  const [cari, setCari] = useState('');
  const [filterTim, setFilterTim] = useState('semua');
  const [halaman, setHalaman] = useState(1);
  const [perHalaman, setPerHalaman] = useState(10);
  const [bukaTambahSiswa, setBukaTambahSiswa] = useState(false);
  const [bukaQr, setBukaQr] = useState(false);
  const [loading, setLoading] = useState(true);
  const [tidakKetemu, setTidakKetemu] = useState(false);
  const [pesan, setPesan] = useState({ tipe: '', teks: '' });
  const [disalin, setDisalin] = useState(false);

  const kabari = (tipe, teks) => setPesan({ tipe, teks });

  const muatSemua = useCallback(async () => {
    try {
      const daftar = (await listKelas()) || [];
      const ketemu = daftar.find((k) => sama(k.id, kelasId));
      if (!ketemu) {
        setTidakKetemu(true);
        setKelas(null);
        return;
      }
      setTidakKetemu(false);
      setKelas(ketemu);
      const [siswa, tim] = await Promise.all([listSiswaByKelas(ketemu.id), listTimKelas(ketemu.id)]);
      setSiswaList(siswa || []);
      setTimList(tim || []);
    } catch (err) {
      kabari('error', err.message || 'Gagal memuat detail kelas.');
    } finally {
      setLoading(false);
    }
  }, [kelasId]);

  useEffect(() => {
    setLoading(true);
    muatSemua();
  }, [muatSemua]);

  useEffect(() => subscribeData(muatSemua), [muatSemua]);

  const salinKode = async () => {
    if (!kelas) return;
    try {
      await navigator.clipboard.writeText(kelas.kodeKelas);
      setDisalin(true);
      setTimeout(() => setDisalin(false), 2000);
    } catch {
      kabari('error', 'Browser tidak mengizinkan menyalin. Salin kodenya secara manual.');
    }
  };

  const gantiKode = async () => {
    if (!kelas) return;
    const ok = await confirm({
      title: 'Buat kode kelas baru?',
      message: 'QR dan kode lama tidak bisa dipakai lagi. Siswa yang sudah bergabung tetap di kelas.',
      confirmLabel: 'Buat kode baru',
    });
    if (!ok) return;
    try {
      const k = await kodeKelasBaru(kelas.id);
      setKelas(k);
      setDisalin(false);
      kabari('success', `Kode kelas ${kelas.nama} sekarang ${k.kodeKelas}.`);
    } catch (err) {
      kabari('error', err.message || 'Gagal membuat kode baru.');
    }
  };

  const hapusKelasIni = async () => {
    if (!kelas) return;
    const info = siswaList.length
      ? ` ${siswaList.length} siswa akan keluar dari kelas, tapi akun mereka tetap ada dan bisa bergabung ke kelas lain.`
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
      navigate('/dashboard/kelas-siswa', { replace: true });
    } catch (err) {
      kabari('error', err.message || 'Gagal menghapus kelas.');
    }
  };

  const tambahSiswa = async (payload) => {
    const baru = await tambahSiswaKelas(kelas.id, payload);
    setBukaTambahSiswa(false);
    kabari(
      'success',
      `Siswa ${baru.nama} ditambahkan. Siswa bisa langsung masuk dengan kode kelas ${kelas.kodeKelas} dan NIS ${baru.nis}.`,
    );
    await muatSemua();
  };

  const ubahSiswa = async (siswa, patch, teksBerhasil) => {
    try {
      const baru = await ubahSiswaKelas(kelas.id, siswa.id, patch);
      setSiswaList((daftar) => daftar.map((s) => (sama(s.id, siswa.id) ? { ...s, ...baru } : s)));
      if (patch.tim !== undefined) setTimList((await listTimKelas(kelas.id)) || []);
      kabari('success', teksBerhasil);
    } catch (err) {
      kabari('error', err.message || 'Gagal menyimpan perubahan siswa.');
    }
  };

  const simpanNis = (siswa, nilai) => {
    const nis = nilai.trim();
    if (nis === (siswa.nis || '')) return;
    ubahSiswa(siswa, { nis }, nis ? `NIS ${siswa.nama} disimpan.` : `NIS ${siswa.nama} dikosongkan.`);
  };

  const keluarkan = async (siswa) => {
    const ok = await confirm({
      title: `Keluarkan ${siswa.nama}?`,
      message: `Siswa akan dikeluarkan dari ${kelas.nama}. Akunnya tetap ada dan bisa bergabung lagi dengan kode kelas.`,
      confirmLabel: 'Keluarkan',
      danger: true,
    });
    if (!ok) return;
    try {
      await keluarkanSiswa(kelas.id, siswa.id);
      kabari('success', `${siswa.nama} dikeluarkan dari kelas.`);
      await muatSemua();
    } catch (err) {
      kabari('error', err.message || 'Gagal mengeluarkan siswa.');
    }
  };

  const toggleFilterTim = (nilai) => {
    setFilterTim((prev) => (prev === nilai ? 'semua' : nilai));
    setHalaman(1);
  };
  const tanpaTim = siswaList.filter((s) => !s.tim).length;

  const siswaTampil = useMemo(() => {
    const q = cari.trim().toLowerCase();
    return siswaList.filter((s) => {
      if (filterTim === 'kosong' && s.tim) return false;
      if (['A', 'B', 'C', 'D'].includes(filterTim) && s.tim !== filterTim) return false;
      if (!q) return true;
      return [s.nama, s.email, s.nis].some((x) => String(x || '').toLowerCase().includes(q));
    });
  }, [siswaList, cari, filterTim]);

  const totalHalaman = Math.max(1, Math.ceil(siswaTampil.length / perHalaman));
  const halamanAktif = Math.min(halaman, totalHalaman);
  const indeksAwal = (halamanAktif - 1) * perHalaman;
  const siswaHalaman = siswaTampil.slice(indeksAwal, indeksAwal + perHalaman);
  const tampilDari = siswaTampil.length ? indeksAwal + 1 : 0;
  const tampilSampai = Math.min(indeksAwal + perHalaman, siswaTampil.length);

  if (loading) {
    return (
      <div className="dash-card" style={{ padding: 28 }}>
        <p className="dash-page-subtitle" style={{ margin: 0 }}>Memuat detail kelas...</p>
      </div>
    );
  }

  if (tidakKetemu || !kelas) {
    return (
      <div className="dash-card" style={{ padding: 28, display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'flex-start' }}>
        <h2 style={{ margin: 0 }}>Kelas tidak ditemukan</h2>
        <p className="dash-page-subtitle" style={{ margin: 0 }}>
          Kelas yang kamu buka mungkin sudah dihapus.
        </p>
        <Link to="/dashboard/kelas-siswa" className="dash-btn dash-btn-primary dash-btn-sm">
          Kembali ke daftar kelas
        </Link>
      </div>
    );
  }

  return (
    <div className="dash-kd-page">
      {/* Header navigasi & aksi utama */}
      <div className="dash-kd-topbar">
        <div className="dash-kd-title-wrap">
          <Link to="/dashboard/kelas-siswa" className="dash-btn dash-btn-secondary dash-btn-sm">
            Daftar kelas
          </Link>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h1 className="dash-page-title" style={{ margin: 0, fontSize: 22 }}>{kelas.nama}</h1>
              <span className="dash-paket-count">{siswaList.length} siswa</span>
            </div>
            <p className="dash-page-subtitle" style={{ margin: 0 }}>
              {kelas.waliKelas || 'Belum ada wali kelas'}
              {kelas.tahunAjaran ? ` · ${kelas.tahunAjaran}` : ''}
            </p>
          </div>
        </div>

        <div className="dash-kelas-head-actions">
          <button
            type="button"
            className="dash-kode-pill"
            onClick={salinKode}
            title="Klik untuk menyalin kode kelas"
          >
            <small>{disalin ? 'Disalin!' : 'Kode'}</small>
            <code>{kelas.kodeKelas}</code>
          </button>
          <button
            type="button"
            className="dash-btn dash-btn-secondary dash-btn-sm"
            onClick={() => setBukaQr(true)}
          >
            Tampilkan QR
          </button>
          <button
            type="button"
            className="dash-btn dash-btn-primary dash-btn-sm"
            onClick={() => setBukaTambahSiswa(true)}
          >
            Tambah siswa
          </button>
          <button
            type="button"
            className="dash-icon-btn is-sm is-danger"
            title="Hapus kelas"
            aria-label={`Hapus kelas ${kelas.nama}`}
            onClick={hapusKelasIni}
          >
            <Ikon nama="hapus" ukuran={15} />
          </button>
        </div>
      </div>

      {pesan.teks && (
        <div className={pesan.tipe === 'error' ? 'dash-alert-error' : 'dash-alert-success'} role="status">
          {pesan.teks}
        </div>
      )}

      {/* Tabel siswa full-width tanpa scroll ke kanan */}
      <section className="dash-card dash-siswa-card">
          <div className="dash-siswa-toolbar">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <h2 style={{ margin: 0, fontSize: 16 }}>Daftar siswa</h2>
              {filterTim !== 'semua' && (
                <button
                  type="button"
                  className="dash-btn dash-btn-secondary dash-btn-sm"
                  onClick={() => {
                    setFilterTim('semua');
                    setHalaman(1);
                  }}
                >
                  Tampilkan semua
                </button>
              )}
            </div>
            <input
              type="search"
              className="dash-input dash-siswa-search"
              placeholder="Cari nama, email, atau NIS"
              aria-label="Cari siswa"
              value={cari}
              onChange={(e) => {
                setCari(e.target.value);
                setHalaman(1);
              }}
            />
          </div>

          <div className="dash-tim-ringkas" role="group" aria-label="Filter berdasarkan tim">
            {timList.map((t) => {
              const meta = TIM.find((x) => x.id === t.id);
              const aktif = filterTim === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  className={`dash-tim-chip ${aktif ? 'is-active' : ''}`}
                  style={{ '--tim-warna': meta?.warna, '--tim-teks': meta?.teks }}
                  aria-pressed={aktif}
                  onClick={() => toggleFilterTim(t.id)}
                >
                  <span className="dash-tim-huruf">{t.id}</span>
                  <span>
                    <strong>{t.nama.replace('Tim ', '')}</strong>
                    <small>{t.anggota.length} siswa</small>
                  </span>
                </button>
              );
            })}
            <button
              type="button"
              className={`dash-tim-chip is-kosong ${filterTim === 'kosong' ? 'is-active' : ''}`}
              aria-pressed={filterTim === 'kosong'}
              onClick={() => toggleFilterTim('kosong')}
            >
              <span className="dash-tim-huruf">–</span>
              <span>
                <strong>Tanpa tim</strong>
                <small>{tanpaTim} siswa</small>
              </span>
            </button>
          </div>

          <div className="dash-siswa-table-wrap dash-kd-table-wrap">
            <table className="dash-table dash-table-siswa">
              <thead>
                <tr>
                  <th>Siswa</th>
                  <th style={{ width: 150 }}>NIS</th>
                  <th style={{ width: 170 }}>Tim</th>
                  <th style={{ width: 120 }}>Bergabung</th>
                  <th style={{ width: 64, textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {siswaList.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="dash-page-subtitle" style={{ textAlign: 'center', padding: 32 }}>
                      Belum ada siswa. Klik <strong>Tambah siswa</strong> atau <strong>Tampilkan QR</strong> di atas.
                    </td>
                  </tr>
                ) : siswaTampil.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="dash-page-subtitle" style={{ textAlign: 'center', padding: 32 }}>
                      Tidak ada siswa yang cocok dengan filter saat ini.
                    </td>
                  </tr>
                ) : (
                  siswaHalaman.map((s) => (
                    <tr key={s.id}>
                      <td className="dash-cell-siswa">
                        <div style={{ fontWeight: 700, fontSize: 13.5 }}>{s.nama}</div>
                        <div style={{ fontSize: 11.5, color: 'var(--dash-muted)', wordBreak: 'break-word' }}>{s.email}</div>
                      </td>
                      <td className="dash-cell-nis" data-label="NIS">
                        <input
                          key={`${s.id}-${s.nis || ''}`}
                          className="dash-input dash-input-sel"
                          defaultValue={s.nis || ''}
                          placeholder="Isi NIS"
                          aria-label={`NIS ${s.nama}`}
                          maxLength={30}
                          onBlur={(e) => simpanNis(s, e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                        />
                      </td>
                      <td className="dash-cell-tim" data-label="Tim">
                        <select
                          className="dash-select dash-input-sel"
                          value={s.tim || ''}
                          aria-label={`Tim ${s.nama}`}
                          onChange={(e) => {
                            const tim = e.target.value || null;
                            const nama = TIM.find((t) => t.id === tim)?.nama;
                            ubahSiswa(s, { tim }, nama ? `${s.nama} dipindah ke ${nama}.` : `${s.nama} dikeluarkan dari timnya.`);
                          }}
                        >
                          <option value="">Belum pilih</option>
                          {TIM.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.id} · {t.nama}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="dash-cell-tgl" style={{ fontSize: 12, whiteSpace: 'nowrap', color: 'var(--dash-muted)' }}>
                        {formatTanggal(s.bergabungAt)}
                      </td>
                      <td className="dash-cell-aksi">
                        <div className="dash-aksi" style={{ justifyContent: 'flex-end' }}>
                          <button
                            type="button"
                            className="dash-icon-btn is-sm is-danger"
                            title="Keluarkan dari kelas"
                            aria-label={`Keluarkan ${s.nama} dari kelas`}
                            onClick={() => keluarkan(s)}
                          >
                            <Ikon nama="keluar" ukuran={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {siswaTampil.length > 0 && (
            <div className="dash-siswa-pagination">
              <span className="dash-hint">
                Menampilkan <strong>{tampilDari}–{tampilSampai}</strong> dari <strong>{siswaTampil.length}</strong> siswa
              </span>

              <div className="dash-pagination-controls">
                <label className="dash-pagination-size">
                  <span>Baris:</span>
                  <select
                    className="dash-select dash-input-sel"
                    style={{ minWidth: 68 }}
                    value={perHalaman}
                    aria-label="Jumlah siswa per halaman"
                    onChange={(e) => {
                      setPerHalaman(Number(e.target.value));
                      setHalaman(1);
                    }}
                  >
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                    <option value={50}>50</option>
                  </select>
                </label>

                <button
                  type="button"
                  className="dash-btn dash-btn-secondary dash-btn-sm"
                  onClick={() => setHalaman((p) => Math.max(1, p - 1))}
                  disabled={halamanAktif <= 1}
                >
                  Sebelumnya
                </button>
                <span className="dash-pagination-page">
                  {halamanAktif} / {totalHalaman}
                </span>
                <button
                  type="button"
                  className="dash-btn dash-btn-secondary dash-btn-sm"
                  onClick={() => setHalaman((p) => Math.min(totalHalaman, p + 1))}
                  disabled={halamanAktif >= totalHalaman}
                >
                  Berikutnya
                </button>
              </div>
            </div>
          )}
        </section>

      {bukaTambahSiswa && (
        <ModalTambahSiswa
          kelas={kelas}
          onSimpan={tambahSiswa}
          onTutup={() => setBukaTambahSiswa(false)}
        />
      )}

      {bukaQr && (
        <ModalQrKelas
          kelas={kelas}
          disalin={disalin}
          onSalin={salinKode}
          onGantiKode={gantiKode}
          onTutup={() => setBukaQr(false)}
        />
      )}
    </div>
  );
}
