import { DataTypes, Model, ModelAttributes } from 'sequelize';
import sequelize from '../../config/database';
import { SequenciaInterface } from '../../interfaces/Sequencia/SequenciaInterface';

class Sequencia extends Model<SequenciaInterface> implements SequenciaInterface {
  public nome!: string;
  public proximo_valor!: number;
}

const attributes: ModelAttributes<Sequencia, SequenciaInterface> = {
  nome: {
    type: DataTypes.STRING(50),
    primaryKey: true,
    allowNull: false,
  },
  proximo_valor: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 1,
  },
};

Sequencia.init(attributes, {
  sequelize,
  tableName: 'sequencia',
  timestamps: false,
});

export default Sequencia;