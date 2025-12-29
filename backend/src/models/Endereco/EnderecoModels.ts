import { DataTypes, Model } from 'sequelize';
import sequelize from '../../config/database';
// Garanta que você usou a interface modificada
import { EnderecoInterface, EnderecoCreationInterface } from '../../interfaces/Endereco/EnderecoInterface'; 

class Endereco extends Model<EnderecoInterface, EnderecoCreationInterface> implements EnderecoInterface {
  public id!: number;
  public logradouro!: string | null;
  public numero!: string | null;    
  public complemento!: string | null;
  public bairro!: string | null;    
  public cidade!: string;
  public estado!: string;
  public cep!: string | null;       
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
      allowNull: true,
    },
    numero: {
      type: new DataTypes.STRING(150),
      allowNull: true,
    },
    complemento: {
      type: new DataTypes.STRING(100),
      allowNull: true,
    },
    bairro: {
      type: new DataTypes.STRING(100),
      allowNull: true,
    },
    cidade: {
      type: new DataTypes.STRING(100),
      allowNull: false,
    },
    estado: {
      type: new DataTypes.STRING(150),
      allowNull: false,
    },
    cep: {
      type: new DataTypes.STRING(150),
      allowNull: true,
    },
  },
  {
    sequelize,
    tableName: 'endereco',
    timestamps: false,
  }
);

export default Endereco;