import { autocadastroService } from './autocadastro_service.js';

import type {
  CadastroFornecedorInput,
  CadastroFornecedorResult,
} from '../interfaces/autocadastro_interface.js';

/** IDENT-03 — camada fornecedor sobre IDENT-01 (RF040a, RF040b). */

export class CadastroFornecedorService {
  cadastrar(data: CadastroFornecedorInput): Promise<CadastroFornecedorResult> {
    return autocadastroService.cadastrarFornecedor(data);
  }
}

export const cadastroFornecedorService = new CadastroFornecedorService();
