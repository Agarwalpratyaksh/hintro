"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const boardController_1 = require("../controllers/boardController");
const authMiddleware_1 = __importDefault(require("../middleware/authMiddleware"));
const router = express_1.default.Router();
router.get('/', authMiddleware_1.default, boardController_1.getBoards);
router.post('/', authMiddleware_1.default, boardController_1.createBoard);
router.get('/:id', authMiddleware_1.default, boardController_1.getBoardById);
router.delete('/:id', authMiddleware_1.default, boardController_1.deleteBoard);
router.post('/:id/invite', authMiddleware_1.default, boardController_1.inviteMember);
exports.default = router;
