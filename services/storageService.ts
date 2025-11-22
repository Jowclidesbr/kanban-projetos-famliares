import { User, Objective, AppConfig, DEFAULT_CONFIG, Status } from '../types';

const KEYS = {
  USERS: 'fam_users',
  OBJECTIVES: 'fam_objectives',
  CONFIG: 'fam_config',
  CURRENT_USER: 'fam_current_user_id'
};

// Initialize default data if empty
const initData = () => {
  if (!localStorage.getItem(KEYS.CONFIG)) {
    localStorage.setItem(KEYS.CONFIG, JSON.stringify(DEFAULT_CONFIG));
  }
  if (!localStorage.getItem(KEYS.USERS)) {
    // Create a default admin user
    const defaultUser: User = { id: '1', username: 'admin', name: 'Administrador', password: '123' };
    localStorage.setItem(KEYS.USERS, JSON.stringify([defaultUser]));
  }
  if (!localStorage.getItem(KEYS.OBJECTIVES)) {
    localStorage.setItem(KEYS.OBJECTIVES, JSON.stringify([]));
  }
};

initData();

export const storageService = {
  getConfig: (): AppConfig => {
    const data = localStorage.getItem(KEYS.CONFIG);
    return data ? JSON.parse(data) : DEFAULT_CONFIG;
  },

  saveConfig: (config: AppConfig) => {
    localStorage.setItem(KEYS.CONFIG, JSON.stringify(config));
  },

  getUsers: (): User[] => {
    const data = localStorage.getItem(KEYS.USERS);
    return data ? JSON.parse(data) : [];
  },

  saveUser: (user: User) => {
    const users = storageService.getUsers();
    users.push(user);
    localStorage.setItem(KEYS.USERS, JSON.stringify(users));
  },

  getObjectives: (): Objective[] => {
    const data = localStorage.getItem(KEYS.OBJECTIVES);
    return data ? JSON.parse(data) : [];
  },

  saveObjectives: (objectives: Objective[]) => {
    localStorage.setItem(KEYS.OBJECTIVES, JSON.stringify(objectives));
  },

  addObjective: (objective: Objective) => {
    const list = storageService.getObjectives();
    list.push(objective);
    storageService.saveObjectives(list);
  },

  updateObjective: (updated: Objective) => {
    let list = storageService.getObjectives();
    list = list.map(o => o.id === updated.id ? updated : o);
    storageService.saveObjectives(list);
  },

  deleteObjective: (id: string) => {
    let list = storageService.getObjectives();
    list = list.filter(o => o.id !== id);
    storageService.saveObjectives(list);
  },

  login: (username: string, password: string): User | null => {
    const users = storageService.getUsers();
    const user = users.find(u => u.username === username && u.password === password);
    if (user) {
      localStorage.setItem(KEYS.CURRENT_USER, user.id);
      return user;
    }
    return null;
  },

  logout: () => {
    localStorage.removeItem(KEYS.CURRENT_USER);
  },

  getCurrentUser: (): User | null => {
    const id = localStorage.getItem(KEYS.CURRENT_USER);
    if (!id) return null;
    const users = storageService.getUsers();
    return users.find(u => u.id === id) || null;
  },

  // Backup and Restore functionality
  getBackupData: () => {
    return {
      users: JSON.parse(localStorage.getItem(KEYS.USERS) || '[]'),
      objectives: JSON.parse(localStorage.getItem(KEYS.OBJECTIVES) || '[]'),
      config: JSON.parse(localStorage.getItem(KEYS.CONFIG) || JSON.stringify(DEFAULT_CONFIG)),
    };
  },

  restoreBackupData: (data: any) => {
    if (data.users) localStorage.setItem(KEYS.USERS, JSON.stringify(data.users));
    if (data.objectives) localStorage.setItem(KEYS.OBJECTIVES, JSON.stringify(data.objectives));
    if (data.config) localStorage.setItem(KEYS.CONFIG, JSON.stringify(data.config));
  }
};