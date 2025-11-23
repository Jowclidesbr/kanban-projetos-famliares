
import React, { useState, useEffect } from 'react';
import { storageService } from '../services/storageService';
import { User } from '../types';
import { Loader2 } from 'lucide-react';

interface LoginProps {
  onLoginSuccess: (user: User) => void;
}

export const Login: React.FC<LoginProps> = ({ onLoginSuccess }) => {
  const [isRegistering, setIsRegistering] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  // State for mouse parallax effect
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setIsLoading(true);

    try {
      if (isRegistering) {
        if (!username || !password || !name) {
          setError('Preencha todos os campos');
          setIsLoading(false);
          return;
        }
        const users = await storageService.getUsers();
        if (users.find(u => u.username === username)) {
          setError('Usuário já existe');
          setIsLoading(false);
          return;
        }
        const newUser: User = {
          id: crypto.randomUUID(),
          username,
          password,
          name,
          role: 'user',
          isApproved: false
        };
        await storageService.saveUser(newUser);
        setIsRegistering(false);
        setSuccessMsg('Cadastro realizado! Aguarde a aprovação do administrador para entrar.');
        setUsername('');
        setPassword('');
        setName('');
      } else {
        const { user, error: loginError } = await storageService.login(username, password);
        if (user) {
          onLoginSuccess(user);
        } else {
          setError(loginError || 'Erro ao efetuar login');
        }
      }
    } catch (err) {
      setError('Ocorreu um erro inesperado.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    // Calculate movement relative to center of screen
    // Moving the background slightly opposite to mouse direction creates depth
    const { clientX, clientY } = e;
    const { innerWidth, innerHeight } = window;
    
    const x = (clientX / innerWidth - 0.5) * 40; // Max movement 20px
    const y = (clientY / innerHeight - 0.5) * 40;
    
    setMousePos({ x, y });
  };

  return (
    <div 
      className="min-h-screen flex items-center justify-center px-4 relative overflow-hidden"
      onMouseMove={handleMouseMove}
    >
      {/* Parallax Background Layer */}
      <div 
        className="absolute inset-0 bg-cover bg-center transition-transform duration-100 ease-out z-0"
        style={{
          backgroundImage: `url('https://images.unsplash.com/photo-1472162072942-cd5147eb3902?q=80&w=2069&auto=format&fit=crop')`,
          transform: `scale(1.1) translate(${-mousePos.x}px, ${-mousePos.y}px)`, // Scale 1.1 ensures edges don't show
        }}
      />

      {/* Overlay Escuro para legibilidade */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] z-0"></div>

      {/* Login Card with slight reverse movement for 3D feel */}
      <div 
        className="max-w-md w-full bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl p-8 relative z-10 border border-white/20 transition-transform duration-100 ease-out"
        style={{
            transform: `translate(${mousePos.x * 0.5}px, ${mousePos.y * 0.5}px)`
        }}
      >
        <div className="text-center mb-8">
          <h2 className="text-3xl font-extrabold text-gray-800 tracking-tight">
            {isRegistering ? 'Criar Conta' : 'Família Kanban'}
          </h2>
          <p className="mt-2 text-sm text-gray-600 font-medium">
            {isRegistering ? 'Junte-se à família e organize seus sonhos' : 'Entre para gerenciar seus objetivos em família'}
          </p>
          {storageService.isCloudEnabled() && (
             <span className="inline-block mt-3 px-3 py-1 text-xs font-bold bg-indigo-100 text-indigo-700 rounded-full shadow-sm border border-indigo-200">
               ☁️ Cloud Conectado
             </span>
          )}
        </div>

        {successMsg && (
          <div className="mb-6 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg relative text-sm font-medium text-center" role="alert">
            <span className="block sm:inline">{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {isRegistering && (
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1 ml-1">Nome Completo</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="block w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl shadow-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                placeholder="Ex: Maria Silva"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1 ml-1">Usuário</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="block w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl shadow-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
              placeholder="seu.usuario"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1 ml-1">Senha</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="block w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl shadow-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
              placeholder="••••••••"
            />
          </div>

          {error && (
            <div className="bg-red-50 text-red-600 text-sm py-2 px-4 rounded-lg text-center border border-red-100 font-medium">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full flex justify-center py-3.5 px-4 border border-transparent rounded-xl shadow-lg text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-70 disabled:cursor-not-allowed transition-all transform hover:-translate-y-0.5 active:translate-y-0"
          >
            {isLoading ? <Loader2 className="animate-spin h-5 w-5" /> : (isRegistering ? 'Criar Minha Conta' : 'Entrar no Sistema')}
          </button>
        </form>

        <div className="mt-8 text-center border-t border-gray-100 pt-6">
          <button
            onClick={() => { 
              setIsRegistering(!isRegistering); 
              setError(''); 
              setSuccessMsg('');
            }}
            className="text-sm font-semibold text-indigo-600 hover:text-indigo-800 transition-colors"
          >
            {isRegistering ? 'Já possui uma conta? Faça Login' : 'Ainda não tem conta? Cadastre-se grátis'}
          </button>
        </div>
      </div>
    </div>
  );
};
