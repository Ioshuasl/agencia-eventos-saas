import { DataTypes, Model } from 'sequelize';
import sequelize from '../../config/database';
import { UniformeInterface, UniformeCreationInterface } from '../../interfaces/Evento/UniformeInterface';

class Uniforme extends Model<UniformeInterface, UniformeCreationInterface> implements UniformeInterface {
  public id!: number;
  public nome!: string;
  public foto_url!: string | null;
  public parte_superior!: string | null;
  public parte_inferior!: string | null;
  public calcados!: string | null;
  public beleza_acessorios!: string | null;
}

Uniforme.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    nome: {
      type: new DataTypes.STRING(150),
      allowNull: false,
    },
    foto_url: {
      type: new DataTypes.STRING(255),
      allowNull: true,
    },
    parte_superior: {
      type: new DataTypes.STRING(500),
      allowNull: true,
    },
    parte_inferior: {
      type: new DataTypes.STRING(500),
      allowNull: true,
    },
    calcados: {
      type: new DataTypes.STRING(500),
      allowNull: true,
    },
    beleza_acessorios: {
      type: new DataTypes.STRING(500),
      allowNull: true,
    },
  },
  {
    sequelize,
    tableName: 'uniforme',
    timestamps: false,
  }
);

export default Uniforme;