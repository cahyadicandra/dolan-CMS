// Pemilik: Ardy. Halaman Laporan & Analitik berbasis grafik + detail sesi & kelas.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  GrafikDonutTemplate,
  GrafikPerformaKelas,
  GrafikPeringkatSiswa,
  GrafikTrenSesi,
} from '../../../components/dashboard/LaporanCharts';
import {
  getLaporanKelas,
  getLaporanSesi,
  getReferensiMateri,
  listSesi,
  listTemplates,
  subscribeData,
  tampilkanSesi,
} from '../../../services/dashboard/dashboardService';
import { ambilMaskot } from '../../../utils/maskot';
import { labelBab } from '../../../utils/soal';

function formatTanggalSingkat(iso) {
  return iso ? new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }) : '-';
}

function formatTanggalLengkap(iso) {
  return iso ? new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : '-';
}

function hitungRingkasanSesi(sesi) {
  const rows = sesi.peringkat || [];
  if (rows.length === 0) return { avgSkor: 0, avgAkurasi: 0 };
  const totalSkor = rows.reduce((sum, r) => sum + (Number(r.skor) || 0), 0);
  const avgSkor = Math.round(totalSkor / rows.length);
  const denganBenar = rows.filter((r) => r.benar != null && sesi.jumlahSoal > 0);
  const avgAkurasi = denganBenar.length
    ? Math.round(
        (denganBenar.reduce((sum, r) => sum + r.benar / sesi.jumlahSoal, 0) / denganBenar.length) * 100
      )
    : 0;
  return { avgSkor, avgAkurasi };
}

const LABEL_MODE = { latihan: 'Latihan', arena: 'Arena' };
const LABEL_STATUS = { siap: 'Siap', berjalan: 'Berjalan', selesai: 'Selesai' };

