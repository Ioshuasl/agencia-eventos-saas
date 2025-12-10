import { ManequimEnum } from "@/enum/ManequimEnum";
import { TipoChavePixEnum } from "../../enum/TipoChavePixEnum";
import { TipoFotoEnum } from "../../enum/TipoFotoEnum";
import { SituacaoPromotoraEnum } from "../../enum/SituacaoPromotoraEnum";
import type { PerfilPromotoraInterface } from "./PerfilPromotoraInterface";  
import type { EnderecoInterface } from '../Endereco/EnderecoInterface'; 
import type { EventoAssociadoInterface } from "../Evento/EventoInterface";

export interface ExperienciaAssociada {
  id: number;
  descricao: string;
  PromotoraExperiencia: {
    tempo_em_meses: number | null;
  }
}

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

  altura: number;
  manequim: ManequimEnum;
  
  // --- NOVOS CAMPOS ---
  situacao: SituacaoPromotoraEnum;
  perfis?: PerfilPromotoraInterface[]; 
  // --------------------

  fotos_galeria?: PromotoraFotoInterface[];
  endereco: EnderecoInterface;
  experiencias: ExperienciaAssociada[];
  eventos_alocados?: EventoAssociadoInterface[];
}