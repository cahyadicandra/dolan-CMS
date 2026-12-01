// Pemilik: Cahya. Event realtime sesi game (join kelas, soal berikutnya, jawaban, leaderboard).
module.exports = function registerSockets(io) {
  io.on('connection', (socket) => {
    // contoh: socket.on('session:join', ...)
  });
};
