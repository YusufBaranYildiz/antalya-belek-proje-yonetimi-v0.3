export enum TaskStatus {
  ToDo = 'Yapılacak',
  InProgress = 'Devam Ediyor',
  Done = 'Tamamlandı',
}

export enum TaskPriority {
  Low = 'Düşük',
  Medium = 'Orta',
  High = 'Yüksek',
}

export interface Comment {
  id: string;
  text: string;
  author: string;
  timestamp: string;
}

export interface Tag {
  id: string;
  text: string;
  color: string;
}

export interface Task {
  id: string;
  name: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  comments: Comment[];
  tags: Tag[];
  assigneeIds: string[];
}

export interface Member {
  id: string;
  name: string;
  avatarUrl: string;
  // FIX: Add email property to align with Firestore data model and fix type error.
  email: string;
}

export interface Project {
  id:string;
  title: string;
  description: string;
  dueDate: string; // YYYY-MM-DD format
  tasks: Task[];
  members: Member[];
}

export type ViewMode = 'kanban' | 'tablo' | 'zaman-cizelgesi' | 'gantt';