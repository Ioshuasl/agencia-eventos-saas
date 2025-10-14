import { DataTypes, Model } from 'sequelize';
import sequelize from '../config/database';
import { FormularioInterface, FormularioCreationInterface } from '../interfaces/FormularioInterface';
import Evento from './EventoModels';

class Formulario extends Model<FormularioInterface, FormularioCreationInterface> implements FormularioInterface {
  public id!: number;
  public evento_id!: number;
  public titulo!: string;
  public descricao!: string | null;
}

Formulario.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    evento_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: Evento,
        key: 'id',
      },
    },
    titulo: {
      type: new DataTypes.STRING(150),
      allowNull: false,
    },
    descricao: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    sequelize,
    tableName: 'formulario',
    timestamps: false,
  }
);

export default Formulario;