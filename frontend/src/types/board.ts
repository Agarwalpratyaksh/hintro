import type { User } from './auth';

export interface Task {
  _id: string;
  title: string;
  description?: string;
  listId: string;
  boardId: string;
  assignees?: User[];
  priority?: 'Low' | 'Medium' | 'High';
  dueDate?: string;
  position: number;
  createdAt: string;
}

export interface List {
  _id: string;
  title: string;
  boardId: string;
  position: number;
  cards: Task[]; // Using 'cards' or 'tasks' depending on preference, PRD implies tasks are fetched with lists or boards
  createdAt: string;
}

export interface Board {
  _id: string;
  title: string;
  owner: User;
  members: User[];
  lists?: List[]; // Populated when viewing a single board
  createdAt: string;
}
