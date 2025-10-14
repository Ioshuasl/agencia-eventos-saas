import { Router } from 'express';
import UsuarioController from '../controller/UsuarioController';
// Futuramente, você importará seus middlewares de autenticação, autorização e validação aqui
// import { authenticateToken } from '../middlewares/authMiddleware';
// import { can } from '../middlewares/authorization';

const usuarioRoutes = Router();

// --- Rotas de Autenticação ---

// Rota para login de usuário
usuarioRoutes.post('/login', async (req, res) => {
  const { email, senha } = req.body;

  if (!email || !senha) {
    return res.status(400).json({ message: 'Email and senha são obrigatórios.' });
  }

  const resultado = await UsuarioController.login(email, senha);

  if (resultado && 'error' in resultado) {
    // Retorna 401 Unauthorized para credenciais inválidas
    return res.status(401).json(resultado);
  }
  return res.status(200).json(resultado);
});


// --- Rotas CRUD para Usuários ---

// Rota para criar um novo usuário
// TODO: Proteger esta rota, talvez apenas para administradores
usuarioRoutes.post('/usuarios', async (req, res) => {
  const resultado = await UsuarioController.createUser(req.body);

  if (resultado && 'error' in resultado) {
    return res.status(400).json(resultado);
  }
  return res.status(201).json(resultado);
});

// Rota para listar todos os usuários
// TODO: Proteger esta rota
usuarioRoutes.get('/usuarios', async (req, res) => {
  const resultado = await UsuarioController.findAllUsers();

  if (resultado && 'error' in resultado) {
    return res.status(500).json(resultado);
  }
  return res.status(200).json(resultado);
});

// Rota para buscar um usuário por ID (já inclui as permissões)
// TODO: Proteger esta rota (permitir que o próprio usuário ou um admin acesse)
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
// TODO: Proteger esta rota
usuarioRoutes.put('/usuarios/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const resultado = await UsuarioController.updateUser(id, req.body);

  if (resultado && 'error' in resultado) {
    return res.status(404).json(resultado); // Pode ser 404 se não encontrou
  }
  return res.status(200).json(resultado);
});

// Rota para deletar um usuário
// TODO: Proteger esta rota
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
// TODO: Proteger esta rota (apenas para admins)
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
// TODO: Proteger esta rota (apenas para admins)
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