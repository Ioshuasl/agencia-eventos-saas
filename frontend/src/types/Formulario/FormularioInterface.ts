// types/Formulario/FormularioInterface.ts

import type { MomentoEnum } from "@/enum/MomentoEnum";
import type { TipoCampoEnum } from "@/enum/TipoCampoEnum";

// --- INTERFACES PARA RESPOSTAS AGRUPADAS ---
// (Mantidas, pois estão corretas)
interface RespostaAgrupada {
  campo_id: number;
  pergunta: string;
  resposta: string;
}
// ... (outras interfaces de agrupamento) ...
interface DiaRespondido {
  dia_trabalho_id: number;
  respostas: RespostaAgrupada[];
}
interface RespostaPorPromotora {
  promotora: {
    id: number;
    nome: string;
  };
  dias_respondidos: {
    [data: string]: DiaRespondido;
  };
}

// --- INTERFACE PRINCIPAL DO CAMPO ---
// (Mantida)
export interface CampoFormularioInterface {
  id: number;
  formulario_id: number;
  label: string;
  tipo_campo: TipoCampoEnum;
  obrigatorio: boolean;
  opcoes?: string[] | null;
  momento_preenchimento?: MomentoEnum[];
}

// --- (INÍCIO DA CORREÇÃO) ---
// Adicionada a interface para o objeto aninhado
export interface TipoEventoInterface {
  id: number;
  nome: string;
}
// --- (FIM DA CORREÇÃO) ---


// --- INTERFACE PRINCIPAL DO FORMULÁRIO (PARA RESPOSTA DA API) ---

export interface FormularioInterface {
  id: number;
  tipo_evento_id: number; //
  titulo: string;
  descricao: string | null;
  campos: CampoFormularioInterface[];
  
  // --- (INÍCIO DA CORREÇÃO) ---
  // Adicionado o objeto opcional que vem da API
  tipo_evento?: TipoEventoInterface;
  // --- (FIM DA CORREÇÃO) ---
  
  respostas_agrupadas_por_promotora?: RespostaPorPromotora[]; //
}