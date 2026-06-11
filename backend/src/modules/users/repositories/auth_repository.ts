import { Op, QueryTypes } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import { USER_TIPO } from '../enum/index.js';
import {
  isCnpjDigits,
  isCpfDigits,
  normalizeEmail,
  normalizeUsername,
  onlyDigits,
} from '../../../shared/utils/normalize_login.js';
import { Membro } from '../models/membro_model.js';
import { Permission } from '../models/permission_model.js';
import { Role } from '../models/role_model.js';
import { User } from '../models/user_model.js';
import { UsuarioAdmin } from '../models/usuario_admin_model.js';
import type { UserAuthRecord } from '../interfaces/auth_interface.js';
import type { UserAttributes } from '../interfaces/user_interface.js';

function toAuthRecord(user: InstanceType<typeof User>): UserAuthRecord {
  const plain = user.get({ plain: true }) as UserAttributes;
  return {
    id: plain.id,
    email: plain.email,
    username: plain.username,
    senha_hash: plain.senha_hash,
    tipo: plain.tipo,
    ativo: plain.ativo,
  };
}

export class AuthRepository {
  async findByEmail(email: string): Promise<UserAuthRecord | null> {
    const row = await User.findOne({
      where: sequelize.where(
        sequelize.fn('lower', sequelize.col('email')),
        normalizeEmail(email),
      ),
    });
    return row ? toAuthRecord(row) : null;
  }

  async findByUsername(username: string): Promise<UserAuthRecord | null> {
    const row = await User.findOne({
      where: {
        username: { [Op.ne]: null },
        [Op.and]: sequelize.where(
          sequelize.fn('lower', sequelize.col('username')),
          normalizeUsername(username),
        ),
      },
    });
    return row ? toAuthRecord(row) : null;
  }

  async findByCpf(cpf: string): Promise<UserAuthRecord | null> {
    const digits = onlyDigits(cpf);
    if (!isCpfDigits(digits)) return null;

    const admin = await UsuarioAdmin.findOne({ where: { cpf: digits } });
    const adminUserId = admin?.get('user_id') as number | null | undefined;
    if (adminUserId) {
      const user = await User.findByPk(adminUserId);
      const tipo = user?.get('tipo') as UserAttributes['tipo'] | undefined;
      if (user && tipo === USER_TIPO.ADMIN) return toAuthRecord(user);
    }

    const membro = await Membro.findOne({
      where: { cpf: digits, user_id: { [Op.ne]: null } },
    });
    const membroUserId = membro?.get('user_id') as number | null | undefined;
    if (membroUserId) {
      const user = await User.findByPk(membroUserId);
      const tipo = user?.get('tipo') as UserAttributes['tipo'] | undefined;
      if (user && tipo === USER_TIPO.MEMBRO) return toAuthRecord(user);
    }

    const clienteUser = await this.findUserByClienteCpf(digits);
    if (clienteUser) return clienteUser;

    const representanteUser = await this.findUserByRepresentanteCpf(digits);
    return representanteUser;
  }

  async findByCnpj(cnpj: string): Promise<UserAuthRecord | null> {
    const digits = onlyDigits(cnpj);
    if (!isCnpjDigits(digits)) return null;

    const clienteUser = await this.findUserByClienteCnpj(digits);
    if (clienteUser) return clienteUser;

    return this.findUserByFornecedorCnpj(digits);
  }

  async findByLogin(rawLogin: string): Promise<UserAuthRecord | null> {
    const login = rawLogin.trim();
    if (!login) return null;

    const byEmail = await this.findByEmail(login);
    if (byEmail) return byEmail;

    const byUsername = await this.findByUsername(login);
    if (byUsername) return byUsername;

    const digits = onlyDigits(login);
    if (isCpfDigits(digits)) {
      const byCpf = await this.findByCpf(digits);
      if (byCpf) return byCpf;
    }

    if (isCnpjDigits(digits)) {
      const byCnpj = await this.findByCnpj(digits);
      if (byCnpj) return byCnpj;
    }

    return null;
  }

