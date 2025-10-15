import { createContext, useState, useEffect, type ReactNode } from 'react';
import type { AuthContextType, AuthResponse, User } from '../types/Auth/AuthInterface';
import api from '../api/api';

// Cria o contexto com um valor padrão inicial
export const AuthContext = createContext<AuthContextType | null>(null);

// Cria o "Provedor" do contexto, que é o componente que vai envolver nossa aplicação
export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('oppus_token'));

  // useEffect para carregar os dados do usuário se um token existir ao recarregar a página
  useEffect(() => {
    if (token) {
      // O token é adicionado automaticamente pelo interceptor do Axios
      // Aqui precisaríamos de um endpoint "GET /me" para buscar os dados do usuário logado
      // Por enquanto, vamos simular a persistência
      const storedUser = localStorage.getItem('oppus_user');
      if (storedUser) {
        setUser(JSON.parse(storedUser));
      }
    }
  }, [token]);

  // Função de login que será chamada pela nossa página de login
  const login = (data: AuthResponse, userType: 'admin' | 'promotora') => {
    const loggedUser = userType === 'admin' ? data.usuario : data.promotora;
    const userToStore = { ...loggedUser, userType };

    localStorage.setItem('oppus_token', data.token);
    localStorage.setItem('oppus_user', JSON.stringify(userToStore));
    setToken(data.token);
    setUser(userToStore as User);
  };

  // Função de logout
  const logout = () => {
    localStorage.removeItem('oppus_token');
    localStorage.removeItem('oppus_user');
    setToken(null);
    setUser(null);
  };

  const isAuthenticated = !!token;

  return (
    <AuthContext.Provider value={{ user, token, isAuthenticated, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};