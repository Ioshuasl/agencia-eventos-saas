// models/EventoModels.ts

import { DataTypes, Model } from 'sequelize';
import sequelize from '../config/database';
import { EventoInterface, EventoCreationInterface } from '../interfaces/EventoInterface';
import { EventoStatusEnum } from '../enum/EventoStatusEnum';
import Cliente from './ClienteModels';
import Usuario from './UsuarioModels';
import TipoEvento from './TipoEventoModels'; // <-- ADICIONADO

class Evento extends Model<EventoInterface, EventoCreationInterface> implements EventoInterface {
  public id!: number;
  public codigo!: string | null;
  public status!: EventoStatusEnum;
  public cliente_id!: number;
  public usuario_id!: number;
  public data!: Date;
  public data_inicio!: Date;
  public data_fim!: Date | null;
  public tipo_evento_id!: number; // <-- ALTERADO
  public valor!: number;
  public valor_recebido!: number | null;
  public previsao_recebimento!: Date | null;
  public valor_promotoras!: number | null;
  public previsao_pagamento!: Date | null;
  public lucro!: number | null;
}

Evento.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    codigo: {
      type: new DataTypes.STRING(50),
      unique: true,
      allowNull: true,
    },
    status: {
      type: DataTypes.ENUM(...Object.values(EventoStatusEnum)),
      allowNull: false,
      defaultValue: EventoStatusEnum.Orcamento,
    },
    cliente_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: Cliente,
        key: 'id',
      },
    },
    usuario_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: Usuario,
        key: 'id',
      },
    },
    data: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    data_inicio: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    data_fim: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    tipo_evento_id: { 
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: TipoEvento,
        key: 'id',
      },
      defaultValue: 1
    },
    // -------------------------
    valor: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
    },
    valor_recebido: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: true,
    },
    previsao_recebimento: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    valor_promotoras: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: true,
    },
    previsao_pagamento: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    lucro: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: true,
    },
  },
  {
    sequelize,
    tableName: 'evento',
    timestamps: false,
  }
);

export default Evento;