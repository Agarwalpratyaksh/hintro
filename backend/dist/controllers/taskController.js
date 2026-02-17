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
exports.deleteTask = exports.updateTask = exports.createTask = exports.getTasks = void 0;
const Task_1 = __importDefault(require("../models/Task"));
const Board_1 = __importDefault(require("../models/Board"));
// @desc    Get tasks for a board (or list)
// @route   GET /api/tasks?boardId=...
// @access  Private
const getTasks = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { boardId, listId } = req.query;
    try {
        const filter = {};
        if (boardId)
            filter.boardId = boardId;
        if (listId)
            filter.listId = listId;
        const tasks = yield Task_1.default.find(filter).sort('position');
        res.json(tasks);
    }
    catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});
exports.getTasks = getTasks;
// @desc    Create a task
// @route   POST /api/tasks
// @access  Private
const createTask = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const authReq = req;
    const { title, description, listId, boardId, assignees, priority, dueDate, position } = req.body;
    try {
        // Validate board ownership/membership
        const board = yield Board_1.default.findById(boardId);
        if (!board) {
            return res.status(404).json({ msg: 'Board not found' });
        }
        if (board.owner.toString() !== authReq.user.id &&
            !board.members.some((member) => member._id.toString() === authReq.user.id)) {
            return res.status(401).json({ msg: 'Not authorized' });
        }
        const newTask = new Task_1.default({
            title,
            description,
            listId,
            boardId, // Denormalized
            assignees,
            priority,
            dueDate,
            position: position || 0,
        });
        const task = yield newTask.save();
        const io = req.app.get('io');
        io.to(boardId).emit('board_updated', { action: 'create_task', task });
        res.json(task);
    }
    catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});
exports.createTask = createTask;
// @desc    Update a task (move, edit)
// @route   PUT /api/tasks/:id
// @access  Private
const updateTask = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { title, description, listId, assignees, priority, dueDate, position } = req.body;
    try {
        let task = yield Task_1.default.findById(req.params.id);
        if (!task) {
            return res.status(404).json({ msg: 'Task not found' });
        }
        // Update fields
        if (title)
            task.title = title;
        if (description !== undefined)
            task.description = description;
        if (listId)
            task.listId = listId;
        if (assignees)
            task.assignees = assignees;
        if (priority)
            task.priority = priority;
        if (dueDate)
            task.dueDate = dueDate;
        if (position !== undefined)
            task.position = position;
        yield task.save();
        const io = req.app.get('io');
        io.to(task.boardId.toString()).emit('board_updated', { action: 'update_task', task });
        // Note: detailed 'task_moved' event can be added here if specific optimization needed
        res.json(task);
    }
    catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});
exports.updateTask = updateTask;
// @desc    Delete a task
// @route   DELETE /api/tasks/:id
// @access  Private
const deleteTask = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const task = yield Task_1.default.findById(req.params.id);
        if (!task) {
            return res.status(404).json({ msg: 'Task not found' });
        }
        yield task.deleteOne();
        const io = req.app.get('io');
        io.to(task.boardId.toString()).emit('board_updated', { action: 'delete_task', taskId: req.params.id });
        res.json({ msg: 'Task removed' });
    }
    catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});
exports.deleteTask = deleteTask;
