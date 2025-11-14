import { DataTypes, Model } from 'sequelize';
import sequelize from '../../config/database';
import { ClienteInterface, ClienteCreationInterface } from '../../interfaces/Cliente/ClienteInterface';
import Endereco from '../Endereco/EnderecoModels';

class Cliente extends Model<ClienteInterface, ClienteCreationInterface> implements ClienteInterface {
  public id!: number;
  public nome_fantasia!: string;
  public razao_social!: string | null;
  public cnpj!: string;
  public telefone_empresa!: string;
  public representante!: string;
  public cpf_representante!: string | null;
  public telefone_representante!: string;
  public inscricao_estadual!: string | null;
  public inscricao_municipal!: string | null;
  public saldo_residual!: number;
  public endereco_id!: number;
}

Cliente.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    nome_fantasia: {
      type: new DataTypes.STRING(150),
      allowNull: false,
    },
    razao_social: {
      type: new DataTypes.STRING(150),
      allowNull: true,
    },
    cnpj: {
      type: new DataTypes.STRING(20),
      allowNull: false,
      unique: true,
    },
    telefone_empresa: {
      type: new DataTypes.STRING(20),
      allowNull: false,
    },
    representante: {
      type: new DataTypes.STRING(150),
      allowNull: false,
    },
    cpf_representante: {
      type: new DataTypes.STRING(20),
      allowNull: true,
    },
    telefone_representante: {
      type: new DataTypes.STRING(20),
      allowNull: false,
    },
    inscricao_estadual: {
      type: new DataTypes.STRING(50),
      allowNull: true,
    },
    inscricao_municipal: {
      type: new DataTypes.STRING(50),
      allowNull: true,
    },
    saldo_residual: {
      type: DataTypes.DECIMAL(12, 2), // Usar DECIMAL para maior precisão monetária
      defaultValue: 0.00,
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
    tableName: 'cliente',
    timestamps: false, // A tabela 'cliente' não possui os campos created_at e updated_at
  }
);

export default Cliente;