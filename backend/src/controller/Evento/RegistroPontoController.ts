import sequelize from '../../config/database';
import { Transaction } from 'sequelize';
import { 
  RegistroPonto,
  DiaTrabalhoPromotora,
  EventoPromotora
} from '../../models';
import { TipoRegistroEnum } from '../../enum/TipoRegistroEnum';
import { RegistroPontoCreationInterface } from '../../interfaces/Evento/RegistroPontoInterface';
import notificationService from '../../services/NotificationService';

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
    promotora_id_logada: number
  ) {
    const t = await sequelize.transaction();
    try {
      const { evento_id, tipo_registro, localizacao } = data;
      const agora = new Date();
      const dataHoje = new Date().toISOString().split('T')[0];

      // 1. Encontrar a Diária de Trabalho (lógica mantida)
      const diaTrabalho = await this.findDiaTrabalhoDeHoje(
        promotora_id_logada, 
        evento_id, 
        dataHoje
      );

      // --- LÓGICA DE VALIDAÇÃO E ATUALIZAÇÃO (REFATORADA) ---

      // 2. Cria o log de auditoria (RegistroPonto)
      // (Movido para cima, pois sempre criamos o log)
      const novoRegistro = await RegistroPonto.create({
        promotora_id: promotora_id_logada,
        evento_id: evento_id,
        hora_registro: agora,
        tipo_registro: tipo_registro,
        localizacao: localizacao
      }, { transaction: t });

      // 3. Atualiza a Diária de Trabalho com base no tipo
      switch (tipo_registro) {
        
        case TipoRegistroEnum.Entrada:
          if (diaTrabalho.horario_entrada) {
            throw new Error('Você já registrou a entrada hoje.');
          }
          await diaTrabalho.update({ horario_entrada: agora }, { transaction: t });
          break;

        // --- NOVO CASO: INÍCIO DO INTERVALO ---
        case TipoRegistroEnum.InicioIntervalo:
          if (!diaTrabalho.horario_entrada) {
            throw new Error('Você precisa registrar a Entrada antes de sair para o intervalo.');
          }
          if (diaTrabalho.horario_inicio_intervalo) {
            throw new Error('Você já registrou uma saída para intervalo.');
          }
          if (diaTrabalho.horario_saida) {
            throw new Error('Você não pode sair para intervalo após registrar a Saída.');
          }
          // Atualiza o horário e o "checkbox"
          await diaTrabalho.update({ 
            horario_inicio_intervalo: agora,
            teve_intervalo: true // Seta o "checkbox" automaticamente
          }, { transaction: t });
          break;

        // --- NOVO CASO: FIM DO INTERVALO ---
        case TipoRegistroEnum.FimIntervalo:
          if (!diaTrabalho.horario_inicio_intervalo) {
            throw new Error('Você precisa registrar o Início do Intervalo antes de voltar.');
          }
          if (diaTrabalho.horario_fim_intervalo) {
            throw new Error('Você já registrou uma volta do intervalo.');
          }
          await diaTrabalho.update({ horario_fim_intervalo: agora }, { transaction: t });
          break;

        case TipoRegistroEnum.Saida:
          if (!diaTrabalho.horario_entrada) {
            throw new Error('Erro: Você precisa registrar a entrada antes de registrar a saída.');
          }
          if (diaTrabalho.horario_saida) {
            throw new Error('Você já registrou a saída hoje.');
          }

          // --- LÓGICA DE CÁLCULO DE HORAS (REFATORADA) ---
          
          // 1. Valida se o intervalo foi fechado (se foi aberto)
          if (diaTrabalho.horario_inicio_intervalo && !diaTrabalho.horario_fim_intervalo) {
            throw new Error('Você registrou o início do intervalo, mas não o fim. Por favor, registre o fim do intervalo antes da Saída.');
          }

          const entradaTime = new Date(diaTrabalho.horario_entrada).getTime();
          const saidaTime = agora.getTime();

          // 2. Calcula o tempo total de trabalho (bruto)
          const diffTotalMs = saidaTime - entradaTime;
          
          // 3. Calcula o tempo de intervalo
          let diffIntervaloMs = 0;
          if (diaTrabalho.horario_inicio_intervalo && diaTrabalho.horario_fim_intervalo) {
            const inicioIntervaloTime = new Date(diaTrabalho.horario_inicio_intervalo).getTime();
            const fimIntervaloTime = new Date(diaTrabalho.horario_fim_intervalo).getTime();
            diffIntervaloMs = fimIntervaloTime - inicioIntervaloTime;
          }

          // 4. Calcula o tempo líquido (Total - Intervalo)
          const diffLiquidaMs = diffTotalMs - diffIntervaloMs;
          
          // 5. Converte para horas
          const horas_trabalhadas = parseFloat((diffLiquidaMs / (1000 * 60 * 60)).toFixed(2));

          await diaTrabalho.update({ 
            horario_saida: agora, 
            horas_trabalhadas: horas_trabalhadas
          }, { transaction: t });
          
          break;
        
        default:
          throw new Error('Tipo de registro desconhecido.');
      }

      await notificationService.notificarRegistroPonto(novoRegistro.id, { transaction: t });
      
      // 4. Commita a transação
      await t.commit();
      
      await diaTrabalho.reload(); // Recarrega para retornar os dados atualizados
      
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