import React, { useState, useEffect } from 'react';
import { Objective, User, Task, Comment, KanbanColumn, DEFAULT_COLUMNS } from '../types';
import { storageService } from '../services/storageService';
import { geminiService } from '../services/geminiService';
import { Plus, Trash2, Users, CheckSquare, Square, X, Loader2, Layout, MoreHorizontal, BellRing, List, Filter, Sparkles, CheckCheck, AlertCircle, Edit2, Save, ListFilter, MessageSquare, Send, GripVertical, ChevronDown, RefreshCw, Archive, Pencil, Settings as SettingsIcon, AlertTriangle, User as UserIcon } from 'lucide-react';

interface KanbanBoardProps {
  currentUser: User;
}

const COLUMN_COLORS = [
  { name: 'Amarelo', border: 'border-yellow-400', bg: 'bg-yellow-400' },
  { name: 'Azul', border: 'border-blue-400', bg: 'bg-blue-400' },
  { name: 'Verde', border: 'border-green-400', bg: 'bg-green-400' },
  { name: 'Roxo', border: 'border-purple-400', bg: 'bg-purple-400' },
  { name: 'Rosa', border: 'border-pink-400', bg: 'bg-pink-400' },
  { name: 'Indigo', border: 'border-indigo-400', bg: 'bg-indigo-400' },
  { name: 'Laranja', border: 'border-orange-400', bg: 'bg-orange-400' },
  { name: 'Cinza', border: 'border-gray-400', bg: 'bg-gray-400' },
];

// --- ROBUST ACTION BUTTON COMPONENT ---
interface IconButtonProps {
  onClick: (e: React.MouseEvent) => void;
  icon: React.ElementType;
  isLoading?: boolean;
  variant?: 'neutral' | 'danger' | 'edit' | 'success' | 'warning';
  title: string;
  className?: string;
  disabled?: boolean;
}

