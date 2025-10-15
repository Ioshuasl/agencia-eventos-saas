import EventoFotoController from '../../src/controller/EventoFotoController';
import { Evento, EventoFoto, EventoPromotora } from '../../src/models';
import sequelize from '../../src/config/database';
import { s3 } from '../../src/config/s3';

// Criamos um mock para a função de upload do S3.
// Ela precisa retornar um objeto que tenha um método .promise()
const mockS3Upload = jest.fn();
jest.spyOn(s3, 'upload').mockImplementation(params => {
  return {
    promise: mockS3Upload
  } as any;
});


describe('EventoFotoController - Testes Unitários', () => {

  let consoleErrorSpy: jest.SpyInstance;

  beforeEach(() => {
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.clearAllMocks();
    jest.restoreAllMocks();
  });

  // --- Testes para o método uploadFotos ---
  describe('uploadFotos', () => {
    
    // Criamos um mock de arquivo para usar nos testes
    const mockFiles = [
      { originalname: 'foto1.jpg', mimetype: 'image/jpeg', buffer: Buffer.from('fake-image-data-1') },
      { originalname: 'foto2.png', mimetype: 'image/png', buffer: Buffer.from('fake-image-data-2') },
    ] as Express.Multer.File[];

    it('deve fazer upload de fotos com sucesso e salvar as URLs no banco', async () => {
      // 1. Arrange
      const eventoId = 1;
      const promotoraId = 10;
      
      // Mocks para as validações de negócio
      jest.spyOn(Evento, 'findByPk').mockResolvedValue({ id: eventoId } as any);
      jest.spyOn(EventoPromotora, 'findOne').mockResolvedValue({ evento_id: eventoId, promotora_id: promotoraId } as any);
      
      // Simulamos que o upload no S3 foi um sucesso e retornou uma URL
      mockS3Upload.mockResolvedValue({ Location: 'https://meu-bucket.s3.amazonaws.com/foto_mock.jpg' });

      // Spy para a inserção no banco
      const spyEventoFotoBulkCreate = jest.spyOn(EventoFoto, 'bulkCreate').mockResolvedValue([] as any);

      // 2. Act
      const resultado = await EventoFotoController.uploadFotos(eventoId, promotoraId, mockFiles);

      // 3. Assert
      expect(s3.upload).toHaveBeenCalledTimes(2); // Verifica se tentou fazer o upload de 2 arquivos
      expect(spyEventoFotoBulkCreate).toHaveBeenCalledTimes(1);
      // Verifica se os dados salvos no banco contêm as URLs retornadas pelo S3
      expect(spyEventoFotoBulkCreate).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({ url_foto: 'https://meu-bucket.s3.amazonaws.com/foto_mock.jpg' })
        ]),
      );
      expect(Array.isArray(resultado)).toBe(true);
    });

    it('deve retornar um erro se nenhum arquivo for enviado', async () => {
      const resultado = await EventoFotoController.uploadFotos(1, 10, []);
      if (resultado && 'error' in resultado) {
        expect(resultado.message).toBe('Nenhuma foto foi enviada.');
      } else {
        fail('Deveria ter retornado um erro.');
      }
    });

    it('deve retornar um erro se a promotora não estiver associada ao evento', async () => {
      // Simulamos que a associação não foi encontrada
      jest.spyOn(Evento, 'findByPk').mockResolvedValue({ id: 1 } as any);
      jest.spyOn(EventoPromotora, 'findOne').mockResolvedValue(null);

      const resultado = await EventoFotoController.uploadFotos(1, 10, mockFiles);

      if (resultado && 'error' in resultado) {
        expect(resultado.message).toBe('A promotora 10 não está associada a este evento.');
      } else {
        fail('Deveria ter retornado um erro.');
      }
      expect(s3.upload).not.toHaveBeenCalled(); // Garante que o upload não foi tentado
    });

    it('deve retornar um erro se o upload no S3 falhar', async () => {
      const erroS3 = new Error('Falha no S3');
      
      jest.spyOn(Evento, 'findByPk').mockResolvedValue({ id: 1 } as any);
      jest.spyOn(EventoPromotora, 'findOne').mockResolvedValue({} as any);
      mockS3Upload.mockRejectedValue(erroS3); // Simulamos a falha no S3
      const spyEventoFotoBulkCreate = jest.spyOn(EventoFoto, 'bulkCreate');

      const resultado = await EventoFotoController.uploadFotos(1, 10, mockFiles);

      if (resultado && 'error' in resultado) {
        expect(resultado.message).toBe(erroS3.message);
      } else {
        fail('Deveria ter retornado um erro.');
      }
      expect(spyEventoFotoBulkCreate).not.toHaveBeenCalled(); // Garante que não tentou salvar no banco
    });
  });
});

// Fecha a conexão com o banco de dados após todos os testes deste arquivo terminarem.
afterAll(async () => {
  await sequelize.close();
});