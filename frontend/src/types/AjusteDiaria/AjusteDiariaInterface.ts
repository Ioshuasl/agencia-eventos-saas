import { AjusteDiariaTipoEnum } from "@/enum/AjusteDiariaTipoEnum";

/**
 * Interface completa de um Ajuste de Diária.
 */
export interface AjusteDiariaInterface {
  id: number;
  dia_trabalho_id: number;
  tipo: AjusteDiariaTipoEnum;
  descricao: string;
  valor: number;
  comprovante_url: string | null; // <--- Novo campo vindo da API
  createdAt: string;
}

/**
 * Interface para o payload de CRIAÇÃO.
 */
export type AjusteDiariaCreationData = {
  tipo: AjusteDiariaTipoEnum;
  descricao: string;
  valor: number;
  comprovante?: File; // <--- Novo campo para upload
}