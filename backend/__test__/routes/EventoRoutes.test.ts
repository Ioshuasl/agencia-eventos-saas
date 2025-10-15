import request from 'supertest';
import app from '../../src/app';
import { Usuario, Permissao, UsuarioPermissao, Evento, Cliente, Promotora, ItemEvento } from '../../src/models';
import { EventoStatusEnum } from '../../src/interfaces/EventoStatusEnum';
import sequelize from '../../src/config/database';

describe('Testes de Integração para /api/eventos', () => {

  let adminToken: string;
  let sampleCliente: Cliente;
  let samplePromotora: Promotora;

  beforeAll(async () => {
    await sequelize.sync({ force: true });
  });

  beforeEach(async () => {
    // Limpeza completa das tabelas
    await sequelize.truncate({ cascade: true, restartIdentity: true });

    // Cenário de Admin com todas as permissões de evento
    const permissoes = await Permissao.bulkCreate([
      { acao: 'evento:criar' }, { acao: 'evento:listar' }, { acao: 'evento:visualizar' },
      { acao: 'evento:editar' }, { acao: 'evento:deletar' }, { acao: 'evento:gerenciar_promotoras' }
    ]);
    const adminUser = await Usuario.create({
      nome: 'Admin Evento', email: 'admin.evento@teste.com', username: 'adminevento', senha: 'senha_segura'
    });
    await UsuarioPermissao.bulkCreate(permissoes.map(p => ({ usuario_id: adminUser.id, permissao_id: p.id })));
    const loginResponse = await request(app).post('/api/login').send({ email: 'admin.evento@teste.com', senha: 'senha_segura' });
    adminToken = loginResponse.body.token;

    // Cria entidades de apoio para usar nos testes
    sampleCliente = await Cliente.create({ nome_fantasia: 'Cliente Padrão', cnpj: '123', telefone_empresa: '123', representante: 'Rep', telefone_representante: '123', endereco_id: 1 } as any);
    samplePromotora = await Promotora.create({ nome: 'Promotora Padrão', cpf: '123', username: 'promo', senha: '123', telefone: '123', possui_carro: false, possui_moto: false, tipo_chave_pix: 'CPF', chave_pix: '123', endereco_id: 1 } as any);
  });

  afterAll(async () => {
    await sequelize.close();
  });

  // --- Testes para a rota POST /api/eventos (Criação de Orçamento) ---
  describe('POST /api/eventos', () => {
    const orcamentoData = {
      cliente_id: 1,
      tipo_evento: 'Lançamento de Produto',
      data: new Date(),
      data_inicio: new Date(),
      valor: 5000,
      itens: [
        { descricao: 'Aluguel de som', tipo_unidade: 'diaria', quantidade: 1, valor_unitario: 1000 },
        { descricao: 'Serviço de buffet', tipo_unidade: 'pessoa', quantidade: 50, valor_unitario: 80 },
      ],
    };

    it('deve criar um novo evento com status "orçamento" e retornar 201', async () => {
      orcamentoData.cliente_id = sampleCliente.id; // Garante o ID correto
      
      const response = await request(app)
        .post('/api/eventos')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(orcamentoData);

      expect(response.statusCode).toBe(201);
      expect(response.body).toHaveProperty('id');
      expect(response.body.status).toBe(EventoStatusEnum.Orcamento); // Verifica o status padrão
      expect(response.body.cliente_id).toBe(sampleCliente.id);
      expect(response.body).toHaveProperty('itens');
      expect(response.body.itens.length).toBe(2);
    });
  });

  // --- Testes para a rota GET /api/eventos (Listagem com filtro) ---
  describe('GET /api/eventos', () => {
    it('deve retornar apenas os eventos com status "orçamento" ao usar o filtro', async () => {
      // Cria um orçamento e um evento aprovado
      await Evento.create({ cliente_id: sampleCliente.id, status: EventoStatusEnum.Orcamento, data: new Date(), data_inicio: new Date(), tipo_evento: 'Orc', valor: 1 } as any);
      await Evento.create({ cliente_id: sampleCliente.id, status: EventoStatusEnum.Aprovado, data: new Date(), data_inicio: new Date(), tipo_evento: 'Evt', valor: 1 } as any);

      const response = await request(app)
        .get('/api/eventos?status=orçamento')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.statusCode).toBe(200);
      expect(response.body).toHaveLength(1);
      expect(response.body[0].status).toBe(EventoStatusEnum.Orcamento);
    });
  });

  // --- Testes para a rota PUT /api/eventos/:id (Conversão de Orçamento) ---
  describe('PUT /api/eventos/:id', () => {
    it('deve permitir a atualização de um orçamento para um evento aprovado', async () => {
      const orcamento = await Evento.create({ cliente_id: sampleCliente.id, status: EventoStatusEnum.Orcamento, data: new Date(), data_inicio: new Date(), tipo_evento: 'A ser aprovado', valor: 1 } as any);
      const updateData = { status: EventoStatusEnum.Aprovado };

      const response = await request(app)
        .put(`/api/eventos/${orcamento.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(updateData);
      
      expect(response.statusCode).toBe(200);
      expect(response.body.id).toBe(orcamento.id);
      expect(response.body.status).toBe(EventoStatusEnum.Aprovado);
    });
  });

  // --- Testes para o gerenciamento de promotoras no evento ---
  describe('POST /eventos/:id/promotoras', () => {
    it('deve associar uma promotora a um evento com sucesso e retornar 201', async () => {
      const evento = await Evento.create({ cliente_id: sampleCliente.id, status: EventoStatusEnum.Aprovado, data: new Date(), data_inicio: new Date(), tipo_evento: 'Show', valor: 1 } as any);
      const associacaoData = {
        promotora_id: samplePromotora.id,
        cache: 250.00,
      };

      const response = await request(app)
        .post(`/api/eventos/${evento.id}/promotoras`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(associacaoData);
      
      expect(response.statusCode).toBe(201);
      expect(response.body.evento_id).toBe(evento.id);
      expect(response.body.promotora_id).toBe(samplePromotora.id);
    });
  });
});