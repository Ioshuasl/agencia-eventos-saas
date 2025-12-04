import { DataTypes, Model } from 'sequelize';
import sequelize from '../../config/database';
import { AjusteDiariaInterface, AjusteDiariaCreationInterface } from '../../interfaces/Evento/AjusteDiariaInterface';
import { AjusteDiariaTipoEnum } from '../../enum/AjusteDiariaTipoEnum';
import DiaTrabalhoPromotora from './DiaTrabalhoPromotoraModels';

class AjusteDiaria extends Model<AjusteDiariaInterface, AjusteDiariaCreationInterface> implements AjusteDiariaInterface {
  public id!: number;
  public dia_trabalho_id!: number;
  public tipo!: AjusteDiariaTipoEnum;
  public descricao!: string;
  public valor!: number;
  public comprovante_url!: string | null; // <--- NOVO CAMPO
}

AjusteDiaria.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    dia_trabalho_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: DiaTrabalhoPromotora,
        key: 'id',
      },
    },
    tipo: {
      type: DataTypes.ENUM(...Object.values(AjusteDiariaTipoEnum)),
      allowNull: false,
    },
    descricao: {
      type: new DataTypes.STRING(255),
      allowNull: false,
    },
    valor: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
    },
    comprovante_url: { // <--- CONFIGURAÇÃO DO NOVO CAMPO
      type: new DataTypes.STRING(255),
      allowNull: true,
    },
  },
  {
    sequelize,
    tableName: 'ajuste_diaria',
    timestamps: true,
    updatedAt: false, 
  }
);

export default AjusteDiaria;