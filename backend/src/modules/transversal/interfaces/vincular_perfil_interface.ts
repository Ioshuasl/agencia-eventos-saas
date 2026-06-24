import type { ClientePublic } from '../../clientes/clientes_public.js';
import type { MembroPublic } from '../../equipe/equipe_public.js';
import type { FornecedorPublic } from '../../fornecedores/fornecedores_public.js';
import type { UserPublic } from '../../users/users_public.js';
import type { AutocadastroPerfil } from '../enum/index.js';

export interface VincularPerfilInput {
  perfil: AutocadastroPerfil;
  perfil_id: number;
}

export interface CriarEVincularPerfilInput extends VincularPerfilInput {
  email: string;
  senha: string;
  username?: string | null;
  ativo?: boolean;
}

export interface VincularPerfilResult {
  user: UserPublic;
  perfil: ClientePublic | FornecedorPublic | MembroPublic;
}

export interface PerfilVinculoRecord {
  id: number;
  ativo: boolean;
  user_id: number | null;
}
