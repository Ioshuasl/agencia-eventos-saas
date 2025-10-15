import request from 'supertest';
import app from '../../src/app';
import { Usuario, Permissao, UsuarioPermissao, LancamentoFinanceiro } from '../../src/models';
import sequelize from '../../src/config/database';
import { LancamentoTipoEnum } from '../../src/interfaces/LancamentoTipoEnum';
import { CategoriaEntidadeEnum } from '../../src/interfaces/CategoriaEntidadeEnum';
import { LancamentoStatusEnum } from '../../src/interfaces/LancamentoStatusEnum';

describe('Testes de Integração para /api/lancamentos', () => {

  let adminToken: string;

  beforeAll(async () => {
    await sequelize.sync({ force: true });
  });

  beforeEach(async () => {
    // Limpeza completa das tabelas
    await sequelize.truncate({ cascade: true, restartIdentity: true });

    // Cenário de Admin com permissões financeiras
    const permissoes = await Permissao.bulkCreate([
      { acao: 'financeiro:criar' }, { acao: 'financeiro:listar' },
      { acao: 'financeiro:visualizar' }, { acao: 'financeiro:editar' }, { acao: 'financeiro:deletar' }
    ]);
    const adminUser = await Usuario.create({
      nome: 'Admin Financeiro', email: 'admin.finan@teste.com', username: 'adminfinan', senha: 'senha_segura'
    });
    await UsuarioPermissao.bulkCreate(permissoes.map(p => ({ usuario_id: adminUser.id, permissao_id: p.id })));
    const loginResponse = await request(app).post('/api/login').send({ email: 'admin.finan@teste.com', senha: 'senha_segura' });
    adminToken = loginResponse.body.token;
  });

  afterAll(async () => {
    await sequelize.close();
  });

  // --- Testes para a rota POST /api/lancamentos ---
  describe('POST /api/lancamentos', () => {
    const lancamentoData = {
      tipo: LancamentoTipoEnum.Receber,
      categoria_entidade: CategoriaEntidadeEnum.OutrosLancamentos,
      descricao: 'Receita de serviço avulso',
      valor: 1500.75,
      data_vencimento: new Date(),
    };

    it('deve criar um lançamento financeiro com sucesso e retornar 201', async () => {
      const response = await request(app)
        .post('/api/lancamentos')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(lancamentoData);

      expect(response.statusCode).toBe(201);
      expect(response.body).toHaveProperty('id');
      expect(response.body.descricao).toBe(lancamentoData.descricao);
      // Sequelize retorna valores decimais como strings
      expect(response.body.valor).toBe('1500.75');
    });

    it('deve retornar 400 para dados inválidos (ex: valor negativo)', async () => {
      const dadosInvalidos = { ...lancamentoData, valor: -100 };
      const response = await request(app)
        .post('/api/lancamentos')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(dadosInvalidos);
      expect(response.statusCode).toBe(400);
      expect(response.body).toHaveProperty('errors');
    });
  });

  // --- Testes para a rota GET /api/lancamentos ---
  describe('GET /api/lancamentos', () => {
    beforeEach(async () => {
      // Cria um cenário com diferentes lançamentos para testar os filtros
      await LancamentoFinanceiro.bulkCreate([
        { tipo: LancamentoTipoEnum.Pagar, status: LancamentoStatusEnum.Pendente, categoria_entidade: CategoriaEntidadeEnum.OutrosLancamentos, descricao: 'Conta de luz', valor: 200 },
        { tipo: LancamentoTipoEnum.Pagar, status: LancamentoStatusEnum.Pago, categoria_entidade: CategoriaEntidadeEnum.OutrosLancamentos, descricao: 'Aluguel', valor: 1200 },
        { tipo: LancamentoTipoEnum.Receber, status: LancamentoStatusEnum.Pendente, categoria_entidade: CategoriaEntidadeEnum.OutrosLancamentos, descricao: 'Recebimento A', valor: 500 },
      ]);
    });

    it('deve retornar 200 e todos os lançamentos se nenhum filtro for aplicado', async () => {
      const response = await request(app)
        .get('/api/lancamentos')
        .set('Authorization', `Bearer ${adminToken}`);
        
      expect(response.statusCode).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body).toHaveLength(3);
    });

    it('deve retornar apenas lançamentos do tipo "pagar" ao usar o filtro', async () => {
      const response = await request(app)
        .get('/api/lancamentos?tipo=pagar')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.statusCode).toBe(200);
      expect(response.body).toHaveLength(2);
      expect(response.body.every((l: any) => l.tipo === LancamentoTipoEnum.Pagar)).toBe(true);
    });

    it('deve retornar apenas lançamentos com status "pendente" ao usar o filtro', async () => {
        const response = await request(app)
          .get('/api/lancamentos?status=pendente')
          .set('Authorization', `Bearer ${adminToken}`);
  
        expect(response.statusCode).toBe(200);
        expect(response.body).toHaveLength(2);
        expect(response.body.every((l: any) => l.status === LancamentoStatusEnum.Pendente)).toBe(true);
    });
  });

  // --- Testes para a rota PUT /api/lancamentos/:id ---
  describe('PUT /api/lancamentos/:id', () => {
    it('deve atualizar um lançamento (ex: marcar como pago) e retornar 200', async () => {
      const lancamento = await LancamentoFinanceiro.create({
        tipo: LancamentoTipoEnum.Pagar, status: LancamentoStatusEnum.Pendente, categoria_entidade: CategoriaEntidadeEnum.OutrosLancamentos,
        descricao: 'Conta a ser paga', valor: 100
      });
      const dadosUpdate = { status: LancamentoStatusEnum.Pago, data_liquidacao: new Date() };

      const response = await request(app)
        .put(`/api/lancamentos/${lancamento.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(dadosUpdate);

      expect(response.statusCode).toBe(200);
      expect(response.body.status).toBe(LancamentoStatusEnum.Pago);
      expect(response.body.data_liquidacao).not.toBeNull();
    });
  });

  // --- Testes para a rota DELETE /api/lancamentos/:id ---
  describe('DELETE /api/lancamentos/:id', () => {
    it('deve deletar um lançamento com sucesso e retornar 200', async () => {
      const lancamento = await LancamentoFinanceiro.create({
        tipo: LancamentoTipoEnum.Pagar, status: LancamentoStatusEnum.Pendente, categoria_entidade: CategoriaEntidadeEnum.OutrosLancamentos,
        descricao: 'Para Deletar', valor: 100
      });
      
      const response = await request(app)
        .delete(`/api/lancamentos/${lancamento.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.message).toContain('deletado com sucesso');

      // Verifica se o lançamento foi realmente deletado
      const foundLancamento = await LancamentoFinanceiro.findByPk(lancamento.id);
      expect(foundLancamento).toBeNull();
    });
  });
});