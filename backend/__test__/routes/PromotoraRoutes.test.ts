import request from 'supertest';
import app from '../../src/app';
import { Usuario, Permissao, UsuarioPermissao, Promotora, Endereco, Experiencia } from '../../src/models';
import sequelize from '../../src/config/database';

describe('Testes de Integração para /api/promotoras', () => {

  let adminToken: string;
  let sampleExperienciaId: number;

  beforeAll(async () => {
    await sequelize.sync({ force: true });
  });

  beforeEach(async () => {
    // Limpeza completa das tabelas
    await UsuarioPermissao.destroy({ where: {} });
    await Permissao.destroy({ where: {} });
    await Usuario.destroy({ where: {} });
    await Promotora.destroy({ where: {}, truncate: true, cascade: true });
    await Endereco.destroy({ where: {}, truncate: true, cascade: true });
    await Experiencia.destroy({ where: {} });

    // Cenário de Admin para gerenciar promotoras
    const permissoes = await Permissao.bulkCreate([
      { acao: 'promotora:criar', descricao: 'Pode criar promotoras' },
      { acao: 'promotora:listar', descricao: 'Pode listar promotoras' },
    ]);
    const adminUser = await Usuario.create({
      nome: 'Admin Promotora', email: 'admin.promo@teste.com',
      username: 'adminpromo', senha: 'senha_segura',
    });
    await UsuarioPermissao.bulkCreate(permissoes.map(p => ({
      usuario_id: adminUser.id, permissao_id: p.id,
    })));
    const loginResponse = await request(app).post('/api/login').send({ email: 'admin.promo@teste.com', senha: 'senha_segura' });
    adminToken = loginResponse.body.token;

    // Cria uma experiência de exemplo para usar nos testes
    const exp = await Experiencia.create({ descricao: 'Degustação' });
    sampleExperienciaId = exp.id;
  });

  afterAll(async () => {
    await sequelize.close();
  });

  // --- Testes para a rota de Login da Promotora ---
  describe('POST /api/promotoras/login', () => {
    // Cria uma promotora específica para o teste de login
    beforeEach(async () => {
      const promotoraData = {
        nome: 'Promotora Login', cpf: '11122233344', username: 'promologin',
        senha: 'senha_correta', telefone: '123', possui_carro: false, possui_moto: false,
        tipo_chave_pix: 'CPF', chave_pix: '11122233344',
        endereco: { logradouro: 'Rua Login', numero: '1', bairro: 'B', cidade: 'C', estado: 'GO', cep: '123' }
      };
      await request(app).post('/api/promotoras').set('Authorization', `Bearer ${adminToken}`).send(promotoraData);
    });

    it('deve autenticar uma promotora com credenciais válidas e retornar 200', async () => {
      const response = await request(app)
        .post('/api/promotoras/login')
        .send({ username: 'promologin', senha: 'senha_correta' });

      expect(response.statusCode).toBe(200);
      expect(response.body).toHaveProperty('token');
      expect(response.body.promotora.username).toBe('promologin');
    });

    it('deve retornar 401 para senha incorreta', async () => {
      const response = await request(app)
        .post('/api/promotoras/login')
        .send({ username: 'promologin', senha: 'senha_errada' });
      expect(response.statusCode).toBe(401);
    });
  });

  // --- Testes para a rota de Criação da Promotora ---
  describe('POST /api/promotoras', () => {
    const promotoraData = {
      nome: 'Promotora Integration Test',
      cpf: '55566677788',
      instagram: '@promotora_teste1',
      username: 'promo.integracao',
      senha: 'senha_super_segura_123',
      telefone: '62911112222',
      possui_carro: true,
      possui_moto: false,
      tipo_chave_pix: 'Email',
      chave_pix: 'teste@teste.com',
      endereco: {
        logradouro: 'Avenida Teste de Integração', numero: '300', complemento: null,
        bairro: 'Setor de Testes', cidade: 'Goiânia', estado: 'GO', cep: '74000333',
      },
      experiencias: [{ experiencia_id: 1, tempo_em_meses: 24 }],
    };

    it('deve criar uma promotora com endereço e experiências e retornar 201', async () => {
      // Ajusta o ID da experiência para o que foi criado no beforeEach
      promotoraData.experiencias[0].experiencia_id = sampleExperienciaId;
      
      const response = await request(app)
        .post('/api/promotoras')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(promotoraData);

      expect(response.statusCode).toBe(201);
      expect(response.body).toHaveProperty('id');
      expect(response.body.nome).toBe(promotoraData.nome);
      expect(response.body).toHaveProperty('endereco');
      
      // Verifica se a experiência foi associada (pela busca detalhada)
      const findResponse = await request(app).get(`/api/promotoras/${response.body.id}`).set('Authorization', `Bearer ${adminToken}`);
      expect(findResponse.body.experiencias).toHaveLength(1);
      expect(findResponse.body.experiencias[0].id).toBe(sampleExperienciaId);
    });
  });

  // --- Testes para a rota GET /api/promotoras ---
  describe('GET /api/promotoras', () => {
    it('deve retornar 200 e a lista de promotoras', async () => {
      // Cria uma promotora para garantir que a lista não esteja vazia
      await PromotoraController.createPromotora({
        nome: 'Promotora Listagem', cpf: '99988877766', username: 'list', senha: '123', telefone: '123',
        possui_carro: false, possui_moto: false, tipo_chave_pix: 'CPF', chave_pix: '123',
        endereco: { logradouro: 'R', numero: '1', bairro: 'B', cidade: 'C', estado: 'GO', cep: '123' }
      } as any);
      
      const response = await request(app)
        .get('/api/promotoras')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.statusCode).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBe(1);
    });
  });
});

// Importação dummy para o controller apenas para o 'beforeEach' funcionar
import PromotoraController from '../../src/controller/PromotoraController';