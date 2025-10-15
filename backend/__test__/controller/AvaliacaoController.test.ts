import AvaliacaoController from '../../src/controller/AvaliacaoController';
import { Avaliacao, Cliente, Promotora, Fornecedor } from '../../src/models';
import sequelize from '../../src/config/database';
import { AvaliacaoEntidadeEnum } from '../../src/interfaces/AvaliacaoEntidadeEnum';

describe('AvaliacaoController - Testes Unitários', () => {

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

  // --- Testes para o método createAvaliacao ---
  describe('createAvaliacao', () => {

    it('deve criar uma avaliação com sucesso para um cliente existente', async () => {
      // 1. Arrange (Preparação)
      const dadosEntrada = {
        entidade_tipo: AvaliacaoEntidadeEnum.Cliente,
        entidade_id: 1,
        nota: 5,
        comentario: 'Excelente cliente!',
      };
      const avaliacaoCriadaMock = { id: 1, ...dadosEntrada };

      // Simulamos que a validação do cliente foi bem-sucedida
      const spyClienteFindByPk = jest.spyOn(Cliente, 'findByPk').mockResolvedValue({ id: 1 } as any);
      // Spy para interceptar a criação da avaliação
      const spyAvaliacaoCreate = jest.spyOn(Avaliacao, 'create').mockResolvedValue(avaliacaoCriadaMock as any);

      // 2. Act (Ação)
      const resultado = await AvaliacaoController.createAvaliacao(dadosEntrada);

      // 3. Assert (Verificação)
      expect(spyClienteFindByPk).toHaveBeenCalledWith(1); // Garante que a entidade correta foi verificada
      expect(spyAvaliacaoCreate).toHaveBeenCalledWith(dadosEntrada);
      expect(resultado).toEqual(avaliacaoCriadaMock);
    });

    it('deve criar uma avaliação com sucesso para uma promotora existente', async () => {
        // Arrange
        const dadosEntrada = {
          entidade_tipo: AvaliacaoEntidadeEnum.Promotora,
          entidade_id: 10,
          nota: 4,
        };
        const avaliacaoCriadaMock = { id: 2, ...dadosEntrada };
  
        // Simulamos a validação da promotora
        const spyPromotoraFindByPk = jest.spyOn(Promotora, 'findByPk').mockResolvedValue({ id: 10 } as any);
        const spyAvaliacaoCreate = jest.spyOn(Avaliacao, 'create').mockResolvedValue(avaliacaoCriadaMock as any);
  
        // Act
        const resultado = await AvaliacaoController.createAvaliacao(dadosEntrada);
  
        // Assert
        expect(spyPromotoraFindByPk).toHaveBeenCalledWith(10);
        expect(spyAvaliacaoCreate).toHaveBeenCalledWith(dadosEntrada);
        expect(resultado).toEqual(avaliacaoCriadaMock);
    });

    it('deve retornar um erro se a entidade a ser avaliada não for encontrada', async () => {
      // 1. Arrange
      const dadosEntrada = {
        entidade_tipo: AvaliacaoEntidadeEnum.Fornecedor,
        entidade_id: 999,
        nota: 5,
      };
      
      // Simulamos que a busca pelo fornecedor não encontrou nada
      jest.spyOn(Fornecedor, 'findByPk').mockResolvedValue(null);
      const spyAvaliacaoCreate = jest.spyOn(Avaliacao, 'create'); // Apenas espionamos

      // 2. Act
      const resultado = await AvaliacaoController.createAvaliacao(dadosEntrada);

      // 3. Assert
      if (resultado && 'error' in resultado) {
        expect(resultado.error).toBe(true);
        expect(resultado.message).toBe(`A entidade do tipo 'fornecedor' com ID 999 não foi encontrada.`);
      } else {
        fail('A função deveria ter retornado um objeto de erro.');
      }
      expect(spyAvaliacaoCreate).not.toHaveBeenCalled(); // Garante que não tentamos criar a avaliação
    });

    it('deve retornar um erro se a criação da avaliação no banco de dados falhar', async () => {
        // 1. Arrange
        const dadosEntrada = { entidade_tipo: AvaliacaoEntidadeEnum.Cliente, entidade_id: 1, nota: 3 };
        const erroDB = new Error('Falha ao inserir no banco');
  
        // A validação da entidade passa...
        jest.spyOn(Cliente, 'findByPk').mockResolvedValue({ id: 1 } as any);
        // ...mas a criação da avaliação falha
        jest.spyOn(Avaliacao, 'create').mockRejectedValue(erroDB);
  
        // 2. Act
        const resultado = await AvaliacaoController.createAvaliacao(dadosEntrada);
  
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