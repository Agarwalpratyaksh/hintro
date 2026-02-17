"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const socketManager = (io) => {
    io.use((socket, next) => {
        const token = socket.handshake.auth.token;
        if (!token) {
            return next(new Error('Authentication error'));
        }
        try {
            const decoded = jsonwebtoken_1.default.verify(token, process.env.JWT_SECRET || 'secret');
            socket.user = decoded;
            next();
        }
        catch (err) {
            next(new Error('Authentication error'));
        }
    });
    io.on('connection', (socket) => {
        var _a, _b;
        console.log('User connected:', ((_b = (_a = socket.user) === null || _a === void 0 ? void 0 : _a.user) === null || _b === void 0 ? void 0 : _b.id) || socket.id);
        socket.on('join_board', (boardId) => {
            var _a, _b;
            socket.join(boardId);
            console.log(`User ${(_b = (_a = socket.user) === null || _a === void 0 ? void 0 : _a.user) === null || _b === void 0 ? void 0 : _b.id} joined board ${boardId}`);
        });
        socket.on('leave_board', (boardId) => {
            var _a, _b;
            socket.leave(boardId);
            console.log(`User ${(_b = (_a = socket.user) === null || _a === void 0 ? void 0 : _a.user) === null || _b === void 0 ? void 0 : _b.id} left board ${boardId}`);
        });
        socket.on('disconnect', () => {
            console.log('User disconnected');
        });
    });
};
exports.default = socketManager;
