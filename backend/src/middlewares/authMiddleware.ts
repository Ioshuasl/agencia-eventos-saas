import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

// Pega a chave secreta do ambiente. É crucial que ela esteja definida.
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  throw new Error('JWT_SECRET não está definido no arquivo .env');
}

// Interface para o payload que guardamos dentro do token
interface TokenPayload {
  id: number;
  email: string;
}

// Estendemos a interface Request do Express para adicionar nossa propriedade 'user'
export interface RequestWithUser extends Request {
  user?: TokenPayload;
}

/**
 * Middleware para verificar o token JWT de autenticação.
 */
export const authenticateToken = (req: RequestWithUser, res: Response, next: NextFunction) => {
  // O token geralmente é enviado no cabeçalho 'Authorization' no formato 'Bearer TOKEN'
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    // 401 Unauthorized: O cliente não forneceu credenciais.
    return res.status(401).json({ message: 'Acesso negado. Nenhum token fornecido.' });
  }

  try {
    // Verifica se o token é válido usando a chave secreta
    const payload = jwt.verify(token, JWT_SECRET) as TokenPayload;
    
    // Anexa o payload decodificado (com id e email do usuário) à requisição
    req.user = payload;

    // Passa para o próximo middleware ou para o controller
    next();
  } catch (error) {
    // 403 Forbidden: O cliente forneceu credenciais, mas elas são inválidas (token expirado, malformado, etc.)
    if (error instanceof jwt.TokenExpiredError) {
      return res.status(403).json({ message: 'Token expirado.' });
    }
    return res.status(403).json({ message: 'Token inválido.' });
  }
};