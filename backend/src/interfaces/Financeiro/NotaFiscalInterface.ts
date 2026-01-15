import { Optional } from 'sequelize';
import { NotaFiscalModeloEnum } from '../../enum/NotaFiscalModeloEnum';
import { NotaFiscalStatusEnum } from '../../enum/NotaFiscalStatusEnum';

/**
 * Interface para os atributos da Nota Fiscal.
 */
export interface NotaFiscalInterface {
  id: number;
  modelo: NotaFiscalModeloEnum;
  status: NotaFiscalStatusEnum;
  
  numero: string | null;
  serie: string | null;
  valor: number | null;
  data_emissao: Date | null;
  url_arquivo: string | null;
  observacao: string | null;
  
  evento_id: number | null;
  
  // Timestamps (opcionais, se você usar timestamps: true no model)
  created_at?: Date;
  updated_at?: Date;
}

/**
 * Interface para criação (ID é opcional)
 */
export interface NotaFiscalCreationInterface extends Optional<NotaFiscalInterface, 'id'> {}