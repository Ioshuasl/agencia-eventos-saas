import { Response, NextFunction } from 'express';
import { RequestWithUser } from './authMiddleware'; // Importamos a interface com req.user
import { Permissao, UsuarioPermissao } from '../models';

/**
 * Middleware factory para verificar se o usuário autenticado possui uma permissão específica.
 * @param acao A string da ação necessária (ex: 'cliente:criar').
 * @returns Um middleware do Express.
 */
export const can = (acao: string) => {
  // Retorna a função de middleware assíncrona
  return async (req: RequestWithUser, res: Response, next: NextFunction) => {
    // 1. Garante que o usuário foi autenticado previamente
    const usuarioId = req.user?.id;
    if (!usuarioId) {
      // Este erro não deveria acontecer se authenticateToken for usado antes
      return res.status(401).json({ message: 'Usuário não autenticado.' });
    }

    try {
      // 2. Busca o ID da permissão que corresponde à ação necessária
      const permissao = await Permissao.findOne({ where: { acao } });

      // Se a permissão nem sequer existe no banco, negamos o acesso
      if (!permissao) {
        console.warn(`Tentativa de acesso com permissão inexistente no sistema: "${acao}"`);
        return res.status(403).json({ message: 'Ação não permitida.' });
      }

      // 3. Verifica na tabela de junção se o usuário possui essa permissão
      const temPermissao = await UsuarioPermissao.findOne({
        where: {
          usuario_id: usuarioId,
          permissao_id: permissao.id,
        },
      });

      // 4. Se a ligação existir, o usuário tem a permissão e pode prosseguir
      if (temPermissao) {
        return next();
      }

      // 5. Se não, o acesso é negado
      return res.status(403).json({ message: 'Acesso negado. Você não tem permissão para realizar esta ação.' });

    } catch (error) {
      console.error('Erro no middleware de autorização:', error);
      return res.status(500).json({ message: 'Erro interno do servidor ao verificar permissões.' });
    }
  };
};