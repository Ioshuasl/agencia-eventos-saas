import request from 'supertest';
import app from '../../src/app';
import { Usuario, Permissao, UsuarioPermissao, Fornecedor, Endereco } from '../../src/models';
import sequelize from '../../src/config/database';

describe('Testes de Integração para /api/fornecedores', () => {

  let adminToken: string;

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
    await Fornecedor.destroy({ where: {}, truncate: true, cascade: true });
    await Endereco.destroy({ where: {}, truncate: true, cascade: true });

    // Cria as permissões necessárias para o CRUD de fornecedor
    const permissoes = await Permissao.bulkCreate([
      { acao: 'fornecedor:criar', descricao: 'Pode criar fornecedores' },
      { acao: 'fornecedor:listar', descricao: 'Pode listar fornecedores' },
      { acao: 'fornecedor:visualizar', descricao: 'Pode ver um fornecedor' },
      { acao: 'fornecedor:editar', descricao: 'Pode editar um fornecedor' },
      { acao: 'fornecedor:deletar', descricao: 'Pode deletar um fornecedor' },
    ]);

    // Cria um usuário admin
    const adminUser = await Usuario.create({
      nome: 'Admin Fornecedor', email: 'admin.fornecedor@teste.com',
      username: 'adminfornecedor', senha: 'senha_segura',
    });

    // Associa todas as permissões ao admin
    await UsuarioPermissao.bulkCreate(permissoes.map(p => ({
      usuario_id: adminUser.id, permissao_id: p.id,
    })));

    // Faz login para obter o token
    const loginResponse = await request(app)
      .post('/api/login')
      .send({ email: 'admin.fornecedor@teste.com', senha: 'senha_segura' });
    
    adminToken = loginResponse.body.token;
  });

  // Fecha a conexão com o banco no final
  afterAll(async () => {
    await sequelize.close();
  });

  // --- Testes para a rota POST /api/fornecedores ---
  describe('POST /api/fornecedores', () => {
    const fornecedorData = {
      nome: 'Fornecedor de Bebidas Teste',
      cnpj: '44555666000177',
      telefone: '62966665555',
      endereco: {
        logradouro: 'Avenida das Distribuidoras', numero: '200', complemento: null,
        bairro: 'Polo Industrial', cidade: 'Goiânia', estado: 'GO', cep: '74000222',
      },
    };

    it('deve criar um fornecedor com sucesso e retornar 201', async () => {
      const response = await request(app)
        .post('/api/fornecedores')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(fornecedorData);

      expect(response.statusCode).toBe(201);
      expect(response.body).toHaveProperty('id');
      expect(response.body.nome).toBe(fornecedorData.nome);
      expect(response.body).toHaveProperty('endereco');
      expect(response.body.endereco.cep).toBe(fornecedorData.endereco.cep);
    });

    it('deve retornar 401 se não houver token', async () => {
      const response = await request(app).post('/api/fornecedores').send(fornecedorData);
      expect(response.statusCode).toBe(401);
    });

    it('deve retornar 400 para dados inválidos', async () => {
      const dadosInvalidos = { nome: 'Invalido' }; // Faltando CNPJ, telefone, endereço
      const response = await request(app)
        .post('/api/fornecedores')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(dadosInvalidos);
      expect(response.statusCode).toBe(400);
    });
  });

  // --- Testes para a rota GET /api/fornecedores/:id ---
  describe('GET /api/fornecedores/:id', () => {
    it('deve retornar 200 e os dados de um fornecedor específico', async () => {
      // Cria um endereço e um fornecedor para o teste
      const endereco = await Endereco.create({ logradouro: 'Rua', numero: '1', bairro: 'B', cidade: 'C', estado: 'GO', cep: '12345678'});
      const fornecedor = await Fornecedor.create({ nome: 'Busca por ID', cnpj: '12312312312312', telefone: '123', endereco_id: endereco.id });
      
      const response = await request(app)
        .get(`/api/fornecedores/${fornecedor.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.id).toBe(fornecedor.id);
      expect(response.body).toHaveProperty('endereco');
    });

    it('deve retornar 404 para um ID de fornecedor que não existe', async () => {
      const response = await request(app)
        .get('/api/fornecedores/9999')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.statusCode).toBe(404);
    });
  });

  // --- Testes para a rota PUT /api/fornecedores/:id ---
  describe('PUT /api/fornecedores/:id', () => {
    it('deve atualizar um fornecedor com sucesso e retornar 200', async () => {
      const endereco = await Endereco.create({ logradouro: 'Rua', numero: '1', bairro: 'B', cidade: 'C', estado: 'GO', cep: '12345678'});
      const fornecedor = await Fornecedor.create({ nome: 'Original', cnpj: '12312312312312', telefone: '123', endereco_id: endereco.id });
      const dadosUpdate = { nome: 'Nome Atualizado do Fornecedor' };

      const response = await request(app)
        .put(`/api/fornecedores/${fornecedor.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(dadosUpdate);

      expect(response.statusCode).toBe(200);
      expect(response.body.nome).toBe(dadosUpdate.nome);
    });
  });

  // --- Testes para a rota DELETE /api/fornecedores/:id ---
  describe('DELETE /api/fornecedores/:id', () => {
    it('deve deletar um fornecedor com sucesso e retornar 200', async () => {
      const endereco = await Endereco.create({ logradouro: 'Rua', numero: '1', bairro: 'B', cidade: 'C', estado: 'GO', cep: '12345678'});
      const fornecedor = await Fornecedor.create({ nome: 'Para Deletar', cnpj: '12312312312312', telefone: '123', endereco_id: endereco.id });
      
      const response = await request(app)
        .delete(`/api/fornecedores/${fornecedor.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.message).toContain('deletados com sucesso');

      // Verifica se o fornecedor foi realmente deletado
      const findResponse = await request(app).get(`/api/fornecedores/${fornecedor.id}`).set('Authorization', `Bearer ${adminToken}`);
      expect(findResponse.statusCode).toBe(404);
    });
  });
});