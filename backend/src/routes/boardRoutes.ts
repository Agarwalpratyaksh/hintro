import express from 'express';
import { getBoards, createBoard, getBoardById, deleteBoard, inviteMember } from '../controllers/boardController';
import auth from '../middleware/authMiddleware';

const router = express.Router();

router.get('/', auth, getBoards);
router.post('/', auth, createBoard);
router.get('/:id', auth, getBoardById);
router.delete('/:id', auth, deleteBoard);
router.post('/:id/invite', auth, inviteMember);

export default router;
