import request from 'supertest';
import app from '../../src/app';
import { Usuario, Permissao, UsuarioPermissao, Cliente, Promotora, Fornecedor, Endereco, Avaliacao } from '../../src/models';
import sequelize from '../../src/config/database';
import { AvaliacaoEntidadeEnum } from '../../src/interfaces/AvaliacaoEntidadeEnum';
import { TipoChavePixEnum } from '../../src/interfaces/TipoChavePixEnum';

describe('Testes de Integração para /api/avaliacoes', () => {

  let adminToken: string;
  let sampleClienteId: number;
  let samplePromotoraId: number;
  let sampleFornecedorId: number;

  beforeAll(async () => {
    await sequelize.sync({ force: true });
  });

  beforeEach(async () => {
    // Limpeza completa das tabelas
    await sequelize.truncate({ cascade: true, restartIdentity: true });

    // Cenário de Admin com permissão para criar avaliações
    const permissao = await Permissao.create({ acao: 'avaliacao:criar' });
    const adminUser = await Usuario.create({
      nome: 'Admin Avaliacao', email: 'admin.aval@teste.com', username: 'adminaval', senha: 'senha_segura'
    });
    await UsuarioPermissao.create({ usuario_id: adminUser.id, permissao_id: permissao.id });
    const loginResponse = await request(app).post('/api/login').send({ email: 'admin.aval@teste.com', senha: 'senha_segura' });
    adminToken = loginResponse.body.token;

    // Cria entidades de apoio para serem avaliadas
    const endereco = await Endereco.create({ logradouro: 'Rua', numero: '1', bairro: 'B', cidade: 'C', estado: 'GO', cep: '123' } as any);
    const cliente = await Cliente.create({ nome_fantasia: 'Cliente Avaliado', cnpj: '123', telefone_empresa: '123', representante: 'Rep', telefone_representante: '123', endereco_id: endereco.id });
    sampleClienteId = cliente.id;
    
    const promotora = await Promotora.create({ nome: 'Promotora Avaliada', cpf: '123',instagram:'@promotora_avaliada1', username: 'aval', senha: '123', telefone: '123', possui_carro: false, possui_moto: false, tipo_chave_pix: TipoChavePixEnum.CPF, chave_pix: '123', endereco_id: endereco.id });
    samplePromotoraId = promotora.id;
    
    const fornecedor = await Fornecedor.create({ nome: 'Fornecedor Avaliado', cnpj: '456', telefone: '456', endereco_id: endereco.id });
    sampleFornecedorId = fornecedor.id;
  });

  afterAll(async () => {
    await sequelize.close();
  });

  // --- Testes para a rota POST /api/avaliacoes ---
  describe('POST /api/avaliacoes', () => {
    
    it('deve criar uma avaliação para um CLIENTE com sucesso e retornar 201', async () => {
      const avaliacaoData = {
        entidade_tipo: AvaliacaoEntidadeEnum.Cliente,
        entidade_id: sampleClienteId,
        nota: 5,
        comentario: 'Excelente cliente!',
      };

      const response = await request(app)
        .post('/api/avaliacoes')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(avaliacaoData);

      expect(response.statusCode).toBe(201);
      expect(response.body).toHaveProperty('id');
      expect(response.body.entidade_tipo).toBe('cliente');
      expect(response.body.entidade_id).toBe(sampleClienteId);
      expect(response.body.nota).toBe(5);
    });

    it('deve criar uma avaliação para uma PROMOTORA com sucesso e retornar 201', async () => {
        const avaliacaoData = {
          entidade_tipo: AvaliacaoEntidadeEnum.Promotora,
          entidade_id: samplePromotoraId,
          nota: 4,
        };
  
        const response = await request(app)
          .post('/api/avaliacoes')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(avaliacaoData);
  
        expect(response.statusCode).toBe(201);
        expect(response.body.entidade_tipo).toBe('promotora');
        expect(response.body.entidade_id).toBe(samplePromotoraId);
    });

    it('deve retornar 400 se a entidade a ser avaliada não existir', async () => {
      const avaliacaoData = {
        entidade_tipo: AvaliacaoEntidadeEnum.Fornecedor,
        entidade_id: 9999, // ID não existente
        nota: 3,
      };

      const response = await request(app)
        .post('/api/avaliacoes')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(avaliacaoData);
      
      expect(response.statusCode).toBe(400);
      expect(response.body.message).toContain('não foi encontrada');
    });

    it('deve retornar 400 se a nota for inválida (ex: 6)', async () => {
        const avaliacaoData = {
          entidade_tipo: AvaliacaoEntidadeEnum.Cliente,
          entidade_id: sampleClienteId,
          nota: 6, // Nota inválida
        };
  
        const response = await request(app)
          .post('/api/avaliacoes')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(avaliacaoData);
        
        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty('errors');
        expect(response.body.errors.body.nota[0]).toContain('no máximo 5');
    });

    it('deve retornar 401 se não houver token', async () => {
        const response = await request(app)
          .post('/api/avaliacoes')
          .send({ entidade_tipo: 'cliente', entidade_id: 1, nota: 5 });
        
        expect(response.statusCode).toBe(401);
    });
  });
});