import ClienteController from '../../src/controller/ClienteController';
import { Cliente, Endereco, Avaliacao } from '../../src/models';
import sequelize from '../../src/config/database';

// --- Mocking da Transação ---
const mockCommit = jest.fn();
const mockRollback = jest.fn();

describe('ClienteController - Testes Unitários', () => {

    let consoleErrorSpy: jest.SpyInstance;

    beforeEach(() => {
        // Intercepta as chamadas de transação
        jest.spyOn(sequelize, 'transaction').mockResolvedValue({
            commit: mockCommit,
            rollback: mockRollback,
        } as any);
        // Silencia o console.error
        consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => { });
    });

    afterEach(() => {
        // Limpa e restaura todos os mocks após cada teste
        jest.clearAllMocks();
        jest.restoreAllMocks();
    });

    // --- Testes para o método createCliente ---
    describe('createCliente', () => {

        it('deve criar um cliente e um endereço com sucesso e commitar a transação', async () => {
            const dadosEntrada = { nome_fantasia: 'Cliente Teste', endereco: { logradouro: 'Rua' } };
            const clienteMock = { id: 10, ...dadosEntrada };

            jest.spyOn(Endereco, 'create').mockResolvedValue({ id: 1 } as any);
            jest.spyOn(Cliente, 'create').mockResolvedValue(clienteMock as any);
            jest.spyOn(ClienteController, 'findClienteById').mockResolvedValue(clienteMock as any);

            const resultado = await ClienteController.createCliente(dadosEntrada as any);

            expect(resultado).toEqual(clienteMock);
            expect(mockCommit).toHaveBeenCalledTimes(1);
            expect(mockRollback).not.toHaveBeenCalled();
        });

        it('deve dar rollback na transação se a criação do endereço falhar', async () => {
            const dadosEntrada = { nome_fantasia: 'Cliente Falha', endereco: {} };
            const erroDB = new Error('Falha ao criar endereço');

            jest.spyOn(Endereco, 'create').mockRejectedValue(erroDB);
            const spyClienteCreate = jest.spyOn(Cliente, 'create');

            const resultado = await ClienteController.createCliente(dadosEntrada as any);

            if (resultado && 'error' in resultado) {
                expect(resultado.error).toBe(true);
                expect(resultado.message).toBe(erroDB.message);
            } else {
                fail('Deveria ter retornado um erro.');
            }

            expect(spyClienteCreate).not.toHaveBeenCalled();
            expect(mockRollback).toHaveBeenCalledTimes(1);
        });
    });

    // --- Testes para o método findAllClientes ---
    describe('findAllClientes', () => {
        it('deve retornar uma lista de clientes com sucesso', async () => {
            const clientesMock = [{ id: 1, nome_fantasia: 'Cliente A' }, { id: 2, nome_fantasia: 'Cliente B' }];
            const spyFindAll = jest.spyOn(Cliente, 'findAll').mockResolvedValue(clientesMock as any);

            const resultado = await ClienteController.findAllClientes();

            expect(resultado).toEqual(clientesMock);
            expect(spyFindAll).toHaveBeenCalledTimes(1);
        });

        it('deve retornar um erro se a consulta ao banco falhar', async () => {
            const erroDB = new Error('Falha na consulta');
            jest.spyOn(Cliente, 'findAll').mockRejectedValue(erroDB);

            const resultado = await ClienteController.findAllClientes();

            if (resultado && 'error' in resultado) {
                expect(resultado.error).toBe(true);
                expect(resultado.message).toBe(erroDB.message);
            } else {
                fail('Deveria ter retornado um erro.');
            }
        });
    });

    // --- Testes para o método findClienteById ---
    describe('findClienteById', () => {
        it('deve retornar um cliente específico com sucesso', async () => {
            const clienteMock = { id: 1, nome_fantasia: 'Cliente A' };
            const spyFindByPk = jest.spyOn(Cliente, 'findByPk').mockResolvedValue(clienteMock as any);

            const resultado = await ClienteController.findClienteById(1);

            expect(resultado).toEqual(clienteMock);
            expect(spyFindByPk).toHaveBeenCalledWith(1, expect.any(Object));
        });

        it('deve retornar null se o cliente não for encontrado', async () => {
            jest.spyOn(Cliente, 'findByPk').mockResolvedValue(null);

            const resultado = await ClienteController.findClienteById(999);

            expect(resultado).toBeNull();
        });
    });

    // --- Testes para o método updateCliente ---
    describe('updateCliente', () => {
        it('deve atualizar um cliente com sucesso e commitar a transação', async () => {
            const clienteOriginalMock = { id: 1, endereco_id: 10, update: jest.fn().mockResolvedValue(1) };
            const dadosUpdate = {
                nome_fantasia: 'Nome Atualizado',
                endereco: {
                    logradouro: 'Rua Nova',
                    numero: '456',
                    complemento: null,
                    bairro: 'Bairro Novo',
                    cidade: 'Goiânia',
                    estado: 'GO',
                    cep: '74123456'
                }
            };

            jest.spyOn(Cliente, 'findByPk').mockResolvedValue(clienteOriginalMock as any);
            const spyEnderecoUpdate = jest.spyOn(Endereco, 'update').mockResolvedValue([1] as any);
            jest.spyOn(ClienteController, 'findClienteById').mockResolvedValue({ ...clienteOriginalMock, ...dadosUpdate } as any);

            await ClienteController.updateCliente(1, dadosUpdate);

            expect(clienteOriginalMock.update).toHaveBeenCalledWith({ nome_fantasia: 'Nome Atualizado' }, expect.any(Object));
            expect(spyEnderecoUpdate).toHaveBeenCalledWith(dadosUpdate.endereco, expect.any(Object));
            expect(mockCommit).toHaveBeenCalledTimes(1);
            expect(mockRollback).not.toHaveBeenCalled();
        });
    });

    // --- Testes para o método deleteCliente ---
    describe('deleteCliente', () => {
        it('deve deletar um cliente e seu endereço com sucesso e commitar a transação', async () => {
            const mockDestroy = jest.fn().mockResolvedValue(1);
            const clienteMock = { id: 1, endereco_id: 10, destroy: mockDestroy };

            jest.spyOn(Cliente, 'findByPk').mockResolvedValue(clienteMock as any);
            const spyEnderecoDestroy = jest.spyOn(Endereco, 'destroy').mockResolvedValue(1);

            const resultado = await ClienteController.deleteCliente(1);

            expect(resultado).toEqual({ message: "Cliente e endereço associado deletados com sucesso." });
            expect(mockDestroy).toHaveBeenCalledTimes(1);
            expect(spyEnderecoDestroy).toHaveBeenCalledWith({ where: { id: 10 }, transaction: expect.anything() });
            expect(mockCommit).toHaveBeenCalledTimes(1);
            expect(mockRollback).not.toHaveBeenCalled();
        });

        it('deve retornar um erro se o cliente a ser deletado não for encontrado', async () => {
            jest.spyOn(Cliente, 'findByPk').mockResolvedValue(null);

            const resultado = await ClienteController.deleteCliente(999);

            if (resultado && 'error' in resultado) {
                expect(resultado.error).toBe(true);
                expect(resultado.message).toBe('Cliente não encontrado.');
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