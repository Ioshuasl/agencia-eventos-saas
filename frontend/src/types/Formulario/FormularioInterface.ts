// --- INTERFACES PARA RESPOSTAS AGRUPADAS ---
// (Baseado na lógica de findFormularioById no FormularioController.ts)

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
    [data: string]: DiaRespondido; // Chave é a data (ex: "2025-10-24")
  };
}

// --- INTERFACE PRINCIPAL DO CAMPO ---

export interface CampoFormularioInterface {
  id: number;
  formulario_id: number;
  label: string;
  tipo_campo: string;
  obrigatorio: boolean;
  opcoes?: string[] | null;
  // 'ordem' não foi incluída pois não está no 'include' do findFormularioById
}

// --- INTERFACE PRINCIPAL DO FORMULÁRIO (PARA RESPOSTA DA API) ---

export interface FormularioInterface {
  id: number;
  evento_id: number;
  titulo: string;
  descricao: string | null;
  campos: CampoFormularioInterface[];
  
  // Campo gerado pelo backend em findFormularioById
  respostas_agrupadas_por_promotora?: RespostaPorPromotora[]; 
}