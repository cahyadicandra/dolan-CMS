require('dotenv').config();
const http = require('http');
const { Server } = require('socket.io');
const app = require('./app');
const registerSockets = require('./sockets');

const PORT = process.env.PORT || 5000;

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });
registerSockets(io);

server.listen(PORT, () => {
  console.log(`ASALink Arena API berjalan di http://localhost:${PORT}`);
});
