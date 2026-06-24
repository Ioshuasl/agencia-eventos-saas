import { autocadastroService } from './autocadastro_service.js';

import type {

  CadastroClienteInput,

  CadastroClienteResult,

} from '../interfaces/autocadastro_interface.js';



/** IDENT-02 — camada cliente sobre IDENT-01 (RF001b, RF001c). */

export class CadastroClienteService {

  cadastrar(data: CadastroClienteInput): Promise<CadastroClienteResult> {

    return autocadastroService.cadastrarCliente(data);

  }

}



export const cadastroClienteService = new CadastroClienteService();


