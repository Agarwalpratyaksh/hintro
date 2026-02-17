"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const taskSchema = new mongoose_1.default.Schema({
    title: {
        type: String,
        required: true,
    },
    description: {
        type: String,
    },
    listId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: 'List',
        required: true,
    },
    boardId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: 'Board',
        required: true,
    },
    assignees: [
        {
            type: mongoose_1.default.Schema.Types.ObjectId,
            ref: 'User',
        },
    ],
    priority: {
        type: String,
        enum: ['Low', 'Medium', 'High'],
        default: 'Medium',
    },
    dueDate: {
        type: Date,
    },
    position: {
        type: Number,
        required: true,
        default: 0,
    },
}, {
    timestamps: true,
});
const Task = mongoose_1.default.model('Task', taskSchema);
exports.default = Task;
