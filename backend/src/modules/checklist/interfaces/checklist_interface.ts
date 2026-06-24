import type { ChecklistItemAttributes } from './checklist_item_interface.js';



export interface ChecklistAttributes {

  id: number;

  evento_id: number;

  nome: string;

  created_at?: Date;

  updated_at?: Date;

}



export interface ChecklistPublic extends ChecklistAttributes {

  itens: ChecklistItemAttributes[];

}



export interface CreateChecklistInput {

  evento_id: number;

  nome: string;

  itens?: { descricao: string }[];

}



export interface UpdateChecklistInput {

  nome?: string;

}



export interface ListChecklistsFilters {

  evento_id?: number;

}



export interface ChecklistPorEventoResumo {

  total_itens: number;

  concluidos: number;

  pendentes: number;

}



export interface ChecklistPorEventoItem {

  id: number;

  evento_id: number;

  nome: string;

  resumo: ChecklistPorEventoResumo;

  itens: ChecklistItemAttributes[];

}


