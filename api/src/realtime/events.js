// Daftar nama event Socket.io (pedoman dosen §8, rincian di docs/EVENTS.md).
// Bagian pertama = event dari dokumentasi dosen, dipakai apa adanya.
// Bagian kedua = tambahan DOLAN untuk hal yang tidak ada di pedoman (pairing, host masuk room, konek ulang).

/** Event sesuai pedoman dosen. */
export const EVENT = {
  ROOM_JOIN: 'room:join', // HP → server { kodeRoom, token }
  ROOM_PLAYER_JOINED: 'room:player-joined', // server → smartboard { nama, tim }
  GAME_START: 'game:start', // smartboard → server { sesiId }
  QUESTION_SHOW: 'question:show', // server → semua { nomor, teks, opsi, durasiDetik } (tanpa kunci)
  ANSWER_SUBMIT: 'answer:submit', // HP → server { soalId, opsi, waktuMs }
  ANSWER_COUNT: 'answer:count', // server → smartboard { sudah, total }
  ANSWER_REVEAL: 'answer:reveal', // smartboard → server { soalId }
  ANSWER_RESULT: 'answer:result', // server → HP { benar, poin, kunci, pembahasan }
  LEADERBOARD_UPDATE: 'leaderboard:update', // server → semua [{ nama, poin }]
  SAWAH_PICK: 'sawah:pick', // HP kapten → server { baris, kolom }
  SAWAH_UPDATE: 'sawah:update', // server → semua { petak, timGiliran }
  QUESTION_NEXT: 'question:next', // smartboard → server {}
  GAME_END: 'game:end', // server → semua { juara, skorAkhir }
};

/** Tambahan DOLAN (tidak ada padanannya di pedoman dosen). */
export const EVENT_TAMBAHAN = {
  ROOM_HOST: 'room:host', // smartboard/guru → server { sesiId }: masuk room sebagai host
  ROOM_STATE: 'room:state', // server → pengirim: keadaan terkini (masuk / konek ulang)
  ROOM_PLAYERS: 'room:players', // server → room & guru: daftar pemain lengkap (gabung, putus, kembali)
  ANSWER_ACK: 'answer:ack', // server → HP: jawaban diterima / ditolak
  ERROR: 'error', // server → pengirim { code, pesan }
  PAIRING_WAIT: 'pairing:wait',
  PAIRING_PAIRED: 'pairing:paired',
  PAIRING_EXPIRED: 'pairing:expired',
  SMARTBOARD_PUTUS: 'smartboard:putus',
  SESI_TAMPIL: 'sesi:tampil',
  SESI_DIUBAH: 'sesi:diubah',
  SESI_DIHAPUS: 'sesi:dihapus',
};
