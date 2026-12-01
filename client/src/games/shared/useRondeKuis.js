// Pembuat: Audy. Mesin ronde kuis individu (Speed Clash, host view, Coin Wager).
//
// Alur satu soal:
//   fase "soal"   : layar bersih, timer jalan, jawaban siswa masuk satu per satu
//   fase "reveal" : waktu habis / semua menjawab / host menekan "Buka jawaban"
//                   -> kunci disorot, sebaran jawaban, poin ronde & peringkat
//   lanjut ke soal berikutnya, dan setelah soal terakhir fase "selesai"
//
// Poin:
//   mode "kecepatan": benar ? 100 + round(100 × sisaWaktu / durasi) : 0   (tercepat benar = poin tertinggi)
//   mode "koin"     : mulai 1000 koin, benar +taruhan, salah −taruhan
import { useEffect, useMemo, useRef, useState } from 'react';
import { simulateStudentAnswers } from '../../services/smartboard/smartboardService';
import { isJawabanBenar, poinKecepatan } from '../../utils/soal';

const KOIN_AWAL = 1000;

export function useRondeKuis({ questions, players, mode = 'kecepatan' }) {
  const [index, setIndex] = useState(0);
  const [fase, setFase] = useState('soal');
  const [sisa, setSisa] = useState(questions[0]?.duration || 30);
  const [rencana, setRencana] = useState([]);
  const [hasilRonde, setHasilRonde] = useState(null);
  const [skor, setSkor] = useState(() =>
    Object.fromEntries(
      players.map((p) => [
        p.siswaId,
        { id: p.siswaId, name: p.nama, maskot: p.maskot, score: mode === 'koin' ? KOIN_AWAL : 0, correct: 0 },
      ])
    )
  );
  const skorRef = useRef(skor);
  skorRef.current = skor;

  const soal = questions[index];
  const durasi = soal?.duration || 30;
  const berjalan = durasi - sisa;

  // Mulai ronde baru: timer di-reset & jawaban siswa (tiruan) disiapkan
  useEffect(() => {
    if (!soal) return;
    const saldo = mode === 'koin' ? Object.fromEntries(Object.values(skorRef.current).map((s) => [s.id, s.score])) : null;
    setRencana(simulateStudentAnswers(soal, players, saldo));
    setSisa(soal.duration || 30);
    setHasilRonde(null);
    setFase('soal');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  // jawaban yang sudah "masuk" sampai detik ini
  const masuk = useMemo(
    () => rencana.filter((r) => r.detik !== null && r.detik <= berjalan),
    [rencana, berjalan]
  );
  // alasan: 'semua_menjawab' | 'waktu_habis' | 'host'  (sama dengan soal:reveal.alasan di kontrak)
  function buka(alasan = 'host') {
    if (fase !== 'soal' || !soal) return;
    const terkumpul = rencana.filter((r) => r.detik !== null && r.detik <= berjalan);
    const sudah = new Set(terkumpul.map((r) => r.siswaId));

    const distribusi = Object.fromEntries(soal.options.map((o) => [o.key, 0]));
    terkumpul.forEach((r) => {
      [].concat(r.opsi).forEach((k) => {
        if (k in distribusi) distribusi[k] += 1;
      });
    });

    const per = players.map((p) => {
      const r = terkumpul.find((x) => x.siswaId === p.siswaId);
      if (!r) return { id: p.siswaId, nama: p.nama, menjawab: false, benar: false, detik: null, delta: 0 };
      const benar = isJawabanBenar(soal.answer, r.opsi);
      const delta = mode === 'koin' ? (benar ? r.taruhan : -r.taruhan) : poinKecepatan(benar, r.detik, durasi);
      return { id: p.siswaId, nama: p.nama, menjawab: true, benar, detik: r.detik, taruhan: r.taruhan, delta };
    });

    const tercepat = per
      .filter((x) => x.benar)
      .sort((a, b) => (mode === 'koin' ? b.delta - a.delta : a.detik - b.detik))[0];

    setSkor((lama) => {
      const baru = { ...lama };
      per.forEach((x) => {
        const s = baru[x.id] || { id: x.id, name: x.nama, score: 0, correct: 0 };
        baru[x.id] = {
          ...s,
          score: Math.max(0, s.score + x.delta),
          correct: s.correct + (x.benar ? 1 : 0),
        };
      });
      return baru;
    });
    // urutan & skor SEBELUM soal ini, untuk animasi naik/turun peringkat
    const sebelum = peringkat.map((row) => ({ id: row.id, score: row.score }));
    setHasilRonde({ per, distribusi, tercepat, alasan, sebelum, belumMenjawab: players.length - sudah.size });
    setFase('reveal');
  }

  // Timer berjalan; buka otomatis saat waktu habis atau semua siswa sudah menjawab
  useEffect(() => {
    if (fase !== 'soal' || !soal) return undefined;
    // Seperti server sungguhan: buka lebih awal hanya jika SEMUA siswa sudah menjawab,
    // selain itu tunggu waktu habis (siswa yang belum menjawab mungkin masih berpikir).
    const semuaMenjawab = players.length > 0 && masuk.length >= players.length;
    if (sisa <= 0 || semuaMenjawab) {
      buka(semuaMenjawab ? 'semua_menjawab' : 'waktu_habis');
      return undefined;
    }
    const t = window.setTimeout(() => setSisa((s) => s - 1), 1000);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sisa, fase, rencana]);

  function lanjut() {
    if (index >= questions.length - 1) setFase('selesai');
    else setIndex((i) => i + 1);
  }

  // Skor tertinggi di atas; kalau seri, urutan sebelumnya dipertahankan (tidak "lompat" tanpa alasan)
  const urutanLamaRef = useRef(players.map((p) => p.siswaId));
  const peringkat = useMemo(() => {
    const posisiLama = new Map(urutanLamaRef.current.map((id, i) => [id, i]));
    const hasil = Object.values(skor).sort(
      (a, b) => b.score - a.score || (posisiLama.get(a.id) ?? 999) - (posisiLama.get(b.id) ?? 999)
    );
    urutanLamaRef.current = hasil.map((r) => r.id);
    return hasil;
  }, [skor]);

  return {
    soal,
    nomor: index + 1,
    total: questions.length,
    fase,
    sisa,
    sudahMenjawab: masuk.length,
    jumlahPemain: players.length,
    hasilRonde,
    peringkat,
    buka,
    lanjut,
  };
}
