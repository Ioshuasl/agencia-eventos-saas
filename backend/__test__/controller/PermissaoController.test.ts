import PermissaoController from '../../src/controller/PermissaoController';
import { Permissao } from '../../src/models';
import sequelize from '../../src/config/database';

describe('PermissaoController - Testes Unitários', () => {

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

  // --- Testes para o método findAllPermissoes ---
  describe('findAllPermissoes', () => {

    it('deve retornar uma lista de permissões com sucesso, ordenadas por ação', async () => {
      // 1. Arrange (Preparação)
      const permissoesMock = [
        { id: 1, acao: 'cliente:criar', descricao: '...' },
        { id: 2, acao: 'cliente:deletar', descricao: '...' },
        { id: 3, acao: 'evento:criar', descricao: '...' },
      ];

      // Usamos jest.spyOn para interceptar a chamada ao model
      const findAllSpy = jest.spyOn(Permissao, 'findAll').mockResolvedValue(permissoesMock as any);

      // 2. Act (Ação)
      const resultado = await PermissaoController.findAllPermissoes();

      // 3. Assert (Verificação)
      expect(resultado).toEqual(permissoesMock); // Verifica se o resultado é o esperado
      expect(findAllSpy).toHaveBeenCalledTimes(1); // Garante que a função do model foi chamada
      expect(findAllSpy).toHaveBeenCalledWith({ // Garante que foi chamada com a ordenação correta
        order: [['acao', 'ASC']],
      });
    });

    it('deve retornar um objeto de erro se o banco de dados falhar', async () => {
      // 1. Arrange
      const erroDB = new Error('Falha na consulta ao banco de dados');
      
      // Configuramos o spy para simular uma falha
      jest.spyOn(Permissao, 'findAll').mockRejectedValue(erroDB);

      // 2. Act
      const resultado = await PermissaoController.findAllPermissoes();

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