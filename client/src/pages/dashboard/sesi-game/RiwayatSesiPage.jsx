// Pemilik: Ardy. Halaman Riwayat & Status Sesi Game (Siap, Berlangsung, dan Selesai).
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Ikon from '../../../components/dashboard/Ikon';
import {
  akhiriSesi,
  deleteSesi,
  getReferensiMateri,
  getSmartboardStatus,
  listSesi,
  listTemplates,
  subscribeData,
  tampilkanSesi,
} from '../../../services/dashboard/dashboardService';
import { ambilMaskot } from '../../../utils/maskot';
import { labelBab } from '../../../utils/soal';
import { useConfirm } from '../../../context/ConfirmContext';

const TAB_STATUS = [
  { value: '', label: 'Semua' },
  { value: 'siap', label: 'Siap' },
  { value: 'berjalan', label: 'Berlangsung' },
  { value: 'selesai', label: 'Selesai' },
];

const STATUS_BADGE = {
  siap: { label: 'Siap', kelas: 'dash-badge-warning', tag: '' },
  berjalan: { label: 'Berlangsung', kelas: 'dash-badge-primary', tag: 'is-active' },
  selesai: { label: 'Selesai', kelas: 'dash-badge-success', tag: 'is-done' },
};

const LABEL_MODE = { latihan: 'Latihan', arena: 'Arena' };

function formatTanggal(iso) {
  return iso ? new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : '-';
}

