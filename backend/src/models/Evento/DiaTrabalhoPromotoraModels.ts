// Arquivo: src/models/DiaTrabalhoPromotoraModels.ts

import { DataTypes, Model } from 'sequelize';
import sequelize from '../../config/database';
import { DiaTrabalhoPromotoraInterface, DiaTrabalhoPromotoraCreationInterface } from '../../interfaces/Evento/DiaTrabalhoPromotoraInterface'; 
import EventoPromotora from './EventoPromotoraModels';

class DiaTrabalhoPromotora extends Model<DiaTrabalhoPromotoraInterface, DiaTrabalhoPromotoraCreationInterface> implements DiaTrabalhoPromotoraInterface { 
  public id!: number;
  public evento_promotora_id!: number;
  public data_trabalho!: Date;
  
  public horario_entrada!: Date | null;
  public horario_saida!: Date | null;
  public horas_trabalhadas!: number | null;
  public cache_dia!: number;

  public teve_intervalo!: boolean | null;
  public horario_inicio_intervalo!: Date | null;
  public horario_fim_intervalo!: Date | null;
    ajustes: any;
}

DiaTrabalhoPromotora.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    evento_promotora_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: EventoPromotora, 
        key: 'id',
      },
    },
    data_trabalho: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    horario_entrada: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    horario_saida: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    horas_trabalhadas: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: true,
    },
    cache_dia: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
    },
    teve_intervalo: {
      type: DataTypes.BOOLEAN,
      allowNull: true, // Começa nulo
      defaultValue: false // O padrão é não ter tido intervalo
    },
    horario_inicio_intervalo: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    horario_fim_intervalo: {
      type: DataTypes.DATE,
      allowNull: true,
    }
  },
  {
    sequelize,
    tableName: 'dia_trabalho_promotora', 
    timestamps: false,
    indexes: [
      {
        unique: true,
        fields: ['evento_promotora_id', 'data_trabalho']
      }
    ]
  }
);

export default DiaTrabalhoPromotora;