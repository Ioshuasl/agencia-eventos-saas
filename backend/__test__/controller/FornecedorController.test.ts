import FornecedorController from '../../src/controller/FornecedorController';
import { Fornecedor, Endereco, Avaliacao } from '../../src/models';
import sequelize from '../../src/config/database';

// --- Mocking da Transação ---
const mockCommit = jest.fn();
const mockRollback = jest.fn();

describe('FornecedorController - Testes Unitários', () => {

  let consoleErrorSpy: jest.SpyInstance;

  beforeEach(() => {
    // Intercepta as chamadas de transação
    jest.spyOn(sequelize, 'transaction').mockResolvedValue({
      commit: mockCommit,
      rollback: mockRollback,
    } as any);
    // Silencia o console.error para manter a saída do teste limpa
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    // Limpa e restaura todos os mocks após cada teste
    jest.clearAllMocks();
    jest.restoreAllMocks();
  });

  // --- Testes para o método createFornecedor ---
  describe('createFornecedor', () => {
    
    it('deve criar um fornecedor e um endereço com sucesso e commitar a transação', async () => {
      const dadosEntrada = {
        nome: 'Fornecedor Teste',
        cnpj: '12345678000199',
        endereco: { logradouro: 'Rua' }
      };
      const fornecedorMock = { id: 10, ...dadosEntrada };
      
      jest.spyOn(Endereco, 'create').mockResolvedValue({ id: 1 } as any);
      jest.spyOn(Fornecedor, 'create').mockResolvedValue(fornecedorMock as any);
      jest.spyOn(FornecedorController, 'findFornecedorById').mockResolvedValue(fornecedorMock as any);

      const resultado = await FornecedorController.createFornecedor(dadosEntrada as any);

      expect(resultado).toEqual(fornecedorMock);
      expect(mockCommit).toHaveBeenCalledTimes(1);
      expect(mockRollback).not.toHaveBeenCalled();
    });

    it('deve dar rollback na transação se a criação do fornecedor falhar', async () => {
      const dadosEntrada = { nome: 'Fornecedor Falha', endereco: { logradouro: 'Rua' } };
      const erroDB = new Error('Falha ao criar fornecedor');
      
      jest.spyOn(Endereco, 'create').mockResolvedValue({ id: 1 } as any);
      jest.spyOn(Fornecedor, 'create').mockRejectedValue(erroDB);

      const resultado = await FornecedorController.createFornecedor(dadosEntrada as any);

      if (resultado && 'error' in resultado) {
        expect(resultado.error).toBe(true);
        expect(resultado.message).toBe(erroDB.message);
      } else {
        fail('Deveria ter retornado um erro.');
      }
      
      expect(mockRollback).toHaveBeenCalledTimes(1);
    });
  });

  // --- Testes para o método findAllFornecedores ---
  describe('findAllFornecedores', () => {
    it('deve retornar uma lista de fornecedores com sucesso', async () => {
      const fornecedoresMock = [{ id: 1, nome: 'Fornecedor A' }, { id: 2, nome: 'Fornecedor B' }];
      const spyFindAll = jest.spyOn(Fornecedor, 'findAll').mockResolvedValue(fornecedoresMock as any);

      const resultado = await FornecedorController.findAllFornecedores();

      expect(resultado).toEqual(fornecedoresMock);
      expect(spyFindAll).toHaveBeenCalledTimes(1);
    });
  });

  // --- Testes para o método findFornecedorById ---
  describe('findFornecedorById', () => {
    it('deve retornar um fornecedor específico com sucesso', async () => {
      const fornecedorMock = { id: 1, nome: 'Fornecedor A' };
      const spyFindByPk = jest.spyOn(Fornecedor, 'findByPk').mockResolvedValue(fornecedorMock as any);

      const resultado = await FornecedorController.findFornecedorById(1);

      expect(resultado).toEqual(fornecedorMock);
      expect(spyFindByPk).toHaveBeenCalledWith(1, expect.any(Object));
    });

    it('deve retornar null se o fornecedor não for encontrado', async () => {
      jest.spyOn(Fornecedor, 'findByPk').mockResolvedValue(null);
      const resultado = await FornecedorController.findFornecedorById(999);
      expect(resultado).toBeNull();
    });
  });

  // --- Testes para o método updateFornecedor ---
  describe('updateFornecedor', () => {
    it('deve atualizar um fornecedor com sucesso e commitar a transação', async () => {
      const fornecedorOriginalMock = { id: 1, endereco_id: 10 };
      const dadosUpdate = { nome: 'Nome Atualizado' };
      
      jest.spyOn(Fornecedor, 'findByPk').mockResolvedValue(fornecedorOriginalMock as any);
      const spyFornecedorUpdate = jest.spyOn(Fornecedor, 'update').mockResolvedValue([1] as any);
      jest.spyOn(FornecedorController, 'findFornecedorById').mockResolvedValue({ ...fornecedorOriginalMock, ...dadosUpdate } as any);

      await FornecedorController.updateFornecedor(1, dadosUpdate);

      expect(spyFornecedorUpdate).toHaveBeenCalledWith(dadosUpdate, expect.any(Object));
      expect(mockCommit).toHaveBeenCalledTimes(1);
      expect(mockRollback).not.toHaveBeenCalled();
    });
  });

  // --- Testes para o método deleteFornecedor ---
  describe('deleteFornecedor', () => {
    it('deve deletar um fornecedor e seu endereço com sucesso e commitar a transação', async () => {
      const mockDestroy = jest.fn().mockResolvedValue(1);
      const fornecedorMock = { id: 1, endereco_id: 10, destroy: mockDestroy };
      
      jest.spyOn(Fornecedor, 'findByPk').mockResolvedValue(fornecedorMock as any);
      const spyEnderecoDestroy = jest.spyOn(Endereco, 'destroy').mockResolvedValue(1);
      
      const resultado = await FornecedorController.deleteFornecedor(1);

      expect(resultado).toEqual({ message: "Fornecedor e endereço associado deletados com sucesso." });
      expect(mockDestroy).toHaveBeenCalledTimes(1);
      expect(spyEnderecoDestroy).toHaveBeenCalledWith({ where: { id: 10 }, transaction: expect.anything() });
      expect(mockCommit).toHaveBeenCalledTimes(1);
    });

    it('deve retornar um erro se o fornecedor a ser deletado não for encontrado', async () => {
      jest.spyOn(Fornecedor, 'findByPk').mockResolvedValue(null);
      
      const resultado = await FornecedorController.deleteFornecedor(999);
      
      if (resultado && 'error' in resultado) {
        expect(resultado.error).toBe(true);
        expect(resultado.message).toBe('Fornecedor não encontrado.');
      } else {
        fail('Deveria ter retornado um erro.');
      }
      expect(mockRollback).toHaveBeenCalledTimes(1);
    });
  });
});

// Fecha a conexão com o banco de dados após todos os testes deste arquivo terminarem.
afterAll(async () => {
  await sequelize.close();
});