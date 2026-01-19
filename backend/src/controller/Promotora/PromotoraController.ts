import sequelize from '../../config/database';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import {
  Promotora,
  Endereco,
  Experiencia,
  PromotoraExperiencia,
  Avaliacao,
  Evento,
  EventoPromotora,
  Cliente,
  TipoEvento,
  PromotoraFoto,
  PerfilPromotora,
  PromotoraPerfil,
  DiaTrabalhoPromotora,
  Uniforme,
  AjusteDiaria,
  RespostaFormulario,
  CampoFormulario,
  EventoFoto
} from '../../models';
import { PromotoraCreationInterface } from '../../interfaces/Promotora/PromotoraInterface';
import { EnderecoCreationInterface } from '../../interfaces/Endereco/EnderecoInterface';
import { EventoStatusEnum } from '../../enum/EventoStatusEnum';
import { TipoFotoEnum } from '../../enum/TipoFotoEnum';
import { SituacaoPromotoraEnum } from '../../enum/SituacaoPromotoraEnum';
import { s3 } from '../../config/s3';
import { Op } from 'sequelize';
import { PerfilPromotoraInterface } from '../../interfaces/Promotora/PerfilPromotoraInterface';

import archiver from 'archiver';
import path from 'path';
import { Response } from 'express';

const JWT_SECRET = String(process.env.JWT_SECRET);

export interface PromotoraFilterParams {
  page?: number;
  limit?: number;
  search?: string;
  cidade?: string;
  estado?: string;
  situacao?: string;
  perfilId?: string;
}

type ExperienciaPayload = {
  experiencia_id: number;
  tempo_em_meses?: number | null;
};

