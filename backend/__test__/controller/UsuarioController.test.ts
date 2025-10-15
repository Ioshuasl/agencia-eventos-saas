import UsuarioController from '../../src/controller/UsuarioController';
import { Usuario, Permissao, UsuarioPermissao } from '../../src/models';
import sequelize from '../../src/config/database';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

// --- Mocking das Bibliotecas Externas ---
jest.mock('bcrypt', () => ({
  genSalt: jest.fn().mockResolvedValue(10),
  hash: jest.fn().mockResolvedValue('senha_criptografada_mock'),
  compare: jest.fn(),
}));

jest.mock('jsonwebtoken', () => ({
  sign: jest.fn().mockReturnValue('token_jwt_mock'),
}));

// --- Mocking da Transação ---
const mockCommit = jest.fn();
const mockRollback = jest.fn();

describe('UsuarioController - Testes Unitários', () => {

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

  // --- Testes para o método createUser ---
  describe('createUser', () => {
    it('deve criar um novo usuário COM permissões e commitar a transação', async () => {
      const dadosEntrada = {
        nome: 'Admin Via Create', senha: 'senha123', permissoes: [1, 5],
      };
      const usuarioMock = { id: 2, get: () => usuarioMock };
      jest.spyOn(Usuario, 'create').mockResolvedValue(usuarioMock as any);
      const spyPermissaoBulkCreate = jest.spyOn(UsuarioPermissao, 'bulkCreate').mockResolvedValue([] as any);

      await UsuarioController.createUser(dadosEntrada as any);

      expect(spyPermissaoBulkCreate).toHaveBeenCalledTimes(1);
      expect(mockCommit).toHaveBeenCalledTimes(1);
      expect(mockRollback).not.toHaveBeenCalled();
    });

    it('deve dar rollback na transação se a associação de permissões falhar', async () => {
      const dadosEntrada = { nome: 'Usuário Falha', senha: '123', permissoes: [99] };
      const erroDB = new Error('Falha ao associar permissões');
      jest.spyOn(Usuario, 'create').mockResolvedValue({ id: 3 } as any);
      jest.spyOn(UsuarioPermissao, 'bulkCreate').mockRejectedValue(erroDB);

      const resultado = await UsuarioController.createUser(dadosEntrada as any);

      if (resultado && 'error' in resultado) {
        expect(resultado.message).toBe(erroDB.message);
      } else {
        fail('Deveria ter retornado um erro.');
      }
      expect(mockRollback).toHaveBeenCalledTimes(1);
    });
  });

  // --- Testes para o método login ---
  describe('login', () => {
    it('deve autenticar um usuário com credenciais válidas e retornar um token', async () => {
      const usuarioMock = { id: 1, email: 'teste@teste.com', senha: 'senha_criptografada_mock', get: () => usuarioMock };
      jest.spyOn(Usuario, 'findOne').mockResolvedValue(usuarioMock as any);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      const resultado = await UsuarioController.login('teste@teste.com', 'senha123');

      expect(resultado.token).toBe('token_jwt_mock');
      expect(resultado.usuario).not.toHaveProperty('senha');
    });
  });

  // --- Testes para findAllUsers ---
  describe('findAllUsers', () => {
    it('deve retornar uma lista de usuários sem a senha', async () => {
      const usuariosMock = [{ id: 1, nome: 'Usuário A' }];
      const spyFindAll = jest.spyOn(Usuario, 'findAll').mockResolvedValue(usuariosMock as any);
      await UsuarioController.findAllUsers();
      expect(spyFindAll).toHaveBeenCalledWith({ attributes: { exclude: ['senha'] } });
    });
  });

  // --- Testes para findUserById ---
  describe('findUserById', () => {
    it('deve retornar um usuário com suas permissões', async () => {
      const usuarioMock = { id: 1, nome: 'Usuário A', permissoes: [] };
      const spyFindByPk = jest.spyOn(Usuario, 'findByPk').mockResolvedValue(usuarioMock as any);
      await UsuarioController.findUserById(1);
      expect(spyFindByPk).toHaveBeenCalledWith(1, expect.any(Object));
    });
  });

  // --- Testes para updateUser ---
  describe('updateUser', () => {
    it('deve atualizar um usuário com sucesso', async () => {
      const dadosUpdate = { nome: 'Nome Atualizado' };
      const spyUpdate = jest.spyOn(Usuario, 'update').mockResolvedValue([1] as any);
      jest.spyOn(UsuarioController, 'findUserById').mockResolvedValue({ id: 1, ...dadosUpdate } as any);

      await UsuarioController.updateUser(1, dadosUpdate);
      expect(spyUpdate).toHaveBeenCalledWith(dadosUpdate, { where: { id: 1 } });
    });

    it('deve criptografar a senha se uma nova for fornecida na atualização', async () => {
        const dadosUpdate = { senha: 'nova_senha_123' };
        jest.spyOn(Usuario, 'update').mockResolvedValue([1] as any);
        jest.spyOn(UsuarioController, 'findUserById').mockResolvedValue({ id: 1 } as any);
  
        await UsuarioController.updateUser(1, dadosUpdate);
  
        expect(bcrypt.hash).toHaveBeenCalledWith('nova_senha_123', 10);
        expect(Usuario.update).toHaveBeenCalledWith({ senha: 'senha_criptografada_mock' }, { where: { id: 1 } });
    });
  });

  // --- Testes para deleteUser ---
  describe('deleteUser', () => {
    it('deve deletar um usuário com sucesso', async () => {
      const spyDestroy = jest.spyOn(Usuario, 'destroy').mockResolvedValue(1);
      const resultado = await UsuarioController.deleteUser(1);
      expect(resultado).toEqual({ message: "Usuário deletado com sucesso." });
      expect(spyDestroy).toHaveBeenCalledWith({ where: { id: 1 } });
    });
  });

  // --- Testes para addUserPermission e removeUserPermission ---
  describe('gerenciamento de permissões', () => {
    it('deve adicionar uma permissão a um usuário com sucesso', async () => {
      const spyCreate = jest.spyOn(UsuarioPermissao, 'create').mockResolvedValue({} as any);
      await UsuarioController.addUserPermission(1, 10);
      expect(spyCreate).toHaveBeenCalledWith({ usuario_id: 1, permissao_id: 10 });
    });

    it('deve remover uma permissão de um usuário com sucesso', async () => {
      const spyDestroy = jest.spyOn(UsuarioPermissao, 'destroy').mockResolvedValue(1);
      await UsuarioController.removeUserPermission(1, 10);
      expect(spyDestroy).toHaveBeenCalledWith({ where: { usuario_id: 1, permissao_id: 10 } });
    });
  });
});

// Fecha a conexão com o banco de dados após todos os testes deste arquivo terminarem.
afterAll(async () => {
  await sequelize.close();
});