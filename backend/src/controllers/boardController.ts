import { Request, Response } from 'express';
import Board from '../models/Board';
import List from '../models/List';
import Task from '../models/Task';
import User from '../models/User';
import { AuthRequest } from '../middleware/authMiddleware';

// @desc    Get all boards for the logged-in user
// @route   GET /api/boards
// @access  Private
export const getBoards = async (req: Request, res: Response) => {
  const authReq = req as AuthRequest;
  try {
    const boards = await Board.find({
      $or: [{ owner: authReq.user.id }, { members: authReq.user.id }],
    }).sort({ createdAt: -1 });
    res.json(boards);
  } catch (err) {
    console.error((err as Error).message);
    res.status(500).send('Server Error');
  }
};

// @desc    Get single board by ID (populate lists and tasks)
// @route   GET /api/boards/:id
// @access  Private
export const getBoardById = async (req: Request, res: Response) => {
  const authReq = req as AuthRequest;
  try {
    const board = await Board.findById(req.params.id).populate('members', '-passwordHash');

    if (!board) {
      return res.status(404).json({ msg: 'Board not found' });
    }

    // Check if user is owner or member
    if (
      board.owner.toString() !== authReq.user.id &&
      !board.members.some((member: any) => member._id.toString() === authReq.user.id)
    ) {
      return res.status(401).json({ msg: 'Not authorized' });
    }

    // Fetch lists for this board
    const lists = await List.find({ boardId: board._id }).sort('position');

    // Fetch all tasks for this board
    const tasks = await Task.find({ boardId: board._id }).sort('position');

    // Nest tasks inside their respective lists
    const listsWithCards = lists.map((list) => ({
      ...list.toObject(),
      cards: tasks.filter((task) => task.listId.toString() === list._id.toString()),
    }));

    const boardObj = board.toObject();
    res.json({ ...boardObj, lists: listsWithCards });
  } catch (err) {
    console.error((err as Error).message);
    if ((err as any).kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Board not found' });
    }
    res.status(500).send('Server Error');
  }
};

// @desc    Create a new board
// @route   POST /api/boards
// @access  Private
export const createBoard = async (req: Request, res: Response) => {
  const authReq = req as AuthRequest;
  const { title } = req.body;

  try {
    const newBoard = new Board({
      title,
      owner: authReq.user.id,
      members: [],
    });

    const board = await newBoard.save();
    res.json(board);
  } catch (err) {
    console.error((err as Error).message);
    res.status(500).send('Server Error');
  }
};

// @desc    Delete a board (cascade delete lists and tasks)
// @route   DELETE /api/boards/:id
// @access  Private
export const deleteBoard = async (req: Request, res: Response) => {
  const authReq = req as AuthRequest;
  try {
    const board = await Board.findById(req.params.id);

    if (!board) {
      return res.status(404).json({ msg: 'Board not found' });
    }

    // Check user
    if (board.owner.toString() !== authReq.user.id) {
      return res.status(401).json({ msg: 'User not authorized' });
    }

    // Cascade: delete all tasks and lists belonging to this board
    await Task.deleteMany({ boardId: board._id });
    await List.deleteMany({ boardId: board._id });
    await board.deleteOne();

    res.json({ msg: 'Board removed' });
  } catch (err) {
    console.error((err as Error).message);
    if ((err as any).kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Board not found' });
    }
    res.status(500).send('Server Error');
  }
};

// @desc    Invite a user to the board
// @route   POST /api/boards/:id/invite
// @access  Private
export const inviteMember = async (req: Request, res: Response) => {
  const authReq = req as AuthRequest;
  const { email } = req.body;

  try {
    const board = await Board.findById(req.params.id);
    if (!board) {
      return res.status(404).json({ msg: 'Board not found' });
    }

    // Check if requester is owner or member
    if (
      board.owner.toString() !== authReq.user.id &&
      !board.members.some((member: any) => member._id.toString() === authReq.user.id)
    ) {
      return res.status(401).json({ msg: 'Not authorized' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ msg: 'User not found' });
    }

    // Check if already member
    if (board.members.some((memberId: any) => memberId.toString() === user.id) || board.owner.toString() === user.id) {
        return res.status(400).json({ msg: 'User already a member' });
    }

    board.members.push(user._id as any);
    await board.save();

    res.json(board);
  } catch (err) {
    console.error((err as Error).message);
    res.status(500).send('Server Error');
  }
};
