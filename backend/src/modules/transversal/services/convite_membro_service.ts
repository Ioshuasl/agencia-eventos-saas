import { AUTOCADASTRO_PERFIL } from '../enum/index.js';
import type { AceitarConviteResult } from '../interfaces/autocadastro_interface.js';
import type { ConviteMembroSchema } from '../schemas/convite_membro_schema.js';
import { conviteContaService } from './convite_conta_service.js';

/** IDENT-04 — aceitar convite membro via núcleo IDENT-01. */

export class ConviteMembroService {
  aceitar(data: ConviteMembroSchema): Promise<AceitarConviteResult> {
    return conviteContaService.aceitar({
      perfil: AUTOCADASTRO_PERFIL.MEMBRO,
      perfil_id: data.perfil_id,
      email: data.email,
      senha: data.senha,
      username: data.username,
    });
  }
}

export const conviteMembroService = new ConviteMembroService();
