import ExperienciaController from '../../src/controller/ExperienciaController';
import { Experiencia } from '../../src/models';
import sequelize from '../../src/config/database';

describe('ExperienciaController - Testes Unitários', () => {

  let consoleErrorSpy: jest.SpyInstance;

  beforeEach(() => {
    // Silencia o console.error para manter a saída do teste limpa
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    // Restaura o console.error e limpa todos os mocks após cada teste
    consoleErrorSpy.mockRestore();
    jest.restoreAllMocks();
  });

  // --- Testes para o método createExperiencia ---
  describe('createExperiencia', () => {

    it('deve criar uma nova experiência com sucesso', async () => {
      const descricao = 'Nova Experiência de Teste';
      const experienciaCriadaMock = { id: 1, descricao };
      const createSpy = jest.spyOn(Experiencia, 'create').mockResolvedValue(experienciaCriadaMock as any);

      const resultado = await ExperienciaController.createExperiencia(descricao);

      expect(resultado).toEqual(experienciaCriadaMock);
      expect(createSpy).toHaveBeenCalledTimes(1);
      expect(createSpy).toHaveBeenCalledWith({ descricao });
    });

    it('deve retornar um erro se a descrição não for fornecida', async () => {
      const descricao = '';
      const createSpy = jest.spyOn(Experiencia, 'create');
      
      const resultado = await ExperienciaController.createExperiencia(descricao);

      if (resultado && 'error' in resultado) {
        expect(resultado.error).toBe(true);
        expect(resultado.message).toBe('A descrição é obrigatória.');
      } else {
        fail('A função deveria ter retornado um objeto de erro.');
      }
      
      expect(createSpy).not.toHaveBeenCalled();
    });

    it('deve retornar um objeto de erro se o banco de dados falhar', async () => {
      const descricao = 'Teste com Falha no DB';
      const erroDB = new Error('Erro de conexão com o banco');
      const createSpy = jest.spyOn(Experiencia, 'create').mockRejectedValue(erroDB);

      const resultado = await ExperienciaController.createExperiencia(descricao);

      if (resultado && 'error' in resultado) {
        expect(resultado.error).toBe(true);
        expect(resultado.message).toBe(erroDB.message);
      } else {
        fail('A função deveria ter retornado um objeto de erro.');
      }
    });
  });

  // --- Testes para o método findAllExperiencias ---
  describe('findAllExperiencias', () => {
    it('deve retornar uma lista de experiências com sucesso', async () => {
      const experienciasMock = [{ id: 1, descricao: 'Exp A' }, { id: 2, descricao: 'Exp B' }];
      const findAllSpy = jest.spyOn(Experiencia, 'findAll').mockResolvedValue(experienciasMock as any);

      const resultado = await ExperienciaController.findAllExperiencias();

      expect(resultado).toEqual(experienciasMock);
      expect(findAllSpy).toHaveBeenCalledTimes(1);
    });
  });

  // --- Testes para o método findExperienciaById ---
  describe('findExperienciaById', () => {
    it('deve retornar uma experiência específica com sucesso', async () => {
      const experienciaMock = { id: 1, descricao: 'Exp A' };
      const findByPkSpy = jest.spyOn(Experiencia, 'findByPk').mockResolvedValue(experienciaMock as any);

      const resultado = await ExperienciaController.findExperienciaById(1);

      expect(resultado).toEqual(experienciaMock);
      expect(findByPkSpy).toHaveBeenCalledWith(1);
    });

    it('deve retornar null se a experiência não for encontrada', async () => {
      jest.spyOn(Experiencia, 'findByPk').mockResolvedValue(null);
      const resultado = await ExperienciaController.findExperienciaById(999);
      expect(resultado).toBeNull();
    });
  });

  // --- Testes para o método updateExperiencia ---
  describe('updateExperiencia', () => {
    it('deve atualizar uma experiência com sucesso', async () => {
      const novaDescricao = 'Descrição Atualizada';
      const experienciaAtualizadaMock = { id: 1, descricao: novaDescricao };
      
      const updateSpy = jest.spyOn(Experiencia, 'update').mockResolvedValue([1] as any); // Simula 1 linha afetada
      const findByPkSpy = jest.spyOn(Experiencia, 'findByPk').mockResolvedValue(experienciaAtualizadaMock as any);

      const resultado = await ExperienciaController.updateExperiencia(1, novaDescricao);

      expect(resultado).toEqual(experienciaAtualizadaMock);
      expect(updateSpy).toHaveBeenCalledWith({ descricao: novaDescricao }, { where: { id: 1 } });
      expect(findByPkSpy).toHaveBeenCalledWith(1);
    });

    it('deve retornar um erro se a experiência a ser atualizada não for encontrada', async () => {
      jest.spyOn(Experiencia, 'update').mockResolvedValue([0] as any); // Simula 0 linhas afetadas

      const resultado = await ExperienciaController.updateExperiencia(999, 'Tanto faz');

      if (resultado && 'error' in resultado) {
        expect(resultado.error).toBe(true);
        expect(resultado.message).toBe('Experiência não encontrada para atualização.');
      } else {
        fail('Deveria ter retornado um erro.');
      }
    });
  });

  // --- Testes para o método deleteExperiencia ---
  describe('deleteExperiencia', () => {
    it('deve deletar uma experiência com sucesso', async () => {
      const destroySpy = jest.spyOn(Experiencia, 'destroy').mockResolvedValue(1); // Simula 1 linha deletada

      const resultado = await ExperienciaController.deleteExperiencia(1);

      expect(resultado).toEqual({ message: 'Experiência deletada com sucesso.' });
      expect(destroySpy).toHaveBeenCalledWith({ where: { id: 1 } });
    });

    it('deve retornar um erro se a experiência a ser deletada não for encontrada', async () => {
      jest.spyOn(Experiencia, 'destroy').mockResolvedValue(0); // Simula 0 linhas deletadas

      const resultado = await ExperienciaController.deleteExperiencia(999);

      if (resultado && 'error' in resultado) {
        expect(resultado.error).toBe(true);
        expect(resultado.message).toBe('Experiência não encontrada para deleção.');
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