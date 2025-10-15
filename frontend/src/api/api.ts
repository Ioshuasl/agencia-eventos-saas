import axios from 'axios';

// 1. Cria uma instância do Axios com a URL base da nossa API.
//    Isso evita que tenhamos que digitar 'http://localhost:3000/api' toda vez.
const api = axios.create({
  baseURL: 'http://localhost:3000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// 2. Cria um "interceptor" de requisições.
//    Esta função será executada ANTES de cada requisição ser enviada.
api.interceptors.request.use(
  (config) => {
    // 3. Busca o token de autenticação que salvamos no localStorage (faremos isso no AuthContext).
    const token = localStorage.getItem('oppus_token');

    // 4. Se o token existir, adiciona o cabeçalho 'Authorization' à requisição.
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Retorna a configuração modificada para que a requisição possa continuar.
    return config;
  },
  (error) => {
    // Em caso de erro na configuração da requisição, rejeita a promise.
    return Promise.reject(error);
  }
);

export default api;