import api from '../api';
import type { LoginFormData, LoginType, AuthResponse } from '../../types/Auth/AuthInterface'

export const loginService = async (data: LoginFormData, loginType: LoginType): Promise<AuthResponse> => {
  const endpoint = loginType === 'admin' ? '/login' : '/promotoras/login';
  
  const payload = { 
    identificador: data.login, 
    senha: data.senha 
  };
  
  const response = await api.post<AuthResponse>(endpoint, payload);
  return response.data;
};