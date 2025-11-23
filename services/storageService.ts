import { User, Objective, AppConfig, DEFAULT_CONFIG, SupabaseConfig, KanbanColumn, DEFAULT_COLUMNS, AppNotification } from '../types';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

const KEYS = {
  USERS: 'fam_users',
  OBJECTIVES: 'fam_objectives',
  CONFIG: 'fam_config',
  COLUMNS: 'fam_columns',
  NOTIFICATIONS: 'fam_notifications',
  CURRENT_USER: 'fam_current_user_id'
};

// --- CONFIGURAÇÃO CENTRALIZADA DO BANCO DE DADOS ---
// Substitua as strings abaixo pelas credenciais do seu projeto Supabase.
// Isso garantirá que todos os dispositivos acessem os mesmos dados.
const SUPABASE_URL = 'https://hkizvmutnelsufsjxrhn.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhraXp2bXV0bmVsc3Vmc2p4cmhuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjM5Mjc3NDEsImV4cCI6MjA3OTUwMzc0MX0.ZeigUM2Xa4wYkA5PTWvcgyFRAPUK3JUtgWQ9QjFlEsA';

let supabase: SupabaseClient | null = null;

const initSupabase = () => {
  // Verifica se as credenciais foram preenchidas (não são os placeholders padrão)
  if (SUPABASE_URL && SUPABASE_URL !== 'https://hkizvmutnelsufsjxrhn.supabase.co' && 
      SUPABASE_ANON_KEY && SUPABASE_ANON_KEY !== 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhraXp2bXV0bmVsc3Vmc2p4cmhuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjM5Mjc3NDEsImV4cCI6MjA3OTUwMzc0MX0.ZeigUM2Xa4wYkA5PTWvcgyFRAPUK3JUtgWQ9QjFlEsA') {
    try {
      supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
      console.log("Conexão com Supabase inicializada.");
    } catch (e) {
      console.error("Falha ao inicializar cliente Supabase", e);
      supabase = null;
    }
  } else {
    console.warn("Credenciais do Supabase não configuradas no código. Usando armazenamento local.");
    supabase = null;
  }
};

// Initialize on load
initSupabase();

// Initialize Local Data if empty (Fallback/Cache)
const initLocalData = () => {
  if (!localStorage.getItem(KEYS.CONFIG)) {
    localStorage.setItem(KEYS.CONFIG, JSON.stringify(DEFAULT_CONFIG));
  }
  
  if (!localStorage.getItem(KEYS.COLUMNS)) {
    localStorage.setItem(KEYS.COLUMNS, JSON.stringify(DEFAULT_COLUMNS));
  }

  // Manage Users: Ensure Admin always exists with 'admin' password
  let users: User[] = [];
  try {
    const storedUsers = localStorage.getItem(KEYS.USERS);
    users = storedUsers ? JSON.parse(storedUsers) : [];
  } catch (e) {
    users = [];
  }

  const adminIndex = users.findIndex(u => u.username === 'admin');
  const adminData: User = { 
    id: '1', 
    username: 'admin', 
    name: 'Administrador', 
    password: 'admin', // Default password set to admin
    role: 'admin',
    isApproved: true,
    lastActiveAt: Date.now()
  };

  if (adminIndex >= 0) {
    // Update existing admin to ensure password is 'admin'
    users[adminIndex] = { ...users[adminIndex], ...adminData };
  } else {
    // Create default admin
    users.push(adminData);
  }
  localStorage.setItem(KEYS.USERS, JSON.stringify(users));

  if (!localStorage.getItem(KEYS.OBJECTIVES)) {
    localStorage.setItem(KEYS.OBJECTIVES, JSON.stringify([]));
  }

  if (!localStorage.getItem(KEYS.NOTIFICATIONS)) {
    localStorage.setItem(KEYS.NOTIFICATIONS, JSON.stringify([]));
  }
};

initLocalData();

