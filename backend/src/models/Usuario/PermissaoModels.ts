import { DataTypes, Model } from 'sequelize';
import sequelize from '../../config/database'; // Importando a instância do sequelize
import { PermissaoInterface, PermissaoUsuarioCreationAttributes } from '../../interfaces/Usuario/PermissaoInterface';

class Permissao extends Model<PermissaoInterface, PermissaoUsuarioCreationAttributes> implements PermissaoInterface {
  public id!: number;
  public acao!: string;
  public descricao!: string | null;
}

Permissao.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    acao: {
      type: new DataTypes.STRING(100),
      allowNull: false,
      unique: true,
    },
    descricao: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    sequelize,
    tableName: 'permissoes',
    timestamps: false, // A tabela 'permissoes' não tem created_at/updated_at
  }
);

export default Permissao;