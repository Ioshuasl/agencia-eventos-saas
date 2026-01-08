import { DataTypes, Model } from 'sequelize';
import sequelize from '../../config/database';
import { ItemEventoInterface, ItemEventoCreationInterface } from '../../interfaces/Evento/ItemEventoInterface';
import Evento from './EventoModels';

class ItemEvento extends Model<ItemEventoInterface, ItemEventoCreationInterface> implements ItemEventoInterface {
  public id!: number;
  public evento_id!: number;
  public uniforme_id!: number | null;
  public data!: Date | null;
  public descricao!: string | null; // Agora opcional
  public tipo_unidade!: string | null; // Agora opcional
  public quantidade!: number | null; // Agora opcional
  public valor_unitario!: number; // Mantido obrigatório
  public readonly valor_total!: number | null;
}

ItemEvento.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    evento_id: {
      type: DataTypes.INTEGER,
      allowNull: false, // Obrigatório
      references: {
        model: Evento,
        key: 'id',
      },
    },
    data: {
      type: DataTypes.DATEONLY,
      allowNull: true,
    },
    descricao: {
      type: new DataTypes.STRING(500),
      allowNull: true, // Agora permite null
    },
    tipo_unidade: {
      type: new DataTypes.STRING(500),
      allowNull: true, // Agora permite null
    },
    uniforme_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: 'uniforme', key: 'id' }
    },
    quantidade: {
      type: DataTypes.INTEGER,
      allowNull: true, // Agora permite null
    },
    valor_unitario: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false, // Obrigatório
    },
    valor_total: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: true,
    },
  },
  {
    sequelize,
    tableName: 'item_evento',
    timestamps: false,
  }
);

export default ItemEvento;