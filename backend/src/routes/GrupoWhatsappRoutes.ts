import { Router } from 'express';
import { GrupoWhatsappController } from '../controller/Whatsapp/GrupoWhatsappController';
// Ajuste o caminho do import conforme a estrutura da sua pasta


const grupoWhatsappRoutes = Router();
const controller = new GrupoWhatsappController();

// ==============================================================================
// ROTAS ESPECIAIS (Automação WhatsApp + Banco)
// ==============================================================================

/**
 * [POST] /create-remote
 * Cria um grupo novo no WhatsApp Real e já salva no banco.
 * Body: { "nome": "RH", "instancia_nome": "Principal", "participantes": ["5562...", "5562..."], "tipos_notificacao": [...] }
 */
grupoWhatsappRoutes.post('/grupos-whatsapp/create-remote', controller.createRemote.bind(controller));

// Rota para LISTAR grupos da Evolution (sem salvar)
grupoWhatsappRoutes.get('/grupos-whatsapp/remote/:instanceName', controller.listarRemotos.bind(controller));

// Rota para SALVAR os selecionados
grupoWhatsappRoutes.post('/grupos-whatsapp/import', controller.importarSelecionados.bind(controller));

/**
 * [POST] /sync/:instanceName
 * Importa grupos que já existem no WhatsApp para o banco de dados.
 * Params: instanceName (ex: "InstanciaVendas")
 * Query: ?termo=Equipe (Opcional, para filtrar nome do grupo)
 */
grupoWhatsappRoutes.post('/grupos-whatsapp/sync/:instanceName', controller.sincronizarGrupos.bind(controller));

// ==============================================================================
// ROTAS CRUD PADRÃO (Gestão Local)
// ==============================================================================

/**
 * [GET] /
 * Lista os grupos cadastrados no banco.
 * Query: ?page=1&limit=50&search=NomeDoGrupo
 */
grupoWhatsappRoutes.get('/grupos-whatsapp', controller.index.bind(controller));

/**
 * [GET] /:id
 * Busca detalhes de um grupo específico pelo ID do banco.
 */
grupoWhatsappRoutes.get('/grupos-whatsapp/:id', controller.show.bind(controller));

/**
 * [POST] /
 * Criação Manual (Apenas BD Local).
 * Use esta rota apenas se tiver um JID em mãos e não quiser criar o grupo no Zap.
 */
grupoWhatsappRoutes.post('/grupos-whatsapp', controller.store.bind(controller));

/**
 * [PUT] /:id
 * Atualiza configurações do grupo (Nome, Tipos de Notificação, Status Ativo).
 */
grupoWhatsappRoutes.put('/grupos-whatsapp/:id', controller.update.bind(controller));

/**
 * [DELETE] /:id
 * Remove o registro do banco de dados (NÃO apaga o grupo no WhatsApp).
 */
grupoWhatsappRoutes.delete('/grupos-whatsapp/:id', controller.delete.bind(controller));

export default grupoWhatsappRoutes;