export default function LaporanPage() {
  const [sesiList, setSesiList] = useState([]);
  const [referensi, setReferensi] = useState({ kelas: [], mapel: [], bab: [] });
  const [templates, setTemplates] = useState([]);
  const [kelasFilter, setKelasFilter] = useState('');
  const [selectedSesiId, setSelectedSesiId] = useState('');
  const [activeTab, setActiveTab] = useState('grafik'); // grafik | sesi | kelas
  const [laporanSesi, setLaporanSesi] = useState(null);
  const [laporanKelas, setLaporanKelas] = useState(null);
  const [selectedKelasId, setSelectedKelasId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pesan, setPesan] = useState({ tipe: '', teks: '' });

  const muatLaporan = useCallback(async () => {
    try {
      const [sesi, ref, tpl] = await Promise.all([listSesi(), getReferensiMateri(), listTemplates()]);
      setSesiList(sesi || []);
      setTemplates(tpl || []);
      setReferensi({
        kelas: ref?.kelas || [],
        mapel: ref?.mapel || [],
        bab: ref?.bab || [],
      });
      setError('');
    } catch (err) {
      setError(err.message || 'Gagal memuat laporan.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    muatLaporan();
  }, [muatLaporan]);

  // Hasil game dari smartboard langsung masuk tanpa refresh
  useEffect(() => subscribeData(muatLaporan), [muatLaporan]);

  const { kelas, mapel, bab } = referensi;
  const getKelasId = (s) => s.kelas?.id ?? s.kelasId;
  const getKelasName = (s) => {
    if (s && typeof s === 'object') return s.kelas?.nama || kelas.find((k) => String(k.id) === String(s.kelasId))?.nama || '-';
    return kelas.find((k) => String(k.id) === String(s))?.nama || '-';
  };
  const getMapelName = (s) => {
    if (s && typeof s === 'object') return s.mapel?.nama || mapel.find((m) => String(m.id) === String(s.mapelId))?.nama || '-';
    return mapel.find((m) => String(m.id) === String(s))?.nama || '-';
  };
  const getBabName = (s) => {
    if (s && typeof s === 'object') {
      if (s.bab) return labelBab(s.bab);
      return labelBab(bab.find((b) => String(b.id) === String(s.babId)));
    }
    return labelBab(bab.find((b) => String(b.id) === String(s)));
  };
  const getTemplateName = (id) => templates.find((t) => t.id === id)?.nama || id;

  const sesiKelas = useMemo(
    () => sesiList.filter((s) => !kelasFilter || String(getKelasId(s)) === String(kelasFilter)),
    [sesiList, kelasFilter]
  );

  const sesiSelesai = useMemo(
    () =>
      sesiKelas
        .filter((s) => s.status === 'selesai')
        .sort((a, b) => new Date(a.selesaiAt || a.createdAt) - new Date(b.selesaiAt || b.createdAt)),
    [sesiKelas]
  );

  const activeSesi = useMemo(
    () => sesiKelas.find((s) => String(s.id) === String(selectedSesiId)) || sesiKelas[0] || null,
    [sesiKelas, selectedSesiId]
  );

  useEffect(() => {
    if (activeTab !== 'sesi' || !activeSesi?.id) {
      setLaporanSesi(null);
      return;
    }
    let aktif = true;
    getLaporanSesi(activeSesi.id)
      .then((laporan) => {
        if (aktif) setLaporanSesi(laporan);
      })
      .catch((err) => {
        if (aktif) setError(err.message || 'Gagal memuat laporan sesi.');
      });
    return () => {
      aktif = false;
    };
  }, [activeTab, activeSesi?.id]);

  useEffect(() => {
    if (!selectedKelasId && kelas.length > 0) {
      setSelectedKelasId(kelas[0].id);
    }
  }, [kelas, selectedKelasId]);

  useEffect(() => {
    if (activeTab !== 'kelas' || !selectedKelasId) {
      setLaporanKelas(null);
      return;
    }
    let aktif = true;
    getLaporanKelas(selectedKelasId)
      .then((laporan) => {
        if (aktif) setLaporanKelas(laporan);
      })
      .catch((err) => {
        if (aktif) setError(err.message || 'Gagal memuat laporan kelas.');
      });
    return () => {
      aktif = false;
    };
  }, [activeTab, selectedKelasId]);

  const kirimKeSmartboard = async (id) => {
    try {
      await tampilkanSesi(id);
      setPesan({ tipe: 'success', teks: 'Sesi dikirim ke smartboard. Layar smartboard akan membuka lobi.' });
      await muatLaporan();
    } catch (err) {
      setPesan({ tipe: 'error', teks: err.message });
    }
  };

  const kpi = useMemo(() => {
    const aktifCount = sesiKelas.filter((s) => s.status !== 'selesai').length;
    const allRows = sesiSelesai.flatMap((s) =>
      (s.peringkat || []).map((r) => ({ ...r, jumlahSoal: s.jumlahSoal, kelasNama: getKelasName(s) }))
    );
    const avgSkor = allRows.length
      ? Math.round(allRows.reduce((sum, r) => sum + (Number(r.skor) || 0), 0) / allRows.length)
      : 0;
    const denganBenar = allRows.filter((r) => r.benar != null && r.jumlahSoal > 0);
    const avgAkurasi = denganBenar.length
      ? Math.round(
          (denganBenar.reduce((sum, r) => sum + r.benar / r.jumlahSoal, 0) / denganBenar.length) * 100
        )
      : 0;
    const top = [...allRows].sort((a, b) => (b.skor || 0) - (a.skor || 0))[0] || null;
    return {
      total: sesiKelas.length,
      selesai: sesiSelesai.length,
      aktif: aktifCount,
      avgSkor,
      avgAkurasi,
      topSkor: top?.skor ?? 0,
      topNama: top ? `${top.nama} (${top.kelasNama})` : 'Belum ada data',
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sesiKelas, sesiSelesai, kelas]);

  const trendPoints = useMemo(
    () =>
      sesiSelesai.map((s) => {
        const { avgSkor, avgAkurasi } = hitungRingkasanSesi(s);
        return {
          id: s.id,
          label: formatTanggalSingkat(s.selesaiAt || s.createdAt),
          sublabel: `${getKelasName(s)} · ${getTemplateName(s.template)}`,
          tanggal: formatTanggalLengkap(s.selesaiAt || s.createdAt),
          avgSkor,
          avgAkurasi,
          pemainCount: (s.peringkat || []).length,
        };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sesiSelesai, kelas, templates]
  );

  const classMetrics = useMemo(() => {
    const map = new Map();
    sesiSelesai.forEach((s) => {
      const id = String(getKelasId(s));
      const nama = getKelasName(s);
      if (!map.has(id)) map.set(id, { id, nama, sesiCount: 0, totalSkor: 0, rowCount: 0, akurasiList: [] });
      const entry = map.get(id);
      entry.sesiCount += 1;
      (s.peringkat || []).forEach((r) => {
        entry.totalSkor += Number(r.skor) || 0;
        entry.rowCount += 1;
        if (r.benar != null && s.jumlahSoal > 0) entry.akurasiList.push(r.benar / s.jumlahSoal);
      });
    });
    return [...map.values()].map((e) => ({
      id: e.id,
      nama: e.nama,
      sesiCount: e.sesiCount,
      avgSkor: e.rowCount ? Math.round(e.totalSkor / e.rowCount) : 0,
      avgAkurasi: e.akurasiList.length
        ? Math.round((e.akurasiList.reduce((a, b) => a + b, 0) / e.akurasiList.length) * 100)
        : 0,
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sesiSelesai, kelas]);

  const templateMetrics = useMemo(() => {
    const counts = new Map();
    sesiKelas.forEach((s) => {
      const id = s.template;
      counts.set(id, (counts.get(id) || 0) + 1);
    });
    return [...counts.entries()]
      .map(([id, count]) => ({ id, nama: getTemplateName(id), count }))
      .sort((a, b) => b.count - a.count);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sesiKelas, templates]);

  const finishedOptions = useMemo(
    () =>
      [...sesiSelesai]
        .reverse()
        .map((s) => ({
          id: s.id,
          optionLabel: `${getKelasName(s)} · ${getTemplateName(s.template)} (${formatTanggalSingkat(s.selesaiAt || s.createdAt)})`,
        })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sesiSelesai, kelas, templates]
  );

  const selectedSesi = useMemo(
    () =>
      sesiSelesai.find((s) => String(s.id) === String(selectedSesiId)) ||
      sesiSelesai[sesiSelesai.length - 1] ||
      null,
    [sesiSelesai, selectedSesiId]
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="dash-page-header">
        <div>
          <h1 className="dash-page-title">Laporan & analitik</h1>
          <p className="dash-page-subtitle">
            Visualisasi tren performa, rincian hasil per sesi, dan rekap penguasaan per kelas.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {activeTab !== 'kelas' && (
            <select
              className="dash-select"
              aria-label="Filter kelas laporan"
              style={{ width: 'auto', minWidth: 170 }}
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
          )}
          <Link to="/dashboard/sesi-game/riwayat" className="dash-btn dash-btn-secondary">
            Riwayat sesi game
          </Link>
        </div>
      </div>

      {error && <div className="dash-alert-error" role="alert">{error}</div>}
      {pesan.teks && (
        <div className={pesan.tipe === 'error' ? 'dash-alert-error' : 'dash-alert-success'} role="status">
          {pesan.teks}
        </div>
      )}

      <div className="dash-tabs" role="tablist" aria-label="Jenis laporan">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'grafik'}
          className={`dash-tab${activeTab === 'grafik' ? ' is-active' : ''}`}
          onClick={() => setActiveTab('grafik')}
        >
          Grafik & analitik
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'sesi'}
          className={`dash-tab${activeTab === 'sesi' ? ' is-active' : ''}`}
          onClick={() => setActiveTab('sesi')}
        >
          Detail per sesi
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'kelas'}
          className={`dash-tab${activeTab === 'kelas' ? ' is-active' : ''}`}
          onClick={() => setActiveTab('kelas')}
        >
          Laporan kelas
        </button>
      </div>

      {activeTab === 'grafik' && (
        <>
          <div className="dash-grid-3 dash-grid-4">
            <div className="dash-card dash-stat is-barn" style={{ '--stat-color': 'var(--tile-barn)' }}>
              <div className="dash-stat-label">Sesi selesai</div>
              <div className="dash-stat-value">{loading ? '…' : kpi.selesai}</div>
              <div className="dash-stat-note">
                {kpi.total} total sesi · {kpi.aktif} siap/berlangsung
              </div>
            </div>

            <div className="dash-card dash-stat is-c" style={{ '--stat-color': 'var(--tile-c)' }}>
              <div className="dash-stat-label">Rata-rata akurasi</div>
              <div className="dash-stat-value">{loading ? '…' : `${kpi.avgAkurasi}%`}</div>
              <div className="dash-stat-note">Persentase jawaban benar siswa</div>
            </div>

            <div className="dash-card dash-stat is-a" style={{ '--stat-color': 'var(--tile-a)' }}>
              <div className="dash-stat-label">Rata-rata skor</div>
              <div className="dash-stat-value">{loading ? '…' : kpi.avgSkor}</div>
              <div className="dash-stat-note">Poin rata-rata tiap peserta</div>
            </div>

            <div className="dash-card dash-stat is-d" style={{ '--stat-color': 'var(--tile-d)' }}>
              <div className="dash-stat-label">Skor tertinggi</div>
              <div className="dash-stat-value">{loading ? '…' : kpi.topSkor}</div>
              <div className="dash-stat-note">{kpi.topNama}</div>
            </div>
          </div>

          <div className="dash-grid-2">
            <GrafikTrenSesi
              points={trendPoints}
              selectedId={selectedSesi?.id}
              onSelect={(id) => setSelectedSesiId(id)}
            />
            <GrafikPerformaKelas items={classMetrics} />
          </div>

          <div className="dash-grid-2">
            <GrafikDonutTemplate items={templateMetrics} />
            <GrafikPeringkatSiswa
              sesi={selectedSesi}
              kelasName={selectedSesi ? getKelasName(selectedSesi) : '-'}
              templateName={selectedSesi ? getTemplateName(selectedSesi.template) : '-'}
              mapelName={selectedSesi ? getMapelName(selectedSesi) : '-'}
              babName={selectedSesi ? getBabName(selectedSesi) : '-'}
              finishedSessions={finishedOptions}
              onSelectSesi={(id) => setSelectedSesiId(id)}
            />
          </div>
        </>
      )}

      {activeTab === 'sesi' && (
        <>
          <section className="dash-card dash-table-wrap" style={{ padding: 0 }}>
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>Nama sesi</th>
                  <th>Kelas</th>
                  <th>Materi</th>
                  <th>Template</th>
                  <th>Mode</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', color: 'var(--dash-muted)', padding: 24 }}>
                      Memuat riwayat sesi...
                    </td>
                  </tr>
                ) : sesiKelas.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', color: 'var(--dash-muted)', padding: 24 }}>
                      Belum ada riwayat sesi permainan.
                    </td>
                  </tr>
                ) : (
                  sesiKelas.map((s) => (
                    <tr
                      key={s.id}
                      onClick={() => setSelectedSesiId(s.id)}
                      className={activeSesi?.id === s.id ? 'is-active' : ''}
                      style={{ cursor: 'pointer' }}
                    >
                      <td>{formatTanggalLengkap(s.createdAt)}</td>
                      <td style={{ fontWeight: 600 }}>
                        {s.nama?.trim() || `${getTemplateName(s.template)} · ${getBabName(s)}`}
                      </td>
                      <td style={{ fontWeight: 600 }}>{getKelasName(s)}</td>
                      <td>
                        <div>{getMapelName(s)}</div>
                        <div style={{ fontSize: 12, color: 'var(--dash-muted)' }}>{getBabName(s)}</div>
                      </td>
                      <td>{getTemplateName(s.template)}</td>
                      <td>
                        <span className={`dash-badge ${s.mode === 'arena' ? 'dash-badge-primary' : ''}`}>
                          {LABEL_MODE[s.mode] || s.mode}
                        </span>
                      </td>
                      <td>
                        <span className={`dash-badge ${s.status === 'selesai' ? 'dash-badge-success' : 'dash-badge-warning'}`}>
                          {LABEL_STATUS[s.status] || s.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </section>

          {activeSesi && (
            <section className="dash-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: 20 }}>
                    Hasil — {activeSesi.nama?.trim() || `${getTemplateName(activeSesi.template)} · ${getBabName(activeSesi)}`}
                  </h2>
                  <p className="dash-page-subtitle">
                    {getMapelName(activeSesi)} · {getBabName(activeSesi)} · {activeSesi.jumlahSoal} soal · Kode ruang {activeSesi.kodeRuang || '-'}
                  </p>
                </div>
                {activeSesi.status !== 'selesai' && (
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {activeSesi.status === 'siap' && (
                      <button
                        type="button"
                        className="dash-btn dash-btn-secondary dash-btn-sm"
                        onClick={() => kirimKeSmartboard(activeSesi.id)}
                      >
                        Tampilkan di smartboard
                      </button>
                    )}
                    <Link to={`/dashboard/presentasi/lobi/${activeSesi.id}`} className="dash-btn dash-btn-primary dash-btn-sm">
                      {activeSesi.status === 'berjalan' ? 'Lanjutkan di layar ini' : 'Mainkan di layar ini'}
                    </Link>
                  </div>
                )}
              </div>

              {activeSesi.status !== 'selesai' ? (
                <p className="dash-page-subtitle" style={{ margin: 0 }}>
                  {activeSesi.status === 'berjalan'
                    ? `Sedang dimainkan · ${(activeSesi.pemain || []).length} siswa bergabung. Hasil muncul setelah sesi diakhiri.`
                    : `Belum dimainkan · ${(activeSesi.pemain || []).length} siswa sudah bergabung di lobi.`}
                </p>
              ) : (
                laporanSesi && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div className="dash-grid-3">
                      <div className="dash-card"><span className="dash-page-subtitle">Peserta</span><h3>{laporanSesi.ringkasan?.jumlahPeserta ?? 0}</h3></div>
                      <div className="dash-card"><span className="dash-page-subtitle">Soal dimainkan</span><h3>{laporanSesi.ringkasan?.soalDimainkan ?? 0}</h3></div>
                      <div className="dash-card"><span className="dash-page-subtitle">Rata-rata benar</span><h3>{laporanSesi.ringkasan?.rataBenar == null ? '-' : `${Math.round(laporanSesi.ringkasan.rataBenar * 100)}%`}</h3></div>
                    </div>

                    <div className="dash-table-wrap">
                      <table className="dash-table">
                        <thead><tr><th>Peringkat</th><th>Nama</th><th>Tim / Asal</th><th>Jawaban Benar</th><th>Total Skor</th></tr></thead>
                        <tbody>
                          {[...(laporanSesi.peringkat || [])]
                            .sort((a, b) => (b.skor || b.poin || 0) - (a.skor || a.poin || 0))
                            .map((row, idx) => {
                              const asal = row.asal?.kelas || row.asal?.sekolah || (row.tamu ? 'Tamu' : '-');
                              return (
                                <tr key={row.siswaId || row.timId || idx}>
                                  <td style={{ fontWeight: 700 }}>#{idx + 1}</td>
                                  <td style={{ fontWeight: 600 }}>
                                    {row.maskot && <span role="img" aria-label={`Maskot ${ambilMaskot(row.maskot).nama}`} style={{ marginRight: 8 }}>{ambilMaskot(row.maskot).emoji}</span>}
                                    {row.nama}{row.tamu ? ' (Tamu)' : ''}
                                  </td>
                                  <td>{row.tim || asal}</td>
                                  <td>{row.benar == null ? '-' : `${row.benar} / ${laporanSesi.ringkasan?.soalDimainkan ?? activeSesi.jumlahSoal}`}</td>
                                  <td><span className="dash-badge dash-badge-primary">{row.skor ?? row.poin ?? 0} pts</span></td>
                                </tr>
                              );
                            })}
                        </tbody>
                      </table>
                    </div>

                    {laporanSesi.tim?.length > 0 && (
                      <div className="dash-table-wrap">
                        <table className="dash-table">
                          <thead><tr><th>Peringkat Tim</th><th>Tim</th><th>Poin</th><th>Petak</th></tr></thead>
                          <tbody>{laporanSesi.tim.map((tim, idx) => (
                            <tr key={tim.timId}><td>#{idx + 1}</td><td>{tim.nama}</td><td>{tim.poin}</td><td>{tim.petak}</td></tr>
                          ))}</tbody>
                        </table>
                      </div>
                    )}

                    {(laporanSesi.perSoal || []).length > 0 && (
                      <div className="dash-table-wrap">
                        <table className="dash-table">
                          <thead><tr><th>Soal</th><th>Level Bloom</th><th>Persentase Benar</th><th>Distribusi A/B/C/D</th></tr></thead>
                          <tbody>{laporanSesi.perSoal.map((soal, idx) => (
                            <tr key={soal.soalId || idx}>
                              <td>{soal.teks}</td><td>{soal.levelBloom || '-'}</td>
                              <td>{soal.persenBenar == null ? '-' : `${Math.round(soal.persenBenar * 100)}%`}</td>
                              <td>{['A', 'B', 'C', 'D'].map((k) => `${k}:${soal.distribusi?.[k] ?? 0}`).join(' · ')}</td>
                            </tr>
                          ))}</tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )
              )}
            </section>
          )}
        </>
      )}

      {activeTab === 'kelas' && (
        <section className="dash-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="dash-field" style={{ maxWidth: 320 }}>
            <label className="dash-label" htmlFor="laporan-kelas">Pilih kelas</label>
            <select id="laporan-kelas" className="dash-select" value={selectedKelasId} onChange={(e) => setSelectedKelasId(e.target.value)}>
              {kelas.map((item) => <option key={item.id} value={item.id}>{item.nama}</option>)}
            </select>
          </div>
          {laporanKelas && (
            <>
              <div>
                <h2 style={{ margin: 0 }}>{laporanKelas.kelas.nama}{laporanKelas.kelas.tahunAjaran ? ` · ${laporanKelas.kelas.tahunAjaran}` : ''}</h2>
                <p className="dash-page-subtitle">{laporanKelas.kelas.jumlahSiswa} siswa · {laporanKelas.ringkasan.sesiSelesai} sesi selesai · akurasi {laporanKelas.ringkasan.akurasi == null ? '-' : `${Math.round(laporanKelas.ringkasan.akurasi * 100)}%`}</p>
              </div>

              <div className="dash-table-wrap">
                <table className="dash-table">
                  <thead><tr><th>Level Bloom</th><th>Jumlah Jawaban</th><th>Persentase Benar</th></tr></thead>
                  <tbody>{laporanKelas.perBloom.map((row) => (
                    <tr key={row.level}><td style={{ fontWeight: 700 }}>{row.level}</td><td>{row.jumlahJawaban}</td><td>{row.persenBenar == null ? '–' : `${Math.round(row.persenBenar * 100)}%`}</td></tr>
                  ))}</tbody>
                </table>
              </div>

              <h3 style={{ margin: '8px 0 0' }}>Rekap Per Siswa</h3>
              <div className="dash-table-wrap">
                <table className="dash-table">
                  <thead><tr><th>Nama</th><th>NIS</th><th>Sesi Diikuti</th><th>Rata-rata Skor</th><th>Latihan</th><th>Akurasi</th></tr></thead>
                  <tbody>{laporanKelas.perSiswa.map((row) => (
                    <tr key={row.siswaId}><td>{row.nama}</td><td>{row.nis || '-'}</td><td>{row.sesiDiikuti}</td><td>{row.rataSkorSesi == null ? '-' : row.rataSkorSesi}</td><td>{row.latihanDikerjakan}</td><td>{row.akurasi == null ? '-' : `${Math.round(row.akurasi * 100)}%`}</td></tr>
                  ))}</tbody>
                </table>
              </div>

              <h3 style={{ margin: '8px 0 0' }}>Riwayat Sesi</h3>
              <div className="dash-table-wrap">
                <table className="dash-table">
                  <thead><tr><th>Sesi</th><th>Template</th><th>Selesai</th><th>Peserta</th><th>Pemenang</th></tr></thead>
                  <tbody>{laporanKelas.riwayatSesi.map((row) => (
                    <tr key={row.id} style={{ cursor: 'pointer' }} onClick={() => { setSelectedSesiId(row.id); setActiveTab('sesi'); }}>
                      <td>{row.nama || `${getTemplateName(row.template)} · ${row.bab ? labelBab(row.bab) : '-'}`}</td><td>{getTemplateName(row.template)}</td><td>{formatTanggalLengkap(row.selesaiAt)}</td><td>{row.jumlahPeserta}</td><td>{row.pemenang?.nama || '-'}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            </>
          )}
        </section>
      )}
    </div>
  );
}
