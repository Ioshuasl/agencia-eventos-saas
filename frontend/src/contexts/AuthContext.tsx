import { createContext, useState, useEffect, type ReactNode } from 'react';
import type { AuthContextType, AuthResponse, User } from '../types/Auth/AuthInterface';
import { jwtDecode } from "jwt-decode"; // <--- IMPORTANTE

// Cria o contexto com um valor padrão inicial
export const AuthContext = createContext<AuthContextType | null>(null);

// Cria o "Provedor" do contexto
export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null); // Inicia como null
  const [isLoading, setIsLoading] = useState<boolean>(true); // <-- ADICIONADO

  const isTokenValid = (token: string): boolean => {
    try {
      const decoded: any = jwtDecode(token);
      const currentTime = Date.now() / 1000;
      // Verifica se a data de expiração (exp) é maior que o tempo atual
      return decoded.exp > currentTime;
    } catch (error) {
      return false;
    }
  };

  useEffect(() => {
    try {
      const storedToken = localStorage.getItem('oppus_token');
      const storedUser = localStorage.getItem('oppus_user');

      if (storedToken && storedUser) {
        // VERIFICAÇÃO ADICIONADA: Se o token existe, mas expirou...
        if (!isTokenValid(storedToken)) {
           console.log("Sessão expirada. Limpando dados.");
           logout(); // Limpa tudo
        } else {
           // Token válido, segue o fluxo normal
           setUser(JSON.parse(storedUser));
           setToken(storedToken);
        }
      } else {
         // Limpeza preventiva caso falte um dos dois
         logout();
      }
    } catch (error) {
      console.error("Falha ao carregar sessão:", error);
      logout();
    } finally {
      setIsLoading(false);
    }
  }, []);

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