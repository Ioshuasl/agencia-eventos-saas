import { Router, Request, Response } from 'express';
import TipoEventoController from '../controller/Evento/TipoEventoController'; // Assumindo que o controller existe
import { authenticateToken } from '../middlewares/authMiddleware';
import { can } from '../middlewares/authorization';
import { validate } from '../middlewares/validationMiddleware';
import {
  createTipoEventoSchema,
  updateTipoEventoSchema,
  idParamSchema,
  findAllTipoEventoSchema
} from '../schemas/TipoEventoSchema'; // Importando os schemas Zod

const tipoEventoRoutes = Router();

/**
 * POST /api/tipos-evento
 * Cria um novo Tipo de Evento.
 */
tipoEventoRoutes.post(
  '/tipos-evento',
  authenticateToken,
  validate(createTipoEventoSchema),
  async (req: Request, res: Response) => {
    const resultado = await TipoEventoController.create(req.body);
    
    // Tratamento de erro (baseado no EventoRoutes.ts)
    if (resultado && 'error' in resultado && resultado.message.includes('Já existe')) {
      return res.status(409).json(resultado); // 409 Conflict (nome duplicado)
    }
    if (resultado && 'error' in resultado) {
      return res.status(400).json(resultado);
    }
    return res.status(201).json(resultado);
  }
);

/**
 * GET /api/tipos-evento
 * Lista todos os Tipos de Evento (ativos por padrão).
 */
tipoEventoRoutes.get(
  '/tipos-evento',
  authenticateToken,
  validate(findAllTipoEventoSchema),
  async (req: Request, res: Response) => {
    try {
        const { incluirInativos } = req.query as any;

        const resultado = await TipoEventoController.findAll(incluirInativos);

        if (resultado && 'error' in resultado) return res.status(500).json(resultado);
        return res.status(200).json(resultado);
    } catch (e) {
        console.error("❌ [DEBUG ROTA GET] Erro fatal na rota:", e);
        return res.status(500).json({ message: "Erro interno debug" });
    }
  }
);

/**
 * GET /api/tipos-evento/:id
 * Busca um Tipo de Evento específico pelo ID.
 */
tipoEventoRoutes.get(
  '/tipos-evento/:id',
  authenticateToken,
  validate(idParamSchema),
  async (req: Request, res: Response) => {
    const id = parseInt(req.params.id, 10);
    const resultado = await TipoEventoController.findById(id);

    if (resultado && 'error' in resultado) return res.status(404).json(resultado);
    if (!resultado) return res.status(404).json({ message: 'Tipo de Evento não encontrado' });
    
    return res.status(200).json(resultado);
  }
);

/**
 * PUT /api/tipos-evento/:id
 * Atualiza um Tipo de Evento.
 */
tipoEventoRoutes.put(
  '/tipos-evento/:id',
  authenticateToken,
  validate(updateTipoEventoSchema),
  async (req: Request, res: Response) => {
    const id = parseInt(req.params.id, 10);
    const resultado = await TipoEventoController.update(id, req.body);
    
    if (resultado && 'error' in resultado && resultado.message.includes('não encontrado')) {
      return res.status(404).json(resultado);
    }
    if (resultado && 'error' in resultado && resultado.message.includes('Já existe')) {
      return res.status(409).json(resultado); // 409 Conflict
    }
    if (resultado && 'error' in resultado) {
      return res.status(400).json(resultado);
    }
    return res.status(200).json(resultado);
  }
);

/**
 * DELETE /api/tipos-evento/:id
 * Desativa (soft delete) um Tipo de Evento.
 */
tipoEventoRoutes.delete(
  '/tipos-evento/:id',
  authenticateToken,
  validate(idParamSchema),
  async (req: Request, res: Response) => {
    const id = parseInt(req.params.id, 10);
    // Usando o 'softDelete' que definimos no controller
    const resultado = await TipoEventoController.softDelete(id); 
    
    if (resultado && 'error' in resultado) return res.status(404).json(resultado);
    return res.status(200).json(resultado);
  }
);

/**
 * DELETE /api/tipos-evento/:id/permanent
 * Deleta (permanentemente) um Tipo de Evento.
 */
tipoEventoRoutes.delete(
  '/tipos-evento/:id/permanent', // <-- Nova rota
  authenticateToken,
  validate(idParamSchema),
  async (req: Request, res: Response) => {
    const id = parseInt(req.params.id, 10);
    
    // Chamando o novo método do controller
    const resultado = await TipoEventoController.permanentDelete(id); 
    
    // Tratamento de erro específico para conflito (FK)
    if (resultado && 'error' in resultado && resultado.message.includes('vinculado')) {
      return res.status(409).json(resultado); // 409 Conflict
    }
    if (resultado && 'error' in resultado && resultado.message.includes('não encontrado')) {
      return res.status(404).json(resultado);
    }
    if (resultado && 'error' in resultado) {
      return res.status(400).json(resultado);
    }
    
    return res.status(200).json(resultado);
  }
);

export default tipoEventoRoutes;