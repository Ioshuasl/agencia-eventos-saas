// src/types/AjusteDiaria/AjusteDiariaInterface.ts

import { AjusteDiariaTipoEnum } from "@/enum/AjusteDiariaTipoEnum";

/**
 * Interface completa de um Ajuste de Diária.
 * Corresponde ao modelo `AjusteDiariaModels.ts` no backend.
 *
 */
export interface AjusteDiariaInterface {
  id: number;
  dia_trabalho_id: number;
  tipo: AjusteDiariaTipoEnum; //
  descricao: string; //
  valor: number; //
  createdAt: string; // O backend adiciona 'timestamps: true'
}

/**
 * Interface para o payload de CRIAÇÃO de um novo ajuste.
 * Corresponde ao `createAjusteBodySchema` em `AjusteDiariaSchema.ts`.
 *
 */
export type AjusteDiariaCreationData = {
  tipo: AjusteDiariaTipoEnum; //
  descricao: string; //
  valor: number; //
}