import RelatorioController from '../../src/controller/RelatorioController';
import { Evento, EventoPromotora, EventoFornecedor } from '../../src/models';
import sequelize from '../../src/config/database';
import { TipoRegistroEnum } from '../../src/interfaces/TipoRegistroEnum';

describe('RelatorioController - Testes Unitários', () => {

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

  // --- Testes para o método gerarRelatorioAtividadesPromotoras ---
  describe('gerarRelatorioAtividadesPromotoras', () => {

    it('deve gerar um relatório de atividades com cálculo de horas correto', async () => {
      // 1. Arrange (Preparação)
      const eventoId = 1;
      // Mock do evento com todas as associações aninhadas que o controller espera
      const eventoMock = {
        id: eventoId,
        tipo_evento: 'Lançamento de Produto',
        cliente: { nome_fantasia: 'Cliente Exemplo' },
        detalhesPromotoras: [
          {
            id: 101,
            cache: 100,
            gastos_extras: 20,
            descontos: 5,
            promotora: {
              id: 1,
              nome: 'Promotora Ana',
              registros_ponto: [
                // Turno de 2 horas
                { tipo_registro: TipoRegistroEnum.Entrada, hora_registro: new Date('2025-10-15T10:00:00.000Z') },
                { tipo_registro: TipoRegistroEnum.Saida, hora_registro: new Date('2025-10-15T12:00:00.000Z') },
              ]
            }
          }
        ]
      };

      jest.spyOn(Evento, 'findByPk').mockResolvedValue(eventoMock as any);

      // 2. Act (Ação)
      const resultado = await RelatorioController.gerarRelatorioAtividadesPromotoras(eventoId);

      // 3. Assert (Verificação)
      if (resultado && 'relatorio_promotoras' in resultado) {
        const relatorioAna = resultado.relatorio_promotoras[0];
        // Verifica o cálculo de horas
        expect(relatorioAna.total_horas_trabalhadas).toBe('2.00');
        // Verifica o cálculo financeiro
        expect(relatorioAna.financeiro_promotora.valor_final_calculado).toBe(115); // 100 + 20 - 5
        expect(relatorioAna.nome_promotora).toBe('Promotora Ana');
      } else {
        fail('O resultado não continha a propriedade relatorio_promotoras.');
      }
    });

    it('deve retornar um erro se o evento não for encontrado', async () => {
      jest.spyOn(Evento, 'findByPk').mockResolvedValue(null);
      const resultado = await RelatorioController.gerarRelatorioAtividadesPromotoras(999);
      if (resultado && 'error' in resultado) {
        expect(resultado.message).toBe('Evento não encontrado.');
      } else {
        fail('Deveria ter retornado um erro.');
      }
    });
  });

  // --- Testes para o método gerarRelatorioFinanceiroEvento ---
  describe('gerarRelatorioFinanceiroEvento', () => {
    it('deve gerar um relatório financeiro com cálculo de lucro correto', async () => {
      // 1. Arrange
      const eventoId = 1;
      const eventoMock = { id: eventoId, tipo_evento: 'Feira', valor: 10000.00 };

      jest.spyOn(Evento, 'findByPk').mockResolvedValue(eventoMock as any);
      // Simulamos a soma dos custos com fornecedores e promotoras
      const spyFornecedorSum = jest.spyOn(EventoFornecedor, 'sum').mockResolvedValue(3000 as any);
      const spyPromotoraSum = jest.spyOn(EventoPromotora, 'sum').mockResolvedValue(4500 as any);

      // 2. Act
      const resultado = await RelatorioController.gerarRelatorioFinanceiroEvento(eventoId);

      // 3. Assert
      if (resultado && 'resultado' in resultado) {
        expect(resultado.receita?.valor_contratado).toBe(10000.00);
        expect(resultado.despesas?.custo_total_fornecedores).toBe(3000);
        expect(resultado.despesas?.custo_total_promotoras).toBe(4500);
        expect(resultado.despesas?.despesas_totais).toBe(7500); // 3000 + 4500
        expect(resultado.resultado?.lucro_final_calculado).toBe(2500); // 10000 - 7500
      } else {
        fail('O resultado não continha a propriedade resultado.');
      }

      expect(spyFornecedorSum).toHaveBeenCalledWith('valor', { where: { evento_id: eventoId } });
      expect(spyPromotoraSum).toHaveBeenCalledWith('valor_pago', { where: { evento_id: eventoId } });
    });

    it('deve retornar um erro se o evento não for encontrado', async () => {
      jest.spyOn(Evento, 'findByPk').mockResolvedValue(null);
      const resultado = await RelatorioController.gerarRelatorioFinanceiroEvento(999);
      if (resultado && 'error' in resultado) {
        expect(resultado.message).toBe('Evento não encontrado.');
      } else {
        fail('Deveria ter retornado um erro.');
      }
    });
  });
});

// Fecha a conexão com o banco de dados após todos os testes deste arquivo terminarem.
afterAll(async () => {
  await sequelize.close();
});