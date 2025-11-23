

export type UserRole = 'admin' | 'user';

export interface User {
  id: string;
  username: string;
  password?: string;
  name: string;
  avatarUrl?: string;
  role: UserRole;
  isApproved: boolean;
  lastActiveAt?: number; // Timestamp for online status
}

export interface Task {
  id: string;
  title: string;
  isCompleted: boolean;
}

export interface Comment {
  id: string;
  userId: string;
  content: string;
  createdAt: number;
}

export interface KanbanColumn {
  id: string;
  title: string;
  color: string; // Helper for border color classes
  isArchived?: boolean;
  position?: number;
}

export interface Objective {
  id: string;
  title: string;
  description: string;
  status: string; // Changed from enum Status to string to support dynamic columns
  ownerId: string;
  sharedWith: string[];
  tasks: Task[];
  comments?: Comment[];
  createdAt: number;
}

export interface AppNotification {
  id: string;
  userId: string;
  message: string;
  isRead: boolean;
  createdAt: number;
}

export interface AppConfig {
  appName: string;
  primaryColor: string;
}

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  enabled: boolean;
}

export const DEFAULT_CONFIG: AppConfig = {
  appName: 'Gestão de Objetivos Familiares',
  primaryColor: '#3b82f6', // Blue-500
};

// Default columns to initialize the system
export const DEFAULT_COLUMNS: KanbanColumn[] = [
  { id: 'Pendente', title: 'Pendente', color: 'border-yellow-400', isArchived: false },
  { id: 'Em Andamento', title: 'Em Andamento', color: 'border-blue-400', isArchived: false },
  { id: 'Concluído', title: 'Concluído', color: 'border-green-400', isArchived: false }
];