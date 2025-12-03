import { Router } from 'express';
import CategoriaFinanceiraController from '../controller/Financeiro/CategoriaFinanceiraController';
import { authenticateToken } from '../middlewares/authMiddleware';
import { validate } from '../middlewares/validationMiddleware';
import { createCategoriaFinanceiraSchema, updateCategoriaFinanceiraSchema } from '../schemas/CategoriaFinanceiraSchema';
// Importe o middleware 'can' se quiser restringir acesso (ex: só financeiro pode criar)
// import { can } from '../middlewares/authorization';

const categoriaFinanceiraRoutes = Router();

// Listar
categoriaFinanceiraRoutes.get(
  '/categorias-financeiras',
  authenticateToken,
  CategoriaFinanceiraController.findAll
);

// Obter uma
categoriaFinanceiraRoutes.get(
  '/categorias-financeiras/:id',
  authenticateToken,
  CategoriaFinanceiraController.findById
);

// Criar
categoriaFinanceiraRoutes.post(
  '/categorias-financeiras',
  authenticateToken,
  validate(createCategoriaFinanceiraSchema), 
  CategoriaFinanceiraController.create
);

// Atualizar
categoriaFinanceiraRoutes.put(
  '/categorias-financeiras/:id',
  authenticateToken,
  // can('financeiro:editar'),
  validate(updateCategoriaFinanceiraSchema),
  CategoriaFinanceiraController.update
);

// Deletar
categoriaFinanceiraRoutes.delete(
  '/categorias-financeiras/:id',
  authenticateToken,
  // can('financeiro:deletar'),
  CategoriaFinanceiraController.delete
);

export default categoriaFinanceiraRoutes;