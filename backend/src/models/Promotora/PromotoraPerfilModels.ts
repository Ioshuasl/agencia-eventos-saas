import { DataTypes, Model } from 'sequelize';
import sequelize from '../../config/database';
import { PromotoraPerfilInterface } from '../../interfaces/Promotora/PromotoraPerfilInterface';

class PromotoraPerfil extends Model<PromotoraPerfilInterface> implements PromotoraPerfilInterface {
  public promotora_id!: number;
  public perfil_id!: number;
}

PromotoraPerfil.init(
  {
    promotora_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      references: { model: 'promotora', key: 'id' },
      onDelete: 'CASCADE'
    },
    perfil_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      references: { model: 'perfil_promotora', key: 'id' },
      onDelete: 'CASCADE'
    },
  },
  {
    sequelize,
    tableName: 'promotora_perfil',
    timestamps: false,
  }
);

export default PromotoraPerfil;