import { DataTypes, Model } from 'sequelize';
import sequelize from '../../config/database';

class UsuarioPermissao extends Model {
  public usuario_id!: number;
  public permissao_id!: number;
}

UsuarioPermissao.init(
  {
    usuario_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      references: {
        model: 'usuario',
        key: 'id',
      },
    },
    permissao_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      references: {
        model: 'permissoes',
        key: 'id',
      },
    },
  },
  {
    sequelize,
    tableName: 'usuario_permissao',
    timestamps: false,
  }
);

export default UsuarioPermissao;