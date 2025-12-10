import { DataTypes, Model } from 'sequelize';
import sequelize from '../../config/database';
import { PerfilPromotoraInterface, PerfilPromotoraCreationInterface } from '../../interfaces/Promotora/PerfilPromotoraInterface';

class PerfilPromotora extends Model<PerfilPromotoraInterface, PerfilPromotoraCreationInterface> implements PerfilPromotoraInterface {
  public id!: number;
  public nome!: string;
}

PerfilPromotora.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    nome: {
      type: new DataTypes.STRING(100),
      allowNull: false,
      unique: true,
    },
  },
  {
    sequelize,
    tableName: 'perfil_promotora',
    timestamps: false,
  }
);

export default PerfilPromotora;