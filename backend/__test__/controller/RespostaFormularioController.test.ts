import RespostaFormularioController from '../../src/controller/RespostaFormularioController';
import { RespostaFormulario, Evento, Promotora, CampoFormulario } from '../../src/models';
import sequelize from '../../src/config/database';

// --- Mocking da Transação ---
const mockCommit = jest.fn();
const mockRollback = jest.fn();

describe('RespostaFormularioController - Testes Unitários', () => {

  let consoleErrorSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.spyOn(sequelize, 'transaction').mockResolvedValue({
      commit: mockCommit,
      rollback: mockRollback,
    } as any);
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.clearAllMocks();
    jest.restoreAllMocks();
  });

  // --- Testes para o método createBulkRespostas ---
  describe('createBulkRespostas', () => {

    it('deve criar múltiplas respostas com sucesso se as validações passarem', async () => {
      // 1. Arrange (Preparação)
      const dadosEntrada = {
        evento_id: 1,
        promotora_id: 10,
        respostas: [
          { campo_id: 1, resposta: 'Sim' },
          { campo_id: 2, resposta: 'Observação aqui' },
        ],
      };
      const respostasCriadasMock = [{ id: 1 }, { id: 2 }];

      // Simulamos que as validações de Evento e Promotora foram bem-sucedidas
      jest.spyOn(Evento, 'findByPk').mockResolvedValue({ id: 1 } as any);
      jest.spyOn(Promotora, 'findByPk').mockResolvedValue({ id: 10 } as any);
      
      // Spy para interceptar a criação em massa
      const bulkCreateSpy = jest.spyOn(RespostaFormulario, 'bulkCreate').mockResolvedValue(respostasCriadasMock as any);

      // 2. Act (Ação)
      const resultado = await RespostaFormularioController.createBulkRespostas(dadosEntrada);

      // 3. Assert (Verificação)
      expect(resultado).toEqual(respostasCriadasMock);
      expect(bulkCreateSpy).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({ evento_id: 1, promotora_id: 10, campo_id: 1 })
        ]),
        expect.any(Object)
      );
      expect(mockCommit).toHaveBeenCalledTimes(1);
      expect(mockRollback).not.toHaveBeenCalled();
    });

    it('deve retornar um erro se o array de respostas estiver vazio', async () => {
      const dadosEntrada = { evento_id: 1, promotora_id: 10, respostas: [] };
      const bulkCreateSpy = jest.spyOn(RespostaFormulario, 'bulkCreate');

      const resultado = await RespostaFormularioController.createBulkRespostas(dadosEntrada);
      
      if (resultado && 'error' in resultado) {
        expect(resultado.message).toBe('Nenhuma resposta foi enviada.');
      } else {
        fail('Deveria ter retornado um erro.');
      }
      expect(bulkCreateSpy).not.toHaveBeenCalled();
      expect(mockRollback).toHaveBeenCalledTimes(1); // O rollback é chamado no bloco catch
    });

    it('deve dar rollback se o evento não for encontrado', async () => {
      const dadosEntrada = { evento_id: 999, promotora_id: 10, respostas: [{ campo_id: 1, resposta: 'teste' }] };
      jest.spyOn(Evento, 'findByPk').mockResolvedValue(null);
      const bulkCreateSpy = jest.spyOn(RespostaFormulario, 'bulkCreate');

      const resultado = await RespostaFormularioController.createBulkRespostas(dadosEntrada);

      if (resultado && 'error' in resultado) {
        expect(resultado.message).toBe('Evento com ID 999 não encontrado.');
      } else {
        fail('Deveria ter retornado um erro.');
      }
      expect(bulkCreateSpy).not.toHaveBeenCalled();
      expect(mockRollback).toHaveBeenCalledTimes(1);
    });
  });

  // --- Testes para o método findRespostasByEventoAndPromotora ---
  describe('findRespostasByEventoAndPromotora', () => {
    it('deve retornar uma lista de respostas de uma promotora em um evento', async () => {
      // 1. Arrange
      const eventoId = 1;
      const promotoraId = 10;
      const respostasMock = [
        { id: 1, resposta: 'Sim', campo: { label: 'Pergunta 1' } },
        { id: 2, resposta: 'Não', campo: { label: 'Pergunta 2' } },
      ];
      const findAllSpy = jest.spyOn(RespostaFormulario, 'findAll').mockResolvedValue(respostasMock as any);

      // 2. Act
      const resultado = await RespostaFormularioController.findRespostasByEventoAndPromotora(eventoId, promotoraId);

      // 3. Assert
      expect(resultado).toEqual(respostasMock);
      expect(findAllSpy).toHaveBeenCalledWith(expect.objectContaining({
        where: { evento_id: eventoId, promotora_id: promotoraId },
      }));
    });
  });
});

// Fecha a conexão com o banco de dados após todos os testes deste arquivo terminarem.
afterAll(async () => {
  await sequelize.close();
});