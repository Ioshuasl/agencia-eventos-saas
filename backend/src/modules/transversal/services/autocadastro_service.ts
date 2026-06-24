import sequelize from '../../../shared/config/database.js';
import { clientesPublic } from '../../clientes/clientes_public.js';
import { configuracoesPublic } from '../../configuracoes/configuracoes_public.js';
import { equipePublic } from '../../equipe/equipe_public.js';
import { fornecedoresPublic } from '../../fornecedores/fornecedores_public.js';
import { USER_TIPO, usersPublic } from '../../users/users_public.js';
import type {
  CadastroClienteInput,
  CadastroClienteResult,
  CadastroFornecedorInput,
  CadastroFornecedorResult,
  CadastroMembroInput,
  CadastroMembroResult,
} from '../interfaces/autocadastro_interface.js';

export class AutocadastroService {
  async cadastrarCliente(data: CadastroClienteInput): Promise<CadastroClienteResult> {
    const ativo = await configuracoesPublic.resolveAutocadastroAtivo('cliente');
    const { senha, username, email, ...rest } = data;

    return sequelize.transaction(async (transaction) => {
      const user = await usersPublic.createUserInTransaction(
        {
          email,
          username: username ?? null,
          senha,
          tipo: USER_TIPO.CLIENTE,
          ativo,
        },
        transaction,
      );

      const perfil = await clientesPublic.createInTransaction(
        {
          ...rest,
          email,
          user_id: user.id,
          ativo,
        } as Parameters<typeof clientesPublic.createInTransaction>[0],
        transaction,
      );

      return { user, perfil, ativo };
    });
  }

  async cadastrarFornecedor(data: CadastroFornecedorInput): Promise<CadastroFornecedorResult> {
    const ativo = await configuracoesPublic.resolveAutocadastroAtivo('fornecedor');
    const { senha, username, email, ...rest } = data;

    return sequelize.transaction(async (transaction) => {
      const user = await usersPublic.createUserInTransaction(
        {
          email,
          username: username ?? null,
          senha,
          tipo: USER_TIPO.FORNECEDOR,
          ativo,
        },
        transaction,
      );

      const perfil = await fornecedoresPublic.createInTransaction(
        {
          ...rest,
          email,
          user_id: user.id,
          ativo,
        },
        transaction,
      );

      return { user, perfil, ativo };
    });
  }

  async cadastrarMembro(data: CadastroMembroInput): Promise<CadastroMembroResult> {
    const ativo = await configuracoesPublic.resolveAutocadastroAtivo('membro');
    const { senha, username, email, ...rest } = data;

    return sequelize.transaction(async (transaction) => {
      const user = await usersPublic.createUserInTransaction(
        {
          email,
          username: username ?? null,
          senha,
          tipo: USER_TIPO.MEMBRO,
          ativo,
        },
        transaction,
      );

      const perfil = await equipePublic.createMembroInTransaction(
        {
          ...rest,
          user_id: user.id,
          ativo,
        },
        transaction,
      );

      return { user, perfil, ativo };
    });
  }
}

export const autocadastroService = new AutocadastroService();
