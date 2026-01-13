import { Router } from 'express';
import EventoController from '../controller/Evento/EventoController';
import { authenticateToken, RequestWithUser } from '../middlewares/authMiddleware';
import { can } from '../middlewares/authorization';
import { validate } from '../middlewares/validationMiddleware';
import { createEventoSchema, updateEventoSchema } from '../schemas/EventoSchema';

const eventoRoutes = Router();

eventoRoutes.post(
  '/eventos',
  authenticateToken,
  can('evento:criar'),
  validate(createEventoSchema),
  async (req, res) => {
    const resultado = await EventoController.createEvento(req.body);
    if (resultado && 'error' in resultado) return res.status(400).json(resultado);
    return res.status(201).json(resultado);
  }
);

eventoRoutes.get(
  '/eventos',
  authenticateToken,
  can('evento:listar'),
  async (req, res) => {
    const resultado = await EventoController.findAllEventos(req.query);
    if (resultado && 'error' in resultado) return res.status(500).json(resultado);
    return res.status(200).json(resultado);
  }
);

eventoRoutes.get(
  '/orcamentos',
  authenticateToken,
  can('evento:listar'),
  async (req, res) => {
    const resultado = await EventoController.findAllOrcamentos(); 
    if (resultado && 'error' in resultado) return res.status(500).json(resultado);
    return res.status(200).json(resultado);
  }
);

// Rota para listar eventos (leve, para selects)
eventoRoutes.get(
  '/eventos/list',
  authenticateToken,
  async (req, res) => {
    const resultado = await EventoController.findAllEventosList();
    if (resultado && 'error' in resultado) return res.status(500).json(resultado);
    return res.status(200).json(resultado);
  }
);

eventoRoutes.get(
  '/eventos/:id',
  authenticateToken,
  async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const page = parseInt(req.query.page as string, 10) || 1; 
    const pageSize = parseInt(req.query.pageSize as string, 10) || 10;
    const resultado = await EventoController.findEventoById(id, page, pageSize); 

    if (resultado && 'error' in resultado) return res.status(500).json(resultado);
    if (!resultado || !resultado.evento) return res.status(404).json({ message: 'Evento não encontrado' }); 
    
    return res.status(200).json(resultado);
  }
);

eventoRoutes.put(
  '/eventos/:id',
  authenticateToken,
  can('evento:editar'),
  validate(updateEventoSchema),
  async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const resultado = await EventoController.updateEvento(id, req.body); 
    if (resultado && 'error' in resultado) return res.status(404).json(resultado);
    return res.status(200).json(resultado);
  }
);

eventoRoutes.put(
  '/eventos/:id/aprovar',
  authenticateToken,
  async (req: RequestWithUser, res) => {
    const id = parseInt(req.params.id, 10);
    
    // 1. EXTRAÇÃO DO ID DO USUÁRIO LOGADO (Necessário para registrar quem aprovou)
    const usuarioId = req.user?.id; 

    if (!usuarioId) {
        return res.status(401).json({ error: true, message: 'Usuário não autenticado ou ID de usuário não encontrado no token.' });
    }
    
    // 2. Chama o método do Controller
    const resultado = await EventoController.aprovarEvento(id, usuarioId); 

    // 3. Verifica o padrão de retorno do Controller e define o status HTTP
    if (resultado && 'error' in resultado) {
        // Usa 404 para "Não Encontrado" e 400 para erros de regra de negócio (padrão LancamentoFinanceiroRoutes.ts)
        const statusCode = resultado.message.includes('não encontrado') ? 404 : 400;
        return res.status(statusCode).json(resultado);
    }
    
    return res.status(200).json(resultado);
  }
);

eventoRoutes.put(
  '/eventos/:id/finalizar',
  authenticateToken,
  async (req: RequestWithUser, res) => {
    const id = parseInt(req.params.id, 10);
    const usuarioId = req.user?.id;

    if (!usuarioId) {
        return res.status(401).json({ error: true, message: 'Usuário não autenticado.' });
    }

    try {
        const resultado = await EventoController.finalizarEvento(id, usuarioId); 
        
        if (resultado && 'error' in resultado) {
            const statusCode = resultado.message.includes('não encontrado') ? 404 : 400;
            return res.status(statusCode).json(resultado);
        }
        
        return res.status(200).json(resultado);
    } catch (error: any) {
        console.error("Erro não capturado na rota de finalização:", error);
        return res.status(500).json({ error: true, message: 'Erro interno do servidor.' });
    }
  }
);

eventoRoutes.delete(
  '/eventos/:id',
  authenticateToken,
  can('evento:deletar'),
  async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const resultado = await EventoController.deleteEvento(id);
    if (resultado && 'error' in resultado) return res.status(404).json(resultado);
    return res.status(200).json(resultado);
  }
);

eventoRoutes.get(
  '/eventos/:id/orcamento/pdf',
  authenticateToken,
  // can('evento:visualizar'), // Opcional: Se quiser restringir permissão
  async (req, res) => {
    const id = parseInt(req.params.id, 10);
    // Nota: Passamos 'res' para o controller lidar com o stream do arquivo
    await EventoController.downloadOrcamentoPdf(id, res);
  }
);

eventoRoutes.get(
  '/eventos/:id/relatorio/pdf',
  authenticateToken,
  // can('evento:visualizar'), // Sugestão: Manter restrito, pois contém dados financeiros (Lucro)
  async (req, res) => {
    const id = parseInt(req.params.id, 10);
    // Passamos 'res' para o controller gerenciar o stream do PDF e os headers
    await EventoController.downloadRelatorioPdf(id, res);
  }
);


export default eventoRoutes;