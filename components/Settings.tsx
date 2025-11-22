import React, { useState, useRef } from 'react';
import { AppConfig } from '../types';
import { storageService } from '../services/storageService';
import { Download, Upload, AlertTriangle } from 'lucide-react';

interface SettingsProps {
  config: AppConfig;
  onConfigUpdate: (config: AppConfig) => void;
}

export const Settings: React.FC<SettingsProps> = ({ config, onConfigUpdate }) => {
  const [appName, setAppName] = useState(config.appName);
  const [primaryColor, setPrimaryColor] = useState(config.primaryColor);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  const handleSave = () => {
    const newConfig = { appName, primaryColor };
    storageService.saveConfig(newConfig);
    onConfigUpdate(newConfig);
    alert('Configurações salvas com sucesso!');
  };

  const handleExport = () => {
    const data = storageService.getBackupData();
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
    // Reset input
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-lg shadow p-6 space-y-8">
      
      {/* General Settings */}
      <div>
        <h2 className="text-2xl font-bold mb-6 text-gray-800 border-b pb-2">Configurações do Sistema</h2>
        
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

          <div className="pt-4">
              <div className="p-4 bg-gray-50 rounded-md border border-gray-200">
                  <h3 className="text-sm font-semibold text-gray-700">Visualização Prévia do Menu</h3>
                  <div 
                      style={{ backgroundColor: primaryColor }} 
                      className="mt-2 h-12 rounded-md flex items-center px-4 text-white font-bold shadow"
                  >
                      {appName}
                  </div>
              </div>
          </div>

          <div className="flex justify-end pt-4">
            <button
              onClick={handleSave}
              className="bg-indigo-600 text-white px-6 py-2 rounded-md hover:bg-indigo-700 transition shadow-sm"
            >
              Salvar Alterações
            </button>
          </div>
        </div>
      </div>

      {/* Data Management */}
      <div className="pt-6 border-t border-gray-200">
        <h2 className="text-xl font-bold mb-4 text-gray-800 flex items-center">
          <AlertTriangle className="mr-2 text-amber-500" size={24} />
          Gerenciamento de Dados
        </h2>
        <p className="text-gray-600 text-sm mb-4">
          Faça backup dos seus dados para garantir que nenhuma informação seja perdida em caso de atualização do sistema ou mudança de navegador.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            onClick={handleExport}
            className="flex items-center justify-center space-x-2 px-4 py-3 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          >
            <Download size={18} />
            <span>Exportar Backup (JSON)</span>
          </button>

          <button
            onClick={handleImportClick}
            className="flex items-center justify-center space-x-2 px-4 py-3 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          >
            <Upload size={18} />
            <span>Restaurar Backup</span>
          </button>
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            className="hidden" 
            accept=".json" 
          />
        </div>
      </div>

    </div>
  );
};