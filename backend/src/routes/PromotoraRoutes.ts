// imports/PromotoraRoutes.ts

import { Router } from 'express';
import PromotoraController from '../controller/Promotora/PromotoraController';
import { authenticateToken, authorizePromotora, RequestWithUser } from '../middlewares/authMiddleware';
import { can } from '../middlewares/authorization';
import { validate } from '../middlewares/validationMiddleware';
import { createPromotoraSchema, updatePromotoraSchema, loginPromotoraSchema, responderConviteSchema } from '../schemas/PromotoraSchema';

// NOVA IMPORTAÇÃO: Middleware de upload do S3
import { upload } from '../config/s3';
import EventoController from '../controller/Evento/EventoController';

const promotoraRoutes = Router();

// Rota pública para cadastro
promotoraRoutes.post(
  '/promotoras/cadastrar',
  validate(createPromotoraSchema),
  async (req, res) => {
    const resultado = await PromotoraController.createPromotora(req.body);
    if (resultado && 'error' in resultado) return res.status(400).json(resultado);
    return res.status(201).json(resultado);
  }
);

// Rota de login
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

// Rota para promotora ver seus próprios eventos
promotoraRoutes.get(
  '/promotora/meus-eventos',
  authenticateToken,
  authorizePromotora,
  async (req: RequestWithUser, res) => {
    const id = req.user!.id; // Pega o ID do token
    
    const resultado = await PromotoraController.findEventosPromotora(id);
    if (resultado && 'error' in resultado) return res.status(500).json(resultado);
    if (!resultado) return res.status(404).json({ message: 'Eventos da Promotora não encontrada' });
    return res.status(200).json(resultado);
  }
);

promotoraRoutes.put(
  '/promotora/eventos/:id/responder',
  authenticateToken,
  authorizePromotora, // Garante que é uma Promotora e popula o req.user corretamente
  validate(responderConviteSchema), // Valida se enviou 'status' correto no body
  async (req: RequestWithUser, res) => {
    
    // 1. Pega o ID do evento da URL
    const eventoId = parseInt(req.params.id, 10);
    
    // 2. Pega o ID da promotora DIRETAMENTE do token (graças ao authorizePromotora)
    const promotoraId = req.user!.id; 

    // 3. Pega o novo status do corpo validado
    const { status } = req.body;

    // 4. Chama o controller passando os IDs limpos
    const resultado = await EventoController.responderConvite(eventoId, promotoraId, status);

    if (resultado && 'error' in resultado) {
      // 404 se não achou o convite, 400 para regras de negócio (ex: evento finalizado)
      const statusCode = resultado.message.includes('não encontrado') ? 404 : 400;
      return res.status(statusCode).json(resultado);
    }

    return res.status(200).json(resultado);
  }
);

/**
 * Rota para a promotora logada fazer upload/substituir sua foto de perfil.
 * Espera um campo 'foto' no form-data.
 */
promotoraRoutes.post(
  '/promotora/minha-foto',
  authenticateToken,
  authorizePromotora,
  upload.single('foto'), // Middleware do Multer para S3
  async (req: RequestWithUser, res) => {
    
    if (!req.file) {
      return res.status(400).json({ error: true, message: "Nenhum arquivo 'foto' foi enviado." });
    }

    const promotoraId = req.user!.id; // ID seguro do token
    const resultado = await PromotoraController.uploadFotoPromotora(promotoraId, req.file);

    if (resultado && 'error' in resultado) {
      return res.status(resultado.status || 500).json(resultado);
    }
    return res.status(200).json(resultado);
  }
);

/**
 * Rota para a promotora logada deletar sua foto de perfil.
 */
promotoraRoutes.delete(
  '/promotora/minha-foto',
  authenticateToken,
  authorizePromotora,
  async (req: RequestWithUser, res) => {
    
    const promotoraId = req.user!.id; // ID seguro do token
    const resultado = await PromotoraController.deleteFotoPromotora(promotoraId);

    if (resultado && 'error' in resultado) return res.status(404).json(resultado);
    return res.status(200).json(resultado);
  }
);

promotoraRoutes.post(
  '/admin/promotoras/:id/foto', // <- A rota que o frontend está chamando
  authenticateToken,
  can('promotora:editar'),     // <- Protege a rota
  upload.single('foto'),       // <- Middleware do S3
  async (req: RequestWithUser, res) => {
    if (!req.file) {
      return res.status(400).json({ error: true, message: "Nenhum arquivo 'foto' foi enviado." });
    }
    
    // Pega o ID da URL (diferente da rota /minha-foto)
    const promotoraId = parseInt(req.params.id, 10);
    if (isNaN(promotoraId)) {
      return res.status(400).json({ error: true, message: "ID da promotora inválido." });
    }

    const resultado = await PromotoraController.uploadFotoPromotora(promotoraId, req.file);

    if (resultado && 'error' in resultado) {
      return res.status(resultado.status || 500).json(resultado);
    }
    return res.status(200).json(resultado);
  }
);


// --- Rotas Administrativas (Protegidas por Permissão) ---

// Criar promotora (Admin)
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

// Listar todas as promotoras (Admin)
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

// Rota para listar promotoras (ID e nome) para selects
promotoraRoutes.get(
  '/promotoras/list',
  authenticateToken, // Qualquer usuário logado pode ver a lista
  async (req, res) => {
    const resultado = await PromotoraController.findAllPromotorasList();
    if (resultado && 'error' in resultado) return res.status(500).json(resultado);
    return res.status(200).json(resultado);
  }
);

// Ver promotora específica (Admin)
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

// Editar promotora (Admin)
promotoraRoutes.put(
  '/promotoras/:id',
  authenticateToken,
  can('promotora:editar'),
  validate(updatePromotoraSchema),
  async (req, res) => {
    // O 'validate' do Zod já transformou o 'id' em número
    const id = req.params.id as unknown as number; 
    
    const resultado = await PromotoraController.updatePromotora(id, req.body);
    if (resultado && 'error' in resultado) return res.status(404).json(resultado);
    return res.status(200).json(resultado);
  }
);

// Deletar promotora (Admin)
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

export default promotoraRoutes;