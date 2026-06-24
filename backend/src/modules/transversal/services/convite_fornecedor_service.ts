import { AUTOCADASTRO_PERFIL } from '../enum/index.js';

import type { AceitarConviteResult } from '../interfaces/autocadastro_interface.js';

import type { ConviteFornecedorSchema } from '../schemas/convite_fornecedor_schema.js';

import { conviteContaService } from './convite_conta_service.js';

/** IDENT-03 — aceitar convite fornecedor (RF040c) via núcleo IDENT-01. */

export class ConviteFornecedorService {
  aceitar(data: ConviteFornecedorSchema): Promise<AceitarConviteResult> {
    return conviteContaService.aceitar({
      perfil: AUTOCADASTRO_PERFIL.FORNECEDOR,
      perfil_id: data.perfil_id,
      email: data.email,
      senha: data.senha,
      username: data.username,
    });
  }
}

export const conviteFornecedorService = new ConviteFornecedorService();
