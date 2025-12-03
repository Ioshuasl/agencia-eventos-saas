import { DataTypes, Model } from 'sequelize';
import sequelize from '../../config/database';
import { CategoriaFinanceiraInterface, CategoriaFinanceiraCreationAttributes } from '../../interfaces/Financeiro/CategoriaFinanceiraInterface';

class CategoriaFinanceira extends Model<CategoriaFinanceiraInterface, CategoriaFinanceiraCreationAttributes> implements CategoriaFinanceiraInterface {
  public id!: number;
  public nome!: string;
  public descricao!: string | null;
  public ativa!: boolean;
  public readonly created_at!: Date;
  public readonly updated_at!: Date;
}

CategoriaFinanceira.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    nome: { type: DataTypes.STRING, allowNull: false, unique: true },
    descricao: { type: DataTypes.STRING, allowNull: true },
    ativa: { type: DataTypes.BOOLEAN, defaultValue: true },
  },
  {
    sequelize,
    tableName: 'categoria_financeira',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  }
);

export default CategoriaFinanceira;