import { DataTypes, Model } from 'sequelize';
import sequelize from '../../config/database';
import { EnderecoInterface, EnderecoCreationInterface } from '../../interfaces/Endereco/EnderecoInterface';

class Endereco extends Model<EnderecoInterface, EnderecoCreationInterface> implements EnderecoInterface {
  public id!: number;
  public logradouro!: string;
  public numero!: string;
  public complemento!: string | null;
  public bairro!: string;
  public cidade!: string;
  public estado!: string;
  public cep!: string;
}

Endereco.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    logradouro: {
      type: new DataTypes.STRING(150),
      allowNull: false,
    },
    numero: {
      type: new DataTypes.STRING(10),
      allowNull: false,
    },
    complemento: {
      type: new DataTypes.STRING(100),
      allowNull: true, // Corresponde à ausência de 'NOT NULL' no SQL
    },
    bairro: {
      type: new DataTypes.STRING(100),
      allowNull: false,
    },
    cidade: {
      type: new DataTypes.STRING(100),
      allowNull: false,
    },
    estado: {
      type: new DataTypes.STRING(2),
      allowNull: false,
    },
    cep: {
      type: new DataTypes.STRING(15),
      allowNull: false,
    },
  },
  {
    sequelize,
    tableName: 'endereco',
    timestamps: false, // A tabela 'endereco' não possui os campos created_at e updated_at
  }
);

export default Endereco;