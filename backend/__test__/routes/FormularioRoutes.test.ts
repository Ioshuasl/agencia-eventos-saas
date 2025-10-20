import request from 'supertest';
import app from '../../src/app';
import { Usuario, Permissao, UsuarioPermissao, Formulario, CampoFormulario, Evento, Cliente, Endereco, RespostaFormulario, Promotora } from '../../src/models';
import sequelize from '../../src/config/database';
import { TipoCampoEnum } from '../../src/interfaces/TipoCampoEnum';

describe('Testes de Integração para /api/formularios', () => {

  let adminToken: string;
  let sampleEvento: Evento;

  beforeAll(async () => {
    await sequelize.sync({ force: true });
  });

  beforeEach(async () => {
    // Limpeza completa das tabelas
    await sequelize.truncate({ cascade: true, restartIdentity: true });

    // Cenário de Admin com permissões de formulário
    const permissoes = await Permissao.bulkCreate([
      { acao: 'formulario:criar' }, { acao: 'formulario:listar' },
      { acao: 'formulario:visualizar' }, { acao: 'formulario:editar' }, { acao: 'formulario:deletar' }
    ]);
    const adminUser = await Usuario.create({
      nome: 'Admin Form', email: 'admin.form@teste.com', username: 'adminform', senha: 'senha_segura'
    });
    await UsuarioPermissao.bulkCreate(permissoes.map(p => ({ usuario_id: adminUser.id, permissao_id: p.id })));
    const loginResponse = await request(app).post('/api/login').send({ email: 'admin.form@teste.com', senha: 'senha_segura' });
    adminToken = loginResponse.body.token;

    // Cria entidades de apoio
    const endereco = await Endereco.create({ logradouro: 'Rua', numero: '1', bairro: 'B', cidade: 'C', estado: 'GO', cep: '123' } as any);
    const cliente = await Cliente.create({ nome_fantasia: 'Cliente Form', cnpj: '123', telefone_empresa: '123', representante: 'Rep', telefone_representante: '123', endereco_id: endereco.id });
    sampleEvento = await Evento.create({ cliente_id: cliente.id, data: new Date(), data_inicio: new Date(), tipo_evento: 'Evento de Formulário', valor: 1000, usuario_id: 1 });
  });

  afterAll(async () => {
    await sequelize.close();
  });

  // --- Testes para a rota POST /api/formularios ---
  describe('POST /api/formularios', () => {
    const formularioData = {
      evento_id: 1, // Será substituído
      titulo: 'Formulário de Coleta de Dados',
      descricao: 'Preencha os dados abaixo.',
      campos: [
        { tipo_campo: TipoCampoEnum.Texto, label: 'Nome do Contato', obrigatorio: true },
        { tipo_campo: TipoCampoEnum.Numero, label: 'Quantidade de Produtos', obrigatorio: false },
      ],
    };

    it('deve criar um formulário com seus campos aninhados e retornar 201', async () => {
      formularioData.evento_id = sampleEvento.id;
      
      const response = await request(app)
        .post('/api/formularios')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(formularioData);

      expect(response.statusCode).toBe(201);
      expect(response.body).toHaveProperty('id');
      expect(response.body.titulo).toBe(formularioData.titulo);
      expect(response.body).toHaveProperty('campos');
      expect(response.body.campos.length).toBe(2);
      expect(response.body.campos[0].label).toBe('Nome do Contato');
    });

    it('deve retornar 400 se o evento_id não existir', async () => {
        const dadosInvalidos = { ...formularioData, evento_id: 9999 };
        const response = await request(app)
          .post('/api/formularios')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(dadosInvalidos);
        expect(response.statusCode).toBe(400);
        expect(response.body.message).toContain('não encontrado');
    });
  });

  // --- Testes para a rota GET /api/formularios/:id ---
  describe('GET /api/formularios/:id', () => {
    it('deve retornar 200 e um formulário com seus campos e respostas aninhadas', async () => {
      // Cria um cenário completo: Formulário -> Campo -> Resposta
      const promotora = await Promotora.create({ nome: 'Promo Resposta', cpf: '123', username: 'pr', senha: '123', telefone: '123', possui_carro: false, possui_moto: false, tipo_chave_pix: 'CPF', chave_pix: '123', endereco_id: 1 } as any);
      const formulario = await Formulario.create({ evento_id: sampleEvento.id, titulo: 'Form com Resposta' });
      const campo = await CampoFormulario.create({ formulario_id: formulario.id, tipo_campo: TipoCampoEnum.Texto, label: 'Pergunta?' });
      await RespostaFormulario.create({ campo_id: campo.id, promotora_id: promotora.id, evento_id: sampleEvento.id, resposta: 'Resposta de Teste' });

      const response = await request(app)
        .get(`/api/formularios/${formulario.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.id).toBe(formulario.id);
      expect(response.body.campos).toHaveLength(1);
      expect(response.body.campos[0].respostas).toHaveLength(1);
      expect(response.body.campos[0].respostas[0].resposta).toBe('Resposta de Teste');
      expect(response.body.campos[0].respostas[0].promotora.nome).toBe('Promo Resposta');
    });
  });

  // --- Testes para a rota PUT /api/formularios/:id ---
  describe('PUT /api/formularios/:id', () => {
    it('deve atualizar o título de um formulário com sucesso e retornar 200', async () => {
      const formulario = await Formulario.create({ evento_id: sampleEvento.id, titulo: 'Título Original' });
      const dadosUpdate = { titulo: 'Título Atualizado' };

      const response = await request(app)
        .put(`/api/formularios/${formulario.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(dadosUpdate);

      expect(response.statusCode).toBe(200);
      expect(response.body.titulo).toBe(dadosUpdate.titulo);
    });
  });

  // --- Testes para a rota DELETE /api/formularios/:id ---
  describe('DELETE /api/formularios/:id', () => {
    it('deve deletar um formulário com sucesso e retornar 200', async () => {
      const formulario = await Formulario.create({ evento_id: sampleEvento.id, titulo: 'Para Deletar' });
      
      const response = await request(app)
        .delete(`/api/formularios/${formulario.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.message).toContain('deletado com sucesso');

      // Verifica se o formulário foi realmente deletado
      const findResponse = await request(app).get(`/api/formularios/${formulario.id}`).set('Authorization', `Bearer ${adminToken}`);
      expect(findResponse.statusCode).toBe(404);
    });
  });
});