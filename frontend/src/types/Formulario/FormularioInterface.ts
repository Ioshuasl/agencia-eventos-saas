import type { MomentoEnum } from "@/enum/MomentoEnum";
import type { TipoCampoEnum } from "@/enum/TipoCampoEnum";
interface RespostaAgrupada {
  campo_id: number;
  pergunta: string;
  resposta: string;
}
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
export interface CampoFormularioInterface {
  id: number;
  formulario_id: number;
  label: string;
  tipo_campo: TipoCampoEnum;
  obrigatorio: boolean;
  opcoes?: string[] | null;
  momento_preenchimento?: MomentoEnum[];
}
export interface TipoEventoInterface {
  id: number;
  nome: string;
}

export interface FormularioInterface {
  id: number;
  tipo_evento_id: number;
  campos: CampoFormularioInterface[];
  tipo_evento?: TipoEventoInterface;
  
  respostas_agrupadas_por_promotora?: RespostaPorPromotora[];
}