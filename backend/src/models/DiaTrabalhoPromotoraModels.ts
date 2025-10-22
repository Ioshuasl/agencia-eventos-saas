// DiaTrabalhoPromotoraModels.ts (NOVO)
import { DataTypes, Model } from 'sequelize';
import sequelize from '../config/database';
// Você precisará criar estas interfaces
import { DiaTrabalhoPromotoraInterface, DiaTrabalhoPromotoraCreationInterface } from '../interfaces/DiaTrabalhoPromotoraInterface'; 
import EventoPromotora from './EventoPromotoraModels';

class DiaTrabalhoPromotora extends Model<DiaTrabalhoPromotoraInterface, DiaTrabalhoPromotoraCreationInterface> implements DiaTrabalhoPromotoraInterface { 
  public id!: number;
  public evento_promotora_id!: number;
  public data_trabalho!: Date;
  
  public horario_entrada!: Date | null;
  public horario_saida!: Date | null; // <-- horario de saida
  public horas_trabalhadas!: number | null; // <-- horas trabalhadas (pode ser DECIMAL)
  public cache_dia!: number; // <-- cachê do dia
  public descricao_gasto_extra!: string | null; // <-- gasto extra no dia (descrição)
  public valor_gasto_extra!: number; // <-- valor do gasto extra
  
  public descricao_desconto!: string | null; // <-- desconto no dia (descrição)
  public valor_desconto!: number; // <-- valor do desconto
  
  public readonly total_dia!: number; // <-- total do dia (calculado)
}

DiaTrabalhoPromotora.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    evento_promotora_id: { // <-- Link para a alocação geral
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: EventoPromotora, 
        key: 'id',
      },
    },
    data_trabalho: { // <-- O dia específico
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    horario_entrada: {
      type: DataTypes.DATE, // Usar DATE (timestamp) ou TIME, dependendo da sua necessidade
      allowNull: true,
    },
    horario_saida: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    horas_trabalhadas: {
      type: DataTypes.DECIMAL(5, 2), // Ex: 8.50 horas
      allowNull: true,
    },
    cache_dia: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
    },
    descricao_gasto_extra: {
      type: new DataTypes.STRING(200),
      allowNull: true,
    },
    valor_gasto_extra: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      defaultValue: 0.00,
    },
    descricao_desconto: {
      type: new DataTypes.STRING(200),
      allowNull: true,
    },
    valor_desconto: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      defaultValue: 0.00,
    },
    total_dia: { // <-- (cache_dia + valor_gasto_extra - valor_desconto)
      type: DataTypes.DECIMAL(12, 2),
      allowNull: true, // Deve ser preenchido por hook ou trigger
    },
  },
  {
    sequelize,
    tableName: 'dia_trabalho_promotora', 
    timestamps: false,
    indexes: [
      { // Garante que uma promotora só tenha uma diária por dia no mesmo vínculo
        unique: true,
        fields: ['evento_promotora_id', 'data_trabalho']
      }
    ]
  }
);

export default DiaTrabalhoPromotora;