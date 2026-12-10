// Pemilik: Ardy. Halaman Laporan Riwayat Sesi & Skor per Siswa.
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ambilMaskot } from '../../../utils/maskot';
import { labelBab } from '../../../utils/soal';
import {
  getLaporanKelas,
  getLaporanSesi,
  getReferensiMateri,
  listSesi,
  listTemplates,
  subscribeData,
  tampilkanSesi,
} from '../../../services/dashboard/dashboardService';

export default function LaporanPage() {
  const [sesiList, setSesiList] = useState([]);
  const [referensi, setReferensi] = useState({ kelas: [], mapel: [], bab: [] });
  const [templates, setTemplates] = useState([]);
  const [selectedSesiId, setSelectedSesiId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pesan, setPesan] = useState({ tipe: '', teks: '' });
  const [activeTab, setActiveTab] = useState('sesi');
  const [laporanSesi, setLaporanSesi] = useState(null);
  const [laporanKelas, setLaporanKelas] = useState(null);
  const [selectedKelasId, setSelectedKelasId] = useState('');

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

  const kirimKeSmartboard = async (id) => {
    try {
      await tampilkanSesi(id);
      setPesan({ tipe: 'success', teks: 'Sesi dikirim ke smartboard. Layar smartboard akan membuka lobi.' });
      await muatLaporan();
    } catch (err) {
      setPesan({ tipe: 'error', teks: err.message });
    }
  };

  const activeSesi = sesiList.find((s) => String(s.id) === String(selectedSesiId)) || sesiList[0] || null;
  const { kelas, mapel, bab } = referensi;

  useEffect(() => {
    if (!activeSesi?.id) {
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
  }, [activeSesi?.id]);

  useEffect(() => {
    if (!selectedKelasId && kelas.length > 0) {
      setSelectedKelasId(kelas[0].id);
    }
  }, [kelas, selectedKelasId]);

  useEffect(() => {
    if (!selectedKelasId) {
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
  }, [selectedKelasId]);

  const getKelasName = (id) => kelas.find((k) => String(k.id) === String(id))?.nama || '-';
  const getMapelName = (id) => mapel.find((m) => String(m.id) === String(id))?.nama || '-';
  const getBabName = (id) => labelBab(bab.find((b) => String(b.id) === String(id)));
  const getTemplateName = (id) => templates.find((t) => t.id === id)?.nama || id;
  const formatTanggal = (iso) =>
    iso
      ? new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })
      : '-';
  const LABEL_MODE = { latihan: 'Latihan', arena: 'Arena' };
  const LABEL_STATUS = { siap: 'Siap', berjalan: 'Berjalan', selesai: 'Selesai' };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="dash-page-header">
        <div>
          <h1 className="dash-page-title">Laporan</h1>
          <p className="dash-page-subtitle">Riwayat sesi permainan dan rekap skor per siswa.</p>
        </div>
      </div>

      {error && <div className="dash-alert-error" role="alert">{error}</div>}

      <div className="sb-tabs" role="tablist" aria-label="Jenis laporan">
        <button type="button" className={`sb-tab${activeTab === 'sesi' ? ' active' : ''}`} onClick={() => setActiveTab('sesi')}>
          Laporan Sesi
        </button>
        <button type="button" className={`sb-tab${activeTab === 'kelas' ? ' active' : ''}`} onClick={() => setActiveTab('kelas')}>
          Laporan Kelas
        </button>
      </div>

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
            ) : sesiList.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', color: 'var(--dash-muted)', padding: 24 }}>
                  Belum ada riwayat sesi permainan.
                </td>
              </tr>
            ) : (
              sesiList.map((s) => (
                <tr
                  key={s.id}
                  onClick={() => setSelectedSesiId(s.id)}
                  className={activeSesi?.id === s.id ? 'is-active' : ''}
                  style={{ cursor: 'pointer' }}
                >
                  <td>{formatTanggal(s.createdAt)}</td>
                  <td style={{ fontWeight: 600 }}>
                    {s.nama?.trim() || `${getTemplateName(s.template)} · ${s.bab ? labelBab(s.bab) : getBabName(s.babId)}`}
                  </td>
                  <td style={{ fontWeight: 600 }}>{s.kelas?.nama || getKelasName(s.kelasId)}</td>
                  <td>
                    <div>{s.mapel?.nama || getMapelName(s.mapelId)}</div>
                    <div style={{ fontSize: 12, color: 'var(--dash-muted)' }}>{s.bab ? labelBab(s.bab) : getBabName(s.babId)}</div>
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
                Hasil — {activeSesi.nama?.trim() || `${getTemplateName(activeSesi.template)} · ${activeSesi.bab ? labelBab(activeSesi.bab) : getBabName(activeSesi.babId)}`}
              </h2>
              <p className="dash-page-subtitle">
                {activeSesi.mapel?.nama || getMapelName(activeSesi.mapelId)} · {activeSesi.bab ? labelBab(activeSesi.bab) : getBabName(activeSesi.babId)} ·{' '}
                {activeSesi.jumlahSoal} soal · Kode ruang {activeSesi.kodeRuang || '-'}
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
                {/* Tanpa smartboard: buka lobi/game di layar ini (mode presentasi) */}
                <Link to={`/dashboard/presentasi/lobi/${activeSesi.id}`} className="dash-btn dash-btn-primary dash-btn-sm">
                  {activeSesi.status === 'berjalan' ? 'Lanjutkan di layar ini' : 'Mainkan di layar ini'}
                </Link>
              </div>
            )}
          </div>

          {pesan.teks && (
            <div className={pesan.tipe === 'error' ? 'dash-alert-error' : 'dash-alert-success'}>{pesan.teks}</div>
          )}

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
                          <td>{['A','B','C','D'].map((k) => `${k}:${soal.distribusi?.[k] ?? 0}`).join(' · ')}</td>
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
                      <td>{row.nama || `${getTemplateName(row.template)} · ${row.bab ? labelBab(row.bab) : '-'}`}</td><td>{getTemplateName(row.template)}</td><td>{formatTanggal(row.selesaiAt)}</td><td>{row.jumlahPeserta}</td><td>{row.pemenang?.nama || '-'}</td>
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
