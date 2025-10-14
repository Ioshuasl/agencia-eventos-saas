import { RegistroPonto, Evento, Promotora, EventoPromotora } from '../models';
import { RegistroPontoCreationInterface } from '../interfaces/RegistroPontoInterface';

class RegistroPontoController {

  /**
   * Cria um novo registro de ponto (entrada/saída) para uma promotora em um evento.
   */
  async createRegistro(data: RegistroPontoCreationInterface) {
    try {
      const { evento_id, promotora_id } = data;

      // Validação de negócio: A promotora está associada a este evento?
      const associacao = await EventoPromotora.findOne({
        where: { evento_id, promotora_id },
      });

      if (!associacao) {
        throw new Error(`A promotora com ID ${promotora_id} não está associada ao evento com ID ${evento_id}.`);
      }

      // Cria o registro de ponto
      const novoRegistro = await RegistroPonto.create(data);
      return novoRegistro;

    } catch (error: any) {
      console.error("Erro ao criar registro de ponto:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Busca todos os registros de ponto de uma promotora em um evento específico.
   */
  async findRegistrosByEventoAndPromotora(evento_id: number, promotora_id: number) {
    try {
      const registros = await RegistroPonto.findAll({
        where: { evento_id, promotora_id },
        order: [['hora_registro', 'ASC']],
      });
      return registros;
    } catch (error: any) {
      console.error("Erro ao buscar registros de ponto:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }
}

export default new RegistroPontoController();