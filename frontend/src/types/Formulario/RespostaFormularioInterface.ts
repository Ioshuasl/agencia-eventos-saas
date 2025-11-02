// types/RespostaFormularioInterface.ts

import { type PromotoraInterface } from '../Promotora/PromotoraInterface';
import { type CampoFormularioInterface } from './CampoFormularioInterface';

/**
 * Interface para uma Resposta de Formulário.
 * (Refatorado para alinhar com o backend)
 */
export interface RespostaFormularioInterface {
  id: number;
  campo_id: number;
  dia_trabalho_id: number; // <-- ALTERADO (era promotora_id e evento_id)
  resposta: string;
  
  // Opcional: Incluir o campo e a promotora se a API os retornar
  campo?: Pick<CampoFormularioInterface, 'id' | 'label' | 'tipo_campo'>;
  promotora?: Pick<PromotoraInterface, 'id' | 'nome'>; //
}