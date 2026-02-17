import express, { Request, Response } from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import connectDB from './config/db';

dotenv.config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*', // Allow all origins for now
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
  },
});

// Middleware
app.use(cors());
app.use(express.json());

// Connect Database
connectDB();

// Basic Route
app.get('/', (req: Request, res: Response) => {
  res.send('API is running...');
});

// Define Routes
app.use('/api/auth', require('./routes/authRoutes').default);
app.use('/api/boards', require('./routes/boardRoutes').default);
app.use('/api/lists', require('./routes/listRoutes').default);
app.use('/api/tasks', require('./routes/taskRoutes').default);

// Socket.io
require('./sockets/socketManager').default(io);
app.set('io', io);

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
