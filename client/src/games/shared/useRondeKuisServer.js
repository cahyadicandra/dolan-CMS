// Pembuat: Cahya. Versi server dari useRondeKuis (Audy) untuk mode API.
//
// Bentuk keluarannya sama persis dengan useRondeKuis, jadi tampilan KuisIndividu tidak berubah.
// Bedanya: soal, timer, penilaian, dan peringkat datang dari wasit di server lewat socket
// (docs/EVENTS.md, nama event sesuai pedoman dosen). Layar ini hanya mengirim
// game:start / answer:reveal / question:next.
import { useEffect, useMemo, useRef, useState } from 'react';
import { socketArena } from '../../services/smartboard/smartboardApi';
import { toViewQuestion } from '../../services/smartboard/smartboardService';

/** Baris peringkat server ({ nama, poin, ... }) → bentuk tampilan { id, name, maskot, score, correct }. */
const keBaris = (p) => ({ id: p.id, name: p.nama, maskot: p.maskot, score: p.poin, correct: p.benar ?? 0 });

/** Isi question:show / room:state → bentuk soal yang dipakai toViewQuestion. */
const soalDari = (d) => ({ id: d.soalId, teks: d.teks, opsi: d.opsi, tipeSoal: d.tipeSoal, levelBloom: d.levelBloom });

