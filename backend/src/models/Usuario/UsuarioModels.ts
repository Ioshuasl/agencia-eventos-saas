import { DataTypes, Model } from 'sequelize';
import sequelize from '../../config/database';
import { UsuarioInterface, UsuarioInterfaceCreationAttributes } from '../../interfaces/Usuario/UsuarioInterface';

class Usuario extends Model<UsuarioInterface, UsuarioInterfaceCreationAttributes> implements UsuarioInterface {
  public id!: number;
  public nome!: string;
  public cpf!: string | null;
  public email!: string;
  public username!: string;
  public senha!: string;
  public numero_telefone!: string | null;

  // Timestamps
  public readonly created_at!: Date;
  public readonly updated_at!: Date;
}

Usuario.init(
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
    cpf: {
        type: new DataTypes.STRING(20),
        unique: true,
        allowNull: true,
    },
    email: {
        type: new DataTypes.STRING(150),
        allowNull: false,
        unique: true,
    },
    username: {
        type: new DataTypes.STRING(100),
        allowNull: false,
        unique: true,
    },
    senha: {
        type: new DataTypes.STRING(255),
        allowNull: false,
    },
    numero_telefone: {
        type: new DataTypes.STRING(11),
        allowNull: true,
        unique: false,
    },
    created_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
    },
    updated_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize,
    tableName: 'usuario',
    // Mapeia os campos de timestamps para o padrão do seu banco (snake_case)
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  }
);

export default Usuario;