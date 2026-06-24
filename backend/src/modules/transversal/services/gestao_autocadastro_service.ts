import type { Transaction } from 'sequelize';
import sequelize from '../../../shared/config/database.js';
import { AppError } from '../../../shared/utils/app_error.js';
import { clientesPublic } from '../../clientes/clientes_public.js';
import { equipePublic } from '../../equipe/equipe_public.js';
import { fornecedoresPublic } from '../../fornecedores/fornecedores_public.js';
import { usersPublic } from '../../users/users_public.js';
import { AUTOCADASTRO_PERFIL, type AutocadastroPerfil } from '../enum/index.js';
import type {
  GestaoAutocadastroResult,
  ListAutocadastrosQuery,
  ListAutocadastrosResult,
} from '../interfaces/autocadastro_interface.js';

export class GestaoAutocadastroService {
  async listPending(query: ListAutocadastrosQuery): Promise<ListAutocadastrosResult> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const perfis = query.perfil ? [query.perfil] : Object.values(AUTOCADASTRO_PERFIL);

    const results = await Promise.all(
      perfis.map(async (perfil) => {
        switch (perfil) {
          case AUTOCADASTRO_PERFIL.CLIENTE: {
            const result = await clientesPublic.list({ ativo: false, page, limit });
            return result.data.map((data) => ({ perfil: 'cliente' as const, data }));
          }
          case AUTOCADASTRO_PERFIL.FORNECEDOR: {
            const result = await fornecedoresPublic.list({ ativo: false, page, limit });
            return result.data.map((data) => ({ perfil: 'fornecedor' as const, data }));
          }
          case AUTOCADASTRO_PERFIL.MEMBRO: {
            const result = await equipePublic.listMembros({ ativo: false, page, limit });
            return result.data.map((data) => ({ perfil: 'membro' as const, data }));
          }
        }
      }),
    );

    const data = results.flat();
    return { page, limit, total: data.length, data };
  }

  async aprovar(perfil: AutocadastroPerfil, id: number): Promise<GestaoAutocadastroResult> {
    return sequelize.transaction(async (transaction) => {
      const record = await this.findPendingPerfil(perfil, id);

      if (record.ativo) {
        throw new AppError(409, 'Cadastro já está ativo');
      }

      if (record.user_id == null) {
        throw new AppError(400, 'Cadastro sem conta vinculada — use convite ou auto-cadastro com credenciais');
      }

      const updated = await this.setPerfilAtivo(perfil, id, true, transaction);
      await usersPublic.updateAtivo(record.user_id, true, transaction);

      return {
        perfil,
        id: updated.id,
        ativo: true,
        user_id: updated.user_id,
      };
    });
  }

  async rejeitar(perfil: AutocadastroPerfil, id: number): Promise<GestaoAutocadastroResult> {
    const record = await this.findPendingPerfil(perfil, id);

    if (record.ativo) {
      throw new AppError(409, 'Cadastro já está ativo — não é possível rejeitar');
    }

    return {
      perfil,
      id: record.id,
      ativo: false,
      user_id: record.user_id,
    };
  }

  private async findPendingPerfil(
    perfil: AutocadastroPerfil,
    id: number,
  ): Promise<{ id: number; ativo: boolean; user_id: number | null }> {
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
        return { id: membro.id, ativo: membro.ativo, user_id: membro.user_id };
      }
    }
  }

  private async setPerfilAtivo(
    perfil: AutocadastroPerfil,
    id: number,
    ativo: boolean,
    transaction: Transaction,
  ): Promise<{ id: number; user_id: number | null }> {
    switch (perfil) {
      case AUTOCADASTRO_PERFIL.CLIENTE: {
        const updated = await clientesPublic.updateAtivo(id, ativo, transaction);
        return { id: updated.id, user_id: updated.user_id };
      }
      case AUTOCADASTRO_PERFIL.FORNECEDOR: {
        const updated = await fornecedoresPublic.updateAtivo(id, ativo, transaction);
        return { id: updated.id, user_id: updated.user_id };
      }
      case AUTOCADASTRO_PERFIL.MEMBRO: {
        const updated = await equipePublic.updateMembroAtivo(id, ativo, transaction);
        return { id: updated.id, user_id: updated.user_id };
      }
    }
  }
}

export const gestaoAutocadastroService = new GestaoAutocadastroService();
