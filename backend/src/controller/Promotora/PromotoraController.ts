import sequelize from '../../config/database';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { Promotora, Endereco, Experiencia, PromotoraExperiencia, Avaliacao, Evento, EventoPromotora, Cliente, TipoEvento } from '../../models';
import { PromotoraCreationInterface } from '../../interfaces/Promotora/PromotoraInterface';
import { EnderecoCreationInterface } from '../../interfaces/Endereco/EnderecoInterface';
import { EventoStatusEnum } from '../../enum/EventoStatusEnum';
import { s3 } from '../../config/s3';

const JWT_SECRET = String(process.env.JWT_SECRET);

// Tipo para os dados de entrada, incluindo endereço e um array opcional de experiências
type ExperienciaPayload = {
  experiencia_id: number;
  tempo_em_meses: number;
};

type PromotoraCompletaCreation = PromotoraCreationInterface & {
  endereco: EnderecoCreationInterface;
  experiencias?: ExperienciaPayload[];
};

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

class PromotoraController {

  /**
   * Cria uma nova promotora, seu endereço e associa suas experiências.
   */
  async createPromotora(data: PromotoraCompletaCreation) {
    const t = await sequelize.transaction();
    try {
      const { endereco, experiencias, senha, ...dadosPromotora } = data;

      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(senha!, salt);

      // 1. Cria o endereço
      const novoEndereco = await Endereco.create(endereco, { transaction: t });

      // 2. Cria a promotora
      const novaPromotora = await Promotora.create({
        ...dadosPromotora,
        senha: hashedPassword,
        endereco_id: novoEndereco.id,
      }, { transaction: t });

      // 3. Associa as experiências, se houver
      if (experiencias && experiencias.length > 0) {
        const experienciasParaAssociar = experiencias.map(exp => ({
          promotora_id: novaPromotora.id,
          experiencia_id: exp.experiencia_id,
          tempo_em_meses: exp.tempo_em_meses,
        }));
        await PromotoraExperiencia.bulkCreate(experienciasParaAssociar, { transaction: t });
      }

      await t.commit();
      return this.findPromotoraById(novaPromotora.id);
    } catch (error: any) {
      await t.rollback();
      console.error("Erro ao criar promotora:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Busca todas as promotoras.
   */
  async findAllPromotoras() {
    try {
      const promotoras = await Promotora.findAll({
        include: [
          { model: Endereco, as: 'endereco' },
          { model: Experiencia, as: 'experiencias', through: { attributes: ['tempo_em_meses'] } },
          { model: Avaliacao, as: 'avaliacoes' },
        ],
        order: [['nome', 'ASC']],
      });
      return promotoras;
    } catch (error: any) {
      console.error("Erro ao buscar promotoras:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Busca apenas o ID e o Nome de todas as promotoras (para listas/selects).
   * @returns Um array de promotoras com { id, nome }.
   */
  async findAllPromotorasList() {
    try {
      const promotoras = await Promotora.findAll({
        attributes: ['id', 'nome'], //
        order: [['nome', 'ASC']],
      });
      return promotoras;
    } catch (error: any) {
      console.error("Erro ao buscar lista de promotoras:", error);
      return { error: true, message: error.message || "Erro desconhecido ao buscar lista de promotoras." };
    }
  }

  /**
   * Busca uma promotora por ID.
   */
  async findPromotoraById(id: number) {
    try {
      const promotora = await Promotora.findByPk(id, {
        include: [
          { model: Endereco, as: 'endereco' },
          { model: Avaliacao, as: 'avaliacoes' },
          {
            model: Experiencia,
            as: 'experiencias',
            through: { attributes: ['tempo_em_meses'] } // Inclui o campo extra da tabela de junção
          },
          {
              model: Evento, // Inclui a associação de Eventos
              as: 'eventos', // <--- VERIFIQUE ESTE ALIAS NO SEU index.ts
              attributes: ['id','codigo', 'valor'], // Seleciona apenas 'codigo' e 'valor' do Evento
              through: { attributes: [] }, // Oculta os campos da tabela de junção (EventoPromotora)
              include: [
                {
                  model: TipoEvento, // Inclui o TipoEvento dentro do Evento
                  as: 'tipo_evento', // Alias definido na relação Evento -> TipoEvento
                  attributes: ['nome'], // Seleciona apenas o nome do TipoEvento
                }
              ]
            }
        ],
      });
      return promotora;
    } catch (error: any) {
      console.error(`Erro ao buscar promotora com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  async findEventosPromotora(promotora_id_logada: number) {
    try {

      const eventos = await Evento.findAll({
        
        // 1. Filtra apenas eventos com status 'Aprovado'
        where: {
          status: EventoStatusEnum.Aprovado 
        },
        
        // 2. Faz o JOIN para garantir que a promotora logada está no evento
        include: [
          {
            model: EventoPromotora,
            as: 'detalhesPromotoras',
            required: true, // Garante que é um INNER JOIN
            where: {
              promotora_id: promotora_id_logada
            },
            attributes: [] // Não precisamos dos dados da tabela de junção no retorno
          },
          // 3. (Opcional) Inclui dados básicos do evento para o dashboard
          {
            model: Cliente,
            as: 'cliente',
            attributes: ['id', 'nome_fantasia']
          },
          {
            model: TipoEvento,
            as: 'tipo_evento',
            attributes: ['id', 'nome']
          }
        ],
        order: [['data_inicio', 'DESC']] // Ordena pelos eventos mais recentes
      });

      return eventos;

    } catch (error: any) {
      console.error("Erro ao buscar eventos da promotora:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Atualiza uma promotora, seu endereço e suas experiências.
   */
  async updatePromotora(id: number, data: Partial<PromotoraCompletaCreation>) {
    const t = await sequelize.transaction();
    try {
      
      if (data.senha) {
        const salt = await bcrypt.genSalt(10);
        data.senha = await bcrypt.hash(data.senha, salt);
      }

      const promotora = await Promotora.findByPk(id);
      if (!promotora) throw new Error('Promotora não encontrada.');

      const { endereco, experiencias, ...dadosPromotora } = data;

      // 1. Atualiza endereço se informado
      if (endereco) {
        await Endereco.update(endereco, { where: { id: promotora.endereco_id }, transaction: t });
      }

      // 2. Atualiza dados da promotora
      await promotora.update(dadosPromotora, { transaction: t });

      // 3. Sincroniza as experiências (remove as antigas e adiciona as novas)
      if (experiencias) {
        await PromotoraExperiencia.destroy({ where: { promotora_id: id }, transaction: t });
        const experienciasParaAssociar = experiencias.map(exp => ({
          promotora_id: id,
          experiencia_id: exp.experiencia_id,
          tempo_em_meses: exp.tempo_em_meses,
        }));
        await PromotoraExperiencia.bulkCreate(experienciasParaAssociar, { transaction: t });
      }

      await t.commit();
      return this.findPromotoraById(id);
    } catch (error: any) {
      await t.rollback();
      console.error(`Erro ao atualizar promotora com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Deleta uma promotora, seu endereço e associações.
   */
  async deletePromotora(id: number) {
    const t = await sequelize.transaction();
    try {
      const promotora = await Promotora.findByPk(id);
      if (!promotora) throw new Error('Promotora não encontrada.');

      const enderecoId = promotora.endereco_id;
      const fotoUrlAntiga = promotora.foto_url; // Pega a URL da foto

      await promotora.destroy({ transaction: t });
      await Endereco.destroy({ where: { id: enderecoId }, transaction: t });

      await t.commit();

      // DELETA A FOTO DO S3 (DEPOIS do commit)
      if (fotoUrlAntiga) {
        const s3Key = extractS3KeyFromUrl(fotoUrlAntiga);
        if (s3Key) {
          try {
            await s3.deleteObject({ Bucket: process.env.AWS_BUCKET_NAME!, Key: s3Key }).promise();
          } catch (s3Error) {
            console.error(`[deletePromotora] Erro ao deletar foto antiga do S3 (${s3Key}):`, s3Error);
            // Não retorna erro, pois a promotora já foi deletada do DB
          }
        }
      }

      return { message: "Promotora e dados associados deletados com sucesso." };
    } catch (error: any) {
      await t.rollback();
      console.error(`Erro ao deletar promotora com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  async loginPromotora(username: string, senhaNaoCriptografada: string) {
    try {
      const promotora = await Promotora.findOne({ where: { username } });
      if (!promotora) {
        return { error: true, message: 'Credenciais inválidas.' };
      }

      const senhaValida = await bcrypt.compare(senhaNaoCriptografada, promotora.senha);
      if (!senhaValida) {
        return { error: true, message: 'Credenciais inválidas.' };
      }

      // ================== ALTERAÇÃO AQUI ==================
      // Adiciona 'as const' para melhor tipagem com o payload unificado
      const payload = { 
        id: promotora.id, 
        nome: promotora.nome, 
        tipo: 'promotora' as const 
      };
      // ====================================================
      const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '8h' });

      const { senha, ...promotoraSemSenha } = promotora.get({ plain: true });
      return { promotora: promotoraSemSenha, token };

    } catch (error: any) {
      console.error("Erro no login da promotora:", error);
      return { error: true, message: error.message };
    }
  }

  async uploadFotoPromotora(promotora_id: number, file: Express.Multer.File) {
    if (!file) {
      return { error: true, message: 'Nenhum arquivo enviado.', status: 400 };
    }

    const t = await sequelize.transaction();
    let promotora;
    let fotoUrlAntiga: string | null = null;
    let newFotoUrl: string;

    try {
      // 1. Encontra a promotora e bloqueia a linha para atualização
      promotora = await Promotora.findByPk(promotora_id, { transaction: t, lock: true });
      if (!promotora) {
        throw new Error('Promotora não encontrada.');
      }
      
      fotoUrlAntiga = promotora.foto_url; // Salva a URL antiga

      // 2. Define o nome do arquivo no S3
      const nomeUnico = `promotora-perfil/${promotora.id}/${Date.now()}-${file.originalname.replace(/\s/g, '_')}`;
      const params = {
        Bucket: process.env.AWS_BUCKET_NAME!,
        Key: nomeUnico,
        Body: file.buffer,
        ContentType: file.mimetype
      };

      // 3. Faz o upload para o S3
      const resultadoUpload = await s3.upload(params).promise();
      newFotoUrl = resultadoUpload.Location;

      // 4. Atualiza o banco de dados com a nova URL
      await promotora.update({ foto_url: newFotoUrl }, { transaction: t });

      // 5. Confirma a transação no banco
      await t.commit();

    } catch (error: any) {
      await t.rollback();
      console.error(`Erro ao fazer upload da foto para promotora ${promotora_id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido ao fazer upload." };
    }

    // 6. Deleta a foto antiga do S3 (APÓS o commit)
    if (fotoUrlAntiga) {
      const s3Key = extractS3KeyFromUrl(fotoUrlAntiga);
      if (s3Key) {
        try {
          await s3.deleteObject({ Bucket: process.env.AWS_BUCKET_NAME!, Key: s3Key }).promise();
          console.log(`Foto de perfil antiga deletada do S3: ${s3Key}`);
        } catch (s3Error: any) {
          // Loga o erro, mas não falha a requisição, pois o upload principal deu certo.
          console.error(`[uploadFotoPromotora] Erro ao deletar foto antiga do S3 (${s3Key}):`, s3Error);
        }
      }
    }

    return { promotora: promotora, newFotoUrl: newFotoUrl };
  }

  /**
   * Deleta a foto de perfil de uma promotora (define como null).
   */
  async deleteFotoPromotora(promotora_id: number) {
    const t = await sequelize.transaction();
    try {
      const promotora = await Promotora.findByPk(promotora_id, { transaction: t, lock: true });
      if (!promotora) {
        throw new Error('Promotora não encontrada.');
      }

      const fotoUrlAntiga = promotora.foto_url;
      if (!fotoUrlAntiga) {
        await t.rollback(); // Não precisa de transação se não há nada para fazer
        return { message: "Promotora já não possui foto." };
      }

      // 1. Remove do banco
      await promotora.update({ foto_url: null }, { transaction: t });
      await t.commit();

      // 2. Remove do S3 (Após commit)
      const s3Key = extractS3KeyFromUrl(fotoUrlAntiga);
      if (s3Key) {
        try {
          await s3.deleteObject({ Bucket: process.env.AWS_BUCKET_NAME!, Key: s3Key }).promise();
        } catch (s3Error: any)
        {
          console.error(`[deleteFotoPromotora] Erro ao deletar foto do S3 (${s3Key}):`, s3Error);
        }
      }
      
      return { promotora: promotora };

    } catch (error: any) {
      await t.rollback();
      console.error(`Erro ao deletar foto da promotora ${promotora_id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido ao deletar foto." };
    }
  }
}

export default new PromotoraController();