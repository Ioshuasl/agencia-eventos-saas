// controllers/EventoFotoController.ts

import { s3 } from '../../config/s3';
import sequelize from '../../config/database';
import { Evento, EventoFoto, TipoEvento } from '../../models';
import { Op } from 'sequelize';
import archiver from 'archiver';
import { Response } from 'express';
import path from 'path';
import NotificationService from '../../services/NotificationService';
import sharp from 'sharp'; // <--- BIBLIOTECA DE PROCESSAMENTO DE IMAGEM

// ... (Função extractS3KeyFromUrl mantida) ...
function extractS3KeyFromUrl(urlString: string): string | null {
    try {
        const url = new URL(urlString);
        const keyWithPath = url.pathname.startsWith('/') ? url.pathname.substring(1) : url.pathname;
        return decodeURIComponent(keyWithPath);
    } catch (e) {
        console.error(`Erro ao parsear URL ou extrair chave: ${urlString}`, e);
        return null;
    }
}

class EventoFotoController {

  /**
   * Upload de fotos.
   * (AGORA COM CORREÇÃO DE ROTAÇÃO AUTOMÁTICA)
   */
  async uploadFotos(evento_id: number, usuario_id_upload: number, files: Express.Multer.File[]) {
    try {
      if (!files || files.length === 0) throw new Error('Nenhuma foto foi enviada.');
      
      const evento = await Evento.findByPk(evento_id);
      if (!evento) throw new Error(`Evento com ID ${evento_id} não encontrado.`);

      // Transformamos o map em async para poder usar o await do sharp
      const uploadPromises = files.map(async (file) => {
        let bufferParaUpload = file.buffer;

        // --- CORREÇÃO DE ROTAÇÃO (FIX) ---
        // Só processamos se for imagem. Se for PDF ou XML, passa direto.
        if (file.mimetype.startsWith('image/')) {
          try {
            // O .rotate() sem argumentos lê o EXIF e corrige a orientação automaticamente
            bufferParaUpload = await sharp(file.buffer)
              .rotate() 
              .toBuffer();
          } catch (sharpError) {
            console.error(`Erro ao processar rotação da imagem ${file.originalname}:`, sharpError);
            // Se der erro no sharp (ex: arquivo corrompido), tentamos subir o original mesmo
            bufferParaUpload = file.buffer;
          }
        }
        // ----------------------------------

        const nomeUnico = `evento-${evento_id}/usuario-${usuario_id_upload}/${Date.now()}-${file.originalname}`;
        
        const params = {
          Bucket: process.env.AWS_BUCKET_NAME!,
          Key: nomeUnico,
          Body: bufferParaUpload, // Usamos o buffer tratado (rotacionado)
          ContentType: file.mimetype
        };

        return s3.upload(params).promise();
      });

      // Aguarda todos os uploads (e processamentos) finalizarem
      const resultadosUpload = await Promise.all(uploadPromises);

      const fotosParaSalvar = resultadosUpload.map(resultado => ({
        evento_id: evento_id,
        promotora_id_upload: usuario_id_upload,
        url_foto: resultado.Location,
      }));
      
      const novasFotos = await EventoFoto.bulkCreate(fotosParaSalvar);

      const urlsParaNotificar = resultadosUpload.map(r => r.Location);

      NotificationService.notificarFotosEnviadas(evento_id, usuario_id_upload, urlsParaNotificar)
        .then(() => { console.log("Notificação de fotos enviadas disparada com sucesso."); })
        .catch(err => { console.error("Erro ao notificar fotos enviadas:", err); });

      return novasFotos;

    } catch (error: any) {
      console.error("Erro ao fazer upload de fotos:", error);
      return { error: true, message: error.message || "Erro desconhecido ao fazer upload." };
    }
  }

  /**
   * Deleta UMA foto.
   * (Sem alterações)
   */
  async deleteFoto(fotoId: number, usuarioId: number) {
    const t = await sequelize.transaction();
    try {
      const foto = await EventoFoto.findByPk(fotoId, { transaction: t });
      if (!foto) {
        await t.rollback();
        return { error: true, message: 'Foto não encontrada.', status: 404 };
      }

      const s3Key = extractS3KeyFromUrl(foto.url_foto); 
      if (!s3Key) {
          console.warn(`Chave S3 não pôde ser extraída da URL inválida ${fotoId}: ${foto.url_foto}. Não será deletada do S3.`);
      }

      await foto.destroy({ transaction: t });
      await t.commit(); 

      if (s3Key) {
        try {
          await s3.deleteObject({ Bucket: process.env.AWS_BUCKET_NAME!, Key: s3Key }).promise();
          console.log(`Objeto S3 deletado: ${s3Key}`);
        } catch (s3Error: any) {
          console.error(`Erro ao deletar objeto S3 (${s3Key}):`, s3Error);
        }
      }
      return { message: "Foto deletada com sucesso." };

    } catch (error: any) {
      await t.rollback();
      console.error(`Erro ao deletar foto ${fotoId}:`, error);
      return { error: true, message: error.message || "Erro desconhecido ao deletar foto." };
    }
  }

