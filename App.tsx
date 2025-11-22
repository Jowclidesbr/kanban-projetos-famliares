import React, { useState, useEffect } from 'react';
import { User, AppConfig } from './types';
import { storageService } from './services/storageService';
import { Login } from './components/Login';
import { Layout } from './components/Layout';
import { KanbanBoard } from './components/KanbanBoard';
import { Settings } from './components/Settings';

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [config, setConfig] = useState<AppConfig>(storageService.getConfig());
  const [currentView, setCurrentView] = useState<'kanban' | 'settings'>('kanban');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check for persistent session
    const storedUser = storageService.getCurrentUser();
    if (storedUser) {
      setUser(storedUser);
    }
    setLoading(false);
  }, []);

  const handleLogin = (loggedInUser: User) => {
    setUser(loggedInUser);
  };

  const handleLogout = () => {
    storageService.logout();
    setUser(null);
    setCurrentView('kanban');
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Carregando...</div>;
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
