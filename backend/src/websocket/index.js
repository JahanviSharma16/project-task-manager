const { verifyToken } = require('../utils/auth');
const { getSubscriber } = require('../db/redis');

function setupWebSocket(io) {
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Authentication required'));

    try {
      socket.user = verifyToken(token);
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const subscribedProjects = new Set();

    socket.on('join:project', (projectId) => {
      if (typeof projectId === 'string') {
        socket.join(`project:${projectId}`);
        subscribedProjects.add(projectId);
      }
    });

    socket.on('leave:project', (projectId) => {
      socket.leave(`project:${projectId}`);
      subscribedProjects.delete(projectId);
    });

    socket.on('disconnect', () => {
      subscribedProjects.clear();
    });
  });

  const subscriber = getSubscriber();
  if (subscriber) {
    subscriber.psubscribe('project:*');
    subscriber.on('pmessage', (_pattern, channel, message) => {
      try {
        const payload = JSON.parse(message);
        io.to(channel).emit('task:event', payload);
      } catch (err) {
        console.error('WebSocket message parse error:', err);
      }
    });
  }
}

module.exports = { setupWebSocket };
