import request from 'supertest';
import app from '../../src/app';
import { Usuario, Permissao, UsuarioPermissao } from '../../src/models';
import sequelize from '../../src/config/database';

describe('Testes de Integração para /api/usuarios e /api/login', () => {

  // Antes de todos os testes, limpa e recria o banco de dados de teste
  beforeAll(async () => {
    await sequelize.sync({ force: true });
  });

  // Limpa as tabelas após cada teste para garantir isolamento
  afterEach(async () => {
    await UsuarioPermissao.destroy({ where: {} });
    await Permissao.destroy({ where: {} });
    await Usuario.destroy({ where: {} });
  });

  // Fecha a conexão com o banco de dados no final de tudo
  afterAll(async () => {
    await sequelize.close();
  });


  // --- Testes para a rota POST /api/usuarios (Criação) ---
  describe('POST /api/usuarios', () => {
    it('deve criar um novo usuário com sucesso e retornar status 201', async () => {
      const novoUsuario = {
        nome: 'Usuário de Integração',
        email: 'integracao@teste.com',
        username: 'integracao',
        senha: 'senha_forte_123',
      };

      const response = await request(app)
        .post('/api/usuarios')
        .send(novoUsuario);

      expect(response.statusCode).toBe(201);
      expect(response.body).toHaveProperty('id');
      expect(response.body.email).toBe(novoUsuario.email);
      expect(response.body).not.toHaveProperty('senha'); // Garante que a senha não é retornada
    });

    it('deve criar um novo usuário E associar suas permissões com sucesso', async () => {
      // 1. Arrange: Crie algumas permissões no banco de dados para podermos usar seus IDs.
      const permissao1 = await Permissao.create({ acao: 'teste:criar' });
      const permissao2 = await Permissao.create({ acao: 'teste:deletar' });

      const novoUsuarioComPermissoes = {
        nome: 'Admin com Permissões',
        email: 'admin.perm@teste.com',
        username: 'adminperm',
        senha: 'senha_forte_123',
        permissoes: [permissao1.id, permissao2.id], // Enviamos os IDs das permissões
      };

      // 2. Act: Faz a chamada à API com o novo corpo da requisição.
      const response = await request(app)
        .post('/api/usuarios')
        .send(novoUsuarioComPermissoes);

      // 3. Assert (Verificação)
      expect(response.statusCode).toBe(201);
      expect(response.body.email).toBe(novoUsuarioComPermissoes.email);
      
      // Vamos verificar diretamente no banco de dados se as associações foram criadas.
      const associacoes = await UsuarioPermissao.findAll({
        where: { usuario_id: response.body.id },
      });

      expect(associacoes).toHaveLength(2); // Garante que 2 registros foram criados na tabela de junção.
      // Converte os IDs encontrados em um Set para facilitar a verificação
      const idsDePermissaoAssociados = new Set(associacoes.map(a => a.permissao_id));
      expect(idsDePermissaoAssociados).toContain(permissao1.id);
      expect(idsDePermissaoAssociados).toContain(permissao2.id);
    });

    it('deve retornar erro 400 se dados de validação estiverem faltando', async () => {
      const usuarioInvalido = { nome: 'Usuário Inválido' }; // Falta email, username, senha

      const response = await request(app)
        .post('/api/usuarios')
        .send(usuarioInvalido);

      expect(response.statusCode).toBe(400);
      expect(response.body).toHaveProperty('errors'); // Verifica se o erro de validação foi retornado
    });
  });


  // --- Testes para a rota POST /api/login (Autenticação) ---
  describe('POST /api/login', () => {
    // Primeiro, criamos um usuário no banco para poder testar o login
    beforeEach(async () => {
      await request(app)
        .post('/api/usuarios')
        .send({
          nome: 'Usuário Login',
          email: 'login@teste.com',
          username: 'loginuser',
          senha: 'senha_correta',
        });
    });

    it('deve autenticar com credenciais válidas e retornar um token JWT', async () => {
      const response = await request(app)
        .post('/api/login')
        .send({ email: 'login@teste.com', senha: 'senha_correta' });

      expect(response.statusCode).toBe(200);
      expect(response.body).toHaveProperty('token');
      expect(response.body.usuario.email).toBe('login@teste.com');
    });

    it('deve retornar erro 401 para senha incorreta', async () => {
      const response = await request(app)
        .post('/api/login')
        .send({ email: 'login@teste.com', senha: 'senha_errada' });

      expect(response.statusCode).toBe(401);
      expect(response.body.message).toBe('Credenciais inválidas.');
    });
  });


  // --- Testes para Rotas Protegidas ---
  describe('GET /api/usuarios (Rota Protegida)', () => {
    let adminToken: string;
    let userToken: string;

    // Prepara o cenário: cria um admin com permissão e um usuário comum sem
    beforeEach(async () => {
      // Cria a permissão no banco
      const permissao = await Permissao.create({ acao: 'usuario:listar', descricao: 'Pode listar usuários' });

      // Cria o usuário admin
      await request(app).post('/api/usuarios').send({ nome: 'Admin', email: 'admin@teste.com', username: 'admin', senha: 'admin123' });
      const admin = await Usuario.findOne({ where: { email: 'admin@teste.com' } });

      // Cria o usuário comum
      await request(app).post('/api/usuarios').send({ nome: 'Comum', email: 'comum@teste.com', username: 'comum', senha: 'comum123' });

      // Associa a permissão ao admin
      await UsuarioPermissao.create({ usuario_id: admin!.id, permissao_id: permissao.id });

      // Obtém os tokens para os testes
      const adminLogin = await request(app).post('/api/login').send({ email: 'admin@teste.com', senha: 'admin123' });
      adminToken = adminLogin.body.token;

      const userLogin = await request(app).post('/api/login').send({ email: 'comum@teste.com', senha: 'comum123' });
      userToken = userLogin.body.token;
    });

    it('deve retornar erro 401 se nenhum token for fornecido', async () => {
      const response = await request(app).get('/api/usuarios');
      expect(response.statusCode).toBe(401);
    });

    it('deve retornar erro 403 se o usuário não tiver a permissão necessária', async () => {
      const response = await request(app)
        .get('/api/usuarios')
        .set('Authorization', `Bearer ${userToken}`); // Usa o token do usuário comum

      expect(response.statusCode).toBe(403);
    });

    it('deve retornar a lista de usuários para um admin autenticado e com permissão', async () => {
      const response = await request(app)
        .get('/api/usuarios')
        .set('Authorization', `Bearer ${adminToken}`); // Usa o token do admin

      expect(response.statusCode).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBe(2); // Deve encontrar o admin e o usuário comum
    });
  });
});