type PromotoraCompletaCreation = PromotoraCreationInterface & {
  endereco: EnderecoCreationInterface;
  experiencias?: ExperienciaPayload[];
  perfis?: number[] | PerfilPromotoraInterface[];
  situacao?: SituacaoPromotoraEnum;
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
   * Cria uma nova promotora, endereço, experiências e vincula perfis.
   */
  async createPromotora(data: PromotoraCompletaCreation) {
    const t = await sequelize.transaction();
    try {
      // Extrai perfis e situacao junto com o restante
      const { endereco, experiencias, perfis, senha, ...dadosPromotora } = data;

      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(senha!, salt);

      // 1. Cria o endereço
      const novoEndereco = await Endereco.create(endereco, { transaction: t });

      // 2. Cria a promotora
      const novaPromotora = await Promotora.create({
        ...dadosPromotora,
        senha: hashedPassword,
        endereco_id: novoEndereco.id,
        // situacao vem no ...dadosPromotora ou usa o default do Model
      }, { transaction: t });

      // 3. Associa as experiências
      if (experiencias && experiencias.length > 0) {
        const experienciasParaAssociar = experiencias.map(exp => ({
          promotora_id: novaPromotora.id,
          experiencia_id: exp.experiencia_id,
          tempo_em_meses: exp.tempo_em_meses,
        }));
        await PromotoraExperiencia.bulkCreate(experienciasParaAssociar, { transaction: t });
      }

      // 4. Associa os perfis (Novo)
      if (perfis && perfis.length > 0) {
        const perfisParaAssociar = perfis.map((perfil: number | PerfilPromotoraInterface) => {
          // Verifica se 'perfil' é um objeto (PerfilPromotoraInterface) ou um número (ID)
          const perfilId = typeof perfil === 'object' && perfil !== null && 'id' in perfil
            ? perfil.id
            : perfil as number;

          return {
            promotora_id: novaPromotora.id,
            perfil_id: perfilId
          };
        });
        await PromotoraPerfil.bulkCreate(perfisParaAssociar, { transaction: t });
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
   * Busca promotoras com filtros e paginação (Lógica de Negócio).
   * Recebe objeto de parâmetros, retorna dados ou objeto de erro.
   */
  async findAllPromotoras(params: PromotoraFilterParams) {
    try {
      const {
        page = 1,
        limit = 10,
        search,
        cidade,
        estado,
        situacao,
        perfilId // <-- Extrair o novo parâmetro
      } = params;

      const offset = (page - 1) * limit;
      const wherePromotora: any = {};

      if (situacao && situacao !== 'all') {
        wherePromotora.situacao = situacao;
      }

      if (search) {
        const searchDigits = search.replace(/\D/g, '');
        const orConditions: any[] = [
          { nome: { [Op.iLike]: `%${search}%` } },
          { username: { [Op.iLike]: `%${search}%` } }
        ];
        if (searchDigits.length > 0) {
          orConditions.push({ cpf: { [Op.like]: `%${searchDigits}%` } });
          orConditions.push({ telefone: { [Op.like]: `%${searchDigits}%` } });
        }
        wherePromotora[Op.or] = orConditions;
      }

      const whereEndereco: any = {};
      if (cidade) whereEndereco.cidade = { [Op.iLike]: `%${cidade}%` };
      if (estado && estado !== 'all') whereEndereco.estado = estado;

      // Configuração do filtro de Perfil
      const wherePerfil: any = {};
      if (perfilId && perfilId !== 'all') {
        wherePerfil.id = parseInt(perfilId, 10);
      }

      const { count, rows } = await Promotora.findAndCountAll({
        where: wherePromotora,
        include: [
          {
            model: Endereco,
            as: 'endereco',
            where: Object.keys(whereEndereco).length > 0 ? whereEndereco : undefined,
            required: Object.keys(whereEndereco).length > 0
          },
          {
            model: PerfilPromotora,
            as: 'perfis',
            where: Object.keys(wherePerfil).length > 0 ? wherePerfil : undefined, // <-- Filtro aplicado aqui
            required: Object.keys(wherePerfil).length > 0, // <-- Torna o INNER JOIN obrigatório se houver filtro
            through: { attributes: [] }
          },
          { model: Experiencia, as: 'experiencias', through: { attributes: ['tempo_em_meses'] } },
          { model: Avaliacao, as: 'avaliacoes' },
        ],
        distinct: true,
        order: [['nome', 'ASC']],
        limit: limit,
        offset: offset,
      });

      return {
        data: rows,
        meta: {
          totalItems: count,
          totalPages: Math.ceil(count / limit),
          currentPage: page,
          itemsPerPage: limit
        }
      };

    } catch (error: any) {
      console.error("Erro ao buscar promotoras:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Busca apenas lista simples (ID, Nome e Situação).
   */
  async findAllPromotorasList() {
    try {
      const promotoras = await Promotora.findAll({
        attributes: ['id', 'nome', 'situacao', 'foto_url'],
        order: [['nome', 'ASC']],
      });
      return promotoras;
    } catch (error: any) {
      console.error("Erro ao buscar lista de promotoras:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  /**
   * Busca uma promotora por ID com todos os detalhes.
   */
  async findPromotoraById(id: number) {
    try {
      const promotora = await Promotora.findByPk(id, {
        include: [
          { model: Endereco, as: 'endereco' },
          { model: Avaliacao, as: 'avaliacoes' },
          { model: PromotoraFoto, as: 'fotos_galeria' },
          {
            model: Experiencia,
            as: 'experiencias',
            through: { attributes: ['tempo_em_meses'] }
          },
          {
            model: PerfilPromotora, // <--- Incluído Perfis
            as: 'perfis',
            through: { attributes: [] }
          },
          {
            model: Evento,
            as: 'eventos',
            attributes: ['id', 'codigo', 'valor'],
            through: { attributes: [] },
            include: [
              { model: TipoEvento, as: 'tipo_evento', attributes: ['nome'] }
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

  /**
   * Busca eventos aprovados da promotora.
   */
  async findEventosPromotora(promotora_id_logada: number) {
    try {
      const eventos = await Evento.findAll({
        where: {
          status: EventoStatusEnum.Aprovado
        },
        include: [
          {
            model: EventoPromotora,
            as: 'detalhesPromotoras',
            required: true,
            where: { promotora_id: promotora_id_logada },
            attributes: ['id', 'status_alocacao', 'data_pagamento']
          },
          { model: Cliente, as: 'cliente', attributes: ['id', 'nome_fantasia'] },
          { model: TipoEvento, as: 'tipo_evento', attributes: ['id', 'nome'] }
        ],
        order: [['data_inicio', 'DESC']]
      });

      return eventos;
    } catch (error: any) {
      console.error("Erro ao buscar eventos da promotora:", error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  async findPromotoraByTelefone(telefone: string) {
    try {
      // Remove tudo que não for número (ex: +55 (62) 9... -> 55629...)
      const numeroLimpo = telefone.replace(/\D/g, '');

      const promotora = await Promotora.findOne({
        where: {
          // Busca usando LIKE para lidar com números que podem ou não ter o DDI/DDD formatado
          telefone: { [Op.like]: `%${numeroLimpo}%` }
        },
        include: [
          { model: Endereco, as: 'endereco' },
          {
            model: PerfilPromotora,
            as: 'perfis',
            through: { attributes: [] }
          }
        ]
      });

      return promotora;
    } catch (error: any) {
      console.error("Erro ao buscar promotora por telefone:", error);
      return { error: true, message: error.message || "Erro ao buscar promotora." };
    }
  }

  /**
   * Atualiza dados da promotora, endereço, experiências e perfis.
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

      const { endereco, experiencias, perfis, ...dadosPromotora } = data;

      // 1. Atualiza endereço
      if (endereco) {
        await Endereco.update(endereco, { where: { id: promotora.endereco_id }, transaction: t });
      }

      // 2. Atualiza dados básicos (Inclui situacao se vier no payload)
      await promotora.update(dadosPromotora, { transaction: t });

      // 3. Sincroniza experiências (Remove antigas e cria novas)
      if (experiencias) {
        await PromotoraExperiencia.destroy({ where: { promotora_id: id }, transaction: t });
        if (experiencias.length > 0) {
          const experienciasParaAssociar = experiencias.map(exp => ({
            promotora_id: id,
            experiencia_id: exp.experiencia_id,
            tempo_em_meses: exp.tempo_em_meses,
          }));
          await PromotoraExperiencia.bulkCreate(experienciasParaAssociar, { transaction: t });
        }
      }

      // 4. Sincroniza Perfis (Novo)
      if (perfis) {
        // Remove associações antigas
        await PromotoraPerfil.destroy({ where: { promotora_id: id }, transaction: t });

        // Cria novas associações se houver IDs
        if (perfis) {
          // Remove associações antigas
          await PromotoraPerfil.destroy({ where: { promotora_id: id }, transaction: t });

          // Cria novas associações se houver IDs
          if (perfis.length > 0) {
            const perfisParaAssociar = perfis.map((perfil: number | PerfilPromotoraInterface) => {
              const perfilId = typeof perfil === 'object' && perfil !== null && 'id' in perfil
                ? perfil.id
                : perfil as number;

              return {
                promotora_id: id,
                perfil_id: perfilId
              };
            });
            await PromotoraPerfil.bulkCreate(perfisParaAssociar, { transaction: t });
          }
        }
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
   * Deleta uma promotora e limpa TODOS os arquivos (Perfil + Galeria) do S3.
   */
  async deletePromotora(id: number) {
    const t = await sequelize.transaction();
    try {
      // Busca promotora incluindo as fotos da galeria para poder deletar do S3
      const promotora = await Promotora.findByPk(id, {
        include: [{ model: PromotoraFoto, as: 'fotos_galeria' }]
      });

      if (!promotora) throw new Error('Promotora não encontrada.');

      const enderecoId = promotora.endereco_id;

      // Coleta URLs para deleção posterior
      const urlsParaDeletar: string[] = [];
      if (promotora.foto_url) urlsParaDeletar.push(promotora.foto_url);

      if (promotora.fotos_galeria && promotora.fotos_galeria.length > 0) {
        promotora.fotos_galeria.forEach(foto => urlsParaDeletar.push(foto.url));
      }

      // Deleta do Banco (Cascade deve cuidar das fotos_galeria e promotora_experiencia se configurado no DB,
      // mas aqui garantimos a deleção do objeto principal)
      await promotora.destroy({ transaction: t });
      await Endereco.destroy({ where: { id: enderecoId }, transaction: t });

      await t.commit();

      // LIMPEZA DO S3 (Executada após o commit para garantir que não deletamos arquivos se o DB falhar)
      if (urlsParaDeletar.length > 0) {
        const deletePromises = urlsParaDeletar.map(async (url) => {
          const s3Key = extractS3KeyFromUrl(url);
          if (s3Key) {
            try {
              return await s3.deleteObject({ Bucket: process.env.AWS_BUCKET_NAME!, Key: s3Key }).promise();
            } catch (e) {
              console.error(`Erro ao deletar arquivo S3 ${s3Key}:`, e);
            }
          }
        });
        await Promise.all(deletePromises);
      }

      return { message: "Promotora e todos os dados associados deletados com sucesso." };
    } catch (error: any) {
      await t.rollback();
      console.error(`Erro ao deletar promotora com ID ${id}:`, error);
      return { error: true, message: error.message || "Erro desconhecido." };
    }
  }

  async loginPromotora(identificador: string, senhaNaoCriptografada: string) {
    try {

      const identificadorNumerico = identificador.replace(/\D/g, '');

      const promotora = await Promotora.findOne({
        where: {
          [Op.or]: [
            { username: identificador },
            { cpf: identificadorNumerico }
          ]
        }
      });
      if (!promotora) {
        return { error: true, message: 'Credenciais inválidas.' };
      }

      const senhaValida = await bcrypt.compare(senhaNaoCriptografada, promotora.senha);
      if (!senhaValida) {
        return { error: true, message: 'Credenciais inválidas.' };
      }

      const payload = {
        id: promotora.id,
        nome: promotora.nome,
        tipo: 'promotora' as const
      };

      const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '8h' });

      const { senha, ...promotoraSemSenha } = promotora.get({ plain: true });
      return { promotora: promotoraSemSenha, token };

    } catch (error: any) {
      console.error("Erro no login da promotora:", error);
      return { error: true, message: error.message };
    }
  }

  /**
   * Lista TODAS as diárias de trabalho dentro de um período, 
   * trazendo todos os detalhes da diária + Evento, Cliente e Uniforme.
   */
  async findDiariasPromotoraPorPeriodo(promotoraId: number, dataInicio: string, dataFim: string) {
    try {
      if (!dataInicio || !dataFim) {
        return { error: true, message: 'As datas de início e fim são obrigatórias.' };
      }

      const diarias = await DiaTrabalhoPromotora.findAll({
        where: {
          data_trabalho: {
            [Op.between]: [dataInicio, dataFim]
          }
        },
        // REMOVIDO: attributes: [...] -> Agora retorna TUDO (id, horarios, cache, intervalos, etc)
        include: [
          {
            model: EventoPromotora,
            as: 'alocacao',
            required: true,
            where: {
              promotora_id: promotoraId
            },
            attributes: ['id', 'status_alocacao'],
            include: [
              {
                model: Uniforme,
                as: 'uniforme',
              },
              {
                model: Evento,
                as: 'evento',
                attributes: ['id', 'codigo', 'link_localizacao', 'local_evento', 'cidade_evento', 'uf_evento'],
                include: [
                  {
                    model: Cliente,
                    as: 'cliente',
                    attributes: ['id', 'nome_fantasia', 'razao_social']
                  },
                  {
                    model: TipoEvento,
                    as: 'tipo_evento',
                    attributes: ['id', 'nome']
                  }
                ]
              }
            ]
          },
          {
            model: AjusteDiaria,
            as: 'ajustes', // Conforme definido no index.ts
            required: false
          },
          {
            model: RespostaFormulario,
            as: 'respostas_formulario',
            required: false,
            include: [{ model: CampoFormulario, as: 'campo', attributes: ['id', 'label', 'tipo_campo'] }]
          },
        ],
        order: [
          ['data_trabalho', 'ASC'],
          ['horario_inicio_previsto', 'ASC']
        ]
      });

      return diarias;

    } catch (error: any) {
      console.error(`Erro ao buscar diárias da promotora ${promotoraId}:`, error);
      return { error: true, message: error.message || "Erro ao buscar diárias." };
    }
  }

  /**
   * Busca os detalhes completos de uma diária específica.
   * Valida se a diária pertence à promotora que está solicitando.
   */
  async findDiariaById(diariaId: number, promotoraId: number) {
    try {
      const diaria = await DiaTrabalhoPromotora.findByPk(diariaId, {
        include: [
          {
            model: EventoPromotora,
            as: 'alocacao',
            required: true,
            include: [
              {
                model: Evento,
                as: 'evento',
                attributes: ['id', 'codigo', 'local_evento', 'link_localizacao'],
                include: [
                  {
                    model: Cliente,
                    as: 'cliente',
                    attributes: ['id', 'nome_fantasia', 'razao_social']
                  },
                  {
                    model: TipoEvento,
                    as: 'tipo_evento',
                    attributes: ['id', 'nome']
                  }
                ]
              },
              {
                model: Uniforme,
                as: 'uniforme',
                attributes: ['id', 'nome', 'foto_url', 'parte_superior', 'parte_inferior', 'calcados']
              }
            ]
          },
          {
            model: AjusteDiaria,
            as: 'ajustes', // Conforme definido no index.ts
            required: false
          },
          {
            model: RespostaFormulario,
            as: 'respostas_formulario',
            required: false,
            include: [{ model: CampoFormulario, as: 'campo', attributes: ['id', 'label', 'tipo_campo'] }]
          },
        ]
      });

      if (!diaria) {
        return { error: true, message: 'Diária não encontrada.' };
      }

      // SEGURANÇA: Verificar se a diária pertence à promotora logada
      // Precisamos fazer um cast para any ou usar a interface correta pois o TS pode não inferir o include profundo
      const alocacao = (diaria as any).alocacao;
      if (alocacao.promotora_id !== promotoraId) {
        return { error: true, message: 'Você não tem permissão para acessar esta diária.', status: 403 };
      }

      return diaria;

    } catch (error: any) {
      console.error(`Erro ao buscar diária ${diariaId}:`, error);
      return { error: true, message: error.message || "Erro ao buscar detalhes da diária." };
    }
  }

  /**
   * Busca todas as fotos de um evento específico,
   * desde que a promotora esteja alocada nele.
   */
  async findFotosEvento(eventoId: number, promotoraId: number) {
    try {
      // 1. Verificação de Segurança: A promotora está alocada neste evento?
      const alocacao = await EventoPromotora.findOne({
        where: {
          evento_id: eventoId,
          promotora_id: promotoraId
        }
      });

      if (!alocacao) {
        return { error: true, message: 'Você não tem permissão para visualizar fotos deste evento.', status: 403 };
      }

      // 2. Busca as fotos do evento
      const fotos = await EventoFoto.findAll({
        where: { evento_id: eventoId },
        order: [['data_upload', 'DESC']], // Fotos mais recentes primeiro
        attributes: ['id', 'url_foto', 'data_upload', 'promotora_id_upload']
      });

      return fotos;

    } catch (error: any) {
      console.error(`Erro ao buscar fotos do evento ${eventoId} para promotora ${promotoraId}:`, error);
      return { error: true, message: error.message || "Erro ao buscar fotos." };
    }
  }

  // ==========================================
  // GESTÃO DE FOTO DE PERFIL (ÚNICA)
  // ==========================================

  async uploadFotoPromotora(promotora_id: number, file: Express.Multer.File) {
    if (!file) {
      return { error: true, message: 'Nenhum arquivo enviado.', status: 400 };
    }

    const t = await sequelize.transaction();
    let promotora;
    let fotoUrlAntiga: string | null = null;
    let newFotoUrl: string;

    try {
      promotora = await Promotora.findByPk(promotora_id, { transaction: t, lock: true });
      if (!promotora) throw new Error('Promotora não encontrada.');

      fotoUrlAntiga = promotora.foto_url;

      const nomeUnico = `promotora-perfil/${promotora.id}/${Date.now()}-${file.originalname.replace(/\s/g, '_')}`;
      const params = {
        Bucket: process.env.AWS_BUCKET_NAME!,
        Key: nomeUnico,
        Body: file.buffer,
        ContentType: file.mimetype
      };

      const resultadoUpload = await s3.upload(params).promise();
      newFotoUrl = resultadoUpload.Location;

      await promotora.update({ foto_url: newFotoUrl }, { transaction: t });
      await t.commit();

    } catch (error: any) {
      await t.rollback();
      console.error(`Erro ao fazer upload da foto de perfil:`, error);
      return { error: true, message: error.message };
    }

    // Limpeza da foto antiga
    if (fotoUrlAntiga) {
      const s3Key = extractS3KeyFromUrl(fotoUrlAntiga);
      if (s3Key) {
        try {
          await s3.deleteObject({ Bucket: process.env.AWS_BUCKET_NAME!, Key: s3Key }).promise();
        } catch (s3Error) {
          console.error(`Erro ao deletar foto antiga do S3:`, s3Error);
        }
      }
    }

    return { promotora: promotora, newFotoUrl: newFotoUrl };
  }

  async deleteFotoPromotora(promotora_id: number) {
    const t = await sequelize.transaction();
    try {
      const promotora = await Promotora.findByPk(promotora_id, { transaction: t, lock: true });
      if (!promotora) throw new Error('Promotora não encontrada.');

      const fotoUrlAntiga = promotora.foto_url;
      if (!fotoUrlAntiga) {
        await t.rollback();
        return { message: "Promotora já não possui foto." };
      }

      await promotora.update({ foto_url: null }, { transaction: t });
      await t.commit();

      const s3Key = extractS3KeyFromUrl(fotoUrlAntiga);
      if (s3Key) {
        try { await s3.deleteObject({ Bucket: process.env.AWS_BUCKET_NAME!, Key: s3Key }).promise(); } catch (e) { }
      }

      return { promotora: promotora };
    } catch (error: any) {
      await t.rollback();
      return { error: true, message: error.message };
    }
  }

  // ==========================================
  // GESTÃO DE GALERIA DE FOTOS (MÚLTIPLAS)
  // ==========================================

  /**
   * Upload de múltiplas fotos para a galeria (Rosto ou Corpo).
   */
  async uploadGaleriaPromotora(promotora_id: number, files: Express.Multer.File[], tipo: TipoFotoEnum) {
    if (!files || files.length === 0) {
      return { error: true, message: 'Nenhum arquivo enviado.', status: 400 };
    }

    const t = await sequelize.transaction();

    // Array para rastrear URLs geradas caso precise de rollback manual no S3
    const urlsGeradas: string[] = [];

    try {
      const promotora = await Promotora.findByPk(promotora_id);
      if (!promotora) throw new Error('Promotora não encontrada.');

      // Processa uploads em paralelo para performance
      const promisesUpload = files.map(async (file) => {
        // Caminho ex: promotora-galeria/10/rosto/1723123123-foto1.jpg
        const nomeUnico = `promotora-galeria/${promotora.id}/${tipo.toLowerCase()}/${Date.now()}-${file.originalname.replace(/\s/g, '_')}`;

        const params = {
          Bucket: process.env.AWS_BUCKET_NAME!,
          Key: nomeUnico,
          Body: file.buffer,
          ContentType: file.mimetype
        };

        // 1. Upload S3
        const resultadoUpload = await s3.upload(params).promise();
        const url = resultadoUpload.Location;
        urlsGeradas.push(url);

        // 2. Cria registro na tabela PromotoraFoto
        return PromotoraFoto.create({
          promotora_id: promotora.id,
          tipo: tipo,
          url: url
        }, { transaction: t });
      });

      await Promise.all(promisesUpload);

      await t.commit();

      // Retorna a galeria atualizada para este tipo
      const fotosAtualizadas = await PromotoraFoto.findAll({
        where: { promotora_id: promotora_id, tipo: tipo }
      });

      return { success: true, message: `Fotos de ${tipo} enviadas com sucesso.`, fotos: fotosAtualizadas };

    } catch (error: any) {
      await t.rollback();
      console.error(`Erro no upload da galeria para promotora ${promotora_id}:`, error);

      // Rollback manual do S3: Se o banco falhou, deletamos o que subiu pro S3
      if (urlsGeradas.length > 0) {
        console.log("Realizando rollback de arquivos no S3...");
        const deletePromises = urlsGeradas.map(url => {
          const s3Key = extractS3KeyFromUrl(url);
          if (s3Key) return s3.deleteObject({ Bucket: process.env.AWS_BUCKET_NAME!, Key: s3Key }).promise();
        });
        await Promise.allSettled(deletePromises);
      }

      return { error: true, message: error.message || "Erro desconhecido ao fazer upload da galeria." };
    }
  }

  /**
   * Remove uma foto específica da galeria.
   */
  async deleteFotoGaleria(foto_id: number, promotora_id: number) {
    const t = await sequelize.transaction();
    try {
      const foto = await PromotoraFoto.findOne({
        where: { id: foto_id, promotora_id: promotora_id }
      });

      if (!foto) throw new Error('Foto não encontrada ou não pertence a esta promotora.');

      const urlParaDeletar = foto.url;

      // 1. Remove do banco
      await foto.destroy({ transaction: t });
      await t.commit();

      // 2. Remove do S3
      const s3Key = extractS3KeyFromUrl(urlParaDeletar);
      if (s3Key) {
        try {
          await s3.deleteObject({ Bucket: process.env.AWS_BUCKET_NAME!, Key: s3Key }).promise();
        } catch (s3Err) {
          console.error('Erro ao deletar arquivo do S3 (registro de banco já removido):', s3Err);
        }
      }

      return { success: true, message: 'Foto removida com sucesso.' };

    } catch (error: any) {
      await t.rollback();
      return { error: true, message: error.message };
    }
  }

  /**
   * Download de UMA foto da Galeria (Rosto ou Corpo).
   */
  async downloadFotoGaleria(fotoId: number, res: Response) {
    try {
      const foto = await PromotoraFoto.findByPk(fotoId);
      if (!foto) {
        return res.status(404).json({ error: true, message: 'Foto não encontrada.' });
      }

      const s3Key = extractS3KeyFromUrl(foto.url);
      if (!s3Key) {
        console.error(`Chave S3 não pôde ser extraída da URL inválida ${fotoId}: ${foto.url}`);
        return res.status(500).json({ error: true, message: 'URL da foto inválida.' });
      }

      this.streamS3File(s3Key, res, `promotora-foto-${fotoId}`);

    } catch (error: any) {
      console.error(`Erro ao baixar foto galeria ${fotoId}:`, error);
      if (!res.headersSent) { res.status(500).json({ error: true, message: error.message || "Erro desconhecido." }); }
    }
  }

  /**
   * Download da Foto de PERFIL atual.
   */
  async downloadFotoPerfil(promotoraId: number, res: Response) {
    try {
      const promotora = await Promotora.findByPk(promotoraId);
      if (!promotora || !promotora.foto_url) {
        return res.status(404).json({ error: true, message: 'Promotora não possui foto de perfil.' });
      }

      const s3Key = extractS3KeyFromUrl(promotora.foto_url);
      if (!s3Key) {
        return res.status(500).json({ error: true, message: 'URL da foto de perfil inválida.' });
      }

      const nomeArquivo = `perfil-${promotora.nome.replace(/\s+/g, '_')}`;
      this.streamS3File(s3Key, res, nomeArquivo);

    } catch (error: any) {
      console.error(`Erro ao baixar foto perfil promotora ${promotoraId}:`, error);
      if (!res.headersSent) { res.status(500).json({ error: true, message: error.message || "Erro desconhecido." }); }
    }
  }

  /**
   * Download de MÚLTIPLAS fotos da galeria em ZIP.
   * Pode filtrar por 'tipo' (ROSTO, CORPO) ou baixar tudo se tipo for null.
   */
  async downloadFotosGaleriaZip(promotoraId: number, tipo: TipoFotoEnum | null, res: Response) {
    try {
      const whereClause: any = { promotora_id: promotoraId };
      if (tipo) {
        whereClause.tipo = tipo;
      }

      const fotos = await PromotoraFoto.findAll({ where: whereClause });
      const promotora = await Promotora.findByPk(promotoraId, { attributes: ['nome'] });

      if (fotos.length === 0) {
        return res.status(404).json({ error: true, message: 'Nenhuma foto encontrada para os critérios selecionados.' });
      }

      const nomePromotora = promotora?.nome.replace(/[^a-zA-Z0-9]/g, '_') || `id${promotoraId}`;
      const sulfixo = tipo ? `-${tipo.toLowerCase()}` : '-galeria-completa';
      const archiveName = `${nomePromotora}${sulfixo}-${Date.now()}.zip`;

      // Prepara objeto padronizado para o zipper
      const arquivosParaZip = fotos.map(f => ({
        id: f.id,
        url: f.url,
        prefixoNome: f.tipo // Usa o tipo (ROSTO/CORPO) como prefixo no nome do arquivo dentro do zip
      }));

      await this.streamArquivosComoZip(arquivosParaZip, archiveName, res);

    } catch (error: any) {
      console.error(`Erro ao gerar ZIP promotora ${promotoraId}:`, error);
      if (!res.headersSent) { res.status(500).json({ error: true, message: error.message || "Erro desconhecido." }); }
    }
  }

  // ==========================================
  // MÉTODOS PRIVADOS AUXILIARES (HELPERS)
  // ==========================================

  /**
   * Helper para fazer stream de um único arquivo S3 para o Response
   */
  private streamS3File(s3Key: string, res: Response, defaultName: string) {
    const originalFilename = s3Key.split('/').pop() || defaultName;
    const params = { Bucket: process.env.AWS_BUCKET_NAME!, Key: s3Key };

    res.setHeader('Content-Disposition', `attachment; filename="${originalFilename}"`);

    // Define Content-Type básico baseado na extensão
    const ext = path.extname(originalFilename).toLowerCase();
    let contentType = 'application/octet-stream';
    if (['.jpg', '.jpeg'].includes(ext)) contentType = 'image/jpeg';
    else if (ext === '.png') contentType = 'image/png';
    else if (ext === '.webp') contentType = 'image/webp';

    res.setHeader('Content-Type', contentType);

    const s3Stream = s3.getObject(params).createReadStream();
    s3Stream.on('error', (err) => {
      console.error(`Erro S3 Stream (${s3Key}):`, err);
      if (!res.headersSent) res.status(500).json({ error: true, message: 'Erro ao obter arquivo do S3.' });
    });
    s3Stream.pipe(res);
  }

  /**
   * Helper genérico para criar ZIP a partir de lista de URLs S3
   */
  private async streamArquivosComoZip(
    arquivos: { id: number, url: string, prefixoNome?: string }[],
    archiveName: string,
    res: Response
  ): Promise<void> {

    const archive = archiver('zip', { zlib: { level: 9 } });

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${archiveName}"`);

    archive.on('error', (err) => {
      console.error("Erro no Archiver:", err);
      if (!res.headersSent) res.status(500).json({ error: true, message: 'Erro ao gerar ZIP.' });
    });

    archive.pipe(res);

    for (const arq of arquivos) {
      const s3Key = extractS3KeyFromUrl(arq.url);
      if (s3Key) {
        try {
          const originalFilename = s3Key.split('/').pop() || `foto-${arq.id}`;
          // Ex: ROSTO_123-foto.jpg
          const zipFilename = arq.prefixoNome
            ? `${arq.prefixoNome}_${arq.id}-${originalFilename}`
            : `${arq.id}-${originalFilename}`;

          const s3Stream = s3.getObject({ Bucket: process.env.AWS_BUCKET_NAME!, Key: s3Key }).createReadStream();

          archive.append(s3Stream, { name: zipFilename });

          s3Stream.on('error', (err) => {
            console.error(`Erro stream S3 no ZIP (${s3Key}):`, err);
          });
        } catch (streamError) {
          console.error(`Erro ao preparar stream para ${s3Key}:`, streamError);
        }
      } else {
        console.warn(`URL inválida no ZIP (ID ${arq.id}): ${arq.url}`);
      }
    }

    await archive.finalize();
  }
}

export default new PromotoraController();