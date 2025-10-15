import FormularioController from '../../src/controller/FormularioController';
import { Formulario, Evento, CampoFormulario } from '../../src/models';
import sequelize from '../../src/config/database';

describe('FormularioController - Testes Unitários', () => {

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

  // --- Testes para o método createFormulario ---
  describe('createFormulario', () => {

    it('deve criar um novo formulário com sucesso se o evento existir', async () => {
      // 1. Arrange (Preparação)
      const dadosEntrada = { evento_id: 1, titulo: 'Formulário de Feedback' };
      const formularioCriadoMock = { id: 1, ...dadosEntrada };

      // Simulamos que a validação do evento foi bem-sucedida
      jest.spyOn(Evento, 'findByPk').mockResolvedValue({ id: 1 } as any);
      // Spy para interceptar a criação do formulário
      const createSpy = jest.spyOn(Formulario, 'create').mockResolvedValue(formularioCriadoMock as any);

      // 2. Act (Ação)
      const resultado = await FormularioController.createFormulario(dadosEntrada);

      // 3. Assert (Verificação)
      expect(resultado).toEqual(formularioCriadoMock);
      expect(createSpy).toHaveBeenCalledWith(dadosEntrada);
    });

    it('deve retornar um erro se o evento associado não for encontrado', async () => {
      // 1. Arrange
      const dadosEntrada = { evento_id: 999, titulo: 'Formulário Fantasma' };
      
      // Simulamos que a busca pelo evento não encontrou nada
      jest.spyOn(Evento, 'findByPk').mockResolvedValue(null);
      const createSpy = jest.spyOn(Formulario, 'create'); // Apenas espionamos

      // 2. Act
      const resultado = await FormularioController.createFormulario(dadosEntrada);

      // 3. Assert
      if (resultado && 'error' in resultado) {
        expect(resultado.error).toBe(true);
        expect(resultado.message).toBe('Evento com ID 999 não encontrado.');
      } else {
        fail('A função deveria ter retornado um objeto de erro.');
      }
      expect(createSpy).not.toHaveBeenCalled(); // Garante que não tentamos criar o formulário
    });
  });

  // --- Testes para o método findAllFormularios ---
  describe('findAllFormularios', () => {
    it('deve retornar uma lista de formulários com sucesso', async () => {
      const formulariosMock = [{ id: 1, titulo: 'Form A' }, { id: 2, titulo: 'Form B' }];
      const findAllSpy = jest.spyOn(Formulario, 'findAll').mockResolvedValue(formulariosMock as any);

      const resultado = await FormularioController.findAllFormularios();

      expect(resultado).toEqual(formulariosMock);
      expect(findAllSpy).toHaveBeenCalledTimes(1);
    });
  });

  // --- Testes para o método findFormularioById ---
  describe('findFormularioById', () => {
    it('deve retornar um formulário específico com seus campos', async () => {
      const formularioMock = { id: 1, titulo: 'Form A', campos: [] };
      const findByPkSpy = jest.spyOn(Formulario, 'findByPk').mockResolvedValue(formularioMock as any);

      const resultado = await FormularioController.findFormularioById(1);

      expect(resultado).toEqual(formularioMock);
      expect(findByPkSpy).toHaveBeenCalledWith(1, expect.objectContaining({
        include: expect.any(Array)
      }));
    });
  });

  // --- Testes para o método updateFormulario ---
  describe('updateFormulario', () => {
    it('deve atualizar um formulário com sucesso', async () => {
      const dadosUpdate = { titulo: 'Título Atualizado' };
      const formularioAtualizadoMock = { id: 1, ...dadosUpdate };
      
      const updateSpy = jest.spyOn(Formulario, 'update').mockResolvedValue([1] as any);
      jest.spyOn(FormularioController, 'findFormularioById').mockResolvedValue(formularioAtualizadoMock as any);

      const resultado = await FormularioController.updateFormulario(1, dadosUpdate);

      expect(resultado).toEqual(formularioAtualizadoMock);
      expect(updateSpy).toHaveBeenCalledWith(dadosUpdate, { where: { id: 1 } });
    });
  });

  // --- Testes para o método deleteFormulario ---
  describe('deleteFormulario', () => {
    it('deve deletar um formulário com sucesso', async () => {
      const destroySpy = jest.spyOn(Formulario, 'destroy').mockResolvedValue(1);

      const resultado = await FormularioController.deleteFormulario(1);

      expect(resultado).toEqual({ message: "Formulário deletado com sucesso." });
      expect(destroySpy).toHaveBeenCalledWith({ where: { id: 1 } });
    });

    it('deve retornar um erro se o formulário a ser deletado não for encontrado', async () => {
      jest.spyOn(Formulario, 'destroy').mockResolvedValue(0);

      const resultado = await FormularioController.deleteFormulario(999);

      if (resultado && 'error' in resultado) {
        expect(resultado.error).toBe(true);
        expect(resultado.message).toBe('Formulário não encontrado.');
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