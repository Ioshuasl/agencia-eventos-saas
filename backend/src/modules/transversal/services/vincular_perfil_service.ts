import type { Transaction } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import { AppError } from '../../../shared/utils/app_error.js';
import { clientesPublic } from '../../clientes/clientes_public.js';
import type { ClientePublic } from '../../clientes/clientes_public.js';
import { equipePublic } from '../../equipe/equipe_public.js';
import type { MembroPublic } from '../../equipe/equipe_public.js';
import { fornecedoresPublic } from '../../fornecedores/fornecedores_public.js';
import type { FornecedorPublic } from '../../fornecedores/fornecedores_public.js';
import { USER_TIPO, usersPublic } from '../../users/users_public.js';
import type { UserTipo } from '../../users/users_public.js';
import { AUTOCADASTRO_PERFIL } from '../enum/index.js';
import type { AutocadastroPerfil } from '../enum/index.js';
import type {
  CriarEVincularPerfilInput,
  PerfilVinculoRecord,
  VincularPerfilInput,
  VincularPerfilResult,
} from '../interfaces/vincular_perfil_interface.js';

/**
 * RF051 — admin vincula `users` existente ou cria conta e vincula ao perfil de domínio.
 * RF072 — alinha `users.ativo` com `perfil.ativo` após vínculo.
 */
export class VincularPerfilService {
  async vincular(userId: number, data: VincularPerfilInput): Promise<VincularPerfilResult> {
    return sequelize.transaction(async (transaction) => {
      const user = await usersPublic.findById(userId, transaction);
      this.assertTipoMatchesPerfil(user.tipo, data.perfil);

      const perfilRecord = await this.findPerfilRecord(data.perfil, data.perfil_id);
      this.assertPerfilDisponivel(perfilRecord.user_id, userId);

      if (perfilRecord.user_id === userId) {
        await usersPublic.updateAtivo(userId, perfilRecord.ativo, transaction);
        const perfil = await this.findPerfilPublic(data.perfil, data.perfil_id);
        return {
          user: await usersPublic.findById(userId, transaction),
          perfil,
        };
      }

      const updatedPerfil = await this.vincularConta(
        data.perfil,
        data.perfil_id,
        userId,
        transaction,
      );
      await usersPublic.updateAtivo(userId, updatedPerfil.ativo, transaction);

      return {
        user: await usersPublic.findById(userId, transaction),
        perfil: updatedPerfil,
      };
    });
  }

  async criarEVincular(data: CriarEVincularPerfilInput): Promise<VincularPerfilResult> {
    return sequelize.transaction(async (transaction) => {
      const perfilRecord = await this.findPerfilRecord(data.perfil, data.perfil_id);
      this.assertPerfilSemConta(perfilRecord.user_id);

      const user = await usersPublic.createUserInTransaction(
        {
          email: data.email,
          senha: data.senha,
          username: data.username ?? null,
          tipo: this.perfilToUserTipo(data.perfil),
          ativo: data.ativo ?? true,
        },
        transaction,
      );

      const updatedPerfil = await this.vincularConta(
        data.perfil,
        data.perfil_id,
        user.id,
        transaction,
      );
      await usersPublic.updateAtivo(user.id, updatedPerfil.ativo, transaction);

      return {
        user: await usersPublic.findById(user.id, transaction),
        perfil: updatedPerfil,
      };
    });
  }

  private async findPerfilRecord(
    perfil: AutocadastroPerfil,
    id: number,
  ): Promise<PerfilVinculoRecord> {
    switch (perfil) {
      case AUTOCADASTRO_PERFIL.CLIENTE: {
        const cliente = await clientesPublic.findById(id);
        return { id: cliente.id, ativo: cliente.ativo, user_id: cliente.user_id };
      }
      case AUTOCADASTRO_PERFIL.FORNECEDOR: {
        const fornecedor = await fornecedoresPublic.findById(id);
        return { id: fornecedor.id, ativo: fornecedor.ativo, user_id: fornecedor.user_id };
      }
      case AUTOCADASTRO_PERFIL.MEMBRO: {
        const membro = await equipePublic.findMembroById(id);
        return { id: membro.id, ativo: membro.ativo ?? true, user_id: membro.user_id };
      }
    }
  }

  private async findPerfilPublic(
    perfil: AutocadastroPerfil,
    id: number,
  ): Promise<ClientePublic | FornecedorPublic | MembroPublic> {
    switch (perfil) {
      case AUTOCADASTRO_PERFIL.CLIENTE:
        return clientesPublic.findById(id);
      case AUTOCADASTRO_PERFIL.FORNECEDOR:
        return fornecedoresPublic.findById(id);
      case AUTOCADASTRO_PERFIL.MEMBRO:
        return equipePublic.findMembroById(id);
    }
  }

  private async vincularConta(
    perfil: AutocadastroPerfil,
    id: number,
    userId: number,
    transaction: Transaction,
  ): Promise<ClientePublic | FornecedorPublic | MembroPublic> {
    switch (perfil) {
      case AUTOCADASTRO_PERFIL.CLIENTE:
        return clientesPublic.vincularContaInTransaction(id, userId, transaction);
      case AUTOCADASTRO_PERFIL.FORNECEDOR:
        return fornecedoresPublic.vincularContaInTransaction(id, userId, transaction);
      case AUTOCADASTRO_PERFIL.MEMBRO:
        return equipePublic.vincularContaMembroInTransaction(id, userId, transaction);
    }
  }

  private perfilToUserTipo(perfil: AutocadastroPerfil): UserTipo {
    switch (perfil) {
      case AUTOCADASTRO_PERFIL.CLIENTE:
        return USER_TIPO.CLIENTE;
      case AUTOCADASTRO_PERFIL.FORNECEDOR:
        return USER_TIPO.FORNECEDOR;
      case AUTOCADASTRO_PERFIL.MEMBRO:
        return USER_TIPO.MEMBRO;
    }
  }

  private assertTipoMatchesPerfil(tipo: UserTipo, perfil: AutocadastroPerfil): void {
    const expected = this.perfilToUserTipo(perfil);
    if (tipo !== expected) {
      throw new AppError(409, `Usuário deve ser do tipo ${expected} para vincular ao perfil ${perfil}`);
    }
  }

  private assertPerfilDisponivel(userId: number | null, targetUserId: number): void {
    if (userId != null && userId !== targetUserId) {
      throw new AppError(409, 'Perfil já possui conta vinculada a outro usuário');
    }
  }

  private assertPerfilSemConta(userId: number | null): void {
    if (userId != null) {
      throw new AppError(409, 'Perfil já possui conta vinculada');
    }
  }
}

export const vincularPerfilService = new VincularPerfilService();
