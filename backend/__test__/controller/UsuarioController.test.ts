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

describe('UsuarioController - Testes Unitários', () => {

  let consoleErrorSpy: jest.SpyInstance;

  beforeEach(() => {
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
    jest.clearAllMocks();
    jest.restoreAllMocks();
  });

  // --- Testes para o método createUser ---
  describe('createUser', () => {
    it('deve criar um novo usuário com senha criptografada', async () => {
      const dadosEntrada = {
        nome: 'Usuário Teste',
        cpf: '01234567890',
        email: 'teste@teste.com',
        username: 'usuarioteste',
        senha: 'senha123',
      };
      const usuarioCriadoMock = { id: 1, ...dadosEntrada, get: () => usuarioCriadoMock };
      const spyUsuarioCreate = jest.spyOn(Usuario, 'create').mockResolvedValue(usuarioCriadoMock as any);

      const resultado = await UsuarioController.createUser(dadosEntrada);

      expect(bcrypt.hash).toHaveBeenCalledWith('senha123', 10);
      expect(spyUsuarioCreate).toHaveBeenCalledWith(expect.objectContaining({ senha: 'senha_criptografada_mock' }));
      expect(resultado).not.toHaveProperty('senha');
      expect((resultado as any).nome).toBe('Usuário Teste');
    });
  });

  // --- Testes para o método login ---
  describe('login', () => {
    it('deve autenticar um usuário com credenciais válidas e retornar um token', async () => {
      const usuarioMock = { id: 1, email: 'teste@teste.com', senha: 'senha_criptografada_mock', get: () => usuarioMock };
      const spyUsuarioFindOne = jest.spyOn(Usuario, 'findOne').mockResolvedValue(usuarioMock as any);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      const resultado = await UsuarioController.login('teste@teste.com', 'senha123');

      expect(spyUsuarioFindOne).toHaveBeenCalledWith({ where: { email: 'teste@teste.com' } });
      expect(bcrypt.compare).toHaveBeenCalledWith('senha123', 'senha_criptografada_mock');
      expect(jwt.sign).toHaveBeenCalled();
      expect(resultado.token).toBe('token_jwt_mock');
      expect(resultado.usuario).not.toHaveProperty('senha');
    });

    it('deve retornar um erro para um usuário não existente', async () => {
      jest.spyOn(Usuario, 'findOne').mockResolvedValue(null);
      const resultado = await UsuarioController.login('naoexiste@teste.com', 'senha123');
      if ('error' in resultado) expect(resultado.message).toBe('Credenciais inválidas.');
      else fail('Deveria ter retornado um erro.');
    });

    it('deve retornar um erro para uma senha incorreta', async () => {
      const usuarioMock = { id: 1, email: 'teste@teste.com', senha: 'senha_criptografada_mock' };
      jest.spyOn(Usuario, 'findOne').mockResolvedValue(usuarioMock as any);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      const resultado = await UsuarioController.login('teste@teste.com', 'senha_errada');
      if ('error' in resultado) expect(resultado.message).toBe('Credenciais inválidas.');
      else fail('Deveria ter retornado um erro.');
    });
  });

  // --- Testes para findAllUsers ---
  describe('findAllUsers', () => {
    it('deve retornar uma lista de usuários sem a senha', async () => {
      const usuariosMock = [{ id: 1, nome: 'Usuário A' }, { id: 2, nome: 'Usuário B' }];
      const spyFindAll = jest.spyOn(Usuario, 'findAll').mockResolvedValue(usuariosMock as any);

      const resultado = await UsuarioController.findAllUsers();

      expect(resultado).toEqual(usuariosMock);
      expect(spyFindAll).toHaveBeenCalledWith({ attributes: { exclude: ['senha'] } });
    });
  });

  // --- Testes para findUserById ---
  describe('findUserById', () => {
    it('deve retornar um usuário com suas permissões', async () => {
      const usuarioComPermissoesMock = { id: 1, nome: 'Usuário A', permissoes: [] };
      const spyFindByPk = jest.spyOn(Usuario, 'findByPk').mockResolvedValue(usuarioComPermissoesMock as any);

      const resultado = await UsuarioController.findUserById(1);

      expect(resultado).toEqual(usuarioComPermissoesMock);
      expect(spyFindByPk).toHaveBeenCalledWith(1, expect.any(Object));
    });
  });

  // --- Testes para updateUser ---
  describe('updateUser', () => {
    it('deve atualizar um usuário com sucesso', async () => {
      const dadosUpdate = { nome: 'Nome Atualizado' };
      const spyUpdate = jest.spyOn(Usuario, 'update').mockResolvedValue([1] as any);
      jest.spyOn(UsuarioController, 'findUserById').mockResolvedValue({ id: 1, ...dadosUpdate } as any);

      const resultado = await UsuarioController.updateUser(1, dadosUpdate);

      expect(spyUpdate).toHaveBeenCalledWith(dadosUpdate, { where: { id: 1 } });
      expect((resultado as any).nome).toBe('Nome Atualizado');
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

    it('deve retornar um erro se o usuário a ser deletado não for encontrado', async () => {
      jest.spyOn(Usuario, 'destroy').mockResolvedValue(0);
      const resultado = await UsuarioController.deleteUser(999);
      if ('error' in resultado) expect(resultado.message).toBe('Usuário não encontrado.');
      else fail('Deveria ter retornado um erro.');
    });
  });

  // --- Testes para addUserPermission ---
  describe('addUserPermission', () => {
    it('deve adicionar uma permissão a um usuário com sucesso', async () => {
      const spyCreate = jest.spyOn(UsuarioPermissao, 'create').mockResolvedValue({} as any);
      const resultado = await UsuarioController.addUserPermission(1, 10);
      expect(resultado).toEqual({ message: 'Permissão adicionada com sucesso.' });
      expect(spyCreate).toHaveBeenCalledWith({ usuario_id: 1, permissao_id: 10 });
    });
  });

  // --- Testes para removeUserPermission ---
  describe('removeUserPermission', () => {
    it('deve remover uma permissão de um usuário com sucesso', async () => {
      const spyDestroy = jest.spyOn(UsuarioPermissao, 'destroy').mockResolvedValue(1);
      const resultado = await UsuarioController.removeUserPermission(1, 10);
      expect(resultado).toEqual({ message: 'Permissão removida com sucesso.' });
      expect(spyDestroy).toHaveBeenCalledWith({ where: { usuario_id: 1, permissao_id: 10 } });
    });
  });
});

// Fecha a conexão com o banco de dados após todos os testes deste arquivo terminarem.
afterAll(async () => {
  await sequelize.close();
});