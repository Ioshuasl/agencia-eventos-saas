import { AUTOCADASTRO_PERFIL } from '../enum/index.js';

import type { AceitarConviteResult } from '../interfaces/autocadastro_interface.js';

import type { ConviteClienteSchema } from '../schemas/convite_cliente_schema.js';

import { conviteContaService } from './convite_conta_service.js';



/** IDENT-02 — aceitar convite cliente (RF001d) via núcleo IDENT-01. */

export class ConviteClienteService {

  aceitar(data: ConviteClienteSchema): Promise<AceitarConviteResult> {

    return conviteContaService.aceitar({

      perfil: AUTOCADASTRO_PERFIL.CLIENTE,

      perfil_id: data.perfil_id,

      email: data.email,

      senha: data.senha,

      username: data.username,

    });

  }

}



export const conviteClienteService = new ConviteClienteService();


