// Pemilik: Ardy. Bank soal dikelompokkan per paket: mapel -> bab.
// Guru memilih paket (bab) dulu, lalu melihat & menambah soal di dalamnya (PaketSoalPage).
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { createBab, getPaketSoal, subscribeData } from '../../../services/dashboard/dashboardService';
import { singkatanTipe, TIPE_SOAL } from '../../../utils/soal';

// warna petak per mapel, berulang A-B-C-D
const WARNA_MAPEL = ['var(--tile-a)', 'var(--tile-b)', 'var(--tile-c)', 'var(--tile-d)'];

// "Bab 2: Barisan dan Deret" -> { nomor: "2", judul: "Barisan dan Deret" }
function pecahNamaBab(nama) {
  const m = /^Bab\s+(\d+)\s*:\s*(.*)$/i.exec(nama || '');
  return m ? { nomor: m[1], judul: m[2] } : { nomor: '•', judul: nama };
}

function FormTambahBab({ mapelId, onSelesai }) {
  const [nama, setNama] = useState('');
  const [error, setError] = useState('');

  const simpan = (e) => {
    e.preventDefault();
    try {
      createBab(mapelId, nama);
      setNama('');
      setError('');
      onSelesai();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <form onSubmit={simpan} className="dash-paket-baru">
      <input
        className="dash-input"
        value={nama}
        onChange={(e) => setNama(e.target.value)}
        placeholder="Nama bab baru, mis. Fungsi Kuadrat"
        aria-label="Nama bab baru"
        autoFocus
      />
      <div style={{ display: 'flex', gap: 6 }}>
        <button type="submit" className="dash-btn dash-btn-primary dash-btn-sm">
          Simpan
        </button>
        <button type="button" className="dash-btn dash-btn-secondary dash-btn-sm" onClick={onSelesai}>
          Batal
        </button>
      </div>
      {error && <span style={{ fontSize: 12, color: 'var(--dash-danger)' }}>{error}</span>}
    </form>
  );
}

export default function BankSoalPage() {
  const [daftar, setDaftar] = useState(() => getPaketSoal());
  const [tambahBabUntuk, setTambahBabUntuk] = useState(null);

  useEffect(() => subscribeData(() => setDaftar(getPaketSoal())), []);

  const totalSoal = daftar.reduce((n, g) => n + g.paket.reduce((m, p) => m + p.jumlahSoal, 0), 0);
  const totalPaket = daftar.reduce((n, g) => n + g.paket.length, 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 26 }}>
      <div className="dash-page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="dash-page-title">Bank soal</h1>
          <p className="dash-page-subtitle">
            {totalSoal} soal dalam {totalPaket} paket. Pilih paket (mapel & bab) untuk melihat atau menambah soal.
          </p>
        </div>
      </div>

      {daftar.map(({ mapel, paket }, i) => (
        <section key={mapel.id} className="dash-paket-grup">
          <div className="dash-paket-grup-head">
            <span className="dash-paket-mapel-dot" style={{ background: WARNA_MAPEL[i % 4] }} aria-hidden="true" />
            <h2>{mapel.nama}</h2>
            <span className="dash-paket-count">{paket.length} paket</span>
            <button
              type="button"
              className="dash-btn dash-btn-secondary dash-btn-sm"
              style={{ marginLeft: 'auto' }}
              onClick={() => setTambahBabUntuk(tambahBabUntuk === mapel.id ? null : mapel.id)}
            >
              + Bab baru
            </button>
          </div>

          {tambahBabUntuk === mapel.id && (
            <FormTambahBab mapelId={mapel.id} onSelesai={() => setTambahBabUntuk(null)} />
          )}

          {paket.length === 0 ? (
            <p className="dash-page-subtitle">Belum ada bab di mapel ini.</p>
          ) : (
            <div className="dash-paket-grid">
              {paket.map(({ bab, jumlahSoal, direview, perTipe }) => {
                const { nomor, judul } = pecahNamaBab(bab.nama);
                const persen = jumlahSoal ? Math.round((direview / jumlahSoal) * 100) : 0;
                return (
                  <Link
                    key={bab.id}
                    to={`/dashboard/bank-soal/bab/${bab.id}`}
                    className="dash-paket-card"
                    style={{ '--paket-warna': WARNA_MAPEL[i % 4] }}
                  >
                    <div className="dash-paket-top">
                      <span className="dash-paket-nomor">
                        <small>Bab</small>
                        {nomor}
                      </span>
                      <span className="dash-paket-jumlah">
                        <strong>{jumlahSoal}</strong> soal
                      </span>
                    </div>
                    <div className="dash-paket-judul">{judul}</div>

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
              })}
            </div>
          )}
        </section>
      ))}
    </div>
  );
}
