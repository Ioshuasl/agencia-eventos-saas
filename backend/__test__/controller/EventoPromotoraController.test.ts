import EventoPromotoraController from '../../src/controller/EventoPromotoraController';
import { EventoPromotora } from '../../src/models';
import sequelize from '../../src/config/database';

describe('EventoPromotoraController - Testes Unitários', () => {

  let consoleErrorSpy: jest.SpyInstance;

  beforeEach(() => {
    // Silencia o console.error para manter a saída do teste limpa
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    // Restaura o console.error e limpa todos os mocks
    consoleErrorSpy.mockRestore();
    jest.restoreAllMocks();
  });

  // --- Testes para o método updateDetalhes ---
  describe('updateDetalhes', () => {

    it('deve permitir que uma promotora atualize sua própria participação com sucesso', async () => {
      // 1. Arrange (Preparação)
      const participacaoId = 1;
      const promotoraId = 10;
      const dadosUpdate = {
        gastos_extras: 50.00,
        descontos: 10.00,
      };

      // Mock da instância da participação encontrada, incluindo um mock para seu método 'update'
      const participacaoMock = {
        id: participacaoId,
        promotora_id: promotoraId,
        update: jest.fn().mockResolvedValue(true), // Simula o sucesso da atualização
      };
      
      // Spy para interceptar a chamada ao model
      const findOneSpy = jest.spyOn(EventoPromotora, 'findOne').mockResolvedValue(participacaoMock as any);

      // 2. Act (Ação)
      const resultado = await EventoPromotoraController.updateDetalhes(participacaoId, promotoraId, dadosUpdate);

      // 3. Assert (Verificação)
      // Verifica se a busca foi feita com os IDs corretos (a lógica de segurança)
      expect(findOneSpy).toHaveBeenCalledWith({
        where: {
          id: participacaoId,
          promotora_id: promotoraId,
        },
      });
      // Verifica se o método 'update' foi chamado com os dados corretos
      expect(participacaoMock.update).toHaveBeenCalledWith(dadosUpdate);
      // Verifica se o resultado retornado é o objeto da participação mockada
      expect(resultado).toEqual(participacaoMock);
    });

    it('deve retornar um erro se a participação não for encontrada ou não pertencer à promotora', async () => {
      // 1. Arrange
      const participacaoId = 1;
      const promotoraId = 10; // Promotora logada
      const dadosUpdate = { gastos_extras: 50.00 };

      // Simulamos que a busca não encontrou nenhum registro
      jest.spyOn(EventoPromotora, 'findOne').mockResolvedValue(null);

      // 2. Act
      const resultado = await EventoPromotoraController.updateDetalhes(participacaoId, promotoraId, dadosUpdate);

      // 3. Assert
      if (resultado && 'error' in resultado) {
        expect(resultado.error).toBe(true);
        expect(resultado.message).toBe('Participação no evento não encontrada ou não pertence a esta promotora.');
      } else {
        fail('A função deveria ter retornado um objeto de erro.');
      }
    });

    it('deve retornar um erro se a atualização no banco de dados falhar', async () => {
      // 1. Arrange
      const participacaoId = 1;
      const promotoraId = 10;
      const dadosUpdate = { gastos_extras: 50.00 };
      const erroDB = new Error('Falha no update');

      // Simulamos que a participação é encontrada...
      const participacaoMock = {
        id: participacaoId,
        promotora_id: promotoraId,
        // ...mas seu método 'update' falha
        update: jest.fn().mockRejectedValue(erroDB),
      };
      jest.spyOn(EventoPromotora, 'findOne').mockResolvedValue(participacaoMock as any);

      // 2. Act
      const resultado = await EventoPromotoraController.updateDetalhes(participacaoId, promotoraId, dadosUpdate);

      // 3. Assert
      if (resultado && 'error' in resultado) {
        expect(resultado.error).toBe(true);
        expect(resultado.message).toBe(erroDB.message);
      } else {
        fail('A função deveria ter retornado um objeto de erro.');
      }
    });
  });
});

// Fecha a conexão com o banco de dados após todos os testes deste arquivo terminarem.
afterAll(async () => {
  await sequelize.close();
});