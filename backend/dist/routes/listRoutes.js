"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const listController_1 = require("../controllers/listController");
const authMiddleware_1 = __importDefault(require("../middleware/authMiddleware"));
const router = express_1.default.Router();
router.get('/:boardId', authMiddleware_1.default, listController_1.getLists);
router.post('/', authMiddleware_1.default, listController_1.createList);
router.put('/:id', authMiddleware_1.default, listController_1.updateList);
router.delete('/:id', authMiddleware_1.default, listController_1.deleteList);
exports.default = router;
