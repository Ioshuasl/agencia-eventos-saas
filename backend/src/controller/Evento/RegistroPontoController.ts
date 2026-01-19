import sequelize from '../../config/database';
import { 
  RegistroPonto,
  DiaTrabalhoPromotora,
  EventoPromotora
} from '../../models';
import { TipoRegistroEnum } from '../../enum/TipoRegistroEnum';
import notificationService from '../../services/NotificationService';
import { s3 } from '../../config/s3';

type RegistroPontoPayload = {
  evento_id: number;
  tipo_registro: TipoRegistroEnum;
  localizacao: string;
};

class RegistroPontoController {

  async registrarPonto(
    data: RegistroPontoPayload, 
    promotora_id_logada: number,
    file?: Express.Multer.File
  ) {
    const t = await sequelize.transaction();
    try {
      const { evento_id, tipo_registro, localizacao } = data;
      
      const agora = new Date(); // Objeto Date padrão (UTC no backend, mas absoluto)

      // --- CORREÇÃO DE FUSO HORÁRIO (BRASIL) ---
      // Garante que 'hoje' seja o dia no Brasil, mesmo que o servidor seja UTC
      const dataHoje = agora.toLocaleDateString('en-CA', { 
        timeZone: 'America/Sao_Paulo' 
      }); // Retorna YYYY-MM-DD baseado no horário de Brasília

      // --- VALIDAÇÃO DE FOTO NA ENTRADA ---
      if (tipo_registro === TipoRegistroEnum.Entrada && !file) {
        throw new Error('É obrigatório enviar uma foto sua para registrar a Entrada.');
      }

      // 1. Encontrar a Diária de Trabalho do dia (no fuso Brasil)
      const diaTrabalho = await this.findDiaTrabalhoDeHoje(
        promotora_id_logada, 
        evento_id, 
        dataHoje
      );

      // --- UPLOAD PARA S3 ---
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

      // 2. Cria o log de auditoria
      const novoRegistro = await RegistroPonto.create({
        promotora_id: promotora_id_logada,
        evento_id: evento_id,
        hora_registro: agora,
        tipo_registro: tipo_registro,
        localizacao: localizacao,
        foto_url: fotoUrl
      }, { transaction: t });

      // 3. Atualiza a Diária e Calcula Horas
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
          
          // Validação de consistência de intervalo
          if (diaTrabalho.horario_inicio_intervalo && !diaTrabalho.horario_fim_intervalo) {
            throw new Error('Você iniciou uma pausa. Registre o retorno do intervalo antes de finalizar o dia.');
          }

          // === CÁLCULO AUTOMÁTICO DAS HORAS TRABALHADAS ===
          
          // Datas baseadas em UTC (Math agnóstico de fuso)
          const entradaTime = new Date(diaTrabalho.horario_entrada).getTime();
          const saidaTime = agora.getTime();
          
          // Diferença bruta (Saída - Entrada)
          let diffTotalMs = saidaTime - entradaTime;
          
          // Desconto do Intervalo (se houve)
          let descontoIntervaloMs = 0;
          if (diaTrabalho.horario_inicio_intervalo && diaTrabalho.horario_fim_intervalo) {
            const iniInt = new Date(diaTrabalho.horario_inicio_intervalo).getTime();
            const fimInt = new Date(diaTrabalho.horario_fim_intervalo).getTime();
            descontoIntervaloMs = fimInt - iniInt;
          }

          // Tempo Líquido
          const tempoLiquidoMs = diffTotalMs - descontoIntervaloMs;

          // Converter ms -> horas (decimal)
          // Ex: 90 minutos = 1.5 horas
          const horasReais = tempoLiquidoMs / (1000 * 60 * 60);
          
          // Arredondar para 2 casas decimais (Ex: 8.55) e garantir que não seja negativo
          const horasTrabalhadasFinal = Math.max(0, parseFloat(horasReais.toFixed(2)));

          await diaTrabalho.update({ 
            horario_saida: agora, 
            horas_trabalhadas: horasTrabalhadasFinal
          }, { transaction: t });
          break;
        
        default:
          throw new Error('Tipo de registro desconhecido.');
      }
      
      await t.commit();

      // Notificação Assíncrona
      notificationService.notificarRegistroPonto(novoRegistro.id, { transaction: t })
        .then(() => console.log("Notificação de ponto enviada."))
        .catch(err => console.error("Erro notificação ponto:", err.message));
      
      
      // Recarrega o objeto atualizado para retornar ao front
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

    // Busca pela DATA (YYYY-MM-DD) calculada com o fuso correto
    const diaTrabalho = await DiaTrabalhoPromotora.findOne({ 
      where: { 
        evento_promotora_id: alocacao.id, 
        data_trabalho: dataHoje // Aqui a mágica acontece
      } 
    });
    
    if (!diaTrabalho) throw new Error(`Você não está escalada para trabalhar neste evento hoje (${dataHoje}).`);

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