// Pemilik: Ardy. Halaman Laporan & Analitik berbasis grafik untuk evaluasi guru.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  GrafikDonutTemplate,
  GrafikPerformaKelas,
  GrafikPeringkatSiswa,
  GrafikTrenSesi,
} from '../../../components/dashboard/LaporanCharts';
import {
  getReferensiMateri,
  listSesi,
  listTemplates,
  subscribeData,
} from '../../../services/dashboard/dashboardService';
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

export default function LaporanPage() {
  const [sesiList, setSesiList] = useState([]);
  const [referensi, setReferensi] = useState({ kelas: [], mapel: [], bab: [] });
  const [templates, setTemplates] = useState([]);
  const [kelasFilter, setKelasFilter] = useState('');
  const [selectedSesiId, setSelectedSesiId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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

  const sesiSelesai = useMemo(
    () =>
      sesiKelas
        .filter((s) => s.status === 'selesai')
        .sort((a, b) => new Date(a.selesaiAt || a.createdAt) - new Date(b.selesaiAt || b.createdAt)),
    [sesiKelas]
  );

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
            Visualisasi tren performa, perbandingan kelas, distribusi template, dan skor siswa per sesi.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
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
          <Link to="/dashboard/sesi-game/riwayat" className="dash-btn dash-btn-secondary">
            Riwayat sesi game
          </Link>
        </div>
      </div>

      {error && <div className="dash-alert-error" role="alert">{error}</div>}

      {/* 4 Kartu Ringkasan KPI */}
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

      {/* Baris Grafik 1: Tren Performa & Perbandingan Kelas */}
      <div className="dash-grid-2">
        <GrafikTrenSesi
          points={trendPoints}
          selectedId={selectedSesi?.id}
          onSelect={(id) => setSelectedSesiId(id)}
        />
        <GrafikPerformaKelas items={classMetrics} />
      </div>

      {/* Baris Grafik 2: Distribusi Template & Skor Siswa per Sesi */}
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
    </div>
  );
}