  /**
   * Deleta VÁRIAS fotos.
   * (Sem alterações)
   */
  async deleteFotos(fotoIds: number[], usuarioId: number) {
    if (!fotoIds || fotoIds.length === 0) {
        return { error: true, message: 'Nenhum ID de foto fornecido.', status: 400 };
    }

    const t = await sequelize.transaction();
    try {
      const fotosParaDeletar = await EventoFoto.findAll({
        where: { id: { [Op.in]: fotoIds } },
        transaction: t
      });

      if (fotosParaDeletar.length !== fotoIds.length) {
          const idsEncontrados = fotosParaDeletar.map(f => f.id);
          const idsNaoEncontrados = fotoIds.filter(id => !idsEncontrados.includes(id));
          await t.rollback();
          return { error: true, message: `Fotos com IDs não encontradas: ${idsNaoEncontrados.join(', ')}`, status: 404 };
      }
      
      const s3ObjectsToDelete: { Key: string }[] = [];
      fotosParaDeletar.forEach(foto => {
          const key = extractS3KeyFromUrl(foto.url_foto); 
          if (key) { s3ObjectsToDelete.push({ Key: key }); }
          else { console.warn(`Chave S3 não pôde ser extraída da URL inválida ${foto.id}: ${foto.url_foto}. Não será deletada do S3.`); }
      });

      await EventoFoto.destroy({
        where: { id: { [Op.in]: fotoIds } },
        transaction: t
      });
      await t.commit();

      if (s3ObjectsToDelete.length > 0) {
        const deleteParams = { Bucket: process.env.AWS_BUCKET_NAME!, Delete: { Objects: s3ObjectsToDelete, Quiet: false } };
        try {
          const s3Result = await s3.deleteObjects(deleteParams).promise();
          console.log(`Resultado da exclusão em massa do S3:`, s3Result);
          if (s3Result.Errors && s3Result.Errors.length > 0) { console.error('Erros ao deletar objetos do S3:', s3Result.Errors); }
        } catch (s3Error: any) { console.error(`Erro GERAL ao deletar objetos S3 em massa:`, s3Error); }
      }

      return { message: `${fotosParaDeletar.length} foto(s) deletada(s) com sucesso.` };

    } catch (error: any) {
      await t.rollback();
      console.error(`Erro ao deletar fotos em massa com IDs [${fotoIds.join(', ')}]:`, error);
      return { error: true, message: error.message || "Erro desconhecido ao deletar fotos." };
    }
  }

  /**
   * Download de UMA foto.
   * (Sem alterações)
   */
  async downloadFoto(fotoId: number, res: Response) {
    try {
      const foto = await EventoFoto.findByPk(fotoId);
      if (!foto) { return res.status(404).json({ error: true, message: 'Foto não encontrada.' }); }

      const s3Key = extractS3KeyFromUrl(foto.url_foto); 
      if (!s3Key) {
        console.error(`Chave S3 não pôde ser extraída da URL inválida ${fotoId}: ${foto.url_foto}`);
        return res.status(500).json({ error: true, message: 'URL da foto inválida.' });
      }
      const originalFilename = s3Key.split('/').pop() || `foto-${fotoId}`;
      const params = { Bucket: process.env.AWS_BUCKET_NAME!, Key: s3Key }; 

      res.setHeader('Content-Disposition', `attachment; filename="${originalFilename}"`);
      const ext = path.extname(originalFilename).toLowerCase();
      let contentType = 'application/octet-stream';
      if (ext === '.jpg' || ext === '.jpeg') contentType = 'image/jpeg';
      else if (ext === '.png') contentType = 'image/png';
      else if (ext === '.gif') contentType = 'image/gif';
      else if (ext === '.webp') contentType = 'image/webp';
      res.setHeader('Content-Type', contentType);

      const s3Stream = s3.getObject(params).createReadStream();
      s3Stream.on('error', (err) => {
        console.error(`Erro ao ler stream do S3 para ${s3Key} (foto ID ${fotoId}):`, err);
        if (!res.headersSent) { res.status(500).json({ error: true, message: 'Erro ao buscar arquivo no S3.' }); }
      });
      s3Stream.pipe(res);

    } catch (error: any) {
      console.error(`Erro ao baixar foto ${fotoId}:`, error);
      if (!res.headersSent) { res.status(500).json({ error: true, message: error.message || "Erro desconhecido ao baixar foto." }); }
    }
  }

