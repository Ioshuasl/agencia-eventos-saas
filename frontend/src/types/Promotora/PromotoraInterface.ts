import { TipoChavePixEnum } from "../../enum/TipoChavePixEnum";

export interface ExperienciaAssociada {
  id: number;
  descricao: string;
  promotora_experiencia: {
    tempo_em_meses: number;
  }
}

// Esta interface espelha a estrutura de dados da promotora no backend.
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
}