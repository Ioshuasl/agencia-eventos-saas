import type { FormularioInterface } from "./EventoInterface";

export interface TipoEventoInterface {
  id: number;
  nome: string;
  formularios?: FormularioInterface[]; 
}