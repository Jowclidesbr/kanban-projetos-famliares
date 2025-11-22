import React, { useState, useEffect } from 'react';
import { Objective, Status, User } from '../types';
import { storageService } from '../services/storageService';
import { geminiService } from '../services/geminiService';
import { Plus, Trash2, UserPlus, Wand2, Users, AlertCircle, Pencil } from 'lucide-react';

interface KanbanBoardProps {
  currentUser: User;
}

export const KanbanBoard: React.FC<KanbanBoardProps> = ({ currentUser }) => {
  const [objectives, setObjectives] = useState<Objective[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [draggedId, setDraggedId] = useState<string | null>(null);

  // Form State for Create/Edit
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [selectedSharedUsers, setSelectedSharedUsers] = useState<string[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    loadData();
  }, [currentUser]);

  const loadData = () => {
    const allObjs = storageService.getObjectives();
    // Filter: Show if owner OR shared with user
    const visibleObjs = allObjs.filter(o => 
      o.ownerId === currentUser.id || o.sharedWith.includes(currentUser.id)
    );
    setObjectives(visibleObjs);
    setAllUsers(storageService.getUsers());
  };

  // Drag & Drop Handlers
  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDraggedId(id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, newStatus: Status) => {
    e.preventDefault();
    if (!draggedId) return;

    const objToUpdate = objectives.find(o => o.id === draggedId);
    if (objToUpdate) {
      const updated: Objective = { ...objToUpdate, status: newStatus };
      storageService.updateObjective(updated);
      
      // Optimistic update
      setObjectives(prev => prev.map(o => o.id === draggedId ? updated : o));
    }
    setDraggedId(null);
  };

  // Actions
  const handleDelete = (id: string) => {
    if (window.confirm('Tem certeza que deseja excluir este objetivo?')) {
      storageService.deleteObjective(id);
      setObjectives(prev => prev.filter(o => o.id !== id));
    }
  };

  const openCreateModal = () => {
    setEditingId(null);
    setNewTitle('');
    setNewDesc('');
    setSelectedSharedUsers([]);
    setShowModal(true);
  };

  const openEditModal = (obj: Objective) => {
    setEditingId(obj.id);
    setNewTitle(obj.title);
    setNewDesc(obj.description);
    setSelectedSharedUsers(obj.sharedWith);
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle) return;

    if (editingId) {
      // Update existing
      const originalObj = objectives.find(o => o.id === editingId);
      if (originalObj) {
        const updatedObj: Objective = {
          ...originalObj,
          title: newTitle,
          description: newDesc,
          sharedWith: selectedSharedUsers,
        };
        storageService.updateObjective(updatedObj);
        setObjectives(prev => prev.map(o => o.id === editingId ? updatedObj : o));
      }
    } else {
      // Create new
      const newObj: Objective = {
        id: crypto.randomUUID(),
        title: newTitle,
        description: newDesc,
        status: Status.PENDING,
        ownerId: currentUser.id,
        sharedWith: selectedSharedUsers,
        createdAt: Date.now(),
      };
      storageService.addObjective(newObj);
      setObjectives(prev => [...prev, newObj]);
    }

    // Reset & Close
    setShowModal(false);
    setEditingId(null);
    setNewTitle('');
    setNewDesc('');
    setSelectedSharedUsers([]);
  };

  const handleAiGenerate = async () => {
    if (!newTitle) return;
    setIsGenerating(true);
    const description = await geminiService.enhanceObjective(newTitle);
    setNewDesc(description);
    setIsGenerating(false);
  };

  const toggleUserShare = (userId: string) => {
    if (selectedSharedUsers.includes(userId)) {
      setSelectedSharedUsers(prev => prev.filter(id => id !== userId));
    } else {
      setSelectedSharedUsers(prev => [...prev, userId]);
    }
  };

  // Render Column
  const renderColumn = (title: string, status: Status, colorClass: string) => {
    const items = objectives.filter(o => o.status === status);
    
    return (
      <div 
        className="flex-1 min-w-[300px] bg-gray-100 rounded-lg p-4 border border-gray-200 flex flex-col h-full"
        onDragOver={handleDragOver}
        onDrop={(e) => handleDrop(e, status)}
      >
        <div className={`flex items-center justify-between mb-4 pb-2 border-b-2 ${colorClass}`}>
          <h3 className="font-semibold text-gray-700 uppercase tracking-wide text-sm">
            {title} <span className="ml-2 text-xs bg-gray-200 text-gray-600 py-0.5 px-2 rounded-full">{items.length}</span>
          </h3>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto min-h-[200px]">
          {items.map(obj => {
            const owner = allUsers.find(u => u.id === obj.ownerId);
            const isOwner = obj.ownerId === currentUser.id;

            return (
              <div
                key={obj.id}
                draggable
                onDragStart={(e) => handleDragStart(e, obj.id)}
                className="bg-white p-4 rounded-md shadow-sm border border-gray-100 hover:shadow-md cursor-grab active:cursor-grabbing transition-all group relative"
              >
                <div className="flex justify-between items-start">
                  <h4 className="font-medium text-gray-800 mb-1 pr-8">{obj.title}</h4>
                  {isOwner && (
                    <div className="absolute top-3 right-3 flex space-x-1 opacity-0 group-hover:opacity-100 transition-opacity bg-white/80 rounded-md p-1">
                      <button 
                        onClick={() => openEditModal(obj)}
                        className="text-gray-500 hover:text-indigo-600 p-1 rounded hover:bg-indigo-50"
                        title="Editar"
                      >
                        <Pencil size={14} />
                      </button>
                      <button 
                        onClick={() => handleDelete(obj.id)}
                        className="text-gray-500 hover:text-red-600 p-1 rounded hover:bg-red-50"
                        title="Excluir"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </div>
                
                <p className="text-sm text-gray-500 line-clamp-3 mb-3">{obj.description}</p>

                <div className="flex items-center justify-between pt-2 border-t border-gray-50 mt-2">
                  <div className="flex items-center text-xs text-gray-500">
                    <span className="font-medium mr-1">Responsável:</span>
                    {owner?.name || 'Desconhecido'}
                  </div>
                  
                  {obj.sharedWith.length > 0 && (
                    <div className="flex items-center text-xs text-indigo-500 bg-indigo-50 px-2 py-1 rounded-full" title="Compartilhado">
                      <Users size={12} className="mr-1" />
                      {obj.sharedWith.length}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          {items.length === 0 && (
            <div className="text-center text-gray-400 py-8 text-sm border-2 border-dashed border-gray-200 rounded-lg">
              Arraste itens para cá
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="h-full">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Meus Objetivos</h1>
        <button
          onClick={openCreateModal}
          className="flex items-center space-x-2 bg-emerald-600 text-white px-4 py-2 rounded-md hover:bg-emerald-700 transition shadow-sm"
        >
          <Plus size={20} />
          <span>Novo Objetivo</span>
        </button>
      </div>

      <div className="flex gap-6 overflow-x-auto pb-4 h-[calc(100vh-220px)]">
        {renderColumn('Pendente', Status.PENDING, 'border-yellow-400')}
        {renderColumn('Em Andamento', Status.IN_PROGRESS, 'border-blue-400')}
        {renderColumn('Concluídos', Status.COMPLETED, 'border-green-400')}
      </div>

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-lg w-full p-6 animate-fade-in">
            <h2 className="text-xl font-bold mb-4 text-gray-800">
              {editingId ? 'Editar Objetivo' : 'Adicionar Novo Objetivo'}
            </h2>
            <form onSubmit={handleSubmit}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Título</label>
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 focus:ring-emerald-500 focus:border-emerald-500"
                    placeholder="Ex: Viagem para Disney"
                  />
                </div>

                <div>
                  <div className="flex justify-between items-center">
                    <label className="block text-sm font-medium text-gray-700">Descrição</label>
                    <button
                      type="button"
                      onClick={handleAiGenerate}
                      disabled={isGenerating || !newTitle}
                      className="text-xs flex items-center text-purple-600 hover:text-purple-700 disabled:opacity-50"
                    >
                      <Wand2 size={12} className="mr-1" />
                      {isGenerating ? 'Gerando...' : 'Melhorar com IA'}
                    </button>
                  </div>
                  <textarea
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    rows={3}
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 focus:ring-emerald-500 focus:border-emerald-500"
                    placeholder="Detalhes do objetivo..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Compartilhar com:</label>
                  <div className="max-h-32 overflow-y-auto border rounded-md p-2 bg-gray-50">
                    {allUsers.filter(u => u.id !== currentUser.id).length === 0 ? (
                      <p className="text-xs text-gray-500 italic text-center py-2">Nenhum outro usuário encontrado.</p>
                    ) : (
                      allUsers.filter(u => u.id !== currentUser.id).map(user => (
                        <div key={user.id} className="flex items-center space-x-2 p-1 hover:bg-gray-100 rounded">
                          <input
                            type="checkbox"
                            id={`user-${user.id}`}
                            checked={selectedSharedUsers.includes(user.id)}
                            onChange={() => toggleUserShare(user.id)}
                            className="rounded text-emerald-600 focus:ring-emerald-500"
                          />
                          <label htmlFor={`user-${user.id}`} className="text-sm text-gray-700 cursor-pointer flex-1">
                            {user.name} <span className="text-gray-400 text-xs">({user.username})</span>
                          </label>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-6 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => { setShowModal(false); setEditingId(null); }}
                  className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 border border-transparent rounded-md text-sm font-medium text-white hover:bg-emerald-700 shadow-sm"
                >
                  {editingId ? 'Salvar Alterações' : 'Criar Objetivo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};