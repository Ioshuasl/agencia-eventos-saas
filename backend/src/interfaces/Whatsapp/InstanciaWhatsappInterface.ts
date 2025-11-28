import { TipoNotificacaoEnum } from "../../enum/TipoNotificacaoEnum";
import { Optional } from 'sequelize';

export interface InstanciaWhatsappInterface {
  id: number;
  nome_api: string;           // Ex: "oppus_financeiro" (O nome real na Evolution)
  numero_telefone: string;    // Ex: "556299999999" (Apenas visual/controle)
  funcoes_vinculadas: TipoNotificacaoEnum[]; // Array de ENUMs que essa instância envia
  ativa: boolean;

  created_at: Date;
  updated_at: Date;
}

export interface InstanciaWhatsappCreationAttributes 
  extends Optional<InstanciaWhatsappInterface, 'id' | 'created_at' | 'updated_at' | 'funcoes_vinculadas'> {}