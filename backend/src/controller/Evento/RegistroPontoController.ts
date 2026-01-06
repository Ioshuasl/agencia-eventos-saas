import sequelize from '../../config/database';
import { 
  RegistroPonto,
  DiaTrabalhoPromotora,
  EventoPromotora
} from '../../models';
import { TipoRegistroEnum } from '../../enum/TipoRegistroEnum';
import notificationService from '../../services/NotificationService';
import { s3 } from '../../config/s3'; // Importar s3

type RegistroPontoPayload = {
  evento_id: number;
  tipo_registro: TipoRegistroEnum;
  localizacao: string;
};

class RegistroPontoController {

  async registrarPonto(
    data: RegistroPontoPayload, 
    promotora_id_logada: number,
    file?: Express.Multer.File // Arquivo vindo do Multer
  ) {
    const t = await sequelize.transaction();
    try {
      const { evento_id, tipo_registro, localizacao } = data;
      const agora = new Date();
      const dataHoje = agora.toISOString().substring(0, 10);

      // --- VALIDAÇÃO DE FOTO NA ENTRADA ---
      if (tipo_registro === TipoRegistroEnum.Entrada && !file) {
        throw new Error('É obrigatório enviar uma foto sua para registrar a Entrada.');
      }

      // 1. Encontrar a Diária de Trabalho
      const diaTrabalho = await this.findDiaTrabalhoDeHoje(
        promotora_id_logada, 
        evento_id, 
        dataHoje
      );

      // --- UPLOAD PARA S3 (SE HOUVER ARQUIVO) ---
      let fotoUrl: string | null = null;
      if (file) {
        const nomeArquivo = `pontos/evento_${evento_id}/promotora_${promotora_id_logada}/${agora.getTime()}_${tipo_registro}.jpg`;
        const params = {
          Bucket: process.env.AWS_BUCKET_NAME!,
          Key: nomeArquivo,
          Body: file.buffer,
          ContentType: file.mimetype
        };
        const uploadResult = await s3.upload(params).promise();
        fotoUrl = uploadResult.Location;
      }

      // 2. Cria o log de auditoria com a foto (se houver)
      const novoRegistro = await RegistroPonto.create({
        promotora_id: promotora_id_logada,
        evento_id: evento_id,
        hora_registro: agora,
        tipo_registro: tipo_registro,
        localizacao: localizacao,
        foto_url: fotoUrl // Salva URL
      }, { transaction: t });

      // 3. Atualiza a Diária de Trabalho com base no tipo
      switch (tipo_registro) {
        case TipoRegistroEnum.Entrada:
          if (diaTrabalho.horario_entrada) throw new Error('Você já registrou a entrada hoje.');
          await diaTrabalho.update({ horario_entrada: agora }, { transaction: t });
          break;

        case TipoRegistroEnum.InicioIntervalo:
          if (!diaTrabalho.horario_entrada) throw new Error('Registre a Entrada antes de sair para o intervalo.');
          if (diaTrabalho.permite_intervalo === false) throw new Error('Esta diária não permite intervalo.');
          if (diaTrabalho.horario_inicio_intervalo) throw new Error('Você já registrou início de intervalo.');
          if (diaTrabalho.horario_saida) throw new Error('Não pode sair para intervalo após registrar Saída.');

          await diaTrabalho.update({ 
            horario_inicio_intervalo: agora,
            teve_intervalo: true 
          }, { transaction: t });
          break;

        case TipoRegistroEnum.FimIntervalo:
          if (!diaTrabalho.horario_inicio_intervalo) throw new Error('Registre o Início do Intervalo antes de voltar.');
          if (diaTrabalho.horario_fim_intervalo) throw new Error('Você já registrou volta do intervalo.');
          await diaTrabalho.update({ horario_fim_intervalo: agora }, { transaction: t });
          break;

        case TipoRegistroEnum.Saida:
          if (!diaTrabalho.horario_entrada) throw new Error('Registre a entrada antes da saída.');
          if (diaTrabalho.horario_saida) throw new Error('Você já registrou a saída hoje.');
          if (diaTrabalho.horario_inicio_intervalo && !diaTrabalho.horario_fim_intervalo) {
            throw new Error('Registre o fim do intervalo antes da Saída.');
          }

          // Cálculo de horas
          const entradaTime = new Date(diaTrabalho.horario_entrada).getTime();
          const saidaTime = agora.getTime();
          const diffTotalMs = saidaTime - entradaTime;
          
          let diffIntervaloMs = 0;
          if (diaTrabalho.horario_inicio_intervalo && diaTrabalho.horario_fim_intervalo) {
            const iIni = new Date(diaTrabalho.horario_inicio_intervalo).getTime();
            const iFim = new Date(diaTrabalho.horario_fim_intervalo).getTime();
            diffIntervaloMs = iFim - iIni;
          }

          const diffLiquidaMs = diffTotalMs - diffIntervaloMs;
          const horas_trabalhadas = parseFloat((diffLiquidaMs / (1000 * 60 * 60)).toFixed(2));

          await diaTrabalho.update({ 
            horario_saida: agora, 
            horas_trabalhadas: horas_trabalhadas
          }, { transaction: t });
          break;
        
        default:
          throw new Error('Tipo de registro desconhecido.');
      }

      notificationService.notificarRegistroPonto(novoRegistro.id, { transaction: t })
        .then(() => console.log("Notificação de registro de ponto enviada com sucesso."))
        .catch(err => console.error("Erro ao enviar notificação de registro de ponto:", err.message));
      
      await t.commit();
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

  private async findDiaTrabalhoDeHoje(promotora_id: number, evento_id: number, dataHoje: string): Promise<DiaTrabalhoPromotora> {
    const alocacao = await EventoPromotora.findOne({ where: { promotora_id, evento_id } });
    if (!alocacao) throw new Error('Promotora não está alocada neste evento.');

    const diaTrabalho = await DiaTrabalhoPromotora.findOne({ where: { evento_promotora_id: alocacao.id, data_trabalho: dataHoje } });
    if (!diaTrabalho) throw new Error('Você não está escalada para trabalhar neste evento hoje.');

    return diaTrabalho;
  }

  async findMeusRegistrosNoEvento(promotora_id_logada: number, evento_id: number) {
    try {
      const registros = await RegistroPonto.findAll({
        where: { promotora_id: promotora_id_logada, evento_id: evento_id },
        order: [['hora_registro', 'DESC']]
      });
      return registros;
    } catch (error: any) {
      console.error("Erro ao buscar registros:", error);
      return { error: true, message: error.message };
    }
  }
}

export default new RegistroPontoController();