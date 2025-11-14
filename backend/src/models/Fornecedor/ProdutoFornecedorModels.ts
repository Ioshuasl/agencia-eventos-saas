import { DataTypes, Model } from 'sequelize';
import sequelize from '../../config/database';
import { ProdutoFornecedorInterface, ProdutoFornecedorCreationInterface } from '../../interfaces/Fornecedor/ProdutoFornecedorInterface';
import Fornecedor from './FornecedorModels'; // Importa o Fornecedor para a referência

class ProdutoFornecedor extends Model<ProdutoFornecedorInterface, ProdutoFornecedorCreationInterface> implements ProdutoFornecedorInterface {
  public id!: number;
  public nome_produto!: string;
  public categoria_produto!: string;
  public valor_unitario!: number;
  public fornecedor_id!: number;
}

ProdutoFornecedor.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    nome_produto: {
      type: new DataTypes.STRING(150),
      allowNull: false,
    },
    categoria_produto: {
      type: new DataTypes.STRING(100),
      allowNull: false,
    },
    valor_unitario: {
      type: DataTypes.DECIMAL(12, 2), // Usando DECIMAL para consistência (como em saldo_residual)
      allowNull: false,
      defaultValue: 0.00,
    },
    fornecedor_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: Fornecedor, // Referência direta ao modelo Fornecedor
        key: 'id',
      },
      onDelete: 'CASCADE', // Opcional: Se deletar o Fornecedor, deleta seus produtos.
      onUpdate: 'CASCADE',
    },
  },
  {
    sequelize,
    tableName: 'produto_fornecedor',
    timestamps: false, // Mantendo o padrão dos seus outros modelos
  }
);

export default ProdutoFornecedor;