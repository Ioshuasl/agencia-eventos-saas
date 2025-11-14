import { Router } from 'express';
import PermissaoController from '../controller/Usuario/PermissaoController';
// Futuramente, você importará seus middlewares de autenticação e autorização
// import { authenticateToken } from '../middlewares/authMiddleware';
// import { can } from '../middlewares/authorization';

const permissaoRoutes = Router();

// Rota para listar todas as permissões disponíveis no sistema
// Geralmente, esta é uma rota protegida que apenas administradores podem acessar.
// Ex: permissaoRoutes.get('/permissoes', authenticateToken, can('admin:gerenciar_permissoes'), async (req, res) => {
permissaoRoutes.get('/permissoes', async (req, res) => {
  const resultado = await PermissaoController.findAllPermissoes();

  // Verifica se o controller retornou um objeto de erro
  if (resultado && 'error' in resultado) {
    return res.status(500).json(resultado);
  }

  // Se tudo correu bem, retorna a lista de permissões
  return res.status(200).json(resultado);
});

export default permissaoRoutes;