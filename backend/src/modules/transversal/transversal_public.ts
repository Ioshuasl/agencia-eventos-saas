export { autocadastroService, AutocadastroService } from './services/autocadastro_service.js';
export { cadastroClienteService, CadastroClienteService } from './services/cadastro_cliente_service.js';
export { cadastroFornecedorService, CadastroFornecedorService } from './services/cadastro_fornecedor_service.js';
export { conviteClienteService, ConviteClienteService } from './services/convite_cliente_service.js';
export { conviteFornecedorService, ConviteFornecedorService } from './services/convite_fornecedor_service.js';
export { gestaoAutocadastroService, GestaoAutocadastroService } from './services/gestao_autocadastro_service.js';
export { conviteContaService, ConviteContaService } from './services/convite_conta_service.js';

export type {
  CadastroClienteInput,
  CadastroFornecedorInput,
  CadastroMembroInput,
  CadastroClienteResult,
  CadastroFornecedorResult,
  CadastroMembroResult,
  AceitarConviteInput,
  AceitarConviteResult,
} from './interfaces/autocadastro_interface.js';

export {
  AUTOCADASTRO_PERFIL,
  AUTOCADASTRO_PERFIL_VALUES,
} from './enum/index.js';
export type { AutocadastroPerfil } from './enum/index.js';

import { cadastroClienteService } from './services/cadastro_cliente_service.js';
import { cadastroFornecedorService } from './services/cadastro_fornecedor_service.js';
import { autocadastroService } from './services/autocadastro_service.js';
import { conviteClienteService } from './services/convite_cliente_service.js';
import { conviteFornecedorService } from './services/convite_fornecedor_service.js';
import { conviteContaService } from './services/convite_conta_service.js';
import type {
  CadastroClienteInput,
  CadastroClienteResult,
  CadastroFornecedorInput,
  CadastroFornecedorResult,
  CadastroMembroInput,
  CadastroMembroResult,
  AceitarConviteInput,
  AceitarConviteResult,
} from './interfaces/autocadastro_interface.js';
import type { ConviteClienteSchema } from './schemas/convite_cliente_schema.js';
import type { ConviteFornecedorSchema } from './schemas/convite_fornecedor_schema.js';

/** API pública do módulo transversal para IDENT-02+ e cross-module. */
export const transversalPublic = {
  cadastrarCliente: (data: CadastroClienteInput): Promise<CadastroClienteResult> =>
    cadastroClienteService.cadastrar(data),
  aceitarConviteCliente: (data: ConviteClienteSchema): Promise<AceitarConviteResult> =>
    conviteClienteService.aceitar(data),
  cadastrarFornecedor: (data: CadastroFornecedorInput): Promise<CadastroFornecedorResult> =>
    cadastroFornecedorService.cadastrar(data),
  aceitarConviteFornecedor: (data: ConviteFornecedorSchema): Promise<AceitarConviteResult> =>
    conviteFornecedorService.aceitar(data),
  cadastrarMembro: (data: CadastroMembroInput): Promise<CadastroMembroResult> =>
    autocadastroService.cadastrarMembro(data),
  aceitarConvite: (data: AceitarConviteInput): Promise<AceitarConviteResult> =>
    conviteContaService.aceitar(data),
};
