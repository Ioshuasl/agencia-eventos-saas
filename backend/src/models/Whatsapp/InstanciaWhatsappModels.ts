import { DataTypes, Model } from 'sequelize';
import sequelize from '../../config/database';
import { TipoNotificacaoEnum } from '../../enum/TipoNotificacaoEnum';
import { InstanciaWhatsappInterface, InstanciaWhatsappCreationAttributes } from '../../interfaces/Whatsapp/InstanciaWhatsappInterface';


class InstanciaWhatsapp extends Model<InstanciaWhatsappInterface, InstanciaWhatsappCreationAttributes> implements InstanciaWhatsappInterface {
  public id!: number;
  public nome_api!: string;
  public numero_telefone!: string;
  public funcoes_vinculadas!: TipoNotificacaoEnum[];
  public ativa!: boolean;
  public readonly created_at!: Date;
  public readonly updated_at!: Date;
}

InstanciaWhatsapp.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    nome_api: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
    numero_telefone: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    funcoes_vinculadas: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: [],
    },
    ativa: {
      type: DataTypes.BOOLEAN,
      defaultValue: true
    },
    created_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
    },
    updated_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize,
    tableName: 'instancia_whatsapp',
    timestamps: true,
    createdAt: 'created_at', 
    updatedAt: 'updated_at',
  }
);

export default InstanciaWhatsapp;