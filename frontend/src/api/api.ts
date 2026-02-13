//src/api/api.ts

import axios from 'axios';

//@ts-ignore
const url_dev = 'http://localhost:3000/api'
//@ts-ignore
const url_prod = 'https://projeto-oppus-api.lwcbm0.easypanel.host/api'

const api = axios.create({
  baseURL: url_prod, 
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('oppus_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response) {
      const { status, data } = error.response;
      const errorMessage = data?.message || '';

      // Função auxiliar para realizar o logout e redirecionar
      const handleLogout = () => {
        const storedUser = localStorage.getItem('oppus_user');
        let loginPath = '/login'; // Padrão admin

        // Verifica se era uma promotora logada para redirecionar para a tela certa
        if (storedUser) {
          try {
            const user = JSON.parse(storedUser);
            if (user.userType === 'promotora') {
              loginPath = '/promotora/login';
            }
          } catch (e) {
            console.error('Erro ao ler tipo de usuário', e);
          }
        }

        // Limpa o storage
        localStorage.removeItem('oppus_token');
        localStorage.removeItem('oppus_user');

        // Redireciona passando o parâmetro expired=true
        // Isso permite que a página de login saiba que deve exibir o Toast
        window.location.href = `${loginPath}?expired=true`;
      };

      // Tratamento 401 (Não autorizado)
      if (status === 401 && !error.config.url.includes('/login')) {
        handleLogout();
      }

      // Tratamento 403 (Proibido / Token Expirado)
      if (status === 403) {
        if (errorMessage === 'Token expirado.' || errorMessage === 'Token inválido.') {
          handleLogout();
        } else {
          return Promise.reject(error); 
        }
      }

    } else if (error.request) {
      console.error('Erro de conexão:', error);
    }
    return Promise.reject(error);
  }
);

export default api;