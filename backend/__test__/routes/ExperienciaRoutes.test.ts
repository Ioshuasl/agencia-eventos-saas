import request from 'supertest';
import app from '../../src/app';
import { Usuario, Permissao, UsuarioPermissao, Experiencia } from '../../src/models';
import sequelize from '../../src/config/database';

describe('Testes de Integração para /api/experiencias', () => {

  let adminToken: string;
  let userToken: string;

  // Antes de todos os testes, limpa e recria o banco de dados
  beforeAll(async () => {
    await sequelize.sync({ force: true });
  });

  // Antes de cada teste, cria um cenário limpo com usuários, permissões e tokens
  beforeEach(async () => {
    // Limpa as tabelas para garantir isolamento
    await UsuarioPermissao.destroy({ where: {} });
    await Permissao.destroy({ where: {} });
    await Usuario.destroy({ where: {} });
    await Experiencia.destroy({ where: {} });

    // Cria as permissões necessárias para o CRUD de experiência
    const permissoes = await Permissao.bulkCreate([
      { acao: 'experiencia:criar', descricao: 'Pode criar experiências' },
      { acao: 'experiencia:listar', descricao: 'Pode listar experiências' },
      { acao: 'experiencia:editar', descricao: 'Pode editar uma experiência' },
      { acao: 'experiencia:deletar', descricao: 'Pode deletar uma experiência' },
    ]);

    // Cria um usuário admin e um usuário comum
    const adminUser = await Usuario.create({
      nome: 'Admin Experiencia', email: 'admin.exp@teste.com',
      username: 'adminexp', senha: 'senha_segura',
    });
    const commonUser = await Usuario.create({
      nome: 'Comum Experiencia', email: 'comum.exp@teste.com',
      username: 'comumexp', senha: 'senha_segura',
    });

    // Associa todas as permissões ao admin
    await UsuarioPermissao.bulkCreate(permissoes.map(p => ({
      usuario_id: adminUser.id, permissao_id: p.id,
    })));

    // Faz login para obter os tokens
    const adminLogin = await request(app).post('/api/login').send({ email: 'admin.exp@teste.com', senha: 'senha_segura' });
    adminToken = adminLogin.body.token;
    
    const userLogin = await request(app).post('/api/login').send({ email: 'comum.exp@teste.com', senha: 'senha_segura' });
    userToken = userLogin.body.token;
  });

  // Fecha a conexão com o banco no final
  afterAll(async () => {
    await sequelize.close();
  });

  // --- Testes para a rota POST /api/experiencias ---
  describe('POST /api/experiencias', () => {
    const experienciaData = {
      descricao: 'Recepção de Convidados',
    };

    it('deve criar uma experiência com sucesso e retornar 201', async () => {
      const response = await request(app)
        .post('/api/experiencias')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(experienciaData);

      expect(response.statusCode).toBe(201);
      expect(response.body).toHaveProperty('id');
      expect(response.body.descricao).toBe(experienciaData.descricao);
    });

    it('deve retornar 403 (Forbidden) se o usuário não tiver permissão', async () => {
      const response = await request(app)
        .post('/api/experiencias')
        .set('Authorization', `Bearer ${userToken}`) // Usa o token do usuário comum
        .send(experienciaData);
      expect(response.statusCode).toBe(403);
    });

    it('deve retornar 400 para dados inválidos (descrição vazia)', async () => {
      const response = await request(app)
        .post('/api/experiencias')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ descricao: '' });
      expect(response.statusCode).toBe(400);
    });
  });

  // --- Testes para a rota GET /api/experiencias ---
  describe('GET /api/experiencias', () => {
    it('deve retornar 200 e uma lista de experiências para um usuário com permissão', async () => {
      // Cria uma experiência primeiro
      await Experiencia.create({ descricao: 'Teste de Listagem' });
      
      const response = await request(app)
        .get('/api/experiencias')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.statusCode).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBe(1);
      expect(response.body[0].descricao).toBe('Teste de Listagem');
    });
  });

  // --- Testes para a rota PUT /api/experiencias/:id ---
  describe('PUT /api/experiencias/:id', () => {
    it('deve atualizar uma experiência com sucesso e retornar 200', async () => {
      const experiencia = await Experiencia.create({ descricao: 'Original' });
      const dadosUpdate = { descricao: 'Descrição Atualizada' };

      const response = await request(app)
        .put(`/api/experiencias/${experiencia.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(dadosUpdate);

      expect(response.statusCode).toBe(200);
      expect(response.body.descricao).toBe(dadosUpdate.descricao);
    });
  });

  // --- Testes para a rota DELETE /api/experiencias/:id ---
  describe('DELETE /api/experiencias/:id', () => {
    it('deve deletar uma experiência com sucesso e retornar 204', async () => {
      const experiencia = await Experiencia.create({ descricao: 'Para Deletar' });
      
      const response = await request(app)
        .delete(`/api/experiencias/${experiencia.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.statusCode).toBe(204);

      // Verifica se a experiência foi realmente deletada
      const findResponse = await request(app).get(`/api/experiencias/${experiencia.id}`).set('Authorization', `Bearer ${adminToken}`);
      expect(findResponse.statusCode).toBe(404);
    });

    it('deve retornar 404 ao tentar deletar uma experiência que não existe', async () => {
      const response = await request(app)
        .delete('/api/experiencias/9999')
        .set('Authorization', `Bearer ${adminToken}`);
        
      expect(response.statusCode).toBe(404);
    });
  });
});