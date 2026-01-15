import { Request, Response } from 'express';
import { Op } from 'sequelize';
import { NotaFiscal, Evento, Cliente, TipoEvento } from '../../models';
import { uploadToS3, deleteFromS3 } from '../../config/s3'; // <--- Importe as funções novas

class NotaFiscalController {
  
  private getStandardIncludes() {
    return [
      {
        model: Evento,
        as: 'evento',
        // 👇 CORREÇÃO: Removemos 'nome' que não existe. Mantemos id e codigo.
        attributes: ['id', 'codigo'], 
        include: [
          {
            model: Cliente,
            as: 'cliente',
            attributes: ['id', 'nome_fantasia']
          },
          // 👇 SUGESTÃO: Incluir o TipoEvento para compor o nome no front
          {
            model: TipoEvento,
            as: 'tipo_evento',
            attributes: ['id', 'nome']
          }
        ]
      }
    ];
  }

  // ATENÇÃO: Mudei a assinatura para receber (req, data) ou extrair do req dentro do método.
  // Para manter o padrão MVC do seu projeto onde o controller recebe o body, 
  // vamos adaptar para receber o 'file' opcionalmente.
  
  async create(data: any, file?: Express.Multer.File) {
    try {
      // 1. Upload do Arquivo (se houver)
      if (file) {
        const url = await uploadToS3(file, 'notas-fiscais');
        data.url_arquivo = url;
      }

      // 2. Validação de Evento
      if (data.evento_id) {
        const eventoExiste = await Evento.findByPk(data.evento_id);
        if (!eventoExiste) throw new Error('Evento não encontrado.');
      }

      const novaNota = await NotaFiscal.create(data);
      return novaNota;
    } catch (error: any) {
      return { error: true, message: error.message };
    }
  }

  async findAll(query: any) {
    try {
      const { evento_id, numero, status, data_inicio, data_fim } = query;
      const where: any = {};

      if (evento_id) where.evento_id = evento_id;
      if (status) where.status = status;
      if (numero) where.numero = { [Op.like]: `%${numero}%` };
      
      if (data_inicio && data_fim) {
        where.data_emissao = { [Op.between]: [data_inicio, data_fim] };
      }

      const notas = await NotaFiscal.findAll({
        where,
        include: this.getStandardIncludes(),
        order: [['created_at', 'DESC']]
      });

      return notas;
    } catch (error: any) {
      return { error: true, message: error.message };
    }
  }

  async findById(id: number) {
    try {
      const nota = await NotaFiscal.findByPk(id, {
        include: this.getStandardIncludes()
      });
      return nota;
    } catch (error: any) {
      return { error: true, message: error.message };
    }
  }

  async update(id: number, data: any, file?: Express.Multer.File) {
    try {
      const nota = await NotaFiscal.findByPk(id);
      if (!nota) throw new Error('Nota Fiscal não encontrada.');

      // Se enviou um novo arquivo, faz upload e deleta o antigo (opcional)
      if (file) {
        // Deleta antigo se existir
        if (nota.url_arquivo) {
          await deleteFromS3(nota.url_arquivo);
        }
        const url = await uploadToS3(file, 'notas-fiscais');
        data.url_arquivo = url;
      }

      if (data.evento_id) {
        const eventoExiste = await Evento.findByPk(data.evento_id);
        if (!eventoExiste) throw new Error('Evento não encontrado.');
      }

      await nota.update(data);
      return await this.findById(id);
    } catch (error: any) {
      return { error: true, message: error.message };
    }
  }

  async delete(id: number) {
    try {
      const nota = await NotaFiscal.findByPk(id);
      if (!nota) throw new Error('Nota Fiscal não encontrada.');

      // Deleta arquivo do S3 ao deletar registro
      if (nota.url_arquivo) {
        await deleteFromS3(nota.url_arquivo);
      }

      await nota.destroy();
      return { message: 'Nota Fiscal excluída com sucesso.' };
    } catch (error: any) {
      return { error: true, message: error.message };
    }
  }
}

export default new NotaFiscalController();