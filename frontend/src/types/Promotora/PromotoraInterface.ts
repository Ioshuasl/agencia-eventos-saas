import type { ManequimEnum } from "@/enum/ManequimEnum";
import { TipoChavePixEnum } from "../../enum/TipoChavePixEnum";
import { TipoFotoEnum } from "../../enum/TipoFotoEnum"; // <-- Importe o Enum criado
import type { EnderecoInterface } from '../Endereco/EnderecoInterface'; 
import type { EventoAssociadoInterface } from "../Evento/EventoInterface";

export interface ExperienciaAssociada {
  id: number;
  descricao: string;
  PromotoraExperiencia: {
    tempo_em_meses: number | null;
  }
}

// Interface para a foto individual da galeria
export interface PromotoraFotoInterface {
  id: number;
  promotora_id: number;
  url: string;
  tipo: TipoFotoEnum;
}

export interface PromotoraInterface {
  id: number;
  nome: string;
  cpf: string;
  instagram: string;
  telefone: string;
  username: string;
  possui_carro: boolean;
  possui_moto: boolean;
  tipo_chave_pix: TipoChavePixEnum;
  chave_pix: string;
  endereco_id: number;

  data_nascimento: string; 
  foto_url: string | null;

  altura: number; // em cm (ex: 165)
  manequim: ManequimEnum;

  // Novo campo adicionado
  fotos_galeria?: PromotoraFotoInterface[];

  endereco: EnderecoInterface;
  experiencias: ExperienciaAssociada[];

  eventos_alocados?: EventoAssociadoInterface[];
}