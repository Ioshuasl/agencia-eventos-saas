import type { FormFieldTipo, FormVersionContextoTipo } from '../enum/index.js';
import type { FormTemplateTipo } from '../enum/form_template_tipo_enum.js';

export interface FormResponseAttributes {
  id: number;
  form_version_id: number;
  evento_id: number;
  diaria_id: number | null;
  ponto_id: number | null;
  user_id: number;
  enviado_em?: Date;
}

export interface FormResponseItemAttributes {
  id: number;
  response_id: number;
  field_id: number;
  valor_texto: string | null;
  valor_numero: number | null;
  valor_data: string | null;
  valor_booleano: boolean | null;
  valor_imagem_url: string | null;
}

export interface FormResponseItemInput {
  field_id: number;
  valor_texto?: string | null;
  valor_numero?: number | null;
  valor_data?: string | null;
  valor_booleano?: boolean | null;
  valor_imagem_url?: string | null;
}

export interface SubmitFormResponseInput {
  form_version_id: number;
  evento_id: number;
  diaria_id?: number | null;
  ponto_id?: number | null;
  itens: FormResponseItemInput[];
}

export interface FormResponseListItem {
  id: number;
  form_version_id: number;
  template_id: number;
  template_nome: string;
  template_tipo: FormTemplateTipo;
  evento_id: number;
  diaria_id: number | null;
  ponto_id: number | null;
  user_id: number;
  enviado_em: string;
}

export interface FormResponseCampoPreenchido {
  field_id: number;
  label: string;
  tipo: FormFieldTipo;
  valor: string | number | boolean | null;
  valor_imagem_url: string | null;
}

export interface FormResponseDetail {
  id: number;
  form_version_id: number;
  versao: number;
  template: {
    id: number;
    nome: string;
    tipo: FormTemplateTipo;
  };
  evento_id: number;
  diaria_id: number | null;
  ponto_id: number | null;
  user_id: number;
  enviado_em: string;
  campos_preenchidos: FormResponseCampoPreenchido[];
  ponto: {
    id: number;
    foto_url: string | null;
    registrado_em: string;
  } | null;
}

export interface FormResponsePorDiariaGroup {
  diaria_id: number | null;
  diaria_data: string | null;
  respostas: FormResponseListItem[];
}

export interface ListFormResponsesFilters {
  evento_id?: number;
  user_id?: number;
  diaria_id?: number;
  template_tipo?: FormTemplateTipo;
  data_inicio?: string;
  data_fim?: string;
}

export interface FormularioPendenteItem {
  form_version_id: number;
  versao: number;
  template_id: number;
  template_nome: string;
  template_tipo: FormTemplateTipo;
  contexto_tipo: FormVersionContextoTipo | null;
  contexto_ref: number | null;
}

export interface ListPendentesParaDiariaInput {
  diaria_id: number;
  evento_id: number;
  user_id: number;
  pontos_registrados: string[];
}

export interface FormResponseExportRow {
  resposta_id: number;
  template_nome: string;
  template_tipo: string;
  evento_id: number;
  diaria_id: number | null;
  ponto_id: number | null;
  user_id: number;
  enviado_em: string;
  campo_label: string;
  campo_tipo: string;
  valor: string;
}
