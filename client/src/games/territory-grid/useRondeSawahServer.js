// Versi server dari logika permainan Rebut Sawah (Territory Grid) untuk mode API (VITE_PAKAI_DUMMY=false).
// Mengikuti event Socket.IO di api/src/realtime/wasit.js & sawah.js:
//   host mengirim: room:host, game:start, sawah:pick (cadangan host), answer:reveal, question:next
//   server mengirim: room:state, sawah:update, question:show, answer:count, answer:result, game:end
import { useEffect, useMemo, useRef, useState } from 'react';
import { socketArena } from '../../services/smartboard/smartboardApi';
import { toViewQuestion } from '../../services/smartboard/smartboardService';

const soalDari = (d) => ({
  id: d.soalId,
  teks: d.teks,
  opsi: d.opsi,
  tipeSoal: d.tipeSoal,
  levelBloom: d.levelBloom,
});

export function useRondeSawahServer({ sesiId, players = [] }) {
  const [petak, setPetak] = useState([]);
  const [timGiliran, setTimGiliran] = useState(null);
  const [kapten, setKapten] = useState(null);
  const [musim, setMusim] = useState({ ke: 0, total: 0 });
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [skorTim, setSkorTim] = useState([]);
  const [fase, setFase] = useState('menunggu'); // menunggu | pilih | soal | reveal | selesai
  const [soalMentah, setSoalMentah] = useState(null);
  const [kunci, setKunci] = useState(null);
  const [distribusi, setDistribusi] = useState(null);
  const [alasan, setAlasan] = useState(null);
  const [hasilTim, setHasilTim] = useState(null);
  const [nomor, setNomor] = useState(0);
  const [total, setTotal] = useState(0);
  const [endsAt, setEndsAt] = useState(null);
  const [sisa, setSisa] = useState(0);
  const [sudah, setSudah] = useState(0);
  const [jumlahPemain, setJumlahPemain] = useState(0);
  const [juara, setJuara] = useState(null);
  const [galat, setGalat] = useState('');

  const selisihJam = useRef(0);
  const sudahMulai = useRef(false);
  const playersRef = useRef(players);
  playersRef.current = players;

  useEffect(() => {
    const s = socketArena();
    const milikSesi = (d) => String(d?.sesiId) === String(sesiId);

    const hitungAnggotaTim = (timId) => {
      if (!timId || !Array.isArray(playersRef.current)) return 0;
      return playersRef.current.filter((p) => p.tim === timId).length;
    };

    const terapkanSawah = (sw) => {
      if (!sw) return;
      if (Array.isArray(sw.petak)) setPetak(sw.petak);
      if (sw.timGiliran) setTimGiliran(sw.timGiliran);
      if (sw.kapten !== undefined) setKapten(sw.kapten);
      if (sw.musim) setMusim(sw.musim);
      if (sw.index !== undefined) setSelectedIndex(sw.index);
      if (Array.isArray(sw.tim)) setSkorTim(sw.tim);
      if (sw.fase === 'pilih') {
        setSoalMentah(null);
        setKunci(null);
        setDistribusi(null);
        setAlasan(null);
        setHasilTim(null);
        setFase('pilih');
      }
    };

    const tampilkanSoal = (d) => {
      if (d.serverNow) selisihJam.current = new Date(d.serverNow).getTime() - Date.now();
      setGalat('');
      setSoalMentah(soalDari(d));
      setKunci(null);
      setDistribusi(null);
      setAlasan(null);
      setHasilTim(null);
      setNomor(d.nomor);
      setTotal(d.total);
      setEndsAt(new Date(d.endsAt).getTime());
      setSudah(d.sudah ?? 0);
      setJumlahPemain(hitungAnggotaTim(d.timAktif?.timId));
      if (d.timAktif) setTimGiliran(d.timAktif);
      if (d.petak?.index !== undefined) setSelectedIndex(d.petak.index);
      setFase('soal');
    };

    const terapkanHasil = (d) => {
      setKunci({ kunci: d.kunci, pembahasan: d.pembahasan });
      setDistribusi(d.distribusi || null);
      setAlasan(d.alasan || null);
      setHasilTim(d.tim || null);
      setFase('reveal');
    };

    const onState = (st) => {
      if (!milikSesi(st)) return;
      setTotal(st.total ?? 0);
      if (st.sawah) terapkanSawah(st.sawah);

      if (st.status === 'siap') {
        if (sudahMulai.current) return;
        sudahMulai.current = true;
        s.emit('game:start', { sesiId: Number(sesiId) });
      } else if (st.status === 'selesai') {
        setFase('selesai');
      } else if (st.fase === 'pilih') {
        setFase('pilih');
      } else if (st.fase === 'soal') {
        tampilkanSoal(st);
      } else if (st.fase === 'reveal' && st.hasil) {
        setSoalMentah(soalDari(st));
        setNomor(st.nomor);
        terapkanHasil(st.hasil);
      }
    };

    const onSawah = (d) => {
      if (!milikSesi(d)) return;
      setGalat('');
      terapkanSawah(d);
    };

    const onShow = (d) => milikSesi(d) && tampilkanSoal(d);
    const onProgress = (d) => {
      if (!milikSesi(d)) return;
      setSudah(d.sudah);
      setJumlahPemain(d.total);
    };
    const onReveal = (d) => milikSesi(d) && terapkanHasil(d);
    const onEnd = (d) => {
      if (!milikSesi(d)) return;
      if (Array.isArray(d.skorAkhir)) setSkorTim(d.skorAkhir);
      setJuara(d.juara || null);
      setFase('selesai');
    };
    const onError = (e) => setGalat(e?.pesan || e?.message || 'Terjadi kesalahan di server.');
    const masuk = () => s.emit('room:host', { sesiId: Number(sesiId) });

    s.on('room:state', onState);
    s.on('sawah:update', onSawah);
    s.on('question:show', onShow);
    s.on('answer:count', onProgress);
    s.on('answer:result', onReveal);
    s.on('game:end', onEnd);
    s.on('error', onError);
    s.on('connect', masuk);
    if (s.connected) masuk();

    return () => {
      s.off('room:state', onState);
      s.off('sawah:update', onSawah);
      s.off('question:show', onShow);
      s.off('answer:count', onProgress);
      s.off('answer:result', onReveal);
      s.off('game:end', onEnd);
      s.off('error', onError);
      s.off('connect', masuk);
    };
  }, [sesiId]);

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

  const emitHost = (event, extra = {}) => {
    setGalat('');
    socketArena().emit(event, { sesiId: Number(sesiId), ...extra });
  };

  return {
    petak,
    timGiliran,
    kapten,
    musim,
    selectedIndex,
    skorTim,
    fase,
    soal,
    distribusi,
    alasan,
    hasilTim,
    nomor,
    total,
    sisa,
    sudahMenjawab: sudah,
    jumlahPemain,
    juara,
    galat,
    pilihPetak: (index) => fase === 'pilih' && emitHost('sawah:pick', { index }),
    buka: () => fase === 'soal' && emitHost('answer:reveal'),
    lanjut: () => fase === 'reveal' && emitHost('question:next'),
  };
}
