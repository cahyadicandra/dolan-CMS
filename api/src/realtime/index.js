import { EVENTS } from './events.js';

export default function registerRealtime(io) {
  io.on('connection', (socket) => {
    socket.on(EVENTS.ROOM_JOIN, ({ kodeRoom } = {}) => {
      if (kodeRoom) socket.join(`room:${kodeRoom}`);
    });

    socket.on(EVENTS.GAME_START, ({ sesiId } = {}) => {
      // TODO: implementasi dari starter kit dosen
      socket.emit('info', { pesan: `game:start diterima untuk sesi ${sesiId}` });
    });
  });
}
