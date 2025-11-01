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

export type ViewMode = 'kanban' | 'tablo' | 'zaman-cizelgesi' | 'gantt';

export interface Member {
  id: string;
  name: string;
  email: string;
  avatarUrl: string;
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

export interface Attachment {
  id: string;
  name: string;
  url: string;
  type: string; // MIME type
}

export interface Task {
  id: string;
  name: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  startDate: string;
  endDate: string;
  assigneeIds: string[];
  comments: Comment[];
  tags: Tag[];
  attachments: Attachment[];
}

export interface Project {
  id: string;
  title: string;
  description: string;
  dueDate: string;
  ownerId: string;
  tasks: Task[];
  members: Member[];
  memberIds: { [key: string]: boolean };
}

// --- Social & Chat ---

export interface FriendRequest {
  id: string;
  requesterId: string;
  targetId: string;
  requesterName: string;
  requesterAvatar: string;
  timestamp: any; // Firestore Timestamp
}

export interface UserSocialData {
  friends: Member[];
  incomingRequests: { request: FriendRequest, user: Member }[];
  sentRequests: { request: FriendRequest, user: Member }[];
}

export interface ChatAttachment {
  name: string;
  url: string;
  type: string;
}

export interface Message {
  id: string;
  chatId: string;
  senderId: string;
  text?: string;
  attachment?: ChatAttachment;
  timestamp: any; // Firestore Timestamp
}
