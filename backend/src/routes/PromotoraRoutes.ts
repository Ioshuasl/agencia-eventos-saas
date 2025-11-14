import { Router } from 'express';
import PromotoraController from '../controller/Promotora/PromotoraController';
import { authenticateToken, authorizePromotora, RequestWithUser } from '../middlewares/authMiddleware';
import { can } from '../middlewares/authorization';
import { validate } from '../middlewares/validationMiddleware';
import { createPromotoraSchema, updatePromotoraSchema, loginPromotoraSchema } from '../schemas/PromotoraSchema';

const promotoraRoutes = Router();

promotoraRoutes.post(
  '/promotoras/cadastrar',
  validate(createPromotoraSchema),
  async (req, res) => {
    const resultado = await PromotoraController.createPromotora(req.body);
    if (resultado && 'error' in resultado) return res.status(400).json(resultado);
    return res.status(201).json(resultado);
  }
);

promotoraRoutes.post(
  '/promotoras',
  authenticateToken,
  can('promotora:criar'),
  validate(createPromotoraSchema),
  async (req, res) => {
    const resultado = await PromotoraController.createPromotora(req.body);
    if (resultado && 'error' in resultado) return res.status(400).json(resultado);
    return res.status(201).json(resultado);
  }
);

promotoraRoutes.get(
  '/promotoras',
  authenticateToken,
  can('promotora:listar'),
  async (req, res) => {
    const resultado = await PromotoraController.findAllPromotoras();
    if (resultado && 'error' in resultado) return res.status(500).json(resultado);
    return res.status(200).json(resultado);
  }
);

// Rota para listar promotoras (apenas ID e nome)
promotoraRoutes.get(
  '/promotoras/list',
  authenticateToken,
  async (req, res) => {
    const resultado = await PromotoraController.findAllPromotorasList();
    if (resultado && 'error' in resultado) return res.status(500).json(resultado);
    return res.status(200).json(resultado);
  }
);

promotoraRoutes.get(
  '/promotoras/:id',
  authenticateToken,
  can('promotora:visualizar'),
  async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const resultado = await PromotoraController.findPromotoraById(id);
    if (resultado && 'error' in resultado) return res.status(500).json(resultado);
    if (!resultado) return res.status(404).json({ message: 'Promotora não encontrada' });
    return res.status(200).json(resultado);
  }
);

promotoraRoutes.get(
  '/promotora/meus-eventos', // MUDANÇA 1: Rota alterada (não aceita mais ID)
  authenticateToken,         // MUDANÇA 2: Primeiro autentica o token
  authorizePromotora,        // MUDANÇA 3: Depois autoriza (garante que é promotora)
  async (req: RequestWithUser, res) => { // MUDANÇA 4: Tipa a requisição
    
    // MUDANÇA 5: O ID vem do token, não da URL. É seguro.
    const id = req.user!.id; // Usamos '!' pois os middlewares garantem que req.user existe e é uma promotora
    
    const resultado = await PromotoraController.findEventosPromotora(id);
    if (resultado && 'error' in resultado) return res.status(500).json(resultado);
    if (!resultado) return res.status(404).json({ message: 'Eventos da Promotora não encontrada' });
    return res.status(200).json(resultado);
  }
);

promotoraRoutes.put(
  '/promotoras/:id',
  authenticateToken,
  can('promotora:editar'),
  validate(updatePromotoraSchema),
  async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const resultado = await PromotoraController.updatePromotora(id, req.body);
    if (resultado && 'error' in resultado) return res.status(404).json(resultado);
    return res.status(200).json(resultado);
  }
);

promotoraRoutes.delete(
  '/promotoras/:id',
  authenticateToken,
  can('promotora:deletar'),
  async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const resultado = await PromotoraController.deletePromotora(id);
    if (resultado && 'error' in resultado) return res.status(404).json(resultado);
    return res.status(200).json(resultado);
  }
);

promotoraRoutes.post(
  '/promotoras/login',
  validate(loginPromotoraSchema),
  async (req, res) => {
    const { username, senha } = req.body;
    const resultado = await PromotoraController.loginPromotora(username, senha);
    
    if (resultado && 'error' in resultado) {
      return res.status(401).json(resultado); // Unauthorized
    }
    return res.status(200).json(resultado);
  }
);

export default promotoraRoutes;