  /**
   * Download de VÁRIAS fotos.
   * (Sem alterações)
   */
  async downloadFotosSelecionadasZip(fotoIds: number[], res: Response) {
    if (!fotoIds || fotoIds.length === 0) { return res.status(400).json({ error: true, message: 'Nenhum ID de foto fornecido.' }); }
    try {
      const fotos = await EventoFoto.findAll({ where: { id: { [Op.in]: fotoIds } } });
      if (fotos.length === 0) { return res.status(404).json({ error: true, message: 'Nenhuma das fotos solicitadas foi encontrada.' }); }
      if (fotos.length !== fotoIds.length) { console.warn(`Nem todas as fotos solicitadas foram encontradas...`); }
      const archiveName = `fotos-selecionadas-${Date.now()}.zip`;
      await this.streamFotosComoZip(fotos, archiveName, res); 
    } catch (error: any) {
      console.error(`Erro ao baixar ZIP de fotos selecionadas [${fotoIds.join(', ')}]:`, error);
      if (!res.headersSent) { res.status(500).json({ error: true, message: error.message || "Erro desconhecido ao gerar ZIP." }); }
    }
  }

  /**
   * Cria um arquivo ZIP com todas as fotos de um evento.
   * (Sem alterações na lógica, apenas mantendo o código existente)
   */
  async downloadTodasFotosEventoZip(eventoId: number, res: Response) {
    try {
      const fotos = await EventoFoto.findAll({ where: { evento_id: eventoId } });
      if (fotos.length === 0) { return res.status(404).json({ error: true, message: 'Nenhuma foto encontrada para este evento.' }); }

      const evento = await Evento.findByPk(eventoId, { 
        attributes: ['codigo'], 
        include: [{
          model: TipoEvento,
          as: 'tipo_evento',
          attributes: ['nome']
        }]
      });

      const tipoEventoNome = (evento as any)?.tipo_evento?.nome?.substring(0, 20);
      const baseName = evento?.codigo || tipoEventoNome || `evento-${eventoId}`;
      const archiveName = `${baseName}-fotos-${Date.now()}.zip`.replace(/[^a-zA-Z0-9.\-_]/g, '_');
      
      await this.streamFotosComoZip(fotos, archiveName, res);
    } catch (error: any) {
      console.error(`Erro ao baixar ZIP de fotos para evento ${eventoId}:`, error);
      if (!res.headersSent) { res.status(500).json({ error: true, message: error.message || "Erro desconhecido ao gerar ZIP." }); }
    }
  }

  /**
   * Método auxiliar para ZIP.
   * (Sem alterações)
   */
  private async streamFotosComoZip(fotos: EventoFoto[], archiveName: string, res: Response): Promise<void> {
    const archive = archiver('zip', { zlib: { level: 9 } });
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${archiveName}"`);
    archive.on('error', (err) => {
        console.error("Erro no Archiver:", err);
        if (!res.headersSent) { res.status(500).json({ error: true, message: 'Erro ao gerar o arquivo ZIP.' }); }
    });
    archive.on('finish', () => { console.log(`Arquivo ZIP ${archiveName} finalizado e enviado.`); });
    archive.pipe(res);

    for (const foto of fotos) {
      const s3Key = extractS3KeyFromUrl(foto.url_foto); 
      if (s3Key) {
        try {
            const originalFilename = s3Key.split('/').pop() || `foto-${foto.id}`;
            const zipFilename = `${foto.id}-${originalFilename}`; 
            const s3Stream = s3.getObject({ Bucket: process.env.AWS_BUCKET_NAME!, Key: s3Key }).createReadStream(); 
            
            archive.append(s3Stream, { name: zipFilename });
            
            s3Stream.on('error', (err) => {
                console.error(`Erro ao ler stream do S3 para ${s3Key} (foto ID ${foto.id}):`, err);
            });
        } catch (streamError) {
             console.error(`Erro síncrono ao tentar obter stream S3 para ${s3Key} (foto ID ${foto.id}):`, streamError);
        }
      } else {
         console.warn(`URL da foto ${foto.id} inválida ou chave não extraída: ${foto.url_foto}. Pulando no ZIP.`);
      }
    }
    await archive.finalize();
  }
}

export default new EventoFotoController();