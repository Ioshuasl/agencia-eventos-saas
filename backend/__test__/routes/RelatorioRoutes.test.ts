import request from 'supertest';
import app from '../../src/app';
import { Usuario, Permissao, UsuarioPermissao, Evento, Cliente, Promotora, Endereco, RegistroPonto, EventoPromotora, EventoFornecedor, LancamentoFinanceiro } from '../../src/models';
import sequelize from '../../src/config/database';
import { TipoRegistroEnum } from '../../src/interfaces/TipoRegistroEnum';
import { LancamentoTipoEnum } from '../../src/interfaces/LancamentoTipoEnum';
import { LancamentoStatusEnum } from '../../src/interfaces/LancamentoStatusEnum';
import { CategoriaEntidadeEnum } from '../../src/interfaces/CategoriaEntidadeEnum';
import { TipoChavePixEnum } from '../../src/interfaces/TipoChavePixEnum';

describe('Testes de Integração para Relatórios', () => {

  let adminToken: string;
  let sampleEvento: Evento;
  let samplePromotora: Promotora;

  beforeAll(async () => {
    await sequelize.sync({ force: true });
  });

  beforeEach(async () => {
    await sequelize.truncate({ cascade: true, restartIdentity: true });

    // Cenário de Admin com todas as permissões de relatório
    const permissoes = await Permissao.bulkCreate([
      { acao: 'relatorio:visualizar' }, { acao: 'relatorio:clientes' },
      { acao: 'relatorio:rentabilidade' }, { acao: 'relatorio:financeiro' }
    ]);
    const adminUser = await Usuario.create({
      nome: 'Admin Relatório', email: 'admin.relatorio@teste.com', username: 'adminrelatorio', senha: 'senha_segura'
    });
    await UsuarioPermissao.bulkCreate(permissoes.map(p => ({ usuario_id: adminUser.id, permissao_id: p.id })));
    const loginResponse = await request(app).post('/api/login').send({ email: 'admin.relatorio@teste.com', senha: 'senha_segura' });
    adminToken = loginResponse.body.token;

    // Cria entidades de apoio
    const endereco = await Endereco.create({ logradouro: 'Rua', numero: '1', bairro: 'B', cidade: 'C', estado: 'GO', cep: '123' } as any);
    const cliente = await Cliente.create({ nome_fantasia: 'Cliente Relatório', cnpj: '123', telefone_empresa: '123', representante: 'Rep', telefone_representante: '123', endereco_id: endereco.id });
    sampleEvento = await Evento.create({ cliente_id: cliente.id, data: new Date(), data_inicio: new Date(), tipo_evento: 'Tipo A', valor: 10000, usuario_id: 1 });
    samplePromotora = await Promotora.create({ nome: 'Promotora Relatório', cpf: '123', instagram:'@promotora_relatorio', username: 'rel', senha: '123', telefone: '123', possui_carro: false, possui_moto: false, tipo_chave_pix: TipoChavePixEnum.CPF, chave_pix: '123', endereco_id: endereco.id });
  });

  afterAll(async () => {
    await sequelize.close();
  });

  // --- Testes para o Relatório de Atividades das Promotoras ---
  describe('GET /api/eventos/:id/relatorio-atividades', () => {
    it('deve retornar 200 e o relatório de atividades com horas calculadas corretamente', async () => {
      // Cria o cenário para o relatório
      await EventoPromotora.create({ evento_id: sampleEvento.id, promotora_id: samplePromotora.id, cache: 500, gastos_extras: 50, descontos: 20 });
      await RegistroPonto.bulkCreate([
        // Turno de 3 horas
        { evento_id: sampleEvento.id, promotora_id: samplePromotora.id, tipo_registro: TipoRegistroEnum.Entrada, hora_registro: new Date('2025-10-15T09:00:00Z') },
        { evento_id: sampleEvento.id, promotora_id: samplePromotora.id, tipo_registro: TipoRegistroEnum.Saida, hora_registro: new Date('2025-10-15T12:00:00Z') }
      ]);

      const response = await request(app)
        .get(`/api/eventos/${sampleEvento.id}/relatorio-atividades`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.statusCode).toBe(200);
      const relatorio = response.body.relatorio_promotoras[0];
      expect(relatorio.nome_promotora).toBe('Promotora Relatório');
      expect(relatorio.total_horas_trabalhadas).toBe('3.00');
      expect(relatorio.financeiro_promotora.valor_final_calculado).toBe(530); // 500 + 50 - 20
    });
  });

  // --- Testes para o Relatório Financeiro do Evento ---
  describe('GET /api/eventos/:id/relatorio-financeiro', () => {
    it('deve retornar 200 e o relatório financeiro com lucro calculado corretamente', async () => {
      // Cria cenário financeiro
      await EventoPromotora.create({ evento_id: sampleEvento.id, promotora_id: samplePromotora.id, cache: 1000, gastos_extras: 100, descontos: 50 }); // Custo: 1050
      await EventoFornecedor.create({ evento_id: sampleEvento.id, fornecedor_id: 1, item_descricao: 'Som', valor: 450 }); // Custo: 450

      const response = await request(app)
        .get(`/api/eventos/${sampleEvento.id}/relatorio-financeiro`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.receita.valor_contratado).toBe('10000.00');
      expect(response.body.despesas.custo_total_promotoras).toBe(1050);
      expect(response.body.despesas.custo_total_fornecedores).toBe(450);
      expect(response.body.despesas.despesas_totais).toBe(1500);
      expect(response.body.resultado.lucro_final_calculado).toBe(8500); // 10000 - 1500
    });
  });

  // --- Testes para o Relatório de Análise de Clientes ---
  describe('GET /api/relatorios/analise-clientes', () => {
    it('deve retornar 200 e a lista de clientes ranqueados por receita', async () => {
      // Cria mais um cliente e eventos para testar o ranking
      const clienteB = await Cliente.create({ nome_fantasia: 'Cliente B', cnpj: '456', telefone_empresa: '456', representante: 'RepB', telefone_representante: '456', endereco_id: 1 } as any);
      await Evento.create({ cliente_id: clienteB.id, data: new Date(), data_inicio: new Date(), tipo_evento: 'Evento Caro', valor: 20000, usuario_id: 1 });

      const response = await request(app)
        .get('/api/relatorios/analise-clientes')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.statusCode).toBe(200);
      expect(response.body).toHaveLength(2);
      // Cliente B deve vir primeiro por ter maior receita
      expect(response.body[0].nome_fantasia).toBe('Cliente B');
      expect(response.body[0].receita_total).toBe('20000.00');
      expect(response.body[1].nome_fantasia).toBe('Cliente Relatório');
    });
  });

  // --- Testes para o Relatório de Fluxo de Caixa ---
  describe('GET /api/relatorios/fluxo-de-caixa', () => {
    it('deve retornar 200 e o fluxo de caixa calculado para o período', async () => {
      // Cria cenário financeiro
      await LancamentoFinanceiro.bulkCreate([
        { tipo: LancamentoTipoEnum.Receber, status: LancamentoStatusEnum.Recebido, categoria_entidade: CategoriaEntidadeEnum.OutrosLancamentos, descricao: 'R1', valor: 1000, data_liquidacao: new Date('2025-10-10') },
        { tipo: LancamentoTipoEnum.Pagar, status: LancamentoStatusEnum.Pago, categoria_entidade: CategoriaEntidadeEnum.OutrosLancamentos, descricao: 'P1', valor: 300, data_liquidacao: new Date('2025-10-12') },
        { tipo: LancamentoTipoEnum.Pagar, status: LancamentoStatusEnum.Pendente, categoria_entidade: CategoriaEntidadeEnum.OutrosLancamentos, descricao: 'P2', valor: 200, data_vencimento: new Date('2025-10-20') },
      ]);

      const response = await request(app)
        .get('/api/relatorios/fluxo-de-caixa?dataInicio=2025-10-01&dataFim=2025-10-31')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.realizado.total_recebido).toBe(1000);
      expect(response.body.realizado.total_pago).toBe(300);
      expect(response.body.realizado.saldo_do_periodo).toBe(700);
      expect(response.body.pendente.total_a_pagar).toBe(200);
    });
  });
});