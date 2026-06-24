import sequelize from '../../../shared/config/database.js';
import { AppError } from '../../../shared/utils/app_error.js';
import { clientesPublic } from '../../clientes/clientes_public.js';
import { equipePublic } from '../../equipe/equipe_public.js';
import { fornecedoresPublic } from '../../fornecedores/fornecedores_public.js';
import { USER_TIPO, usersPublic } from '../../users/users_public.js';
import { AUTOCADASTRO_PERFIL } from '../enum/index.js';
import type {
  AceitarConviteInput,
  AceitarConviteResult,
} from '../interfaces/autocadastro_interface.js';

/**
 * Foundation RF001d / RF040c — aceitar convite sem modelo de token ainda.
 * Vincula conta `users` a perfil existente com `user_id` null; ativa perfil e usuário.
 */
export class ConviteContaService {
  async aceitar(data: AceitarConviteInput): Promise<AceitarConviteResult> {
    const { perfil, perfil_id, email, senha, username } = data;

    return sequelize.transaction(async (transaction) => {
      switch (perfil) {
        case AUTOCADASTRO_PERFIL.CLIENTE:
          return this.aceitarCliente(perfil_id, email, senha, username, transaction);
        case AUTOCADASTRO_PERFIL.FORNECEDOR:
          return this.aceitarFornecedor(perfil_id, email, senha, username, transaction);
        case AUTOCADASTRO_PERFIL.MEMBRO:
          return this.aceitarMembro(perfil_id, email, senha, username, transaction);
      }
    });
  }

  private async aceitarCliente(
    perfilId: number,
    email: string,
    senha: string,
    username: string | null | undefined,
    transaction: Parameters<typeof usersPublic.createUserInTransaction>[1],
  ): Promise<AceitarConviteResult> {
    const perfil = await clientesPublic.findById(perfilId);
    this.assertSemConta(perfil.user_id);

    const user = await usersPublic.createUserInTransaction(
      { email, senha, username: username ?? null, tipo: USER_TIPO.CLIENTE, ativo: true },
      transaction,
    );

    const updated = await clientesPublic.vincularContaInTransaction(perfilId, user.id, transaction);
    return { user, perfil: updated };
  }

  private async aceitarFornecedor(
    perfilId: number,
    email: string,
    senha: string,
    username: string | null | undefined,
    transaction: Parameters<typeof usersPublic.createUserInTransaction>[1],
  ): Promise<AceitarConviteResult> {
    const perfil = await fornecedoresPublic.findById(perfilId);
    this.assertSemConta(perfil.user_id);

    const user = await usersPublic.createUserInTransaction(
      { email, senha, username: username ?? null, tipo: USER_TIPO.FORNECEDOR, ativo: true },
      transaction,
    );

    const updated = await fornecedoresPublic.vincularContaInTransaction(
      perfilId,
      user.id,
      transaction,
    );
    return { user, perfil: updated };
  }

  private async aceitarMembro(
    perfilId: number,
    email: string,
    senha: string,
    username: string | null | undefined,
    transaction: Parameters<typeof usersPublic.createUserInTransaction>[1],
  ): Promise<AceitarConviteResult> {
    const perfil = await equipePublic.findMembroById(perfilId);
    this.assertSemConta(perfil.user_id);

    const user = await usersPublic.createUserInTransaction(
      { email, senha, username: username ?? null, tipo: USER_TIPO.MEMBRO, ativo: true },
      transaction,
    );

    const updated = await equipePublic.vincularContaMembroInTransaction(
      perfilId,
      user.id,
      transaction,
    );
    return { user, perfil: updated };
  }

  private assertSemConta(userId: number | null): void {
    if (userId != null) {
      throw new AppError(409, 'Perfil já possui conta vinculada');
    }
  }
}

export const conviteContaService = new ConviteContaService();
