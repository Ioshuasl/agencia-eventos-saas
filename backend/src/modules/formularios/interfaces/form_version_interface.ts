import type { FormFieldTipo, FormVersionContextoTipo } from '../enum/index.js';

export interface FormVersionFieldAttributes {
  id: number;
  form_version_id: number;
  label: string;
  tipo: FormFieldTipo;
  obrigatorio: boolean;
  ordem: number;
}

export interface FormVersionFieldInput {
  label: string;
  tipo: FormFieldTipo;
  obrigatorio?: boolean;
  ordem: number;
}

export interface FormVersionAttributes {
  id: number;
  template_id: number;
  versao: number;
  contexto_tipo: FormVersionContextoTipo | null;
  contexto_ref: number | null;
  bloqueada: boolean;
  criado_em?: Date;
}

export interface FormVersionPublic extends FormVersionAttributes {
  campos: FormVersionFieldAttributes[];
}

export interface FormVersionPublishedContext extends FormVersionAttributes {
  template: {
    id: number;
    nome: string;
    tipo: import('../enum/form_template_tipo_enum.js').FormTemplateTipo;
  };
}

export interface CreateFormVersionInput {
  contexto_tipo?: FormVersionContextoTipo;
  contexto_ref?: number;
}

export interface UpdateFormVersionInput {
  contexto_tipo?: FormVersionContextoTipo | null;
  contexto_ref?: number | null;
}
