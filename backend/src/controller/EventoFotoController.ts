import { s3 } from '../config/s3';
import sequelize from '../config/database';
import { Evento, EventoFoto } from '../models'; // Certifique-se que Evento e EventoFoto estão corretamente exportados
import { Op } from 'sequelize';
import archiver from 'archiver';
import { Response } from 'express';
import path from 'path';

// --- FUNÇÃO HELPER REFINADA PARA EXTRAIR E DECODIFICAR CHAVE S3 ---
function extractS3KeyFromUrl(urlString: string): string | null {
    try {
        const url = new URL(urlString);
        // Remove a barra inicial do pathname
        const keyWithPath = url.pathname.startsWith('/') ? url.pathname.substring(1) : url.pathname;
        // Decodifica a chave extraída para lidar com caracteres especiais
        return decodeURIComponent(keyWithPath);
    } catch (e) {
        console.error(`Erro ao parsear URL ou extrair chave: ${urlString}`, e);
        return null;
    }
}
// -----------------------------------------------------------------

class EventoFotoController {

  /**
   * Faz o upload de uma ou mais fotos para um evento.
   * Associa o ID do usuário que fez o upload.
   */
  async uploadFotos(evento_id: number, usuario_id_upload: number, files: Express.Multer.File[]) {
    try {
      if (!files || files.length === 0) throw new Error('Nenhuma foto foi enviada.');
      const evento = await Evento.findByPk(evento_id);
      if (!evento) throw new Error(`Evento com ID ${evento_id} não encontrado.`);

      const uploadPromises = files.map(file => {
        const nomeUnico = `evento-${evento_id}/usuario-${usuario_id_upload}/${Date.now()}-${file.originalname}`;
        const params = {
          Bucket: process.env.AWS_BUCKET_NAME!,
          Key: nomeUnico,
          Body: file.buffer,
          ContentType: file.mimetype
        };
        return s3.upload(params).promise();
      });

      const resultadosUpload = await Promise.all(uploadPromises);

      const fotosParaSalvar = resultadosUpload.map(resultado => ({
        evento_id: evento_id,
        promotora_id_upload: usuario_id_upload, // Campo no DB armazena o ID do uploader
        url_foto: resultado.Location,
      }));
      const novasFotos = await EventoFoto.bulkCreate(fotosParaSalvar);
      return novasFotos;

    } catch (error: any) {
      console.error("Erro ao fazer upload de fotos:", error);
      return { error: true, message: error.message || "Erro desconhecido ao fazer upload." };
    }
  }

