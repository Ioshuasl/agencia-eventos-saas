import type { UfSigla } from '../enum/index.js';

export interface EnderecoAttributes {
  id: number;
  cep: string;
  logradouro: string;
  numero: string;
  complemento: string | null;
  bairro: string;
  cidade: string;
  uf: UfSigla;
  created_at?: Date;
  updated_at?: Date;
}

export interface CreateEnderecoInput {
  cep: string;
  logradouro: string;
  numero: string;
  complemento?: string | null;
  bairro: string;
  cidade: string;
  uf: UfSigla;
}

export type UpdateEnderecoInput = Partial<CreateEnderecoInput>;
