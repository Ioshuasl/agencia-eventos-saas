import request from 'supertest';
import app from '../../src/app';
import { Usuario, Permissao, UsuarioPermissao, Evento, Cliente, Promotora, Endereco, EventoPromotora, LancamentoFinanceiro } from '../../src/models';
import sequelize from '../../src/config/database';
import { EventoStatusEnum } from '../../src/interfaces/EventoStatusEnum';
import { TipoChavePixEnum } from '../../src/interfaces/TipoChavePixEnum';

describe('Testes de Integração para a rota de Fechamento Financeiro', () => {

  let adminToken: string;
  let sampleEvento: Evento;
  let samplePromotora: Promotora;

  beforeAll(async () => {
    await sequelize.sync({ force: true });
  });

  beforeEach(async () => {
    // Limpeza completa das tabelas
    await sequelize.truncate({ cascade: true, restartIdentity: true });

    // Cenário de Admin com permissão para executar o fechamento
    const permissao = await Permissao.create({ acao: 'fechamento:executar' });
    const adminUser = await Usuario.create({
      nome: 'Admin Fechamento', email: 'admin.fecha@teste.com', username: 'adminfecha', senha: 'senha_segura'
    });
    await UsuarioPermissao.create({ usuario_id: adminUser.id, permissao_id: permissao.id });
    const loginResponse = await request(app).post('/api/login').send({ email: 'admin.fecha@teste.com', senha: 'senha_segura' });
    adminToken = loginResponse.body.token;

    // Cria entidades de apoio
    const endereco = await Endereco.create({ logradouro: 'Rua', numero: '1', bairro: 'B', cidade: 'C', estado: 'GO', cep: '123' } as any);
    const cliente = await Cliente.create({ nome_fantasia: 'Cliente Fechamento', cnpj: '123', telefone_empresa: '123', representante: 'Rep', telefone_representante: '123', endereco_id: endereco.id });
    sampleEvento = await Evento.create({ 
      cliente_id: cliente.id, 
      status: EventoStatusEnum.Finalizado, // Um evento pronto para ser fechado
      data: new Date(), data_inicio: new Date(), 
      tipo_evento: 'Evento Para Fechar', valor: 1000,
      usuario_id: 1
    });
    samplePromotora = await Promotora.create({ 
      nome: 'Promotora a Receber', cpf: '123', username: 'recebe', senha: '123', instagram: '@promotora_teste1', 
      telefone: '123', possui_carro: false, possui_moto: false, tipo_chave_pix: TipoChavePixEnum.CPF, chave_pix: '123', endereco_id: endereco.id 
    });

    // Associa a promotora ao evento com valores para o cálculo
    await EventoPromotora.create({ 
      evento_id: sampleEvento.id, 
      promotora_id: samplePromotora.id, 
      cache: 200,
      gastos_extras: 50.50,
      descontos: 10.00
    }); // Valor a pagar: 240.50
  });

  afterAll(async () => {
    await sequelize.close();
  });

  // --- Testes para a rota POST /api/eventos/:id/fechamento-promotoras ---
  describe('POST /api/eventos/:id/fechamento-promotoras', () => {
    
    it('deve executar o fechamento, gerar o lançamento financeiro, atualizar o status do evento e retornar 200', async () => {
      const fechamentoData = {
        data_vencimento: new Date('2025-11-05'),
      };

      // 1. Act: Executa o fechamento
      const response = await request(app)
        .post(`/api/eventos/${sampleEvento.id}/fechamento-promotoras`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(fechamentoData);

      // 2. Assert (Resposta da API)
      expect(response.statusCode).toBe(200);
      expect(response.body.message).toContain('Fechamento do evento realizado com sucesso');
      
      // 3. Assert (Verificação no Banco de Dados)
      
      // a) Verifica se o lançamento foi criado corretamente
      const lancamento = await LancamentoFinanceiro.findOne({ where: { evento_id: sampleEvento.id } });
      expect(lancamento).not.toBeNull();
      expect(lancamento!.tipo).toBe('pagar');
      expect(lancamento!.status).toBe('pendente');
      expect(lancamento!.entidade_id).toBe(samplePromotora.id);
      expect(lancamento!.categoria_entidade).toBe('promotora');
      expect(lancamento!.valor).toBe('240.50'); // 200 + 50.50 - 10.00

      // b) Verifica se o status do evento foi atualizado para 'Concluído'
      const eventoAtualizado = await Evento.findByPk(sampleEvento.id);
      expect(eventoAtualizado!.status).toBe(EventoStatusEnum.Concluido);
    });

    it('deve retornar 400 se o evento já estiver concluído', async () => {
      // Primeiro, executa o fechamento uma vez
      await request(app)
        .post(`/api/eventos/${sampleEvento.id}/fechamento-promotoras`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ data_vencimento: new Date() });
      
      // Tenta executar o fechamento uma segunda vez
      const response = await request(app)
        .post(`/api/eventos/${sampleEvento.id}/fechamento-promotoras`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ data_vencimento: new Date() });
      
      expect(response.statusCode).toBe(400);
      expect(response.body.message).toBe('Este evento já foi fechado e os pagamentos já foram gerados.');
    });

    it('deve retornar 404 para um evento que não existe', async () => {
        const response = await request(app)
          .post('/api/eventos/9999/fechamento-promotoras')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ data_vencimento: new Date() });
          
        expect(response.statusCode).toBe(404);
    });

    it('deve retornar 401 se não houver token', async () => {
        const response = await request(app)
          .post(`/api/eventos/${sampleEvento.id}/fechamento-promotoras`)
          .send({ data_vencimento: new Date() });
          
        expect(response.statusCode).toBe(401);
    });
  });
});