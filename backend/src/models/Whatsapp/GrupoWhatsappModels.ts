import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../../config/database';
import { TipoNotificacaoEnum } from '../../enum/TipoNotificacaoEnum';

// 1. Interface principal (Tipagem dos dados que vêm do banco)
export interface GrupoWhatsappInterface {
  id: number;
  nome: string;
  jid: string;
  instancia_id: number | null; // <--- CORREÇÃO: Permite null agora
  tipos_notificacao: TipoNotificacaoEnum[];
  ativo: boolean;
  
  created_at?: Date;
  updated_at?: Date;
}

// 2. Interface de Criação (Define quais campos são OPCIONAIS ao usar .create)
// 'id' é opcional pois é AutoIncrement
// 'ativo' e 'tipos_notificacao' são opcionais pois têm defaultValue
// 'instancia_id' é opcional pois pode ser null
interface GrupoWhatsappCreationAttributes extends Optional<GrupoWhatsappInterface, 'id' | 'ativo' | 'tipos_notificacao' | 'instancia_id'> {}

class GrupoWhatsapp extends Model<GrupoWhatsappInterface, GrupoWhatsappCreationAttributes> implements GrupoWhatsappInterface {
  public id!: number;
  public nome!: string;
  public jid!: string;
  public instancia_id!: number | null; // <--- CORREÇÃO: Permite null
  public tipos_notificacao!: TipoNotificacaoEnum[];
  public ativo!: boolean;

  public readonly created_at!: Date;
  public readonly updated_at!: Date;
}

GrupoWhatsapp.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    nome: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    jid: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
    instancia_id: {
      type: DataTypes.INTEGER,
      allowNull: true, // Já estava true, mas a tipagem do TS precisava do | null
    },
    tipos_notificacao: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: [],
    },
    ativo: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    }
  },
  {
    sequelize,
    tableName: 'grupo_whatsapp',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  }
);

export default GrupoWhatsapp;