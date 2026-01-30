import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../../config/database';
import { TipoNotificacaoEnum } from '../../enum/TipoNotificacaoEnum';

export interface MensagemTemplateInterface {
  id: number;
  tipo: TipoNotificacaoEnum;
  variante: string; // Ex: 'padrao', 'equipe', 'promotora_agora'
  nome: string;
  conteudo: string;
  ativo: boolean;
  created_at?: Date;
  updated_at?: Date;
}

interface MensagemTemplateCreationAttributes extends Optional<MensagemTemplateInterface, 'id' | 'ativo'> {}

class MensagemTemplate extends Model<MensagemTemplateInterface, MensagemTemplateCreationAttributes> implements MensagemTemplateInterface {
  public id!: number;
  public tipo!: TipoNotificacaoEnum;
  public variante!: string;
  public nome!: string;
  public conteudo!: string;
  public ativo!: boolean;

  public readonly created_at!: Date;
  public readonly updated_at!: Date;
}

MensagemTemplate.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    tipo: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    variante: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'padrao',
    },
    nome: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    conteudo: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    ativo: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    }
  },
  {
    sequelize,
    tableName: 'mensagem_templates',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  }
);

export default MensagemTemplate;