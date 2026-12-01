// Pemilik: Cahya. Koneksi socket.io bersama untuk sesi game realtime.
import { io } from 'socket.io-client';

const socket = io({ autoConnect: false });

export default socket;
