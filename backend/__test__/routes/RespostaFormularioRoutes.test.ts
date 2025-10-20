import request from 'supertest';
import app from '../../src/app';
import { Usuario, Permissao, UsuarioPermissao, Formulario, CampoFormulario, Evento, Cliente, Endereco, RespostaFormulario, Promotora } from '../../src/models';
import sequelize from '../../src/config/database';
import { TipoCampoEnum } from '../../src/interfaces/TipoCampoEnum';
import { TipoChavePixEnum } from '../../src/interfaces/TipoChavePixEnum';

describe('Testes de Integração para Respostas de Formulário', () => {

  let adminToken: string;
  let promotoraToken: string;
  let sampleEventoId: number;
  let samplePromotoraId: number;
  let sampleCampoId: number;

  beforeAll(async () => {
    await sequelize.sync({ force: true });
  });

  beforeEach(async () => {
    // Limpeza completa das tabelas
    await sequelize.truncate({ cascade: true, restartIdentity: true });

    // Cenário de Admin e Promotora com permissões
    const permissoes = await Permissao.bulkCreate([
      { acao: 'formulario:responder' }, { acao: 'formulario:visualizar_respostas' }
    ]);
    const adminUser = await Usuario.create({
      nome: 'Admin Resposta', email: 'admin.resp@teste.com', username: 'adminresp', senha: 'senha_segura'
    });
    // O usuário admin tem permissão para visualizar
    await UsuarioPermissao.create({ usuario_id: adminUser.id, permissao_id: permissoes.find(p => p.acao === 'formulario:visualizar_respostas')!.id });

    const loginAdmin = await request(app).post('/api/login').send({ email: 'admin.resp@teste.com', senha: 'senha_segura' });
    adminToken = loginAdmin.body.token;
    
    // Cria entidades de apoio
    const endereco = await Endereco.create({ logradouro: 'Rua', numero: '1', bairro: 'B', cidade: 'C', estado: 'GO', cep: '123' } as any);
    const cliente = await Cliente.create({ nome_fantasia: 'Cliente Resp', cnpj: '123', telefone_empresa: '123', representante: 'Rep', telefone_representante: '123', endereco_id: endereco.id });
    const evento = await Evento.create({ cliente_id: cliente.id, data: new Date(), data_inicio: new Date(), tipo_evento: 'Evento de Resposta', valor: 1000, usuario_id: 1 });
    sampleEventoId = evento.id;
    
    const promotora = await Promotora.create({
        nome: 'Promotora Responde', cpf: '123', instagram: '@promotora_responde1', username: 'responde', senha: '123',
        telefone: '123', possui_carro: false, possui_moto: false, tipo_chave_pix: TipoChavePixEnum.CPF, chave_pix: '123', endereco_id: endereco.id
    });
    samplePromotoraId = promotora.id;
    const loginPromotora = await request(app).post('/api/promotoras/login').send({ username: 'responde', senha: '123' });
    promotoraToken = loginPromotora.body.token;
    
    const formulario = await Formulario.create({ evento_id: evento.id, titulo: 'Formulário de Respostas' });
    const campo = await CampoFormulario.create({ formulario_id: formulario.id, tipo_campo: TipoCampoEnum.Texto, label: 'Feedback Geral' });
    sampleCampoId = campo.id;
  });

  afterAll(async () => {
    await sequelize.close();
  });

  // --- Testes para a rota POST /api/respostas ---
  describe('POST /api/respostas', () => {
    
    it('deve criar múltiplas respostas com sucesso e retornar 201', async () => {
      const respostasData = {
        evento_id: sampleEventoId,
        promotora_id: samplePromotoraId,
        respostas: [
          { campo_id: sampleCampoId, resposta: 'O evento foi um sucesso.' },
        ],
      };

      const response = await request(app)
        .post('/api/respostas')
        .set('Authorization', `Bearer ${promotoraToken}`) // Promotora logada envia a resposta
        .send(respostasData);

      expect(response.statusCode).toBe(201);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body).toHaveLength(1);
      expect(response.body[0].resposta).toBe('O evento foi um sucesso.');

      // Validação no banco de dados
      const respostasNoDb = await RespostaFormulario.findAll({ where: { evento_id: sampleEventoId } });
      expect(respostasNoDb).toHaveLength(1);
    });

    it('deve retornar 400 se o array de respostas estiver vazio', async () => {
        const respostasData = {
          evento_id: sampleEventoId,
          promotora_id: samplePromotoraId,
          respostas: [], // Array vazio
        };
  
        const response = await request(app)
          .post('/api/respostas')
          .set('Authorization', `Bearer ${promotoraToken}`)
          .send(respostasData);
  
        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty('errors');
    });
  });

  // --- Testes para a rota GET /api/eventos/:eventoId/promotoras/:promotoraId/respostas ---
  describe('GET /api/eventos/:eventoId/promotoras/:promotoraId/respostas', () => {

    it('deve retornar 200 e a lista de respostas de uma promotora específica', async () => {
      // Cria uma resposta no banco para o teste
      await RespostaFormulario.create({
        evento_id: sampleEventoId,
        promotora_id: samplePromotoraId,
        campo_id: sampleCampoId,
        resposta: 'Resposta para busca',
      });

      const response = await request(app)
        .get(`/api/eventos/${sampleEventoId}/promotoras/${samplePromotoraId}/respostas`)
        .set('Authorization', `Bearer ${adminToken}`); // Admin visualiza as respostas
        
      expect(response.statusCode).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body).toHaveLength(1);
      expect(response.body[0].resposta).toBe('Resposta para busca');
      // Verifica se a informação do campo foi incluída
      expect(response.body[0].campo.label).toBe('Feedback Geral');
    });

    it('deve retornar 401 se não houver token', async () => {
        const response = await request(app).get(`/api/eventos/${sampleEventoId}/promotoras/${samplePromotoraId}/respostas`);
        expect(response.statusCode).toBe(401);
    });
  });
});