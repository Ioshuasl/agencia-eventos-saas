import { Router } from 'express';
import FornecedorController from '../controller/Fornecedor/FornecedorController';
import { authenticateToken } from '../middlewares/authMiddleware';
import { can } from '../middlewares/authorization';
import { validate } from '../middlewares/validationMiddleware';
import { createFornecedorSchema, updateFornecedorSchema } from '../schemas/FornecedorSchema';

const fornecedorRoutes = Router();

// --- ROTA DE AUTOCADASTRO DE FORNECEDOR ---
fornecedorRoutes.post(
  '/public/cadastro/fornecedor',
  validate(createFornecedorSchema),
  async (req, res) => {
    const resultado = await FornecedorController.createFornecedor(req.body);

    if (resultado && 'error' in resultado) {
      return res.status(400).json(resultado);
    }

    return res.status(201).json({
      message: "Cadastro realizado com sucesso!",
      id: resultado?.id,
      nome: resultado?.nome
    });
  }
);

fornecedorRoutes.post(
  '/fornecedores',
  authenticateToken,
  can('fornecedor:criar'),
  validate(createFornecedorSchema),
  async (req, res) => {
    const resultado = await FornecedorController.createFornecedor(req.body);
    if (resultado && 'error' in resultado) return res.status(400).json(resultado);
    return res.status(201).json(resultado);
  }
);

fornecedorRoutes.get(
  '/fornecedores',
  authenticateToken,
  can('fornecedor:listar'),
  async (req, res) => {
    const { page, limit, search, cidade, estado, categoria_id } = req.query;

    const filters = {
      page: page ? parseInt(String(page), 10) : 1,
      limit: limit ? parseInt(String(limit), 10) : 10,
      search: search ? String(search) : undefined,
      cidade: cidade ? String(cidade) : undefined,
      estado: estado ? String(estado) : undefined,
      categoria_id: categoria_id ? String(categoria_id) : undefined,
    };

    const resultado = await FornecedorController.findAllFornecedores(filters);
    if (resultado && 'error' in resultado) return res.status(500).json(resultado);
    return res.status(200).json(resultado);
  }
);

// Rota para listar fornecedores (apenas ID e nome)
fornecedorRoutes.get(
  '/fornecedores/list',
  authenticateToken,
  async (req, res) => {
    const resultado = await FornecedorController.findAllFornecedoresList();
    if (resultado && 'error' in resultado) return res.status(500).json(resultado);
    return res.status(200).json(resultado);
  }
);

fornecedorRoutes.get(
  '/fornecedores/:id',
  authenticateToken,
  can('fornecedor:visualizar'),
  async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const resultado = await FornecedorController.findFornecedorById(id);
    if (resultado && 'error' in resultado) return res.status(500).json(resultado);
    if (!resultado) return res.status(404).json({ message: 'Fornecedor não encontrado' });
    return res.status(200).json(resultado);
  }
);

fornecedorRoutes.put(
  '/fornecedores/:id',
  authenticateToken,
  can('fornecedor:editar'),
  validate(updateFornecedorSchema),
  async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const resultado = await FornecedorController.updateFornecedor(id, req.body);
    if (resultado && 'error' in resultado) return res.status(404).json(resultado);
    return res.status(200).json(resultado);
  }
);

fornecedorRoutes.delete(
  '/fornecedores/:id',
  authenticateToken,
  can('fornecedor:deletar'),
  async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const resultado = await FornecedorController.deleteFornecedor(id);
    if (resultado && 'error' in resultado) return res.status(404).json(resultado);
    return res.status(200).json(resultado);
  }
);

export default fornecedorRoutes;