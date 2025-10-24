import { Router } from 'express';
import PromotoraController from '../controller/PromotoraController';
import { authenticateToken } from '../middlewares/authMiddleware';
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