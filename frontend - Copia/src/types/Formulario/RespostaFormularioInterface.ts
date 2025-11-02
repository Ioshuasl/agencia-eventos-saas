import { type PromotoraInterface } from '../Promotora/PromotoraInterface';

export interface RespostaFormularioInterface {
  id: number;
  campo_id: number;
  promotora_id: number;
  evento_id: number;
  resposta: string;
  promotora?: Pick<PromotoraInterface, 'id' | 'nome'>; // Usa 'Pick' para pegar apenas alguns campos
}