import React, { useState, useEffect } from 'react';
import { User, AppConfig, DEFAULT_CONFIG } from './types';
import { storageService } from './services/storageService';
import { Login } from './components/Login';
import { Layout } from './components/Layout';
import { KanbanBoard } from './components/KanbanBoard';
import { Settings } from './components/Settings';
import { Loader2 } from 'lucide-react';

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [config, setConfig] = useState<AppConfig>(DEFAULT_CONFIG);
  const [currentView, setCurrentView] = useState<'kanban' | 'settings'>('kanban');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    initApp();
  }, []);

  const initApp = async () => {
    try {
        const [storedUser, storedConfig] = await Promise.all([
            storageService.getCurrentUser(),
            storageService.getConfig()
        ]);

        if (storedUser) {
            setUser(storedUser);
        }
        setConfig(storedConfig);
    } catch (e) {
        console.error("Failed to init app", e);
    } finally {
        setLoading(false);
    }
  };

  const handleLogin = (loggedInUser: User) => {
    setUser(loggedInUser);
  };

  const handleLogout = () => {
    storageService.logout();
    setUser(null);
    setCurrentView('kanban');
  };

  if (loading) {
    return (
        <div className="min-h-screen flex items-center justify-center flex-col">
            <Loader2 className="animate-spin mb-4 text-indigo-600" size={48} />
            <p className="text-gray-500">Carregando sistema...</p>
        </div>
    );
  }

  if (!user) {
    return <Login onLoginSuccess={handleLogin} />;
  }

  return (
    <Layout 
      currentUser={user} 
      config={config} 
      onLogout={handleLogout}
      onNavigate={setCurrentView}
    >
      {currentView === 'kanban' && <KanbanBoard currentUser={user} />}
      {currentView === 'settings' && (
        <Settings 
          config={config} 
          onConfigUpdate={setConfig} 
        />
      )}
    </Layout>
  );
};

export default App;