  async findPermissionsByUserId(userId: number): Promise<string[]> {
    const user = await User.findByPk(userId, {
      include: [
        {
          model: Role,
          as: 'roles',
          include: [{ model: Permission, as: 'permissions' }],
        },
      ],
    });
    if (!user) return [];

    const roles = user.get('roles') as Array<
      InstanceType<typeof Role> & { permissions?: InstanceType<typeof Permission>[] }
    >;
    const names = new Set<string>();
    for (const role of roles ?? []) {
      for (const permission of role.permissions ?? []) {
        names.add(permission.get('nome') as string);
      }
    }
    return [...names];
  }

  async isMembroProfileActive(userId: number): Promise<boolean> {
    const membro = await Membro.findOne({ where: { user_id: userId } });
    return membro ? Boolean(membro.get('ativo')) : true;
  }

  private async findUserByClienteCpf(cpf: string): Promise<UserAuthRecord | null> {
    try {
      const [rows] = await sequelize.query<{ id: number }>(
        `SELECT u.id
         FROM users u
         INNER JOIN clientes c ON c.user_id = u.id AND c.tipo = 'PF'
         INNER JOIN clientes_pf pf ON pf.cliente_id = c.id
         WHERE regexp_replace(pf.cpf, '\\D', '', 'g') = :cpf
         LIMIT 1`,
        { replacements: { cpf }, type: QueryTypes.SELECT },
      );
      const row = Array.isArray(rows) ? rows[0] : undefined;
      if (!row) return null;
      const user = await User.findByPk(row.id);
      const tipo = user?.get('tipo') as UserAttributes['tipo'] | undefined;
      return user && tipo === USER_TIPO.CLIENTE ? toAuthRecord(user) : null;
    } catch {
      return null;
    }
  }

  private async findUserByRepresentanteCpf(cpf: string): Promise<UserAuthRecord | null> {
    try {
      const [rows] = await sequelize.query<{ id: number }>(
        `SELECT u.id
         FROM users u
         INNER JOIN clientes_pj_representantes r ON r.user_id = u.id
         WHERE regexp_replace(r.cpf, '\\D', '', 'g') = :cpf
         LIMIT 1`,
        { replacements: { cpf }, type: QueryTypes.SELECT },
      );
      const row = Array.isArray(rows) ? rows[0] : undefined;
      if (!row) return null;
      const user = await User.findByPk(row.id);
      const tipo = user?.get('tipo') as UserAttributes['tipo'] | undefined;
      return user && tipo === USER_TIPO.CLIENTE ? toAuthRecord(user) : null;
    } catch {
      return null;
    }
  }

  private async findUserByClienteCnpj(cnpj: string): Promise<UserAuthRecord | null> {
    try {
      const [rows] = await sequelize.query<{ id: number }>(
        `SELECT u.id
         FROM users u
         INNER JOIN clientes c ON c.user_id = u.id AND c.tipo = 'PJ'
         INNER JOIN clientes_pj pj ON pj.cliente_id = c.id
         WHERE regexp_replace(pj.cnpj, '\\D', '', 'g') = :cnpj
         LIMIT 1`,
        { replacements: { cnpj }, type: QueryTypes.SELECT },
      );
      const row = Array.isArray(rows) ? rows[0] : undefined;
      if (!row) return null;
      const user = await User.findByPk(row.id);
      const tipo = user?.get('tipo') as UserAttributes['tipo'] | undefined;
      return user && tipo === USER_TIPO.CLIENTE ? toAuthRecord(user) : null;
    } catch {
      return null;
    }
  }

  private async findUserByFornecedorCnpj(cnpj: string): Promise<UserAuthRecord | null> {
    try {
      const [rows] = await sequelize.query<{ id: number }>(
        `SELECT u.id
         FROM users u
         INNER JOIN fornecedores f ON f.user_id = u.id
         WHERE regexp_replace(f.cnpj, '\\D', '', 'g') = :cnpj
         LIMIT 1`,
        { replacements: { cnpj }, type: QueryTypes.SELECT },
      );
      const row = Array.isArray(rows) ? rows[0] : undefined;
      if (!row) return null;
      const user = await User.findByPk(row.id);
      const tipo = user?.get('tipo') as UserAttributes['tipo'] | undefined;
      return user && tipo === USER_TIPO.FORNECEDOR ? toAuthRecord(user) : null;
    } catch {
      return null;
    }
  }
}

export const authRepository = new AuthRepository();
