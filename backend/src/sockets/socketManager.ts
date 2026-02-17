import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';

interface AuthSocket extends Socket {
  user?: any;
}

const socketManager = (io: Server) => {
  io.use((socket: AuthSocket, next) => {
    const token = socket.handshake.auth.token;

    if (!token) {
      return next(new Error('Authentication error'));
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret');
      socket.user = decoded;
      next();
    } catch (err) {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket: AuthSocket) => {
    console.log('User connected:', socket.user?.user?.id || socket.id);

    socket.on('join_board', (boardId: string) => {
      socket.join(boardId);
      console.log(`User ${socket.user?.user?.id} joined board ${boardId}`);
    });

    socket.on('leave_board', (boardId: string) => {
      socket.leave(boardId);
      console.log(`User ${socket.user?.user?.id} left board ${boardId}`);
    });

    socket.on('disconnect', () => {
      console.log('User disconnected');
    });
  });
};

export default socketManager;
