export enum Status {
  PENDING = 'Pendente',
  IN_PROGRESS = 'Em Andamento',
  COMPLETED = 'Concluído',
}

export interface User {
  id: string;
  username: string;
  password?: string; // In a real app, this would be hashed. For mockup: plain text or simplified.
  name: string;
  avatarUrl?: string;
}

export interface Objective {
  id: string;
  title: string;
  description: string;
  status: Status;
  ownerId: string;
  sharedWith: string[]; // Array of User IDs
  createdAt: number;
}

export interface AppConfig {
  appName: string;
  primaryColor: string;
}

export const DEFAULT_CONFIG: AppConfig = {
  appName: 'Gestão de Objetivos Familiares',
  primaryColor: '#3b82f6', // Blue-500
};
