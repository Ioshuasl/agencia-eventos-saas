import { DataTypes, Model } from 'sequelize';
import sequelize from '../../config/database';
import { TipoEventoInterface, TipoEventoCreationInterface } from '../../interfaces/Evento/TipoEventoInterface';

class TipoEvento extends Model<TipoEventoInterface, TipoEventoCreationInterface> implements TipoEventoInterface {
  public id!: number;
  public nome!: string;
  public ativo!: boolean;
}

TipoEvento.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    nome: {
      type: new DataTypes.STRING(150),
      allowNull: false,
      unique: true, // Garante que não hajam tipos de evento com nomes duplicados
    },
    ativo: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
  },
  {
    sequelize,
    tableName: 'tipo_evento',
    timestamps: false, // Seguindo o padrão dos seus outros modelos
  }
);

export default TipoEvento;