import { userActivityLogService } from '../../users/users_public.js';
import type { SegurancaPainelResponse } from '../interfaces/seguranca_interface.js';
import type { GetSegurancaPainelQuerySchema } from '../schemas/seguranca_schema.js';
import { empresaConfigService } from './empresa_config_service.js';

export class SegurancaService {
  async getPainel(query: GetSegurancaPainelQuerySchema): Promise<SegurancaPainelResponse> {
    const [autocadastro, portais, logs] = await Promise.all([
      empresaConfigService.getAutocadastroFlags(),
      empresaConfigService.getPortalFlags(),
      userActivityLogService.list({
        page: query.logs_page,
        limit: query.logs_limit,
      }),
    ]);

    return {
      regras: { autocadastro, portais },
      logs,
    };
  }
}

export const segurancaService = new SegurancaService();
