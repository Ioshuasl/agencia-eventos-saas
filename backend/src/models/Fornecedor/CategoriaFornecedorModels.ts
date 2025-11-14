import { DataTypes, Model } from 'sequelize';
import sequelize from '../../config/database';
import { CategoriaFornecedorInterface, CategoriaFornecedorCreationInterface } from '../../interfaces/Fornecedor/CategoriaFornecedorInterface';

class CategoriaFornecedor extends Model<CategoriaFornecedorInterface, CategoriaFornecedorCreationInterface> implements CategoriaFornecedorInterface {
  public id!: number;
  public nome!: string;
}

CategoriaFornecedor.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    nome: {
      type: new DataTypes.STRING(100),
      allowNull: false,
      unique: true, // Importante: Garante que não haja categorias duplicadas
    },
  },
  {
    sequelize,
    tableName: 'categoria_fornecedor',
    timestamps: false, // Mantendo o padrão dos seus outros modelos
  }
);

export default CategoriaFornecedor;