export default function RiwayatSesiPage() {
  const confirm = useConfirm();
  const [sesiList, setSesiList] = useState([]);
  const [referensi, setReferensi] = useState({ kelas: [], mapel: [], bab: [] });
  const [templates, setTemplates] = useState([]);
  const [smartboard, setSmartboard] = useState({ id: null, nama: '', terhubung: false });
  const [statusFilter, setStatusFilter] = useState('');
  const [kelasFilter, setKelasFilter] = useState('');
  const [viewMode, setViewMode] = useState('grid');
  const [selectedSesiId, setSelectedSesiId] = useState('');
  const [loading, setLoading] = useState(true);
  const [pesan, setPesan] = useState({ tipe: '', teks: '' });

  const muatData = useCallback(async () => {
    try {
      const [sesi, ref, tpl, sb] = await Promise.all([
        listSesi(),
        getReferensiMateri(),
        listTemplates(),
        getSmartboardStatus().catch(() => ({ terhubung: false })),
      ]);
      setSesiList(sesi || []);
      setReferensi({
        kelas: ref?.kelas || [],
        mapel: ref?.mapel || [],
        bab: ref?.bab || [],
      });
      setTemplates(tpl || []);
      setSmartboard(sb || { id: null, nama: '', terhubung: false });
    } catch (err) {
      setPesan({ tipe: 'error', teks: err.message || 'Gagal memuat riwayat sesi game.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    muatData();
  }, [muatData]);

  useEffect(() => subscribeData(muatData), [muatData]);

  useEffect(() => {
    if (!selectedSesiId) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setSelectedSesiId('');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedSesiId]);

  const { kelas, mapel, bab } = referensi;
  const getKelasId = (s) => s.kelas?.id ?? s.kelasId;
  const getKelasName = (s) => s.kelas?.nama || kelas.find((k) => String(k.id) === String(s.kelasId))?.nama || '-';
  const getMapelName = (s) => s.mapel?.nama || mapel.find((m) => String(m.id) === String(s.mapelId))?.nama || '-';
  const getBabName = (s) => {
    if (s.bab) return labelBab(s.bab);
    return labelBab(bab.find((b) => String(b.id) === String(s.babId)));
  };
  const getTemplateName = (id) => templates.find((t) => t.id === id)?.nama || id;

  const sesiKelas = useMemo(
    () => sesiList.filter((s) => !kelasFilter || String(getKelasId(s)) === String(kelasFilter)),
    [sesiList, kelasFilter]
  );

  const sesiTampil = useMemo(
    () => sesiKelas.filter((s) => !statusFilter || s.status === statusFilter),
    [sesiKelas, statusFilter]
  );

  const jumlahStatus = (status) => sesiKelas.filter((s) => !status || s.status === status).length;

  const detailSesi = useMemo(
    () => sesiList.find((s) => String(s.id) === String(selectedSesiId)) || null,
    [sesiList, selectedSesiId]
  );

  const kirimKeSmartboard = async (sesi) => {
    try {
      await tampilkanSesi(sesi.id);
      setPesan({
        tipe: 'success',
        teks: `Sesi ${getKelasName(sesi)} (${sesi.kodeRuang}) dikirim ke smartboard ${smartboard.nama || ''}.`.trim(),
      });
      await muatData();
    } catch (err) {
      setPesan({ tipe: 'error', teks: err.message });
    }
  };

  const tutupSesi = async (sesi) => {
    const ok = await confirm({
      title: 'Akhiri sesi sekarang?',
      message: `Sesi ${getKelasName(sesi)} (${getTemplateName(sesi.template)}) akan dihentikan dan dipindahkan ke daftar selesai.`,
      confirmLabel: 'Akhiri sesi',
      danger: true,
    });
    if (!ok) return;
    try {
      await akhiriSesi(sesi.id);
      setPesan({ tipe: 'success', teks: 'Sesi diakhiri dan dipindahkan ke daftar selesai.' });
      await muatData();
    } catch (err) {
      setPesan({ tipe: 'error', teks: err.message });
    }
  };

  const hapusSesi = async (sesi) => {
    const ok = await confirm({
      title: 'Hapus sesi?',
      message: `Sesi siap untuk kelas ${getKelasName(sesi)} (${sesi.kodeRuang}) akan dihapus permanen.`,
      confirmLabel: 'Hapus sesi',
      danger: true,
    });
    if (!ok) return;
    try {
      await deleteSesi(sesi.id);
      if (String(selectedSesiId) === String(sesi.id)) setSelectedSesiId('');
      setPesan({ tipe: 'success', teks: 'Sesi dihapus.' });
      await muatData();
    } catch (err) {
      setPesan({ tipe: 'error', teks: err.message });
    }
  };

  const renderAksi = (s) => {
    const aktifDipilih = String(detailSesi?.id) === String(s.id);
    return (
      <div className="dash-aksi" onClick={(e) => e.stopPropagation()}>
        {s.status !== 'selesai' && (
          <>
            <button
              type="button"
              className="dash-icon-btn"
              onClick={() => kirimKeSmartboard(s)}
              title="Tampilkan di smartboard"
              aria-label="Tampilkan di smartboard"
            >
              <Ikon nama="terbit" />
            </button>
            <Link
              to={`/dashboard/presentasi/lobi/${s.id}`}
              className="dash-icon-btn is-primary"
              title={s.status === 'berjalan' ? 'Lanjutkan di layar ini' : 'Mainkan di layar ini'}
              aria-label={s.status === 'berjalan' ? 'Lanjutkan di layar ini' : 'Mainkan di layar ini'}
            >
              <Ikon nama="main" />
            </Link>
          </>
        )}
        {s.status === 'berjalan' && (
          <button
            type="button"
            className="dash-icon-btn"
            onClick={() => tutupSesi(s)}
            title="Akhiri sesi"
            aria-label="Akhiri sesi"
          >
            <Ikon nama="tutup" />
          </button>
        )}
        {s.status === 'siap' && (
          <button
            type="button"
            className="dash-icon-btn is-danger"
            onClick={() => hapusSesi(s)}
            title="Hapus sesi"
            aria-label="Hapus sesi"
          >
            <Ikon nama="hapus" />
          </button>
        )}
        <button
          type="button"
          className={`dash-icon-btn${aktifDipilih ? ' is-primary' : ''}`}
          onClick={() => setSelectedSesiId(aktifDipilih ? '' : s.id)}
          title={aktifDipilih ? 'Tutup detail' : 'Lihat detail'}
          aria-label={aktifDipilih ? 'Tutup detail' : 'Lihat detail'}
        >
          <Ikon nama="hasil" />
        </button>
      </div>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="dash-page-header">
        <div>
          <h1 className="dash-page-title">Riwayat sesi game</h1>
          <p className="dash-page-subtitle">
            Pantau sesi game yang siap dimainkan, sedang berlangsung, dan riwayat sesi yang sudah selesai.
          </p>
        </div>
        <Link to="/dashboard/sesi-game" className="dash-btn dash-btn-primary">
          Buat sesi game
        </Link>
      </div>

      {/* Bar filter status, kelas, & mode tampilan dalam 1 baris rapi */}
      <div className="dash-sesi-toolbar">
        <div className="dash-tabs" role="tablist" aria-label="Filter status sesi game">
          {TAB_STATUS.map((t) => (
            <button
              key={t.label}
              type="button"
              role="tab"
              aria-selected={statusFilter === t.value}
              className={`dash-tab ${statusFilter === t.value ? 'is-active' : ''}`}
              onClick={() => setStatusFilter(t.value)}
            >
              {t.label} <span>{jumlahStatus(t.value)}</span>
            </button>
          ))}
        </div>

        <div className="dash-sesi-controls">
          <select
            className="dash-select"
            aria-label="Filter kelas"
            style={{ width: 'auto', minWidth: 155 }}
            value={kelasFilter}
            onChange={(e) => setKelasFilter(e.target.value)}
          >
            <option value="">Semua kelas</option>
            {kelas.map((k) => (
              <option key={k.id} value={k.id}>
                {k.nama}
              </option>
            ))}
          </select>
          <div className="dash-chart-toggle" role="group" aria-label="Mode tampilan sesi">
            <button
              type="button"
              className={`dash-chart-pill ${viewMode === 'grid' ? 'is-active' : ''}`}
              onClick={() => setViewMode('grid')}
              aria-label="Tampilan grid kartu"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <Ikon nama="grid" ukuran={14} />
              Grid
            </button>
            <button
              type="button"
              className={`dash-chart-pill ${viewMode === 'tabel' ? 'is-active' : ''}`}
              onClick={() => setViewMode('tabel')}
              aria-label="Tampilan tabel"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <Ikon nama="tabel" ukuran={14} />
              Tabel
            </button>
          </div>
        </div>
      </div>

      {pesan.teks && (
        <div className={pesan.tipe === 'error' ? 'dash-alert-error' : 'dash-alert-success'} role="status">
          {pesan.teks}
        </div>
      )}

      {loading ? (
        <div className="dash-card" style={{ textAlign: 'center', color: 'var(--dash-muted)', padding: 28 }}>
          Memuat daftar sesi game...
        </div>
      ) : sesiTampil.length === 0 ? (
        <div className="dash-card" style={{ textAlign: 'center', color: 'var(--dash-muted)', padding: 28 }}>
          {sesiList.length === 0
            ? 'Belum ada sesi game. Buat sesi baru di halaman Buat sesi game.'
            : 'Tidak ada sesi game untuk filter ini.'}
        </div>
      ) : viewMode === 'grid' ? (
        <div className="dash-sesi-grid">
          {sesiTampil.map((s) => {
            const badge = STATUS_BADGE[s.status] || STATUS_BADGE.siap;
            const aktifDipilih = String(detailSesi?.id) === String(s.id);
            return (
              <article
                key={s.id}
                className={`dash-card dash-sesi-card${aktifDipilih ? ' is-active' : ''}`}
                onClick={() => setSelectedSesiId(s.id)}
              >
                <div className="dash-sesi-card-head">
                  <div style={{ minWidth: 0 }}>
                    <span className="dash-sesi-card-eyebrow">{getMapelName(s)}</span>
                    <h2 className="dash-sesi-card-title">{getBabName(s)}</h2>
                  </div>
                  <span className={`dash-sesi-tag ${badge.tag}`}>{badge.label}</span>
                </div>

                <div className="dash-sesi-card-meta">
                  <p>
                    {getKelasName(s)} · {getTemplateName(s.template)} · {s.jumlahSoal} soal
                  </p>
                  {s.status === 'selesai' && (
                    <p>
                      {formatTanggal(s.selesaiAt || s.createdAt)}
                      {s.pemenang ? (
                        <>
                          {' '}· Pemenang: <strong>{s.pemenang.nama}</strong> ({s.pemenang.skor})
                        </>
                      ) : null}
                    </p>
                  )}
                </div>

                <div className="dash-sesi-card-foot" onClick={(e) => e.stopPropagation()}>
                  {s.status !== 'selesai' ? (
                    <Link to={`/dashboard/presentasi/lobi/${s.id}`} className="dash-btn dash-btn-primary">
                      {s.status === 'berjalan' ? 'Lanjutkan' : 'Buka Lobi'}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      className="dash-btn dash-btn-secondary"
                      onClick={() => setSelectedSesiId(s.id)}
                    >
                      Lihat Hasil
                    </button>
                  )}

                  <span className="dash-sesi-card-code">
                    Kode ruang <strong>{s.kodeRuang || '-'}</strong>
                  </span>

                  {s.status !== 'selesai' && (
                    <div className="dash-aksi">
                      <button
                        type="button"
                        className="dash-icon-btn"
                        onClick={() => kirimKeSmartboard(s)}
                        title="Tampilkan di smartboard"
                        aria-label="Tampilkan di smartboard"
                      >
                        <Ikon nama="terbit" />
                      </button>
                      {s.status === 'berjalan' ? (
                        <button
                          type="button"
                          className="dash-icon-btn"
                          onClick={() => tutupSesi(s)}
                          title="Akhiri sesi"
                          aria-label="Akhiri sesi"
                        >
                          <Ikon nama="tutup" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="dash-icon-btn is-danger"
                          onClick={() => hapusSesi(s)}
                          title="Hapus sesi"
                          aria-label="Hapus sesi"
                        >
                          <Ikon nama="hapus" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="dash-card dash-table-wrap dash-table-solid" style={{ padding: 0 }}>
          <table className="dash-table dash-table-latihan">
            <thead>
              <tr>
                <th>Waktu</th>
                <th>Kelas & Materi</th>
                <th>Template & Mode</th>
                <th>Kode & Peserta</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {sesiTampil.map((s) => {
                const badge = STATUS_BADGE[s.status] || STATUS_BADGE.siap;
                const jumlahPemain = (s.pemain || []).length;
                const aktifDipilih = String(detailSesi?.id) === String(s.id);
                return (
                  <tr
                    key={s.id}
                    className={aktifDipilih ? 'is-active' : ''}
                    onClick={() => setSelectedSesiId(s.id)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <div>{formatTanggal(s.createdAt)}</div>
                      {s.status === 'selesai' && s.selesaiAt && (
                        <div style={{ fontSize: 12, color: 'var(--dash-muted)' }}>
                          Selesai: {formatTanggal(s.selesaiAt)}
                        </div>
                      )}
                    </td>
                    <td style={{ minWidth: 180 }}>
                      <div style={{ fontWeight: 600 }}>{getKelasName(s)}</div>
                      <div style={{ fontSize: 12, color: 'var(--dash-muted)' }}>
                        {getMapelName(s)} · {getBabName(s)} · {s.jumlahSoal} soal
                      </div>
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <div>{getTemplateName(s.template)}</div>
                      <div style={{ fontSize: 12, color: 'var(--dash-muted)' }}>
                        {LABEL_MODE[s.mode] || s.mode}
                        {s.durasiSoal ? ` · ${s.durasiSoal} dtk/soal` : ''}
                      </div>
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <div style={{ fontWeight: 700, letterSpacing: '0.06em' }}>{s.kodeRuang || '-'}</div>
                      <div style={{ fontSize: 12, color: 'var(--dash-muted)' }}>
                        {s.status === 'selesai' && s.pemenang
                          ? `Pemenang: ${s.pemenang.nama} (${s.pemenang.skor})`
                          : `${jumlahPemain} siswa bergabung`}
                      </div>
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <span className={`dash-badge ${badge.kelas}`}>{badge.label}</span>
                    </td>
                    <td>{renderAksi(s)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal detail sesi: tampil langsung tanpa perlu scroll ke bawah */}
      {detailSesi && (
        <div
          className="dash-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="detail-sesi-title"
          onClick={() => setSelectedSesiId('')}
        >
          <section className="dash-modal" onClick={(e) => e.stopPropagation()}>
            <div className="dash-modal-head">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                  <span className={`dash-badge ${(STATUS_BADGE[detailSesi.status] || STATUS_BADGE.siap).kelas}`}>
                    {(STATUS_BADGE[detailSesi.status] || STATUS_BADGE.siap).label}
                  </span>
                  <span className="dash-badge">{LABEL_MODE[detailSesi.mode] || detailSesi.mode}</span>
                  <span className="dash-badge">Kode {detailSesi.kodeRuang || '-'}</span>
                </div>
                <h2 id="detail-sesi-title" style={{ margin: 0, fontSize: 20 }}>
                  {getKelasName(detailSesi)} — {getTemplateName(detailSesi.template)}
                </h2>
                <p className="dash-page-subtitle">
                  {getMapelName(detailSesi)} · {getBabName(detailSesi)} · {detailSesi.jumlahSoal} soal
                  {detailSesi.durasiSoal ? ` · ${detailSesi.durasiSoal} dtk/soal` : ''}
                </p>
              </div>
              <button
                type="button"
                className="dash-icon-btn"
                onClick={() => setSelectedSesiId('')}
                title="Tutup detail"
                aria-label="Tutup detail"
              >
                <Ikon nama="batal" />
              </button>
            </div>

            <div className="dash-sesi-chips">
              <span className="dash-sesi-chip">Dibuat: {formatTanggal(detailSesi.createdAt)}</span>
              {detailSesi.status === 'selesai' && detailSesi.selesaiAt && (
                <span className="dash-sesi-chip">Selesai: {formatTanggal(detailSesi.selesaiAt)}</span>
              )}
              <span className="dash-sesi-chip">
                {detailSesi.status === 'selesai'
                  ? `${(detailSesi.peringkat || []).length} peserta`
                  : `${(detailSesi.pemain || []).length} siswa bergabung`}
              </span>
            </div>

            {detailSesi.status !== 'selesai' ? (
              <>
                <p className="dash-page-subtitle" style={{ margin: 0 }}>
                  {detailSesi.status === 'berjalan'
                    ? 'Permainan sedang berlangsung. Hasil akhir akan otomatis tercatat setelah sesi berakhir.'
                    : 'Sesi siap dimainkan. Kirim ke smartboard atau buka langsung di layar ini.'}
                </p>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                  {detailSesi.status === 'siap' && (
                    <button
                      type="button"
                      className="dash-btn dash-btn-danger dash-btn-sm"
                      onClick={() => hapusSesi(detailSesi)}
                    >
                      Hapus sesi
                    </button>
                  )}
                  {detailSesi.status === 'berjalan' && (
                    <button
                      type="button"
                      className="dash-btn dash-btn-secondary dash-btn-sm"
                      onClick={() => tutupSesi(detailSesi)}
                    >
                      Akhiri sesi
                    </button>
                  )}
                  <button
                    type="button"
                    className="dash-btn dash-btn-secondary dash-btn-sm"
                    onClick={() => kirimKeSmartboard(detailSesi)}
                  >
                    Tampilkan di smartboard
                  </button>
                  <Link
                    to={`/dashboard/presentasi/lobi/${detailSesi.id}`}
                    className="dash-btn dash-btn-primary dash-btn-sm"
                  >
                    {detailSesi.status === 'berjalan' ? 'Lanjutkan di layar ini' : 'Mainkan di layar ini'}
                  </Link>
                </div>
              </>
            ) : (
              <>
                {(detailSesi.peringkat || []).length === 0 ? (
                  <p className="dash-page-subtitle" style={{ margin: 0 }}>
                    Sesi selesai tanpa data peringkat siswa.
                  </p>
                ) : (
                  <div className="dash-table-wrap">
                    <table className="dash-table">
                      <thead>
                        <tr>
                          <th>Peringkat</th>
                          <th>Nama</th>
                          <th>Jawaban Benar</th>
                          <th>Total Skor</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[...(detailSesi.peringkat || [])]
                          .sort((a, b) => b.skor - a.skor)
                          .map((row, idx) => (
                            <tr key={row.siswaId || `${row.nama}-${idx}`}>
                              <td style={{ fontWeight: 700 }}>#{idx + 1}</td>
                              <td style={{ fontWeight: 600 }}>
                                {row.maskot && (
                                  <span role="img" aria-label={`Maskot ${ambilMaskot(row.maskot).nama}`} style={{ marginRight: 8 }}>
                                    {ambilMaskot(row.maskot).emoji}
                                  </span>
                                )}
                                {row.nama}
                              </td>
                              <td>{row.benar == null ? '-' : `${row.benar} / ${detailSesi.jumlahSoal}`}</td>
                              <td>
                                <span className="dash-badge dash-badge-primary">{row.skor} pts</span>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                  <Link to="/dashboard/laporan" className="dash-btn dash-btn-secondary dash-btn-sm">
                    Lihat grafik di Laporan
                  </Link>
                  <button
                    type="button"
                    className="dash-btn dash-btn-primary dash-btn-sm"
                    onClick={() => setSelectedSesiId('')}
                  >
                    Tutup
                  </button>
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
