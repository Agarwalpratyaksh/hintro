import { create } from 'zustand';
import type { Board, Task } from '../types/board';
import api from '../services/api';
import { io, Socket } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

// simple flag to skip socket refetch right after we drag a card
// so our own action doesn't overwrite the optimistic reorder
let skipRefetch = false;

interface BoardState {
  boards: Board[];
  activeBoard: Board | null;
  isLoading: boolean;
  error: string | null;
  socket: Socket | null;

  fetchBoards: () => Promise<void>;
  createBoard: (title: string) => Promise<void>;
  deleteBoard: (boardId: string) => Promise<void>;
  fetchBoard: (boardId: string) => Promise<void>;
  createList: (boardId: string, title: string) => Promise<void>;
  deleteList: (listId: string) => Promise<void>;
  inviteMember: (boardId: string, email: string) => Promise<void>;
  createTask: (boardId: string, listId: string, title: string) => Promise<void>;
  updateTask: (taskId: string, updates: Partial<Task>) => Promise<void>;
  deleteTask: (taskId: string) => Promise<void>;
  moveTask: (taskId: string, toListId: string, position: number) => Promise<void>;

  connectSocket: (boardId: string) => void;
  disconnectSocket: () => void;
}

export const useBoardStore = create<BoardState>((set, get) => ({
  boards: [],
  activeBoard: null,
  isLoading: false,
  error: null,
  socket: null,

  // fetch all boards for dashboard
  fetchBoards: async () => {
    set({ isLoading: true, error: null });
    try {
      const res = await api.get('/boards');
      set({ boards: res.data });
    } catch (err: any) {
      set({ error: err.response?.data?.msg || 'Failed to fetch boards' });
    } finally {
      set({ isLoading: false });
    }
  },

  // create a new board
  createBoard: async (title) => {
    try {
      const res = await api.post('/boards', { title });
      set((state) => ({ boards: [...state.boards, res.data] }));
    } catch (err: any) {
      set({ error: err.response?.data?.msg || 'Failed to create board' });
      throw err;
    }
  },

  // delete a board
  deleteBoard: async (boardId) => {
    try {
      await api.delete(`/boards/${boardId}`);
      set((state) => ({ boards: state.boards.filter((b) => b._id !== boardId) }));
    } catch (err: any) {
      set({ error: err.response?.data?.msg || 'Failed to delete board' });
      throw err;
    }
  },

  // fetch a single board with its lists and tasks
  fetchBoard: async (boardId) => {
    set({ isLoading: true, error: null });
    try {
      const res = await api.get(`/boards/${boardId}`);
      set({ activeBoard: res.data });
    } catch (err: any) {
      set({ error: err.response?.data?.msg || 'Failed to fetch board' });
    } finally {
      set({ isLoading: false });
    }
  },

  // create a list inside a board
  createList: async (boardId, title) => {
    try {
      const { activeBoard } = get();
      const position = activeBoard?.lists ? activeBoard.lists.length : 0;
      const res = await api.post('/lists', { boardId, title, position });

      if (activeBoard && activeBoard._id === boardId) {
        const newList = { ...res.data, cards: [] };
        const updatedLists = [...(activeBoard.lists || []), newList];
        set({ activeBoard: { ...activeBoard, lists: updatedLists } });
      }
    } catch (err: any) {
      set({ error: err.response?.data?.msg || 'Failed to create list' });
      throw err;
    }
  },

  // delete a list
  deleteList: async (listId) => {
    try {
      await api.delete(`/lists/${listId}`);
      const { activeBoard } = get();
      if (activeBoard && activeBoard.lists) {
        const updatedLists = activeBoard.lists.filter((l) => l._id !== listId);
        set({ activeBoard: { ...activeBoard, lists: updatedLists } });
      }
    } catch (err: any) {
      set({ error: err.response?.data?.msg || 'Failed to delete list' });
      throw err;
    }
  },

  // invite a member to a board
  inviteMember: async (boardId, email) => {
    try {
      await api.post(`/boards/${boardId}/invite`, { email });
      // refetch the board to get updated members
      await get().fetchBoard(boardId);
    } catch (err: any) {
      set({ error: err.response?.data?.msg || 'Failed to invite member' });
      throw err;
    }
  },

  // create a task in a list
  createTask: async (boardId, listId, title) => {
    try {
      const { activeBoard } = get();
      const list = activeBoard?.lists?.find((l) => l._id === listId);
      const position = list?.cards ? list.cards.length : 0;

      const res = await api.post('/tasks', { title, boardId, listId, position });

      if (activeBoard && activeBoard.lists) {
        const updatedLists = activeBoard.lists.map((l) =>
          l._id === listId ? { ...l, cards: [...(l.cards || []), res.data] } : l
        );
        set({ activeBoard: { ...activeBoard, lists: updatedLists } });
      }
    } catch (err: any) {
      set({ error: err.response?.data?.msg || 'Failed to create task' });
      throw err;
    }
  },

  // update a task
  updateTask: async (taskId, updates) => {
    try {
      const res = await api.put(`/tasks/${taskId}`, updates);
      const { activeBoard } = get();
      if (activeBoard && activeBoard.lists) {
        const updatedLists = activeBoard.lists.map((l) => ({
          ...l,
          cards: (l.cards || []).map((c) => (c._id === taskId ? res.data : c)),
        }));
        set({ activeBoard: { ...activeBoard, lists: updatedLists } });
      }
    } catch (err: any) {
      set({ error: err.response?.data?.msg || 'Failed to update task' });
      throw err;
    }
  },

  // delete a task
  deleteTask: async (taskId) => {
    try {
      await api.delete(`/tasks/${taskId}`);
      const { activeBoard } = get();
      if (activeBoard && activeBoard.lists) {
        const updatedLists = activeBoard.lists.map((l) => ({
          ...l,
          cards: (l.cards || []).filter((c) => c._id !== taskId),
        }));
        set({ activeBoard: { ...activeBoard, lists: updatedLists } });
      }
    } catch (err: any) {
      set({ error: err.response?.data?.msg || 'Failed to delete task' });
      throw err;
    }
  },

  // move a task to a different list (called after drag and drop)
  moveTask: async (taskId, toListId, position) => {
    // skip socket refetches for 2 seconds so it doesn't overwrite our drag
    skipRefetch = true;
    setTimeout(() => { skipRefetch = false; }, 2000);

    try {
      await api.put(`/tasks/${taskId}`, { listId: toListId, position });
    } catch (err: any) {
      console.error('Failed to move task', err);
      // if it fails, refetch the board to get correct state
      skipRefetch = false;
      const { activeBoard } = get();
      if (activeBoard) {
        await get().fetchBoard(activeBoard._id);
      }
    }
  },

  // connect to socket.io for real-time updates
  connectSocket: (boardId) => {
    const token = localStorage.getItem('token');
    if (!token) return;

    const socket = io(SOCKET_URL, { auth: { token } });

    socket.on('connect', () => {
      socket.emit('join_board', boardId);
    });

    // when board is updated by another user, refetch
    // but skip if we just did a drag (to avoid overwriting our optimistic update)
    socket.on('board_updated', () => {
      if (!skipRefetch) get().fetchBoard(boardId);
    });

    socket.on('task_moved', () => {
      if (!skipRefetch) get().fetchBoard(boardId);
    });

    set({ socket });
  },

  // disconnect socket when leaving board
  disconnectSocket: () => {
    const { socket, activeBoard } = get();
    if (socket) {
      if (activeBoard) {
        socket.emit('leave_board', activeBoard._id);
      }
      socket.disconnect();
      set({ socket: null });
    }
  },
}));