  /**
   * Deleta UMA foto do banco e do S3.
   */
  async deleteFoto(fotoId: number, usuarioId: number) {
    const t = await sequelize.transaction();
    try {
      const foto = await EventoFoto.findByPk(fotoId, { transaction: t });
      if (!foto) {
        await t.rollback();
        return { error: true, message: 'Foto não encontrada.', status: 404 };
      }
      // Opcional: Adicionar verificação de permissão aqui se necessário

      // Extrai e decodifica a chave S3 usando a função helper
      const s3Key = extractS3KeyFromUrl(foto.url_foto); //
      if (!s3Key) {
          console.warn(`Chave S3 não pôde ser extraída da URL inválida ${fotoId}: ${foto.url_foto}. Não será deletada do S3.`);
      }

      await foto.destroy({ transaction: t });
      await t.commit(); // Commit DB ANTES de S3

      // Deleta do S3 se a chave foi extraída
      if (s3Key) {
        try {
          await s3.deleteObject({ Bucket: process.env.AWS_BUCKET_NAME!, Key: s3Key }).promise();
          console.log(`Objeto S3 deletado: ${s3Key}`);
        } catch (s3Error: any) {
          console.error(`Erro ao deletar objeto S3 (${s3Key}):`, s3Error);
          // Não retorna erro ao cliente, mas loga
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
   * Deleta VÁRIAS fotos do banco e do S3.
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
      // Opcional: Adicionar verificação de permissão em massa aqui

      // Extrai e decodifica as chaves S3 usando a função helper
      const s3ObjectsToDelete: { Key: string }[] = [];
      fotosParaDeletar.forEach(foto => {
          const key = extractS3KeyFromUrl(foto.url_foto); //
          if (key) { s3ObjectsToDelete.push({ Key: key }); }
          else { console.warn(`Chave S3 não pôde ser extraída da URL inválida ${foto.id}: ${foto.url_foto}. Não será deletada do S3.`); }
      });

      // Deleta do DB
      await EventoFoto.destroy({
        where: { id: { [Op.in]: fotoIds } },
        transaction: t
      });
      await t.commit(); // Commit DB ANTES de S3

      // Deleta do S3 em massa se houver chaves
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
   * Faz o stream de uma única foto do S3 para o cliente.
   */
  async downloadFoto(fotoId: number, res: Response) {
    try {
      const foto = await EventoFoto.findByPk(fotoId);
      if (!foto) { return res.status(404).json({ error: true, message: 'Foto não encontrada.' }); }

      // Extrai e decodifica a chave S3 usando a função helper
      const s3Key = extractS3KeyFromUrl(foto.url_foto); //
      if (!s3Key) {
        console.error(`Chave S3 não pôde ser extraída da URL inválida ${fotoId}: ${foto.url_foto}`);
        return res.status(500).json({ error: true, message: 'URL da foto inválida.' });
      }
      const originalFilename = s3Key.split('/').pop() || `foto-${fotoId}`; // Usa chave decodificada
      const params = { Bucket: process.env.AWS_BUCKET_NAME!, Key: s3Key }; // Usa chave decodificada

      // Define cabeçalhos
      res.setHeader('Content-Disposition', `attachment; filename="${originalFilename}"`);
      const ext = path.extname(originalFilename).toLowerCase();
      let contentType = 'application/octet-stream';
      if (ext === '.jpg' || ext === '.jpeg') contentType = 'image/jpeg';
      else if (ext === '.png') contentType = 'image/png';
      else if (ext === '.gif') contentType = 'image/gif';
      else if (ext === '.webp') contentType = 'image/webp';
      res.setHeader('Content-Type', contentType);

      // Cria e envia stream
      const s3Stream = s3.getObject(params).createReadStream();
      s3Stream.on('error', (err) => {
        console.error(`Erro ao ler stream do S3 para ${s3Key} (foto ID ${fotoId}):`, err); // Loga erro NoSuchKey
        if (!res.headersSent) { res.status(500).json({ error: true, message: 'Erro ao buscar arquivo no S3.' }); }
      });
      s3Stream.pipe(res);

    } catch (error: any) {
      console.error(`Erro ao baixar foto ${fotoId}:`, error);
      if (!res.headersSent) { res.status(500).json({ error: true, message: error.message || "Erro desconhecido ao baixar foto." }); }
    }
  }

  /**
   * Cria um arquivo ZIP com as fotos selecionadas e faz o stream.
   */
  async downloadFotosSelecionadasZip(fotoIds: number[], res: Response) {
    if (!fotoIds || fotoIds.length === 0) { return res.status(400).json({ error: true, message: 'Nenhum ID de foto fornecido.' }); }
    try {
      const fotos = await EventoFoto.findAll({ where: { id: { [Op.in]: fotoIds } } });
      if (fotos.length === 0) { return res.status(404).json({ error: true, message: 'Nenhuma das fotos solicitadas foi encontrada.' }); }
      if (fotos.length !== fotoIds.length) { console.warn(`Nem todas as fotos solicitadas foram encontradas...`); }
      const archiveName = `fotos-selecionadas-${Date.now()}.zip`;
      await this.streamFotosComoZip(fotos, archiveName, res); // Chama helper
    } catch (error: any) {
      console.error(`Erro ao baixar ZIP de fotos selecionadas [${fotoIds.join(', ')}]:`, error);
      if (!res.headersSent) { res.status(500).json({ error: true, message: error.message || "Erro desconhecido ao gerar ZIP." }); }
    }
  }

  /**
   * Cria um arquivo ZIP com todas as fotos de um evento e faz o stream.
   */
  async downloadTodasFotosEventoZip(eventoId: number, res: Response) {
    try {
      const fotos = await EventoFoto.findAll({ where: { evento_id: eventoId } });
      if (fotos.length === 0) { return res.status(404).json({ error: true, message: 'Nenhuma foto encontrada para este evento.' }); }
      const evento = await Evento.findByPk(eventoId, { attributes: ['codigo', 'tipo_evento']});
      const baseName = evento?.codigo || evento?.tipo_evento?.substring(0, 20) || `evento-${eventoId}`;
      const archiveName = `${baseName}-fotos-${Date.now()}.zip`.replace(/[^a-zA-Z0-9.\-_]/g, '_');
      await this.streamFotosComoZip(fotos, archiveName, res); // Chama helper
    } catch (error: any) {
      console.error(`Erro ao baixar ZIP de fotos para evento ${eventoId}:`, error);
      if (!res.headersSent) { res.status(500).json({ error: true, message: error.message || "Erro desconhecido ao gerar ZIP." }); }
    }
  }

  /**
   * Método auxiliar privado para criar e enviar um ZIP a partir de uma lista de fotos.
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
      // Extrai e decodifica a chave S3 usando a função helper
      const s3Key = extractS3KeyFromUrl(foto.url_foto); //
      if (s3Key) {
        try {
            const originalFilename = s3Key.split('/').pop() || `foto-${foto.id}`;
            const zipFilename = `${foto.id}-${originalFilename}`; // Nome dentro do ZIP
            const s3Stream = s3.getObject({ Bucket: process.env.AWS_BUCKET_NAME!, Key: s3Key }).createReadStream(); // Usa chave decodificada
            
            // Adiciona ao ZIP
            archive.append(s3Stream, { name: zipFilename });
            
            // Loga erro individual do stream S3 (como NoSuchKey) mas continua o ZIP
            s3Stream.on('error', (err) => {
                console.error(`Erro ao ler stream do S3 para ${s3Key} (foto ID ${foto.id}):`, err);
            });
        } catch (streamError) { // Pega erro síncrono raro de getObject
             console.error(`Erro síncrono ao tentar obter stream S3 para ${s3Key} (foto ID ${foto.id}):`, streamError);
        }
      } else {
         console.warn(`URL da foto ${foto.id} inválida ou chave não extraída: ${foto.url_foto}. Pulando no ZIP.`);
      }
    }
    // Finaliza o processo de arquivamento (importante!)
    await archive.finalize();
  }
}

export default new EventoFotoController();