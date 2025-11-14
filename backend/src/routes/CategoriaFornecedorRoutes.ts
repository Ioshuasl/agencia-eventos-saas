import { Router } from 'express';
import CategoriaFornecedorController from '../controller/Fornecedor/CategoriaFornecedorController';
import { authenticateToken } from '../middlewares/authMiddleware';
import { can } from '../middlewares/authorization';
import { validate } from '../middlewares/validationMiddleware';
import { 
  createCategoriaSchema, 
  updateCategoriaSchema, 
  categoriaParamsSchema // Usaremos este para GET/DELETE
} from '../schemas/CategoriaFornecedorSchema';

const categoriaFornecedorRoutes = Router();

/**
 * Rota para criar uma nova categoria de fornecedor.
 */
categoriaFornecedorRoutes.post(
  '/categorias-fornecedor',
  authenticateToken,
  can('categoria:criar'), // Ajuste a permissão conforme necessário
  validate(createCategoriaSchema),
  async (req, res) => {
    const resultado = await CategoriaFornecedorController.createCategoria(req.body);
    // 400 para erro de validação (ex: nome duplicado)
    if (resultado && 'error' in resultado) return res.status(400).json(resultado);
    return res.status(201).json(resultado);
  }
);

/**
 * Rota para listar todas as categorias de fornecedores.
 */
categoriaFornecedorRoutes.get(
  '/categorias-fornecedor',
  authenticateToken,
  can('categoria:listar'), // Ajuste a permissão conforme necessário
  async (req, res) => {
    const resultado = await CategoriaFornecedorController.findAllCategorias();
    if (resultado && 'error' in resultado) return res.status(500).json(resultado);
    return res.status(200).json(resultado);
  }
);

/**
 * Rota para buscar uma categoria específica pelo ID.
 */
categoriaFornecedorRoutes.get(
  '/categorias-fornecedor/:id',
  authenticateToken,
  can('categoria:visualizar'), // Ajuste a permissão conforme necessário
  validate(categoriaParamsSchema), // Valida que o ID é um número
  async (req, res) => {
    const id = req.params.id as unknown as number; // ID já transformado pelo schema
    const resultado = await CategoriaFornecedorController.findCategoriaById(id);
    if (resultado && 'error' in resultado) return res.status(500).json(resultado);
    if (!resultado) return res.status(404).json({ message: 'Categoria não encontrada' });
    return res.status(200).json(resultado);
  }
);

/**
 * Rota para atualizar uma categoria específica.
 */
categoriaFornecedorRoutes.put(
  '/categorias-fornecedor/:id',
  authenticateToken,
  can('categoria:editar'), // Ajuste a permissão conforme necessário
  validate(updateCategoriaSchema),
  async (req, res) => {
    const id = req.params.id as unknown as number; // ID já transformado pelo schema
    const resultado = await CategoriaFornecedorController.updateCategoria(id, req.body);
    // 404 se não encontrou, 400 se o nome já existe
    if (resultado && 'error' in resultado) return res.status(404).json(resultado);
    return res.status(200).json(resultado);
  }
);

/**
 * Rota para deletar uma categoria específica.
 */
categoriaFornecedorRoutes.delete(
  '/categorias-fornecedor/:id',
  authenticateToken,
  can('categoria:deletar'), // Ajuste a permissão conforme necessário
  validate(categoriaParamsSchema), // Valida que o ID é um número
  async (req, res) => {
    const id = req.params.id as unknown as number; // ID já transformado pelo schema
    const resultado = await CategoriaFornecedorController.deleteCategoria(id);
    // 404 se não encontrou, 400 se a categoria está em uso
    if (resultado && 'error' in resultado) return res.status(404).json(resultado);
    return res.status(200).json(resultado);
  }
);

export default categoriaFornecedorRoutes;