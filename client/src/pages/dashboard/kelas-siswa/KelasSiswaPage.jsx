// Pemilik: Ardy. Halaman Kelas & Siswa (docs/API.md §3.4).
// Guru membuat kelas lalu membagikan QR / kode kelas. Siswa mendaftar sendiri di aplikasi DOLAN
// dan bergabung dengan memindai QR itu; guru cukup mengisi NIS, memindah tim, atau mengeluarkan siswa.
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  createKelas,
  deleteKelas,
  keluarkanSiswa,
  kodeKelasBaru,
  listKelas,
  listSiswaByKelas,
  listTimKelas,
  subscribeData,
  ubahSiswaKelas,
  updateKelas,
} from '../../../services/dashboard/dashboardService';
import QrCodeBox from '../../../components/smartboard/QrCodeBox';
import Ikon from '../../../components/dashboard/Ikon';
import { QR_KELAS, TIM } from '../../../utils/tim';

const FORM_KOSONG = { id: null, nama: '', waliKelas: '', tahunAjaran: '' };
const sama = (a, b) => String(a) === String(b);

const formatTanggal = (iso) =>
  iso ? new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';

function FormKelas({ awal, onSimpan, onBatal }) {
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
    <form onSubmit={simpan} className="dash-kelas-form">
      <input
        className="dash-input"
        placeholder="Nama kelas, mis. XI IPA 3"
        aria-label="Nama kelas"
        value={form.nama}
        onChange={(e) => setForm((f) => ({ ...f, nama: e.target.value }))}
        autoFocus
        required
      />
      <input
        className="dash-input"
        placeholder="Wali kelas (opsional)"
        aria-label="Wali kelas"
        value={form.waliKelas}
        onChange={(e) => setForm((f) => ({ ...f, waliKelas: e.target.value }))}
      />
      <input
        className="dash-input"
        placeholder="Tahun ajaran, mis. 2026/2027 (opsional)"
        aria-label="Tahun ajaran"
        value={form.tahunAjaran}
        onChange={(e) => setForm((f) => ({ ...f, tahunAjaran: e.target.value }))}
      />
      {error && <span className="dash-paket-error">{error}</span>}
      <div style={{ display: 'flex', gap: 6 }}>
        <button type="submit" className="dash-btn dash-btn-primary dash-btn-sm" disabled={saving}>
          {saving ? 'Menyimpan...' : form.id ? 'Simpan kelas' : 'Buat kelas'}
        </button>
        <button type="button" className="dash-btn dash-btn-secondary dash-btn-sm" onClick={onBatal} disabled={saving}>
          Batal
        </button>
      </div>
    </form>
  );
}

