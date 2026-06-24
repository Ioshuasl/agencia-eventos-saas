export { empresaConfigService, EmpresaConfigService } from './services/empresa_config_service.js';
export { integracaoConfigService, IntegracaoConfigService } from './services/integracao_config_service.js';
export { INTEGRACAO_PROVEDOR } from './enum/integracao_provedor_enum.js';
export type {
  AutocadastroFlags,
  EmpresaConfigAttributes,
  PortalFlags,
} from './interfaces/empresa_config_interface.js';
export type { IntegracaoProvedor } from './enum/integracao_provedor_enum.js';

import { empresaConfigService } from './services/empresa_config_service.js';
import { integracaoConfigService } from './services/integracao_config_service.js';
import type { IntegracaoProvedor } from './enum/integracao_provedor_enum.js';

/** API pública do módulo configuracoes para NTF-01+ e demais cross-module. */
export const configuracoesPublic = {
  getDecryptedMap: (provedor: IntegracaoProvedor): Promise<Record<string, string>> =>
    integracaoConfigService.getDecryptedMap(provedor),
  isProvedorAtivo: (provedor: IntegracaoProvedor): Promise<boolean> =>
    integracaoConfigService.isProvedorAtivo(provedor),
  resolveAutocadastroAtivo: (perfil: 'cliente' | 'fornecedor' | 'membro'): Promise<boolean> =>
    empresaConfigService.resolveAutocadastroAtivo(perfil),
  getPortalFlags: (): ReturnType<typeof empresaConfigService.getPortalFlags> =>
    empresaConfigService.getPortalFlags(),
};
