import { DataTypes, Model } from 'sequelize';
import sequelize from '../../config/database';
import { PromotoraExperienciaInterface } from '../../interfaces/Promotora/PromotoraExperienciaInterface';

class PromotoraExperiencia extends Model<PromotoraExperienciaInterface> implements PromotoraExperienciaInterface {
  public promotora_id!: number;
  public experiencia_id!: number;
  public tempo_em_meses!: number | null;
}

PromotoraExperiencia.init(
  {
    promotora_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      references: { model: 'promotora', key: 'id' },
    },
    experiencia_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      references: { model: 'experiencia', key: 'id' },
    },
    tempo_em_meses: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
  },
  {
    sequelize,
    tableName: 'promotora_experiencia',
    timestamps: false,
  }
);

export default PromotoraExperiencia;