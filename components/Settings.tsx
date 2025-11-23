import React, { useState, useRef, useEffect } from 'react';
import { AppConfig, User, UserRole, SupabaseConfig, KanbanColumn } from '../types';
import { storageService } from '../services/storageService';
import { Download, Upload, AlertTriangle, Users, Check, X, Edit, Trash2, Shield, Database, Save, Copy, Archive, RotateCcw, UserCircle, KeyRound, Plus } from 'lucide-react';

interface SettingsProps {
  config: AppConfig;
  onConfigUpdate: (config: AppConfig) => void;
}

export const Settings: React.FC<SettingsProps> = ({ config, onConfigUpdate }) => {
  const [appName, setAppName] = useState(config.appName);
  const [primaryColor, setPrimaryColor] = useState(config.primaryColor);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  
  // My Profile State
  const [myName, setMyName] = useState('');
  const [myUsername, setMyUsername] = useState('');
  const [myPassword, setMyPassword] = useState('');
  const [myConfirmPassword, setMyConfirmPassword] = useState('');

  // Admin State
  const [users, setUsers] = useState<User[]>([]);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [isCreatingUser, setIsCreatingUser] = useState(false); // State to track create mode
  const [showEditModal, setShowEditModal] = useState(false);
  
  // Form Fields for Admin User Modal
  const [editName, setEditName] = useState('');
  const [editUsername, setEditUsername] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [editRole, setEditRole] = useState<UserRole>('user');

  // Database State
  // Config is now handled in storageService directly, this state is for UI reference only if needed
  const [dbConnected, setDbConnected] = useState(false);

  // Archived Columns State
  const [archivedColumns, setArchivedColumns] = useState<KanbanColumn[]>([]);

  useEffect(() => {
    loadAsyncData();
  }, []);

  const loadAsyncData = async () => {
    const user = await storageService.getCurrentUser();
    setCurrentUser(user);
    if (user) {
        setMyName(user.name);
        setMyUsername(user.username);
    }

    if (user?.role === 'admin') {
      const userList = await storageService.getUsers();
      setUsers(userList);
    }
    setDbConnected(storageService.isCloudEnabled());
    
    // Load Columns for Archive Management
    const cols = await storageService.getColumns();
    setArchivedColumns(cols.filter(c => c.isArchived));
  };

  const colors = [
    { name: 'Azul', value: '#3b82f6' },
    { name: 'Indigo', value: '#6366f1' },
    { name: 'Verde', value: '#10b981' },
    { name: 'Vermelho', value: '#ef4444' },
    { name: 'Roxo', value: '#8b5cf6' },
    { name: 'Laranja', value: '#f97316' },
    { name: 'Rosa', value: '#ec4899' },
    { name: 'Cinza', value: '#4b5563' },
  ];

  // Config Handlers
  const handleSaveConfig = async () => {
    const newConfig = { appName, primaryColor };
    await storageService.saveConfig(newConfig);
    onConfigUpdate(newConfig);
    alert('Configurações salvas com sucesso!');
  };

  // My Profile Handler
  const handleSaveMyProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;

    if (myPassword && myPassword !== myConfirmPassword) {
        alert("As senhas não conferem.");
        return;
    }

    const updatedUser: User = {
        ...currentUser,
        name: myName,
        username: myUsername,
        // Only update password if a new one is typed
        password: myPassword.trim() ? myPassword : currentUser.password
    };

    await storageService.saveUser(updatedUser);
    // Update session storage if username changed
    if (currentUser.id === updatedUser.id) {
       setCurrentUser(updatedUser);
    }
    setMyPassword('');
    setMyConfirmPassword('');
    alert("Seu perfil foi atualizado com sucesso!");
  };

  // Backup Handlers
  const handleExport = async () => {
    const data = await storageService.getBackupData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `familia_kanban_backup_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const json = JSON.parse(e.target?.result as string);
        storageService.restoreBackupData(json);
        alert('Dados restaurados com sucesso! A página será recarregada.');
        window.location.reload();
      } catch (error) {
        alert('Erro ao restaurar arquivo. Verifique se é um backup válido.');
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // --- ADMIN USER MANAGEMENT HANDLERS ---

  const refreshUsers = async () => {
    setUsers(await storageService.getUsers());
  };

  const handleToggleStatus = async (user: User) => {
    const newStatus = !user.isApproved;
    const updatedUser = { ...user, isApproved: newStatus };
    
    await storageService.saveUser(updatedUser);
    
    // Send Notification
    const message = newStatus 
      ? `Parabéns! Sua conta foi aprovada pelo administrador.` 
      : `Atenção: Sua conta foi colocada em status de aprovação pendente pelo administrador.`;
      
    await storageService.sendNotification(user.id, message);
    
    refreshUsers();
  };

  const handleDeleteUser = async (id: string) => {
    if (id === currentUser?.id) {
      alert('Você não pode excluir a si mesmo.');
      return;
    }
    if (window.confirm('Tem certeza que deseja excluir este usuário?')) {
      await storageService.deleteUser(id);
      refreshUsers();
    }
  };

  const openCreateUser = () => {
    setIsCreatingUser(true);
    setEditingUser(null);
    setEditName('');
    setEditUsername('');
    setEditPassword('');
    setEditRole('user');
    setShowEditModal(true);
  };

  const openEditUser = (user: User) => {
    setIsCreatingUser(false);
    setEditingUser(user);
    setEditName(user.name);
    setEditUsername(user.username);
    setEditPassword(''); // Reset password field for security/UI cleanliness
    setEditRole(user.role);
    setShowEditModal(true);
  };

  const handleSaveUserForm = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!editName || !editUsername) {
        alert("Nome e Usuário são obrigatórios.");
        return;
    }

    if (isCreatingUser) {
        // Logic for Creating New User
        if (!editPassword) {
            alert("Uma senha é obrigatória para novos usuários.");
            return;
        }

        // Check for duplicate username
        const exists = users.some(u => u.username === editUsername);
        if (exists) {
            alert("Este nome de usuário já está em uso.");
            return;
        }

        const newUser: User = {
            id: crypto.randomUUID(),
            name: editName,
            username: editUsername,
            password: editPassword,
            role: editRole,
            isApproved: true, // Admins create already approved users
            lastActiveAt: Date.now()
        };

        await storageService.saveUser(newUser);
        alert(`Usuário ${newUser.name} criado com sucesso.`);

    } else {
        // Logic for Editing Existing User
        if (!editingUser) return;

        const updatedUser: User = {
            ...editingUser,
            name: editName,
            username: editUsername,
            // Logic: If admin typed a new password, use it. Otherwise keep the old one.
            password: editPassword.trim() ? editPassword : editingUser.password,
            role: editRole
        };

        await storageService.saveUser(updatedUser);
        alert(`Usuário ${updatedUser.name} atualizado com sucesso.`);
    }

    refreshUsers();
    setShowEditModal(false);
    setEditingUser(null);
    setIsCreatingUser(false);
  };

  const saveUserEdit = async (e: React.FormEvent) => {
      handleSaveUserForm(e);
  };

  // Archived Columns Handlers
  const handleRestoreColumn = async (columnId: string) => {
    const allCols = await storageService.getColumns();
    const updatedCols = allCols.map(c => 
        c.id === columnId ? { ...c, isArchived: false } : c
    );
    await storageService.saveColumns(updatedCols);
    setArchivedColumns(updatedCols.filter(c => c.isArchived));
    alert('Quadro restaurado com sucesso!');
  };

  const handleDeleteArchivedColumn = async (columnId: string) => {
    // Check if empty
    const objs = await storageService.getObjectives();
    const itemsInCol = objs.filter(o => o.status === columnId);
    
    if (itemsInCol.length > 0) {
        alert(`Não é possível excluir: Existem ${itemsInCol.length} itens neste quadro arquivado.`);
        return;
    }

    if (window.confirm("Tem certeza que deseja excluir permanentemente este quadro?")) {
        await storageService.deleteColumn(columnId);
        const allCols = await storageService.getColumns();
        setArchivedColumns(allCols.filter(c => c.isArchived));
    }
  };
  
  const sqlScript = `
-- Execute este script no SQL Editor do Supabase
create table if not exists users (
  id text primary key,
  username text unique,
  password text,
  name text,
  role text,
  is_approved boolean,
  last_active_at bigint
);

create table if not exists objectives (
  id text primary key,
  title text,
  description text,
  status text, 
  owner_id text,
  shared_with text[], 
  tasks jsonb,
  comments jsonb,
  created_at bigint
);

create table if not exists kanban_columns (
  id text primary key,
  title text,
  color text,
  position int,
  is_archived boolean default false
);

create table if not exists notifications (
  id text primary key,
  user_id text references users(id) on delete cascade,
  message text,
  is_read boolean default false,
  created_at bigint
);

create table if not exists app_config (
  id int primary key default 1,
  app_name text,
  primary_color text
);

-- Habilitar RLS (Opcional, mas recomendado)
alter table users enable row level security;
alter table objectives enable row level security;
alter table app_config enable row level security;
alter table kanban_columns enable row level security;
alter table notifications enable row level security;

-- Políticas simples para permitir acesso público (CUIDADO: Apenas para protótipo)
create policy "Public Access Users" on users for all using (true);
create policy "Public Access Objectives" on objectives for all using (true);
create policy "Public Access Config" on app_config for all using (true);
create policy "Public Access Columns" on kanban_columns for all using (true);
create policy "Public Access Notifications" on notifications for all using (true);
  `.trim();

  const copySql = () => {
    navigator.clipboard.writeText(sqlScript);
    alert('SQL copiado para a área de transferência!');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-10">
      
      {/* 1. MY PROFILE SECTION (Available to everyone) */}
      <div className="bg-white rounded-lg shadow p-6 border-l-4 border-indigo-500">
        <div className="flex items-center mb-4 text-indigo-700">
           <UserCircle className="mr-2" size={24} />
           <h2 className="text-xl font-bold">Meu Perfil</h2>
        </div>
        <form onSubmit={handleSaveMyProfile} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-medium text-gray-700">Nome Completo</label>
                    <input
                        type="text"
                        value={myName}
                        onChange={(e) => setMyName(e.target.value)}
                        className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 focus:ring-indigo-500 focus:border-indigo-500"
                    />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700">Usuário (Login)</label>
                    <input
                        type="text"
                        value={myUsername}
                        onChange={(e) => setMyUsername(e.target.value)}
                        className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 focus:ring-indigo-500 focus:border-indigo-500"
                    />
                </div>
            </div>
            
            <div className="pt-2 border-t border-gray-100">
                <h3 className="text-sm font-medium text-gray-500 mb-2 flex items-center"><KeyRound size={14} className="mr-1"/> Alterar Senha (Opcional)</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <input
                            type="password"
                            value={myPassword}
                            onChange={(e) => setMyPassword(e.target.value)}
                            placeholder="Nova senha"
                            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 focus:ring-indigo-500 focus:border-indigo-500"
                        />
                    </div>
                    <div>
                        <input
                            type="password"
                            value={myConfirmPassword}
                            onChange={(e) => setMyConfirmPassword(e.target.value)}
                            placeholder="Confirme a nova senha"
                            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 focus:ring-indigo-500 focus:border-indigo-500"
                        />
                    </div>
                </div>
            </div>

            <div className="flex justify-end">
                <button
                    type="submit"
                    className="bg-indigo-600 text-white px-6 py-2 rounded-md hover:bg-indigo-700 transition shadow-sm"
                >
                    Atualizar Meu Perfil
                </button>
            </div>
        </form>
      </div>

      {/* 2. GENERAL CONFIG (Admin Only recommended, but currently open) */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-2xl font-bold mb-6 text-gray-800 border-b pb-2">Aparência do Sistema</h2>
        
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nome do Aplicativo</label>
            <input
              type="text"
              value={appName}
              onChange={(e) => setAppName(e.target.value)}
              className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 p-2 border"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">Cor do Menu Principal</label>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-3">
              {colors.map((c) => (
                <button
                  key={c.value}
                  onClick={() => setPrimaryColor(c.value)}
                  className={`w-10 h-10 rounded-full focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-white transition-transform hover:scale-110 ${
                    primaryColor === c.value ? 'ring-2 ring-gray-900 scale-110' : ''
                  }`}
                  style={{ backgroundColor: c.value }}
                  title={c.name}
                />
              ))}
            </div>
          </div>

          <div className="flex justify-end pt-4">
            <button
              onClick={handleSaveConfig}
              className="bg-gray-800 text-white px-6 py-2 rounded-md hover:bg-gray-900 transition shadow-sm"
            >
              Salvar Aparência
            </button>
          </div>
        </div>
      </div>

      {/* 3. USER MANAGEMENT (Admin Only) */}
      {currentUser?.role === 'admin' && (
        <div className="bg-white rounded-lg shadow p-6 border-l-4 border-purple-500">
          <div className="flex items-center justify-between mb-6 border-b pb-2">
            <h2 className="text-2xl font-bold text-gray-800 flex items-center">
              <Shield className="mr-2 text-purple-600" />
              Gestão de Usuários (Admin)
            </h2>
            <div className="flex gap-2">
                <button 
                  onClick={openCreateUser}
                  className="flex items-center bg-purple-600 text-white px-3 py-1.5 rounded-md hover:bg-purple-700 text-sm font-medium"
                >
                  <Plus size={16} className="mr-1" /> Novo Usuário
                </button>
                <button 
                  onClick={refreshUsers}
                  className="text-sm text-indigo-600 hover:underline flex items-center px-2"
                >
                  Atualizar Lista
                </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Usuário</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nome</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Função</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Ações</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{u.username}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{u.name}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                        u.role === 'admin' ? 'bg-purple-100 text-purple-800' : 'bg-gray-100 text-gray-800'
                      }`}>
                        {u.role === 'admin' ? 'Admin' : 'Usuário'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <button 
                        type="button"
                        onClick={() => handleToggleStatus(u)}
                        className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full cursor-pointer transition-colors ${
                          u.isApproved 
                            ? 'bg-green-100 text-green-800 hover:bg-green-200' 
                            : 'bg-red-100 text-red-800 hover:bg-red-200'
                        }`}
                        title="Clique para alternar status e notificar"
                      >
                        {u.isApproved ? 'Aprovado' : 'Pendente'}
                      </button>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                      <button 
                        type="button"
                        onClick={() => openEditUser(u)}
                        className="text-indigo-600 hover:text-indigo-900" 
                        title="Editar Usuário/Senha"
                      >
                        <Edit size={18} />
                      </button>
                      <button 
                        type="button"
                        onClick={() => handleDeleteUser(u.id)}
                        className="text-red-600 hover:text-red-900" 
                        title="Excluir"
                        disabled={u.id === currentUser.id}
                      >
                        <Trash2 size={18} className={u.id === currentUser.id ? 'opacity-30 cursor-not-allowed' : ''} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Archived Columns Management */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center mb-4 text-orange-600">
           <Archive className="mr-2" size={24} />
           <h2 className="text-xl font-bold text-gray-800">Quadros Arquivados</h2>
        </div>
        <p className="text-sm text-gray-600 mb-6">
           Gerencie quadros que foram ocultados da visualização principal. Você pode restaurá-los ou excluí-los permanentemente se estiverem vazios.
        </p>
        
        {archivedColumns.length === 0 ? (
            <p className="text-sm text-gray-400 italic bg-gray-50 p-4 rounded text-center">Nenhum quadro arquivado.</p>
        ) : (
            <ul className="divide-y divide-gray-200 border rounded-md">
                {archivedColumns.map(col => (
                    <li key={col.id} className="p-4 flex justify-between items-center hover:bg-gray-50">
                        <div className="flex items-center">
                            <div className={`w-3 h-3 rounded-full mr-3 ${col.color.replace('border-', 'bg-')}`}></div>
                            <span className="font-medium text-gray-700">{col.title}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                             <button
                                onClick={() => handleRestoreColumn(col.id)}
                                className="flex items-center px-3 py-1.5 text-xs font-medium text-green-700 bg-green-100 rounded-md hover:bg-green-200 transition"
                             >
                                <RotateCcw size={14} className="mr-1"/> Restaurar
                             </button>
                             <button
                                onClick={() => handleDeleteArchivedColumn(col.id)}
                                className="flex items-center px-3 py-1.5 text-xs font-medium text-red-700 bg-red-100 rounded-md hover:bg-red-200 transition"
                             >
                                <Trash2 size={14} className="mr-1"/> Excluir
                             </button>
                        </div>
                    </li>
                ))}
            </ul>
        )}
      </div>

      {/* Backup Section */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center mb-4 text-yellow-600">
           <AlertTriangle className="mr-2" size={24} />
           <h2 className="text-xl font-bold text-gray-800">Backup e Restauração</h2>
        </div>
        <p className="text-sm text-gray-600 mb-6">
          Exporte seus dados para garantir que você não perca informações importantes ou restaure um backup anterior.
        </p>

        <div className="flex flex-col sm:flex-row space-y-3 sm:space-y-0 sm:space-x-4">
          <button
            onClick={handleExport}
            className="flex items-center justify-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
          >
            <Download className="mr-2" size={18} />
            Exportar Dados (Backup)
          </button>

          <div className="relative">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept=".json"
              className="hidden"
            />
            <button
              onClick={handleImportClick}
              className="w-full flex items-center justify-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              <Upload className="mr-2" size={18} />
              Restaurar Backup
            </button>
          </div>
        </div>
      </div>

      {/* Database Configuration */}
      <div className="bg-white rounded-lg shadow p-6 border-l-4 border-blue-500">
        <h2 className="text-xl font-bold mb-4 text-gray-800 flex items-center">
          <Database className="mr-2 text-blue-600" size={24} />
          Banco de Dados (Persistência Cloud)
        </h2>
        <p className="text-gray-600 text-sm mb-4">
          A sincronização em nuvem está <strong>{dbConnected ? 'ATIVA' : 'INATIVA'}</strong>.
          <br/>
          <span className="text-xs text-gray-500">A configuração do banco de dados é gerenciada internamente pelo sistema para garantir a unificação dos dados.</span>
        </p>

        <div className="mt-6 border-t pt-4">
            <div className="flex justify-between items-center mb-2">
              <h3 className="text-sm font-bold text-gray-700">Script SQL de Instalação (Para Admins do DB)</h3>
              <button onClick={copySql} className="text-xs flex items-center text-blue-600 hover:underline">
                <Copy size={12} className="mr-1" /> Copiar SQL
              </button>
            </div>
            <pre className="bg-gray-800 text-gray-100 p-3 rounded text-xs overflow-x-auto h-40">
              {sqlScript}
            </pre>
            <p className="text-xs text-gray-500 mt-1">
              Use este script apenas se você estiver configurando um novo banco de dados Supabase do zero.
            </p>
        </div>
      </div>

      {/* ADMIN CREATE/EDIT MODAL */}
      {showEditModal && editingUser && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-gray-900">
                {isCreatingUser ? 'Novo Usuário' : 'Editar Usuário'}
              </h3>
              <button onClick={() => setShowEditModal(false)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={saveUserEdit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Nome</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Usuário (Login)</label>
                <input
                  type="text"
                  value={editUsername}
                  onChange={(e) => setEditUsername(e.target.value)}
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"
                  required
                />
              </div>
              <div className={`p-3 rounded border ${isCreatingUser ? 'bg-gray-50 border-gray-200' : 'bg-yellow-50 border-yellow-200'}`}>
                <label className={`block text-sm font-bold mb-1 ${isCreatingUser ? 'text-gray-700' : 'text-yellow-800'}`}>
                    {isCreatingUser ? 'Senha' : 'Redefinir Senha'}
                </label>
                <input
                  type="text"
                  value={editPassword}
                  onChange={(e) => setEditPassword(e.target.value)}
                  placeholder={isCreatingUser ? "Defina a senha inicial" : "Digite nova senha para alterar"}
                  className="block w-full border border-gray-300 rounded-md shadow-sm p-2 text-sm"
                  required={isCreatingUser}
                />
                {!isCreatingUser && <p className="text-xs text-yellow-600 mt-1">Deixe em branco para manter a senha atual do usuário.</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Função</label>
                <select
                  value={editRole}
                  onChange={(e) => setEditRole(e.target.value as UserRole)}
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"
                >
                  <option value="user">Usuário Padrão</option>
                  <option value="admin">Administrador</option>
                </select>
              </div>
              <div className="pt-4 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 border border-transparent rounded-md text-sm font-medium text-white hover:bg-indigo-700"
                >
                  {isCreatingUser ? 'Criar Usuário' : 'Salvar Alterações'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};