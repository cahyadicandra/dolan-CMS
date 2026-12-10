// Pegangan Socket.IO bersama, supaya controller & wasit bisa mengirim event tanpa import melingkar.
import { daftarPemain } from '../services/sesi.service.js';
import { EVENT, EVENT_TAMBAHAN } from './events.js';

let io = null;

export function setIo(server) {
  io = server;
}

/**
 * Kirim event ke satu room. Aman dipanggil sebelum socket siap.
 * Room: `guru:<id>`, `smartboard:<id>`, `siswa:<id>`, `pairing:<id>`,
 * `sesi:<id>` (semua di sesi), `host:<id>` (layar host), `pemain:<id>` (HP pemain).
 */
export function kirimKe(room, event, payload) {
  io?.to(room).emit(event, payload);
}

/**
 * Daftar pemain terbaru ke lobi (room sesi) dan dashboard guru: `room:players`.
 * Kalau ada pemain baru (`siswaBaruId`), juga `room:player-joined { nama, tim }` sesuai pedoman dosen.
 */
export async function siarkanPemain(sesiId, guruId, siswaBaruId = null) {
  const pemain = (await daftarPemain(sesiId)).map(({ skor, ...p }) => p);
  const kirimDua = (event, payload) => {
    kirimKe(`sesi:${sesiId}`, event, payload);
    if (guruId) kirimKe(`guru:${guruId}`, event, payload);
  };
  const baru = siswaBaruId && pemain.find((p) => p.siswaId === siswaBaruId);
  if (baru) {
    kirimDua(EVENT.ROOM_PLAYER_JOINED, {
      nama: baru.nama,
      tim: baru.tim,
      sesiId,
      siswaId: baru.siswaId,
      maskot: baru.maskot,
      tamu: baru.tamu,
      jumlah: pemain.length,
    });
  }
  kirimDua(EVENT_TAMBAHAN.ROOM_PLAYERS, { sesiId, jumlah: pemain.length, pemain });
}
