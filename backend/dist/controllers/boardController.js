"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.inviteMember = exports.deleteBoard = exports.createBoard = exports.getBoardById = exports.getBoards = void 0;
const Board_1 = __importDefault(require("../models/Board"));
const User_1 = __importDefault(require("../models/User"));
// @desc    Get all boards for the logged-in user
// @route   GET /api/boards
// @access  Private
const getBoards = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const authReq = req;
    try {
        const boards = yield Board_1.default.find({
            $or: [{ owner: authReq.user.id }, { members: authReq.user.id }],
        }).sort({ createdAt: -1 });
        res.json(boards);
    }
    catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});
exports.getBoards = getBoards;
// @desc    Get single board by ID
// @route   GET /api/boards/:id
// @access  Private
const getBoardById = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const authReq = req;
    try {
        const board = yield Board_1.default.findById(req.params.id).populate('members', '-passwordHash');
        if (!board) {
            return res.status(404).json({ msg: 'Board not found' });
        }
        // Check if user is owner or member
        if (board.owner.toString() !== authReq.user.id &&
            !board.members.some((member) => member._id.toString() === authReq.user.id)) {
            return res.status(401).json({ msg: 'Not authorized' });
        }
        res.json(board);
    }
    catch (err) {
        console.error(err.message);
        if (err.kind === 'ObjectId') {
            return res.status(404).json({ msg: 'Board not found' });
        }
        res.status(500).send('Server Error');
    }
});
exports.getBoardById = getBoardById;
// @desc    Create a new board
// @route   POST /api/boards
// @access  Private
const createBoard = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const authReq = req;
    const { title } = req.body;
    try {
        const newBoard = new Board_1.default({
            title,
            owner: authReq.user.id,
            members: [],
        });
        const board = yield newBoard.save();
        res.json(board);
    }
    catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});
exports.createBoard = createBoard;
// @desc    Delete a board
// @route   DELETE /api/boards/:id
// @access  Private
const deleteBoard = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const authReq = req;
    try {
        const board = yield Board_1.default.findById(req.params.id);
        if (!board) {
            return res.status(404).json({ msg: 'Board not found' });
        }
        // Check user
        if (board.owner.toString() !== authReq.user.id) {
            return res.status(401).json({ msg: 'User not authorized' });
        }
        yield board.deleteOne();
        res.json({ msg: 'Board removed' });
    }
    catch (err) {
        console.error(err.message);
        if (err.kind === 'ObjectId') {
            return res.status(404).json({ msg: 'Board not found' });
        }
        res.status(500).send('Server Error');
    }
});
exports.deleteBoard = deleteBoard;
// @desc    Invite a user to the board
// @route   POST /api/boards/:id/invite
// @access  Private
const inviteMember = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const authReq = req;
    const { email } = req.body;
    try {
        const board = yield Board_1.default.findById(req.params.id);
        if (!board) {
            return res.status(404).json({ msg: 'Board not found' });
        }
        // Check if requester is owner or member
        if (board.owner.toString() !== authReq.user.id &&
            !board.members.some((member) => member._id.toString() === authReq.user.id)) {
            return res.status(401).json({ msg: 'Not authorized' });
        }
        const user = yield User_1.default.findOne({ email });
        if (!user) {
            return res.status(404).json({ msg: 'User not found' });
        }
        // Check if already member
        if (board.members.some((memberId) => memberId.toString() === user.id) || board.owner.toString() === user.id) {
            return res.status(400).json({ msg: 'User already a member' });
        }
        board.members.push(user._id);
        yield board.save();
        res.json(board);
    }
    catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});
exports.inviteMember = inviteMember;