export default function KelasSiswaPage() {
  const [kelasList, setKelasList] = useState([]);
  const [siswaList, setSiswaList] = useState([]);
  const [timList, setTimList] = useState([]);
  const [selectedKelasId, setSelectedKelasId] = useState('');
  const [formKelas, setFormKelas] = useState(null);
  const [cari, setCari] = useState('');
  const [loading, setLoading] = useState(true);
  const [pesan, setPesan] = useState({ tipe: '', teks: '' });
  const [disalin, setDisalin] = useState(false);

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

  const activeKelasId = kelasList.some((k) => sama(k.id, selectedKelasId)) ? selectedKelasId : kelasList[0]?.id || '';
  const activeKelas = kelasList.find((k) => sama(k.id, activeKelasId));

  const muatSiswa = useCallback(async () => {
    if (!activeKelasId) {
      setSiswaList([]);
      setTimList([]);
      return;
    }
    try {
      const [siswa, tim] = await Promise.all([listSiswaByKelas(activeKelasId), listTimKelas(activeKelasId)]);
      setSiswaList(siswa || []);
      setTimList(tim || []);
    } catch (err) {
      kabari('error', err.message || 'Gagal memuat daftar siswa.');
    }
  }, [activeKelasId]);

  useEffect(() => {
    muatKelas();
  }, [muatKelas]);

  useEffect(() => {
    muatSiswa();
  }, [muatSiswa]);

  // siswa yang bergabung dari HP (atau tab lain) langsung muncul
  useEffect(
    () =>
      subscribeData(() => {
        muatKelas();
        muatSiswa();
      }),
    [muatKelas, muatSiswa],
  );

  const pilihKelas = (id) => {
    setSelectedKelasId(id);
    setCari('');
    setDisalin(false);
  };

  const simpanKelas = async (form) => {
    if (form.id) {
      await updateKelas(form.id, form);
      kabari('success', `Kelas ${form.nama.trim()} diperbarui.`);
    } else {
      const baru = await createKelas(form);
      pilihKelas(baru.id);
      kabari('success', `Kelas ${baru.nama} dibuat. Bagikan QR atau kode kelasnya ke siswa.`);
    }
    setFormKelas(null);
    await muatKelas();
  };

  const hapusKelas = async (kelas) => {
    const info = kelas.jumlahSiswa
      ? ` ${kelas.jumlahSiswa} siswa akan keluar dari kelas, tapi akun mereka tetap ada dan bisa bergabung ke kelas lain.`
      : '';
    if (!window.confirm(`Hapus kelas ${kelas.nama}?${info}`)) return;
    try {
      await deleteKelas(kelas.id);
      kabari('success', `Kelas ${kelas.nama} dihapus.`);
      await muatKelas();
    } catch (err) {
      kabari('error', err.message || 'Gagal menghapus kelas.');
    }
  };

  const gantiKode = async () => {
    if (!activeKelas) return;
    if (!window.confirm('Buat kode kelas baru? QR dan kode lama tidak bisa dipakai lagi. Siswa yang sudah bergabung tetap di kelas.')) return;
    try {
      const k = await kodeKelasBaru(activeKelas.id);
      kabari('success', `Kode kelas ${activeKelas.nama} sekarang ${k.kodeKelas}.`);
      setDisalin(false);
      await muatKelas();
    } catch (err) {
      kabari('error', err.message || 'Gagal membuat kode baru.');
    }
  };

  const salinKode = async () => {
    try {
      await navigator.clipboard.writeText(activeKelas.kodeKelas);
      setDisalin(true);
    } catch {
      kabari('error', 'Browser tidak mengizinkan menyalin. Salin kodenya secara manual.');
    }
  };

  const ubahSiswa = async (siswa, patch, teksBerhasil) => {
    try {
      const baru = await ubahSiswaKelas(activeKelasId, siswa.id, patch);
      setSiswaList((daftar) => daftar.map((s) => (sama(s.id, siswa.id) ? { ...s, ...baru } : s)));
      if (patch.tim !== undefined) setTimList((await listTimKelas(activeKelasId)) || []);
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
    if (!window.confirm(`Keluarkan ${siswa.nama} dari ${activeKelas?.nama}? Akunnya tetap ada dan bisa bergabung lagi dengan kode kelas.`)) return;
    try {
      await keluarkanSiswa(activeKelasId, siswa.id);
      kabari('success', `${siswa.nama} dikeluarkan dari kelas.`);
      await Promise.all([muatSiswa(), muatKelas()]);
    } catch (err) {
      kabari('error', err.message || 'Gagal mengeluarkan siswa.');
    }
  };

  const siswaTampil = useMemo(() => {
    const q = cari.trim().toLowerCase();
    if (!q) return siswaList;
    return siswaList.filter((s) => [s.nama, s.email, s.nis].some((x) => String(x || '').toLowerCase().includes(q)));
  }, [siswaList, cari]);

  const tanpaTim = siswaList.filter((s) => !s.tim).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="dash-page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="dash-page-title">Kelas & siswa</h1>
          <p className="dash-page-subtitle">
            Siswa mendaftar sendiri di aplikasi DOLAN, lalu bergabung dengan memindai QR kelas atau mengetik kodenya.
          </p>
        </div>
      </div>

      {pesan.teks && (
        <div className={pesan.tipe === 'error' ? 'dash-alert-error' : 'dash-alert-success'} role="status">
          {pesan.teks}
        </div>
      )}

      <div className="dash-kelas-layout">
        {/* Daftar kelas */}
        <section className="dash-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <h2 style={{ margin: 0, fontSize: 16 }}>Kelas</h2>
            {!formKelas && (
              <button type="button" className="dash-btn dash-btn-primary dash-btn-sm" onClick={() => setFormKelas(FORM_KOSONG)}>
                + Kelas baru
              </button>
            )}
          </div>

          {formKelas && !formKelas.id && (
            <FormKelas awal={formKelas} onSimpan={simpanKelas} onBatal={() => setFormKelas(null)} />
          )}

          {loading ? (
            <p className="dash-page-subtitle" style={{ margin: 0 }}>Memuat daftar kelas...</p>
          ) : kelasList.length === 0 ? (
            <p className="dash-page-subtitle" style={{ margin: 0 }}>Belum ada kelas. Buat kelas pertama Anda.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {kelasList.map((k) =>
                formKelas?.id === k.id ? (
                  <FormKelas
                    key={k.id}
                    awal={{ id: k.id, nama: k.nama, waliKelas: k.waliKelas || '', tahunAjaran: k.tahunAjaran || '' }}
                    onSimpan={simpanKelas}
                    onBatal={() => setFormKelas(null)}
                  />
                ) : (
                  <div key={k.id} className={`dash-pick dash-kelas-item ${sama(k.id, activeKelasId) ? 'is-active' : ''}`}>
                    <button type="button" className="dash-kelas-pilih" onClick={() => pilihKelas(k.id)} aria-pressed={sama(k.id, activeKelasId)}>
                      <strong>{k.nama}</strong>
                      <span>
                        {k.jumlahSiswa} siswa · kode <code>{k.kodeKelas}</code>
                      </span>
                      <span>
                        {k.waliKelas || 'Belum ada wali kelas'}
                        {k.tahunAjaran ? ` · ${k.tahunAjaran}` : ''}
                      </span>
                    </button>
                    <div className="dash-aksi">
                      <button
                        type="button"
                        className="dash-icon-btn is-sm"
                        title="Edit kelas"
                        aria-label={`Edit kelas ${k.nama}`}
                        onClick={() => setFormKelas({ id: k.id })}
                      >
                        <Ikon nama="edit" ukuran={15} />
                      </button>
                      <button
                        type="button"
                        className="dash-icon-btn is-sm is-danger"
                        title="Hapus kelas"
                        aria-label={`Hapus kelas ${k.nama}`}
                        onClick={() => hapusKelas(k)}
                      >
                        <Ikon nama="hapus" ukuran={15} />
                      </button>
                    </div>
                  </div>
                ),
              )}
            </div>
          )}
        </section>

        {/* Detail kelas */}
        {activeKelas && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 }}>
            <section className="dash-card dash-kelas-gabung">
              <QrCodeBox value={QR_KELAS(activeKelas.kodeKelas)} label={`QR kelas ${activeKelas.nama}`} ukuran={150} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minWidth: 0 }}>
                <div>
                  <span className="dash-label">Kode kelas {activeKelas.nama}</span>
                  <div className="dash-kode-kelas" aria-label={`Kode kelas ${activeKelas.kodeKelas.split('').join(' ')}`}>
                    {activeKelas.kodeKelas.split('').map((c, i) => (
                      <span key={i}>{c}</span>
                    ))}
                  </div>
                </div>
                <ol className="dash-langkah">
                  <li>Siswa masuk ke aplikasi DOLAN (daftar dulu kalau belum punya akun).</li>
                  <li>
                    Ketuk <strong>Gabung kelas</strong>, lalu pindai QR ini atau ketik kodenya.
                  </li>
                  <li>Siswa memilih tim sendiri. Guru bisa memindahkannya di tabel bawah.</li>
                </ol>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button type="button" className="dash-btn dash-btn-secondary dash-btn-sm" onClick={salinKode}>
                    {disalin ? '✓ Kode disalin' : 'Salin kode'}
                  </button>
                  <button type="button" className="dash-btn dash-btn-secondary dash-btn-sm" onClick={gantiKode}>
                    Buat kode baru
                  </button>
                </div>
              </div>
            </section>

            <section className="dash-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <h2 style={{ margin: 0, fontSize: 16 }}>
                  Siswa {activeKelas.nama} <span className="dash-paket-count">{siswaList.length} bergabung</span>
                </h2>
                <input
                  type="search"
                  className="dash-input"
                  style={{ maxWidth: 240 }}
                  placeholder="Cari nama, email, atau NIS"
                  aria-label="Cari siswa"
                  value={cari}
                  onChange={(e) => setCari(e.target.value)}
                />
              </div>

              <div className="dash-tim-ringkas">
                {timList.map((t) => (
                  <div key={t.id} className="dash-tim-chip" style={{ '--tim-warna': TIM.find((x) => x.id === t.id)?.warna, '--tim-teks': TIM.find((x) => x.id === t.id)?.teks }}>
                    <span className="dash-tim-huruf">{t.id}</span>
                    <span>
                      <strong>{t.nama}</strong>
                      <small>{t.anggota.length} anggota</small>
                    </span>
                  </div>
                ))}
                <div className="dash-tim-chip is-kosong">
                  <span className="dash-tim-huruf">–</span>
                  <span>
                    <strong>Belum pilih tim</strong>
                    <small>{tanpaTim} siswa · dibagi otomatis saat Rebut Sawah</small>
                  </span>
                </div>
              </div>

              <div className="dash-table-wrap">
                <table className="dash-table dash-table-siswa">
                  <thead>
                    <tr>
                      <th>Siswa</th>
                      <th>NIS</th>
                      <th>Tim</th>
                      <th>Bergabung</th>
                      <th style={{ textAlign: 'right' }}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {siswaList.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="dash-page-subtitle" style={{ textAlign: 'center' }}>
                          Belum ada siswa. Tampilkan QR di atas ke siswa supaya mereka bisa bergabung.
                        </td>
                      </tr>
                    ) : siswaTampil.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="dash-page-subtitle" style={{ textAlign: 'center' }}>
                          Tidak ada siswa yang cocok dengan &ldquo;{cari}&rdquo;.
                        </td>
                      </tr>
                    ) : (
                      siswaTampil.map((s) => (
                        <tr key={s.id}>
                          <td>
                            <div style={{ fontWeight: 700 }}>{s.nama}</div>
                            <div style={{ fontSize: 12, color: 'var(--dash-muted)' }}>{s.email}</div>
                          </td>
                          <td>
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
                          <td>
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
                          <td style={{ fontSize: 12, whiteSpace: 'nowrap' }}>{formatTanggal(s.bergabungAt)}</td>
                          <td>
                            <div className="dash-aksi">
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
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
