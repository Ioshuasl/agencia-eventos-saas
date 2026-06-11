import type { MembroTipo, PixTipo } from '../enum/index.js';

/** Extensão de perfil operacional / freelancer ligada a `users`. */
export interface MembroAttributes {
  id: number;
  user_id: number | null;
  nome: string;
  cpf: string;
  telefone: string | null;
  tipo: MembroTipo;
  funcao_padrao_id: number | null;
  observacoes: string | null;
  endereco_id: number | null;
  ativo: boolean;
  pix_chave: string | null;
  pix_tipo: PixTipo | null;
  banco: string | null;
  agencia: string | null;
  conta: string | null;
  created_at?: Date;
  updated_at?: Date;
}
