import { DataTypes, Model } from 'sequelize';
import sequelize from '../config/database';
import { FornecedorInterface, FornecedorCreationInterface } from '../interfaces/FornecedorInterface';
import Endereco from './EnderecoModels'; // Importamos o model Endereco para a associação

class Fornecedor extends Model<FornecedorInterface, FornecedorCreationInterface> implements FornecedorInterface {
  public id!: number;
  public nome!: string;
  public cnpj!: string;
  public telefone!: string;
  public endereco_id!: number;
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
  },
  {
    sequelize,
    tableName: 'fornecedor',
    timestamps: false, // A tabela 'fornecedor' não possui os campos created_at e updated_at
  }
);

export default Fornecedor;