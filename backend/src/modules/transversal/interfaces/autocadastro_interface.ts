import type { ClientePublic } from '../../clientes/clientes_public.js';
import type { FornecedorPublic } from '../../fornecedores/fornecedores_public.js';
import type { MembroPublic } from '../../equipe/equipe_public.js';
import type { UserPublic } from '../../users/users_public.js';
import type { AutocadastroPerfil } from '../enum/index.js';
import type {
  CadastroClienteSchema,
  CadastroFornecedorSchema,
  CadastroMembroSchema,
  AceitarConviteSchema,
} from '../schemas/autocadastro_schema.js';

export interface CredenciaisInput {
  email: string;
  senha: string;
  username?: string | null;
}

export type CadastroClienteInput = CadastroClienteSchema;
export type CadastroFornecedorInput = CadastroFornecedorSchema;
export type CadastroMembroInput = CadastroMembroSchema;
export type AceitarConviteInput = AceitarConviteSchema;

export interface AutocadastroResult<TPerfil> {
  user: UserPublic;
  perfil: TPerfil;
  ativo: boolean;
}

export type CadastroClienteResult = AutocadastroResult<ClientePublic>;
export type CadastroFornecedorResult = AutocadastroResult<FornecedorPublic>;
export type CadastroMembroResult = AutocadastroResult<MembroPublic>;

export interface AceitarConviteResult {
  user: UserPublic;
  perfil: ClientePublic | FornecedorPublic | MembroPublic;
}

export interface ListAutocadastrosQuery {
  perfil?: AutocadastroPerfil;
  page?: number;
  limit?: number;
}

export type AutocadastroListItem =
  | { perfil: 'cliente'; data: ClientePublic }
  | { perfil: 'fornecedor'; data: FornecedorPublic }
  | { perfil: 'membro'; data: MembroPublic };

export interface ListAutocadastrosResult {
  page: number;
  limit: number;
  total: number;
  data: AutocadastroListItem[];
}

export interface GestaoAutocadastroResult {
  perfil: AutocadastroPerfil;
  id: number;
  ativo: boolean;
  user_id: number | null;
}
