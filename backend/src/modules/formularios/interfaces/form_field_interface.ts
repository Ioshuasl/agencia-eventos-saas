import type { FormFieldTipo } from '../enum/index.js';

export interface FormFieldAttributes {
  id: number;
  template_id: number;
  label: string;
  tipo: FormFieldTipo;
  obrigatorio: boolean;
  ordem: number;
  created_at?: Date;
  updated_at?: Date;
}

export interface FormFieldInput {
  label: string;
  tipo: FormFieldTipo;
  obrigatorio?: boolean;
  ordem: number;
}