const IconButton: React.FC<IconButtonProps> = ({ 
  onClick, 
  icon: Icon, 
  isLoading = false, 
  variant = 'neutral', 
  title, 
  className = '',
  disabled = false
}) => {
  const baseClasses = "p-2 rounded transition-all duration-200 flex items-center justify-center cursor-pointer relative";
  
  const variants = {
    neutral: "text-gray-400 hover:text-gray-600 hover:bg-gray-100",
    danger: "text-gray-400 hover:text-red-600 hover:bg-red-50",
    edit: "text-gray-400 hover:text-indigo-600 hover:bg-indigo-50",
    success: "text-gray-400 hover:text-green-600 hover:bg-green-50",
    warning: "text-gray-400 hover:text-orange-600 hover:bg-orange-50"
  };

  // Critical: Stop propagation immediately to prevent drag or parent click from interfering.
  const handleInteraction = (e: React.MouseEvent | React.PointerEvent) => {
    e.stopPropagation();
  };

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation(); // Ensure card click is not triggered
        if (!disabled && !isLoading) {
          onClick(e);
        }
      }}
      onMouseDown={handleInteraction}
      onPointerDown={handleInteraction}
      onMouseUp={handleInteraction}
      onDoubleClick={handleInteraction}
      disabled={disabled || isLoading}
      title={title}
      className={`${baseClasses} ${variants[variant]} ${className} ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
    >
      {isLoading ? (
        <Loader2 size={16} className="animate-spin text-current" />
      ) : (
        <Icon size={16} className="pointer-events-none" /> 
      )}
    </button>
  );
};

export const KanbanBoard: React.FC<KanbanBoardProps> = ({ currentUser }) => {
  // Data State
  const [objectives, setObjectives] = useState<Objective[]>([]);
  const [columns, setColumns] = useState<KanbanColumn[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);
  
  // View & Filter State
  const [viewMode, setViewMode] = useState<'board' | 'list'>('board');
  const [filterUserId, setFilterUserId] = useState<string>('all');
  const [taskFilter, setTaskFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);

  // UI Interaction State
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [draggedColumnId, setDraggedColumnId] = useState<string | null>(null);
  const [dragOverColumnId, setDragOverColumnId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  
  // Loading states
  const [deletingColumnId, setDeletingColumnId] = useState<string | null>(null);
  const [isDeletingObjective, setIsDeletingObjective] = useState(false); 

  // Modals
  const [showModal, setShowModal] = useState(false);
  const [showColumnModal, setShowColumnModal] = useState(false);
  const [objectiveToDelete, setObjectiveToDelete] = useState<Objective | null>(null);
  const [columnToDelete, setColumnToDelete] = useState<KanbanColumn | null>(null);

  // Objective Form
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [selectedSharedUsers, setSelectedSharedUsers] = useState<string[]>([]);
  const [currentTasks, setCurrentTasks] = useState<Task[]>([]);
  const [currentComments, setCurrentComments] = useState<Comment[]>([]);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newCommentText, setNewCommentText] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  // Column Management State
  const [editingColumnId, setEditingColumnId] = useState<string | null>(null);
  const [colFormTitle, setColFormTitle] = useState('');
  const [colFormColor, setColFormColor] = useState(COLUMN_COLORS[1].border); 

  useEffect(() => {
    loadData();
    storageService.updateLastActive(currentUser.id);
    const interval = setInterval(() => storageService.updateLastActive(currentUser.id), 60000);
    return () => clearInterval(interval);
  }, [currentUser]);

  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => setToastMessage(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  const loadData = async () => {
    setIsLoadingData(true);
    try {
      const [allObjs, loadedColumns, users] = await Promise.all([
        storageService.getObjectives(),
        storageService.getColumns(),
        storageService.getUsers()
      ]);

      const visibleObjs = allObjs.filter(o => 
        o.ownerId === currentUser.id || o.sharedWith.includes(currentUser.id)
      );
      
      setObjectives(visibleObjs);
      setColumns(loadedColumns.length > 0 ? loadedColumns : DEFAULT_COLUMNS);
      setAllUsers(users);
    } catch (e) {
      console.error("Failed to load board data", e);
      setToastMessage("Erro ao carregar dados.");
    } finally {
      setIsLoadingData(false);
    }
  };

  const activeColumns = columns.filter(c => !c.isArchived);

  const displayedObjectives = objectives.filter(obj => {
    const userMatch = filterUserId === 'all' 
      ? true 
      : (obj.ownerId === filterUserId || obj.sharedWith.includes(filterUserId));

    if (!userMatch) return false;

    if (taskFilter === 'all') return true;

    const totalTasks = obj.tasks?.length || 0;
    const completedTasks = obj.tasks?.filter(t => t.isCompleted).length || 0;
    const isAllCompleted = totalTasks > 0 && totalTasks === completedTasks;
    const hasPendingTasks = totalTasks > 0 && completedTasks < totalTasks;

    if (taskFilter === 'pending') return hasPendingTasks || totalTasks === 0;
    if (taskFilter === 'completed') return isAllCompleted;

    return true;
  });

  const isUserOnline = (user: User) => {
     if (!user.lastActiveAt) return false;
     return (Date.now() - user.lastActiveAt) < 300000;
  };

  // --- Drag & Drop ---
  const handleDragStart = (e: React.DragEvent, id: string) => {
    e.stopPropagation();
    setDraggedId(id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', id);
  };

  const handleColumnDragStart = (e: React.DragEvent, colId: string) => {
    setDraggedColumnId(colId);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('column-id', colId);
  };

  const handleDragOver = (e: React.DragEvent, columnId: string) => {
    e.preventDefault();
    if (dragOverColumnId !== columnId) {
      setDragOverColumnId(columnId);
    }
  };

  const handleDrop = async (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    setDragOverColumnId(null);
    
    if (draggedId) {
      const objToUpdate = objectives.find(o => o.id === draggedId);
      if (objToUpdate && objToUpdate.status !== targetId) {
        const updated: Objective = { ...objToUpdate, status: targetId };
        setObjectives(prev => prev.map(o => o.id === draggedId ? updated : o));
        try {
          await storageService.updateObjective(updated);
        } catch (error) {
          console.error("Failed to save move", error);
          setObjectives(prev => prev.map(o => o.id === draggedId ? objToUpdate : o));
          setToastMessage("Erro ao salvar a movimentação.");
        }
      }
      setDraggedId(null);
      return;
    }

    if (draggedColumnId) {
      if (draggedColumnId === targetId) {
        setDraggedColumnId(null);
        return;
      }
      const newCols = [...columns];
      const oldIndex = newCols.findIndex(c => c.id === draggedColumnId);
      const newIndex = newCols.findIndex(c => c.id === targetId);

      if (oldIndex !== -1 && newIndex !== -1) {
        const [movedCol] = newCols.splice(oldIndex, 1);
        newCols.splice(newIndex, 0, movedCol);
        setColumns(newCols);
        await storageService.saveColumns(newCols);
      }
      setDraggedColumnId(null);
    }
  };

  // --- CRUD: Column Management ---
  const resetColumnForm = () => {
    setEditingColumnId(null);
    setColFormTitle('');
    setColFormColor(COLUMN_COLORS[1].border);
  };

  const handleStartEditColumn = (col: KanbanColumn) => {
    setEditingColumnId(col.id);
    setColFormTitle(col.title);
    setColFormColor(col.color);
  };

  const handleSaveColumn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!colFormTitle.trim()) {
      alert("O nome do quadro não pode estar vazio.");
      return;
    }

    let updatedColumns = [...columns];

    const isDuplicate = columns.some(c => 
      !c.isArchived && 
      c.title.toLowerCase() === colFormTitle.trim().toLowerCase() && 
      c.id !== editingColumnId
    );

    if (isDuplicate) {
      alert("Já existe um quadro ativo com este nome. Por favor, escolha outro.");
      return;
    }

    if (editingColumnId) {
      updatedColumns = updatedColumns.map(c => 
        c.id === editingColumnId 
          ? { ...c, title: colFormTitle.trim(), color: colFormColor } 
          : c
      );
      setToastMessage('Quadro atualizado com sucesso!');
    } else {
      const newId = crypto.randomUUID(); 
      updatedColumns.push({
        id: newId,
        title: colFormTitle.trim(),
        color: colFormColor,
        isArchived: false,
        position: updatedColumns.length
      });
      setToastMessage('Quadro criado com sucesso!');
    }

    setColumns(updatedColumns);
    await storageService.saveColumns(updatedColumns);
    resetColumnForm();
  };

  const handleArchiveColumn = async (columnId: string, event: React.MouseEvent) => {
    if (deletingColumnId) return;

    if (!window.confirm('Deseja arquivar este quadro? Ele ficará oculto da visualização principal.')) {
        return;
    }

    setDeletingColumnId(columnId);
    try {
        const updatedColumns = columns.map(c => 
            c.id === columnId ? { ...c, isArchived: true } : c
        );
        setColumns(updatedColumns);
        await storageService.saveColumns(updatedColumns);
        setToastMessage("Quadro arquivado com sucesso.");
        if (editingColumnId === columnId) resetColumnForm();
    } catch (error) {
        console.error("Archive failed:", error);
        alert("Erro ao arquivar quadro.");
    } finally {
        setDeletingColumnId(null);
    }
  };

  const handleRequestDeleteColumn = async (columnId: string, event: React.MouseEvent) => {
    event.stopPropagation();
    event.preventDefault();

    if (deletingColumnId) return;

    const localItems = objectives.filter(o => o.status === columnId);
    if (localItems.length > 0) {
      alert(`AÇÃO NEGADA: Existem ${localItems.length} itens visíveis neste quadro. Remova ou mova todos os itens antes de excluir o quadro.`);
      return;
    }

    const col = columns.find(c => c.id === columnId);
    if (col) {
      setColumnToDelete(col);
    }
  };

  const confirmDeleteColumn = async () => {
    if (!columnToDelete) return;
    const columnId = columnToDelete.id;

    setDeletingColumnId(columnId);

    try {
      const allData = await storageService.getObjectives();
      const itemsInColumn = allData.filter(o => o.status === columnId);
      
      if (itemsInColumn.length > 0) {
        alert(`AÇÃO NEGADA PELA NUVEM: O banco de dados contém ${itemsInColumn.length} itens neste quadro (possivelmente de outros usuários). O quadro não pode ser excluído.`);
        setColumnToDelete(null);
        return;
      }

      await storageService.deleteColumn(columnId);
      setColumns(prev => prev.filter(c => c.id !== columnId));
      setToastMessage("Quadro excluído com sucesso.");
      
      if (editingColumnId === columnId) resetColumnForm();
    } catch (error) {
      console.error("Delete failed:", error);
      alert("Erro ao excluir quadro. Tente novamente.");
    } finally {
      setDeletingColumnId(null);
      setColumnToDelete(null);
    }
  };

  // --- Objective Management ---
  const handleSubmitObjective = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle) return;
    
    const defaultStatus = activeColumns.length > 0 ? activeColumns[0].id : 'Pendente';
    
    try {
        if (editingId) {
          const original = objectives.find(o => o.id === editingId);
          if (original) {
            const updated: Objective = {
              ...original,
              title: newTitle,
              description: newDesc,
              sharedWith: selectedSharedUsers,
              tasks: currentTasks,
              comments: currentComments
            };
            setObjectives(prev => prev.map(o => o.id === editingId ? updated : o));
            await storageService.updateObjective(updated);
            setToastMessage('Atualizado com sucesso!');
          }
        } else {
          const newObj: Objective = {
            id: crypto.randomUUID(),
            title: newTitle,
            description: newDesc,
            status: defaultStatus,
            ownerId: currentUser.id,
            sharedWith: selectedSharedUsers,
            tasks: currentTasks,
            comments: [],
            createdAt: Date.now()
          };
          setObjectives(prev => [...prev, newObj]);
          await storageService.addObjective(newObj);
          setToastMessage('Criado com sucesso!');
        }
        closeModal();
    } catch (error) {
        console.error(error);
        alert("Erro ao salvar objetivo.");
    }
  };

  // Trigger Delete Modal
  const handleDeleteObjective = (id: string, e: React.MouseEvent) => {
    e.stopPropagation(); 
    e.preventDefault();
    const obj = objectives.find(o => o.id === id);
    if (obj) {
        setObjectiveToDelete(obj);
    }
  };

  // Execute Delete
  const confirmDeleteObjective = async () => {
    if (!objectiveToDelete) return;
    setIsDeletingObjective(true);
    
    try {
      // Optimistic UI update
      setObjectives(prev => prev.filter(o => o.id !== objectiveToDelete.id));
      // Backend update
      await storageService.deleteObjective(objectiveToDelete.id);
      setToastMessage('Objetivo excluído com sucesso.');
    } catch (err) {
      console.error("Error deleting objective", err);
      setToastMessage('Erro ao excluir objetivo.');
      loadData(); // Revert
    } finally {
      setIsDeletingObjective(false);
      setObjectiveToDelete(null);
    }
  };

  // --- Helpers ---
  const closeModal = () => {
    setShowModal(false);
    setEditingId(null);
    setNewTitle('');
    setNewDesc('');
    setSelectedSharedUsers([]);
    setCurrentTasks([]);
    setCurrentComments([]);
  };

  const openCreateModal = () => {
    closeModal();
    setShowModal(true);
  };

  const openEditModal = (obj: Objective) => {
    setEditingId(obj.id);
    setNewTitle(obj.title);
    setNewDesc(obj.description);
    setSelectedSharedUsers(obj.sharedWith);
    setCurrentTasks(obj.tasks || []);
    setCurrentComments(obj.comments || []);
    setShowModal(true);
  };

  const handleAiGenerate = async () => {
    if (!newTitle) return;
    setIsGenerating(true);
    const text = await geminiService.enhanceObjective(newTitle);
    setNewDesc(text);
    setIsGenerating(false);
  };

  const handleAddTask = () => {
    if (!newTaskTitle.trim()) return;
    if (currentTasks.length >= 20) return alert('Limite de tarefas atingido.');
    setCurrentTasks([...currentTasks, { id: crypto.randomUUID(), title: newTaskTitle, isCompleted: false }]);
    setNewTaskTitle('');
  };

  const handleToggleAllTasksInModal = () => {
    const allDone = currentTasks.every(t => t.isCompleted);
    setCurrentTasks(currentTasks.map(t => ({ ...t, isCompleted: !allDone })));
  };

  const handleToggleAllTasksOnCard = async (e: React.MouseEvent, obj: Objective) => {
    if (!obj.tasks?.length) return;
    const allDone = obj.tasks.every(t => t.isCompleted);
    const updatedTasks = obj.tasks.map(t => ({ ...t, isCompleted: !allDone }));
    const updatedObj = { ...obj, tasks: updatedTasks };
    
    setObjectives(prev => prev.map(o => o.id === obj.id ? updatedObj : o));
    await storageService.updateObjective(updatedObj);
  };

  const handleAddComment = () => {
    if (!newCommentText.trim()) return;
    const newComment: Comment = {
      id: crypto.randomUUID(),
      userId: currentUser.id,
      content: newCommentText.trim(),
      createdAt: Date.now()
    };
    setCurrentComments([...currentComments, newComment]);
    setNewCommentText('');
  };

  const handleDeleteComment = (commentId: string) => {
    if (window.confirm("Apagar comentário?")) {
      setCurrentComments(currentComments.filter(c => c.id !== commentId));
    }
  };

  // --- Renders ---
  const renderColumn = (column: KanbanColumn) => {
    const items = displayedObjectives.filter(o => o.status === column.id);
    const isDragOver = dragOverColumnId === column.id;
    const isDeleting = deletingColumnId === column.id;
    const isBeingDragged = draggedColumnId === column.id;

    return (
      <div 
        key={column.id}
        draggable
        onDragStart={(e) => handleColumnDragStart(e, column.id)}
        onDragOver={(e) => handleDragOver(e, column.id)}
        onDrop={(e) => handleDrop(e, column.id)}
        className={`flex-1 min-w-[320px] rounded-lg p-4 border flex flex-col h-full transition-all duration-200
          ${isDragOver ? 'bg-indigo-50 border-indigo-300 ring-2 ring-indigo-200' : 'bg-gray-100 border-gray-200'}
          ${isBeingDragged ? 'opacity-40 border-dashed border-gray-400' : ''}
        `}
      >
        <div className="flex justify-between items-center mb-4 relative z-10 cursor-grab active:cursor-grabbing">
          <div className="flex items-center font-semibold text-gray-700">
            <GripVertical size={18} className="text-gray-400 mr-2" />
            <span className={`w-3 h-3 rounded-full mr-2 border-2 ${column.color || 'border-gray-400'} bg-white`}></span>
            {column.title}
            <span className="ml-2 bg-gray-200 text-gray-600 text-xs px-2 py-0.5 rounded-full">{items.length}</span>
          </div>

          <div className="flex items-center gap-1">
            <IconButton 
              onClick={(e) => handleArchiveColumn(column.id, e)}
              icon={Archive}
              isLoading={isDeleting && deletingColumnId === column.id}
              variant="warning"
              title="Arquivar (Ocultar)"
            />
            <IconButton 
              onClick={(e) => handleRequestDeleteColumn(column.id, e)}
              icon={Trash2}
              title="Excluir Quadro (Se vazio)"
              variant="danger"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto space-y-3 min-h-[100px] custom-scrollbar pr-1">
          {items.map(obj => {
            const owner = allUsers.find(u => u.id === obj.ownerId);
            const completedCount = obj.tasks?.filter(t => t.isCompleted).length || 0;
            const totalCount = obj.tasks?.length || 0;
            const progress = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;
            const commentCount = obj.comments?.length || 0;

            return (
              <div 
                key={obj.id}
                draggable
                onDragStart={(e) => handleDragStart(e, obj.id)}
                onClick={() => openEditModal(obj)}
                className={`bg-white p-4 rounded-lg shadow-sm border border-gray-200 cursor-pointer relative group
                    ${draggedId === obj.id ? 'opacity-50 border-dashed border-indigo-400' : ''}
                    hover:shadow-xl hover:-translate-y-1 transition-all duration-300 ease-in-out
                `}
              >
                <div className="flex justify-between items-start mb-2">
                  <h4 className="font-medium text-gray-800 line-clamp-2 pr-20">{obj.title}</h4>
                  
                  <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-white/90 backdrop-blur-sm rounded-lg p-1 shadow-sm border border-gray-100 z-20">
                    <IconButton 
                      onClick={() => openEditModal(obj)}
                      icon={Pencil}
                      variant="edit"
                      title="Editar detalhes do objetivo"
                    />
                    <IconButton 
                      onClick={(e) => handleDeleteObjective(obj.id, e)}
                      icon={X}
                      variant="danger"
                      title="Excluir objetivo permanentemente"
                    />
                  </div>
                </div>
                
                {obj.description && <p className="text-sm text-gray-500 mb-3 line-clamp-2">{obj.description}</p>}

                {totalCount > 0 && (
                  <div className="mb-3">
                    <div className="flex justify-between text-xs text-gray-500 mb-1">
                      <span>Progresso</span>
                      <div className="flex items-center gap-2">
                        <span>{completedCount}/{totalCount}</span>
                        <IconButton
                           onClick={(e) => handleToggleAllTasksOnCard(e, obj)}
                           icon={CheckCheck}
                           title="Alternar status de todas as tarefas (Concluir/Reabrir)"
                           className="p-1"
                        />
                      </div>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-1.5">
                       <div className={`h-1.5 rounded-full transition-all duration-500 ${progress === 100 ? 'bg-green-500' : 'bg-indigo-500'}`} style={{ width: `${progress}%` }} />
                    </div>
                  </div>
                )}

                <div className="flex justify-between items-center text-xs mt-3 pt-3 border-t border-gray-50">
                   <div className="flex items-center gap-2 text-gray-500">
                      {owner?.avatarUrl 
                        ? <img src={owner.avatarUrl} className="w-5 h-5 rounded-full" alt="" />
                        : <div className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">{owner?.name.charAt(0)}</div>
                      }
                      <span className="truncate max-w-[80px]">{owner?.name}</span>
                   </div>
                   <div className="flex gap-2">
                     {commentCount > 0 && (
                       <div className="flex items-center text-gray-400" title="Comentários">
                          <MessageSquare size={12} className="mr-1"/> {commentCount}
                       </div>
                     )}
                     {obj.sharedWith.length > 0 && (
                        <div className="flex items-center text-indigo-500" title="Compartilhado">
                           <Users size={12} className="mr-1"/> {obj.sharedWith.length}
                        </div>
                     )}
                   </div>
                </div>
              </div>
            );
          })}
          {items.length === 0 && (
            <div className="flex flex-col items-center justify-center h-24 border-2 border-dashed border-gray-200 rounded-lg text-gray-400">
                <span className="text-xs">Vazio</span>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderListView = () => (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Título</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Quadro</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Progresso</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Dono</th>
            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Ações</th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {displayedObjectives.length === 0 ? (
             <tr><td colSpan={5} className="px-6 py-4 text-center text-sm text-gray-500">Nenhum item.</td></tr>
          ) : (
             displayedObjectives.map(obj => {
                const owner = allUsers.find(u => u.id === obj.ownerId);
                const total = obj.tasks?.length || 0;
                const done = obj.tasks?.filter(t => t.isCompleted).length || 0;
                const statusCol = columns.find(c => c.id === obj.status);

                return (
                  <tr key={obj.id} onClick={() => openEditModal(obj)} className="hover:bg-gray-50 cursor-pointer group">
                    <td className="px-6 py-4">
                       <div className="text-sm font-medium text-gray-900">{obj.title}</div>
                       <div className="text-sm text-gray-500 truncate max-w-xs">{obj.description}</div>
                    </td>
                    <td className="px-6 py-4">
                        <span className="px-2 py-1 text-xs rounded-full bg-gray-100 border flex items-center w-fit gap-2">
                            <div className={`w-2 h-2 rounded-full ${statusCol?.color.replace('border-', 'bg-') || 'bg-gray-400'}`}></div>
                            {statusCol ? statusCol.title : obj.status}
                        </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">{total > 0 ? `${done}/${total}` : '-'}</td>
                    <td className="px-6 py-4 text-sm text-gray-500">{owner?.name}</td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <IconButton 
                          onClick={() => openEditModal(obj)}
                          icon={Pencil}
                          variant="edit"
                          title="Editar detalhes do objetivo"
                        />
                        <IconButton 
                          onClick={(e) => handleDeleteObjective(obj.id, e)}
                          icon={X}
                          variant="danger"
                          title="Excluir objetivo permanentemente"
                        />
                      </div>
                    </td>
                  </tr>
                );
             })
          )}
        </tbody>
      </table>
    </div>
  );

  if (isLoadingData) return <div className="flex justify-center items-center h-64"><Loader2 className="animate-spin text-indigo-600" size={32} /></div>;

  return (
    <div className="h-full flex flex-col" onClick={() => setIsUserMenuOpen(false)}>
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 space-y-4 sm:space-y-0">
         <div className="flex items-center space-x-4">
            <h1 className="text-2xl font-bold text-gray-800">Quadro de Objetivos</h1>
            <div className="bg-white border rounded-lg p-1 flex items-center space-x-1">
              <button onClick={() => setViewMode('board')} className={`p-1.5 rounded ${viewMode === 'board' ? 'bg-indigo-100 text-indigo-600' : 'text-gray-400 hover:bg-gray-50'}`}><Layout size={18} /></button>
              <button onClick={() => setViewMode('list')} className={`p-1.5 rounded ${viewMode === 'list' ? 'bg-indigo-100 text-indigo-600' : 'text-gray-400 hover:bg-gray-50'}`}><List size={18} /></button>
            </div>
         </div>
         <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
               <button 
                 onClick={(e) => { e.stopPropagation(); setIsUserMenuOpen(!isUserMenuOpen); }}
                 className="flex items-center bg-white border rounded-md px-3 py-2 text-sm text-gray-600 hover:border-indigo-400 transition min-w-[180px] justify-between"
               >
                 <div className="flex items-center">
                   <Filter size={16} className="mr-2 text-gray-400" />
                   <span>{filterUserId === 'all' ? 'Todos os Usuários' : allUsers.find(u => u.id === filterUserId)?.name}</span>
                 </div>
                 <ChevronDown size={14} className="ml-2 text-gray-400" />
               </button>
               
               {isUserMenuOpen && (
                 <div className="absolute top-full left-0 mt-1 w-full min-w-[220px] bg-white border border-gray-200 rounded-md shadow-lg z-30 max-h-60 overflow-y-auto">
                    <div 
                      onClick={() => setFilterUserId('all')}
                      className={`px-3 py-2 text-sm cursor-pointer hover:bg-gray-50 flex items-center ${filterUserId === 'all' ? 'bg-indigo-50 text-indigo-700' : 'text-gray-700'}`}
                    >
                       Todos os Usuários
                    </div>
                    {allUsers.map(u => {
                       const online = isUserOnline(u);
                       return (
                         <div 
                           key={u.id}
                           onClick={() => setFilterUserId(u.id)}
                           className={`px-3 py-2 text-sm cursor-pointer hover:bg-gray-50 flex items-center justify-between ${filterUserId === u.id ? 'bg-indigo-50 text-indigo-700' : 'text-gray-700'}`}
                         >
                            <span>{u.name}</span>
                            <span 
                              className={`w-2.5 h-2.5 rounded-full ${online ? 'bg-green-500' : 'bg-yellow-400'} ring-1 ring-white shadow-sm`}
                              title={online ? 'Online' : 'Offline'}
                            ></span>
                         </div>
                       );
                    })}
                 </div>
               )}
            </div>

            <div className="flex items-center bg-white border rounded-md px-3 py-2 text-sm text-gray-600">
                 <ListFilter size={16} className="mr-2 text-gray-400" />
                 <select value={taskFilter} onChange={(e) => setTaskFilter(e.target.value as any)} className="bg-transparent outline-none cursor-pointer">
                    <option value="all">Todas as Tarefas</option>
                    <option value="pending">Pendentes</option>
                    <option value="completed">Concluídas</option>
                 </select>
            </div>

            <button onClick={() => { resetColumnForm(); setShowColumnModal(true); }} className="flex items-center px-4 py-2 text-gray-600 bg-white border rounded-lg hover:bg-gray-50 text-sm font-medium shadow-sm">
              <MoreHorizontal className="mr-2" size={18} /> Gerenciar Quadros
            </button>
            <button onClick={openCreateModal} className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm font-medium shadow-sm">
              <Plus className="mr-2" size={18} /> Novo Objetivo
            </button>
         </div>
      </div>

      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-gray-800 text-white px-6 py-3 rounded-lg shadow-lg flex items-center animate-bounce-in">
          <BellRing size={18} className="mr-3 text-green-400" /> <span className="font-medium">{toastMessage}</span>
        </div>
      )}

      {/* Main View */}
      <div className="flex-1 overflow-x-auto pb-4">
        {viewMode === 'board' ? (
           <div className="flex space-x-6 min-w-full pb-4 items-stretch h-full">
             {activeColumns.map(col => renderColumn(col))}
             <div className="min-w-[50px] flex items-center justify-center">
                 <button onClick={() => { resetColumnForm(); setShowColumnModal(true); }} className="w-12 h-full min-h-[200px] rounded-lg border-2 border-dashed border-gray-300 text-gray-400 hover:border-indigo-400 hover:text-indigo-500 hover:bg-indigo-50 transition flex items-center justify-center" title="Adicionar Quadro">
                    <Plus size={24} />
                 </button>
             </div>
           </div>
        ) : renderListView()}
      </div>

      {/* Objective Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
             <div className="p-6 border-b flex justify-between items-center bg-gray-50">
                <h2 className="text-xl font-bold text-gray-800">{editingId ? 'Editar' : 'Novo'} Objetivo</h2>
                <button onClick={closeModal} className="text-gray-400 hover:text-gray-600"><X size={24}/></button>
             </div>
             <div className="p-6 overflow-y-auto custom-scrollbar">
               <form id="objForm" onSubmit={handleSubmitObjective} className="space-y-6">
                 <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Título</label>
                    <input type="text" required value={newTitle} onChange={(e) => setNewTitle(e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="Ex: Meta de Vendas"/>
                 </div>
                 <div>
                    <div className="flex justify-between items-end mb-1">
                       <label className="block text-sm font-medium text-gray-700">Descrição</label>
                       <button type="button" onClick={handleAiGenerate} disabled={isGenerating || !newTitle} className="flex items-center text-xs px-2 py-1 bg-purple-100 text-purple-700 rounded-full hover:bg-purple-200 disabled:opacity-50">
                          {isGenerating ? <Loader2 className="animate-spin mr-1" size={12}/> : <Sparkles className="mr-1" size={12} />} Melhorar com IA
                       </button>
                    </div>
                    <textarea value={newDesc} onChange={(e) => setNewDesc(e.target.value)} rows={3} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="Detalhes..."/>
                 </div>
                 
                 <div className="bg-gray-50 p-4 rounded-lg border">
                    <div className="flex justify-between items-center mb-3">
                        <label className="text-sm font-semibold flex items-center"><CheckSquare className="mr-2" size={16}/> Tarefas ({currentTasks.length}/20)</label>
                        {currentTasks.length > 0 && <button type="button" onClick={handleToggleAllTasksInModal} className="text-xs bg-white border px-2 py-1 rounded hover:bg-gray-50">Alternar Todas</button>}
                    </div>
                    <div className="flex space-x-2 mb-3">
                       <input type="text" value={newTaskTitle} onChange={(e) => setNewTaskTitle(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddTask())} placeholder="Nova tarefa..." className="flex-1 px-3 py-2 border rounded-md text-sm"/>
                       <button type="button" onClick={handleAddTask} disabled={currentTasks.length >= 20} className="px-3 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:opacity-50"><Plus size={18}/></button>
                    </div>
                    <ul className="space-y-2 max-h-40 overflow-y-auto custom-scrollbar">
                       {currentTasks.map(t => (
                          <li key={t.id} className="flex items-center justify-between bg-white p-2 rounded border shadow-sm transition-all duration-200">
                             <div className="flex items-center space-x-2">
                                <button type="button" onClick={() => setCurrentTasks(currentTasks.map(x => x.id === t.id ? {...x, isCompleted: !x.isCompleted} : x))} className="text-gray-400 hover:text-indigo-600 transition-transform duration-200 active:scale-90">
                                   {t.isCompleted ? <CheckSquare className="text-green-500" size={18}/> : <Square size={18}/>}
                                </button>
                                <span className={`text-sm transition-all duration-200 ${t.isCompleted ? 'line-through text-gray-400' : 'text-gray-700'}`}>{t.title}</span>
                             </div>
                             <button type="button" onClick={() => setCurrentTasks(currentTasks.filter(x => x.id !== t.id))} className="text-gray-300 hover:text-red-500"><X size={16}/></button>
                          </li>
                       ))}
                    </ul>
                 </div>

                 <div className="bg-blue-50/50 p-4 rounded-lg border border-blue-100">
                    <label className="text-sm font-semibold flex items-center mb-3 text-blue-800">
                      <MessageSquare className="mr-2" size={16}/> Comentários ({currentComments.length})
                    </label>
                    <div className="space-y-3 mb-3 max-h-60 overflow-y-auto custom-scrollbar pr-1 flex flex-col p-1">
                      {currentComments.length === 0 ? (
                        <p className="text-xs text-gray-400 italic text-center my-4">Nenhum comentário ainda. Seja o primeiro!</p>
                      ) : (
                        currentComments.map(comment => {
                           const author = allUsers.find(u => u.id === comment.userId);
                           const isMyComment = comment.userId === currentUser.id;
                           return (
                             <div key={comment.id} className={`relative flex flex-col text-sm p-3 rounded-2xl max-w-[85%] shadow-sm group ${
                                isMyComment 
                                  ? 'self-end bg-indigo-100 text-indigo-900 rounded-tr-none ml-8' 
                                  : 'self-start bg-white border border-gray-200 text-gray-800 rounded-tl-none mr-8'
                             }`}>
                                <div className="flex justify-between items-center mb-1 gap-3">
                                  <span className={`font-bold text-xs flex items-center ${isMyComment ? 'text-indigo-700' : 'text-gray-900'}`}>
                                    {author?.name || 'Desconhecido'}
                                    {isMyComment && <UserIcon size={12} className="ml-1 opacity-60" />}
                                  </span>
                                  <span className="text-[10px] opacity-50">
                                    {new Date(comment.createdAt).toLocaleDateString(undefined, {day: '2-digit', month: '2-digit'})}
                                  </span>
                                </div>
                                <p className="whitespace-pre-wrap leading-snug">{comment.content}</p>
                                
                                {isMyComment && (
                                   <button 
                                     type="button" 
                                     onClick={() => handleDeleteComment(comment.id)} 
                                     className="self-end mt-1 text-[10px] text-red-400 hover:text-red-600 font-medium hover:underline opacity-0 group-hover:opacity-100 transition-opacity"
                                   >
                                     Excluir
                                   </button>
                                )}
                             </div>
                           );
                        })
                      )}
                    </div>
                    <div className="flex gap-2">
                       <input 
                         type="text" 
                         value={newCommentText} 
                         onChange={(e) => setNewCommentText(e.target.value)} 
                         onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddComment())} 
                         placeholder="Escreva um comentário..." 
                         className="flex-1 px-3 py-2 border rounded-md text-sm outline-none focus:ring-1 focus:ring-blue-500"
                       />
                       <button 
                         type="button" 
                         onClick={handleAddComment}
                         disabled={!newCommentText.trim()}
                         className="p-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
                       >
                         <Send size={16} />
                       </button>
                    </div>
                 </div>

                 <div>
                   <label className="block text-sm font-medium text-gray-700 mb-2"><Users className="inline mr-1" size={16}/> Compartilhar</label>
                   <div className="grid grid-cols-2 gap-2">
                      {allUsers.filter(u => u.id !== currentUser.id).map(u => (
                         <div key={u.id} onClick={() => setSelectedSharedUsers(prev => prev.includes(u.id) ? prev.filter(id => id !== u.id) : [...prev, u.id])} 
                              className={`cursor-pointer px-3 py-2 rounded border text-sm flex justify-between ${selectedSharedUsers.includes(u.id) ? 'bg-indigo-50 border-indigo-500 text-indigo-700' : 'bg-white hover:bg-gray-50'}`}>
                            <span className="truncate">{u.name}</span>
                            {selectedSharedUsers.includes(u.id) && <CheckSquare size={16}/>}
                         </div>
                      ))}
                   </div>
                 </div>
               </form>
             </div>
             <div className="p-6 border-t bg-gray-50 flex justify-end space-x-3">
                <button type="button" onClick={closeModal} className="px-4 py-2 text-gray-700 font-medium hover:text-gray-900">Cancelar</button>
                <button type="submit" form="objForm" className="px-6 py-2 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 shadow-sm">Salvar</button>
             </div>
          </div>
        </div>
      )}

      {/* CRUD: Manage Columns Modal */}
      {showColumnModal && (
         <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
               <div className="p-6 border-b flex justify-between items-center bg-gray-50">
                  <h3 className="text-xl font-bold text-gray-800">Gerenciar Quadros</h3>
                  <button onClick={() => setShowColumnModal(false)} className="text-gray-400 hover:text-gray-600"><X size={24}/></button>
               </div>

               <div className="p-6 overflow-y-auto bg-white flex-1">
                  <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Quadros Ativos</h4>
                  
                  <ul className="space-y-3">
                    {activeColumns.map(col => {
                      const isDeleting = deletingColumnId === col.id;
                      const isEditing = editingColumnId === col.id;
                      return (
                        <li key={col.id} className={`flex justify-between items-center p-3 rounded-lg border transition ${isEditing ? 'bg-indigo-50 border-indigo-300' : 'bg-gray-50 border-gray-100 hover:border-indigo-200'}`}>
                          <div className="flex items-center gap-3">
                              <div className={`w-4 h-4 rounded-full ${col.color.replace('border-', 'bg-')}`}></div>
                              <span className="font-medium text-gray-700">{col.title}</span>
                          </div>
                          <div className="flex items-center gap-2">
                              <IconButton 
                                onClick={() => handleStartEditColumn(col)}
                                icon={Edit2}
                                title="Editar Quadro"
                                variant="edit"
                                disabled={isDeleting}
                              />
                              <IconButton 
                                onClick={(e) => handleArchiveColumn(col.id, e)}
                                icon={Archive}
                                isLoading={isDeleting}
                                title="Arquivar (Ocultar)"
                                variant="warning"
                              />
                              <IconButton 
                                onClick={(e) => handleRequestDeleteColumn(col.id, e)}
                                icon={Trash2}
                                isLoading={isDeleting}
                                title="Excluir Permanentemente"
                                variant="danger"
                              />
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                  {activeColumns.length === 0 && <p className="text-center text-gray-400 text-sm py-4">Nenhum quadro ativo.</p>}
                  
                  <div className="mt-6 p-3 bg-blue-50 border border-blue-100 rounded text-xs text-blue-700 flex gap-2">
                    <AlertCircle size={16} className="flex-shrink-0" />
                    <p>
                      Use o botão <strong>Arquivar</strong> para ocultar o quadro da visualização principal.
                      Use <strong>Excluir</strong> para remover permanentemente (somente se estiver vazio).
                    </p>
                  </div>
               </div>

               <div className="p-6 bg-gray-50 border-t">
                  <h4 className="text-sm font-bold text-gray-700 mb-3 flex items-center justify-between">
                     <span>{editingColumnId ? 'Editar Quadro' : 'Adicionar Novo Quadro'}</span>
                     {editingColumnId && (
                       <button onClick={resetColumnForm} className="flex items-center text-xs text-indigo-600 hover:underline">
                         <RefreshCw size={12} className="mr-1"/> Cancelar Edição
                       </button>
                     )}
                  </h4>
                  <form onSubmit={handleSaveColumn} className="space-y-4">
                     <div>
                        <label className="block text-xs text-gray-500 mb-1">Nome do Quadro</label>
                        <div className="flex gap-2">
                          <input 
                             type="text" 
                             value={colFormTitle}
                             onChange={(e) => setColFormTitle(e.target.value)}
                             placeholder="Ex: Planejamento"
                             className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                             required
                          />
                        </div>
                     </div>

                     <div>
                        <label className="block text-xs text-gray-500 mb-2">Cor de Destaque</label>
                        <div className="flex flex-wrap gap-2">
                          {COLUMN_COLORS.map(color => (
                             <button
                                type="button"
                                key={color.name}
                                onClick={() => setColFormColor(color.border)}
                                className={`w-8 h-8 rounded-full border-2 transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-indigo-500
                                   ${color.bg} ${colFormColor === color.border ? 'ring-2 ring-offset-2 ring-gray-400 scale-110 border-white' : 'border-transparent'}
                                `}
                                title={color.name}
                             />
                          ))}
                        </div>
                     </div>

                     <div className="flex gap-2 pt-2">
                        {editingColumnId && (
                           <button 
                              type="button"
                              onClick={resetColumnForm}
                              className="px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50"
                           >
                              Cancelar
                           </button>
                        )}
                        <button 
                           type="submit"
                           className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm font-medium shadow-sm flex items-center justify-center gap-2"
                        >
                           {editingColumnId ? <Save size={16}/> : <Plus size={16}/>}
                           {editingColumnId ? 'Salvar Alterações' : 'Criar Quadro'}
                        </button>
                     </div>
                  </form>
               </div>
            </div>
         </div>
      )}

      {/* DELETE OBJECTIVE CONFIRMATION MODAL */}
      {objectiveToDelete && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-6 flex flex-col items-center text-center">
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mb-4">
                <AlertTriangle className="text-red-600" size={24} />
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">Excluir Objetivo</h3>
              <p className="text-sm text-gray-500 mb-6">
                Tem certeza que deseja excluir permanentemente o objetivo:
                <br/>
                <span className="font-semibold text-gray-800 block mt-1">"{objectiveToDelete.title}"</span>
                <br/>
                Esta ação não poderá ser desfeita.
              </p>
              
              <div className="flex space-x-3 w-full">
                <button 
                  onClick={() => setObjectiveToDelete(null)}
                  className="flex-1 px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium transition"
                  disabled={isDeletingObjective}
                >
                  Cancelar
                </button>
                <button 
                  onClick={confirmDeleteObjective}
                  disabled={isDeletingObjective}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium shadow-sm transition flex justify-center items-center"
                >
                  {isDeletingObjective ? <Loader2 className="animate-spin mr-2" size={16} /> : null}
                  Sim, Excluir
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DELETE COLUMN CONFIRMATION MODAL */}
      {columnToDelete && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-6 flex flex-col items-center text-center">
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mb-4">
                <AlertTriangle className="text-red-600" size={24} />
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">Excluir Quadro</h3>
              <p className="text-sm text-gray-500 mb-6">
                Tem certeza que deseja excluir permanentemente o quadro:
                <br/>
                <span className="font-semibold text-gray-800 block mt-1">"{columnToDelete.title}"</span>
                <br/>
                <span className="text-xs text-red-500">Esta ação só é permitida se o quadro estiver vazio.</span>
              </p>
              
              <div className="flex space-x-3 w-full">
                <button 
                  onClick={() => setColumnToDelete(null)}
                  className="flex-1 px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium transition"
                >
                  Cancelar
                </button>
                <button 
                  onClick={confirmDeleteColumn}
                  disabled={deletingColumnId === columnToDelete.id}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium shadow-sm transition flex justify-center items-center"
                >
                  {deletingColumnId === columnToDelete.id ? <Loader2 className="animate-spin mr-2" size={16} /> : null}
                  Sim, Excluir
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};