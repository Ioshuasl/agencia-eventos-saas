import { Router } from 'express';
import ProdutoFornecedorController from '../controller/Fornecedor/ProdutoFornecedorController';
import { authenticateToken } from '../middlewares/authMiddleware';
import { can } from '../middlewares/authorization';
import { validate } from '../middlewares/validationMiddleware';
// Importa os schemas de validação avulsa que criamos
import { 
  createProdutoAvulsoSchema, 
  updateProdutoAvulsoSchema 
} from '../schemas/ProdutoFornecedorSchema';

const produtoFornecedorRoutes = Router();

/**
 * Rota para criar um novo produto (avulso), associando a um fornecedor.
 */
produtoFornecedorRoutes.post(
  '/produtos',
  authenticateToken,
  can('produto:criar'),
  validate(createProdutoAvulsoSchema), // Valida o body (incluindo fornecedor_id)
  async (req, res) => {
    // req.body já foi validado e tipado pelo schema
    const resultado = await ProdutoFornecedorController.createProduto(req.body);
    if (resultado && 'error' in resultado) return res.status(400).json(resultado);
    return res.status(201).json(resultado);
  }
);

/**
 * Rota para listar todos os produtos de UM fornecedor específico.
 */
produtoFornecedorRoutes.get(
  '/produtos/fornecedor/:fornecedorId',
  authenticateToken,
  can('produto:listar'),
  async (req, res) => {
    // É uma boa prática validar o ID do parâmetro
    const fornecedorId = parseInt(req.params.fornecedorId, 10);
    if (isNaN(fornecedorId)) {
      return res.status(400).json({ message: "O ID do fornecedor deve ser um número." });
    }
    
    const resultado = await ProdutoFornecedorController.findProdutosByFornecedor(fornecedorId);
    if (resultado && 'error' in resultado) return res.status(500).json(resultado);
    return res.status(200).json(resultado);
  }
);

/**
 * Rota para buscar um produto específico pelo seu ID.
 */
produtoFornecedorRoutes.get(
  '/produtos/:id',
  authenticateToken,
  can('produto:visualizar'),
  async (req, res) => {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(400).json({ message: "O ID do produto deve ser um número." });
    }

    const resultado = await ProdutoFornecedorController.findProdutoById(id);
    if (resultado && 'error' in resultado) return res.status(500).json(resultado);
    if (!resultado) return res.status(404).json({ message: 'Produto não encontrado' });
    return res.status(200).json(resultado);
  }
);

/**
 * Rota para atualizar um produto específico (avulso).
 */
produtoFornecedorRoutes.put(
  '/produtos/:id',
  authenticateToken,
  can('produto:editar'),
  validate(updateProdutoAvulsoSchema), // Valida o params.id e o body
  async (req, res) => {
    // O ID vem de 'req.params.id' e já foi validado e transformado em número pelo schema
    const id = req.params.id as unknown as number; 
    
    const resultado = await ProdutoFornecedorController.updateProduto(id, req.body);
    if (resultado && 'error' in resultado) return res.status(404).json(resultado);
    return res.status(200).json(resultado);
  }
);

/**
 * Rota para deletar um produto específico.
 */
produtoFornecedorRoutes.delete(
  '/produtos/:id',
  authenticateToken,
  can('produto:deletar'),
  async (req, res) => {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(400).json({ message: "O ID do produto deve ser um número." });
    }

    const resultado = await ProdutoFornecedorController.deleteProduto(id);
    if (resultado && 'error' in resultado) return res.status(404).json(resultado);
    return res.status(200).json(resultado);
  }
);

export default produtoFornecedorRoutes;