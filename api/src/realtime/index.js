// Socket.IO (docs/EVENTS.md): pairing smartboard, lobi sesi, kehadiran pemain, dan wasit game.
// Nama event mengikuti pedoman dosen (realtime/events.js).
import { Server } from 'socket.io';
import { satu } from '../config/db.js';
import { HttpError } from '../utils/http.js';
import { bacaToken } from '../utils/token.js';
import { ambilSesi, gabungkanSiswa, smartboardAktif } from '../services/sesi.service.js';
import { EVENT, EVENT_TAMBAHAN } from './events.js';
import { pemainKeluar, pemainMasuk } from './kehadiran.js';
import { kirimKe, setIo, siarkanPemain } from './io.js';
import {
  GalatGame,
  adaPermainan,
  berikutnya,
  buka,
  keadaanSesi,
  lanjutkanPermainan,
  mulai,
  pilihPetak,
  ruangHost,
  ruangPemain,
  ruangSesi,
  terimaJawaban,
} from './wasit.js';

// diekspor ulang untuk kode lama yang mengimpor dari sini
export { kirimKe, siarkanPemain };

const gagalSocket = (socket, code, pesan) => socket.emit(EVENT_TAMBAHAN.ERROR, { code, pesan });

/** Galat REST (HttpError) → kode galat socket. */
const KODE_HTTP = { 400: 'DATA_TIDAK_VALID', 401: 'TOKEN_TIDAK_VALID', 403: 'DITOLAK', 404: 'SESI_TIDAK_DITEMUKAN', 409: 'SESI_SELESAI' };

/** Bungkus handler async: GalatGame → event `error` ke pengirim, galat lain dicatat. */
const aman = (socket, fn) => async (payload) => {
  try {
    await fn(payload || {});
  } catch (err) {
    if (err instanceof GalatGame) gagalSocket(socket, err.code, err.message);
    else if (err instanceof HttpError) gagalSocket(socket, KODE_HTTP[err.status] || 'DATA_TIDAK_VALID', err.message);
    else {
      console.error(err);
      gagalSocket(socket, 'GALAT_SERVER', 'Terjadi kesalahan di server');
    }
  }
};

