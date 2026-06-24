export interface ChecklistItemAttributes {

  id: number;

  checklist_id: number;

  descricao: string;

  concluido: boolean;

  concluido_por: number | null;

  concluido_em: Date | null;

  created_at?: Date;

  updated_at?: Date;

}



export interface CreateChecklistItemInput {

  descricao: string;

}



export interface UpdateChecklistItemInput {

  descricao?: string;

}


