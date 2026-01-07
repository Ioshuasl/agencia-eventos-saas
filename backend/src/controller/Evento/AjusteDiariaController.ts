import sequelize from '../../config/database';
import {
  AjusteDiaria,
  DiaTrabalhoPromotora,
  EventoPromotora
} from '../../models';
import { AjusteDiariaCreationInterface } from '../../interfaces/Evento/AjusteDiariaInterface';
import { AjusteDiariaTipoEnum } from '../../enum/AjusteDiariaTipoEnum';
import { s3 } from '../../config/s3';
import notificationService from '../../services/NotificationService';

// Helper para extrair a chave do S3 da URL (para deleção)
function extractS3KeyFromUrl(urlString: string): string | null {
  try {
    const url = new URL(urlString);
    const keyWithPath = url.pathname.startsWith('/') ? url.pathname.substring(1) : url.pathname;
    return decodeURIComponent(keyWithPath);
  } catch (e) { return null; }
}

type AjustePayload = Omit<AjusteDiariaCreationInterface, 'id' | 'dia_trabalho_id' | 'comprovante_url'>;

class AjusteDiariaController {

  private async verificarPermissaoDiaria(dia_trabalho_id: number, promotora_id_logada: number): Promise<DiaTrabalhoPromotora> {
    const diaTrabalho = await DiaTrabalhoPromotora.findByPk(dia_trabalho_id, {
      include: [{ model: EventoPromotora, as: 'alocacao', attributes: ['promotora_id'] }]
    });

    if (!diaTrabalho) throw new Error('Diária de trabalho não encontrada.');
    if ((diaTrabalho as any).alocacao.promotora_id !== promotora_id_logada) {
      throw new Error('Acesso negado. Você não tem permissão para modificar esta diária.');
    }
    return diaTrabalho;
  }

  async createAjuste(
    data: AjustePayload,
    dia_trabalho_id: number,
    promotora_id_logada: number,
    file?: Express.Multer.File
  ) {
    const t = await sequelize.transaction();
    try {
      await this.verificarPermissaoDiaria(dia_trabalho_id, promotora_id_logada);

      // --- VALIDAÇÃO DE COMPROVANTE ---
      if (data.tipo === AjusteDiariaTipoEnum.GASTO_EXTRA && !file) {
        throw new Error('Para gastos extras, é obrigatório enviar uma foto do comprovante/nota.');
      }

      // --- UPLOAD DO COMPROVANTE ---
      let comprovanteUrl: string | null = null;
      if (file) {
        const nomeArquivo = `ajustes/dia_${dia_trabalho_id}/promotora_${promotora_id_logada}/${Date.now()}_comprovante.jpg`;
        const params = {
          Bucket: process.env.AWS_BUCKET_NAME!,
          Key: nomeArquivo,
          Body: file.buffer,
          ContentType: file.mimetype
        };
        const uploadResult = await s3.upload(params).promise();
        comprovanteUrl = uploadResult.Location;
      }

      const novoAjuste = await AjusteDiaria.create({
        ...data,
        dia_trabalho_id: dia_trabalho_id,
        comprovante_url: comprovanteUrl
      }, { transaction: t });

      await t.commit();

      // Disparar notificação (sem await para manter a performance do frontend)
      notificationService.notificarNovoAjusteDiaria(novoAjuste.id)
        .then(() => {console.log("Notificação de ajuste da diária da promotora enviada com sucesso.")})
        .catch((err) => { console.error("Erro ao notificar novo ajuste:", err); });

      return novoAjuste;
    } catch (error: any) {
      await t.rollback();
      console.error("Erro ao criar ajuste:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  async findAjustesByDiaTrabalho(dia_trabalho_id: number, promotora_id_logada: number) {
    try {
      await this.verificarPermissaoDiaria(dia_trabalho_id, promotora_id_logada);
      const ajustes = await AjusteDiaria.findAll({
        where: { dia_trabalho_id: dia_trabalho_id },
        order: [['createdAt', 'ASC']]
      });
      return ajustes;
    } catch (error: any) {
      console.error("Erro ao buscar ajustes:", error);
      return { error: true, message: error.message };
    }
  }

  async deleteAjuste(ajuste_id: number, promotora_id_logada: number) {
    const t = await sequelize.transaction();
    try {
      const ajuste = await AjusteDiaria.findByPk(ajuste_id, {
        include: [{
          model: DiaTrabalhoPromotora,
          as: 'dia_trabalho',
          required: true,
          include: [{
            model: EventoPromotora,
            as: 'alocacao',
            required: true,
            where: { promotora_id: promotora_id_logada }
          }]
        }]
      });

      if (!ajuste) throw new Error('Ajuste não encontrado ou sem permissão.');

      const urlComprovante = ajuste.comprovante_url;

      await ajuste.destroy({ transaction: t });
      await t.commit();

      // Deleta comprovante do S3 após sucesso no banco
      if (urlComprovante) {
        const key = extractS3KeyFromUrl(urlComprovante);
        if (key) {
          try { await s3.deleteObject({ Bucket: process.env.AWS_BUCKET_NAME!, Key: key }).promise(); } catch (e) { }
        }
      }

      return { message: "Ajuste deletado com sucesso." };
    } catch (error: any) {
      await t.rollback();
      console.error("Erro ao deletar ajuste:", error);
      return { error: true, message: error.message };
    }
  }
}

export default new AjusteDiariaController();