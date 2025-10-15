import request from 'supertest';
import app from '../../src/app'; // Nossa instância principal do Express
import { Usuario, Permissao } from '../../src/models';
import sequelize from '../../src/config/database';

describe('Testes de Integração para /api/permissoes', () => {
  let token: string;

  // Antes de todos os testes, limpa e recria o banco de dados de teste
  beforeAll(async () => {
    await sequelize.sync({ force: true });
  });

  // Antes de cada teste, cria um usuário, obtém um token e popula as permissões
  beforeEach(async () => {
    // Limpa as tabelas para garantir isolamento total
    await Permissao.destroy({ where: {} });
    await Usuario.destroy({ where: {} });

    // Cria um usuário para obter um token de autenticação
    await Usuario.create({
      nome: 'Usuário Teste de Permissão',
      email: 'permissao@teste.com',
      username: 'permissaouser',
      senha: 'senha_correta', // O controller irá criptografar
    });

    // Faz login para obter um token válido
    const loginResponse = await request(app)
      .post('/api/login')
      .send({ email: 'permissao@teste.com', senha: 'senha_correta' });
    
    token = loginResponse.body.token;

    // Popula a tabela de permissões com dados para o teste
    await Permissao.bulkCreate([
      { acao: 'cliente:criar', descricao: 'Pode criar clientes' },
      { acao: 'evento:listar', descricao: 'Pode listar eventos' },
    ]);
  });

  // Fecha a conexão com o banco de dados no final de tudo
  afterAll(async () => {
    await sequelize.close();
  });


  // --- Testes para a rota GET /api/permissoes ---
  describe('GET /api/permissoes', () => {

    it('deve retornar erro 401 (Unauthorized) se nenhum token for fornecido', async () => {
      // 1. Act: Faz a requisição sem o cabeçalho de autorização
      const response = await request(app).get('/api/permissoes');

      // 2. Assert: Verifica se a API barrou o acesso
      expect(response.statusCode).toBe(401);
    });

    it('deve retornar erro 403 (Forbidden) se um token inválido for fornecido', async () => {
      // 1. Act: Faz a requisição com um token falso
      const response = await request(app)
        .get('/api/permissoes')
        .set('Authorization', 'Bearer token_falso_123');

      // 2. Assert: Verifica se a API identificou o token como inválido
      expect(response.statusCode).toBe(403);
    });

    it('deve retornar 200 (OK) e a lista de permissões para um usuário autenticado', async () => {
      // 1. Act: Faz a requisição com o token de autenticação válido
      const response = await request(app)
        .get('/api/permissoes')
        .set('Authorization', `Bearer ${token}`);

      // 2. Assert: Verifica se a resposta foi bem-sucedida
      expect(response.statusCode).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      // Verifica se a resposta contém o número correto de permissões que criamos no beforeEach
      expect(response.body.length).toBe(2);
      // Verifica se o conteúdo de uma das permissões está correto
      expect(response.body).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ acao: 'cliente:criar' })
        ])
      );
    });
  });
});