import request from 'supertest';
import app from '../../src/app';
import { Usuario, Permissao, UsuarioPermissao, Promotora, Evento, EventoPromotora, RegistroPonto, Endereco, Cliente } from '../../src/models';
import { TipoRegistroEnum } from '../../src/interfaces/TipoRegistroEnum';
import sequelize from '../../src/config/database';
import { TipoChavePixEnum } from '../../src/interfaces/TipoChavePixEnum';

describe('Testes de Integração para Registros de Ponto', () => {

  let adminToken: string;
  let sampleEventoId: number;
  let samplePromotoraId: number;

  beforeAll(async () => {
    await sequelize.sync({ force: true });
  });

  beforeEach(async () => {
    // Limpeza completa das tabelas
    await sequelize.truncate({ cascade: true, restartIdentity: true });

    // Cenário de Admin com permissões de ponto
    const permissoes = await Permissao.bulkCreate([
      { acao: 'ponto:registrar' }, { acao: 'ponto:visualizar' }
    ]);
    const adminUser = await Usuario.create({
      nome: 'Admin Ponto', email: 'admin.ponto@teste.com', username: 'adminponto', senha: 'senha_segura'
    });
    await UsuarioPermissao.bulkCreate(permissoes.map(p => ({ usuario_id: adminUser.id, permissao_id: p.id })));
    const loginResponse = await request(app).post('/api/login').send({ email: 'admin.ponto@teste.com', senha: 'senha_segura' });
    adminToken = loginResponse.body.token;

    // Cria entidades de apoio
    const endereco = await Endereco.create({ logradouro: 'Rua', numero: '1', bairro: 'B', cidade: 'C', estado: 'GO', cep: '123' } as any);
    const promotora = await Promotora.create({
      nome: 'Promotora Pontual', cpf: '123', instagram:'@promotora_pontual', username: 'pontual', senha: '123',
      telefone: '123', possui_carro: false, possui_moto: false, tipo_chave_pix: TipoChavePixEnum.CPF, chave_pix: '123', endereco_id: endereco.id
    });
    samplePromotoraId = promotora.id;

    const cliente = await Cliente.create({ nome_fantasia: 'Cliente Ponto', cnpj: '123', telefone_empresa: '123', representante: 'Rep', telefone_representante: '123', endereco_id: endereco.id });
    const evento = await Evento.create({ cliente_id: cliente.id, data: new Date(), data_inicio: new Date(), tipo_evento: 'Evento de Ponto', valor: 1000, usuario_id: 1 });
    sampleEventoId = evento.id;

    // Associa a promotora ao evento
    await EventoPromotora.create({ evento_id: sampleEventoId, promotora_id: samplePromotoraId, cache: 200 });
  });

  afterAll(async () => {
    await sequelize.close();
  });

  // --- Testes para a rota POST /api/registros-ponto ---
  describe('POST /api/registros-ponto', () => {
    const registroPontoData = {
      promotora_id: 1, // IDs serão substituídos no teste
      evento_id: 1,
      hora_registro: new Date(),
      tipo_registro: TipoRegistroEnum.Entrada,
      localizacao: 'Entrada Principal',
    };

    it('deve criar um registro de ponto com sucesso e retornar 201', async () => {
      // Ajusta os IDs para os criados no beforeEach
      registroPontoData.promotora_id = samplePromotoraId;
      registroPontoData.evento_id = sampleEventoId;
      
      const response = await request(app)
        .post('/api/registros-ponto')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(registroPontoData);

      expect(response.statusCode).toBe(201);
      expect(response.body).toHaveProperty('id');
      expect(response.body.promotora_id).toBe(samplePromotoraId);
      expect(response.body.evento_id).toBe(sampleEventoId);

      // Validação final: verifica se foi salvo no DB
      const registroNoDb = await RegistroPonto.findByPk(response.body.id);
      expect(registroNoDb).not.toBeNull();
    });

    it('deve retornar 400 se a promotora não estiver associada ao evento', async () => {
      // Cria uma segunda promotora que NÃO está no evento
      const outraPromotora = await Promotora.create({
        nome: 'Promotora Intrusiva', cpf: '456',instagram:'@promotora_intrusiva', username: 'intrusa', senha: '123',
        telefone: '456', possui_carro: false, possui_moto: false, tipo_chave_pix: TipoChavePixEnum.CPF, chave_pix: '456', endereco_id: 1
      });

      const dadosRegistroInvalido = { ...registroPontoData, promotora_id: outraPromotora.id };
      
      const response = await request(app)
        .post('/api/registros-ponto')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(dadosRegistroInvalido);
      
      expect(response.statusCode).toBe(400);
      expect(response.body.message).toContain('não está associada ao evento');
    });
  });

  // --- Testes para a rota GET /api/eventos/:eventoId/promotoras/:promotoraId/registros-ponto ---
  describe('GET /api/eventos/:eventoId/promotoras/:promotoraId/registros-ponto', () => {

    it('deve retornar 200 e uma lista de registros para um evento e promotora específicos', async () => {
      // Cria alguns registros de ponto para o teste
      await RegistroPonto.bulkCreate([
        { evento_id: sampleEventoId, promotora_id: samplePromotoraId, hora_registro: new Date(), tipo_registro: TipoRegistroEnum.Entrada, localizacao: "-32124; 12373273" },
        { evento_id: sampleEventoId, promotora_id: samplePromotoraId, hora_registro: new Date(), tipo_registro: TipoRegistroEnum.Saida, localizacao: "-32124; 12373273" }, 
      ]);
      
      const response = await request(app)
        .get(`/api/eventos/${sampleEventoId}/promotoras/${samplePromotoraId}/registros-ponto`)
        .set('Authorization', `Bearer ${adminToken}`);
        
      expect(response.statusCode).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body).toHaveLength(2);
      expect(response.body[0].tipo_registro).toBe('entrada');
    });

    it('deve retornar 401 se não houver token', async () => {
        const response = await request(app).get(`/api/eventos/${sampleEventoId}/promotoras/${samplePromotoraId}/registros-ponto`);
        expect(response.statusCode).toBe(401);
    });
  });
});