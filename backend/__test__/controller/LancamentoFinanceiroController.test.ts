import LancamentoFinanceiroController from '../../src/controller/LancamentoFinanceiroController';
import { LancamentoFinanceiro, Cliente, Promotora } from '../../src/models';
import sequelize from '../../src/config/database';
import { LancamentoTipoEnum } from '../../src/interfaces/LancamentoTipoEnum';
import { CategoriaEntidadeEnum } from '../../src/interfaces/CategoriaEntidadeEnum';
import { LancamentoStatusEnum } from '../../src/interfaces/LancamentoStatusEnum';

describe('LancamentoFinanceiroController - Testes Unitários', () => {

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

  // --- Testes para o método createLancamento ---
  describe('createLancamento', () => {
    it('deve criar um lançamento com sucesso para uma entidade cliente válida', async () => {
      // 1. Arrange
      const dadosEntrada = {
        tipo: LancamentoTipoEnum.Receber,
        categoria_entidade: CategoriaEntidadeEnum.Cliente,
        entidade_id: 1,
        descricao: 'Pagamento de evento',
        valor: 5000,
      };
      const lancamentoCriadoMock = { id: 1, ...dadosEntrada };

      jest.spyOn(Cliente, 'findByPk').mockResolvedValue({ id: 1 } as any);
      const createSpy = jest.spyOn(LancamentoFinanceiro, 'create').mockResolvedValue(lancamentoCriadoMock as any);

      // 2. Act
      const resultado = await LancamentoFinanceiroController.createLancamento(dadosEntrada);

      // 3. Assert
      expect(resultado).toEqual(lancamentoCriadoMock);
      expect(createSpy).toHaveBeenCalledWith(dadosEntrada, expect.anything());
    });

    it('deve criar um lançamento com sucesso para "Outros Lançamentos" sem validar entidade', async () => {
        const dadosEntrada = {
          tipo: LancamentoTipoEnum.Pagar,
          categoria_entidade: CategoriaEntidadeEnum.OutrosLancamentos,
          entidade_id: null,
          descricao: 'Compra de material de escritório',
          valor: 150,
        };
        const lancamentoCriadoMock = { id: 2, ...dadosEntrada };
  
        // Spies para garantir que a validação de entidade não é chamada
        const spyClientePk = jest.spyOn(Cliente, 'findByPk');
        const spyPromotoraPk = jest.spyOn(Promotora, 'findByPk');
        const createSpy = jest.spyOn(LancamentoFinanceiro, 'create').mockResolvedValue(lancamentoCriadoMock as any);
  
        const resultado = await LancamentoFinanceiroController.createLancamento(dadosEntrada);
  
        expect(resultado).toEqual(lancamentoCriadoMock);
        expect(spyClientePk).not.toHaveBeenCalled();
        expect(spyPromotoraPk).not.toHaveBeenCalled();
        expect(createSpy).toHaveBeenCalledWith(dadosEntrada, expect.anything());
    });

    it('deve retornar um erro se a entidade polimórfica não for encontrada', async () => {
      const dadosEntrada = {
        tipo: LancamentoTipoEnum.Pagar,
        categoria_entidade: CategoriaEntidadeEnum.Promotora,
        entidade_id: 999,
        descricao: 'Pagamento fantasma',
        valor: 100,
      };
      jest.spyOn(Promotora, 'findByPk').mockResolvedValue(null);
      const createSpy = jest.spyOn(LancamentoFinanceiro, 'create');

      const resultado = await LancamentoFinanceiroController.createLancamento(dadosEntrada);

      if (resultado && 'error' in resultado) {
        expect(resultado.message).toContain('não foi encontrada');
      } else {
        fail('Deveria ter retornado um erro.');
      }
      expect(createSpy).not.toHaveBeenCalled();
    });
  });

  // --- Testes para o método findAllLancamentos ---
  describe('findAllLancamentos', () => {
    it('deve retornar uma lista de lançamentos com filtros', async () => {
      const lancamentosMock = [{ id: 1, descricao: 'Lançamento A' }];
      const findAllSpy = jest.spyOn(LancamentoFinanceiro, 'findAll').mockResolvedValue(lancamentosMock as any);
      const filtros = { status: 'pendente', tipo: 'pagar' };

      await LancamentoFinanceiroController.findAllLancamentos(filtros);

      expect(findAllSpy).toHaveBeenCalledWith(expect.objectContaining({
        where: { status: 'pendente', tipo: 'pagar' }
      }));
    });
  });

  // --- Testes para o método updateLancamento ---
  describe('updateLancamento', () => {
    it('deve atualizar um lançamento com sucesso', async () => {
      const dadosUpdate = { status: LancamentoStatusEnum.Pago };
      const lancamentoAtualizadoMock = { id: 1, ...dadosUpdate };
      
      const updateSpy = jest.spyOn(LancamentoFinanceiro, 'update').mockResolvedValue([1] as any);
      jest.spyOn(LancamentoFinanceiroController, 'findLancamentoById').mockResolvedValue(lancamentoAtualizadoMock as any);

      const resultado = await LancamentoFinanceiroController.updateLancamento(1, dadosUpdate);

      expect(resultado).toEqual(lancamentoAtualizadoMock);
      expect(updateSpy).toHaveBeenCalledWith(dadosUpdate, { where: { id: 1 } });
    });
  });

  // --- Testes para o método deleteLancamento ---
  describe('deleteLancamento', () => {
    it('deve deletar um lançamento com sucesso', async () => {
      const destroySpy = jest.spyOn(LancamentoFinanceiro, 'destroy').mockResolvedValue(1);
      const resultado = await LancamentoFinanceiroController.deleteLancamento(1);
      expect(resultado).toEqual({ message: "Lançamento deletado com sucesso." });
      expect(destroySpy).toHaveBeenCalledWith({ where: { id: 1 } });
    });
  });
});

// Fecha a conexão com o banco de dados após todos os testes deste arquivo terminarem.
afterAll(async () => {
  await sequelize.close();
});