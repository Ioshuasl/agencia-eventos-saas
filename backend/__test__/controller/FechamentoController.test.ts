import FechamentoController from '../../src/controller/FechamentoController';
import LancamentoFinanceiroController from '../../src/controller/LancamentoFinanceiroController';
import { Evento, EventoPromotora, Promotora } from '../../src/models';
import sequelize from '../../src/config/database';
import { EventoStatusEnum } from '../../src/interfaces/EventoStatusEnum';

// --- Mocking das Dependências ---
// Mockamos o controller que será chamado para criar os lançamentos.
jest.mock('../src/controller/LancamentoFinanceiroController', () => ({
  createLancamento: jest.fn(),
}));

const mockCommit = jest.fn();
const mockRollback = jest.fn();

describe('FechamentoController - Testes Unitários', () => {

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

  // --- Testes para o método fecharPagamentosPromotoras ---
  describe('fecharPagamentosPromotoras', () => {

    it('deve gerar os lançamentos de pagamento e concluir o evento com sucesso', async () => {
      // 1. Arrange (Preparação)
      const eventoId = 1;
      const dataVencimento = new Date();
      
      // Mock do evento e suas participações
      const mockUpdateEvento = jest.fn().mockResolvedValue(true);
      const eventoMock = {
        id: eventoId,
        tipo_evento: 'Evento de Teste',
        status: EventoStatusEnum.Finalizado,
        detalhesPromotoras: [
          { id: 101, promotora_id: 1, valor_pago: 150.00, promotora: { nome: 'Promotora A' } },
          { id: 102, promotora_id: 2, valor_pago: 200.50, promotora: { nome: 'Promotora B' } },
          { id: 103, promotora_id: 3, valor_pago: 0, promotora: { nome: 'Promotora C' } }, // Deve ser ignorado
        ],
        update: mockUpdateEvento,
      };

      jest.spyOn(Evento, 'findByPk').mockResolvedValue(eventoMock as any);
      // Simulamos que a criação do lançamento financeiro foi bem-sucedida
      (LancamentoFinanceiroController.createLancamento as jest.Mock).mockResolvedValue({});

      // 2. Act (Ação)
      const resultado = await FechamentoController.fecharPagamentosPromotoras(eventoId, dataVencimento);

      // 3. Assert (Verificação)
      expect(Evento.findByPk).toHaveBeenCalledWith(eventoId, expect.any(Object));
      // Garante que a criação de lançamento foi chamada 2 vezes (ignorando o valor 0)
      expect(LancamentoFinanceiroController.createLancamento).toHaveBeenCalledTimes(2);
      // Verifica o payload da primeira chamada
      expect(LancamentoFinanceiroController.createLancamento).toHaveBeenCalledWith(
        expect.objectContaining({
          descricao: `Pagamento da promotora Promotora A no evento "Evento de Teste"`,
          valor: 150.00,
          entidade_id: 1,
        }),
        expect.anything() // Verifica se a transação foi passada
      );
      // Verifica se o evento foi atualizado para 'Concluído'
      expect(mockUpdateEvento).toHaveBeenCalledWith({ status: EventoStatusEnum.Concluido }, expect.anything());
      expect(mockCommit).toHaveBeenCalledTimes(1);
      expect(mockRollback).not.toHaveBeenCalled();
      expect(resultado.message).toContain('2 contas a pagar foram geradas');
    });

    it('deve retornar um erro se o evento já estiver concluído', async () => {
      // 1. Arrange
      const eventoId = 1;
      const eventoConcluidoMock = { status: EventoStatusEnum.Concluido };
      jest.spyOn(Evento, 'findByPk').mockResolvedValue(eventoConcluidoMock as any);

      // 2. Act
      const resultado = await FechamentoController.fecharPagamentosPromotoras(eventoId, new Date());

      // 3. Assert
      if (resultado && 'error' in resultado) {
        expect(resultado.message).toBe('Este evento já foi fechado e os pagamentos já foram gerados.');
      } else {
        fail('Deveria ter retornado um erro.');
      }
      expect(LancamentoFinanceiroController.createLancamento).not.toHaveBeenCalled();
      expect(mockRollback).toHaveBeenCalledTimes(1);
    });
    
    it('deve dar rollback se a criação de um lançamento financeiro falhar', async () => {
      // 1. Arrange
      const eventoId = 1;
      const erroDB = new Error('Falha ao criar lançamento');
      const eventoMock = {
        id: eventoId,
        status: EventoStatusEnum.Finalizado,
        detalhesPromotoras: [{ id: 101, promotora_id: 1, valor_pago: 150.00, promotora: { nome: 'Promotora A' } }],
        update: jest.fn(),
      };
      jest.spyOn(Evento, 'findByPk').mockResolvedValue(eventoMock as any);
      // Simulamos a falha na criação do lançamento
      (LancamentoFinanceiroController.createLancamento as jest.Mock).mockRejectedValue(erroDB);

      // 2. Act
      const resultado = await FechamentoController.fecharPagamentosPromotoras(eventoId, new Date());
      
      // 3. Assert
      if (resultado && 'error' in resultado) {
        expect(resultado.message).toBe(erroDB.message);
      } else {
        fail('Deveria ter retornado um erro.');
      }
      expect(mockCommit).not.toHaveBeenCalled();
      expect(mockRollback).toHaveBeenCalledTimes(1);
    });
  });
});

// Fecha a conexão com o banco de dados após todos os testes deste arquivo terminarem.
afterAll(async () => {
  await sequelize.close();
});