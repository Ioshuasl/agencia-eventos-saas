import EventoController from '../../src/controller/EventoController';
import { Evento, ItemEvento, EventoPromotora } from '../../src/models';
import sequelize from '../../src/config/database';
import { EventoStatusEnum } from '../../src/interfaces/EventoStatusEnum';

// --- Mocking da Transação ---
const mockCommit = jest.fn();
const mockRollback = jest.fn();

describe('EventoController - Testes Unitários', () => {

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

  // --- Testes para o método createEvento ---
  describe('createEvento', () => {
    it('deve criar um evento com status "orçamento" e seus itens com sucesso', async () => {
      // 1. Arrange
      const dadosEntrada = {
        cliente_id: 1,
        tipo_evento: 'Lançamento',
        valor: 1000,
        itens: [{ descricao: 'Item 1', quantidade: 2, valor_unitario: 50 }],
      };
      const eventoMock = { id: 1, ...dadosEntrada };
      
      const spyEventoCreate = jest.spyOn(Evento, 'create').mockResolvedValue(eventoMock as any);
      const spyItemEventoBulkCreate = jest.spyOn(ItemEvento, 'bulkCreate').mockResolvedValue([] as any);
      jest.spyOn(EventoController, 'findEventoById').mockResolvedValue(eventoMock as any);

      // 2. Act
      const resultado = await EventoController.createEvento(dadosEntrada as any);

      // 3. Assert
      expect(resultado).toEqual(eventoMock);
      expect(spyEventoCreate).toHaveBeenCalledWith(expect.objectContaining({ status: 'orçamento' }), expect.any(Object));
      expect(spyItemEventoBulkCreate).toHaveBeenCalledTimes(1);
      expect(mockCommit).toHaveBeenCalledTimes(1);
      expect(mockRollback).not.toHaveBeenCalled();
    });

    it('deve dar rollback se a criação dos itens do evento falhar', async () => {
      const dadosEntrada = { cliente_id: 1, itens: [{}] };
      const erroDB = new Error('Falha ao criar itens');

      jest.spyOn(Evento, 'create').mockResolvedValue({ id: 1 } as any);
      jest.spyOn(ItemEvento, 'bulkCreate').mockRejectedValue(erroDB);

      const resultado = await EventoController.createEvento(dadosEntrada as any);

      if (resultado && 'error' in resultado) {
        expect(resultado.message).toBe(erroDB.message);
      } else {
        fail('Deveria ter retornado um erro.');
      }
      expect(mockRollback).toHaveBeenCalledTimes(1);
    });
  });

  // --- Testes para o método findAllEventos ---
  describe('findAllEventos', () => {
    it('deve retornar uma lista de eventos sem filtro', async () => {
      const eventosMock = [{ id: 1, tipo_evento: 'Evento A' }];
      const spyFindAll = jest.spyOn(Evento, 'findAll').mockResolvedValue(eventosMock as any);

      await EventoController.findAllEventos();

      expect(spyFindAll).toHaveBeenCalledWith(expect.objectContaining({ where: {} }));
    });

    it('deve retornar uma lista de eventos filtrando por status', async () => {
      const eventosMock = [{ id: 1, tipo_evento: 'Orçamento A', status: 'orçamento' }];
      const spyFindAll = jest.spyOn(Evento, 'findAll').mockResolvedValue(eventosMock as any);

      await EventoController.findAllEventos({ status: 'orçamento' });

      expect(spyFindAll).toHaveBeenCalledWith(expect.objectContaining({ where: { status: 'orçamento' } }));
    });
  });

  // --- Testes para o método updateEvento ---
  describe('updateEvento', () => {
    it('deve atualizar o status de um evento e commitar a transação', async () => {
      const mockUpdate = jest.fn().mockResolvedValue(1);
      const eventoOriginalMock = { id: 1, status: 'orçamento', update: mockUpdate };
      const dadosUpdate = { status: EventoStatusEnum.Aprovado };

      jest.spyOn(Evento, 'findByPk').mockResolvedValue(eventoOriginalMock as any);
      jest.spyOn(EventoController, 'findEventoById').mockResolvedValue({} as any);

      await EventoController.updateEvento(1, dadosUpdate);

      expect(mockUpdate).toHaveBeenCalledWith(dadosUpdate, expect.any(Object));
      expect(mockCommit).toHaveBeenCalledTimes(1);
    });

    it('deve sincronizar os itens de um evento ao atualizá-lo', async () => {
      const mockUpdate = jest.fn().mockResolvedValue(1);
      const eventoOriginalMock = { id: 1, update: mockUpdate };
      const dadosUpdate = {
        itens: [{ descricao: 'Novo Item', quantidade: 1, valor_unitario: 10 }],
      };

      jest.spyOn(Evento, 'findByPk').mockResolvedValue(eventoOriginalMock as any);
      const spyItemDestroy = jest.spyOn(ItemEvento, 'destroy').mockResolvedValue(1);
      const spyItemBulkCreate = jest.spyOn(ItemEvento, 'bulkCreate').mockResolvedValue([] as any);
      jest.spyOn(EventoController, 'findEventoById').mockResolvedValue({} as any);

      await EventoController.updateEvento(1, dadosUpdate as any);

      expect(spyItemDestroy).toHaveBeenCalledWith({ where: { evento_id: 1 }, transaction: expect.anything() });
      expect(spyItemBulkCreate).toHaveBeenCalledTimes(1);
      expect(mockCommit).toHaveBeenCalledTimes(1);
    });
  });

  // --- Testes para addPromotoraToEvento e removePromotoraFromEvento ---
  describe('gerenciamento de promotoras no evento', () => {
    it('deve adicionar uma promotora a um evento com sucesso', async () => {
      const dadosEntrada = { promotora_id: 1, cache: 500 };
      const associacaoMock = { id: 1, evento_id: 10, ...dadosEntrada };
      const spyCreate = jest.spyOn(EventoPromotora, 'create').mockResolvedValue(associacaoMock as any);

      const resultado = await EventoController.addPromotoraToEvento(10, dadosEntrada);

      expect(resultado).toEqual(associacaoMock);
      expect(spyCreate).toHaveBeenCalledWith({ evento_id: 10, ...dadosEntrada });
    });

    it('deve remover uma promotora de um evento com sucesso', async () => {
      const spyDestroy = jest.spyOn(EventoPromotora, 'destroy').mockResolvedValue(1);
      
      const resultado = await EventoController.removePromotoraFromEvento(10, 1);

      expect(resultado).toEqual({ message: 'Promotora removida do evento com sucesso.' });
      expect(spyDestroy).toHaveBeenCalledWith({ where: { evento_id: 10, promotora_id: 1 } });
    });
  });
});

// Fecha a conexão com o banco de dados após todos os testes deste arquivo terminarem.
afterAll(async () => {
  await sequelize.close();
});