import { DataTypes, Model } from 'sequelize';
import sequelize from '../../config/database';
import { RegistroPontoInterface, RegistroPontoCreationInterface } from '../../interfaces/Evento/RegistroPontoInterface';
import { TipoRegistroEnum } from '../../enum/TipoRegistroEnum';
import Promotora from '../Promotora/PromotoraModels';
import Evento from './EventoModels';

class RegistroPonto extends Model<RegistroPontoInterface, RegistroPontoCreationInterface> implements RegistroPontoInterface {
  public id!: number;
  public promotora_id!: number;
  public evento_id!: number;
  public hora_registro!: Date;
  public tipo_registro!: TipoRegistroEnum;
  public localizacao!: string;
  public foto_url!: string | null; // <--- NOVO CAMPO
  public readonly data_criacao!: Date;

  declare promotora?: Promotora;
  declare evento?: Evento;
}

RegistroPonto.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    promotora_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: Promotora,
        key: 'id',
      },
    },
    evento_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: Evento,
        key: 'id',
      },
    },
    hora_registro: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    tipo_registro: {
      type: DataTypes.ENUM(...Object.values(TipoRegistroEnum)),
      allowNull: false,
    },
    localizacao: {
      type: new DataTypes.STRING(150),
      allowNull: false,
    },
    foto_url: { // <--- CONFIGURAÇÃO DO NOVO CAMPO
      type: new DataTypes.STRING(255),
      allowNull: true,
    },
    data_criacao: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize,
    tableName: 'registro_ponto',
    timestamps: true,
    createdAt: 'data_criacao',
    updatedAt: false,
  }
);

export default RegistroPonto;