let io = null;

function initSocket(server) {
  const socketio = require('socket.io');
  io = socketio(server, { cors: { origin: '*' } });
  io.on('connection', (socket) => {
    const userId = socket.handshake.query.userId;
    if(userId) socket.join(userId);
    socket.on('disconnect', () => {});
  });
  return io;
}

function getIo() {
  return io;
}

module.exports = { initSocket, getIo };
