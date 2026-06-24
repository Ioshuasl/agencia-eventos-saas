import type {
  FormResponseDetail,
  FormResponseExportRow,
  FormResponseListItem,
  ListFormResponsesFilters,
  ListPendentesParaDiariaInput,
  SubmitFormResponseInput,
} from './interfaces/form_response_interface.js';
import type { FormTemplatePublic } from './interfaces/form_template_interface.js';
import type { FormVersionPublic } from './interfaces/form_version_interface.js';
import { formResponseQueryService } from './services/form_response_query_service.js';
import { formResponseService } from './services/form_response_service.js';
import { formTemplateService } from './services/form_template_service.js';
import { formVersionService } from './services/form_version_service.js';

export { formTemplateService, FormTemplateService } from './services/form_template_service.js';
export { formVersionService, FormVersionService } from './services/form_version_service.js';
export { formResponseService, FormResponseService } from './services/form_response_service.js';

export type {
  FormResponseDetail,
  FormResponseExportRow,
  FormResponseListItem,
  FormularioPendenteItem,
  ListFormResponsesFilters,
  ListPendentesParaDiariaInput,
  SubmitFormResponseInput,
} from './interfaces/form_response_interface.js';

export type {
  CreateFormTemplateInput,
  FormTemplateAttributes,
  FormTemplatePublic,
  ListFormTemplatesFilters,
  UpdateFormTemplateInput,
} from './interfaces/form_template_interface.js';

export type {
  CreateFormVersionInput,
  FormVersionPublic,
  UpdateFormVersionInput,
} from './interfaces/form_version_interface.js';

export {
  FORM_FIELD_TIPO,
  FORM_FIELD_TIPO_VALUES,
  FORM_TEMPLATE_TIPO,
  FORM_TEMPLATE_TIPO_VALUES,
  FORM_VERSION_CONTEXTO_TIPO,
  FORM_VERSION_CONTEXTO_TIPO_VALUES,
} from './enum/index.js';
export type {
  FormFieldTipo,
  FormTemplateTipo,
  FormVersionContextoTipo,
} from './enum/index.js';

export interface FormResponsesPorEventoResumo {
  total: number;
  respostas: FormResponseListItem[];
}

/** API pública do módulo formulários para equipe, eventos, relatórios e demais cross-module. */
export const formulariosPublic = {
  listResponsesForExport: (filters: ListFormResponsesFilters): Promise<FormResponseExportRow[]> =>
    formResponseQueryService.listAllForExport(filters),
  listPendentesParaDiaria: (input: ListPendentesParaDiariaInput) =>
    formResponseQueryService.listPendentesParaDiaria(input),
  listResponsesByEventoId: (eventoId: number): Promise<FormResponsesPorEventoResumo> =>
    formResponseQueryService.listByEventoId(eventoId),
  findVersionByIdOnly: (id: number): Promise<FormVersionPublic> =>
    formVersionService.findByIdOnly(id),
  findTemplateById: (id: number): Promise<FormTemplatePublic> => formTemplateService.findById(id),
  submitResponse: (userId: number, data: SubmitFormResponseInput): Promise<FormResponseDetail> =>
    formResponseService.submit(userId, data),
};