export const storageService = {
  // Retorna a config atual apenas para fins de debug ou UI, se necessário
  getSupabaseConfig: (): SupabaseConfig => {
    return { 
      url: SUPABASE_URL, 
      anonKey: SUPABASE_ANON_KEY ? '******' : '', 
      enabled: !!supabase 
    };
  },

  // Método mantido para compatibilidade, mas agora não faz nada pois a config é hardcoded
  saveSupabaseConfig: (config: SupabaseConfig) => {
    console.warn("A configuração do banco de dados agora é gerenciada internamente no código.");
    alert("A configuração do banco agora é fixa no código para garantir a unificação dos dados.");
  },

  isCloudEnabled: () => !!supabase,

  // App Config
  getConfig: async (): Promise<AppConfig> => {
    if (supabase) {
      const { data, error } = await supabase.from('app_config').select('*').single();
      if (!error && data) {
        return { appName: data.app_name, primaryColor: data.primary_color };
      }
      if (!data) {
        await supabase.from('app_config').insert({ id: 1, app_name: DEFAULT_CONFIG.appName, primary_color: DEFAULT_CONFIG.primaryColor });
      }
    }
    const data = localStorage.getItem(KEYS.CONFIG);
    return data ? JSON.parse(data) : DEFAULT_CONFIG;
  },

  saveConfig: async (config: AppConfig) => {
    if (supabase) {
      await supabase.from('app_config').upsert({ id: 1, app_name: config.appName, primary_color: config.primaryColor });
    }
    localStorage.setItem(KEYS.CONFIG, JSON.stringify(config));
  },

  // Columns Management
  getColumns: async (): Promise<KanbanColumn[]> => {
    if (supabase) {
      const { data, error } = await supabase.from('kanban_columns').select('*').order('position', { ascending: true });
      if (!error && data && data.length > 0) {
        return data.map((c: any) => ({
          id: c.id,
          title: c.title,
          color: c.color,
          isArchived: c.is_archived
        }));
      }
    }
    const data = localStorage.getItem(KEYS.COLUMNS);
    const cols = data ? JSON.parse(data) : DEFAULT_COLUMNS;
    // Ensure isArchived property exists for older local data
    return cols.map((c: KanbanColumn) => ({ ...c, isArchived: !!c.isArchived }));
  },

  saveColumns: async (columns: KanbanColumn[]) => {
    if (supabase) {
      for (let i = 0; i < columns.length; i++) {
        await supabase.from('kanban_columns').upsert({
          id: columns[i].id,
          title: columns[i].title,
          color: columns[i].color,
          position: i,
          is_archived: columns[i].isArchived || false
        });
      }
    }
    localStorage.setItem(KEYS.COLUMNS, JSON.stringify(columns));
  },

  deleteColumn: async (columnId: string) => {
    if (supabase) {
      await supabase.from('kanban_columns').delete().eq('id', columnId);
    }
    const columns = JSON.parse(localStorage.getItem(KEYS.COLUMNS) || '[]');
    const newColumns = columns.filter((c: KanbanColumn) => c.id !== columnId);
    localStorage.setItem(KEYS.COLUMNS, JSON.stringify(newColumns));
  },

  // Users
  getUsers: async (): Promise<User[]> => {
    if (supabase) {
      const { data, error } = await supabase.from('users').select('*');
      if (!error && data) {
         return data.map((u: any) => ({
           id: u.id,
           username: u.username,
           name: u.name,
           password: u.password,
           role: u.role,
           isApproved: u.is_approved,
           lastActiveAt: u.last_active_at
         }));
      }
    }
    const data = localStorage.getItem(KEYS.USERS);
    const users = data ? JSON.parse(data) : [];
    return users.map((u: any) => ({
      ...u,
      role: u.role || 'user',
      isApproved: u.isApproved !== undefined ? u.isApproved : true
    }));
  },

  saveUser: async (user: User) => {
    if (supabase) {
      await supabase.from('users').upsert({
        id: user.id,
        username: user.username,
        name: user.name,
        password: user.password,
        role: user.role,
        is_approved: user.isApproved,
        last_active_at: user.lastActiveAt
      });
    }
    
    const users = JSON.parse(localStorage.getItem(KEYS.USERS) || '[]');
    const existingIndex = users.findIndex((u: User) => u.id === user.id);
    if (existingIndex >= 0) {
      users[existingIndex] = user;
    } else {
      users.push(user);
    }
    localStorage.setItem(KEYS.USERS, JSON.stringify(users));
  },

  updateLastActive: async (userId: string) => {
    const timestamp = Date.now();
    if (supabase) {
      await supabase.from('users').update({ last_active_at: timestamp }).eq('id', userId);
    }

    const users = JSON.parse(localStorage.getItem(KEYS.USERS) || '[]');
    const updatedUsers = users.map((u: User) => 
      u.id === userId ? { ...u, lastActiveAt: timestamp } : u
    );
    localStorage.setItem(KEYS.USERS, JSON.stringify(updatedUsers));
  },

  deleteUser: async (userId: string) => {
    if (supabase) {
      await supabase.from('users').delete().eq('id', userId);
    }

    let users = JSON.parse(localStorage.getItem(KEYS.USERS) || '[]');
    users = users.filter((u: User) => u.id !== userId);
    localStorage.setItem(KEYS.USERS, JSON.stringify(users));
  },

  // Notifications
  sendNotification: async (userId: string, message: string) => {
    const notification: AppNotification = {
      id: crypto.randomUUID(),
      userId,
      message,
      isRead: false,
      createdAt: Date.now()
    };

    if (supabase) {
      await supabase.from('notifications').insert({
        id: notification.id,
        user_id: notification.userId,
        message: notification.message,
        is_read: false,
        created_at: notification.createdAt
      });
    }

    const list = JSON.parse(localStorage.getItem(KEYS.NOTIFICATIONS) || '[]');
    list.push(notification);
    localStorage.setItem(KEYS.NOTIFICATIONS, JSON.stringify(list));
  },

  getUnreadNotifications: async (userId: string): Promise<AppNotification[]> => {
    if (supabase) {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .eq('is_read', false)
        .order('created_at', { ascending: false });
        
      if (!error && data) {
        return data.map((n: any) => ({
          id: n.id,
          userId: n.user_id,
          message: n.message,
          isRead: n.is_read,
          createdAt: n.created_at
        }));
      }
    }
    
    const list = JSON.parse(localStorage.getItem(KEYS.NOTIFICATIONS) || '[]');
    return list.filter((n: AppNotification) => n.userId === userId && !n.isRead)
               .sort((a: AppNotification, b: AppNotification) => b.createdAt - a.createdAt);
  },

  markNotificationAsRead: async (notificationId: string) => {
    if (supabase) {
      await supabase.from('notifications').update({ is_read: true }).eq('id', notificationId);
    }

    let list = JSON.parse(localStorage.getItem(KEYS.NOTIFICATIONS) || '[]');
    list = list.map((n: AppNotification) => 
      n.id === notificationId ? { ...n, isRead: true } : n
    );
    localStorage.setItem(KEYS.NOTIFICATIONS, JSON.stringify(list));
  },

  // Objectives
  getObjectives: async (): Promise<Objective[]> => {
    if (supabase) {
      const { data, error } = await supabase.from('objectives').select('*');
      if (!error && data) {
        return data.map((o: any) => ({
          id: o.id,
          title: o.title,
          description: o.description,
          status: o.status,
          ownerId: o.owner_id,
          sharedWith: o.shared_with || [],
          tasks: o.tasks || [],
          comments: o.comments || [],
          createdAt: o.created_at
        }));
      }
    }
    const data = localStorage.getItem(KEYS.OBJECTIVES);
    const objs = data ? JSON.parse(data) : [];
    return objs.map((o: any) => ({ ...o, tasks: o.tasks || [], comments: o.comments || [] }));
  },

  addObjective: async (objective: Objective) => {
    if (supabase) {
      await supabase.from('objectives').insert({
        id: objective.id,
        title: objective.title,
        description: objective.description,
        status: objective.status,
        owner_id: objective.ownerId,
        shared_with: objective.sharedWith,
        tasks: objective.tasks,
        comments: objective.comments,
        created_at: objective.createdAt
      });
    }

    const list = JSON.parse(localStorage.getItem(KEYS.OBJECTIVES) || '[]');
    list.push(objective);
    localStorage.setItem(KEYS.OBJECTIVES, JSON.stringify(list));
  },

  updateObjective: async (updated: Objective) => {
    if (supabase) {
      await supabase.from('objectives').update({
        title: updated.title,
        description: updated.description,
        status: updated.status,
        shared_with: updated.sharedWith,
        tasks: updated.tasks,
        comments: updated.comments
      }).eq('id', updated.id);
    }

    let list = JSON.parse(localStorage.getItem(KEYS.OBJECTIVES) || '[]');
    list = list.map((o: Objective) => o.id === updated.id ? updated : o);
    localStorage.setItem(KEYS.OBJECTIVES, JSON.stringify(list));
  },

  deleteObjective: async (id: string) => {
    if (supabase) {
      await supabase.from('objectives').delete().eq('id', id);
    }

    let list = JSON.parse(localStorage.getItem(KEYS.OBJECTIVES) || '[]');
    list = list.filter((o: Objective) => o.id !== id);
    localStorage.setItem(KEYS.OBJECTIVES, JSON.stringify(list));
  },

  // Auth
  login: async (username: string, password: string): Promise<{ user: User | null, error?: string }> => {
    let user: User | undefined;
    
    if (supabase) {
      const { data, error } = await supabase.from('users').select('*').eq('username', username).eq('password', password).single();
      if (data) {
        user = {
          id: data.id,
          username: data.username,
          name: data.name,
          role: data.role,
          isApproved: data.is_approved,
          password: data.password,
          lastActiveAt: data.last_active_at
        };
      }
    } else {
      const users = JSON.parse(localStorage.getItem(KEYS.USERS) || '[]');
      user = users.find((u: User) => u.username === username && u.password === password);
    }

    if (user) {
      if (!user.isApproved) {
        return { user: null, error: 'Sua conta aguarda aprovação do administrador.' };
      }
      localStorage.setItem(KEYS.CURRENT_USER, user.id);
      return { user };
    }
    return { user: null, error: 'Credenciais inválidas' };
  },

  logout: () => {
    localStorage.removeItem(KEYS.CURRENT_USER);
  },

  getCurrentUser: async (): Promise<User | null> => {
    const id = localStorage.getItem(KEYS.CURRENT_USER);
    if (!id) return null;

    if (supabase) {
      const { data } = await supabase.from('users').select('*').eq('id', id).single();
      if (data) {
        return {
          id: data.id,
          username: data.username,
          name: data.name,
          role: data.role,
          isApproved: data.is_approved,
          password: data.password,
          lastActiveAt: data.last_active_at
        };
      }
    }

    const users = JSON.parse(localStorage.getItem(KEYS.USERS) || '[]');
    const user = users.find((u: User) => u.id === id);
    if (!user) return null;
    
    return {
      ...user,
      role: user.role || 'user',
      isApproved: user.isApproved !== undefined ? user.isApproved : true
    };
  },

  getBackupData: async () => {
    if (supabase) {
       const [users, objectives, config] = await Promise.all([
         supabase.from('users').select('*'),
         supabase.from('objectives').select('*'),
         supabase.from('app_config').select('*').single()
       ]);
       return {
         users: users.data || [],
         objectives: objectives.data || [],
         config: config.data || DEFAULT_CONFIG
       };
    }
    return {
      users: JSON.parse(localStorage.getItem(KEYS.USERS) || '[]'),
      objectives: JSON.parse(localStorage.getItem(KEYS.OBJECTIVES) || '[]'),
      config: JSON.parse(localStorage.getItem(KEYS.CONFIG) || JSON.stringify(DEFAULT_CONFIG)),
      columns: JSON.parse(localStorage.getItem(KEYS.COLUMNS) || JSON.stringify(DEFAULT_COLUMNS))
    };
  },

  restoreBackupData: (data: any) => {
    if (data.users) localStorage.setItem(KEYS.USERS, JSON.stringify(data.users));
    if (data.objectives) localStorage.setItem(KEYS.OBJECTIVES, JSON.stringify(data.objectives));
    if (data.config) localStorage.setItem(KEYS.CONFIG, JSON.stringify(data.config));
    if (data.columns) localStorage.setItem(KEYS.COLUMNS, JSON.stringify(data.columns));
  }
};