export function useRondeKuisServer({ sesiId, players, mode = 'kecepatan' }) {
  const [soalMentah, setSoalMentah] = useState(null); // soal dari question:show (tanpa kunci)
  const [kunci, setKunci] = useState(null); // dari answer:result
  const [nomor, setNomor] = useState(0);
  const [total, setTotal] = useState(0);
  const [fase, setFase] = useState('menunggu');
  const [endsAt, setEndsAt] = useState(null);
  const [sisa, setSisa] = useState(0);
  const [sudah, setSudah] = useState(0);
  const [jumlahPemain, setJumlahPemain] = useState(players.length);
  const [hasilRonde, setHasilRonde] = useState(null);
  const [peringkat, setPeringkat] = useState(() =>
    players.map((p) => ({ id: p.siswaId, name: p.nama, maskot: p.maskot, score: 0, correct: 0 }))
  );
  const [galat, setGalat] = useState('');
  const selisihJam = useRef(0); // jam server − jam lokal
  const revealRef = useRef(null);
  const sudahMulai = useRef(false); // game:start cukup sekali walau room:state datang berkali-kali

  useEffect(() => {
    const s = socketArena();
    const milikSesi = (d) => String(d?.sesiId) === String(sesiId);
    // leaderboard:update berupa array (pedoman dosen); sesiId ada di tiap baris
    const milikSesiDaftar = (daftar) => Array.isArray(daftar) && daftar.length > 0 && milikSesi(daftar[0]);

    const tampilkanSoal = (d) => {
      if (d.serverNow) selisihJam.current = new Date(d.serverNow).getTime() - Date.now();
      setSoalMentah(soalDari(d));
      setKunci(null);
      setNomor(d.nomor);
      setTotal(d.total);
      setEndsAt(new Date(d.endsAt).getTime());
      setSudah(d.sudah ?? 0);
      setHasilRonde(null);
      revealRef.current = null;
      setFase('soal');
    };

    const terapkanHasil = (reveal, lb) => {
      const per = lb.map((p) => ({
        id: p.id,
        nama: p.nama,
        menjawab: p.ronde?.menjawab ?? false,
        benar: p.ronde?.benar ?? false,
        detik: p.ronde?.detik ?? null,
        taruhan: p.ronde?.taruhan ?? null,
        delta: p.poinRonde ?? 0,
      }));
      const tercepat = per
        .filter((x) => x.benar)
        .sort((a, b) => (mode === 'koin' ? b.delta - a.delta : a.detik - b.detik))[0];
      setKunci({ kunci: reveal.kunci, pembahasan: reveal.pembahasan });
      setPeringkat(lb.map(keBaris));
      setHasilRonde({
        per,
        distribusi: reveal.distribusi,
        tercepat,
        alasan: reveal.alasan,
        sebelum: [...lb]
          .sort((a, b) => (a.sebelum?.rank ?? 999) - (b.sebelum?.rank ?? 999))
          .map((r) => ({ id: r.id, score: r.sebelum?.poin ?? 0 })),
        belumMenjawab: per.filter((x) => !x.menjawab).length,
      });
      setFase('reveal');
    };

    const onState = (st) => {
      if (!milikSesi(st)) return;
      setTotal(st.total);
      if (st.peringkat?.length) setPeringkat(st.peringkat.map(keBaris));
      if (st.status === 'siap') {
        if (sudahMulai.current) return;
        sudahMulai.current = true;
        s.emit('game:start', { sesiId: Number(sesiId) }); // lobi → mulai
      } else if (st.status === 'selesai') {
        setFase('selesai');
      } else if (st.fase === 'soal') {
        tampilkanSoal(st);
      } else if (st.fase === 'reveal' && st.hasil && st.leaderboard) {
        setSoalMentah(soalDari(st));
        setNomor(st.nomor);
        terapkanHasil(st.hasil, st.leaderboard);
      }
    };
    const onShow = (d) => milikSesi(d) && tampilkanSoal(d);
    const onProgress = (d) => {
      if (!milikSesi(d)) return;
      setSudah(d.sudah);
      setJumlahPemain(d.total);
    };
    const onReveal = (d) => {
      if (milikSesi(d)) revealRef.current = d;
    };
    const onLeaderboard = (d) => {
      if (milikSesiDaftar(d) && revealRef.current) terapkanHasil(revealRef.current, d);
    };
    const onEnd = (d) => {
      if (!milikSesi(d)) return;
      setPeringkat((d.pemain || d.skorAkhir).map(keBaris));
      setFase('selesai');
    };
    const onPemain = (d) => milikSesi(d) && setJumlahPemain(d.jumlah);
    const onError = (e) => setGalat(e?.pesan || e?.message || 'Terjadi kesalahan di server.');
    const masuk = () => s.emit('room:host', { sesiId: Number(sesiId) });

    s.on('room:state', onState);
    s.on('question:show', onShow);
    s.on('answer:count', onProgress);
    s.on('answer:result', onReveal);
    s.on('leaderboard:update', onLeaderboard);
    s.on('game:end', onEnd);
    s.on('room:players', onPemain);
    s.on('error', onError);
    s.on('connect', masuk);
    if (s.connected) masuk();
    return () => {
      s.off('room:state', onState);
      s.off('question:show', onShow);
      s.off('answer:count', onProgress);
      s.off('answer:result', onReveal);
      s.off('leaderboard:update', onLeaderboard);
      s.off('game:end', onEnd);
      s.off('room:players', onPemain);
      s.off('error', onError);
      s.off('connect', masuk);
    };
  }, [sesiId, mode]);

  // Hitung mundur dari endsAt jam server (server yang membuka jawaban saat waktu habis)
  useEffect(() => {
    if (fase !== 'soal' || !endsAt) return undefined;
    const hitung = () => setSisa(Math.max(0, Math.ceil((endsAt - (Date.now() + selisihJam.current)) / 1000)));
    hitung();
    const t = window.setInterval(hitung, 250);
    return () => window.clearInterval(t);
  }, [fase, endsAt]);

  const soal = useMemo(() => {
    if (!soalMentah) return undefined;
    return toViewQuestion({ ...soalMentah, kunci: kunci?.kunci ?? null, pembahasan: kunci?.pembahasan ?? '' });
  }, [soalMentah, kunci]);

  const kirim = (event) => socketArena().emit(event, { sesiId: Number(sesiId) });

  return {
    soal,
    nomor,
    total,
    fase,
    sisa,
    sudahMenjawab: sudah,
    jumlahPemain,
    hasilRonde,
    peringkat,
    galat,
    buka: () => fase === 'soal' && kirim('answer:reveal'),
    lanjut: () => fase === 'reveal' && kirim('question:next'),
  };
}
