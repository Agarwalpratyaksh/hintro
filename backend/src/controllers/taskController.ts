import { Request, Response } from 'express';
import Task from '../models/Task';
import List from '../models/List';
import Board from '../models/Board';
import { AuthRequest } from '../middleware/authMiddleware';

// @desc    Get tasks for a board (or list)
// @route   GET /api/tasks?boardId=...
// @access  Private
export const getTasks = async (req: Request, res: Response) => {
  const { boardId, listId } = req.query;
  try {
    const filter: any = {};
    if (boardId) filter.boardId = boardId;
    if (listId) filter.listId = listId;

    const tasks = await Task.find(filter).sort('position');
    res.json(tasks);
  } catch (err) {
    console.error((err as Error).message);
    res.status(500).send('Server Error');
  }
};

// @desc    Create a task
// @route   POST /api/tasks
// @access  Private
export const createTask = async (req: Request, res: Response) => {
   const authReq = req as AuthRequest;
  const { title, description, listId, boardId, assignees, priority, dueDate, position } = req.body;

  try {
    // Validate board ownership/membership
    const board = await Board.findById(boardId);
    if (!board) {
      return res.status(404).json({ msg: 'Board not found' });
    }

    if (
        board.owner.toString() !== authReq.user.id &&
        !board.members.some((member: any) => member._id.toString() === authReq.user.id)
      ) {
        return res.status(401).json({ msg: 'Not authorized' });
      }

    const newTask = new Task({
      title,
      description,
      listId,
      boardId, // Denormalized
      assignees,
      priority,
      dueDate,
      position: position || 0,
    });

    const task = await newTask.save();

    const io = req.app.get('io');
    io.to(boardId).emit('board_updated', { action: 'create_task', task });

    res.json(task);
  } catch (err) {
    console.error((err as Error).message);
    res.status(500).send('Server Error');
  }
};

// @desc    Update a task (move, edit)
// @route   PUT /api/tasks/:id
// @access  Private
export const updateTask = async (req: Request, res: Response) => {
  const { title, description, listId, assignees, priority, dueDate, position } = req.body;

  try {
    let task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ msg: 'Task not found' });
    }

    const oldListId = task.listId.toString();

    // Update fields
    if (title) task.title = title;
    if (description !== undefined) task.description = description;
    if (listId) task.listId = listId;
    if (assignees) task.assignees = assignees;
    if (priority) task.priority = priority;
    if (dueDate) task.dueDate = dueDate;
    if (position !== undefined) task.position = position;

    await task.save();

    const io = req.app.get('io');
    io.to(task.boardId.toString()).emit('board_updated', { action: 'update_task', task });

    // Emit task_moved if the list changed (drag-and-drop between lists)
    if (listId && listId !== oldListId) {
      io.to(task.boardId.toString()).emit('task_moved', {
        taskId: task._id,
        fromListId: oldListId,
        toListId: listId,
        position: task.position,
        task,
      });
    }

    res.json(task);
  } catch (err) {
    console.error((err as Error).message);
    res.status(500).send('Server Error');
  }
};

// @desc    Delete a task
// @route   DELETE /api/tasks/:id
// @access  Private
export const deleteTask = async (req: Request, res: Response) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ msg: 'Task not found' });
    }

    await task.deleteOne();

    const io = req.app.get('io');
    io.to(task.boardId.toString()).emit('board_updated', { action: 'delete_task', taskId: req.params.id });

    res.json({ msg: 'Task removed' });
  } catch (err) {
    console.error((err as Error).message);
    res.status(500).send('Server Error');
  }
};
