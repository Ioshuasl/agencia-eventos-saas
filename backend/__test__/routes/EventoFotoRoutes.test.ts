import request from 'supertest';
import app from '../../src/app';
import { Promotora, Evento, EventoPromotora, Endereco, Cliente, EventoFoto } from '../../src/models';
import { s3 } from '../../src/config/s3';
import sequelize from '../../src/config/database';
import { TipoChavePixEnum } from '../../src/interfaces/TipoChavePixEnum';

// --- Mocking da Chamada ao S3 ---
// Criamos um mock para a função de upload do S3.
const mockS3Upload = jest.fn();
jest.spyOn(s3, 'upload').mockImplementation(() => ({
  promise: mockS3Upload,
}) as any);


describe('Testes de Integração para /api/eventos/:id/fotos', () => {
  let tokenPromotora: string;
  let promotoraId: number;
  let eventoId: number;

  beforeAll(async () => {
    await sequelize.sync({ force: true });
  });

  // Antes de cada teste, cria um cenário completo com uma promotora e um evento associado
  beforeEach(async () => {
    await sequelize.truncate({ cascade: true, restartIdentity: true });

    // Cria entidades de apoio
    const endereco = await Endereco.create({ logradouro: 'Rua', numero: '1', bairro: 'B', cidade: 'C', estado: 'GO', cep: '123' } as any);
    const promotora = await Promotora.create({
      nome: 'Promotora Fotografa', cpf: '123', username: 'fotografa', senha: '123', instagram: '@promotora1',
      telefone: '123', possui_carro: false, possui_moto: false, tipo_chave_pix: TipoChavePixEnum.CPF, chave_pix: '123', endereco_id: endereco.id
    });
    promotoraId = promotora.id;

    const cliente = await Cliente.create({ nome_fantasia: 'Cliente Foto', cnpj: '123', telefone_empresa: '123', representante: 'Rep', telefone_representante: '123', endereco_id: endereco.id });
    const evento = await Evento.create({ cliente_id: cliente.id, data: new Date(), data_inicio: new Date(), tipo_evento: 'Evento com Foto', valor: 1000, usuario_id: 1 });
    eventoId = evento.id;

    // Associa a promotora ao evento
    await EventoPromotora.create({ evento_id: evento.id, promotora_id: promotora.id, cache: 200 });
    
    // Faz login da promotora para obter o token
    const login = await request(app).post('/api/promotoras/login').send({ username: 'fotografa', senha: '123' });
    tokenPromotora = login.body.token;
  });
  
  afterEach(() => {
    // Limpa os mocks após cada teste
    mockS3Upload.mockClear();
  });

  afterAll(async () => {
    await sequelize.close();
  });

  // --- Testes para a rota POST /api/eventos/:id/fotos ---
  describe('POST /api/eventos/:eventoId/fotos', () => {

    it('deve fazer o upload de um arquivo com sucesso, salvar no DB e retornar 201', async () => {
      // 1. Arrange: Simulamos o sucesso do upload no S3
      const fakeS3Url = 'https://fake-bucket.s3.amazonaws.com/foto-teste.jpg';
      mockS3Upload.mockResolvedValue({ Location: fakeS3Url });

      // 2. Act: Fazemos a requisição, anexando um buffer como se fosse um arquivo de imagem
      const response = await request(app)
        .post(`/api/eventos/${eventoId}/fotos`)
        .set('Authorization', `Bearer ${tokenPromotora}`)
        .attach(
          'fotos', // Nome do campo, deve ser o mesmo usado no `upload.array('fotos', ...)`
          Buffer.from('fake image data'), // Conteúdo do arquivo
          'test-image.jpg' // Nome do arquivo
        );

      // 3. Assert
      expect(response.statusCode).toBe(201);
      expect(mockS3Upload).toHaveBeenCalledTimes(1); // Garante que o S3 foi chamado
      expect(response.body).toHaveLength(1);
      expect(response.body[0].url_foto).toBe(fakeS3Url);

      // Validação final: verifica se o registro foi realmente salvo no banco de dados
      const fotosNoDb = await EventoFoto.findAll({ where: { evento_id: eventoId } });
      expect(fotosNoDb).toHaveLength(1);
      expect(fotosNoDb[0].url_foto).toBe(fakeS3Url);
      expect(fotosNoDb[0].promotora_id_upload).toBe(promotoraId);
    });

    it('deve retornar 400 se nenhum arquivo for enviado', async () => {
      const response = await request(app)
        .post(`/api/eventos/${eventoId}/fotos`)
        .set('Authorization', `Bearer ${tokenPromotora}`);
      
      expect(response.statusCode).toBe(400);
      expect(response.body.message).toBe('Nenhum arquivo enviado.');
    });

    it('deve retornar 400 se a promotora não estiver associada ao evento', async () => {
      // Cria um segundo evento ao qual a promotora NÃO está associada
      const outroEvento = await Evento.create({ cliente_id: 1, data: new Date(), data_inicio: new Date(), tipo_evento: 'Outro Evento', valor: 500, usuario_id: 1 });

      const response = await request(app)
        .post(`/api/eventos/${outroEvento.id}/fotos`)
        .set('Authorization', `Bearer ${tokenPromotora}`)
        .attach('fotos', Buffer.from('fake image data'), 'test-image.jpg');
      
      expect(response.statusCode).toBe(400);
      expect(response.body.message).toContain('não está associada a este evento');
    });

    it('deve retornar 400 se o upload para o S3 falhar', async () => {
      // Simulamos a falha no S3
      mockS3Upload.mockRejectedValue(new Error('Erro de Acesso ao S3'));

      const response = await request(app)
        .post(`/api/eventos/${eventoId}/fotos`)
        .set('Authorization', `Bearer ${tokenPromotora}`)
        .attach('fotos', Buffer.from('fake image data'), 'test-image.jpg');
      
      expect(response.statusCode).toBe(400);
      expect(response.body.message).toContain('Erro de Acesso ao S3');
    });
  });
});