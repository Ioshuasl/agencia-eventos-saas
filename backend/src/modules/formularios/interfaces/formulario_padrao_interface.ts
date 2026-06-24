import type { FormularioPadraoTipo } from '../catalog/formulario_padrao_catalog.js';
import type { FormTemplatePublic } from './form_template_interface.js';

export interface FormularioPadraoListResponse {
  data: FormTemplatePublic[];
}

export interface PersonalizarFormularioPadraoInput {
  nome?: string;
}

export interface PersonalizarFormularioPadraoParams {
  tipo: FormularioPadraoTipo;
}
