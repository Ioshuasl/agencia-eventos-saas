import type { FormTemplateTipo } from '../enum/index.js';
import type { FormFieldAttributes, FormFieldInput } from './form_field_interface.js';

export interface FormTemplateAttributes {
  id: number;
  nome: string;
  tipo: FormTemplateTipo;
  ativo: boolean;
  created_at?: Date;
  updated_at?: Date;
}

export interface FormTemplatePublic extends FormTemplateAttributes {
  campos: FormFieldAttributes[];
}

export interface CreateFormTemplateInput {
  nome: string;
  tipo: FormTemplateTipo;
  ativo?: boolean;
  campos?: FormFieldInput[];
}

export interface UpdateFormTemplateInput {
  nome?: string;
  tipo?: FormTemplateTipo;
  ativo?: boolean;
  campos?: FormFieldInput[];
}

export interface ListFormTemplatesFilters {
  search?: string;
  ativo?: boolean;
}
