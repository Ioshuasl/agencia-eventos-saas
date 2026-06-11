/** Item do checklist diário pessoal (`user_checklist_diario`). */
export interface UserChecklistDiarioAttributes {
  id: number;
  user_id: number;
  data: string;
  descricao: string;
  concluido: boolean;
  concluido_em: Date | null;
  created_at?: Date;
  updated_at?: Date;
}

export interface CreateChecklistDiarioInput {
  data: string;
  descricao: string;
  concluido?: boolean;
}

export interface UpdateChecklistDiarioInput {
  data?: string;
  descricao?: string;
  concluido?: boolean;
}

export interface ListChecklistDiarioFilters {
  user_id: number;
  data?: string;
  concluido?: boolean;
}
