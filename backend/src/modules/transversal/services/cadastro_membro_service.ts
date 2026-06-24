import { equipePublic } from '../../equipe/equipe_public.js';
import type { CadastroMembroFotoFiles } from '../../equipe/interfaces/membro_foto_interface.js';
import type {
  CadastroMembroInput,
  CadastroMembroResult,
} from '../interfaces/autocadastro_interface.js';
import { autocadastroService } from './autocadastro_service.js';

/** IDENT-04 — camada membro sobre IDENT-01 (RF011e, RF011e1). */

export class CadastroMembroService {
  async cadastrar(
    data: CadastroMembroInput,
    files?: CadastroMembroFotoFiles,
  ): Promise<CadastroMembroResult> {
    const isPromotora = await equipePublic.isPromotoraFuncao(data.funcao_padrao_id);

    if (isPromotora) {
      equipePublic.assertMinCadastroFotos(files);
    }

    const result = await autocadastroService.cadastrarMembro(data);

    if (isPromotora && files) {
      await equipePublic.saveCadastroFotos(result.perfil.id, files);
      await equipePublic.assertFotosPromotoraComplete(result.perfil.id);
    }

    return result;
  }
}

export const cadastroMembroService = new CadastroMembroService();
