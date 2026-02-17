"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const http_1 = __importDefault(require("http"));
const socket_io_1 = require("socket.io");
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const db_1 = __importDefault(require("./config/db"));
dotenv_1.default.config();
const app = (0, express_1.default)();
const server = http_1.default.createServer(app);
const io = new socket_io_1.Server(server, {
    cors: {
        origin: '*', // Allow all origins for now
        methods: ['GET', 'POST', 'PUT', 'DELETE'],
    },
});
// Middleware
app.use((0, cors_1.default)());
app.use(express_1.default.json());
// Connect Database
(0, db_1.default)();
// Basic Route
app.get('/', (req, res) => {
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
