import express from 'express';
import { getLists, createList, updateList, deleteList } from '../controllers/listController';
import auth from '../middleware/authMiddleware';

const router = express.Router();

router.get('/:boardId', auth, getLists);
router.post('/', auth, createList);
router.put('/:id', auth, updateList);
router.delete('/:id', auth, deleteList);

export default router;
