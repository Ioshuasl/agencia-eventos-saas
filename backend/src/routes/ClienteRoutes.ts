import { Router } from 'express';
import ClienteController from '../controller/Cliente/ClienteController';
import { authenticateToken, RequestWithUser } from '../middlewares/authMiddleware';
import { can } from '../middlewares/authorization';
import { validate } from '../middlewares/validationMiddleware';
import { createClienteSchema, updateClienteSchema } from '../schemas/ClienteSchema';

const clienteRoutes = Router();

// --- ROTA DE AUTOCADASTRO DE CLIENTE ---
clienteRoutes.post(
  '/public/cadastro/cliente',
  validate(createClienteSchema),
  async (req, res) => {
    // Reutilizamos a lógica do Controller que já verifica CNPJ duplicado e cria transação
    const resultado = await ClienteController.createCliente(req.body);

    if (resultado && 'error' in resultado) {
      // Retorna 400 (Bad Request) em caso de erro de validação ou CNPJ duplicado
      return res.status(400).json(resultado);
    }
    
    // 201 Created
    return res.status(201).json({
      message: "Cadastro realizado com sucesso!",
      id: resultado?.id,
      nome: resultado?.nome_fantasia
    });
  }
);

// Rota para criar um novo cliente
clienteRoutes.post(
  '/clientes',
  authenticateToken,
  can('cliente:criar'),
  validate(createClienteSchema),
  async (req, res) => {
    const resultado = await ClienteController.createCliente(req.body);

    if (resultado && 'error' in resultado) {
      return res.status(400).json(resultado);
    }
    return res.status(201).json(resultado);
  }
);

// Rota para listar todos os clientes
clienteRoutes.get(
  '/clientes',
  authenticateToken,
  can('cliente:listar'),
  async (req, res) => {
    // Extração dos Query Params
    const { page, limit, search, cidade, estado } = req.query;

    const filters = {
      page: page ? parseInt(String(page), 10) : 1,
      limit: limit ? parseInt(String(limit), 10) : 10,
      search: search ? String(search) : undefined,
      cidade: cidade ? String(cidade) : undefined,
      estado: estado ? String(estado) : undefined,
    };

    const resultado = await ClienteController.findAllClientes(filters);

    if (resultado && 'error' in resultado) {
      return res.status(500).json(resultado);
    }
    return res.status(200).json(resultado);
  }
);

// Rota para listar clientes (apenas ID e nome)
clienteRoutes.get(
  '/clientes/list',
  authenticateToken,
  async (req, res) => {
    const resultado = await ClienteController.findAllClientesList();

    if (resultado && 'error' in resultado) {
      return res.status(500).json(resultado);
    }
    return res.status(200).json(resultado);
  }
);

// Rota para buscar um cliente por ID
clienteRoutes.get(
  '/clientes/:id',
  authenticateToken,
  can('cliente:visualizar'),
  async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const resultado = await ClienteController.findClienteById(id);

    if (resultado && 'error' in resultado) {
      return res.status(500).json(resultado);
    }
    if (!resultado) {
      return res.status(404).json({ message: 'Cliente não encontrado' });
    }
    return res.status(200).json(resultado);
  }
);

// Rota para atualizar um cliente
clienteRoutes.put(
  '/clientes/:id',
  authenticateToken,
  can('cliente:editar'),
  validate(updateClienteSchema),
  async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const resultado = await ClienteController.updateCliente(id, req.body);

    if (resultado && 'error' in resultado) {
      return res.status(404).json(resultado); // 404 se o cliente não for encontrado
    }
    return res.status(200).json(resultado);
  }
);

// Rota para deletar um cliente
clienteRoutes.delete(
  '/clientes/:id',
  authenticateToken,
  can('cliente:deletar'),
  async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const resultado = await ClienteController.deleteCliente(id);

    if (resultado && 'error' in resultado) {
      return res.status(404).json(resultado);
    }
    return res.status(200).json(resultado); // Retorna a mensagem de sucesso do controller
  }
);

export default clienteRoutes;