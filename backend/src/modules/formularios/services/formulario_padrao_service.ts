import sequelize from '../../../shared/config/database.js';
import { seedFormulariosPadrao } from '../../../shared/database/seeders/seed_formularios_padrao.js';
import { AppError } from '../../../shared/utils/app_error.js';
import {
  buildNomePersonalizadoPadrao,
  type FormularioPadraoTipo,
} from '../catalog/formulario_padrao_catalog.js';
import { FORM_TEMPLATE_TIPO } from '../enum/index.js';
import type {
  FormularioPadraoListResponse,
  PersonalizarFormularioPadraoInput,
} from '../interfaces/formulario_padrao_interface.js';
import type { FormTemplatePublic } from '../interfaces/form_template_interface.js';
import { formTemplateRepository } from '../repositories/form_template_repository.js';

export class FormularioPadraoService {
  async list(): Promise<FormularioPadraoListResponse> {
    await seedFormulariosPadrao();
    const data = await formTemplateRepository.findAllPadroes();
    return { data };
  }

  async personalizar(
    tipo: FormularioPadraoTipo,
    data: PersonalizarFormularioPadraoInput = {},
  ): Promise<FormTemplatePublic> {
    await seedFormulariosPadrao();

    const padrao = await formTemplateRepository.findPadraoByTipo(tipo);
    if (!padrao) {
      throw new AppError(404, 'Formulário padrão não encontrado');
    }

    const nome = data.nome?.trim() || buildNomePersonalizadoPadrao(padrao.nome);

    const personalized = await sequelize.transaction((transaction) =>
      formTemplateRepository.duplicateFrom(
        padrao.id,
        {
          nome,
          nomeSuffix: '',
          tipo: FORM_TEMPLATE_TIPO.CUSTOM,
        },
        transaction,
      ),
    );

    if (!personalized) {
      throw new AppError(404, 'Formulário padrão não encontrado');
    }

    return personalized;
  }
}

export const formularioPadraoService = new FormularioPadraoService();
