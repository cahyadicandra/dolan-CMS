// Pembuat: Audy. Hook layar host untuk Rebut Sawah (Territory Grid) mode server via socket.
// Alur per giliran (docs/EVENTS.md §3):
//   game:start -> sawah:update (fase 'pilih') -> kapten/host sawah:pick -> question:show (fase 'soal')
//   -> answer:count -> answer:result + leaderboard:update + sawah:update (fase 'reveal')
//   -> question:next -> sawah:update (fase 'pilih') / game:end (fase 'selesai')
import { useEffect, useMemo, useRef, useState } from 'react';
import { socketArena } from '../../services/smartboard/smartboardApi';
import { toViewQuestion } from '../../services/smartboard/smartboardService';

const keBaris = (p) => ({
  id: p.id,
  name: p.nama,
  maskot: p.maskot,
  score: p.poin ?? 0,
  correct: p.benar ?? 0,
});

const soalDari = (d) => ({
  id: d.soalId,
  teks: d.teks,
  opsi: d.opsi,
  tipeSoal: d.tipeSoal,
  levelBloom: d.levelBloom,
});

export function useSawahServer({ sesiId, players = [] }) {
  const [sawah, setSawah] = useState(null);
  const [fase, setFase] = useState('menunggu');
  const [soalMentah, setSoalMentah] = useState(null);
  const [kunci, setKunci] = useState(null);
  const [nomor, setNomor] = useState(0);
  const [total, setTotal] = useState(0);
  const [endsAt, setEndsAt] = useState(null);
  const [sisa, setSisa] = useState(0);
  const [sudah, setSudah] = useState(0);
  const [jumlahAnggotaServer, setJumlahAnggotaServer] = useState(0);
  const [hasilRonde, setHasilRonde] = useState(null);
  const [timSkor, setTimSkor] = useState([]);
  const [pemainPeringkat, setPemainPeringkat] = useState(() =>
    players.map((p) => ({ id: p.siswaId, name: p.nama, maskot: p.maskot, score: 0, correct: 0 }))
  );
  const [juara, setJuara] = useState(null);
  const [galat, setGalat] = useState('');
  const [daftarPemain, setDaftarPemain] = useState(players);

  const selisihJam = useRef(0);
  const sudahMulai = useRef(false);

  useEffect(() => {
    if (players.length > 0) setDaftarPemain(players);
  }, [players]);

  useEffect(() => {
    const s = socketArena();
    const milikSesi = (d) => String(d?.sesiId) === String(sesiId);
    const milikSesiDaftar = (daftar) => Array.isArray(daftar) && daftar.length > 0 && milikSesi(daftar[0]);

    const tampilkanSoal = (d) => {
      if (d.serverNow) selisihJam.current = new Date(d.serverNow).getTime() - Date.now();
      setSoalMentah(soalDari(d));
      setKunci(null);
      setNomor(d.nomor);
      setTotal(d.total);
      setEndsAt(d.endsAt ? new Date(d.endsAt).getTime() : null);
      setSudah(d.sudah ?? 0);
      setJumlahAnggotaServer(0);
      setHasilRonde(null);
      setGalat('');
      setFase('soal');
    };

    const terapkanHasil = (hasil, lb) => {
      setKunci({ kunci: hasil.kunci, pembahasan: hasil.pembahasan });
      setHasilRonde(hasil);
      if (Array.isArray(lb)) setPemainPeringkat(lb.map(keBaris));
      setGalat('');
      setFase('reveal');
    };

    const terapkanSawah = (d) => {
      if (!d) return;
      setSawah(d);
      if (Array.isArray(d.tim)) setTimSkor(d.tim);
    };

    const onState = (st) => {
      if (!milikSesi(st)) return;
      if (st.total) setTotal(st.total);
      if (Array.isArray(st.peringkat) && st.peringkat.length > 0) {
        setPemainPeringkat(st.peringkat.map(keBaris));
      }
      if (st.sawah) terapkanSawah(st.sawah);

      if (st.status === 'siap') {
        if (sudahMulai.current) return;
        sudahMulai.current = true;
        s.emit('game:start', { sesiId: Number(sesiId) });
      } else if (st.status === 'selesai') {
        const top = st.sawah?.tim?.[0];
        setJuara(top && top.poin > 0 ? { nama: top.nama, poin: top.poin } : null);
        setFase('selesai');
      } else if (st.fase === 'pilih') {
        setSoalMentah(null);
        setKunci(null);
        setHasilRonde(null);
        setEndsAt(null);
        setSudah(0);
        setJumlahAnggotaServer(0);
        setFase('pilih');
      } else if (st.fase === 'soal') {
        tampilkanSoal(st);
      } else if (st.fase === 'reveal' && st.hasil) {
        setSoalMentah(soalDari(st));
        setNomor(st.nomor);
        terapkanHasil(st.hasil, st.leaderboard || st.peringkat);
      }
    };

    const onSawah = (d) => {
      if (!milikSesi(d)) return;
      terapkanSawah(d);
      setGalat('');
      if (d.fase === 'pilih') {
        setSoalMentah(null);
        setKunci(null);
        setHasilRonde(null);
        setEndsAt(null);
        setSudah(0);
        setJumlahAnggotaServer(0);
        setFase('pilih');
      } else if (d.fase === 'reveal') {
        setFase('reveal');
      }
    };

    const onShow = (d) => {
      if (milikSesi(d)) tampilkanSoal(d);
    };

    const onCount = (d) => {
      if (!milikSesi(d)) return;
      setSudah(d.sudah ?? 0);
      setJumlahAnggotaServer(d.total ?? 0);
    };

    const onResult = (d) => {
      if (milikSesi(d)) terapkanHasil(d);
    };

    const onLeaderboard = (d) => {
      if (milikSesiDaftar(d)) setPemainPeringkat(d.map(keBaris));
    };

    const onEnd = (d) => {
      if (!milikSesi(d)) return;
      setJuara(d.juara ?? null);
      if (Array.isArray(d.skorAkhir)) setTimSkor(d.skorAkhir);
      if (Array.isArray(d.pemain)) setPemainPeringkat(d.pemain.map(keBaris));
      setGalat('');
      setFase('selesai');
    };

    const onPlayers = (d) => {
      if (milikSesi(d) && Array.isArray(d.pemain)) setDaftarPemain(d.pemain);
    };

    const onError = (e) => {
      setGalat(e?.pesan || e?.message || 'Terjadi kesalahan di server.');
    };

    const masuk = () => s.emit('room:host', { sesiId: Number(sesiId) });

    s.on('room:state', onState);
    s.on('sawah:update', onSawah);
    s.on('question:show', onShow);
    s.on('answer:count', onCount);
    s.on('answer:result', onResult);
    s.on('leaderboard:update', onLeaderboard);
    s.on('game:end', onEnd);
    s.on('room:players', onPlayers);
    s.on('error', onError);
    s.on('connect', masuk);
    if (s.connected) masuk();

    return () => {
      s.off('room:state', onState);
      s.off('sawah:update', onSawah);
      s.off('question:show', onShow);
      s.off('answer:count', onCount);
      s.off('answer:result', onResult);
      s.off('leaderboard:update', onLeaderboard);
      s.off('game:end', onEnd);
      s.off('room:players', onPlayers);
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

  const timGiliranId = sawah?.timGiliran?.timId;
  const anggotaDariPlayers = useMemo(
    () => (timGiliranId ? daftarPemain.filter((p) => p.tim === timGiliranId).length : 0),
    [daftarPemain, timGiliranId]
  );
  const jumlahAnggota = jumlahAnggotaServer || anggotaDariPlayers;

  const kirim = (event, payload = {}) => socketArena().emit(event, { sesiId: Number(sesiId), ...payload });

  return {
    sawah,
    fase,
    soal,
    nomor,
    total,
    sisa,
    sudahMenjawab: sudah,
    jumlahAnggota,
    hasilRonde,
    timSkor,
    pemainPeringkat,
    juara,
    galat,
    clearGalat: () => setGalat(''),
    pilihPetak: (baris, kolom) => {
      if (fase !== 'pilih') return;
      kirim('sawah:pick', { baris, kolom, index: baris * 5 + kolom });
    },
    buka: () => {
      if (fase !== 'soal') return;
      kirim('answer:reveal', soalMentah?.id ? { soalId: soalMentah.id } : {});
    },
    lanjut: () => {
      if (fase !== 'reveal') return;
      kirim('question:next');
    },
  };
}
