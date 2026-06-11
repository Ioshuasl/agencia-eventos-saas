import bcrypt from 'bcrypt';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { AppError } from '../../../shared/utils/app_error.js';
import type { OppusJwtPayload } from '../../../shared/types/auth_types.js';
import { USER_TIPO } from '../enum/index.js';
import type { LoginResult } from '../interfaces/auth_interface.js';
import { authRepository } from '../repositories/auth_repository.js';

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new AppError(500, 'JWT_SECRET não configurado');
  }
  return secret;
}

function getJwtExpiresIn(): string {
  return process.env.JWT_EXPIRES_IN ?? '7d';
}

export class AuthService {
  async login(login: string, senha: string): Promise<LoginResult> {
    const user = await authRepository.findByLogin(login);
    if (!user) {
      throw new AppError(401, 'Credenciais inválidas');
    }

    if (!user.ativo) {
      throw new AppError(401, 'Usuário inativo');
    }

    if (!user.senha_hash) {
      throw new AppError(401, 'Conta sem senha definida — aguardando ativação');
    }

    if (user.tipo === USER_TIPO.MEMBRO) {
      const membroAtivo = await authRepository.isMembroProfileActive(user.id);
      if (!membroAtivo) {
        throw new AppError(401, 'Perfil de membro inativo');
      }
    }

    const senhaValida = await bcrypt.compare(senha, user.senha_hash);
    if (!senhaValida) {
      throw new AppError(401, 'Credenciais inválidas');
    }

    const permissions = await authRepository.findPermissionsByUserId(user.id);

    const payload: OppusJwtPayload = {
      sub: user.id,
      tipo: user.tipo,
      permissions,
    };

    const signOptions: SignOptions = {
      expiresIn: getJwtExpiresIn() as SignOptions['expiresIn'],
    };
    const token = jwt.sign(payload, getJwtSecret(), signOptions);

    return {
      token,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        tipo: user.tipo,
        permissions,
      },
    };
  }
}

export const authService = new AuthService();
