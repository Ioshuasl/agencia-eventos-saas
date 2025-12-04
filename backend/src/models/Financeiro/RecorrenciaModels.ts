import { DataTypes, Model } from 'sequelize';
import sequelize from '../../config/database';
import { UnidadeTempoEnum } from '../../enum/UnidadeTempoEnum';
import LancamentoFinanceiro from './LancamentoFinanceiroModels';
import { RecorrenciaCreationAttributes, RecorrenciaInterface } from '../../interfaces/Financeiro/RecorrenciaInterface';

class Recorrencia extends Model<RecorrenciaInterface, RecorrenciaCreationAttributes> implements RecorrenciaInterface {
  public id!: number;
  public descricao!: string;
  public intervalo_recorrencia!: number;
  public unidade_tempo!: UnidadeTempoEnum;
  public valor_base!: number;
  public data_inicio!: Date;
  public data_fim!: Date | null;
  public total_ocorrencias!: number | null;
  public ativa!: boolean;
  
  public readonly created_at!: Date;
  public readonly updated_at!: Date;

  // Associações
  declare lancamentos?: LancamentoFinanceiro[];
}

Recorrencia.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    descricao: { type: DataTypes.STRING, allowNull: false },
    
    // Configuração Flexível da Recorrência
    intervalo_recorrencia: { 
      type: DataTypes.INTEGER, 
      allowNull: false, 
      defaultValue: 1,
      comment: 'Número do intervalo. Ex: 5 (para a cada 5 dias)' 
    },
    unidade_tempo: { 
      type: DataTypes.ENUM(...Object.values(UnidadeTempoEnum)), 
      allowNull: false,
      defaultValue: UnidadeTempoEnum.MESES 
    },

    valor_base: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
    data_inicio: { type: DataTypes.DATEONLY, allowNull: false },
    data_fim: { type: DataTypes.DATEONLY, allowNull: true },
    total_ocorrencias: { type: DataTypes.INTEGER, allowNull: true },
    
    ativa: { type: DataTypes.BOOLEAN, defaultValue: true }
  },
  {
    sequelize,
    tableName: 'recorrencia',
    timestamps: true, // Cria created_at e updated_at
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  }
);

export default Recorrencia;