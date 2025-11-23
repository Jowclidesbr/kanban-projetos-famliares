
import React, { useState, useEffect } from 'react';
import { User, AppConfig, AppNotification } from '../types';
import { storageService } from '../services/storageService';
import { LogOut, Settings, User as UserIcon, Menu, X, Bell } from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
  currentUser: User;
  config: AppConfig;
  onLogout: () => void;
  onNavigate: (view: 'kanban' | 'settings') => void;
}

export const Layout: React.FC<LayoutProps> = ({ children, currentUser, config, onLogout, onNavigate }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);

  useEffect(() => {
    checkNotifications();
    const interval = setInterval(checkNotifications, 30000); // Poll every 30 seconds
    return () => clearInterval(interval);
  }, [currentUser.id]);

  const checkNotifications = async () => {
    try {
      const notifs = await storageService.getUnreadNotifications(currentUser.id);
      setNotifications(notifs);
    } catch (error) {
      console.error("Error fetching notifications", error);
    }
  };

  const handleNotificationClick = async (id: string) => {
    await storageService.markNotificationAsRead(id);
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <header 
        style={{ backgroundColor: config.primaryColor }} 
        className="text-white shadow-lg transition-colors duration-300 sticky top-0 z-50"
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

              {/* Notification Bell */}
              <div className="relative">
                <button 
                  onClick={() => setShowNotifications(!showNotifications)}
                  className="hover:bg-white/20 p-2 rounded-full transition relative"
                  title="Notificações"
                >
                  <Bell size={20} />
                  {notifications.length > 0 && (
                    <span className="absolute top-0 right-0 inline-flex items-center justify-center px-1.5 py-0.5 text-xs font-bold leading-none text-red-100 transform translate-x-1/4 -translate-y-1/4 bg-red-600 rounded-full">
                      {notifications.length}
                    </span>
                  )}
                </button>

                {showNotifications && (
                  <div className="absolute right-0 mt-2 w-80 bg-white rounded-md shadow-lg overflow-hidden z-20 border border-gray-200 text-gray-800">
                    <div className="px-4 py-2 border-b bg-gray-50 flex justify-between items-center">
                      <h3 className="text-sm font-semibold">Notificações</h3>
                      <button onClick={() => setShowNotifications(false)} className="text-gray-400 hover:text-gray-600"><X size={14}/></button>
                    </div>
                    <div className="max-h-60 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <p className="px-4 py-4 text-sm text-gray-500 text-center">Nenhuma notificação nova.</p>
                      ) : (
                        <ul>
                          {notifications.map(notif => (
                            <li key={notif.id} className="border-b last:border-0">
                              <div className="px-4 py-3 hover:bg-gray-50 transition">
                                <p className="text-sm text-gray-800 mb-1">{notif.message}</p>
                                <div className="flex justify-between items-center">
                                  <span className="text-xs text-gray-400">
                                    {new Date(notif.createdAt).toLocaleDateString()} {new Date(notif.createdAt).toLocaleTimeString().slice(0,5)}
                                  </span>
                                  <button 
                                    onClick={() => handleNotificationClick(notif.id)}
                                    className="text-xs text-blue-600 hover:text-blue-800 font-medium"
                                  >
                                    Marcar como lida
                                  </button>
                                </div>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                )}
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
            <div className="md:hidden flex items-center space-x-2">
              <div className="relative mr-2">
                  <button 
                    onClick={() => setShowNotifications(!showNotifications)}
                    className="p-2 rounded-md hover:bg-white/20 relative"
                  >
                    <Bell size={24} />
                    {notifications.length > 0 && (
                      <span className="absolute top-1 right-1 h-3 w-3 bg-red-600 rounded-full"></span>
                    )}
                  </button>
                   {showNotifications && (
                      <div className="absolute right-0 mt-2 w-72 bg-white rounded-md shadow-lg overflow-hidden z-20 border border-gray-200 text-gray-800">
                         {/* Mobile Notification Dropdown Content */}
                          <div className="px-4 py-2 border-b bg-gray-50 flex justify-between items-center">
                            <h3 className="text-sm font-semibold">Notificações</h3>
                            <button onClick={() => setShowNotifications(false)} className="text-gray-400 hover:text-gray-600"><X size={14}/></button>
                          </div>
                          <div className="max-h-60 overflow-y-auto">
                            {notifications.length === 0 ? (
                              <p className="px-4 py-4 text-sm text-gray-500 text-center">Nenhuma notificação.</p>
                            ) : (
                              <ul>
                                {notifications.map(notif => (
                                  <li key={notif.id} className="border-b last:border-0 px-4 py-3 hover:bg-gray-50">
                                      <p className="text-sm text-gray-800 mb-1">{notif.message}</p>
                                      <button 
                                        onClick={() => handleNotificationClick(notif.id)}
                                        className="text-xs text-blue-600 w-full text-right"
                                      >
                                        OK
                                      </button>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                      </div>
                   )}
              </div>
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
