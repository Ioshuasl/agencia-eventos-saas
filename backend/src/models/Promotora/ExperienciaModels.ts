import { DataTypes, Model } from 'sequelize';
import sequelize from '../../config/database';
import { ExperienciaInterface, ExperienciaCreationInterface } from '../../interfaces/Promotora/ExperienciaInterface';

class Experiencia extends Model<ExperienciaInterface, ExperienciaCreationInterface> implements ExperienciaInterface {
  public id!: number;
  public descricao!: string;
}

Experiencia.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    descricao: {
      type: new DataTypes.STRING(150),
      allowNull: false,
      unique: true,
    },
  },
  {
    sequelize,
    tableName: 'experiencia',
    timestamps: false,
  }
);

export default Experiencia;