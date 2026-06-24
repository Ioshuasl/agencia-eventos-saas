import type { PaginatedResult } from '../../../shared/utils/pagination.js';
import type { UserActivityLogPublic } from '../../users/users_public.js';
import type { AutocadastroFlags, PortalFlags } from './empresa_config_interface.js';

export interface SegurancaRegras {
  autocadastro: AutocadastroFlags;
  portais: PortalFlags;
}

export interface SegurancaPainelResponse {
  regras: SegurancaRegras;
  logs: PaginatedResult<UserActivityLogPublic>;
}
