import { DataTypes, Model } from 'sequelize';
import sequelize from '../../config/database';
import { FornecedorInterface, FornecedorCreationInterface } from '../../interfaces/Fornecedor/FornecedorInterface';
import Endereco from '../Endereco/EnderecoModels';
import CategoriaFornecedor from './CategoriaFornecedorModels';

class Fornecedor extends Model<FornecedorInterface, FornecedorCreationInterface> implements FornecedorInterface {
  public id!: number;
  public nome!: string;
  public cnpj!: string;
  public telefone!: string;
  public endereco_id!: number;
  public categoriaFornecedor_id!: number;
}

Fornecedor.init(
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
    cnpj: {
      type: new DataTypes.STRING(20),
      allowNull: false,
      unique: true,
    },
    telefone: {
      type: new DataTypes.STRING(20),
      allowNull: false,
    },
    endereco_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: Endereco,
        key: 'id',
      },
    },
    categoriaFornecedor_id: { 
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: CategoriaFornecedor,
        key: 'id',
      },
      onDelete: 'RESTRICT',
      onUpdate: 'CASCADE',
    },
  },
  {
    sequelize,
    tableName: 'fornecedor',
    timestamps: false, 
  }
);

export default Fornecedor;