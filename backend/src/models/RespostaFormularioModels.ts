import { DataTypes, Model } from 'sequelize';
import sequelize from '../config/database';
import { RespostaFormularioInterface, RespostaFormularioCreationInterface } from '../interfaces/RespostaFormularioInterface';
import CampoFormulario from './CampoFormularioModels';
import Promotora from './PromotoraModels';
import Evento from './EventoModels';

class RespostaFormulario extends Model<RespostaFormularioInterface, RespostaFormularioCreationInterface> implements RespostaFormularioInterface {
  public id!: number;
  public campo_id!: number;
  public promotora_id!: number;
  public evento_id!: number;
  public resposta!: string;
}

RespostaFormulario.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    campo_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: CampoFormulario,
        key: 'id',
      },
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
    resposta: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
  },
  {
    sequelize,
    tableName: 'resposta_formulario',
    timestamps: false,
  }
);

export default RespostaFormulario;