import { DataTypes, Model } from 'sequelize';
import sequelize from '../../config/database';
import { FormularioInterface, FormularioCreationInterface } from '../../interfaces/Formulario/FormularioInterface';
import TipoEvento from '../Evento/TipoEventoModels';

class Formulario extends Model<FormularioInterface, FormularioCreationInterface> implements FormularioInterface {
  public id!: number;
  public tipo_evento_id!: number;
}

Formulario.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    tipo_evento_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: TipoEvento,
        key: 'id',
      },
      defaultValue: 1
    }
  },
  {
    sequelize,
    tableName: 'formulario',
    timestamps: false,
  }
);

export default Formulario;