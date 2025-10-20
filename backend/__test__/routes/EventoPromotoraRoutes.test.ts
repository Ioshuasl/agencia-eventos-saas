import request from 'supertest';
import app from '../../src/app';
import { Promotora, Evento, EventoPromotora, Endereco, Cliente } from '../../src/models';
import { TipoChavePixEnum } from '../../src/interfaces/TipoChavePixEnum';
import sequelize from '../../src/config/database';

describe('Testes de Integração para /api/participacoes-evento', () => {
  let tokenPromotoraA: string;
  let tokenPromotoraB: string;
  let participacaoIdPromotoraA: number;

  beforeAll(async () => {
    await sequelize.sync({ force: true });
  });

  // Antes de cada teste, cria um cenário completo com duas promotoras e uma participação
  beforeEach(async () => {
    await sequelize.truncate({ cascade: true, restartIdentity: true });

    // Cria um endereço genérico para reuso
    const endereco = await Endereco.create({
      logradouro: 'Rua de Teste', numero: '123', bairro: 'Centro',
      cidade: 'Goiânia', estado: 'GO', cep: '74000000', complemento: null,
    });

    // Cria a Promotora A e faz login para obter seu token
    const promotoraA = await Promotora.create({
      nome: 'Promotora A', cpf: '11111111111', instagram:'@promotora_a', username: 'promotora.a', senha: 'senha_correta_A',
      telefone: '123', possui_carro: false, possui_moto: false, tipo_chave_pix: TipoChavePixEnum.CPF, chave_pix: '111', endereco_id: endereco.id
    });
    const loginA = await request(app).post('/api/promotoras/login').send({ username: 'promotora.a', senha: 'senha_correta_A' });
    tokenPromotoraA = loginA.body.token;

    // Cria a Promotora B e faz login para obter seu token
    const promotoraB = await Promotora.create({
      nome: 'Promotora B', cpf: '22222222222', instagram:'@promotora_b', username: 'promotora.b', senha: 'senha_correta_B',
      telefone: '456', possui_carro: false, possui_moto: false, tipo_chave_pix: TipoChavePixEnum.CPF, chave_pix: '222', endereco_id: endereco.id
    });
    const loginB = await request(app).post('/api/promotoras/login').send({ username: 'promotora.b', senha: 'senha_correta_B' });
    tokenPromotoraB = loginB.body.token;
    
    // Cria um cliente e um evento
    const cliente = await Cliente.create({ nome_fantasia: 'Cliente Evento', cnpj: '123', telefone_empresa: '123', representante: 'Rep', telefone_representante: '123', endereco_id: endereco.id });
    const evento = await Evento.create({ cliente_id: cliente.id, data: new Date(), data_inicio: new Date(), tipo_evento: 'Teste', valor: 1000, usuario_id: 1 });

    // Cria a participação específica da Promotora A no evento
    const participacaoA = await EventoPromotora.create({
      evento_id: evento.id,
      promotora_id: promotoraA.id,
      cache: 200,
    });
    participacaoIdPromotoraA = participacaoA.id;
  });

  afterAll(async () => {
    await sequelize.close();
  });

  // --- Testes para a rota PUT /api/participacoes-evento/:id ---
  describe('PUT /api/participacoes-evento/:id', () => {

    it('deve permitir que a promotora A atualize sua própria participação e retornar 200', async () => {
      const dadosUpdate = {
        gastos_extras: 50.50,
        relatorio: 'Evento concluído com sucesso.',
      };

      const response = await request(app)
        .put(`/api/participacoes-evento/${participacaoIdPromotoraA}`)
        .set('Authorization', `Bearer ${tokenPromotoraA}`) // Usa o token da Promotora A
        .send(dadosUpdate);

      expect(response.statusCode).toBe(200);
      // Sequelize retorna valores decimais como strings, então a comparação deve ser com string
      expect(response.body.gastos_extras).toBe('50.50');
      expect(response.body.relatorio).toBe(dadosUpdate.relatorio);
    });

    it('deve retornar 404 ao tentar que a promotora B atualize a participação da promotora A', async () => {
      const dadosUpdate = { gastos_extras: 999 };

      const response = await request(app)
        .put(`/api/participacoes-evento/${participacaoIdPromotoraA}`)
        .set('Authorization', `Bearer ${tokenPromotoraB}`) // Usa o token da Promotora B (a "invasora")
        .send(dadosUpdate);
      
      // O status é 404 pois a lógica do controller não encontra a combinação de ID da participação E ID da promotora
      expect(response.statusCode).toBe(404);
      expect(response.body.message).toContain('não encontrada ou não pertence a esta promotora');
    });

    it('deve retornar 401 se nenhum token for fornecido', async () => {
      const response = await request(app)
        .put(`/api/participacoes-evento/${participacaoIdPromotoraA}`)
        .send({ gastos_extras: 10 });
      
      expect(response.statusCode).toBe(401);
    });
    
    it('deve retornar 404 para um ID de participação que não existe', async () => {
        const response = await request(app)
          .put('/api/participacoes-evento/99999')
          .set('Authorization', `Bearer ${tokenPromotoraA}`)
          .send({ gastos_extras: 10 });
          
        expect(response.statusCode).toBe(404);
    });

    it('deve retornar 400 para dados de atualização inválidos (ex: valor negativo)', async () => {
      const dadosInvalidos = { gastos_extras: -100 };

      const response = await request(app)
        .put(`/api/participacoes-evento/${participacaoIdPromotoraA}`)
        .set('Authorization', `Bearer ${tokenPromotoraA}`)
        .send(dadosInvalidos);
      
      expect(response.statusCode).toBe(400);
      expect(response.body).toHaveProperty('errors');
    });
  });
});