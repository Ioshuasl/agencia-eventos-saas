import { DataTypes, Model } from 'sequelize';
import sequelize from '../../config/database';
import { PromotoraFotoInterface, PromotoraFotoCreationInterface } from '../../interfaces/Promotora/PromotoraFotoInterface';
import { TipoFotoEnum } from '../../enum/TipoFotoEnum';
import Promotora from './PromotoraModels';

class PromotoraFoto extends Model<PromotoraFotoInterface, PromotoraFotoCreationInterface> implements PromotoraFotoInterface {
  public id!: number;
  public promotora_id!: number;
  public url!: string;
  public tipo!: TipoFotoEnum;
}

PromotoraFoto.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    promotora_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'promotora', // Nome da tabela
        key: 'id',
      },
      onDelete: 'CASCADE', // Se deletar a promotora, deleta as fotos
    },
    url: {
      type: new DataTypes.STRING(255),
      allowNull: false,
    },
    tipo: {
      type: DataTypes.ENUM(...Object.values(TipoFotoEnum)),
      allowNull: false,
    },
  },
  {
    sequelize,
    tableName: 'promotora_foto',
    timestamps: false,
  }
);

export default PromotoraFoto;