export function pasangRealtime(server) {
  const io = new Server(server, { cors: { origin: process.env.CORS_ORIGIN || '*' } });
  setIo(io);

  // Token opsional: tanpa token hanya boleh pairing:wait.
  io.use(async (socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) {
      socket.data.auth = null;
      return next();
    }
    const auth = bacaToken(token);
    if (!auth) return next(new Error('Token tidak valid atau kedaluwarsa'));
    if (auth.peran === 'smartboard') {
      try {
        await smartboardAktif(auth);
      } catch (err) {
        return next(new Error(err.message));
      }
    }
    socket.data.auth = auth;
    next();
  });

  io.on('connection', (socket) => {
    const auth = socket.data.auth;
    if (auth?.peran === 'guru') socket.join(`guru:${auth.guruId}`);
    if (auth?.peran === 'smartboard') socket.join(`smartboard:${auth.smartboardId}`);
    if (auth?.peran === 'siswa' || auth?.peran === 'pemain') socket.join(`siswa:${auth.siswaId}`);

    /** Sesi yang boleh dikendalikan socket ini: smartboard yang terhubung ke guru, atau guru sendiri (mode presentasi). */
    const sesiHost = async (sesiId) => {
      if (auth?.peran !== 'smartboard' && auth?.peran !== 'guru') {
        throw new GalatGame('BUKAN_HOST', 'Hanya smartboard atau guru yang bisa menjadi host');
      }
      if (auth.peran === 'smartboard') await smartboardAktif(auth);
      const sesi = await ambilSesi(Number(sesiId));
      if (!sesi || sesi.guru.id !== auth.guruId) throw new GalatGame('SESI_TIDAK_DITEMUKAN', 'Sesi tidak ditemukan');
      return sesi;
    };

    // 4.1 Smartboard menunggu guru memasukkan kode pairing
    socket.on('pairing:wait', async ({ pairingId } = {}) => {
      const row = pairingId && (await satu('SELECT * FROM pairing WHERE id = ?', [String(pairingId)]));
      const sisa = row ? new Date(row.expires_at).getTime() - Date.now() : 0;
      if (!row || row.smartboard_id || sisa <= 0) {
        socket.emit('pairing:expired', { pairingId });
        return;
      }
      socket.join(`pairing:${row.id}`);
      clearTimeout(socket.data.timerPairing);
      socket.data.timerPairing = setTimeout(async () => {
        const kini = await satu('SELECT smartboard_id FROM pairing WHERE id = ?', [row.id]);
        if (!kini?.smartboard_id) socket.emit('pairing:expired', { pairingId: row.id });
      }, sisa + 200);
    });

    /** Sesi host: dari payload, atau sesi terakhir yang dimasuki lewat room:host (question:next {} tanpa sesiId). */
    const sesiHostDari = (payload) => sesiHost(payload?.sesiId ?? socket.data.hostSesi);

    // Host (smartboard / layar guru) masuk room sesi. Tambahan DOLAN: pedoman dosen hanya menyebut
    // "smartboard masuk room sebagai host" tanpa nama event.
    socket.on(
      EVENT_TAMBAHAN.ROOM_HOST,
      aman(socket, async ({ sesiId }) => {
        const sesi = await sesiHost(sesiId);
        socket.join(ruangSesi(sesi.id));
        socket.join(ruangHost(sesi.id));
        socket.data.hostSesi = sesi.id;
        // server sempat mati saat game berjalan → lanjutkan dari soal yang belum dimainkan
        if (sesi.status === 'berjalan' && !adaPermainan(sesi.id)) await lanjutkanPermainan(sesi);
        socket.emit(EVENT_TAMBAHAN.ROOM_STATE, await keadaanSesi(await ambilSesi(sesi.id)));
        socket.emit(EVENT_TAMBAHAN.ROOM_PLAYERS, { sesiId: sesi.id, jumlah: sesi.pemain.length, pemain: sesi.pemain });
      }),
    );

    // room:join { kodeRoom, token, maskot? } — HP siswa masuk ke sesi (pedoman dosen).
    // token = token siswa dari /mobile/masuk (atau token sesi dari /mobile/sesi/gabung).
    // Kalau siswa belum terdaftar di sesi, server mendaftarkannya (sama dengan POST /mobile/sesi/gabung).
    socket.on(
      EVENT.ROOM_JOIN,
      aman(socket, async ({ kodeRoom, token, maskot } = {}) => {
        const akun = bacaToken(token || socket.handshake.auth?.token || '');
        if (!akun || !['siswa', 'pemain'].includes(akun.peran)) {
          throw new GalatGame('TOKEN_TIDAK_VALID', 'Masuk dulu di aplikasi, lalu kirim token siswa');
        }
        const siswaId = akun.siswaId;
        let sesi;
        let baru = false;
        if (akun.peran === 'pemain' && !kodeRoom) {
          sesi = await ambilSesi(akun.sesiId);
          if (!sesi || !sesi.pemain.some((p) => p.siswaId === siswaId)) {
            throw new GalatGame('BUKAN_PEMAIN', 'Gabung dulu dengan kode room');
          }
          if (sesi.status === 'selesai') throw new GalatGame('SESI_SELESAI', 'Sesi sudah selesai');
        } else {
          ({ sesi, baru } = await gabungkanSiswa({ siswaId, kode: kodeRoom, maskot }));
        }

        if (socket.data.pemain && socket.data.pemain.sesiId !== sesi.id) {
          throw new GalatGame('SUDAH_DI_SESI', 'HP ini sudah masuk sesi lain. Sambung ulang dulu.');
        }
        if (!socket.data.pemain) {
          socket.data.pemain = { siswaId, sesiId: sesi.id };
          pemainMasuk(sesi.id, siswaId);
        }
        socket.join(`siswa:${siswaId}`);
        socket.join(ruangSesi(sesi.id));
        socket.join(ruangPemain(sesi.id));
        socket.emit(EVENT_TAMBAHAN.ROOM_STATE, await keadaanSesi(sesi, siswaId));
        await siarkanPemain(sesi.id, sesi.guru.id, baru ? siswaId : null);
      }),
    );

    // Kendali host (pedoman dosen: game:start, answer:reveal, question:next)
    socket.on(
      EVENT.GAME_START,
      aman(socket, async (p) => mulai(await sesiHostDari(p))),
    );
    socket.on(
      EVENT.ANSWER_REVEAL,
      aman(socket, async (p) => buka((await sesiHostDari(p)).id, 'host')),
    );
    socket.on(
      EVENT.QUESTION_NEXT,
      aman(socket, async (p) => berikutnya((await sesiHostDari(p)).id)),
    );

    // sawah:pick { baris, kolom } — kapten tim dari HP; host juga boleh (cadangan)
    socket.on(
      EVENT.SAWAH_PICK,
      aman(socket, async (p) => {
        if (socket.data.pemain) {
          return pilihPetak(socket.data.pemain.sesiId, p, { siswaId: socket.data.pemain.siswaId });
        }
        return pilihPetak((await sesiHostDari(p)).id, p);
      }),
    );

    // answer:submit { soalId, opsi, waktuMs, taruhan? } — dijawab answer:ack
    socket.on(
      EVENT.ANSWER_SUBMIT,
      aman(socket, async (payload) => {
        const pemain = socket.data.pemain;
        if (!pemain) throw new GalatGame('BELUM_MASUK_ROOM', 'Masuk ke sesi dulu (room:join)');
        socket.emit(EVENT_TAMBAHAN.ANSWER_ACK, await terimaJawaban(pemain.sesiId, pemain.siswaId, payload));
      }),
    );

    socket.on('disconnect', async () => {
      clearTimeout(socket.data.timerPairing);
      const sesiId = socket.data.pemain?.sesiId;
      if (sesiId && pemainKeluar(sesiId, socket.data.pemain.siswaId)) {
        const row = await satu('SELECT guru_id FROM sesi WHERE id = ?', [sesiId]);
        await siarkanPemain(sesiId, row?.guru_id);
      }
    });
  });

  return io;
}
