// Pembuat: Audy. Peringkat yang bergerak setelah jawaban dibuka:
//   1. tampil dulu urutan & skor SEBELUM soal ini
//   2. ±0,9 dtk kemudian baris meluncur ke posisi baru (yang menyalip naik, yang tersalip turun),
//      skor menghitung naik ke nilai baru
//   3. penanda ▲/▼ perubahan peringkat muncul
// Tiap baris diposisikan absolut berdasarkan urutannya, jadi perpindahan ditangani transisi CSS.
import { useEffect, useRef, useState } from 'react';
import { MaskotAvatar } from './GameShared';

const JEDA_MULAI = 900; // ms sebelum baris mulai bergerak
const LAMA_HITUNG = 800; // ms skor menghitung naik

function useReducedMotion() {
  const [kurangi] = useState(
    () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
  return kurangi;
}

/** Angka yang menghitung dari `dari` ke `ke` saat `jalan` true. */
function AngkaBerjalan({ dari, ke, jalan }) {
  const [nilai, setNilai] = useState(dari);
  const rafRef = useRef(0);

  useEffect(() => {
    if (!jalan) {
      setNilai(dari);
      return undefined;
    }
    const mulai = performance.now();
    const langkah = (t) => {
      const p = Math.min(1, (t - mulai) / LAMA_HITUNG);
      const ease = 1 - (1 - p) ** 3;
      setNilai(Math.round(dari + (ke - dari) * ease));
      if (p < 1) rafRef.current = requestAnimationFrame(langkah);
    };
    rafRef.current = requestAnimationFrame(langkah);
    return () => cancelAnimationFrame(rafRef.current);
  }, [dari, ke, jalan]);

  return nilai;
}

/**
 * sebelum : [{ id, score }] urutan sebelum soal ini
 * sesudah : [{ id, name, score, maskot }] urutan setelah poin ronde ini ditambahkan
 * deltaById: { [id]: { menjawab, benar, delta } }
 */
export default function PeringkatBergerak({ sebelum, sesudah, deltaById, satuan }) {
  const kurangiGerak = useReducedMotion();
  const [bergerak, setBergerak] = useState(kurangiGerak);

  useEffect(() => {
    if (kurangiGerak) return undefined;
    setBergerak(false);
    const t = window.setTimeout(() => setBergerak(true), JEDA_MULAI);
    return () => window.clearTimeout(t);
  }, [sebelum, kurangiGerak]);

  const posLama = new Map(sebelum.map((r, i) => [r.id, i]));
  const skorLama = new Map(sebelum.map((r) => [r.id, r.score]));
  const posBaru = new Map(sesudah.map((r, i) => [r.id, i]));

  return (
    <ol
      className={`kuis-rank-list is-bergerak${bergerak ? ' sudah' : ''}`}
      style={{ '--jumlah': sesudah.length }}
      aria-label="Peringkat"
    >
      {sesudah.map((row) => {
        const lama = posLama.get(row.id) ?? posBaru.get(row.id);
        const baru = posBaru.get(row.id);
        const pos = bergerak ? baru : lama;
        const naik = lama - baru; // >0 = naik peringkat
        const d = deltaById[row.id];
        const label = !d?.menjawab ? '–' : d.delta > 0 ? `+${d.delta}` : d.delta < 0 ? `${d.delta}` : '+0';
        const arah = bergerak && naik > 0 ? ' is-naik' : bergerak && naik < 0 ? ' is-turun' : '';

        return (
          <li
            key={row.id}
            className={`kuis-rank${pos === 0 ? ' is-first' : ''}${arah}`}
            style={{ '--pos': pos }}
            aria-label={`Peringkat ${baru + 1}: ${row.name}, ${row.score} ${satuan}`}
          >
            <span className="leaderboard-rank">{pos + 1}</span>
            <span className="kuis-rank-nama">
              <MaskotAvatar maskot={row.maskot} nama={row.name} size="sm" />
              {row.name}
              {bergerak && naik !== 0 && (
                <span className={`kuis-geser ${naik > 0 ? 'is-naik' : 'is-turun'}`} aria-hidden="true">
                  {naik > 0 ? `▲${naik}` : `▼${-naik}`}
                </span>
              )}
            </span>
            <span className={`kuis-delta${d?.benar ? ' is-benar' : d?.menjawab ? ' is-salah' : ''}`}>{label}</span>
            <span className="kuis-total">
              <AngkaBerjalan dari={skorLama.get(row.id) ?? row.score} ke={row.score} jalan={bergerak} />
              <small> {satuan}</small>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
