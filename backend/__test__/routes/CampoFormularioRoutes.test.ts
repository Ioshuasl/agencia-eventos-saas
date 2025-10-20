import request from 'supertest';
import app from '../../src/app';
import { Usuario, Permissao, UsuarioPermissao, Formulario, CampoFormulario, Evento, Cliente, Endereco } from '../../src/models';
import sequelize from '../../src/config/database';
import { TipoCampoEnum } from '../../src/interfaces/TipoCampoEnum';

describe('Testes de Integração para /api/formularios/:id/campos e /api/campos/:id', () => {

  let adminToken: string;
  let sampleFormularioId: number;

  beforeAll(async () => {
    await sequelize.sync({ force: true });
  });

  beforeEach(async () => {
    // Limpeza completa das tabelas
    await sequelize.truncate({ cascade: true, restartIdentity: true });

    // Cenário de Admin com permissões de formulário
    const permissoes = await Permissao.bulkCreate([
      { acao: 'formulario:editar' }, { acao: 'formulario:visualizar' }
    ]);
    const adminUser = await Usuario.create({
      nome: 'Admin Campo', email: 'admin.campo@teste.com', username: 'admincampo', senha: 'senha_segura'
    });
    await UsuarioPermissao.bulkCreate(permissoes.map(p => ({ usuario_id: adminUser.id, permissao_id: p.id })));
    const loginResponse = await request(app).post('/api/login').send({ email: 'admin.campo@teste.com', senha: 'senha_segura' });
    adminToken = loginResponse.body.token;

    // Cria entidades de apoio (Evento e Formulário "pai")
    const endereco = await Endereco.create({ logradouro: 'Rua', numero: '1', bairro: 'B', cidade: 'C', estado: 'GO', cep: '123' } as any);
    const cliente = await Cliente.create({ nome_fantasia: 'Cliente Campo', cnpj: '123', telefone_empresa: '123', representante: 'Rep', telefone_representante: '123', endereco_id: endereco.id });
    const evento = await Evento.create({ cliente_id: cliente.id, data: new Date(), data_inicio: new Date(), tipo_evento: 'Evento de Campo', valor: 1000, usuario_id:1 });
    const formulario = await Formulario.create({ evento_id: evento.id, titulo: 'Formulário Pai' });
    sampleFormularioId = formulario.id;
  });

  afterAll(async () => {
    await sequelize.close();
  });

  // --- Testes para a rota POST /api/formularios/:formularioId/campos ---
  describe('POST /api/formularios/:formularioId/campos', () => {
    const campoData = {
      tipo_campo: TipoCampoEnum.Email,
      label: 'E-mail do participante',
      obrigatorio: true,
    };

    it('deve criar um novo campo em um formulário existente e retornar 201', async () => {
      const response = await request(app)
        .post(`/api/formularios/${sampleFormularioId}/campos`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(campoData);

      expect(response.statusCode).toBe(201);
      expect(response.body).toHaveProperty('id');
      expect(response.body.label).toBe(campoData.label);
      expect(response.body.formulario_id).toBe(sampleFormularioId);
    });

    it('deve retornar 400 se o formulário pai não existir', async () => {
      const response = await request(app)
        .post('/api/formularios/9999/campos')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(campoData);
      
      expect(response.statusCode).toBe(400);
      expect(response.body.message).toContain('Formulário com ID 9999 não encontrado');
    });
  });

  // --- Testes para a rota GET /api/formularios/:formularioId/campos ---
  describe('GET /api/formularios/:formularioId/campos', () => {
    it('deve retornar 200 e uma lista de campos para um formulário específico', async () => {
      // Cria alguns campos para o teste
      await CampoFormulario.bulkCreate([
        { formulario_id: sampleFormularioId, tipo_campo: TipoCampoEnum.Texto, label: 'Campo 1' },
        { formulario_id: sampleFormularioId, tipo_campo: TipoCampoEnum.Numero, label: 'Campo 2' },
      ]);
      
      const response = await request(app)
        .get(`/api/formularios/${sampleFormularioId}/campos`)
        .set('Authorization', `Bearer ${adminToken}`);
        
      expect(response.statusCode).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body).toHaveLength(2);
      expect(response.body[0].label).toBe('Campo 1');
    });
  });

  // --- Testes para a rota PUT /api/campos/:id ---
  describe('PUT /api/campos/:id', () => {
    it('deve atualizar um campo com sucesso e retornar 200', async () => {
      const campo = await CampoFormulario.create({ formulario_id: sampleFormularioId, tipo_campo: TipoCampoEnum.Texto, label: 'Label Original' });
      const dadosUpdate = { label: 'Label Atualizado com Sucesso' };

      const response = await request(app)
        .put(`/api/campos/${campo.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(dadosUpdate);

      expect(response.statusCode).toBe(200);
      expect(response.body.label).toBe(dadosUpdate.label);
    });
  });

  // --- Testes para a rota DELETE /api/campos/:id ---
  describe('DELETE /api/campos/:id', () => {
    it('deve deletar um campo com sucesso e retornar 200', async () => {
      const campo = await CampoFormulario.create({ formulario_id: sampleFormularioId, tipo_campo: TipoCampoEnum.Texto, label: 'Para Deletar' });
      
      const response = await request(app)
        .delete(`/api/campos/${campo.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.message).toContain('deletado com sucesso');

      // Verifica se o campo foi realmente deletado
      const foundCampo = await CampoFormulario.findByPk(campo.id);
      expect(foundCampo).toBeNull();
    });

    it('deve retornar 404 ao tentar deletar um campo que não existe', async () => {
        const response = await request(app)
          .delete('/api/campos/9999')
          .set('Authorization', `Bearer ${adminToken}`);
          
        expect(response.statusCode).toBe(404);
    });
  });
});