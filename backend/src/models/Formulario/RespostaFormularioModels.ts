// RespostaFormularioModels.ts (REFATORADO)
import { DataTypes, Model } from 'sequelize';
import sequelize from '../../config/database';
import { RespostaFormularioInterface, RespostaFormularioCreationInterface } from '../../interfaces/Formulario/RespostaFormularioInterface';
import CampoFormulario from './CampoFormularioModels';
import DiaTrabalhoPromotora from '../Evento/DiaTrabalhoPromotoraModels';

class RespostaFormulario extends Model<RespostaFormularioInterface, RespostaFormularioCreationInterface> implements RespostaFormularioInterface {
  public id!: number;
  public campo_id!: number;
  public dia_trabalho_id!: number;
  public resposta!: string;
}

RespostaFormulario.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    campo_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: CampoFormulario,
        key: 'id',
      },
    },
    dia_trabalho_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: DiaTrabalhoPromotora,
        key: 'id',
      },
    },
    resposta: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
  },
  {
    sequelize,
    tableName: 'resposta_formulario',
    timestamps: false,
  }
);

export default RespostaFormulario;