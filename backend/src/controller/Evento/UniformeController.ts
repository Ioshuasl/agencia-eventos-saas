import sequelize from '../../config/database';
import { Uniforme } from '../../models';
import { UniformeCreationInterface } from '../../interfaces/Evento/UniformeInterface';
import { s3 } from '../../config/s3';
import { Op } from 'sequelize';

export interface UniformeFilterParams {
  page?: number;
  limit?: number;
  search?: string; 
}

// Helper idêntico ao usado no PromotoraController para gerenciar deleções no S3
function extractS3KeyFromUrl(urlString: string): string | null {
    try {
        const url = new URL(urlString);
        const keyWithPath = url.pathname.startsWith('/') ? url.pathname.substring(1) : url.pathname;
        return decodeURIComponent(keyWithPath);
    } catch (e) {
        console.error(`Erro ao parsear URL do uniforme: ${urlString}`, e);
        return null;
    }
}

class UniformeController {

  /**
   * Cria um novo uniforme (apenas dados textuais inicialmente)
   */
  async createUniforme(data: UniformeCreationInterface) {
    try {
      const novoUniforme = await Uniforme.create(data);
      return novoUniforme;
    } catch (error: any) {
      console.error("Erro ao criar uniforme:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Lista todos os uniformes cadastrados
   */
  async findAllUniformes(params: UniformeFilterParams) {
    try {
      const { 
        page = 1, 
        limit = 10, 
        search 
      } = params;

      const offset = (Number(page) - 1) * Number(limit);
      const where: any = {};

      // Filtro de busca por nome (case insensitive no Postgres)
      if (search) {
        where.nome = { [Op.iLike]: `%${search}%` };
      }

      const { count, rows } = await Uniforme.findAndCountAll({
        where,
        order: [['nome', 'ASC']],
        limit: Number(limit),
        offset: offset,
      });

      return {
        data: rows,
        meta: {
          totalItems: count,
          totalPages: Math.ceil(count / Number(limit)),
          currentPage: Number(page),
          itemsPerPage: Number(limit)
        }
      };
    } catch (error: any) {
      console.error("Erro ao buscar uniformes:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Busca detalhes de um uniforme específico
   */
  async findUniformeById(id: number) {
    try {
      const uniforme = await Uniforme.findByPk(id);
      if (!uniforme) return { error: true, message: "Uniforme não encontrado." };
      return uniforme;
    } catch (error: any) {
      return { error: true, message: error.message };
    }
  }

  /**
   * Atualiza dados textuais do uniforme
   */
  async updateUniforme(id: number, data: Partial<UniformeCreationInterface>) {
    try {
      const uniforme = await Uniforme.findByPk(id);
      if (!uniforme) throw new Error('Uniforme não encontrado.');

      await uniforme.update(data);
      return uniforme;
    } catch (error: any) {
      return { error: true, message: error.message };
    }
  }

  /**
   * Deleta uniforme e remove a foto associada do S3
   */
  async deleteUniforme(id: number) {
    const t = await sequelize.transaction();
    try {
      const uniforme = await Uniforme.findByPk(id);
      if (!uniforme) throw new Error('Uniforme não encontrado.');

      const urlParaDeletar = uniforme.foto_url;

      await uniforme.destroy({ transaction: t });
      await t.commit();

      if (urlParaDeletar) {
        const s3Key = extractS3KeyFromUrl(urlParaDeletar);
        if (s3Key) {
          await s3.deleteObject({ Bucket: process.env.AWS_BUCKET_NAME!, Key: s3Key }).promise();
        }
      }

      return { message: "Uniforme deletado com sucesso." };
    } catch (error: any) {
      await t.rollback();
      return { error: true, message: error.message };
    }
  }

  /**
   * Faz upload ou substitui a foto do uniforme
   */
  async uploadFotoUniforme(id: number, file: Express.Multer.File) {
    if (!file) return { error: true, message: 'Nenhum arquivo enviado.' };

    const t = await sequelize.transaction();
    try {
      const uniforme = await Uniforme.findByPk(id, { transaction: t, lock: true });
      if (!uniforme) throw new Error('Uniforme não encontrado.');

      const fotoAntiga = uniforme.foto_url;

      // Nome do arquivo: uniformes/ID/timestamp-nome.jpg
      const nomeUnico = `uniformes/${id}/${Date.now()}-${file.originalname.replace(/\s/g, '_')}`;
      
      const resultado = await s3.upload({
        Bucket: process.env.AWS_BUCKET_NAME!,
        Key: nomeUnico,
        Body: file.buffer,
        ContentType: file.mimetype
      }).promise();

      await uniforme.update({ foto_url: resultado.Location }, { transaction: t });
      await t.commit();

      // Limpa foto antiga do S3 se existir
      if (fotoAntiga) {
        const s3Key = extractS3KeyFromUrl(fotoAntiga);
        if (s3Key) await s3.deleteObject({ Bucket: process.env.AWS_BUCKET_NAME!, Key: s3Key }).promise();
      }

      return uniforme;
    } catch (error: any) {
      await t.rollback();
      return { error: true, message: error.message };
    }
  }
}

export default new UniformeController();