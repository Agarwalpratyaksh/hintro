import { Request, Response } from 'express';
import List from '../models/List';
import Task from '../models/Task';
import Board from '../models/Board';
import { AuthRequest } from '../middleware/authMiddleware';

// @desc    Get lists for a board
// @route   GET /api/lists/:boardId
// @access  Private
export const getLists = async (req: Request, res: Response) => {
  try {
    const lists = await List.find({ boardId: req.params.boardId }).sort('position');
    res.json(lists);
  } catch (err) {
    console.error((err as Error).message);
    res.status(500).send('Server Error');
  }
};

// @desc    Create a list
// @route   POST /api/lists
// @access  Private
export const createList = async (req: Request, res: Response) => {
  const { title, boardId, position } = req.body;
  const authReq = req as AuthRequest;

  try {
    // Check if board exists and user is authorized
    const board = await Board.findById(boardId);
    if (!board) {
      return res.status(404).json({ msg: 'Board not found' });
    }

    // Check if user is owner or member
    // Simplified: For now logic check in frontend usually, but here secure it
    if (
        board.owner.toString() !== authReq.user.id &&
        !board.members.some((member: any) => member._id.toString() === authReq.user.id)
      ) {
        return res.status(401).json({ msg: 'Not authorized' });
      }

    const newList = new List({
      title,
      boardId,
      position: position || 0,
    });

    const list = await newList.save();

    const io = req.app.get('io');
    io.to(boardId).emit('board_updated', { action: 'create_list', list });

    res.json(list);
  } catch (err) {
    console.error((err as Error).message);
    res.status(500).send('Server Error');
  }
};

// @desc    Update a list
// @route   PUT /api/lists/:id
// @access  Private
export const updateList = async (req: Request, res: Response) => {
  const { title, position } = req.body;

  try {
    let list = await List.findById(req.params.id);
    if (!list) {
      return res.status(404).json({ msg: 'List not found' });
    }

    // Update fields
    if (title) list.title = title;
    if (position !== undefined) list.position = position;

    await list.save();

    const io = req.app.get('io');
    io.to(list.boardId.toString()).emit('board_updated', { action: 'update_list', list });

    res.json(list);
  } catch (err) {
    console.error((err as Error).message);
    res.status(500).send('Server Error');
  }
};

// @desc    Delete a list
// @route   DELETE /api/lists/:id
// @access  Private
export const deleteList = async (req: Request, res: Response) => {
  try {
    const list = await List.findById(req.params.id);
    if (!list) {
      return res.status(404).json({ msg: 'List not found' });
    }

    // Ideally check permissions (if user belongs to board of this list)
    // Cascade: delete all tasks associated with this list
    await Task.deleteMany({ listId: list._id });
    await list.deleteOne();

    const io = req.app.get('io');
    io.to(list.boardId.toString()).emit('board_updated', { action: 'delete_list', listId: req.params.id });

    res.json({ msg: 'List removed' });
  } catch (err) {
    console.error((err as Error).message);
    res.status(500).send('Server Error');
  }
};
