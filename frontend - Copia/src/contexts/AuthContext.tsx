import { createContext, useState, useEffect, type ReactNode } from 'react';
import type { AuthContextType, AuthResponse, User } from '../types/Auth/AuthInterface';


// Cria o contexto com um valor padrão inicial
export const AuthContext = createContext<AuthContextType | null>(null);

// Cria o "Provedor" do contexto
export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null); // Inicia como null
  const [isLoading, setIsLoading] = useState<boolean>(true); // <-- ADICIONADO

  // useEffect para carregar os dados do usuário se um token existir
  // Este useEffect agora só roda UMA VEZ no carregamento inicial
  useEffect(() => {
    try {
      const storedToken = localStorage.getItem('oppus_token');

      if (storedToken) {
        const storedUser = localStorage.getItem('oppus_user');

        if (storedUser) {
          setUser(JSON.parse(storedUser));
          setToken(storedToken);
        } else {
          // Token existe mas usuário não? Limpa tudo.
          localStorage.removeItem('oppus_token');
          localStorage.removeItem('oppus_user');
          setUser(null);
          setToken(null);
        }
      }
    } catch (error) {
      // Se houver erro no JSON.parse ou algo assim
      console.error("Falha ao carregar sessão:", error);
      localStorage.removeItem('oppus_token');
      localStorage.removeItem('oppus_user');
      setUser(null);
      setToken(null);
    } finally {
      // Independente do resultado, o carregamento inicial terminou
      setIsLoading(false);
    }
  }, []); // <-- Dependência vazia, só roda na montagem

  // Função de login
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
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated,
        isLoading,
        login,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};