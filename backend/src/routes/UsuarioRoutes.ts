import { Router } from 'express';
import UsuarioController from '../controller/Usuario/UsuarioController';
import { createUserSchema, loginSchema, updateNotificationDistributionSchema, updateUserSchema } from '../schemas/UsuarioSchema';
import { validate } from '../middlewares/validationMiddleware';

const usuarioRoutes = Router();

// --- Rotas de Autenticação ---

// Rota para login de usuário
usuarioRoutes.post('/login', validate(loginSchema), async (req, res) => {
  const { identificador, senha } = req.body;

  if (!identificador || !senha) {
    return res.status(400).json({ message: 'Email and senha são obrigatórios.' });
  }

  const resultado = await UsuarioController.login(identificador, senha);

  if (resultado && 'error' in resultado) {
    return res.status(401).json(resultado);
  }
  return res.status(200).json(resultado);
});


// --- Rotas CRUD para Usuários ---

// Rota para criar um novo usuário
usuarioRoutes.post('/usuarios', validate(createUserSchema), async (req, res) => {
  const resultado = await UsuarioController.createUser(req.body);

  if (resultado && 'error' in resultado) {
    return res.status(400).json(resultado);
  }
  return res.status(201).json(resultado);
});

// Rota para listar todos os usuários
usuarioRoutes.get('/usuarios', async (req, res) => {
  const resultado = await UsuarioController.findAllUsers();

  if (resultado && 'error' in resultado) {
    return res.status(500).json(resultado);
  }
  return res.status(200).json(resultado);
});

// Rota para buscar um usuário por ID (já inclui as permissões)
usuarioRoutes.get('/usuarios/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const resultado = await UsuarioController.findUserById(id);

  if (resultado && 'error' in resultado) {
    return res.status(500).json(resultado);
  }
  if (!resultado) {
    return res.status(404).json({ message: 'Usuário não encontrado' });
  }
  return res.status(200).json(resultado);
});

// Rota para atualizar um usuário
usuarioRoutes.put('/usuarios/:id', validate(updateUserSchema), async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const resultado = await UsuarioController.updateUser(id, req.body);

  if (resultado && 'error' in resultado) {
    return res.status(404).json(resultado);
  }
  return res.status(200).json(resultado);
});

usuarioRoutes.patch('/usuarios/distribuicao-notificacoes', validate(updateNotificationDistributionSchema), async (req, res) => {
  const { tipoNotificacao, usuariosIds } = req.body;
  
  const resultado = await UsuarioController.atualizarDistribuicaoNotificacao(tipoNotificacao, usuariosIds);

  if (resultado && 'error' in resultado) {
    return res.status(500).json(resultado);
  }
  return res.status(200).json(resultado);
});

// Rota para deletar um usuário
usuarioRoutes.delete('/usuarios/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const resultado = await UsuarioController.deleteUser(id);

  if (resultado && 'error' in resultado) {
    return res.status(404).json(resultado);
  }
  return res.status(204).send();
});


// --- Rotas para Gerenciamento de Permissões ---

// Rota para adicionar uma permissão a um usuário
usuarioRoutes.post('/usuarios/:id/permissoes', async (req, res) => {
  const usuario_id = parseInt(req.params.id, 10);
  const { permissao_id } = req.body;

  if (!permissao_id) {
    return res.status(400).json({ message: 'O campo permissao_id é obrigatório.' });
  }

  const resultado = await UsuarioController.addUserPermission(usuario_id, permissao_id);

  if (resultado && 'error' in resultado) {
    return res.status(400).json(resultado);
  }
  return res.status(200).json(resultado);
});

// Rota para remover uma permissão de um usuário
usuarioRoutes.delete('/usuarios/:id/permissoes/:permissaoId', async (req, res) => {
  const usuario_id = parseInt(req.params.id, 10);
  const permissao_id = parseInt(req.params.permissaoId, 10);

  const resultado = await UsuarioController.removeUserPermission(usuario_id, permissao_id);

  if (resultado.error) {
    return res.status(404).json(resultado);
  }
  return res.status(200).json(resultado);
});

export default usuarioRoutes;