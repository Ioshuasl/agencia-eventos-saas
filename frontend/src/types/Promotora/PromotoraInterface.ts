import { TipoChavePixEnum } from "../../enum/TipoChavePixEnum";
import type { EnderecoInterface } from '../Endereco/EnderecoInterface'; 

export interface ExperienciaAssociada {
  id: number;
  descricao: string;
  PromotoraExperiencia: {
    tempo_em_meses: number;
  }
}

// Esta interface agora espelha a resposta completa da API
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

  // --- NOVOS CAMPOS ADICIONADOS ---
  data_nascimento: string; // A API retorna a data como string (ex: "1990-10-20")
  foto_url: string | null;

  // --- DADOS RELACIONAIS (ESTAVAM FALTANDO) ---
  endereco: EnderecoInterface;
  experiencias: ExperienciaAssociada[];
}