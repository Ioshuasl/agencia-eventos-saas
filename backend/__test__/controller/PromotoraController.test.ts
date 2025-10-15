import PromotoraController from '../../src/controller/PromotoraController';
import { Promotora, Endereco, PromotoraExperiencia, Avaliacao } from '../../src/models';
import sequelize from '../../src/config/database';
import bcrypt from 'bcrypt';

// --- Mocking das Dependências Externas e Transação ---
jest.mock('bcrypt', () => ({
  genSalt: jest.fn().mockResolvedValue(10),
  hash: jest.fn().mockResolvedValue('senha_criptografada_mock'),
}));

const mockCommit = jest.fn();
const mockRollback = jest.fn();

describe('PromotoraController - Testes Unitários', () => {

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

  // --- Testes para o método createPromotora ---
  describe('createPromotora', () => {
    it('deve criar uma promotora, seu endereço e suas experiências com sucesso', async () => {
      const dadosEntrada = {
        nome: 'Promotora Teste',
        cpf: '11122233344',
        username: 'promotora.teste',
        senha: 'senha123',
        endereco: { logradouro: 'Avenida da Promotora' },
        experiencias: [{ experiencia_id: 1, tempo_em_meses: 12 }],
      };
      const promotoraMock = { id: 30, ...dadosEntrada };

      jest.spyOn(Endereco, 'create').mockResolvedValue({ id: 3 } as any);
      jest.spyOn(Promotora, 'create').mockResolvedValue(promotoraMock as any);
      jest.spyOn(PromotoraExperiencia, 'bulkCreate').mockResolvedValue([] as any);
      jest.spyOn(PromotoraController, 'findPromotoraById').mockResolvedValue(promotoraMock as any);

      const resultado = await PromotoraController.createPromotora(dadosEntrada as any);

      expect(resultado).toEqual(promotoraMock);
      expect(bcrypt.hash).toHaveBeenCalledWith('senha123', 10);
      expect(mockCommit).toHaveBeenCalledTimes(1);
      expect(mockRollback).not.toHaveBeenCalled();
    });

    it('deve dar rollback se a associação de experiências falhar', async () => {
      const dadosEntrada = {
        nome: 'Promotora Falha',
        senha: 'senha_valida',
        endereco: { logradouro: 'Rua' },
        experiencias: [{ experiencia_id: 99 }],
      };
      const erroDB = new Error('Falha ao associar experiência');

      jest.spyOn(Endereco, 'create').mockResolvedValue({ id: 4 } as any);
      jest.spyOn(Promotora, 'create').mockResolvedValue({ id: 31 } as any);
      jest.spyOn(PromotoraExperiencia, 'bulkCreate').mockRejectedValue(erroDB);
      
      const resultado = await PromotoraController.createPromotora(dadosEntrada as any);

      if (resultado && 'error' in resultado) {
        expect(resultado.error).toBe(true);
        expect(resultado.message).toBe(erroDB.message);
      } else {
        fail('Deveria ter retornado um erro.');
      }
      
      expect(mockRollback).toHaveBeenCalledTimes(1);
    });
  });

  // --- Testes para o método findAllPromotoras ---
  describe('findAllPromotoras', () => {
    it('deve retornar uma lista de promotoras com sucesso', async () => {
      const promotorasMock = [{ id: 1, nome: 'Promotora A' }, { id: 2, nome: 'Promotora B' }];
      const spyFindAll = jest.spyOn(Promotora, 'findAll').mockResolvedValue(promotorasMock as any);

      const resultado = await PromotoraController.findAllPromotoras();

      expect(resultado).toEqual(promotorasMock);
      expect(spyFindAll).toHaveBeenCalledTimes(1);
    });
  });

  // --- Testes para o método findPromotoraById ---
  describe('findPromotoraById', () => {
    it('deve retornar uma promotora específica com sucesso', async () => {
      const promotoraMock = { id: 1, nome: 'Promotora A' };
      const spyFindByPk = jest.spyOn(Promotora, 'findByPk').mockResolvedValue(promotoraMock as any);

      const resultado = await PromotoraController.findPromotoraById(1);

      expect(resultado).toEqual(promotoraMock);
      expect(spyFindByPk).toHaveBeenCalledWith(1, expect.any(Object));
    });
  });

  // --- Testes para o método updatePromotora ---
  describe('updatePromotora', () => {
    it('deve atualizar uma promotora e sincronizar suas experiências com sucesso', async () => {
      const mockUpdate = jest.fn().mockResolvedValue(1);
      const promotoraOriginalMock = { id: 1, endereco_id: 10, update: mockUpdate };
      const dadosUpdate = {
        nome: 'Nome Atualizado',
        experiencias: [{ experiencia_id: 3, tempo_em_meses: 3 }],
      };
      
      jest.spyOn(Promotora, 'findByPk').mockResolvedValue(promotoraOriginalMock as any);
      const spyExpDestroy = jest.spyOn(PromotoraExperiencia, 'destroy').mockResolvedValue(1);
      const spyExpBulkCreate = jest.spyOn(PromotoraExperiencia, 'bulkCreate').mockResolvedValue([] as any);
      jest.spyOn(PromotoraController, 'findPromotoraById').mockResolvedValue({} as any);

      await PromotoraController.updatePromotora(1, dadosUpdate as any);

      expect(mockUpdate).toHaveBeenCalledWith({ nome: 'Nome Atualizado' }, expect.any(Object));
      expect(spyExpDestroy).toHaveBeenCalledWith({ where: { promotora_id: 1 }, transaction: expect.anything() });
      expect(spyExpBulkCreate).toHaveBeenCalledTimes(1);
      expect(mockCommit).toHaveBeenCalledTimes(1);
    });
  });

  // --- Testes para o método deletePromotora ---
  describe('deletePromotora', () => {
    it('deve deletar uma promotora e seu endereço com sucesso', async () => {
      const mockDestroy = jest.fn().mockResolvedValue(1);
      const promotoraMock = { id: 1, endereco_id: 10, destroy: mockDestroy };
      
      jest.spyOn(Promotora, 'findByPk').mockResolvedValue(promotoraMock as any);
      const spyEnderecoDestroy = jest.spyOn(Endereco, 'destroy').mockResolvedValue(1);
      
      const resultado = await PromotoraController.deletePromotora(1);

      expect(resultado).toEqual({ message: "Promotora e dados associados deletados com sucesso." });
      expect(mockDestroy).toHaveBeenCalledTimes(1);
      expect(spyEnderecoDestroy).toHaveBeenCalledTimes(1);
      expect(mockCommit).toHaveBeenCalledTimes(1);
    });
  });
});

// Fecha a conexão com o banco de dados após todos os testes deste arquivo terminarem.
afterAll(async () => {
  await sequelize.close();
});