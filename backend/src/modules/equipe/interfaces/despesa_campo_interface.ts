import type { DespesaPublic } from '../../financeiro/interfaces/despesa_interface.js';

/** Despesa de campo exposta ao membro autenticado (RF061). */
export type DespesaCampoPublic = DespesaPublic;

export interface CreateDespesaCampoInput {
  evento_id: number;
  descricao: string;
  valor: number;
  categoria_id?: number | null;
}
