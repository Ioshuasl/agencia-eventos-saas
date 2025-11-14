import { DataTypes, Model } from 'sequelize';
import sequelize from '../../config/database';
import { CampoFormularioInterface, CampoFormularioCreationInterface } from '../../interfaces/Formulario/CampoFormularioInterface';
import { TipoCampoEnum } from '../../enum/TipoCampoEnum';
import Formulario from './FormularioModels';
import { MomentoEnum } from '../../enum/MomentoEnum';

class CampoFormulario extends Model<CampoFormularioInterface, CampoFormularioCreationInterface> implements CampoFormularioInterface {
  public id!: number;
  public formulario_id!: number;
  public tipo_campo!: TipoCampoEnum;
  public label!: string;
  public obrigatorio!: boolean;
  public momento_preenchimento!: MomentoEnum[];
}

CampoFormulario.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    formulario_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: Formulario,
        key: 'id',
      },
    },
    tipo_campo: {
      type: DataTypes.ENUM(...Object.values(TipoCampoEnum)),
      allowNull: false,
    },
    label: {
      type: new DataTypes.STRING(150),
      allowNull: false,
    },
    obrigatorio: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    momento_preenchimento: {
      type: DataTypes.JSONB, // Use JSONB (PostgreSQL) ou DataTypes.JSON (outros bancos)
      allowNull: false,
      defaultValue: [MomentoEnum.ENTRADA, MomentoEnum.MEIO, MomentoEnum.SAIDA],
    },
  },
  {
    sequelize,
    tableName: 'campo_formulario',
    timestamps: false,
  }
);

export default CampoFormulario;