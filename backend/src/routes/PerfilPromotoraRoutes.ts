import { Router } from 'express';
import PerfilPromotoraController from '../controller/Promotora/PerfilPromotoraController';
import { authenticateToken } from '../middlewares/authMiddleware';
import { can } from '../middlewares/authorization';
import { validate } from '../middlewares/validationMiddleware';
import { 
  createPerfilPromotoraSchema, 
  updatePerfilPromotoraSchema, 
  perfilPromotoraIdSchema 
} from '../schemas/PerfilPromotoraSchema';

const perfilPromotoraRoutes = Router();

// Listar todos os perfis
perfilPromotoraRoutes.get(
  '/promotoras/perfis',
  authenticateToken,
  //can('perfil_promotora:listar'), // Ou use uma permissão genérica como 'promotora:listar'
  async (req, res) => {
    const resultado = await PerfilPromotoraController.findAllPerfis();
    if (resultado && 'error' in resultado) return res.status(500).json(resultado);
    return res.status(200).json(resultado);
  }
);

// Buscar um perfil por ID
perfilPromotoraRoutes.get(
  '/promotoras/perfis/:id',
  authenticateToken,
  //can('perfil_promotora:visualizar'),
  validate(perfilPromotoraIdSchema),
  async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const resultado = await PerfilPromotoraController.findPerfilById(id);
    
    if (resultado && 'error' in resultado) {
      const status = resultado.status || 500;
      return res.status(status).json(resultado);
    }
    return res.status(200).json(resultado);
  }
);

// Criar novo perfil
perfilPromotoraRoutes.post(
  '/promotoras/perfis',
  authenticateToken,
  //can('perfil_promotora:criar'),
  validate(createPerfilPromotoraSchema),
  async (req, res) => {
    const resultado = await PerfilPromotoraController.createPerfil(req.body);
    if (resultado && 'error' in resultado) return res.status(400).json(resultado);
    return res.status(201).json(resultado);
  }
);

// Atualizar perfil existente
perfilPromotoraRoutes.put(
  '/promotoras/perfis/:id',
  authenticateToken,
  //can('perfil_promotora:editar'),
  validate(updatePerfilPromotoraSchema),
  async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const resultado = await PerfilPromotoraController.updatePerfil(id, req.body);
    
    if (resultado && 'error' in resultado) return res.status(400).json(resultado);
    return res.status(200).json(resultado);
  }
);

// Deletar perfil
perfilPromotoraRoutes.delete(
  '/promotoras/perfis/:id',
  authenticateToken,
  //can('perfil_promotora:deletar'),
  validate(perfilPromotoraIdSchema),
  async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const resultado = await PerfilPromotoraController.deletePerfil(id);
    
    if (resultado && 'error' in resultado) return res.status(404).json(resultado);
    return res.status(200).json(resultado);
  }
);

export default perfilPromotoraRoutes;