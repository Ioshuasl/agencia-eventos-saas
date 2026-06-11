/** Tag/categoria de colaborador (`membro_tags`). */
export interface MembroTagAttributes {
  id: number;
  nome: string;
  created_at?: Date;
  updated_at?: Date;
}

export interface CreateMembroTagInput {
  nome: string;
}

export interface ListMembroTagsFilters {
  search?: string;
}
