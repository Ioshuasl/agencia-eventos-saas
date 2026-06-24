import type { IntegracaoProvedor } from '../enum/integracao_provedor_enum.js';

export interface IntegracaoConfigAttributes {
  id: number;
  provedor: IntegracaoProvedor;
  chave: string;
  valor: string;
  ativo: boolean;
  updated_at?: Date;
}

export interface IntegracaoConfigItemPublic {
  id: number;
  chave: string;
  valor: string;
  ativo: boolean;
  updated_at: string;
}

export interface IntegracaoProvedorGrupo {
  provedor: IntegracaoProvedor;
  ativo: boolean;
  chaves: IntegracaoConfigItemPublic[];
}

export interface IntegracaoConfigListResponse {
  integracoes: IntegracaoProvedorGrupo[];
}

export interface UpsertIntegracaoConfigInput {
  provedor: IntegracaoProvedor;
  chave: string;
  valor?: string;
  ativo: boolean;
}

export interface UpsertIntegracaoConfigBatchInput {
  integracoes: UpsertIntegracaoConfigInput[];
}
