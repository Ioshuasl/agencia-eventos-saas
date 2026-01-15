// src/types/Financeiro/NotaFiscalInterface.ts

import type { NotaFiscalModeloEnum } from "@/enum/NotaFiscalModeloEnum";
import type { NotaFiscalStatusEnum } from "@/enum/NotaFiscalStatusEnum";

/**
 * Interface principal da Nota Fiscal vinda da API
 */
export interface NotaFiscalInterface {
  id: number;
  modelo: NotaFiscalModeloEnum;
  status: NotaFiscalStatusEnum;
  
  numero: string | null;
  serie: string | null;
  valor: number | null;
  data_emissao: string | null; // API retorna string ISO
  url_arquivo: string | null;
  observacao: string | null;
  
  evento_id: number | null;
  
  // Associações (Includes)
  evento?: {
    id: number;
    codigo: string;
    // nome: string; // ❌ REMOVIDO: Não existe no banco
    
    cliente?: {
      id: number;
      nome_fantasia: string;
    };
    
    // ✅ ADICIONADO: Para mostrar do que se trata o evento
    tipo_evento?: {
      id: number;
      nome: string;
    };
  };

  created_at?: string;
  updated_at?: string;
}

/**
 * Filtros para a listagem (Query Params)
 */
export interface NotaFiscalFilters {
  evento_id?: number | string;
  numero?: string;
  status?: NotaFiscalStatusEnum | string;
  data_inicio?: string;
  data_fim?: string;
}