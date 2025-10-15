import RegistroPontoController from '../../src/controller/RegistroPontoController';
import { RegistroPonto, EventoPromotora } from '../../src/models';
import sequelize from '../../src/config/database';
import { TipoRegistroEnum } from '../../src/interfaces/TipoRegistroEnum';

describe('RegistroPontoController - Testes Unitários', () => {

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

  // --- Testes para o método createRegistro ---
  describe('createRegistro', () => {

    it('deve criar um registro de ponto com sucesso se a associação existir', async () => {
      // 1. Arrange (Preparação)
      const dadosEntrada = {
        evento_id: 1,
        promotora_id: 10,
        hora_registro: new Date(),
        tipo_registro: TipoRegistroEnum.Entrada,
      };
      const registroCriadoMock = { id: 1, ...dadosEntrada };

      // Simulamos que a associação entre promotora e evento foi encontrada
      const findOneSpy = jest.spyOn(EventoPromotora, 'findOne').mockResolvedValue({ id: 1 } as any);
      // Spy para interceptar a criação do registro
      const createSpy = jest.spyOn(RegistroPonto, 'create').mockResolvedValue(registroCriadoMock as any);

      // 2. Act (Ação)
      const resultado = await RegistroPontoController.createRegistro(dadosEntrada);

      // 3. Assert (Verificação)
      // Verifica se a lógica de negócio (verificar associação) foi chamada
      expect(findOneSpy).toHaveBeenCalledWith({ where: { evento_id: 1, promotora_id: 10 } });
      // Verifica se o registro foi criado com os dados corretos
      expect(createSpy).toHaveBeenCalledWith(dadosEntrada);
      // Verifica se o resultado é o esperado
      expect(resultado).toEqual(registroCriadoMock);
    });

    it('deve retornar um erro se a promotora não estiver associada ao evento', async () => {
      // 1. Arrange
      const dadosEntrada = { evento_id: 1, promotora_id: 10, hora_registro: new Date(), tipo_registro: TipoRegistroEnum.Entrada };
      
      // Simulamos que a associação não foi encontrada
      jest.spyOn(EventoPromotora, 'findOne').mockResolvedValue(null);
      const createSpy = jest.spyOn(RegistroPonto, 'create'); // Apenas espionamos

      // 2. Act
      const resultado = await RegistroPontoController.createRegistro(dadosEntrada);

      // 3. Assert
      if (resultado && 'error' in resultado) {
        expect(resultado.error).toBe(true);
        expect(resultado.message).toBe('A promotora com ID 10 não está associada ao evento com ID 1.');
      } else {
        fail('A função deveria ter retornado um objeto de erro.');
      }
      // Garante que não tentamos criar o registro de ponto se a validação falhou
      expect(createSpy).not.toHaveBeenCalled();
    });

    it('deve retornar um erro se a criação do registro no banco de dados falhar', async () => {
      // 1. Arrange
      const dadosEntrada = { evento_id: 1, promotora_id: 10, hora_registro: new Date(), tipo_registro: TipoRegistroEnum.Entrada };
      const erroDB = new Error('Falha ao inserir no banco');

      // A validação de associação passa...
      jest.spyOn(EventoPromotora, 'findOne').mockResolvedValue({ id: 1 } as any);
      // ...mas a criação do registro falha
      jest.spyOn(RegistroPonto, 'create').mockRejectedValue(erroDB);

      // 2. Act
      const resultado = await RegistroPontoController.createRegistro(dadosEntrada);

      // 3. Assert
      if (resultado && 'error' in resultado) {
        expect(resultado.error).toBe(true);
        expect(resultado.message).toBe(erroDB.message);
      } else {
        fail('A função deveria ter retornado um objeto de erro.');
      }
    });
  });

  // --- Testes para o método findRegistrosByEventoAndPromotora ---
  describe('findRegistrosByEventoAndPromotora', () => {
    it('deve retornar uma lista de registros de ponto com sucesso', async () => {
      // 1. Arrange
      const registrosMock = [
        { id: 1, tipo_registro: 'entrada', hora_registro: new Date() },
        { id: 2, tipo_registro: 'saida', hora_registro: new Date() },
      ];
      const findAllSpy = jest.spyOn(RegistroPonto, 'findAll').mockResolvedValue(registrosMock as any);

      // 2. Act
      const resultado = await RegistroPontoController.findRegistrosByEventoAndPromotora(1, 10);

      // 3. Assert
      expect(resultado).toEqual(registrosMock);
      expect(findAllSpy).toHaveBeenCalledWith({
        where: { evento_id: 1, promotora_id: 10 },
        order: [['hora_registro', 'ASC']],
      });
    });
  });
});

// Fecha a conexão com o banco de dados após todos os testes deste arquivo terminarem.
afterAll(async () => {
  await sequelize.close();
});