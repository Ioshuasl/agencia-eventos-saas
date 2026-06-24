import type { PlanoContasTipo } from '../enum/index.js';



export interface PlanoContasCategoriaAttributes {

  id: number;

  nome: string;

  tipo: PlanoContasTipo;

  codigo: string | null;

  pai_id: number | null;

  ativo: boolean;

  created_at?: Date;

  updated_at?: Date;

}



export interface PlanoContasCategoriaTree extends PlanoContasCategoriaAttributes {

  filhos?: PlanoContasCategoriaTree[];

}



export interface CreatePlanoContasCategoriaInput {

  nome: string;

  tipo: PlanoContasTipo;

  codigo?: string | null;

  pai_id?: number | null;

  ativo?: boolean;

}



export interface UpdatePlanoContasCategoriaInput {

  nome?: string;

  tipo?: PlanoContasTipo;

  codigo?: string | null;

  pai_id?: number | null;

  ativo?: boolean;

}



export interface ListPlanoContasCategoriasFilters {

  tipo?: PlanoContasTipo;

  ativo?: boolean;

}

