// Pemilik: Ardy. Komponen grafik SVG responsif untuk halaman Laporan & Analitik.
import { useId, useState } from 'react';
import { ambilMaskot } from '../../utils/maskot';

const WARNA_PALET = ['var(--tile-a)', 'var(--tile-b)', 'var(--tile-c)', 'var(--tile-d)', 'var(--tile-barn)'];

function EmptyGrafik({ teks }) {
  return (
    <div className="dash-chart-empty">
      <span>{teks}</span>
    </div>
  );
}

/**
 * Grafik garis + area tren performa antar sesi selesai.
 * points: [{ id, label, sublabel, tanggal, avgSkor, avgAkurasi, pemainCount }]
 */
export function GrafikTrenSesi({ points, selectedId, onSelect }) {
  const gradId = useId();
  const [metrik, setMetrik] = useState('skor');
  const [hoverIdx, setHoverIdx] = useState(null);

  const w = 540;
  const h = 210;
  const pad = { top: 20, right: 20, bottom: 34, left: 42 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  const nilai = (p) => (metrik === 'akurasi' ? p.avgAkurasi : p.avgSkor);
  const rawMax = Math.max(0, ...points.map(nilai));
  const yMax = metrik === 'akurasi' ? 100 : Math.max(100, Math.ceil((rawMax * 1.15) / 100) * 100);

  const coords = points.map((p, i) => {
    const x =
      points.length === 1
        ? pad.left + plotW / 2
        : pad.left + (i / (points.length - 1)) * plotW;
    const y = pad.top + plotH - (nilai(p) / (yMax || 1)) * plotH;
    return { ...p, x, y, v: nilai(p) };
  });

  const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
  const areaPath =
    coords.length >= 2
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(pad.top + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(pad.top + plotH).toFixed(1)} Z`
      : '';

  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const aktifPoint = hoverIdx !== null ? coords[hoverIdx] : coords.find((c) => String(c.id) === String(selectedId)) || coords[coords.length - 1];
  const strokeColor = metrik === 'akurasi' ? 'var(--tile-c)' : 'var(--dash-primary)';

  return (
    <section className="dash-card dash-chart-card">
      <div className="dash-chart-head">
        <div>
          <h2 className="dash-chart-title">Tren performa sesi</h2>
          <p className="dash-chart-sub">
            {metrik === 'akurasi' ? 'Persentase jawaban benar rata-rata tiap sesi' : 'Rata-rata skor siswa pada setiap sesi selesai'}
          </p>
        </div>
        <div className="dash-chart-toggle" role="group" aria-label="Pilih metrik tren">
          <button
            type="button"
            className={`dash-chart-pill ${metrik === 'skor' ? 'is-active' : ''}`}
            onClick={() => setMetrik('skor')}
          >
            Skor
          </button>
          <button
            type="button"
            className={`dash-chart-pill ${metrik === 'akurasi' ? 'is-active' : ''}`}
            onClick={() => setMetrik('akurasi')}
          >
            Akurasi %
          </button>
        </div>
      </div>

      {points.length === 0 ? (
        <EmptyGrafik teks="Belum ada sesi selesai untuk menampilkan grafik tren." />
      ) : (
        <>
          <div className="dash-chart-svg-wrap">
            <svg viewBox={`0 0 ${w} ${h}`} className="dash-chart-svg" role="img" aria-label="Grafik tren performa sesi">
              <defs>
                <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={strokeColor} stopOpacity="0.34" />
                  <stop offset="100%" stopColor={strokeColor} stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {ticks.map((t) => {
                const y = pad.top + plotH - t * plotH;
                const val = Math.round(yMax * t);
                return (
                  <g key={t}>
                    <line x1={pad.left} y1={y} x2={w - pad.right} y2={y} className="dash-chart-grid" />
                    <text x={pad.left - 8} y={y + 4} textAnchor="end" className="dash-chart-axis">
                      {metrik === 'akurasi' ? `${val}%` : val}
                    </text>
                  </g>
                );
              })}

              {areaPath && <path d={areaPath} fill={`url(#${gradId})`} />}
              {coords.length >= 2 && (
                <path
                  d={linePath}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {coords.map((c, idx) => {
                const isSelected = String(c.id) === String(selectedId);
                const isHover = hoverIdx === idx;
                return (
                  <g
                    key={c.id}
                    className="dash-chart-node"
                    onMouseEnter={() => setHoverIdx(idx)}
                    onMouseLeave={() => setHoverIdx(null)}
                    onClick={() => onSelect?.(c.id)}
                    style={{ cursor: onSelect ? 'pointer' : 'default' }}
                  >
                    <circle cx={c.x} cy={c.y} r={isSelected || isHover ? 13 : 10} fill={strokeColor} opacity={isSelected || isHover ? 0.2 : 0} />
                    <circle
                      cx={c.x}
                      cy={c.y}
                      r={isSelected || isHover ? 6 : 4.5}
                      fill="var(--dash-surface-solid)"
                      stroke={strokeColor}
                      strokeWidth="3"
                    />
                    <text x={c.x} y={h - 10} textAnchor="middle" className="dash-chart-axis">
                      {c.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {aktifPoint && (
            <div className="dash-chart-foot">
              <span>
                <strong>{aktifPoint.sublabel}</strong> · {aktifPoint.tanggal}
              </span>
              <span className="dash-badge dash-badge-primary">
                {metrik === 'akurasi' ? `${aktifPoint.v}% akurat` : `${aktifPoint.v} pts rata-rata`}
              </span>
            </div>
          )}
        </>
      )}
    </section>
  );
}

/**
 * Grafik batang perbandingan kelas (rata-rata skor & akurasi).
 * items: [{ id, nama, sesiCount, avgSkor, avgAkurasi }]
 */
export function GrafikPerformaKelas({ items }) {
  const maxSkor = Math.max(100, ...items.map((x) => x.avgSkor));

  return (
    <section className="dash-card dash-chart-card">
      <div className="dash-chart-head">
        <div>
          <h2 className="dash-chart-title">Performa per kelas</h2>
          <p className="dash-chart-sub">Perbandingan rata-rata skor dan akurasi tiap kelas</p>
        </div>
        <div className="dash-chart-legend-inline">
          <span><i style={{ background: 'var(--tile-a)' }} /> Rata-rata skor</span>
          <span><i style={{ background: 'var(--tile-c)' }} /> Akurasi</span>
        </div>
      </div>

      {items.length === 0 ? (
        <EmptyGrafik teks="Belum ada data sesi selesai untuk membandingkan kelas." />
      ) : (
        <div className="dash-vbar-list">
          {items.map((item, idx) => {
            const hSkor = Math.max(6, Math.round((item.avgSkor / maxSkor) * 100));
            const hAkurasi = Math.max(6, Math.min(100, item.avgAkurasi));
            return (
              <div className="dash-vbar-group" key={item.id || idx}>
                <div className="dash-vbar-pair" aria-label={`${item.nama}: skor rata-rata ${item.avgSkor}, akurasi ${item.avgAkurasi}%`}>
                  <div className="dash-vbar-col">
                    <span className="dash-vbar-val">{item.avgSkor}</span>
                    <div className="dash-vbar-track">
                      <div className="dash-vbar-fill" style={{ height: `${hSkor}%`, background: 'var(--tile-a)' }} />
                    </div>
                  </div>
                  <div className="dash-vbar-col">
                    <span className="dash-vbar-val">{item.avgAkurasi}%</span>
                    <div className="dash-vbar-track">
                      <div className="dash-vbar-fill" style={{ height: `${hAkurasi}%`, background: 'var(--tile-c)' }} />
                    </div>
                  </div>
                </div>
                <div className="dash-vbar-label">{item.nama}</div>
                <div className="dash-vbar-meta">{item.sesiCount} sesi</div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

/**
 * Grafik Donut distribusi template game yang dimainkan.
 * items: [{ id, nama, count }]
 */
export function GrafikDonutTemplate({ items }) {
  const total = items.reduce((acc, x) => acc + x.count, 0);
  const r = 56;
  const circ = 2 * Math.PI * r;
  let offsetAcc = 0;

  return (
    <section className="dash-card dash-chart-card">
      <div className="dash-chart-head">
        <div>
          <h2 className="dash-chart-title">Distribusi template game</h2>
          <p className="dash-chart-sub">Proporsi permainan yang digunakan di kelas</p>
        </div>
      </div>

      {total === 0 ? (
        <EmptyGrafik teks="Belum ada sesi game yang dibuat." />
      ) : (
        <div className="dash-donut-wrap">
          <svg viewBox="0 0 150 150" className="dash-donut-svg" role="img" aria-label="Distribusi template game">
            <circle cx="75" cy="75" r={r} fill="none" stroke="rgba(var(--dash-tint), 0.08)" strokeWidth="20" />
            {items.map((item, idx) => {
              const frac = item.count / total;
              const segLen = frac * circ;
              const dashArray = `${segLen} ${circ - segLen}`;
              const dashOffset = -offsetAcc;
              offsetAcc += segLen;
              return (
                <circle
                  key={item.id}
                  cx="75"
                  cy="75"
                  r={r}
                  fill="none"
                  stroke={WARNA_PALET[idx % WARNA_PALET.length]}
                  strokeWidth="20"
                  strokeDasharray={dashArray}
                  strokeDashoffset={dashOffset}
                  transform="rotate(-90 75 75)"
                />
              );
            })}
            <text x="75" y="72" textAnchor="middle" className="dash-donut-total">
              {total}
            </text>
            <text x="75" y="90" textAnchor="middle" className="dash-donut-caption">
              total sesi
            </text>
          </svg>

          <ul className="dash-donut-legend">
            {items.map((item, idx) => {
              const pct = Math.round((item.count / total) * 100);
              return (
                <li key={item.id}>
                  <span className="dash-donut-dot" style={{ background: WARNA_PALET[idx % WARNA_PALET.length] }} />
                  <span className="dash-donut-name">{item.nama}</span>
                  <span className="dash-donut-stat">
                    <strong>{item.count}</strong> ({pct}%)
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}

/**
 * Grafik batang horizontal peringkat & akurasi siswa untuk 1 sesi terpilih.
 */
export function GrafikPeringkatSiswa({ sesi, kelasName, templateName, mapelName, babName, finishedSessions, onSelectSesi }) {
  const rows = [...(sesi?.peringkat || [])].sort((a, b) => b.skor - a.skor);
  const maxSkor = Math.max(1, ...rows.map((r) => r.skor || 0));

  return (
    <section className="dash-card dash-chart-card">
      <div className="dash-chart-head">
        <div>
          <h2 className="dash-chart-title">Grafik skor siswa per sesi</h2>
          <p className="dash-chart-sub">
            {sesi
              ? `${kelasName} · ${templateName} · ${mapelName} (${babName})`
              : 'Pilih sesi selesai untuk melihat sebaran skor siswa'}
          </p>
        </div>

        {finishedSessions.length > 0 && (
          <select
            className="dash-select"
            aria-label="Pilih sesi laporan"
            style={{ width: 'auto', minWidth: 210 }}
            value={sesi?.id || ''}
            onChange={(e) => onSelectSesi(e.target.value)}
          >
            {finishedSessions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.optionLabel}
              </option>
            ))}
          </select>
        )}
      </div>

      {!sesi || rows.length === 0 ? (
        <EmptyGrafik teks="Belum ada hasil siswa pada sesi yang dipilih." />
      ) : (
        <div className="dash-hbar-list">
          {rows.map((row, idx) => {
            const pctSkor = Math.max(4, Math.round(((row.skor || 0) / maxSkor) * 100));
            const akurasi =
              row.benar != null && sesi.jumlahSoal
                ? Math.round((row.benar / sesi.jumlahSoal) * 100)
                : null;
            const warna = WARNA_PALET[idx % WARNA_PALET.length];
            return (
              <div className="dash-hbar-row" key={row.siswaId || `${row.nama}-${idx}`}>
                <div className="dash-hbar-meta">
                  <span className={`dash-hbar-rank ${idx === 0 ? 'is-top' : ''}`}>#{idx + 1}</span>
                  {row.maskot && (
                    <span role="img" aria-label={`Maskot ${ambilMaskot(row.maskot).nama}`}>
                      {ambilMaskot(row.maskot).emoji}
                    </span>
                  )}
                  <span className="dash-hbar-name">{row.nama}</span>
                  {akurasi !== null && (
                    <span className="dash-hbar-acc">
                      {row.benar}/{sesi.jumlahSoal} benar ({akurasi}%)
                    </span>
                  )}
                  <strong className="dash-hbar-score">{row.skor} pts</strong>
                </div>
                <div className="dash-hbar-track">
                  <div className="dash-hbar-fill" style={{ width: `${pctSkor}%`, background: warna }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
