import { type UsuarioInterface } from '../Usuario/UsuarioInterface';
import { type PromotoraInterface } from '../Promotora/PromotoraInterface';
import { z } from 'zod';
import { loginSchema } from '../../schemas/AuthSchema';

// O tipo de usuário que será armazenado no nosso contexto
export type User = (UsuarioInterface & { userType: 'admin' }) | (PromotoraInterface & { userType: 'promotora' });

// A estrutura da resposta que nossa API de login retorna
export interface AuthResponse {
  token: string;
  usuario?: UsuarioInterface;
  promotora?: PromotoraInterface;
}

// O que nosso AuthContext vai fornecer para a aplicação

export interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (data: AuthResponse, userType: 'admin' | 'promotora') => void;
  logout: () => void;
}

export type LoginFormData = z.infer<typeof loginSchema>;

export type LoginType = 'admin' | 'promotora';