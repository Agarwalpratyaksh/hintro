"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const listSchema = new mongoose_1.default.Schema({
    title: {
        type: String,
        required: true,
    },
    boardId: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: 'Board',
        required: true,
    },
    position: {
        type: Number,
        required: true,
        default: 0,
    },
}, {
    timestamps: true,
});
const List = mongoose_1.default.model('List', listSchema);
exports.default = List;
