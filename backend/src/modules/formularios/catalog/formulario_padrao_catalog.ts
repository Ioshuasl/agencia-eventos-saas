import type { FormFieldInput } from '../interfaces/form_field_interface.js';
import { FORM_FIELD_TIPO, FORM_TEMPLATE_TIPO, type FormTemplateTipo } from '../enum/index.js';

/** Prefixo que identifica templates padrão do sistema (RF022). */
export const FORMULARIO_PADRAO_NOME_PREFIX = '[Padrão]';

export const FORMULARIO_PADRAO_TIPOS = [
  FORM_TEMPLATE_TIPO.ENTRADA,
  FORM_TEMPLATE_TIPO.SAIDA,
  FORM_TEMPLATE_TIPO.RELATORIO,
] as const;

export type FormularioPadraoTipo = (typeof FORMULARIO_PADRAO_TIPOS)[number];

export interface FormularioPadraoCatalogEntry {
  tipo: FormularioPadraoTipo;
  nome: string;
  campos: FormFieldInput[];
}

export const FORMULARIO_PADRAO_CATALOG: FormularioPadraoCatalogEntry[] = [
  {
    tipo: FORM_TEMPLATE_TIPO.ENTRADA,
    nome: `${FORMULARIO_PADRAO_NOME_PREFIX} Formulário de Entrada`,
    campos: [
      { label: 'Nome', tipo: FORM_FIELD_TIPO.TEXTO, obrigatorio: true, ordem: 0 },
      { label: 'CPF', tipo: FORM_FIELD_TIPO.TEXTO, obrigatorio: true, ordem: 1 },
    ],
  },
  {
    tipo: FORM_TEMPLATE_TIPO.SAIDA,
    nome: `${FORMULARIO_PADRAO_NOME_PREFIX} Formulário de Saída`,
    campos: [
      { label: 'Observações', tipo: FORM_FIELD_TIPO.TEXTO, obrigatorio: false, ordem: 0 },
    ],
  },
  {
    tipo: FORM_TEMPLATE_TIPO.RELATORIO,
    nome: `${FORMULARIO_PADRAO_NOME_PREFIX} Relatório`,
    campos: [
      { label: 'Resumo', tipo: FORM_FIELD_TIPO.TEXTO, obrigatorio: true, ordem: 0 },
    ],
  },
];

export function isFormularioPadraoTipo(value: string): value is FormularioPadraoTipo {
  return (FORMULARIO_PADRAO_TIPOS as readonly string[]).includes(value);
}

export function buildNomePersonalizadoPadrao(nomePadrao: string): string {
  const base = nomePadrao.startsWith(FORMULARIO_PADRAO_NOME_PREFIX)
    ? nomePadrao.slice(FORMULARIO_PADRAO_NOME_PREFIX.length).trim()
    : nomePadrao.trim();
  return `${base} (personalizado)`;
}

export function isFormTemplateTipoPadrao(tipo: FormTemplateTipo): tipo is FormularioPadraoTipo {
  return isFormularioPadraoTipo(tipo);
}
