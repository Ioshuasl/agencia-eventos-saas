import request from 'supertest';
import app from '../../src/app';
import { Usuario, Permissao, UsuarioPermissao, Cliente, Endereco } from '../../src/models';
import sequelize from '../../src/config/database';

describe('Testes de Integração para /api/clientes', () => {

  let adminToken: string;
  let adminUserId: number;

  // Antes de todos os testes, limpa e recria o banco de dados
  beforeAll(async () => {
    await sequelize.sync({ force: true });
  });

  // Antes de cada teste, cria um cenário limpo com um usuário admin e seu token
  beforeEach(async () => {
    // Limpa as tabelas para garantir isolamento
    await UsuarioPermissao.destroy({ where: {} });
    await Permissao.destroy({ where: {} });
    await Usuario.destroy({ where: {} });
    await Cliente.destroy({ where: {}, truncate: true, cascade: true });
    await Endereco.destroy({ where: {}, truncate: true, cascade: true });

    // Cria as permissões necessárias para o CRUD de cliente
    const permissoes = await Permissao.bulkCreate([
      { acao: 'cliente:criar', descricao: 'Pode criar clientes' },
      { acao: 'cliente:listar', descricao: 'Pode listar clientes' },
      { acao: 'cliente:visualizar', descricao: 'Pode ver um cliente' },
      { acao: 'cliente:editar', descricao: 'Pode editar um cliente' },
      { acao: 'cliente:deletar', descricao: 'Pode deletar um cliente' },
    ]);

    // Cria um usuário admin
    const adminUser = await Usuario.create({
      nome: 'Admin Teste',
      email: 'admin.cliente@teste.com',
      username: 'admincliente',
      senha: 'senha_segura', // O controller criptografa, mas para o seed, precisamos fazer manualmente
    });
    adminUserId = adminUser.id;

    // Associa todas as permissões ao admin
    await UsuarioPermissao.bulkCreate(permissoes.map(p => ({
      usuario_id: adminUser.id,
      permissao_id: p.id,
    })));

    // Faz login para obter o token
    const loginResponse = await request(app)
      .post('/api/login')
      .send({ email: 'admin.cliente@teste.com', senha: 'senha_segura' });
    
    adminToken = loginResponse.body.token;
  });

  // Fecha a conexão com o banco no final
  afterAll(async () => {
    await sequelize.close();
  });

  // --- Testes para a rota POST /api/clientes ---
  describe('POST /api/clientes', () => {
    const clienteData = {
      nome_fantasia: 'Cliente Integration Test',
      cnpj: '11222333000144',
      telefone_empresa: '6233334444',
      representante: 'Rep Teste',
      telefone_representante: '62988887777',
      endereco: {
        logradouro: 'Avenida Integração', numero: '100', complemento: null,
        bairro: 'Setor de Testes', cidade: 'Goiânia', estado: 'GO', cep: '74000111',
      },
    };

    it('deve criar um cliente com sucesso e retornar 201', async () => {
      const response = await request(app)
        .post('/api/clientes')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(clienteData);

      expect(response.statusCode).toBe(201);
      expect(response.body).toHaveProperty('id');
      expect(response.body.nome_fantasia).toBe(clienteData.nome_fantasia);
      expect(response.body).toHaveProperty('endereco');
      expect(response.body.endereco.logradouro).toBe(clienteData.endereco.logradouro);
    });

    it('deve retornar 401 se não houver token', async () => {
      const response = await request(app).post('/api/clientes').send(clienteData);
      expect(response.statusCode).toBe(401);
    });
  });

  // --- Testes para a rota GET /api/clientes ---
  describe('GET /api/clientes', () => {
    it('deve retornar 200 e uma lista de clientes', async () => {
      // Cria um cliente primeiro para garantir que a lista não esteja vazia
      await ClienteController.createCliente({ /* ... dados do cliente ... */ } as any);

      const response = await request(app)
        .get('/api/clientes')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.statusCode).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBe(1);
    });
  });

  // --- Testes para a rota GET /api/clientes/:id ---
  describe('GET /api/clientes/:id', () => {
    it('deve retornar 200 e os dados de um cliente específico', async () => {
      const cliente = await Cliente.create({ nome_fantasia: 'Busca por ID', cnpj: '55666777000188', endereco_id: 1, telefone_empresa: '', representante: '', telefone_representante: '' });
      
      const response = await request(app)
        .get(`/api/clientes/${cliente.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.id).toBe(cliente.id);
    });

    it('deve retornar 404 para um ID de cliente que não existe', async () => {
      const response = await request(app)
        .get('/api/clientes/9999')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.statusCode).toBe(404);
    });
  });

  // --- Testes para a rota PUT /api/clientes/:id ---
  describe('PUT /api/clientes/:id', () => {
    it('deve atualizar um cliente com sucesso e retornar 200', async () => {
      const cliente = await Cliente.create({ nome_fantasia: 'Original', cnpj: '55666777000188', endereco_id: 1, /*... */ } as any);
      const dadosUpdate = { nome_fantasia: 'Nome Atualizado' };

      const response = await request(app)
        .put(`/api/clientes/${cliente.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(dadosUpdate);

      expect(response.statusCode).toBe(200);
      expect(response.body.nome_fantasia).toBe(dadosUpdate.nome_fantasia);
    });
  });

  // --- Testes para a rota DELETE /api/clientes/:id ---
  describe('DELETE /api/clientes/:id', () => {
    it('deve deletar um cliente com sucesso e retornar 200', async () => {
      const cliente = await Cliente.create({ nome_fantasia: 'Para Deletar', cnpj: '55666777000188', endereco_id: 1, /*... */ } as any);
      
      const response = await request(app)
        .delete(`/api/clientes/${cliente.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.message).toContain('deletados com sucesso');

      // Verifica se o cliente foi realmente deletado
      const findResponse = await request(app).get(`/api/clientes/${cliente.id}`).set('Authorization', `Bearer ${adminToken}`);
      expect(findResponse.statusCode).toBe(404);
    });
  });
});

// Importação dummy para o controller apenas para o 'beforeEach' funcionar sem um controller real
// Em um teste real, o controller seria chamado pela rota, não diretamente.
import ClienteController from '../../src/controller/ClienteController';