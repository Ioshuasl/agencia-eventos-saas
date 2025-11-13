import axios from 'axios';

// 1. Cria uma instância do Axios (como no seu original)
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'https://projeto-oppus-api.lwcbm0.easypanel.host/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// 2. Interceptor de REQUISIÇÕES (como no seu original)
//    Executa ANTES de cada requisição ser enviada.
api.interceptors.request.use(
  (config) => {
    // 3. Busca o token salvo
    const token = localStorage.getItem('oppus_token');

    // 4. Se o token existir, adiciona o cabeçalho 'Authorization'
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    // Em caso de erro na configuração da requisição, rejeita a promise
    return Promise.reject(error);
  }
);

// 5. NOVO: Interceptor de RESPOSTAS
//    Executa DEPOIS que a resposta (ou erro) da API é recebida.
api.interceptors.response.use(
  // Função (callback) para respostas com status 2xx (Sucesso)
  (response) => {
    // Se a resposta for bem-sucedida, apenas a retorna.
    return response;
  },

  // Função (callback) para respostas com status fora de 2xx (Erro)
  async (error) => {
    // Verifica se o erro possui um objeto 'response',
    // o que indica que o servidor de fato respondeu (com um erro 4xx ou 5xx)
    if (error.response) {
      const { status, config } = error.response;

      // Caso 1: Erro 401 (Não Autorizado)
      // O token é inválido, expirou ou não foi fornecido.
      if (status === 401) {
        
        // Exceção: Não faz nada se o erro 401 veio da própria rota de login,
        // pois isso significa que o usuário errou o login/senha.
        // A rota de login é '/login'
        if (!config.url.endsWith('/login')) {
          
          // 1. Remove o token inválido/expirado do localStorage
          localStorage.removeItem('oppus_token');

          // 2. Mostra uma mensagem ao usuário
          // (Numa app real, você usaria um sistema de Toast/Snackbar)
          alert('Sua sessão expirou. Por favor, faça login novamente.');

          // 3. Redireciona o usuário para a tela de login
          // (Ajuste a rota '/login' se a sua for diferente)
          window.location.href = '/login';
        }
      }
      
      // Caso 2: Erro 403 (Proibido / Forbidden)
      // O usuário está autenticado, mas não tem permissão para este recurso.
      if (status === 403) {
        // Apenas avisa o usuário, mas não o desloga.
        alert('Você não tem permissão para executar esta ação.');
      }

      // Outros erros (404, 500, 422, etc.) não serão tratados globalmente,
      // pois geralmente precisam ser tratados no local onde a função foi chamada.

    } else if (error.request) {
      // A requisição foi feita, mas não houve resposta (ex: servidor offline, erro de rede)
      alert('Erro de conexão. Verifique sua rede ou tente novamente mais tarde.');
    
    } else {
      // Erro ao configurar a requisição (raro)
      console.error('Erro ao configurar requisição:', error.message);
    }

    // IMPORTANTE: Rejeita a promise.
    // Isso garante que qualquer 'catch' local (ex: num componente React)
    // ainda seja executado, permitindo que você pare um 'loading' ou exiba um erro local.
    return Promise.reject(error);
  }
);

export default api;