import CampoFormularioController from '../../src/controller/CampoFormularioController';
import { CampoFormulario, Formulario } from '../../src/models';
import sequelize from '../../src/config/database';
import { TipoCampoEnum } from '../../src/interfaces/TipoCampoEnum';

describe('CampoFormularioController - Testes Unitários', () => {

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

  // --- Testes para o método createCampo ---
  describe('createCampo', () => {

    it('deve criar um novo campo com sucesso se o formulário pai existir', async () => {
      // 1. Arrange (Preparação)
      const formularioId = 1;
      const dadosEntrada = {
        tipo_campo: TipoCampoEnum.Texto,
        label: 'Qual seu nome?',
      };
      const campoCriadoMock = { id: 10, formulario_id: formularioId, ...dadosEntrada };

      // Simulamos que a validação do formulário foi bem-sucedida
      jest.spyOn(Formulario, 'findByPk').mockResolvedValue({ id: formularioId } as any);
      // Spy para interceptar a criação do campo
      const createSpy = jest.spyOn(CampoFormulario, 'create').mockResolvedValue(campoCriadoMock as any);

      // 2. Act (Ação)
      const resultado = await CampoFormularioController.createCampo(formularioId, dadosEntrada);

      // 3. Assert (Verificação)
      expect(resultado).toEqual(campoCriadoMock);
      expect(createSpy).toHaveBeenCalledWith({ ...dadosEntrada, formulario_id: formularioId });
    });

    it('deve retornar um erro se o formulário pai não for encontrado', async () => {
      // 1. Arrange
      const formularioId = 999;
      const dadosEntrada = { tipo_campo: TipoCampoEnum.Texto, label: 'Pergunta?' };
      
      // Simulamos que a busca pelo formulário não encontrou nada
      jest.spyOn(Formulario, 'findByPk').mockResolvedValue(null);
      const createSpy = jest.spyOn(CampoFormulario, 'create');

      // 2. Act
      const resultado = await CampoFormularioController.createCampo(formularioId, dadosEntrada);

      // 3. Assert
      if (resultado && 'error' in resultado) {
        expect(resultado.error).toBe(true);
        expect(resultado.message).toBe(`Formulário com ID ${formularioId} não encontrado.`);
      } else {
        fail('A função deveria ter retornado um objeto de erro.');
      }
      expect(createSpy).not.toHaveBeenCalled();
    });
  });

  // --- Testes para o método findCamposByFormulario ---
  describe('findCamposByFormulario', () => {
    it('deve retornar uma lista de campos de um formulário específico', async () => {
      const formularioId = 1;
      const camposMock = [{ id: 1, label: 'Campo 1' }, { id: 2, label: 'Campo 2' }];
      const findAllSpy = jest.spyOn(CampoFormulario, 'findAll').mockResolvedValue(camposMock as any);

      const resultado = await CampoFormularioController.findCamposByFormulario(formularioId);

      expect(resultado).toEqual(camposMock);
      expect(findAllSpy).toHaveBeenCalledWith({
        where: { formulario_id: formularioId },
        order: [['id', 'ASC']],
      });
    });
  });

  // --- Testes para o método updateCampo ---
  describe('updateCampo', () => {
    it('deve atualizar um campo de formulário com sucesso', async () => {
      const campoId = 10;
      const dadosUpdate = { label: 'Label Atualizado' };
      const campoAtualizadoMock = { id: campoId, ...dadosUpdate };
      
      const updateSpy = jest.spyOn(CampoFormulario, 'update').mockResolvedValue([1] as any);
      jest.spyOn(CampoFormulario, 'findByPk').mockResolvedValue(campoAtualizadoMock as any);

      const resultado = await CampoFormularioController.updateCampo(campoId, dadosUpdate);

      expect(resultado).toEqual(campoAtualizadoMock);
      expect(updateSpy).toHaveBeenCalledWith(dadosUpdate, { where: { id: campoId } });
    });
  });

  // --- Testes para o método deleteCampo ---
  describe('deleteCampo', () => {
    it('deve deletar um campo de formulário com sucesso', async () => {
      const campoId = 10;
      const destroySpy = jest.spyOn(CampoFormulario, 'destroy').mockResolvedValue(1);

      const resultado = await CampoFormularioController.deleteCampo(campoId);

      expect(resultado).toEqual({ message: "Campo de formulário deletado com sucesso." });
      expect(destroySpy).toHaveBeenCalledWith({ where: { id: campoId } });
    });

    it('deve retornar um erro se o campo a ser deletado não for encontrado', async () => {
      jest.spyOn(CampoFormulario, 'destroy').mockResolvedValue(0);

      const resultado = await CampoFormularioController.deleteCampo(999);

      if (resultado && 'error' in resultado) {
        expect(resultado.error).toBe(true);
        expect(resultado.message).toBe('Campo de formulário não encontrado.');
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