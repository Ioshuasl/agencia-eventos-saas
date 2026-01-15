import { DataTypes, Model } from 'sequelize';
import sequelize from '../../config/database';
import { NotaFiscalInterface, NotaFiscalCreationInterface } from '../../interfaces/Financeiro/NotaFiscalInterface';

// Enums
import { NotaFiscalModeloEnum } from '../../enum/NotaFiscalModeloEnum';
import { NotaFiscalStatusEnum } from '../../enum/NotaFiscalStatusEnum';

// Models para FK
import Evento from '../Evento/EventoModels';

class NotaFiscal extends Model<NotaFiscalInterface, NotaFiscalCreationInterface> implements NotaFiscalInterface {
  public id!: number;
  public modelo!: NotaFiscalModeloEnum;
  public status!: NotaFiscalStatusEnum;
  
  public numero!: string | null;
  public serie!: string | null;
  public valor!: number | null;
  public data_emissao!: Date | null;
  public url_arquivo!: string | null;
  public observacao!: string | null;
  
  public evento_id!: number | null;

  // Declaração de associação para TypeScript
  declare evento?: Evento;
}

NotaFiscal.init(
  {
    id: { 
      type: DataTypes.INTEGER, 
      autoIncrement: true, 
      primaryKey: true 
    },
    modelo: { 
      type: DataTypes.ENUM(...Object.values(NotaFiscalModeloEnum)), 
      allowNull: false 
    },
    status: { 
      type: DataTypes.ENUM(...Object.values(NotaFiscalStatusEnum)), 
      allowNull: false,
      defaultValue: NotaFiscalStatusEnum.Solicitacao
    },
    numero: { 
      type: DataTypes.STRING(50), 
      allowNull: true 
    },
    serie: { 
      type: DataTypes.STRING(20), 
      allowNull: true 
    },
    valor: { 
      type: DataTypes.DECIMAL(12, 2), 
      allowNull: true 
    },
    data_emissao: { 
      type: DataTypes.DATEONLY, // Geralmente data de emissão não precisa de hora, mas se precisar mude para DATE
      allowNull: true 
    },
    url_arquivo: { 
      type: DataTypes.STRING(255), 
      allowNull: true 
    },
    observacao: { 
      type: DataTypes.TEXT, 
      allowNull: true 
    },
    evento_id: { 
      type: DataTypes.INTEGER, 
      allowNull: true, 
      references: { model: Evento, key: 'id' },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL'
    },
  },
  {
    sequelize,
    tableName: 'nota_fiscal',
    timestamps: true, // Adicionei timestamps para controle de criação/edição
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  }
);

export default NotaFiscal;