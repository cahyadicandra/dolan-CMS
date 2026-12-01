// Pemilik: Ardy. Halaman Laporan Riwayat Sesi & Skor per Siswa.
import { useMemo, useState } from 'react';
import { TEMPLATE_GAMES } from '../../../services/dashboard/mockData';
import { getReferensiMateri, listSesi } from '../../../services/dashboard/dashboardService';

export default function LaporanPage() {
  const sesiList = useMemo(() => listSesi(), []);
  const { kelas, mapel, bab } = useMemo(() => getReferensiMateri(), []);
  const [selectedSesiId, setSelectedSesiId] = useState(() => sesiList[0]?.id || '');

  const activeSesi = sesiList.find((s) => s.id === selectedSesiId) || sesiList[0] || null;

  const getKelasName = (id) => kelas.find((k) => k.id === id)?.nama || '-';
  const getMapelName = (id) => mapel.find((m) => m.id === id)?.nama || '-';
  const getBabName = (id) => bab.find((b) => b.id === id)?.nama || '-';
  const getTemplateName = (id) => TEMPLATE_GAMES.find((t) => t.id === id)?.nama || id;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="dash-page-header">
        <div>
          <h1 className="dash-page-title">Laporan</h1>
          <p className="dash-page-subtitle">Riwayat sesi permainan dan rekap skor per siswa.</p>
        </div>
      </div>

      <section className="dash-card dash-table-wrap" style={{ padding: 0 }}>
        <table className="dash-table">
          <thead>
            <tr>
              <th>Tanggal</th>
              <th>Kelas</th>
              <th>Materi</th>
              <th>Template</th>
              <th>Mode</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {sesiList.map((s) => (
              <tr
                key={s.id}
                onClick={() => setSelectedSesiId(s.id)}
                style={{
                  cursor: 'pointer',
                  background: activeSesi?.id === s.id ? '#eef2ff' : 'transparent',
                }}
              >
                <td>{s.tanggal}</td>
                <td style={{ fontWeight: 600 }}>{getKelasName(s.kelasId)}</td>
                <td>
                  <div>{getMapelName(s.mapelId)}</div>
                  <div style={{ fontSize: 12, color: '#6b7280' }}>{getBabName(s.babId)}</div>
                </td>
                <td>{getTemplateName(s.template)}</td>
                <td>
                  <span className={`dash-badge ${s.mode === 'Asli' ? 'dash-badge-primary' : ''}`}>{s.mode}</span>
                </td>
                <td>
                  <span className="dash-badge dash-badge-success">{s.status}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {activeSesi && (
        <section className="dash-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <div>
              <h2 style={{ margin: 0, fontSize: 16 }}>
                Skor Siswa — {getKelasName(activeSesi.kelasId)} ({getTemplateName(activeSesi.template)})
              </h2>
              <p className="dash-page-subtitle">
                {getMapelName(activeSesi.mapelId)} · {getBabName(activeSesi.babId)} · {activeSesi.jumlahSoal} soal
              </p>
            </div>
          </div>

          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Peringkat</th>
                  <th>Nama Siswa</th>
                  <th>Jawaban Benar</th>
                  <th>Total Skor</th>
                </tr>
              </thead>
              <tbody>
                {[...(activeSesi.skorSiswa || [])]
                  .sort((a, b) => b.skor - a.skor)
                  .map((row, idx) => (
                    <tr key={row.siswaId}>
                      <td style={{ fontWeight: 700 }}>#{idx + 1}</td>
                      <td style={{ fontWeight: 600 }}>{row.nama}</td>
                      <td>
                        {row.benar} / {activeSesi.jumlahSoal}
                      </td>
                      <td>
                        <span className="dash-badge dash-badge-primary">{row.skor} pts</span>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
