import React, { useState } from 'react';
import { User, AppConfig } from '../types';
import { LogOut, Settings, User as UserIcon, Menu, X } from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
  currentUser: User;
  config: AppConfig;
  onLogout: () => void;
  onNavigate: (view: 'kanban' | 'settings') => void;
}

export const Layout: React.FC<LayoutProps> = ({ children, currentUser, config, onLogout, onNavigate }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <header 
        style={{ backgroundColor: config.primaryColor }} 
        className="text-white shadow-lg transition-colors duration-300"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center cursor-pointer" onClick={() => onNavigate('kanban')}>
              <span className="font-bold text-xl tracking-tight">{config.appName}</span>
            </div>
            
            <div className="hidden md:flex items-center space-x-4">
              <div className="flex items-center space-x-2 bg-white/20 px-3 py-1 rounded-full">
                <UserIcon size={16} />
                <span className="font-medium text-sm">{currentUser.name}</span>
              </div>
              
              <button 
                onClick={() => onNavigate('kanban')}
                className="hover:bg-white/20 px-3 py-2 rounded-md text-sm font-medium transition"
              >
                Quadros
              </button>
              
              <button 
                onClick={() => onNavigate('settings')}
                className="hover:bg-white/20 p-2 rounded-full transition"
                title="Configurações"
              >
                <Settings size={20} />
              </button>
              
              <button 
                onClick={onLogout}
                className="hover:bg-red-600/80 p-2 rounded-full transition"
                title="Sair"
              >
                <LogOut size={20} />
              </button>
            </div>

            {/* Mobile menu button */}
            <div className="md:hidden">
              <button 
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="p-2 rounded-md hover:bg-white/20"
              >
                {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <div className="md:hidden bg-black/10 px-4 pt-2 pb-4 space-y-2">
             <div className="flex items-center space-x-2 px-3 py-2 text-sm font-bold">
                <UserIcon size={16} />
                <span>{currentUser.name}</span>
              </div>
              <button 
                onClick={() => { onNavigate('kanban'); setIsMenuOpen(false); }}
                className="block w-full text-left px-3 py-2 rounded-md hover:bg-white/20"
              >
                Quadros
              </button>
              <button 
                onClick={() => { onNavigate('settings'); setIsMenuOpen(false); }}
                className="block w-full text-left px-3 py-2 rounded-md hover:bg-white/20"
              >
                Configurações
              </button>
              <button 
                onClick={onLogout}
                className="block w-full text-left px-3 py-2 rounded-md bg-red-500/50 hover:bg-red-600/50"
              >
                Sair
              </button>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>

      {/* Footer */}
      <footer className="bg-gray-800 text-gray-400 py-4 text-center text-sm">
        <p>Dnnethosting - Todos os direitos reservados 2025</p>
      </footer>
    </div>
  );
};
