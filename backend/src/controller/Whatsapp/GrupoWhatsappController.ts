import { Request, Response } from 'express';
import { Op } from 'sequelize';
import GrupoWhatsapp from '../../models/Whatsapp/GrupoWhatsappModels';
import { EvolutionService } from '../../services/EvolutionService';

// Instancia o serviço da Evolution
const evolutionService = new EvolutionService();

export class GrupoWhatsappController {
  
  /**
   * Lista todos os grupos com paginação e filtro de busca.
   * Query params: ?page=1&limit=50&search=Financeiro
   */
  async index(req: Request, res: Response) {
    try {
      const { page = 1, limit = 50, search = '' } = req.query;
      
      const offset = (Number(page) - 1) * Number(limit);
      const where: any = {};

      if (search) {
        where.nome = { [Op.iLike]: `%${search}%` };
      }

      const { count, rows } = await GrupoWhatsapp.findAndCountAll({
        where,
        order: [['nome', 'ASC']],
        limit: Number(limit),
        offset: Number(offset)
      });

      return res.json({
        data: rows,
        total: count,
        page: Number(page),
        totalPages: Math.ceil(count / Number(limit))
      });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ error: 'Erro ao listar grupos.' });
    }
  }

  /**
   * [GET] /grupos-whatsapp/remote/:instanceName
   * Apenas LISTA os grupos da API Evolution (não salva no banco).
   * Usado para popular o modal de importação.
   */
  async listarRemotos(req: Request, res: Response) {
    const { instanceName } = req.params;
    if (!instanceName) return res.status(400).json({ error: 'Instância obrigatória.' });

    try {
      console.log(`📡 Buscando grupos remotos de: ${instanceName}`);
      const gruposApi = await evolutionService.fetchAllGroups(instanceName, false);

      if (!Array.isArray(gruposApi)) {
        return res.status(400).json({ error: 'Retorno inválido da API.' });
      }

      // Filtra apenas o essencial para o frontend não ficar pesado
      const listaSimples = gruposApi
        .filter((g: any) => g.id && g.id.includes('@g.us'))
        .map((g: any) => ({
          jid: g.id,
          subject: g.subject || 'Sem Nome',
          desc: g.desc || '',
          owner: g.owner
        }));

      return res.json(listaSimples);
    } catch (error: any) {
      console.error(error);
      return res.status(500).json({ error: 'Erro ao buscar grupos remotos.' });
    }
  }

  /**
   * [POST] /grupos-whatsapp/import
   * Recebe um array de grupos selecionados pelo usuário e salva no banco.
   * Body: { grupos: [{ jid: '...', nome: '...' }, ...] }
   */
  async importarSelecionados(req: Request, res: Response) {
    const { grupos } = req.body;

    if (!grupos || !Array.isArray(grupos) || grupos.length === 0) {
      return res.status(400).json({ error: 'Nenhum grupo enviado para importação.' });
    }

    try {
      console.log(`💾 Importando ${grupos.length} grupos selecionados...`);

      // Verifica duplicatas antes de inserir
      const jids = grupos.map(g => g.jid);
      const existentes = await GrupoWhatsapp.findAll({
        where: { jid: { [Op.in]: jids } },
        attributes: ['jid']
      });
      const setExistentes = new Set(existentes.map(e => e.jid));

      const novos = grupos
        .filter(g => !setExistentes.has(g.jid))
        .map(g => ({
          nome: g.nome || g.subject, // Ajusta chave conforme enviado pelo front
          jid: g.jid,
          instancia_id: null,
          tipos_notificacao: [],
          ativo: true
        }));

      if (novos.length > 0) {
        await GrupoWhatsapp.bulkCreate(novos);
      }

      return res.json({
        message: 'Importação concluída.',
        total_recebido: grupos.length,
        novos_inseridos: novos.length
      });

    } catch (error: any) {
      console.error(error);
      return res.status(500).json({ error: 'Erro ao importar grupos.' });
    }
  }

  /**
   * Busca um grupo específico pelo ID (do banco).
   */
  async show(req: Request, res: Response) {
    const { id } = req.params;
    try {
      const grupo = await GrupoWhatsapp.findByPk(id);
      if (!grupo) {
        return res.status(404).json({ error: 'Grupo não encontrado.' });
      }
      return res.json(grupo);
    } catch (error) {
      return res.status(500).json({ error: 'Erro ao buscar grupo.' });
    }
  }

  /**
   * Criação manual de grupo (Apenas no banco de dados local).
   * Útil para registrar um JID que você já tem em mãos sem criar grupo novo no Zap.
   */
  async store(req: Request, res: Response) {
    try {
      const { nome, jid, instancia_id, tipos_notificacao } = req.body;

      const existe = await GrupoWhatsapp.findOne({ where: { jid } });
      if (existe) {
        return res.status(400).json({ error: 'Já existe um grupo cadastrado com este JID.' });
      }

      const novoGrupo = await GrupoWhatsapp.create({
        nome,
        jid,
        instancia_id: instancia_id || null,
        tipos_notificacao: tipos_notificacao || [],
        ativo: true
      });

      return res.status(201).json(novoGrupo);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ error: 'Erro ao criar grupo.' });
    }
  }

  /**
   * Atualiza as configurações do grupo.
   * Principal uso: Definir quais notificações (tipos_notificacao) o grupo recebe.
   */
  async update(req: Request, res: Response) {
    const { id } = req.params;
    const { nome, tipos_notificacao, ativo, instancia_id } = req.body;

    try {
      const grupo = await GrupoWhatsapp.findByPk(id);
      if (!grupo) {
        return res.status(404).json({ error: 'Grupo não encontrado.' });
      }

      await grupo.update({
        nome,
        tipos_notificacao,
        ativo,
        instancia_id
      });

      return res.json(grupo);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ error: 'Erro ao atualizar grupo.' });
    }
  }

  /**
   * Remove o grupo do banco de dados local.
   * Nota: Isso NÃO apaga o grupo no WhatsApp, apenas remove do sistema Oppus.
   */
  async delete(req: Request, res: Response) {
    const { id } = req.params;
    try {
      const grupo = await GrupoWhatsapp.findByPk(id);
      if (!grupo) {
        return res.status(404).json({ error: 'Grupo não encontrado.' });
      }

      await grupo.destroy();
      return res.json({ message: 'Grupo removido com sucesso.' });
    } catch (error) {
      return res.status(500).json({ error: 'Erro ao deletar grupo.' });
    }
  }

  /**
   * ==============================================================
   * CRIAÇÃO AUTOMATIZADA (RECOMENDADO)
   * ==============================================================
   * 1. Cria o grupo no WhatsApp Real (via Evolution API).
   * 2. Recupera o JID gerado.
   * 3. Salva no Banco de Dados Local já configurado.
   */
  async createRemote(req: Request, res: Response) {
    const { nome, participantes, instancia_nome, tipos_notificacao } = req.body;

    // Validação básica
    if (!nome || !instancia_nome || !participantes || !Array.isArray(participantes)) {
      return res.status(400).json({ error: 'Campos obrigatórios: nome, instancia_nome, participantes (array).' });
    }

    try {
      console.log(`🔨 [GrupoController] Criando grupo "${nome}" via instância ${instancia_nome}...`);

      // Chama o serviço da Evolution para criar o grupo
      const responseApi = await evolutionService.createGroup(instancia_nome, {
        subject: nome,
        participants: participantes, // Array de telefones ['55629...', '55628...']
        description: `Grupo oficial do sistema Oppus: ${nome}`
      });

      // Tenta extrair o JID da resposta (a Evolution varia a resposta dependendo da versão/integração)
      const novoJid = responseApi.groupJid || responseApi.id || responseApi.gid;

      if (!novoJid) {
        throw new Error('Grupo criado no WhatsApp, mas a API não retornou o JID.');
      }

      console.log(`   ✅ Grupo criado no WhatsApp! JID: ${novoJid}`);

      // Salva no banco local
      const novoGrupoDb = await GrupoWhatsapp.create({
        nome: nome,
        jid: novoJid,
        instancia_id: null, // Deixamos null pois qualquer instância membro pode enviar mensagens
        tipos_notificacao: tipos_notificacao || [],
        ativo: true
      });

      return res.status(201).json({
        message: 'Grupo criado e vinculado com sucesso!',
        grupo: novoGrupoDb,
        whatsapp_data: responseApi
      });

    } catch (error: any) {
      console.error('Erro ao criar grupo remoto:', error);
      return res.status(500).json({ 
        error: 'Erro ao criar grupo no WhatsApp.',
        details: error.message || error.response?.data
      });
    }
  }

  /**
   * ==============================================================
   * SINCRONIZAÇÃO OTIMIZADA (IMPORTAR EXISTENTES)
   * ==============================================================
   * Importa grupos que já existem no WhatsApp.
   * - Usa Bulk Create para performance (milhares de grupos em segundos).
   * - Aceita filtro 'termo' para não importar lixo.
   */
  async sincronizarGrupos(req: Request, res: Response) {
    const { instanceName } = req.params;
    const { termo } = req.query; // Ex: ?termo=Financeiro

    if (!instanceName) {
      return res.status(400).json({ error: 'Nome da instância é obrigatório.' });
    }

    try {
      console.log(`🔄 [GrupoController] Sincronizando grupos de: ${instanceName} (Filtro: ${termo || 'TODOS'})...`);
      
      // 1. Baixa todos os grupos da API (operação mais lenta, depende da rede)
      const gruposApi = await evolutionService.fetchAllGroups(instanceName, false);
      
      if (!Array.isArray(gruposApi)) {
        return res.status(400).json({ error: 'Resposta inválida da Evolution API.' });
      }

      // 2. Filtra na memória (Rápido)
      // Remove contatos que não são grupos (@g.us) e aplica o filtro de nome se houver
      let gruposFiltrados = gruposApi.filter(g => g.id && g.id.includes('@g.us'));

      if (termo) {
        const termoLower = String(termo).toLowerCase();
        gruposFiltrados = gruposFiltrados.filter(g => 
          g.subject && g.subject.toLowerCase().includes(termoLower)
        );
      }

      console.log(`   📉 ${gruposApi.length} recebidos -> ${gruposFiltrados.length} selecionados.`);

      if (gruposFiltrados.length === 0) {
        return res.json({ message: 'Nenhum grupo encontrado com os critérios de busca.' });
      }

      // 3. Verifica quais JIDs desses filtrados nós JÁ temos no banco
      const jidsParaVerificar = gruposFiltrados.map(g => g.id);
      
      const gruposJaCadastrados = await GrupoWhatsapp.findAll({
        attributes: ['jid'],
        where: {
          jid: { [Op.in]: jidsParaVerificar }
        }
      });

      const setJidsExistentes = new Set(gruposJaCadastrados.map(g => g.jid));
      const novosParaCriar = [];

      // 4. Prepara a lista de novos grupos
      for (const gp of gruposFiltrados) {
        if (!setJidsExistentes.has(gp.id)) {
          novosParaCriar.push({
            nome: gp.subject || 'Grupo Sem Nome',
            jid: gp.id,
            instancia_id: null,
            tipos_notificacao: [], // Começa sem notificações ativas
            ativo: true
          });
        }
      }

      // 5. Inserção em Massa (Bulk Create)
      // Resolve o problema de performance de inserir 8000 linhas uma a uma
      if (novosParaCriar.length > 0) {
        console.log(`   💾 Salvando ${novosParaCriar.length} novos grupos...`);
        
        // Fatiamos em chunks de 1000 para segurança do banco
        const chunkSize = 1000;
        for (let i = 0; i < novosParaCriar.length; i += chunkSize) {
          await GrupoWhatsapp.bulkCreate(novosParaCriar.slice(i, i + chunkSize), { 
            ignoreDuplicates: true 
          });
        }
      }

      return res.json({
        message: 'Sincronização concluída.',
        resumo: {
          total_na_api: gruposApi.length,
          filtrados_por_termo: gruposFiltrados.length,
          novos_inseridos: novosParaCriar.length,
          ja_existiam: gruposFiltrados.length - novosParaCriar.length
        }
      });

    } catch (error: any) {
      console.error('Erro ao sincronizar grupos:', error);
      return res.status(500).json({ 
        error: 'Falha na sincronização.',
        details: error.message 
      });
    }
  }
}