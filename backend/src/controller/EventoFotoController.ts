import { s3 } from '../config/s3'; // Importamos a instância do S3
import { Evento, EventoFoto, EventoPromotora } from '../models';

class EventoFotoController {

  /**
   * Realiza o upload de uma ou mais fotos para um evento, associando quem enviou.
   * @param evento_id O ID do evento.
   * @param promotora_id O ID da promotora que está fazendo o upload.
   * @param files O array de arquivos recebido pelo Multer.
   */
  async uploadFotos(evento_id: number, promotora_id: number, files: Express.Multer.File[]) {
    try {
      if (!files || files.length === 0) {
        throw new Error('Nenhuma foto foi enviada.');
      }

      // 1. Validações de negócio
      const evento = await Evento.findByPk(evento_id);
      if (!evento) throw new Error(`Evento com ID ${evento_id} não encontrado.`);

      const associacao = await EventoPromotora.findOne({ where: { evento_id, promotora_id } });
      if (!associacao) throw new Error(`A promotora ${promotora_id} não está associada a este evento.`);

      // 2. Prepara e executa o upload de todos os arquivos para o S3 em paralelo
      const uploadPromises = files.map(file => {
        const nomeUnico = `evento-${evento_id}/promotora-${promotora_id}/${Date.now()}-${file.originalname}`;
        
        const params = {
          Bucket: process.env.AWS_BUCKET_NAME!, // Certifique-se que seu .env tem AWS_BUCKET_NAME
          Key: nomeUnico,
          Body: file.buffer,
          ContentType: file.mimetype,
        };

        return s3.upload(params).promise();
      });

      // Aguarda todos os uploads terminarem
      const resultadosUpload = await Promise.all(uploadPromises);

      // 3. Prepara os dados para salvar no banco de dados
      const fotosParaSalvar = resultadosUpload.map(resultado => ({
        evento_id: evento_id,
        promotora_id_upload: promotora_id,
        url_foto: resultado.Location, // URL do arquivo no S3
      }));

      // 4. Salva todos os registros de fotos no banco de uma só vez
      const novasFotos = await EventoFoto.bulkCreate(fotosParaSalvar);

      return novasFotos;

    } catch (error: any) {
      console.error("Erro ao fazer upload de fotos:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }
}

export default new EventoFotoController();