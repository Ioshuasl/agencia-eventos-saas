import sequelize from '../config/database';
import { Transaction } from 'sequelize';
import { 
  RegistroPonto,
  DiaTrabalhoPromotora,
  EventoPromotora
} from '../models';
import { TipoRegistroEnum } from '../interfaces/TipoRegistroEnum';
import { RegistroPontoCreationInterface } from '../interfaces/RegistroPontoInterface';

// Tipo para o payload de entrada (o que o app da promotora envia)
type RegistroPontoPayload = {
  evento_id: number;
  tipo_registro: TipoRegistroEnum;
  localizacao: string;
};

class RegistroPontoController {

  /**
   * Registra um ponto (Entrada/Saída) para a promotora logada.
   * Esta é a função principal do workflow.
   * 1. Cria o log de auditoria (RegistroPonto).
   * 2. Atualiza a diária de trabalho oficial (DiaTrabalhoPromotora) com os horários.
   * 3. Calcula as horas trabalhadas na Saída.
   */
  async registrarPonto(
    data: RegistroPontoPayload, 
    promotora_id_logada: number // <-- ID vindo do token JWT
  ) {
    const t = await sequelize.transaction();
    try {
      const { evento_id, tipo_registro, localizacao } = data;
      const agora = new Date();
      
      // Formata a data de HOJE (ex: '2025-10-24')
      const dataHoje = new Date().toISOString().split('T')[0];

      // 1. Encontrar a Diária de Trabalho correspondente
      const diaTrabalho = await this.findDiaTrabalhoDeHoje(
        promotora_id_logada, 
        evento_id, 
        dataHoje
      );

      // 2. Validações de fluxo
      if (tipo_registro === TipoRegistroEnum.Entrada && diaTrabalho.horario_entrada) {
        throw new Error('Você já registrou a entrada hoje.');
      }
      if (tipo_registro === TipoRegistroEnum.Saida && diaTrabalho.horario_saida) {
        throw new Error('Você já registrou a saída hoje.');
      }

      // 3. Cria o log de auditoria (RegistroPonto)
      const novoRegistro = await RegistroPonto.create({
        promotora_id: promotora_id_logada,
        evento_id: evento_id,
        hora_registro: agora,
        tipo_registro: tipo_registro,
        localizacao: localizacao
      }, { transaction: t });

      // 4. Atualiza a Diária de Trabalho oficial
      if (tipo_registro === TipoRegistroEnum.Entrada) {
        await diaTrabalho.update({ horario_entrada: agora }, { transaction: t });
      } 
      else if (tipo_registro === TipoRegistroEnum.Saida) {
        if (!diaTrabalho.horario_entrada) {
          throw new Error('Erro: Você precisa registrar a entrada antes de registrar a saída.');
        }

        // Calcula as horas trabalhadas
        const entradaTime = new Date(diaTrabalho.horario_entrada).getTime();
        const saidaTime = agora.getTime();
        const diffMs = saidaTime - entradaTime;
        const horas_trabalhadas = parseFloat((diffMs / (1000 * 60 * 60)).toFixed(2));

        await diaTrabalho.update({ 
          horario_saida: agora, 
          horas_trabalhadas: horas_trabalhadas
        }, { transaction: t });
      }

      await t.commit();
      
      // Recarrega o 'diaTrabalho' para retornar os dados atualizados
      await diaTrabalho.reload();
      
      return { 
        mensagem: `Registro de ${tipo_registro} realizado com sucesso.`,
        registro_log: novoRegistro,
        status_diaria: diaTrabalho
      };

    } catch (error: any) {
      await t.rollback();
      console.error("Erro ao registrar ponto:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Método auxiliar para encontrar a diária de trabalho ativa da promotora.
   */
  private async findDiaTrabalhoDeHoje(
    promotora_id: number, 
    evento_id: number, 
    dataHoje: string
  ): Promise<DiaTrabalhoPromotora> {
    
    // 1. Encontra a alocação (vínculo) da promotora no evento
    const alocacao = await EventoPromotora.findOne({
      where: {
        promotora_id: promotora_id,
        evento_id: evento_id
      }
    });

    if (!alocacao) {
      throw new Error('Promotora não está alocada neste evento.');
    }

    // 2. Encontra a diária de trabalho para a data de HOJE
    const diaTrabalho = await DiaTrabalhoPromotora.findOne({
      where: {
        evento_promotora_id: alocacao.id,
        data_trabalho: dataHoje
      }
    });

    if (!diaTrabalho) {
      throw new Error('Você não está escalada para trabalhar neste evento hoje.');
    }

    return diaTrabalho;
  }

  /**
   * Busca os registros de ponto (logs) da promotora logada para um evento específico.
   * Útil para o app da promotora mostrar seu histórico.
   */
  async findMeusRegistrosNoEvento(
    promotora_id_logada: number, 
    evento_id: number
  ) {
    try {
      const registros = await RegistroPonto.findAll({
        where: {
          promotora_id: promotora_id_logada,
          evento_id: evento_id
        },
        order: [['hora_registro', 'DESC']]
      });
      return registros;
    } catch (error: any) {
      console.error("Erro ao buscar registros de ponto:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }
}

export default new RegistroPontoController();