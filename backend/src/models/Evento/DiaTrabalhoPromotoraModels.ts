// Arquivo: src/models/DiaTrabalhoPromotoraModels.ts

import { DataTypes, Model } from 'sequelize';
import sequelize from '../../config/database';
import { DiaTrabalhoPromotoraInterface, DiaTrabalhoPromotoraCreationInterface } from '../../interfaces/Evento/DiaTrabalhoPromotoraInterface'; 
import EventoPromotora from './EventoPromotoraModels';

class DiaTrabalhoPromotora extends Model<DiaTrabalhoPromotoraInterface, DiaTrabalhoPromotoraCreationInterface> implements DiaTrabalhoPromotoraInterface { 
  public id!: number;
  public evento_promotora_id!: number;
  public data_trabalho!: Date;

  public horario_inicio_previsto!: string; // ou Date, dependendo de como preferir tratar
  public horario_fim_previsto!: string;

  public permite_intervalo!: boolean;    // Define SE pode ter intervalo
  public tempo_intervalo_minutos!: number | null;
  
  public horario_entrada!: Date | null;
  public horario_saida!: Date | null;
  public horas_trabalhadas!: number | null;
  public cache_dia!: number;

  public teve_intervalo!: boolean | null;
  public horario_inicio_intervalo!: Date | null;
  public horario_fim_intervalo!: Date | null;
    ajustes: any;
  alocacao: any;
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
    horario_inicio_previsto: {
      type: DataTypes.TIME, 
      allowNull: false, // Obrigatório saber a hora que começa
    },
    horario_fim_previsto: {
      type: DataTypes.TIME,
      allowNull: false, // Obrigatório saber a hora que termina
    },
    permite_intervalo: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true // Ou false, dependendo da política da empresa
    },

    // Duração prevista: Útil para o App mostrar "Você tem 1h de intervalo"
    tempo_intervalo_minutos: {
      type: DataTypes.INTEGER,
      allowNull: true, 
      defaultValue: 60 // Padrão de 1 hora, se não especificado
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